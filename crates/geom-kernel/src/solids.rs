//! Paints solids that turn around an axis: slices, rings, a tube, a ball, a sheet that is
//! rolled out, and the glass, panes and table around them. Every pixel is worked out exactly: a
//! cylinder, a cone, a ball and a plane are never made of triangles, so circles stay round at every
//! size and the light is smooth.
//!
//! # How a picture is made
//!
//! The camera is orthographic, so all lines of sight are parallel. Parts that lie one after the other
//! along an axis (slices, rings, the stripes of a sheet) are met by a line of sight in that order.
//! The painter takes the part nearest to the viewer first and visits only the pixels inside its
//! outline that nothing has covered yet, so a pixel costs about one exact hit, whether there are 8
//! slices or 64. Parts that overlap along their axis, or turn around another axis line, are painted
//! as stacks of their own and put together afterwards.
//!
//! A pixel whose neighbors show another surface is an edge. It gets eight more lines of sight inside
//! it, which are exact hits as well, so edges have no steps. Where two surfaces look the same there is
//! nothing to smooth, and a gap between surfaces that is narrower than a pixel stays closed, because
//! it would only make dots that come and go. Thin lines where parts meet are drawn from the distance
//! to the border, which needs no extra lines of sight. Lines and the difference between the colors of
//! neighbors fade when the parts are only a few pixels wide, where they would beat against the pixels.
//!
//! Glass (the ball, the tube, panes and the table) has a depth and an alpha at every pixel. All layers,
//! solids and glass, are put over the paper from far to near, by comparing their depths at the pixel. A solid
//! counts as a little nearer than glass that lies on it, so that the two never flicker. The table also
//! gets a soft shadow of the solids, made in the coordinates of the table and looked up at every pixel.
//!
//! # The numbers that JavaScript sends
//!
//! `camera`: yaw and pitch in radians, pixels per unit, the point in the middle of the picture
//! (x, y, z), and the screen pixels per CSS pixel. The world has x to the right, y up and z toward
//! the viewer at yaw 0. `eye = (sin yaw cos pitch, sin pitch, cos yaw cos pitch)`,
//! `right = (cos yaw, 0, -sin yaw)`, `up = (-sin yaw sin pitch, cos pitch, -cos yaw sin pitch)`.
//!
//! `parts`: 32 numbers for each part (`RECORD`). A point beside the x-axis is
//! `(x, r cos t, r sin t)`. A part with `axis` 1 turns around the y-axis, and its angle starts
//! one step along: the point is `(r sin t, y, r cos t)`. `p` and `q` say where the axis line runs: `p, q` are
//! (y, z) for the x-axis and (z, x) for the y-axis.
//!
//! | number | meaning |
//! | :--- | :--- |
//! | 0 | kind: 1 slice, 2 skin, 3 sheet, 4 ball, 5 tube, 6 pane, 7 table |
//! | 1, 2, 3 | axis (0 x, 1 y), p, q |
//! | 4, 5, 6, 7 | red, green, blue (0 to 255), alpha (0 to 1) |
//!
//! * slice: 8, 9 the ends of the axis range, 10, 11 the outer radius at both ends (a sphere: its
//!   radius in 10), 12, 13 the radius of the hole at both ends, 14, 15 the start and the end of the turn
//!   that is there in radians (a range of 2 pi or more is a whole turn, a range of 0 is a flat strip),
//!   16, 17, 18 the color of the flat faces where the wedge is missing, 19 shape (0 cone, 1 sphere), 20 the
//!   middle of the sphere on the axis, 21 how dark the thin line at the ends is (0 to 1), 22 how much of
//!   its light the wall takes from the solid that the slice is cut from (0 to 1), 23, 24 and 25, 26 the
//!   normal of that solid at the low and at the high end as (along the axis, away from it).
//! * skin (a surface without an inside): 10, 11 the first corner and the number of corners in `profiles`
//!   (or, with 19 set to 1, a band of a sphere as for a slice with 8, 9 the ends), 14, 15 the turn, 21 the
//!   line, 22 how much whiter the inside is (0.35).
//! * sheet: 8, 9 the ends of the axis range, 10 the radius, 11 the curvature kappa (0 is flat), 12 how
//!   far the strip reaches to both sides of its bottom along the circle (pi radius), 21 the line, 22 the pale inside.
//!   It lies on the circle `kappa (p^2 + q^2) = 2 p`, from the bottom at (p, q) = (0, 0), which is where the axis line runs.
//! * ball: 8, 9, 10 the middle, 11 the radius, 12 how much denser the glass is at its outline. A ball with
//!   an alpha of 1 is a solid.
//! * tube: 8, 9 the ends, 10 the radius, 11 the denser outline.
//! * pane: 8, 9, 10 the middle, 11 to 13 and 14 to 16 the two half sides as vectors, 17 the width of the
//!   frame in CSS pixels, 18 the alpha of the frame.
//! * table: 8 the height y, 9, 10 the x range, 11, 12 the z range, 13 the distance between grid lines
//!   (0: none), 14 how dark the shadow is (0 to 1), 15 the width of the lines in CSS pixels.
//!
//! The alpha of a slice, a skin or a sheet fades its first surface and the shadow with it. Numbers left over
//! at the end of a list are ignored, and a picture of no pixels, or of more than 2^26, stays empty.
//!
//! `profiles`: 4 numbers for each corner of a skin: the place on the axis, the radius, and the normal
//! as its parts along the axis and away from it. The light follows the normal, so a skin from a few
//! corners still looks smooth.

