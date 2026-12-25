//! Glass and the table: surfaces that let part of the light through. Each one
//! paints one or two layers of a row, with a depth and an alpha at every
//! pixel, and the layers are put together from far to near.

use super::outline::{Outline, circle, hull};
use super::shadow::Shadow;
use super::simd::F4;
use super::view::{Frame, Vec3, View, between, dot, order};
use crate::scene::{Color, PAPER};
use std::ops::Range;

/// The color that the table turns toward where a shadow lies on it. solids.mjs says the same.
pub const SHADOW: Color = [72.0, 50.0, 175.0];
/// Clear glass has a thin line along its outline, so that it has an edge. How opaque it is, how wide in CSS pixels, and its color.
const LINE: f32 = 0.34;
const LINE_WIDTH: f32 = 1.4;
const LINE_COLOR: Color = [150.0, 138.0, 226.0];
/// The bright spot where glass faces the light: how opaque and how white it gets at most, and how tight it is.
const SPOT: f32 = 0.75;
const SPOT_WHITE: f32 = 0.8;
/// How much denser clear glass is on the side that faces away from the light.
const BODY: f32 = 0.10;

/// One row of one layer: how far away it is, how much it covers, and its color.
#[derive(Default)]
pub struct Layer {
    /// Added to the depth when layers are put in order, so that a solid wins
    /// over glass that lies on it.
    pub bias: f32,
    pub span: Range<usize>,
    pub depth: Vec<f32>,
    pub alpha: Vec<f32>,
    pub rgb: [Vec<f32>; 3],
}

impl Layer {
    /// Room for a row, and four pixels more so that whole groups of four fit.
    pub fn resize(&mut self, width: usize) {
        self.depth.resize(width + 4, 0.0);
        self.alpha.resize(width + 4, 0.0);
        for channel in &mut self.rgb {
            channel.resize(width + 4, 0.0);
        }
    }
}

/// A value that changes at a steady rate across the picture.
#[derive(Clone, Copy, Default)]
pub struct Affine {
    c: f64,
    di: f64,
    dj: f64,
}

impl Affine {
    /// The value of something that depends in a straight line on the point
    /// that a line of sight starts from.
    pub fn of(view: &View, f: impl Fn(Vec3) -> f64) -> Affine {
        let c = f(view.origin(0.0, 0.0));
        Affine {
            c,
            di: f(view.origin(1.0, 0.0)) - c,
            dj: f(view.origin(0.0, 1.0)) - c,
        }
    }
    /// The value in the middle of pixel 0 of row `j`, and the change per pixel.
    fn row(&self, j: usize) -> (f32, f32) {
        (
            (self.c + 0.5 * self.di + (j as f64 + 0.5) * self.dj) as f32,
            self.di as f32,
        )
    }
    /// The change over one pixel in the steepest direction.
    fn rate(&self) -> f64 {
        (self.di * self.di + self.dj * self.dj).sqrt()
    }
}

/// How a piece of glass looks: its color, how clear it is in the middle, and how much denser at its outline.
#[derive(Clone, Copy)]
pub struct Look {
    pub color: Color,
    pub alpha: f32,
    pub rim: f32,
}

/// Glass in the shape of a ball. A ray meets it twice, so it paints two layers.
pub struct BallGlass {
    /// Middle in pixels, radius in pixels, and the depth of the middle.
    pub i: f32,
    pub j: f32,
    pub radius: f32,
    pub depth: f32,
    pub pixel: f32,
    /// The width of the line along the outline, in pixels.
    pub line: f32,
    pub color: Color,
    pub alpha: f32,
    pub rim: f32,
    /// The ball itself, for the shadow it throws.
    pub center: Vec3,
    pub world_radius: f64,
}

impl BallGlass {
    pub fn new(view: &View, center: Vec3, radius: f64, look: Look) -> BallGlass {
        let Look { color, alpha, rim } = look;
        let [i, j, depth] = view.project(center);
        BallGlass {
            i: i as f32,
            j: j as f32,
            radius: (radius * view.scale) as f32,
            depth: depth as f32,
            pixel: (1.0 / view.scale) as f32,
            line: LINE_WIDTH * view.density as f32,
            color,
            alpha,
            rim,
            center,
            world_radius: radius,
        }
    }

