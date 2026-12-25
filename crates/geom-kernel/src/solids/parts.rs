//! The list of parts that JavaScript sends, turned into the stacks that the
//! painter scans. A stack holds parts that turn around the same axis line and
//! lie one after the other along it, so a line of sight meets them in order.

use super::hit::{Band, Dir, Round, Sheet, Slice, Smooth, Wedge};
use super::kernel::{BandK, Ink, ItemK, Light, SheetK, SliceK};
use super::outline::{Fit, Outline, Region, arc, axis_point, hull};
use super::view::{Frame, View, between, order, tame};
use crate::scene::Color;

/// More parts than this, and more corners in one skin, are left out, so that no list can keep the painter busy for long.
const MOST_PARTS: usize = 1500;
const MOST_CORNERS: usize = 2000;
const MOST_ITEMS: usize = 4000;

/// Numbers in the record of one part.
pub const RECORD: usize = 32;
/// Numbers in one corner of a profile: a, radius, and the normal as (a, radius).
pub const CORNER: usize = 4;

pub const SLICE: f64 = 1.0;
pub const SKIN: f64 = 2.0;
pub const SHEET: f64 = 3.0;
pub const BALL: f64 = 4.0;
pub const TUBE: f64 = 5.0;
pub const PANE: f64 = 6.0;
pub const TABLE: f64 = 7.0;

#[derive(Clone, Copy)]
pub enum Shape {
    Slice(Slice),
    Band(Band),
    Sheet(Sheet),
}

/// One thing that a stack paints: a slice, a piece of a skin, a sheet.
pub struct Item {
    pub shape: Shape,
    pub color: Color,
    /// The color of the flat faces where a wedge is missing.
    pub cut: Color,
    /// How much white is mixed into the inside of a surface.
    pub pale: f32,
    /// How dark the thin line at the ends of the part is, from 0 to 1.
    pub seam: f32,
    /// How much of the surface shows, from 0 to 1. A solid that fades shows its first surface only.
    pub alpha: f32,
    /// The record that this item comes from.
    pub part: u32,
    pub a: [f32; 2],
    /// Whether the ends of the item are ends of its part, where a line is drawn.
    pub edge: [bool; 2],
    pub region: Option<Region>,
    /// The rows in which the region can be, so that other rows cost nothing.
    pub rows: std::ops::Range<usize>,
    pub kernel: Option<ItemK>,
}

pub struct Stack {
    pub frame: Frame,
    /// The line of sight in local coordinates.
    #[cfg_attr(not(test), allow(dead_code))]
    pub dir: Dir,
    /// Where pixel (0, 0) looks through, and the change for one pixel across and down.
    pub base: [f64; 3],
    pub across: [f64; 3],
    pub down: [f64; 3],
    /// Pixels per unit.
    pub scale: f32,
    /// Nearest first.
    pub items: Vec<Item>,
    /// For each part number plus one, the first and the last item that belong to it.
    pub parts: Vec<[usize; 2]>,
}

impl Stack {
    /// The origin of the line of sight through the point (i, j) of the picture.
    #[cfg(test)]
    pub fn origin(&self, i: f32, j: f32) -> [f32; 3] {
        [0, 1, 2]
            .map(|k| (self.base[k] + self.across[k] * i as f64 + self.down[k] * j as f64) as f32)
    }
}

fn at(record: &[f64], k: usize) -> f64 {
    tame(record[k], 0.0, 1e6)
}

fn color(record: &[f64], k: usize) -> Color {
    [0, 1, 2].map(|c| between(record[k + c], 0.0, 255.0) as f32)
}