// Comparisons like `!(a < b)` are meant: unlike `a >= b` they are also true when a number is not a number.
#![allow(clippy::neg_cmp_op_on_partial_ord)]

mod glass;
mod hit;
mod kernel;
mod outline;
mod parts;
mod shadow;
mod simd;
mod stack;
mod view;

use crate::scene::{PAPER, pack};
use glass::{Glass, Layer, compose_row};
use stack::Scan;
use view::{View, tame};

/// The light comes from the upper left and the front (x, y, z).
const LIGHT: [f64; 3] = [-0.36, 0.75, 0.55];

/// Memory that stays from one picture to the next, so that painting never waits for it.
#[derive(Default)]
pub struct Work {
    /// Three rows for each stack: the row above, this row and the one below.
    scans: Vec<[Scan; 3]>,
    rows: Vec<[Layer; 3]>,
    glass: Vec<Layer>,
}

pub struct Solids {
    view: View,
    stacks: Vec<parts::Stack>,
    glass: Vec<Glass>,
    /// The direction to the light as (right, up, away from the viewer).
    light: [f32; 3],
}

impl Solids {
    /// `camera` is yaw, pitch, pixels per unit, the point in the middle of the
    /// picture (x, y, z) and the screen pixels per CSS pixel. `parts` has
    /// `parts::RECORD` numbers for each part, and `profiles` the corners of skins.
    pub fn new(
        width: usize,
        height: usize,
        camera: &[f64; 7],
        parts: &[f64],
        profiles: &[f64],
    ) -> Solids {
        let view = View::new(width, height, camera);
        let light = {
            let l = LIGHT;
            let k = 1.0 / view::dot(l, l).sqrt();
            l.map(|c| c * k)
        };
        let stacks = parts::parse(&view, parts, profiles, light);
        let mut glass = glass::parse(&view, parts, light);
        // A solid that fades throws a fading shadow.
        let shown = stacks
            .iter()
            .flat_map(|s| &s.items)
            .fold(0.0f32, |m, item| m.max(item.alpha));
        // Its softness is counted in CSS pixels, so it is the same at every density.
        let css = view.scale / view.density;
        let mut made = Vec::new();
        for (k, g) in glass.iter().enumerate() {
            if let Glass::Flat(flat) = g {
                let (x, z, y, strength) = flat.shadow_range;
                if strength > 0.0 {
                    let shadow =
                        shadow::Shadow::new(&stacks, &glass, light, y, x, z, css, strength * shown);
                    made.push((k, shadow));
                }
            }
        }
        for (k, shadow) in made {
            if let Glass::Flat(flat) = &mut glass[k] {
                flat.shadow = shadow;
            }
        }
        let screen = [view.right, view.up, view.dir].map(|axis| view::dot(light, axis) as f32);
        Solids {
            view,
            stacks,
            glass,
            light: screen,
        }
    }