    pub fn span(&self, j: usize, width: usize) -> Range<usize> {
        let (down, reach) = (j as f32 + 0.5 - self.j, self.radius + 0.5);
        let half = (reach * reach - down * down).max(0.0).sqrt();
        let (first, last) = (
            (self.i - half).floor().max(0.0),
            (self.i + half).ceil().min(width as f32),
        );
        if half > 0.0 && first < last {
            first as usize..last as usize
        } else {
            0..0
        }
    }

    /// Fill what stays the same in every row.
    pub fn prepare(&self, layers: &mut [Layer]) {
        if let [_, back] = layers {
            for c in 0..3 {
                back.rgb[c].fill(self.color[c]);
            }
        }
    }

    /// `light` is the direction to the light as (right, up, away from the viewer).
    pub fn paint(&self, j: usize, light: [f32; 3], layers: &mut [Layer]) {
        let [front, back_layer] = layers else { return };
        let span = self.span(j, front.depth.len() - 4);
        front.span = span.clone();
        back_layer.span = span.clone();
        let s = F4::splat;
        let down = j as f32 + 0.5 - self.j;
        let (radius, inv) = (self.radius, 1.0 / self.radius);
        let mut i = span.start;
        while i < span.end {
            let across = F4::count(i) + s(0.5 - self.i);
            let square = s(radius * radius - down * down) - across * across;
            // Near the outline these are the distance to it in pixels, and how much of the pixel is inside.
            let inside = square * s(0.5 * inv);
            let cover = (inside + s(0.5)).max(s(0.0)).min(s(1.0));
            let out = square.max(s(0.25)).sqrt();
            let toward = out * s(inv);
            let rim = s(1.0) - toward;
            // The glass is denser toward its outline, most where it faces the light, so that the spot shines there against something.
            let facing =
                across * s(inv * light[0]) + s(-down * inv * light[1]) - toward * s(light[2]);
            let lit = facing.max(s(0.0));
            let glow = s(self.rim) * rim * rim * rim * (s(1.0) + s(0.8) * lit);
            // A thin line just inside the outline gives clear glass an edge.
            let line = (s(1.0) - (inside - s(0.5)) * s(1.0 / self.line))
                .max(s(0.0))
                .min(s(1.0));
            let edge = (glow * s(0.6) + line * s(LINE)).min(s(1.0));
            let spot = lit * lit;
            let spot = spot * spot;
            let spot = spot * spot;
            let spot = spot * spot;
            let spot = spot * spot;
            // The glass also shines a little where it faces away from the light, near the rim: light that passes through it.
            let back = (-facing).max(s(0.0));
            let glint = back * back * rim * rim;
            // The body of the glass is a little denser on the side away from the light, so that the spot has something to shine on.
            let body = (back + s(0.25)).min(s(1.0));
            let a =
                (s(self.alpha) + s(BODY) * body * body + glow + s(LINE) * line).min(s(1.0)) * cover;
            let reach = out * s(self.pixel);
            (s(self.depth) - reach).store(&mut front.depth[i..]);
            (s(self.depth) + reach).store(&mut back_layer.depth[i..]);
            (a + (s(SPOT) * spot + s(0.1) * glint) * cover)
                .min(s(1.0))
                .store(&mut front.alpha[i..]);
            a.store(&mut back_layer.alpha[i..]);
            for c in 0..3 {
                let base = s(self.color[c]) + (s(LINE_COLOR[c]) - s(self.color[c])) * edge;
                let lit = (spot * s(SPOT_WHITE)).max(glint * s(0.6)).min(s(1.0));
                (base + (s(255.0) - base) * lit).store(&mut front.rgb[c][i..]);
            }
            i += 4;
        }
    }
}

/// Glass in the shape of a tube without ends.
pub struct TubeGlass {
    pub radius: f32,
    pub a: [f32; 2],
    pub color: Color,
    pub alpha: f32,
    pub rim: f32,
    /// How the lines of sight turn in local coordinates.
    pub d: [f32; 3],
    /// The origin of pixel 0 of row 0 and the change across and down, local.
    pub base: [f64; 3],
    pub across: [f64; 3],
    pub down: [f64; 3],
    /// Pixels per unit.
    pub scale: f32,
    /// Where the tube can be on the screen.
    pub outline: Option<Outline>,
    /// The direction to the light in local coordinates, and the width of the line along the outline in pixels.
    key: [f32; 3],
    line: f32,
    /// The tube itself, for the shadow it throws.
    pub frame: Frame,
    pub world_radius: f64,
}