pub fn parse(view: &View, parts: &[f64], profiles: &[f64], light: [f64; 3]) -> Vec<Stack> {
    let mut groups: Vec<(Frame, Vec<Item>)> = Vec::new();
    let mut add = |frame: Frame, items: Vec<Item>| match groups.iter_mut().find(|g| g.0 == frame) {
        Some(group) => group.1.extend(items),
        None => groups.push((frame, items)),
    };
    for (number, r) in parts
        .as_chunks::<RECORD>()
        .0
        .iter()
        .enumerate()
        .take(MOST_PARTS)
    {
        let part = number as u32;
        let frame = Frame::new(r[1], [r[2], r[3]]);
        let (color, alpha) = (color(r, 4), tame(r[7], 1.0, 1.0).max(0.0));
        let item = |shape, a: [f32; 2]| Item {
            shape,
            color,
            cut: if r[16] + r[17] + r[18] > 0.0 {
                self::color(r, 16)
            } else {
                color
            },
            pale: tame(r[22], 0.35, 1.0).max(0.0) as f32,
            seam: tame(r[21], 0.0, 1.0).max(0.0) as f32,
            alpha: alpha as f32,
            part,
            a,
            edge: [true, true],
            region: None,
            rows: 0..0,
            kernel: None,
        };
        let range = |lo: f64, hi: f64| {
            let (lo, hi) = (tame(lo, 0.0, 1e6), tame(hi, 0.0, 1e6));
            [lo.min(hi) as f32, lo.max(hi) as f32]
        };
        let radius = |k: usize| at(r, k).max(0.0) as f32;
        let wedge = Wedge::new(
            tame(r[14], 0.0, 1e6),
            tame(r[15], std::f64::consts::TAU, 1e6),
        );
        match r[0] {
            k if k == SLICE || (k == BALL && alpha >= 0.999) => {
                let (a, outer, inner) = if k == SLICE {
                    let a = range(r[8], r[9]);
                    let outer = if r[19] > 0.5 {
                        Round::Sphere {
                            c: at(r, 20) as f32,
                            r: radius(10),
                        }
                    } else {
                        Round::Cone {
                            r: [radius(10), radius(11)],
                        }
                    };
                    let inner = [radius(12), radius(13)];
                    (a, outer, inner)
                } else {
                    // A whole solid ball: its middle is (8, 9, 10) and its radius is 11.
                    let rad = radius(11);
                    let c = at(r, 8) as f32;
                    ([c - rad, c + rad], Round::Sphere { c, r: rad }, [0.0; 2])
                };
                let outer_at = |x: f32| outer.radius(x, a[0], a[1]);
                let inner = [inner[0].min(outer_at(a[0])), inner[1].min(outer_at(a[1]))];
                let frame = if k == BALL {
                    Frame::new(0.0, [at(r, 9), at(r, 10)])
                } else {
                    frame
                };
                let wedge = if k == BALL { None } else { wedge };
                // A slice that is cut from a rounder solid says how much of that roundness its light has.
                let smooth = (k == SLICE && r[22] > 0.0).then(|| Smooth {
                    amount: tame(r[22], 0.0, 1.0) as f32,
                    normals: [[23, 24], [25, 26]].map(|n| n.map(|k| tame(r[k], 0.0, 1.0) as f32)),
                });
                add(
                    frame,
                    vec![item(
                        Shape::Slice(Slice {
                            a,
                            outer,
                            inner,
                            wedge,
                            smooth,
                        }),
                        a,
                    )],
                );
            }
            k if k == SKIN => {
                let mut items = Vec::new();
                if r[19] > 0.5 {
                    // A band of a sphere.
                    let a = range(r[8], r[9]);
                    let round = Round::Sphere {
                        c: at(r, 20) as f32,
                        r: radius(10),
                    };
                    items.push(item(
                        Shape::Band(Band {
                            a,
                            round,
                            normals: [[0.0; 2]; 2],
                            wedge,
                        }),
                        a,
                    ));
                } else {
                    let (first, count) = (at(r, 10) as usize, at(r, 11) as usize);
                    let corners: Vec<[f32; 4]> = profiles
                        .as_chunks::<CORNER>()
                        .0
                        .iter()
                        .skip(first)
                        .take(count.min(MOST_CORNERS))
                        .map(|c| [0, 1, 2, 3].map(|k| tame(c[k], 0.0, 1e6) as f32))
                        .collect();
                    let last_pair = corners.len().saturating_sub(2);
                    for (k, pair) in corners.windows(2).enumerate() {
                        let [lo, hi] = [pair[0], pair[1]];
                        if lo[0] == hi[0] && lo[1] == hi[1] {
                            continue;
                        }
                        let (a, rad, normals) = if lo[0] <= hi[0] {
                            (
                                [lo[0], hi[0]],
                                [lo[1].max(0.0), hi[1].max(0.0)],
                                [[lo[2], lo[3]], [hi[2], hi[3]]],
                            )
                        } else {
                            (
                                [hi[0], lo[0]],
                                [hi[1].max(0.0), lo[1].max(0.0)],
                                [[hi[2], hi[3]], [lo[2], lo[3]]],
                            )
                        };
                        let band = Band {
                            a,
                            round: Round::Cone { r: rad },
                            normals,
                            wedge,
                        };
                        let mut made = item(Shape::Band(band), a);
                        // Only the ends of the whole skin get a line, and a chain that runs the other way round has them swapped.
                        let ends = [k == 0, k == last_pair];
                        made.edge = if lo[0] <= hi[0] {
                            ends
                        } else {
                            [ends[1], ends[0]]
                        };
                        items.push(made);
                    }
                }
                add(frame, items);
            }
            k if k == SHEET => {
                let a = range(r[8], r[9]);
                let radius = at(r, 10).max(1e-6);
                // The strip reaches this far to both sides of the bottom of the circle.
                let half = if r[12] > 0.0 {
                    at(r, 12)
                } else {
                    std::f64::consts::PI * radius
                };
                let sheet = Sheet {
                    a,
                    kappa: at(r, 11) as f32,
                    half: half as f32,
                };
                add(frame, vec![item(Shape::Sheet(sheet), a)]);
            }
            _ => {}
        }
    }
    let mut stacks = Vec::new();
    for (frame, mut items) in groups {
        let dir = frame.local_dir(view.dir);
        let (across, down) = (
            frame.local_dir(view.right).map(|c| c / view.scale),
            frame.local_dir(view.up).map(|c| -c / view.scale),
        );
        let base = frame.local(view.origin(0.0, 0.0));
        let dir_f = Dir {
            a: dir[0] as f32,
            p: dir[1] as f32,
            q: dir[2] as f32,
        };
        let light_f = Light {
            key: frame.local_dir(light).map(|c| c as f32),
            up: frame.local_dir([0.0, 1.0, 0.0]).map(|c| c as f32),
        };
        let make = |items: Vec<Item>| {
            let mut parts: Vec<[usize; 2]> = Vec::new();
            for (k, item) in items.iter().enumerate() {
                let at = item.part as usize + 1;
                if parts.len() <= at {
                    parts.resize(at + 1, [usize::MAX, 0]);
                }
                parts[at] = [parts[at][0].min(k), parts[at][1].max(k)];
            }
            Stack {
                frame,
                dir: dir_f,
                base,
                across,
                down,
                scale: view.scale as f32,
                items,
                parts,
            }
        };
        items.truncate(MOST_ITEMS);
        // Parts that overlap along the axis cannot share a stack.
        order(&mut items, |x, y| {
            x.a[0]
                .total_cmp(&y.a[0])
                .then(x.a[1].total_cmp(&y.a[1]))
                .is_lt()
        });
        let mut lanes: Vec<Vec<Item>> = Vec::new();
        for item in items {
            let fits =
                |lane: &Vec<Item>| lane.last().is_none_or(|last| last.a[1] <= item.a[0] + 1e-6);
            match lanes.iter().position(fits) {
                Some(k) => lanes[k].push(item),
                None if lanes.len() < MAX_LANES => lanes.push(vec![item]),
                None => lanes.last_mut().unwrap().push(item),
            }
        }
        for mut lane in lanes {
            // The line of sight meets the low end of the axis first when it runs toward higher a.
            if dir[0] < 0.0 {
                lane.reverse();
            }
            blend_thin(
                &mut lane,
                view.scale / view.density * (1.0 - dir[0] * dir[0]).max(0.0).sqrt(),
            );
            for item in &mut lane {
                item.region = region_of(view, &frame, item);
                item.rows = item.region.as_ref().map_or(0..0, Region::rows);
                // A line around a circle that is a point would be a dot.
                let round = match &item.shape {
                    Shape::Slice(s) => Some(s.outer),
                    Shape::Band(b) => Some(b.round),
                    Shape::Sheet(_) => None,
                };
                let ink = Ink {
                    scale: view.scale as f32,
                    half: 0.5 + 0.5 * view.density as f32,
                    ends: [0, 1].map(|k| {
                        let size = round.map_or(f32::INFINITY, |r| {
                            r.radius(item.a[k], item.a[0], item.a[1]) * view.scale as f32
                        });
                        if item.edge[k] {
                            item.seam * (size / 6.0).min(1.0)
                        } else {
                            0.0
                        }
                    }),
                };
                item.kernel = Some(match &item.shape {
                    Shape::Slice(s) => {
                        ItemK::Slice(SliceK::new(s, &dir_f, light_f, item.color, item.cut, ink))
                    }
                    Shape::Band(b) => {
                        ItemK::Band(BandK::new(b, &dir_f, light_f, item.color, item.pale, ink))
                    }
                    Shape::Sheet(s) => {
                        ItemK::Sheet(SheetK::new(s, &dir_f, light_f, item.color, item.pale, ink))
                    }
                });
            }
            stacks.push(make(lane));
        }
    }
    stacks
}

