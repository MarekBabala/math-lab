//! The soft shadow of the solids and of the glass on the table. Light comes from one direction, so
//! every circle around an axis throws an ellipse on the table. The painter makes a small picture of
//! the shadow in the coordinates of the table, softens it, and the table looks it up at every pixel.
//!
//! A shadow is darkest where a solid touches the table and gets paler with the height of whatever
//! throws it, as the shadow of a light that is not a point does.

use super::glass::Glass;
use super::outline::{hull, sort_pairs};
use super::parts::{Item, Shape, Stack, turn_pieces};
use super::view::{Frame, Vec3, between32};

pub struct Shadow {
    /// The corner of the picture of the shadow, in table coordinates, and its cell size.
    pub x0: f32,
    pub z0: f32,
    pub cell: f32,
    pub inverse: f32,
    pub width: usize,
    pub height: usize,
    /// How far the table turns toward the shadow color in each cell, from 0 to 1.
    pub dark: Vec<f32>,
}

/// Cells in one direction at most, and the least width of a cell in CSS pixels.
const MOST: usize = 192;
const LEAST: f32 = 4.0;

/// The shadow right under a solid that touches the table turns the table this far toward the shadow color.
const CONTACT: f32 = 0.4;
/// The shadow of a thing this many CSS pixels above the table is only half as dark.
const HALF: f32 = 400.0;
/// How far the edge of a shadow reaches into the light, in CSS pixels.
const SOFT: f32 = 12.0;
/// Glass throws a faint shadow, this much of what a solid throws.
const GLASS: f32 = 0.25;

/// How high above the table the thing is that throws the shadow at a place of the table, in units: `at` in the
/// middle `center`, and `slope` more for each unit that the place lies further along x and z.
#[derive(Clone, Copy)]
struct Rise {
    center: [f32; 2],
    at: f32,
    slope: [f32; 2],
}

impl Rise {
    fn at(&self, x: f32, z: f32) -> f32 {
        (self.at + self.slope[0] * (x - self.center[0]) + self.slope[1] * (z - self.center[1]))
            .max(0.0)
    }

    /// A plane through points of the table with their heights, as far as they span one: else their mean.
    fn fit(points: &[([f64; 2], f64)]) -> Rise {
        let n = points.len().max(1) as f64;
        let sum = points
            .iter()
            .fold([0.0; 3], |s, &([x, z], h)| [s[0] + x, s[1] + z, s[2] + h]);
        let [mx, mz, mh] = sum.map(|c| c / n);
        let (mut xx, mut xz, mut zz, mut xh, mut zh) = (0.0, 0.0, 0.0, 0.0, 0.0);
        for &([x, z], h) in points {
            let (dx, dz, dh) = (x - mx, z - mz, h - mh);
            (xx, xz, zz) = (xx + dx * dx, xz + dx * dz, zz + dz * dz);
            (xh, zh) = (xh + dx * dh, zh + dz * dh);
        }
        let det = xx * zz - xz * xz;
        let slope = if det.abs() > 1e-9 * (xx * zz).max(1e-18) {
            [(xh * zz - zh * xz) / det, (zh * xx - xh * xz) / det]
        } else {
            [0.0; 2]
        };
        Rise {
            center: [mx as f32, mz as f32],
            at: mh as f32,
            slope: slope.map(|c| c as f32),
        }
    }
}

/// One ellipse on the table: the middle, and the two half axes as vectors, all in (x, z).
struct Ellipse {
    center: [f32; 2],
    // The inverse of the matrix [u1 u2], for testing points.
    inverse: [f32; 4],
    // The extent in z.
    reach_z: f32,
    radius: f32,
    rise: Rise,
}

/// What throws shadows of one kind.
#[derive(Default)]
struct Casters {
    ellipses: Vec<Ellipse>,
    segments: Vec<([[f32; 2]; 2], f32)>,
    polygons: Vec<(Vec<[f32; 2]>, Rise)>,
}

impl Casters {
    fn is_empty(&self) -> bool {
        self.ellipses.is_empty() && self.segments.is_empty() && self.polygons.is_empty()
    }
}

/// Where the shadows fall: the direction to the light and the height of the table.
#[derive(Clone, Copy)]
struct Setup {
    light: Vec3,
    table: f64,
}

impl Setup {
    /// A point of the table below the point `w`, along the light, and the height of `w` above the table.
    fn onto_table(&self, w: Vec3) -> ([f64; 2], f64) {
        let h = w[1] - self.table;
        let k = h / self.light[1];
        ([w[0] - k * self.light[0], w[2] - k * self.light[2]], h)
    }