impl TubeGlass {
    pub fn new(
        view: &View,
        frame: Frame,
        radius: f64,
        a: [f64; 2],
        look: Look,
        light: Vec3,
    ) -> TubeGlass {
        let Look { color, alpha, rim } = look;
        let d = frame.local_dir(view.dir);
        let a = [a[0].min(a[1]), a[0].max(a[1])];
        let mut points = Vec::new();
        for end in a {
            circle(view, &frame, end, radius, &mut points);
        }
        TubeGlass {
            radius: radius as f32,
            a: [a[0].min(a[1]) as f32, a[0].max(a[1]) as f32],
            color,
            alpha,
            rim,
            d: d.map(|c| c as f32),
            base: frame.local(view.origin(0.0, 0.0)),
            across: frame.local_dir(view.right).map(|c| c / view.scale),
            down: frame.local_dir(view.up).map(|c| -c / view.scale),
            scale: view.scale as f32,
            outline: Outline::new(&hull(&mut points), view.width, view.height, false),
            key: frame.local_dir(light).map(|c| c as f32),
            line: LINE_WIDTH * view.density as f32,
            frame,
            world_radius: radius,
        }
    }

    pub fn prepare(&self, layers: &mut [Layer]) {
        if let [_, back] = layers {
            for c in 0..3 {
                back.rgb[c].fill(self.color[c]);
            }
        }
    }

    pub fn paint(&self, j: usize, width: usize, layers: &mut [Layer]) {
        let [front, back] = layers else { return };
        front.span = 0..0;
        back.span = 0..0;
        let [da, dp, dq] = self.d;
        let across_d = dp * dp + dq * dq;
        if across_d < 1e-12 {
            return;
        }
        let base = [0, 1, 2]
            .map(|k| self.base[k] + self.across[k] * 0.5 + self.down[k] * (j as f64 + 0.5));
        // The signed distance of a line of sight from the axis changes steadily along a row.
        let norm = (across_d as f64).sqrt();
        let signed = |i: f64| {
            let (p, q) = (base[1] + self.across[1] * i, base[2] + self.across[2] * i);
            (p * dq as f64 - q * dp as f64) / norm
        };
        let (n0, step) = (signed(0.0), signed(1.0) - signed(0.0));
        let reach = self.radius as f64 + 1.5 / self.scale as f64;
        let (mut first, mut last) = (0.0f64, width as f64);
        if step.abs() > 1e-12 {
            let (a, b) = ((-reach - n0) / step, (reach - n0) / step);
            first = a.min(b).floor().max(0.0);
            last = a.max(b).ceil().min(width as f64);
        } else if n0.abs() > reach {
            return;
        }
        if !(first < last) {
            return;
        }
        let Some((l, r)) = self.outline.as_ref().and_then(|o| o.row(j, width)) else {
            return;
        };
        let span = (first as usize).max(l)..(last as usize).min(r);
        if span.is_empty() {
            return;
        }
        front.span = span.clone();
        back.span = span.clone();
        let s = F4::splat;
        let (zero, one) = (s(0.0), s(1.0));
        let radius = self.radius;
        let from = [0, 1, 2].map(|k| base[k] as f32);
        let step3 = [0, 1, 2].map(|k| self.across[k] as f32);
        let long = (1.0 - da * da).max(0.0).sqrt() * self.scale;
        let mut i = span.start;
        while i < span.end {
            let at = F4::count(i);
            let [oa, op, oq] = [0, 1, 2].map(|k| s(from[k]) + s(step3[k]) * at);
            let b = op * s(dp) + oq * s(dq);
            let c = op * op + oq * oq - s(radius * radius);
            let disc = b * b - s(across_d) * c;
            let real = disc.ge(zero);
            let root = disc.max(zero).sqrt();
            let q = -(b + b.ge(zero).select(root, -root));
            let (x, y) = (c / q, q * s(1.0 / across_d));
            let (t0, t1) = (x.min(y), x.max(y));
            // How far the line passes from the axis, measured on the screen, and the pixels between it and the outline.
            let near = (op * s(dq) - oq * s(dp)).abs() * s(1.0 / across_d.sqrt());
            let inside = (s(radius) - near) * s(self.scale);
            let cover = (inside + s(0.5)).max(zero).min(one);
            let line = (one - (inside - s(0.5)) * s(1.0 / self.line))
                .max(zero)
                .min(one);
            for (n, (layer, t)) in [(&mut *front, t0), (&mut *back, t1)]
                .into_iter()
                .enumerate()
            {
                let x = oa + t * s(da);
                let ok = x.ge(s(self.a[0])) & x.le(s(self.a[1])) & real;
                let (p, qq) = (op + t * s(dp), oq + t * s(dq));
                // The cosine between the line of sight and the surface normal.
                let facing = ((p * s(dp) + qq * s(dq)) * s(1.0 / radius)).abs();
                let rim = one - facing;
                let glow = s(self.rim) * rim * rim * rim;
                // The ends are circles, which get a line of their own, along the outline.
                let to_end = (x - s(self.a[0])).min(s(self.a[1]) - x) * s(long);
                let (end, ring) = if to_end.lt(s(self.line + 1.0)).any() {
                    (
                        (to_end + s(0.5)).max(zero).min(one),
                        (one - (to_end - s(0.5)) * s(1.0 / self.line))
                            .max(zero)
                            .min(one),
                    )
                } else {
                    (one, zero)
                };
                let edge = (line.max(ring) * s(LINE)).min(one);
                let alpha = (s(self.alpha) + glow + edge) * cover * end;
                // The near wall shines where it faces the light, in a long stripe.
                let spot = if n == 0 {
                    let lit =
                        ((p * s(self.key[1]) + qq * s(self.key[2])) * s(1.0 / radius)).max(zero);
                    let lit = lit * lit;
                    let lit = lit * lit;
                    let lit = lit * lit;
                    lit * lit * lit
                } else {
                    zero
                };
                t.store(&mut layer.depth[i..]);
                let shown = (alpha + s(SPOT) * spot * cover * end).min(one);
                ok.select(shown, zero).store(&mut layer.alpha[i..]);
                // Only the near wall changes color; the far one keeps the color of the glass.
                if n == 0 {
                    let edge_mix = (glow * s(0.6) + edge).min(one);
                    for c in 0..3 {
                        let base =
                            s(self.color[c]) + (s(LINE_COLOR[c]) - s(self.color[c])) * edge_mix;
                        (base + (s(255.0) - base) * spot * s(SPOT_WHITE))
                            .store(&mut layer.rgb[c][i..]);
                    }
                }
            }
            i += 4;
        }
    }
}