    /// Paint the picture, or with `ids` a picture of which face is in front
    /// at every pixel, for tests: the part number plus one times 256, plus the face.
    pub fn paint(&self, work: &mut Work, ids: bool, pixels: &mut [u32]) {
        let (width, height) = (self.view.width, self.view.height);
        work.scans.resize_with(self.stacks.len(), Default::default);
        work.rows.resize_with(self.stacks.len(), Default::default);
        for (scans, rows) in work.scans.iter_mut().zip(&mut work.rows) {
            for (scan, row) in scans.iter_mut().zip(rows) {
                // Nothing of the picture before is left, whatever its size was.
                scan.resize(width);
                scan.reset();
                row.resize(width);
                row.span = 0..0;
            }
        }
        // A solid is a little closer than glass that lies on it, so that they never flicker.
        let bias = -0.75 / self.view.scale as f32;
        for rows in &mut work.rows {
            for row in rows {
                row.bias = bias;
            }
        }
        work.glass
            .resize_with(self.glass.iter().map(Glass::layers).sum(), Layer::default);
        for layer in &mut work.glass {
            layer.resize(width);
        }
        let mut at = 0;
        for glass in &self.glass {
            let layers = &mut work.glass[at..at + glass.layers()];
            match glass {
                Glass::Ball(ball) => ball.prepare(layers),
                Glass::Tube(tube) => tube.prepare(layers),
                Glass::Flat(_) => {}
            }
            at += glass.layers();
        }
        let paper = pack(PAPER);
        // Row j + 1 is scanned before row j is finished, because an edge needs both neighbors.
        for j in 0..=height {
            for ((stack, scans), rows) in
                self.stacks.iter().zip(&mut work.scans).zip(&mut work.rows)
            {
                let (scan, layer) = (&mut scans[j % 3], &mut rows[j % 3]);
                if j < height {
                    let range = stack.plan(j, width, scan);
                    stack.scan(range, !ids, scan, layer, j);
                } else {
                    scan.clear();
                    layer.span = 0..0;
                }
            }
            if j == 0 {
                continue;
            }
            let row = j - 1;
            let pixels = &mut pixels[row * width..(row + 1) * width];
            if ids {
                self.faces(work, row, pixels);
                continue;
            }
            for ((stack, scans), ring) in self.stacks.iter().zip(&work.scans).zip(&mut work.rows) {
                let ids = [(row + 2) % 3, row % 3, (row + 1) % 3].map(|n| &scans[n]);
                let [l0, l1, l2] = ring;
                let (above, here, below) = match row % 3 {
                    0 => (&*l2, l0, &*l1),
                    1 => (&*l0, l1, &*l2),
                    _ => (&*l1, l2, &*l0),
                };
                stack.resolve(row, ids, [above, below], width, here);
            }
            let mut at = 0;
            for glass in &self.glass {
                let layers = &mut work.glass[at..at + glass.layers()];
                match glass {
                    Glass::Ball(ball) => ball.paint(row, self.light, layers),
                    Glass::Tube(tube) => tube.paint(row, width, layers),
                    Glass::Flat(flat) => flat.paint(row, width, &mut layers[0]),
                }
                at += glass.layers();
            }
            let layers: Vec<&Layer> = work
                .rows
                .iter()
                .map(|rows| &rows[row % 3])
                .chain(&work.glass)
                .collect();
            compose_row(&layers, paper, pixels);
        }
    }

    /// One row of the picture of faces.
    fn faces(&self, work: &Work, row: usize, pixels: &mut [u32]) {
        for (i, pixel) in pixels.iter_mut().enumerate() {
            let mut best = (f32::INFINITY, None);
            for (k, scans) in work.scans.iter().enumerate() {
                let scan = &scans[row % 3];
                if scan.id[i + 1] != 0.0 && work.rows[k][row % 3].depth[i] < best.0 {
                    best = (work.rows[k][row % 3].depth[i], Some(k));
                }
            }
            *pixel = match best.1 {
                Some(k) => {
                    let id = work.scans[k][row % 3].id[i + 1] as u32;
                    0xff00_0000 | (id >> 4) << 8 | id & 15
                }
                None => 0xff00_0000,
            };
        }
    }
}

/// Read the camera from a list of numbers, filling in what is missing.
pub fn camera_from(list: &[f64]) -> [f64; 7] {
    let mut camera = [0.0, 0.0, 1.0, 0.0, 0.0, 0.0, 1.0];
    for (slot, &n) in camera.iter_mut().zip(list) {
        *slot = tame(n, *slot, 1e9);
    }
    camera
}

#[cfg(test)]
mod tests;