    /// The shadow of a disc through `center` whose plane has the normal `along`, with the half axes `p` and `q`.
    fn disc(&self, center: Vec3, along: Vec3, p: Vec3, q: Vec3, radius: f64) -> Option<Ellipse> {
        if radius <= 0.0 {
            return None;
        }
        let light = self.light;
        let (middle, height) = self.onto_table(center);
        // The circle's two directions thrown on the table.
        let throw = |e: Vec3| -> [f64; 2] {
            let k = e[1] / light[1];
            [e[0] - k * light[0], e[2] - k * light[2]]
        };
        let (u1, u2) = (throw(p), throw(q));
        let det = u1[0] * u2[1] - u1[1] * u2[0];
        // A circle seen along the light edge on is a line: give it a little width.
        let det = if det.abs() < 0.05 {
            0.05f64.copysign(if det == 0.0 { 1.0 } else { det })
        } else {
            det
        };
        let inverse = [u2[1] / det, -u2[0] / det, -u1[1] / det, u1[0] / det];
        let reach = radius * (u1[1] * u1[1] + u2[1] * u2[1]).sqrt();
        // Where the light meets the plane of the disc, above each place of the table.
        let slant = super::view::dot(light, along);
        let slope = if slant.abs() > 0.05 {
            [-light[1] * along[0] / slant, -light[1] * along[2] / slant]
        } else {
            [0.0; 2]
        };
        Some(Ellipse {
            center: middle.map(|c| c as f32),
            inverse: inverse.map(|c| c as f32),
            reach_z: reach as f32,
            radius: radius as f32,
            rise: Rise {
                center: middle.map(|c| c as f32),
                at: height as f32,
                slope: slope.map(|c| c as f32),
            },
        })
    }

    /// The hull of points thrown on the table, as a polygon or, if it is a line, a segment.
    fn hulled(&self, world: &[Vec3], out: &mut Casters) {
        let thrown: Vec<([f64; 2], f64)> = world.iter().map(|&w| self.onto_table(w)).collect();
        let mut points: Vec<[f64; 2]> = thrown.iter().map(|t| t.0).collect();
        let corners = hull(&mut points);
        let single = |p: &[f64; 2]| [p[0] as f32, p[1] as f32];
        let rise = Rise::fit(&thrown);
        if corners.len() >= 3 {
            out.polygons
                .push((corners.iter().map(single).collect(), rise));
        } else if corners.len() == 2 {
            out.segments
                .push(([single(&corners[0]), single(&corners[1])], rise.at));
        }
    }

    /// The shadow of a point list in a circle: the circle's points, in the local coordinates of `frame`.
    fn circle(frame: &Frame, a: f64, radius: f64, turn: [f64; 2], steps: usize) -> Vec<Vec3> {
        (0..=steps)
            .map(|m| {
                let angle = turn[0] + (turn[1] - turn[0]) * m as f64 / steps as f64;
                frame.world([a, radius * angle.cos(), radius * angle.sin()])
            })
            .collect()
    }

    /// What one item throws.
    fn item(&self, stack: &Stack, item: &Item, step: f64, out: &mut Casters) {
        let frame = &stack.frame;
        let [a0, a1] = [item.a[0] as f64, item.a[1] as f64];
        match &item.shape {
            Shape::Sheet(sheet) => {
                // Its edge curve moves along the axis, so every point of the curve throws a
                // segment, and two neighbours throw a piece of the table between them.
                let n = 24;
                let mut before: Option<[Vec3; 2]> = None;
                for k in 0..=n {
                    let s = sheet.half as f64 * (2.0 * k as f64 / n as f64 - 1.0);
                    let [p, q] = sheet.at(s);
                    let ends = [a0, a1].map(|a| frame.world([a, p, q]));
                    if let Some(b) = before {
                        self.hulled(&[b[0], b[1], ends[1], ends[0]], out);
                    }
                    before = Some(ends);
                }
            }
            Shape::Slice(_) | Shape::Band(_) => {
                let (round, wedge) = match &item.shape {
                    Shape::Slice(s) => (s.outer, s.wedge),
                    Shape::Band(b) => (b.round, b.wedge),
                    Shape::Sheet(_) => return,
                };
                let count = (((a1 - a0) / step).ceil() as usize).clamp(1, 64);
                if wedge.is_some() {
                    // Only the part that is there throws a shadow: its pieces are convex, so each is the hull of its corners.
                    for turn in turn_pieces(wedge) {
                        let mut points: Vec<Vec3> = Vec::new();
                        for k in 0..=count {
                            let a = a0 + (a1 - a0) * k as f64 / count as f64;
                            let radius = round.radius(a as f32, item.a[0], item.a[1]) as f64;
                            points.push(frame.world([a, 0.0, 0.0]));
                            points.extend(Self::circle(frame, a, radius, turn, 12));
                        }
                        self.hulled(&points, out);
                    }
                    return;
                }
                for k in 0..=count {
                    let a = a0 + (a1 - a0) * k as f64 / count as f64;
                    let radius = round.radius(a as f32, item.a[0], item.a[1]) as f64;
                    let ellipse = self.disc(
                        frame.world([a, 0.0, 0.0]),
                        frame.along,
                        frame.p,
                        frame.q,
                        radius,
                    );
                    out.ellipses.extend(ellipse);
                }
            }
        }
    }