/// A rectangle of glass: a pane, or the table with its grid.
pub struct Flat {
    depth: Affine,
    x: Affine,
    y: Affine,
    /// The extent in the coordinates of x and y.
    x_range: [f64; 2],
    y_range: [f64; 2],
    fill: Color,
    alpha: f32,
    ink: Color,
    ink_alpha: f32,
    /// Line width in pixels, and the distance between grid lines (0: no grid).
    line: f32,
    grid: f64,
    /// How much of the lines of each family show: they fade away when they come closer than a few CSS pixels.
    fade: [f32; 2],
    /// The columns that the corners reach.
    ends: [f64; 2],
    /// The shadow of the solids on this glass, and how dark it is.
    pub shadow: Option<Shadow>,
    /// Where the table is, to make its shadow: x range, z range, height and darkness.
    pub shadow_range: ([f64; 2], [f64; 2], f64, f32),
}

pub struct FlatLook {
    pub fill: Color,
    pub alpha: f32,
    pub ink: Color,
    pub ink_alpha: f32,
    /// Line width in CSS pixels.
    pub line: f64,
    pub grid: f64,
}

impl Flat {
    /// A rectangle with the middle `center` and the half sides `u` and `v`. x and y
    /// are measured along `u` and `v` from `origin`, which is where grid lines count from.
    pub fn new(
        view: &View,
        center: Vec3,
        u: Vec3,
        v: Vec3,
        origin: [f64; 2],
        look: FlatLook,
    ) -> Option<Flat> {
        let (lu, lv) = (dot(u, u).sqrt(), dot(v, v).sqrt());
        if !(lu > 1e-9 && lv > 1e-9) {
            return None;
        }
        let (eu, ev) = (u.map(|c| c / lu), v.map(|c| c / lv));
        let n = [
            eu[1] * ev[2] - eu[2] * ev[1],
            eu[2] * ev[0] - eu[0] * ev[2],
            eu[0] * ev[1] - eu[1] * ev[0],
        ];
        let facing = dot(n, view.dir);
        if facing.abs() < 1e-6 {
            return None;
        }
        // The line of sight from o meets the plane at depth t.
        let t_of = |o: Vec3| {
            let w = [0, 1, 2].map(|k| center[k] - o[k]);
            // Depth is measured from the picture plane through the middle of the picture.
            dot(w, n) / facing
        };
        let at = |o: Vec3| [0, 1, 2].map(|k| o[k] + t_of(o) * view.dir[k] - center[k]);
        let x = Affine::of(view, |o| dot(at(o), eu) + origin[0]);
        let y = Affine::of(view, |o| dot(at(o), ev) + origin[1]);
        let depth = Affine::of(view, t_of);
        let (mut left, mut right) = (f64::INFINITY, f64::NEG_INFINITY);
        for (sx, sy) in [(-1.0, -1.0), (1.0, -1.0), (1.0, 1.0), (-1.0, 1.0)] {
            let corner = [0, 1, 2].map(|k| center[k] + sx * u[k] + sy * v[k]);
            let column = view.project(corner)[0];
            left = left.min(column);
            right = right.max(column);
        }
        let line = look.line * view.density;
        Some(Flat {
            depth,
            x,
            y,
            x_range: [origin[0] - lu, origin[0] + lu],
            y_range: [origin[1] - lv, origin[1] + lv],
            fill: look.fill,
            alpha: look.alpha,
            ink: look.ink,
            ink_alpha: look.ink_alpha * (line.min(1.0) as f32),
            line: line.max(1.0) as f32,
            grid: look.grid,
            fade: [x, y].map(|ramp| {
                let apart = look.grid / ramp.rate().max(1e-12) / view.density;
                between((apart - 3.0) / 5.0, 0.0, 1.0) as f32
            }),
            ends: [left, right],
            shadow: None,
            shadow_range: ([0.0; 2], [0.0; 2], 0.0, 0.0),
        })
    }

