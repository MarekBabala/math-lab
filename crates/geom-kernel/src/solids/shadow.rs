//! The soft shadow of the solids on the table. Light comes from one direction, so
//! every circle around an axis throws an ellipse on the table. The painter makes a
//! small picture of the shadow in the coordinates of the table, blurs it, and the
//! table looks it up at every pixel.

use super::outline::{hull, sort_pairs};
use super::parts::{Item, Shape, Stack, turn_pieces};
use super::view::{Vec3, between32};

pub struct Shadow {
    /// The corner of the picture of the shadow, in table coordinates, and its cell size.
    pub x0: f32,
    pub z0: f32,
    pub cell: f32,
    pub inverse: f32,
    pub width: usize,
    pub height: usize,
    /// How dark each cell is, from 0 to 1.
    pub cover: Vec<f32>,
}

/// Cells in one direction at most.
const MOST: usize = 192;

/// One ellipse on the table: the middle, and the two half axes as vectors, all in (x, z).
struct Ellipse {
    center: [f32; 2],
    // The inverse of the matrix [u1 u2], for testing points.
    inverse: [f32; 4],
    // The extent in z.
    reach_z: f32,
    radius: f32,
}

impl Shadow {
    /// `light` points toward the light. `table` is the height of the table and its x and z range,
    /// `scale` the CSS pixels per unit.
    pub fn new(
        stacks: &[Stack],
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
        let mut ellipses = Vec::new();
        // Distances between samples along an axis, in units: the shadow is blurred, so a few pixels do.
        let step = 8.0 / scale;
        let mut segments: Vec<[[f32; 2]; 2]> = Vec::new();
        let mut polygons: Vec<Vec<[f32; 2]>> = Vec::new();
        for stack in stacks {
            for item in &stack.items {
                circles(
                    stack,
                    item,
                    light,
                    table_y,
                    step,
                    &mut ellipses,
                    &mut segments,
                    &mut polygons,
                );
            }
        }
        if ellipses.is_empty() && segments.is_empty() && polygons.is_empty() {
            return None;
        }
        // The box around everything, with room for the blur.
        let (mut lo, mut hi) = ([f32::INFINITY; 2], [f32::NEG_INFINITY; 2]);
        for e in &ellipses {
            let r = e.reach_z.max(e.radius * 2.0) + e.radius;
            for k in 0..2 {
                lo[k] = lo[k].min(e.center[k] - r);
                hi[k] = hi[k].max(e.center[k] + r);
            }
        }
        for p in segments.iter().flatten().chain(polygons.iter().flatten()) {
            for k in 0..2 {
                lo[k] = lo[k].min(p[k]);
                hi[k] = hi[k].max(p[k]);
            }
        }
        // Two passes of the blur reach further than its radius: leave room, or the shadow ends in a step.
        let blur = 14.0 / scale as f32;
        let room = 2.5 * blur;
        let lo = [lo[0].max(x[0] as f32) - room, lo[1].max(z[0] as f32) - room];
        let hi = [hi[0].min(x[1] as f32) + room, hi[1].min(z[1] as f32) + room];
        if !(hi[0] > lo[0] && hi[1] > lo[1]) {
            return None;
        }
        let cell = ((hi[0] - lo[0]).max(hi[1] - lo[1]) / MOST as f32).max(5.0 / scale as f32);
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
            cover: vec![0.0; width * height],
        };
        shadow.draw(&ellipses, &segments, &polygons);
        shadow.blur(between32(blur / cell, 1.0, 6.0));
        for c in &mut shadow.cover {
            *c = (*c * strength).min(1.0);
        }
        Some(shadow)
    }

    /// Fill the cells that ellipses and segments cover.
    fn draw(
        &mut self,
        ellipses: &[Ellipse],
        segments: &[[[f32; 2]; 2]],
        polygons: &[Vec<[f32; 2]>],
    ) {
        // Every cell row is looked at in three places, so that its edge in z is not stepped.
        const SUB: usize = 2;
        let mut spans: Vec<[f64; 2]> = Vec::new();
        for row in 0..self.height {
            for sub in 0..SUB {
                let z = self.z0 + (row as f32 + (sub as f32 + 0.5) / SUB as f32) * self.cell;
                spans.clear();
                for e in ellipses {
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
                    spans.push([(e.center[0] + l) as f64, (e.center[0] + r) as f64]);
                }
                for s in segments {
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
                    spans.push([(x - spread.max(half)) as f64, (x + spread.max(half)) as f64]);
                }
                for polygon in polygons {
                    let (mut lo, mut hi) = (f32::INFINITY, f32::NEG_INFINITY);
                    for (k, &[x0, z0]) in polygon.iter().enumerate() {
                        let [x1, z1] = polygon[(k + 1) % polygon.len()];
                        if (z0 <= z && z <= z1) || (z1 <= z && z <= z0) {
                            let x = if (z1 - z0).abs() < 1e-9 {
                                x0.min(x1)
                            } else {
                                x0 + (x1 - x0) * (z - z0) / (z1 - z0)
                            };
                            lo = lo.min(x);
                            hi = hi.max(if (z1 - z0).abs() < 1e-9 {
                                x0.max(x1)
                            } else {
                                x
                            });
                        }
                    }
                    if lo <= hi {
                        spans.push([lo as f64, hi as f64]);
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
                            put(m, &mut self.cover);
                            Some(span)
                        }
                        None => Some(span),
                    };
                }
                if let Some(m) = merged {
                    put(m, &mut self.cover);
                }
            }
        }
    }

    /// Two passes of a box blur in each direction, which makes the edge soft and smooth.
    fn blur(&mut self, radius: f32) {
        let r = radius.round().max(1.0) as usize;
        let mut other = vec![0.0f32; self.cover.len()];
        for _ in 0..2 {
            for row in 0..self.height {
                for k in 0..self.width {
                    let (lo, hi) = (k.saturating_sub(r), (k + r).min(self.width - 1));
                    let sum: f32 = self.cover[row * self.width + lo..=row * self.width + hi]
                        .iter()
                        .sum();
                    other[row * self.width + k] = sum / (2 * r + 1) as f32;
                }
            }
            for row in 0..self.height {
                for k in 0..self.width {
                    let (lo, hi) = (row.saturating_sub(r), (row + r).min(self.height - 1));
                    let sum: f32 = (lo..=hi).map(|y| other[y * self.width + k]).sum();
                    self.cover[row * self.width + k] = sum / (2 * r + 1) as f32;
                }
            }
        }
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
        let top = self.cover[at] + (self.cover[at + 1] - self.cover[at]) * fu;
        let bottom = self.cover[at + self.width]
            + (self.cover[at + self.width + 1] - self.cover[at + self.width]) * fu;
        top + (bottom - top) * fv
    }
}