    /// What a piece of glass throws.
    fn glass(&self, glass: &Glass, out: &mut Casters) {
        match glass {
            Glass::Ball(ball) => {
                // A ball throws the shadow of the great circle that faces the light.
                let l = self.light;
                let p = if l[0].abs() < 0.9 {
                    [1.0, 0.0, 0.0]
                } else {
                    [0.0, 0.0, 1.0]
                };
                let cross = |a: Vec3, b: Vec3| {
                    [
                        a[1] * b[2] - a[2] * b[1],
                        a[2] * b[0] - a[0] * b[2],
                        a[0] * b[1] - a[1] * b[0],
                    ]
                };
                let q = cross(l, p);
                let length = super::view::dot(q, q).sqrt();
                let q = q.map(|c| c / length);
                let p = cross(q, l);
                out.ellipses
                    .extend(self.disc(ball.center, l, p, q, ball.world_radius));
            }
            Glass::Tube(tube) => {
                let mut points = Vec::new();
                for end in tube.a {
                    points.extend(Self::circle(
                        &tube.frame,
                        end as f64,
                        tube.world_radius,
                        [0.0, std::f64::consts::TAU],
                        24,
                    ));
                }
                self.hulled(&points, out);
            }
            Glass::Flat(_) => {}
        }
    }
}

impl Shadow {
    /// `light` points toward the light. `table` is the height of the table and `x` and `z` its range,
    /// `scale` the CSS pixels per unit, `strength` how dark the shadow of a solid is at most (0 to 1).
    #[allow(clippy::too_many_arguments)]
    pub fn new(
        stacks: &[Stack],
        glass: &[Glass],
        light: Vec3,
        table_y: f64,
        x: [f64; 2],
        z: [f64; 2],
        scale: f64,
        strength: f32,
    ) -> Option<Shadow> {
        if !(light[1] > 0.05) || strength <= 0.0 {
            return None;
        }
        let setup = Setup {
            light,
            table: table_y,
        };
        // Distances between samples along an axis, in units: the shadow is blurred, so a few pixels do.
        let step = 8.0 / scale;
        let (mut solid, mut faint) = (Casters::default(), Casters::default());
        for stack in stacks {
            for item in &stack.items {
                setup.item(stack, item, step, &mut solid);
            }
        }
        for g in glass {
            setup.glass(g, &mut faint);
        }
        if solid.is_empty() && faint.is_empty() {
            return None;
        }
        // The box around everything, with room for the blur.
        let (mut lo, mut hi) = ([f32::INFINITY; 2], [f32::NEG_INFINITY; 2]);
        for c in [&solid, &faint] {
            for e in &c.ellipses {
                let r = e.reach_z.max(e.radius * 2.0) + e.radius;
                for k in 0..2 {
                    lo[k] = lo[k].min(e.center[k] - r);
                    hi[k] = hi[k].max(e.center[k] + r);
                }
            }
            let corners = c
                .segments
                .iter()
                .flat_map(|s| s.0.iter())
                .chain(c.polygons.iter().flat_map(|p| p.0.iter()));
            for p in corners {
                for k in 0..2 {
                    lo[k] = lo[k].min(p[k]);
                    hi[k] = hi[k].max(p[k]);
                }
            }
        }
        // Two passes of the blur reach further than its radius: leave room, or the shadow ends in a step.
        let room = SOFT / scale as f32;
        let lo = [lo[0].max(x[0] as f32) - room, lo[1].max(z[0] as f32) - room];
        let hi = [hi[0].min(x[1] as f32) + room, hi[1].min(z[1] as f32) + room];
        if !(hi[0] > lo[0] && hi[1] > lo[1]) {
            return None;
        }
        let cell = ((hi[0] - lo[0]).max(hi[1] - lo[1]) / MOST as f32).max(LEAST / scale as f32);
        let (width, height) = (
            ((hi[0] - lo[0]) / cell).ceil() as usize + 1,
            ((hi[1] - lo[1]) / cell).ceil() as usize + 1,
        );
        let mut shadow = Shadow {
            x0: lo[0],
            z0: lo[1],
            cell,
            inverse: 1.0 / cell,
            width,
            height,
            dark: vec![0.0; width * height],
        };
        let px = scale as f32;
        let one = |casters: &Casters, weight: f32| -> Vec<f32> {
            if casters.is_empty() {
                return vec![0.0; width * height];
            }
            let (mut cover, rise) = shadow.draw(casters);
            shadow.soften(&mut cover, &rise, px, weight * strength);
            cover
        };
        let solid_dark = one(&solid, 1.0);
        let faint_dark = one(&faint, GLASS);
        for (d, (a, b)) in shadow
            .dark
            .iter_mut()
            .zip(solid_dark.iter().zip(&faint_dark))
        {
            // Two shadows on top of each other darken less than their sum.
            *d = 1.0 - (1.0 - a) * (1.0 - b);
        }
        Some(shadow)
    }