    /// The columns of row `j` where the plane coordinates lie inside the box of the shadow.
    fn shadow_columns(&self, shadow: &Shadow, j: usize, width: usize) -> Range<usize> {
        let (mut first, mut last) = (0.0f64, width as f64);
        let end_x = shadow.x0 + shadow.cell * shadow.width as f32;
        let end_z = shadow.z0 + shadow.cell * shadow.height as f32;
        for (ramp, low, high) in [
            (self.x, shadow.x0 as f64, end_x as f64),
            (self.y, shadow.z0 as f64, end_z as f64),
        ] {
            let start = ramp.c + 0.5 * ramp.di + (j as f64 + 0.5) * ramp.dj;
            let (low, high) = (low - start, high - start);
            if ramp.di.abs() > 1e-12 {
                let (a, b) = (low / ramp.di - 0.5, high / ramp.di - 0.5);
                first = first.max(a.min(b).floor());
                last = last.min(a.max(b).ceil() + 1.0);
            } else if low > 0.0 || high < 0.0 {
                return 0..0;
            }
        }
        if first < last {
            first as usize..last as usize
        } else {
            0..0
        }
    }

    /// The pixels of row `j` that the rectangle touches.
    fn span(&self, j: usize, width: usize) -> Range<usize> {
        let edge = (self.line as f64 + 1.0) / 2.0;
        let mut first = (self.ends[0] - edge).floor().max(0.0);
        let mut last = (self.ends[1] + edge).ceil().min(width as f64);
        for (ramp, [low, high]) in [(self.x, self.x_range), (self.y, self.y_range)] {
            let start = ramp.c + 0.5 * ramp.di + (j as f64 + 0.5) * ramp.dj;
            let margin = ramp.rate() * edge;
            let (low, high) = (low - margin - start, high + margin - start);
            if ramp.di.abs() > 1e-12 {
                let (a, b) = (low / ramp.di - 0.5, high / ramp.di - 0.5);
                first = first.max(a.min(b).floor());
                last = last.min(a.max(b).ceil() + 1.0);
            } else if low > 0.0 || high < 0.0 {
                return 0..0;
            }
        }
        if first < last {
            first as usize..last as usize
        } else {
            0..0
        }
    }