/// Lines between neighbors, and the difference between their colors, would beat against the pixels when
/// the neighbors are only a few pixels wide. From 2.5 pixels they start to come back, and from 6.5 they are whole.
fn thin(pitch: f64) -> f32 {
    between((pitch - 2.5) / 4.0, 0.0, 1.0) as f32
}

/// Fade the lines at the ends of the parts of a lane, and let the colors of neighbors come together, as far as
/// they are thin on the screen. `across` is the length on the screen, in CSS pixels, of one unit of the axis.
fn blend_thin(lane: &mut [Item], across: f64) {
    let mut runs: Vec<(std::ops::Range<usize>, f32)> = Vec::new();
    let mut at = 0;
    while at < lane.len() {
        let part = lane[at].part;
        let end = lane[at..]
            .iter()
            .position(|item| item.part != part)
            .map_or(lane.len(), |n| at + n);
        let (low, high) = lane[at..end]
            .iter()
            .fold((f32::INFINITY, f32::NEG_INFINITY), |(low, high), item| {
                (low.min(item.a[0]), high.max(item.a[1]))
            });
        runs.push((at..end, thin((high - low) as f64 * across)));
        at = end;
    }
    let colors: Vec<Color> = runs.iter().map(|(run, _)| lane[run.start].color).collect();
    for (k, (run, fade)) in runs.iter().enumerate() {
        let near = &colors[k.saturating_sub(1)..(k + 2).min(colors.len())];
        let mean = [0, 1, 2].map(|c| near.iter().map(|n| n[c]).sum::<f32>() / near.len() as f32);
        for item in &mut lane[run.clone()] {
            item.color = [0, 1, 2].map(|c| mean[c] + (colors[k][c] - mean[c]) * fade);
            item.seam *= fade;
        }
    }
}