    /// Fill the cells that the casters cover: how much of each cell, and how high the lowest thing is that covers it.
    fn draw(&self, casters: &Casters) -> (Vec<f32>, Vec<f32>) {
        let mut cover = vec![0.0; self.width * self.height];
        let mut rise = vec![f32::INFINITY; self.width * self.height];
        // Every cell row is looked at in several places, so that its edge in z is not stepped.
        const SUB: usize = 2;
        let mut spans: Vec<[f64; 2]> = Vec::new();
        // The same ranges with the height that goes with them, for the cells that they touch.
        let mut heights: Vec<([f32; 2], Rise)> = Vec::new();
        for row in 0..self.height {
            for sub in 0..SUB {
                let z = self.z0 + (row as f32 + (sub as f32 + 0.5) / SUB as f32) * self.cell;
                spans.clear();
                heights.clear();
                let mut add = |span: [f32; 2], rise: Rise| {
                    spans.push([span[0] as f64, span[1] as f64]);
                    heights.push((span, rise));
                };
                for e in &casters.ellipses {
                    let dz = z - e.center[1];
                    if dz.abs() > e.reach_z {
                        continue;
                    }
                    // |inverse (dx, dz)| <= radius is a quadratic in dx.
                    let [a, b, c, d] = e.inverse;
                    let qa = a * a + c * c;
                    let qb = a * b + c * d;
                    let qc = b * b + d * d;
                    // qa dx² + 2 qb dz dx + qc dz² <= r²
                    let disc = qb * qb * dz * dz - qa * (qc * dz * dz - e.radius * e.radius);
                    if disc < 0.0 || qa < 1e-12 {
                        continue;
                    }
                    let root = disc.sqrt();
                    let (l, r) = ((-qb * dz - root) / qa, (-qb * dz + root) / qa);
                    add([e.center[0] + l, e.center[0] + r], e.rise);
                }
                for &(s, at) in &casters.segments {
                    // A segment lies between two z; it covers the row where z crosses it.
                    let ([x0, z0], [x1, z1]) = (s[0], s[1]);
                    let half = self.cell * 0.5;
                    let (lo, hi) = (z0.min(z1) - half, z0.max(z1) + half);
                    if z < lo || z > hi {
                        continue;
                    }
                    let u = if (z1 - z0).abs() < 1e-9 {
                        0.5
                    } else {
                        between32((z - z0) / (z1 - z0), 0.0, 1.0)
                    };
                    let x = x0 + (x1 - x0) * u;
                    let (xa, xb) = (x0.min(x1), x0.max(x1));
                    // A slanted segment is wider in a row, and a flat one is as long as it is.
                    let spread = if (z1 - z0).abs() < 1e-9 {
                        (xb - xa) / 2.0
                    } else {
                        ((x1 - x0) / (z1 - z0)).abs() * self.cell / 2.0
                    };
                    let rise = Rise {
                        center: [x, z],
                        at,
                        slope: [0.0; 2],
                    };
                    add([x - spread.max(half), x + spread.max(half)], rise);
                }
                for (polygon, rise) in &casters.polygons {
                    let (mut lo, mut hi) = (f32::INFINITY, f32::NEG_INFINITY);
                    for (k, &[x0, z0]) in polygon.iter().enumerate() {
                        let [x1, z1] = polygon[(k + 1) % polygon.len()];
                        if (z0 <= z && z <= z1) || (z1 <= z && z <= z0) {
                            let flat = (z1 - z0).abs() < 1e-9;
                            let x = if flat {
                                x0.min(x1)
                            } else {
                                x0 + (x1 - x0) * (z - z0) / (z1 - z0)
                            };
                            lo = lo.min(x);
                            hi = hi.max(if flat { x0.max(x1) } else { x });
                        }
                    }
                    if lo <= hi {
                        add([lo, hi], *rise);
                    }
                }
                if sub == 0 {
                    for &(span, r) in &heights {
                        let first = ((span[0] - self.x0) * self.inverse).floor().max(0.0) as usize;
                        let last = (((span[1] - self.x0) * self.inverse).floor().max(0.0) as usize)
                            .min(self.width - 1);
                        for k in first..=last {
                            let h = r.at(self.x0 + (k as f32 + 0.5) * self.cell, z);
                            let slot = &mut rise[row * self.width + k];
                            *slot = slot.min(h);
                        }
                    }
                }
                sort_pairs(&mut spans);
                let mut merged: Option<[f32; 2]> = None;
                let weight = 1.0 / SUB as f32;
                let put = |span: [f32; 2], cover: &mut Vec<f32>| {
                    let (a, b) = (
                        (span[0] - self.x0) / self.cell,
                        (span[1] - self.x0) / self.cell,
                    );
                    let (first, last) = (
                        a.floor().max(0.0) as usize,
                        (b.floor().max(0.0) as usize).min(self.width - 1),
                    );
                    for k in first..=last {
                        let left = a.max(k as f32);
                        let right = b.min(k as f32 + 1.0);
                        if right > left {
                            cover[row * self.width + k] += (right - left) * weight;
                        }
                    }
                };
                for span in spans.iter().map(|s| [s[0] as f32, s[1] as f32]) {
                    merged = match merged {
                        Some(m) if span[0] <= m[1] => Some([m[0], m[1].max(span[1])]),
                        Some(m) => {
                            put(m, &mut cover);
                            Some(span)
                        }
                        None => Some(span),
                    };
                }
                if let Some(m) = merged {
                    put(m, &mut cover);
                }
            }
        }
        (cover, rise)
    }