    pub fn paint(&self, j: usize, width: usize, layer: &mut Layer) {
        let span = self.span(j, width);
        layer.span = span.clone();
        if span.is_empty() {
            return;
        }
        let s = F4::splat;
        let (zero, one) = (s(0.0), s(1.0));
        let (x0, xs) = self.x.row(j);
        let (y0, ys) = self.y.row(j);
        let (d0, ds) = self.depth.row(j);
        let (inv_x, inv_y) = (1.0 / self.x.rate() as f32, 1.0 / self.y.rate() as f32);
        let [xl, xh] = self.x_range.map(|c| c as f32);
        let [yl, yh] = self.y_range.map(|c| c as f32);
        let (line, grid) = (self.line, self.grid as f32);
        let shaded = self
            .shadow
            .as_ref()
            .map_or(0..0, |shadow| self.shadow_columns(shadow, j, width));
        let half_line = 0.5 + 0.5 * line;
        let (inv_grid, cell_x, cell_y) = (1.0 / grid.max(1e-12), grid * inv_x, grid * inv_y);
        let mut i = span.start;
        // The shadow at the start of the next group of four pixels, which is where this one ends.
        let mut edge: Option<f32> = None;
        while i < span.end {
            let at = F4::count(i);
            let (x, y) = (s(x0) + s(xs) * at, s(y0) + s(ys) * at);
            // Pixels to the nearest border, negative outside.
            let inside = ((x - s(xl)) * s(inv_x))
                .min((s(xh) - x) * s(inv_x))
                .min((y - s(yl)) * s(inv_y))
                .min((s(yh) - y) * s(inv_y));
            let a_fill = s(self.alpha) * (inside + s(0.5)).max(zero).min(one);
            let cover = |distance: F4| (s(half_line) - distance).max(zero).min(one);
            let mut stroke = cover(inside.abs());
            if grid > 0.0 {
                let (gx, gy) = (x * s(inv_grid), y * s(inv_grid));
                let to_x = (gx - (gx + s(0.5)).floor()).abs() * s(cell_x);
                let to_y = (gy - (gy + s(0.5)).floor()).abs() * s(cell_y);
                // Grid lines stop at the border, which is a line itself.
                stroke = stroke
                    .max(cover(to_x.max(-inside)) * s(self.fade[0]))
                    .max(cover(to_y.max(-inside)) * s(self.fade[1]));
            }
            let a_ink = s(self.ink_alpha) * stroke;
            // The glass first, then the ink on top of it.
            let alpha = a_fill + a_ink - a_fill * a_ink;
            let k = one / alpha.max(s(1e-6));
            let keep = a_fill * (one - a_ink);
            let mut rgb = [0, 1, 2].map(|c| (s(self.fill[c]) * keep + s(self.ink[c]) * a_ink) * k);
            let mut alpha = alpha;
            if let Some(shadow) = self
                .shadow
                .as_ref()
                .filter(|_| i + 4 > shaded.start && i < shaded.end)
            {
                // The shadow is soft, so it is looked up every fourth pixel and the pixels between follow in a line.
                let (xs4, ys4) = (x.array(), y.array());
                let here = *edge.get_or_insert_with(|| shadow.at(xs4[0], ys4[0]));
                let next = shadow.at(xs4[3] + xs4[3] - xs4[2], ys4[3] + ys4[3] - ys4[2]);
                edge = Some(next);
                let dark = F4::new([0.0, 0.25, 0.5, 0.75]) * s(next - here) + s(here);
                let dark = dark * (inside + s(0.5)).max(zero).min(one);
                // A shadow lies on the glass and darkens what is under it.
                let both = alpha + (one - alpha) * dark;
                let k = one / both.max(s(1e-6));
                rgb = [0, 1, 2].map(|c| (rgb[c] * alpha * (one - dark) + s(SHADOW[c]) * dark) * k);
                alpha = both;
            } else {
                edge = None;
            }
            for c in 0..3 {
                rgb[c].store(&mut layer.rgb[c][i..]);
            }
            alpha.store(&mut layer.alpha[i..]);
            (s(d0) + s(ds) * at).store(&mut layer.depth[i..]);
            i += 4;
        }
    }
}