/// Stacks that one axis line may need when its parts overlap.
const MAX_LANES: usize = 4;

/// The parts of the turn that are there, as angles, in pieces of at most half a turn, which are convex.
pub fn turn_pieces(wedge: Option<Wedge>) -> Vec<[f64; 2]> {
    let Some(w) = wedge else {
        return vec![[0.0, std::f64::consts::TAU]];
    };
    let (from, span) = (w.from, if w.flat { 0.0 } else { w.span });
    let pieces = (span / (std::f64::consts::PI * 0.99)).ceil().max(1.0) as usize;
    (0..pieces)
        .map(|k| {
            [
                from + span * k as f64 / pieces as f64,
                from + span * (k + 1) as f64 / pieces as f64,
            ]
        })
        .collect()
}

/// Where an item can be on the screen.
fn region_of(view: &View, frame: &Frame, item: &Item) -> Option<Region> {
    let [a0, a1] = [item.a[0] as f64, item.a[1] as f64];
    let polygon = |mut points: Vec<[f64; 2]>| {
        Outline::new(&hull(&mut points), view.width, view.height, false)
    };
    let (round, wedge, surface) = match item.shape {
        Shape::Slice(Slice { outer, wedge, .. }) => (outer, wedge, false),
        Shape::Band(Band { round, wedge, .. }) => (round, wedge, true),
        Shape::Sheet(sheet) => {
            let mut points = Vec::new();
            for end in [a0, a1] {
                for k in 0..=48 {
                    let s = sheet.half as f64 * (2.0 * k as f64 / 48.0 - 1.0);
                    let [p, q] = sheet.at(s);
                    let [x, y, _] = view.project(frame.world([end, p, q]));
                    for (dx, dy) in [(-0.6, -0.6), (0.6, -0.6), (0.6, 0.6), (-0.6, 0.6)] {
                        points.push([x + dx, y + dy]);
                    }
                }
            }
            return Some(Region {
                pieces: polygon(points).into_iter().collect(),
                lens: None,
            });
        }
    };
    // The circles that the part is made of, as many as a sphere needs to be round.
    let steps = match round {
        Round::Cone { .. } => 1,
        Round::Sphere { .. } => (((a1 - a0) * view.scale / 4.0).ceil() as usize).clamp(2, 64),
    };
    let circles: Vec<(f64, f64)> = (0..=steps)
        .map(|k| {
            let a = a0 + (a1 - a0) * k as f64 / steps as f64;
            (a, round.radius(a as f32, item.a[0], item.a[1]) as f64)
        })
        .collect();
    let turns = turn_pieces(wedge);
    let mut pieces = Vec::new();
    for turn in turns {
        let mut points = Vec::new();
        for &(a, radius) in &circles {
            if turn[1] - turn[0] < std::f64::consts::TAU - 1e-9 {
                // A sector also has the point on the axis, and a flat strip needs a little width.
                points.push(axis_point(view, frame, a));
            }
            arc(view, frame, a, radius, turn, Fit::Around, &mut points);
        }
        if turn[1] - turn[0] < 1e-6 {
            let extra: Vec<[f64; 2]> = points
                .iter()
                .flat_map(|p| {
                    [
                        [p[0] - 0.6, p[1] - 0.6],
                        [p[0] + 0.6, p[1] + 0.6],
                        [p[0] - 0.6, p[1] + 0.6],
                        [p[0] + 0.6, p[1] - 0.6],
                    ]
                })
                .collect();
            points.extend(extra);
        }
        pieces.extend(polygon(points));
    }
    // An open band lets lines of sight through the lens where its two end circles overlap.
    let lens = (surface && circles.len() == 2).then(|| {
        let ends = [0, 1].map(|k| {
            let mut points = Vec::new();
            arc(
                view,
                frame,
                circles[k].0,
                circles[k].1,
                [0.0, std::f64::consts::TAU],
                Fit::Inside,
                &mut points,
            );
            Outline::new(&hull(&mut points), view.width, view.height, true)
        });
        match ends {
            [Some(a), Some(b)] => Some([a, b]),
            _ => None,
        }
    });
    Some(Region {
        pieces,
        lens: lens.flatten(),
    })
}