    /// Turn what the casters cover into how dark the table is, at most `strength`: a thing that is high above
    /// the table throws a paler shadow, so the shadow is darkest where a solid touches the table.
    fn soften(&self, cover: &mut [f32], rise: &[f32], px: f32, strength: f32) {
        for (c, &height) in cover.iter_mut().zip(rise) {
            let height = if height.is_finite() { height * px } else { 0.0 };
            *c = c.min(1.0) * strength * CONTACT / (1.0 + height / HALF);
        }
        let reach = (SOFT / (self.cell * px) / 2.0).round() as usize;
        smooth(cover, self.width, self.height, reach.max(1));
    }

    /// How dark the table is at the place (x, z). Outside the box it is not dark.
    pub fn at(&self, x: f32, z: f32) -> f32 {
        let (u, v) = (
            (x - self.x0) * self.inverse - 0.5,
            (z - self.z0) * self.inverse - 0.5,
        );
        if !(u >= 0.0 && v >= 0.0 && u < (self.width - 1) as f32 && v < (self.height - 1) as f32) {
            return 0.0;
        }
        let (i, j) = (u as usize, v as usize);
        let (fu, fv) = (u - i as f32, v - j as f32);
        let at = j * self.width + i;
        let top = self.dark[at] + (self.dark[at + 1] - self.dark[at]) * fu;
        let bottom = self.dark[at + self.width]
            + (self.dark[at + self.width + 1] - self.dark[at + self.width]) * fu;
        top + (bottom - top) * fv
    }
}

/// Two passes of a box blur in each direction, which makes the edge soft and smooth. `radius` is in cells.
fn smooth(values: &mut [f32], width: usize, height: usize, radius: usize) {
    let mut other = vec![0.0f32; values.len()];
    for _ in 0..2 {
        blur(values, &mut other, height, width, 1, width, radius);
        blur(&other, values, width, height, width, 1, radius);
    }
}

/// A box blur of `lines` lines of `length` numbers, which are `step` apart in a line and `next` apart from line to line.
fn blur(
    from: &[f32],
    to: &mut [f32],
    lines: usize,
    length: usize,
    step: usize,
    next: usize,
    r: usize,
) {
    let norm = 1.0 / (2 * r + 1) as f32;
    for line in 0..lines {
        let at = |k: usize| line * next + k * step;
        // The sum of the numbers from k - r to k + r, with nothing beyond the ends.
        let mut sum: f32 = (0..=r.min(length - 1)).map(|k| from[at(k)]).sum();
        for k in 0..length {
            to[at(k)] = sum * norm;
            if k + r + 1 < length {
                sum += from[at(k + r + 1)];
            }
            if k >= r {
                sum -= from[at(k - r)];
            }
        }
    }
}