/// Put layers over the paper from far to near, for one row. Where no layer
/// reaches, the pixel is paper.
pub fn compose_row(layers: &[&Layer], paper: u32, pixels: &mut [u32]) {
    const MOST: usize = 12;
    let mut active = [0usize; MOST];
    let mut count = 0;
    for (k, layer) in layers.iter().enumerate() {
        if !layer.span.is_empty() && count < MOST {
            active[count] = k;
            count += 1;
        }
    }
    let active = &active[..count];
    // The places where a layer begins or ends cut the row into stretches
    // in which the same layers are there.
    let mut cuts = [0usize; 2 * MOST + 2];
    let mut n = 1;
    for &k in active {
        cuts[n] = layers[k].span.start;
        cuts[n + 1] = layers[k].span.end;
        n += 2;
    }
    cuts[n] = pixels.len();
    n += 1;
    let cuts = &mut cuts[..n];
    order(cuts, |a, b| a < b);
    for pair in cuts.windows(2) {
        let (from, to) = (pair[0].min(pixels.len()), pair[1].min(pixels.len()));
        if from >= to {
            continue;
        }
        let mut here = [0usize; MOST];
        let mut m = 0;
        for &k in active {
            if layers[k].span.start <= from && layers[k].span.end >= to {
                here[m] = k;
                m += 1;
            }
        }
        if m == 0 {
            pixels[from..to].fill(paper);
            continue;
        }
        let here = &mut here[..m];
        // Most of a stretch has its layers in the same order, which the middle of it tells.
        let middle = (from + to) / 2;
        let key = |k: usize| {
            let layer = layers[k];
            if layer.alpha[middle] > 0.0 {
                layer.depth[middle] + layer.bias
            } else {
                f32::NEG_INFINITY
            }
        };
        order(here, |&a, &b| key(b).total_cmp(&key(a)).is_lt());
        let mut i = from;
        while i < to {
            let color = if let [k] = *here {
                blend_one(layers[k], i)
            } else {
                blend4(layers, here, i)
            };
            if i + 4 <= to {
                F4::pack(color[0], color[1], color[2], &mut pixels[i..i + 4]);
            } else {
                let mut last = [0u32; 4];
                F4::pack(color[0], color[1], color[2], &mut last);
                pixels[i..to].copy_from_slice(&last[..to - i]);
            }
            i += 4;
        }
    }
}

/// The colors of four pixels where one layer reaches, over paper.
fn blend_one(layer: &Layer, i: usize) -> [F4; 3] {
    let s = F4::splat;
    let alpha = F4::load(&layer.alpha[i..]);
    // Where nothing is, the layer may hold any number, so its color counts for nothing.
    let there = alpha.gt(s(0.0));
    [0, 1, 2].map(|c| {
        let paper = s(PAPER[c]);
        paper + (there.select(F4::load(&layer.rgb[c][i..]), paper) - paper) * alpha
    })
}

/// The colors of four pixels where the layers `here` all reach, over paper. `here` is
/// in the order that holds for most pixels, farthest first. A group of four in which some pixel
/// has them in another order is sorted.
fn blend4(layers: &[&Layer], here: &[usize], i: usize) -> [F4; 3] {
    let s = F4::splat;
    let zero = s(0.0);
    // Depth, alpha, red, green and blue of each layer.
    let mut stack = [[zero; 5]; 12];
    for (slot, &k) in stack.iter_mut().zip(here) {
        let layer = layers[k];
        // A layer with nothing there may hold any number, so its color counts for nothing.
        let alpha = F4::load(&layer.alpha[i..]);
        let there = alpha.gt(zero);
        *slot = [
            there.select(
                F4::load(&layer.depth[i..]) + s(layer.bias),
                s(f32::NEG_INFINITY),
            ),
            alpha,
            there.select(F4::load(&layer.rgb[0][i..]), zero),
            there.select(F4::load(&layer.rgb[1][i..]), zero),
            there.select(F4::load(&layer.rgb[2][i..]), zero),
        ];
    }
    let stack = &mut stack[..here.len()];
    // Is every pixel in the expected order? A layer that is not there fits anywhere.
    let mut ordered = zero.eq(zero);
    for k in 0..stack.len() {
        for l in k + 1..stack.len() {
            let (a, b) = (stack[k], stack[l]);
            ordered = ordered & (a[0].ge(b[0]) | a[1].le(zero) | b[1].le(zero));
        }
    }
    if !ordered.all() {
        // Sort every lane, farthest first, with a network of swaps.
        for end in (1..stack.len()).rev() {
            for k in 0..end {
                let swap = stack[k][0].lt(stack[k + 1][0]);
                for c in 0..5 {
                    let (a, b) = (stack[k][c], stack[k + 1][c]);
                    stack[k][c] = swap.select(b, a);
                    stack[k + 1][c] = swap.select(a, b);
                }
            }
        }
    }
    let mut color = [s(PAPER[0]), s(PAPER[1]), s(PAPER[2])];
    for layer in stack.iter() {
        for c in 0..3 {
            color[c] = color[c] + (layer[2 + c] - color[c]) * layer[1];
        }
    }
    color
}