/// The ellipses, segments and polygons that one item throws.
#[allow(clippy::too_many_arguments)]
fn circles(
    stack: &Stack,
    item: &Item,
    light: Vec3,
    table: f64,
    step: f64,
    out: &mut Vec<Ellipse>,
    segments: &mut Vec<[[f32; 2]; 2]>,
    polygons: &mut Vec<Vec<[f32; 2]>>,
) {
    let frame = &stack.frame;
    // A point of the table below the point w, along the light.
    let to_table = |w: Vec3| -> [f64; 2] {
        let k = (w[1] - table) / light[1];
        [w[0] - k * light[0], w[2] - k * light[2]]
    };
    let [a0, a1] = [item.a[0] as f64, item.a[1] as f64];
    match &item.shape {
        Shape::Sheet(sheet) => {
            // Its edge curve moves along the axis, so every point of the curve throws a
            // segment, and two neighbours throw a piece of the table between them.
            let n = 24;
            let mut before: Option<[[f32; 2]; 2]> = None;
            for k in 0..=n {
                let s = sheet.half as f64 * (2.0 * k as f64 / n as f64 - 1.0);
                let [p, q] = sheet.at(s);
                let ends = [a0, a1]
                    .map(|a| to_table(frame.world([a, p, q])))
                    .map(|e| [e[0] as f32, e[1] as f32]);
                if let Some(b) = before {
                    polygons.push(vec![b[0], b[1], ends[1], ends[0]]);
                }
                before = Some(ends);
            }
        }
        Shape::Slice(_) | Shape::Band(_) => {
            let round = match &item.shape {
                Shape::Slice(s) => s.outer,
                Shape::Band(b) => b.round,
                Shape::Sheet(_) => unreachable!(),
            };
            let count = (((a1 - a0) / step).ceil() as usize).clamp(1, 64);
            let wedge = match &item.shape {
                Shape::Slice(s) => s.wedge,
                Shape::Band(b) => b.wedge,
                Shape::Sheet(_) => None,
            };
            if wedge.is_some() {
                // Only the part that is there throws a shadow: its pieces are convex, so each is the hull of its corners.
                for turn in turn_pieces(wedge) {
                    let mut points: Vec<[f64; 2]> = Vec::new();
                    for k in 0..=count {
                        let a = a0 + (a1 - a0) * k as f64 / count as f64;
                        let radius = round.radius(a as f32, item.a[0], item.a[1]) as f64;
                        points.push(to_table(frame.world([a, 0.0, 0.0])));
                        for m in 0..=12 {
                            let angle = turn[0] + (turn[1] - turn[0]) * m as f64 / 12.0;
                            points.push(to_table(frame.world([
                                a,
                                radius * angle.cos(),
                                radius * angle.sin(),
                            ])));
                        }
                    }
                    let corners = hull(&mut points);
                    if corners.len() >= 3 {
                        polygons.push(corners.iter().map(|p| [p[0] as f32, p[1] as f32]).collect());
                    } else if corners.len() == 2 {
                        segments.push([
                            [corners[0][0] as f32, corners[0][1] as f32],
                            [corners[1][0] as f32, corners[1][1] as f32],
                        ]);
                    }
                }
                return;
            }
            for k in 0..=count {
                let a = a0 + (a1 - a0) * k as f64 / count as f64;
                let radius = round.radius(a as f32, item.a[0], item.a[1]) as f64;
                if radius <= 0.0 {
                    continue;
                }
                let center = to_table(frame.world([a, 0.0, 0.0]));
                // The circle's two directions thrown on the table.
                let throw = |e: Vec3| -> [f64; 2] {
                    let k = e[1] / light[1];
                    [e[0] - k * light[0], e[2] - k * light[2]]
                };
                let (u1, u2) = (throw(frame.p), throw(frame.q));
                let det = u1[0] * u2[1] - u1[1] * u2[0];
                // A circle seen along the light edge on is a line: give it a little width.
                let det = if det.abs() < 0.05 {
                    0.05f64.copysign(if det == 0.0 { 1.0 } else { det })
                } else {
                    det
                };
                let inverse = [u2[1] / det, -u2[0] / det, -u1[1] / det, u1[0] / det];
                let reach = radius * (u1[1] * u1[1] + u2[1] * u2[1]).sqrt();
                out.push(Ellipse {
                    center: [center[0] as f32, center[1] as f32],
                    inverse: inverse.map(|c| c as f32),
                    reach_z: reach as f32,
                    radius: radius as f32,
                });
            }
        }
    }
}