/// Every kind of glass that a scene can have.
pub enum Glass {
    Ball(BallGlass),
    Tube(TubeGlass),
    Flat(Flat),
}

impl Glass {
    /// How many layers it paints.
    pub fn layers(&self) -> usize {
        match self {
            Glass::Flat(_) => 1,
            _ => 2,
        }
    }
}

/// Make the glass of the parts list. A ball that is not see-through is a solid
/// and belongs to the stacks.
pub fn parse(view: &View, parts: &[f64], light: Vec3) -> Vec<Glass> {
    use super::parts::{BALL, PANE, RECORD, TABLE, TUBE};
    use super::view::tame;
    let at = |r: &[f64], k: usize| tame(r[k], 0.0, 1e6);
    let color = |r: &[f64]| [0, 1, 2].map(|c| between(r[4 + c], 0.0, 255.0) as f32);
    let mut glass = Vec::new();
    for r in parts.as_chunks::<RECORD>().0 {
        let alpha = tame(r[7], 1.0, 1.0).max(0.0) as f32;
        let darker = |c: Color, by: f32| c.map(|v| v + (v.min(60.0) - v) * by);
        match r[0] {
            k if k == BALL && alpha < 0.999 => {
                let center = [at(r, 8), at(r, 9), at(r, 10)];
                let radius = at(r, 11).max(0.0);
                if radius > 0.0 {
                    let look = Look {
                        color: color(r),
                        alpha,
                        rim: at(r, 12) as f32,
                    };
                    glass.push(Glass::Ball(BallGlass::new(view, center, radius, look)));
                }
            }
            k if k == TUBE => {
                let frame = Frame::new(r[1], [r[2], r[3]]);
                let radius = at(r, 10).max(0.0);
                if radius > 0.0 {
                    let look = Look {
                        color: color(r),
                        alpha,
                        rim: at(r, 11) as f32,
                    };
                    let ends = [at(r, 8), at(r, 9)];
                    glass.push(Glass::Tube(TubeGlass::new(
                        view, frame, radius, ends, look, light,
                    )));
                }
            }
            k if k == PANE => {
                let (center, u, v) = (
                    [8, 9, 10].map(|k| at(r, k)),
                    [11, 12, 13].map(|k| at(r, k)),
                    [14, 15, 16].map(|k| at(r, k)),
                );
                let fill = color(r);
                let look = FlatLook {
                    fill,
                    alpha,
                    ink: darker(fill, 0.35),
                    ink_alpha: between(at(r, 18), 0.0, 1.0) as f32,
                    line: at(r, 17).max(0.0),
                    grid: 0.0,
                };
                glass.extend(Flat::new(view, center, u, v, [0.0, 0.0], look).map(Glass::Flat));
            }
            k if k == TABLE => {
                let (y, [x0, x1, z0, z1]) = (at(r, 8), [9, 10, 11, 12].map(|k| at(r, k)));
                let center = [(x0 + x1) / 2.0, y, (z0 + z1) / 2.0];
                let (u, v) = ([(x1 - x0) / 2.0, 0.0, 0.0], [0.0, 0.0, (z1 - z0) / 2.0]);
                let fill = color(r);
                let look = FlatLook {
                    fill,
                    alpha,
                    ink: fill.map(|c| c * 0.84),
                    ink_alpha: 0.7,
                    line: if r[15] > 0.0 { at(r, 15) } else { 1.0 },
                    grid: at(r, 13).max(0.0),
                };
                glass.extend(
                    Flat::new(view, center, u, v, [center[0], center[2]], look).map(|mut flat| {
                        flat.shadow_range =
                            ([x0, x1], [z0, z1], y, between(at(r, 14), 0.0, 1.0) as f32);
                        Glass::Flat(flat)
                    }),
                );
            }
            _ => {}
        }
    }
    glass
}
