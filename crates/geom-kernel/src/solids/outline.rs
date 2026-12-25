//! The outline of a part on the screen, as the range of pixels that it can touch
//! in every row. It is a little too wide, never too narrow: the exact hit decides
//! which of these pixels the part really covers.

use super::view::{Frame, View, between, order};

/// A convex polygon in pixel coordinates, turned into one range per row.
pub struct Outline {
    /// The first row that the polygon touches.
    pub top: usize,
    /// Lowest and highest column, as numbers, for every row from `top` on.
    pub span: Vec<[f32; 2]>,
    /// The columns that the polygon covers in the whole of a row, or `l > r` for none. Empty unless asked for.
    pub inner: Vec<[f32; 2]>,
}

/// Which side of the circle the corners of its polygon lie on.
#[derive(Clone, Copy, PartialEq)]
pub enum Fit {
    /// The polygon contains the circle. For outlines, which may be a little too wide.
    Around,
    /// The polygon lies inside the circle. For holes, which may be a little too small.
    Inside,
}

/// Points around one circle of the axis, seen on the screen, as the corners of a
/// polygon that lies around the ellipse, or inside it. `turn` is the part of the circle that counts.
pub fn arc(
    view: &View,
    frame: &Frame,
    a: f64,
    radius: f64,
    turn: [f64; 2],
    fit: Fit,
    out: &mut Vec<[f64; 2]>,
) {
    let center = view.project(frame.world([a, 0.0, 0.0]));
    let across = |e: [f64; 3]| {
        [
            super::view::dot(e, view.right) * view.scale,
            -super::view::dot(e, view.up) * view.scale,
        ]
    };
    let (vp, vq) = (across(frame.p), across(frame.q));
    let length = |v: [f64; 2]| (v[0] * v[0] + v[1] * v[1]).sqrt();
    let big = radius * length(vp).max(length(vq));
    // Corners lie outside the circle by 1 / cos(pi / n), which stays near half a pixel.
    let n = ((std::f64::consts::PI * big.max(1.0).sqrt()).ceil() as usize).clamp(12, 128);
    let step = std::f64::consts::TAU / n as f64;
    let span = between(turn[1] - turn[0], 0.0, std::f64::consts::TAU);
    let full = span >= std::f64::consts::TAU - 1e-9;
    // The angles of the corners, and how far from the middle they are.
    let (first, gap, count, reach) = match (fit, full) {
        (Fit::Around, true) => (turn[0] + step / 2.0, step, n, radius / (step / 2.0).cos()),
        (Fit::Inside, true) => (turn[0], step, n, radius),
        (Fit::Around, false) => {
            let steps = ((span / step).ceil() as usize).max(1);
            let gap = (span + step) / steps as f64;
            (
                turn[0] - step / 2.0,
                gap,
                steps + 1,
                radius / (gap / 2.0).cos(),
            )
        }
        (Fit::Inside, false) => {
            let steps = ((span / step).ceil() as usize).max(1);
            (turn[0], span / steps as f64, steps + 1, radius)
        }
    };
    // Turning a point by one gap at a time needs one sine and cosine, not one for each corner.
    let ((mut s, mut c), (sg, cg)) = (first.sin_cos(), gap.sin_cos());
    for _ in 0..count {
        out.push([
            center[0] + reach * (c * vp[0] + s * vq[0]),
            center[1] + reach * (c * vp[1] + s * vq[1]),
        ]);
        (c, s) = (c * cg - s * sg, s * cg + c * sg);
    }
}

/// The corners of a polygon around a whole circle.
pub fn circle(view: &View, frame: &Frame, a: f64, radius: f64, out: &mut Vec<[f64; 2]>) {
    arc(
        view,
        frame,
        a,
        radius,
        [0.0, std::f64::consts::TAU],
        Fit::Around,
        out,
    );
}

/// The screen position of the point of the axis at `a`.
pub fn axis_point(view: &View, frame: &Frame, a: f64) -> [f64; 2] {
    let p = view.project(frame.world([a, 0.0, 0.0]));
    [p[0], p[1]]
}

/// Put pairs of numbers in order of the first number, and then the second. This is a Shell sort,
/// which is short, and fast enough for the few hundred pairs that a shape has.
pub fn sort_pairs(pairs: &mut [[f64; 2]]) {
    let before =
        |a: &[f64; 2], b: &[f64; 2]| a[0].total_cmp(&b[0]).then(a[1].total_cmp(&b[1])).is_lt();
    for gap in [701, 301, 132, 57, 23, 10, 4, 1] {
        for k in gap..pairs.len() {
            let held = pairs[k];
            let mut at = k;
            while at >= gap && before(&held, &pairs[at - gap]) {
                pairs[at] = pairs[at - gap];
                at -= gap;
            }
            pairs[at] = held;
        }
    }
}

/// The convex hull of some points, counterclockwise on a screen that has y down.
pub fn hull(points: &mut Vec<[f64; 2]>) -> Vec<[f64; 2]> {
    points.retain(|p| p[0].is_finite() && p[1].is_finite());
    sort_pairs(points);
    points.dedup();
    if points.len() < 3 {
        return points.clone();
    }
    let cross = |o: [f64; 2], a: [f64; 2], b: [f64; 2]| {
        (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])
    };
    let mut chain: Vec<[f64; 2]> = Vec::with_capacity(points.len() * 2);
    for pass in 0..2 {
        let start = chain.len();
        let order: Box<dyn Iterator<Item = &[f64; 2]>> = if pass == 0 {
            Box::new(points.iter())
        } else {
            Box::new(points.iter().rev())
        };
        for &p in order {
            while chain.len() >= start + 2
                && cross(chain[chain.len() - 2], chain[chain.len() - 1], p) <= 0.0
            {
                chain.pop();
            }
            chain.push(p);
        }
        chain.pop();
    }
    chain
}

impl Outline {
    /// The ranges of a convex polygon. A row counts every pixel that the polygon
    /// reaches anywhere between the top and the bottom of the row.
    /// `whole` also works out how far the polygon covers the whole of each row, which only a lens needs.
    pub fn new(polygon: &[[f64; 2]], width: usize, height: usize, whole: bool) -> Option<Outline> {
        if polygon.is_empty() {
            return None;
        }
        let low = polygon.iter().map(|p| p[1]).fold(f64::INFINITY, f64::min);
        let high = polygon
            .iter()
            .map(|p| p[1])
            .fold(f64::NEG_INFINITY, f64::max);
        if !(high >= 0.0 && low < height as f64) {
            return None;
        }
        let top = low.max(0.0).floor() as usize;
        let bottom = (high.min(height as f64 - 1e-9)).floor() as usize;
        let mut span = vec![[f32::INFINITY, f32::NEG_INFINITY]; bottom + 1 - top];
        let (wide, n) = (width as f64, polygon.len());
        let mut reach = |row: usize, a: f64, b: f64| {
            if let Some(s) = span.get_mut(row - top) {
                s[0] = s[0].min(between(a.min(b), -1.0, wide + 1.0) as f32);
                s[1] = s[1].max(between(a.max(b), -1.0, wide + 1.0) as f32);
            }
        };
        for k in 0..n {
            let ([x0, y0], [x1, y1]) = (polygon[k], polygon[(k + 1) % n]);
            let (ylo, yhi) = (y0.min(y1), y0.max(y1));
            let first = ylo.max(top as f64).floor() as usize;
            // A corner that lies on the line between two rows belongs to both.
            let first = if ylo == ylo.floor() {
                first.saturating_sub(1).max(top)
            } else {
                first
            };
            let last = (yhi.min(bottom as f64 + 1.0).floor() as usize).min(bottom);
            for row in first..=last {
                let (ya, yb) = (ylo.max(row as f64), yhi.min(row as f64 + 1.0));
                if ya > yb {
                    continue;
                }
                if yhi - ylo < 1e-12 {
                    reach(row, x0, x1);
                } else {
                    let at = |y: f64| x0 + (x1 - x0) * (y - y0) / (y1 - y0);
                    reach(row, at(ya), at(yb));
                }
            }
        }
        // The width of the polygon on the lines between the rows. A row is covered
        // wherever the polygon is wide on both its top and its bottom line.
        let mut inner = Vec::new();
        if whole {
            let mut lines = vec![[f32::INFINITY, f32::NEG_INFINITY]; bottom + 2 - top];
            for k in 0..n {
                let ([x0, y0], [x1, y1]) = (polygon[k], polygon[(k + 1) % n]);
                let (ylo, yhi) = (y0.min(y1), y0.max(y1));
                let first = (ylo.ceil().max(top as f64)) as usize;
                let last = (yhi.floor().min(bottom as f64 + 1.0)) as usize;
                for line in first..=last.max(first) {
                    let y = line as f64;
                    if y < ylo || y > yhi || line < top || line - top >= lines.len() {
                        continue;
                    }
                    let spot = &mut lines[line - top];
                    let xs = if yhi - ylo < 1e-12 {
                        [x0, x1]
                    } else {
                        let x = x0 + (x1 - x0) * (y - y0) / (y1 - y0);
                        [x, x]
                    };
                    for x in xs {
                        spot[0] = spot[0].min(x as f32);
                        spot[1] = spot[1].max(x as f32);
                    }
                }
            }
            inner = (0..span.len())
                .map(|row| {
                    let (a, b) = (lines[row], lines[row + 1]);
                    [a[0].max(b[0]), a[1].min(b[1])]
                })
                .collect();
        }
        Some(Outline { top, span, inner })
    }

    /// How far the polygon reaches to the left and to the right in row `j`.
    pub fn reach(&self, j: usize) -> Option<[f32; 2]> {
        let [l, r] = *self.span.get(j.checked_sub(self.top)?)?;
        (l <= r).then_some([l, r])
    }

    /// How far the polygon covers the whole of row `j`.
    pub fn whole(&self, j: usize) -> Option<[f32; 2]> {
        let [l, r] = *self.inner.get(j.checked_sub(self.top)?)?;
        (l <= r).then_some([l, r])
    }

    /// The pixels `start..end` that row `j` can touch, if any.
    pub fn row(&self, j: usize, width: usize) -> Option<(usize, usize)> {
        let [l, r] = self.reach(j)?;
        let start = l.floor().max(0.0) as usize;
        let end = ((r.floor() + 1.0).max(0.0) as usize).min(width);
        (start < end).then_some((start, end))
    }
}

/// The ranges of pixels in a row: at most this many.
pub const MOST_SPANS: usize = 4;

#[derive(Clone, Copy, Default)]
pub struct Spans {
    pub count: usize,
    pub at: [(usize, usize); MOST_SPANS],
}

impl Spans {
    fn push(&mut self, start: usize, end: usize) {
        if start < end && self.count < MOST_SPANS {
            self.at[self.count] = (start, end);
            self.count += 1;
        }
    }
    pub fn iter(&self) -> impl Iterator<Item = (usize, usize)> + '_ {
        self.at[..self.count].iter().copied()
    }
}

/// Where a part can be on the screen: pieces that are convex, minus a lens in the
/// middle that lines of sight can pass through without touching the part.
pub struct Region {
    pub pieces: Vec<Outline>,
    /// Two polygons inside the two end circles. A pixel inside both is inside every
    /// circle in between, so a line of sight there never meets the surface.
    pub lens: Option<[Outline; 2]>,
}

impl Region {
    /// The rows that any piece of the region touches.
    pub fn rows(&self) -> std::ops::Range<usize> {
        let first = self.pieces.iter().map(|p| p.top).min().unwrap_or(0);
        let last = self
            .pieces
            .iter()
            .map(|p| p.top + p.span.len())
            .max()
            .unwrap_or(0);
        first..last
    }

    pub fn row(&self, j: usize, width: usize) -> Spans {
        let mut taken = Spans::default();
        // A turn of almost a whole turn is made of three convex pieces. Pieces that touch are one.
        let mut pieces = [(0usize, 0usize); MOST_SPANS];
        let mut count = 0;
        for piece in &self.pieces {
            if let (Some(span), true) = (piece.row(j, width), count < MOST_SPANS) {
                pieces[count] = span;
                count += 1;
            }
        }
        order(&mut pieces[..count], |a, b| a.0 < b.0);
        let mut joined = 0;
        for k in 0..count {
            if joined > 0 && pieces[k].0 <= pieces[joined - 1].1 {
                pieces[joined - 1].1 = pieces[joined - 1].1.max(pieces[k].1);
            } else {
                pieces[joined] = pieces[k];
                joined += 1;
            }
        }
        let count = joined;
        let lens = self.lens.as_ref().and_then(|[a, b]| {
            let (a, b) = (a.whole(j)?, b.whole(j)?);
            // Keep a little away from the border of the lens.
            let (l, r) = (a[0].max(b[0]) + 1.0, a[1].min(b[1]) - 1.0);
            // The pixels that lie wholly inside the lens.
            (l < r).then_some((l.ceil().max(0.0) as usize, r.floor().max(0.0) as usize))
        });
        for &(start, end) in &pieces[..count] {
            match lens {
                Some((l, r)) if l < end && r > start => {
                    taken.push(start, l.max(start));
                    taken.push(r.min(end), end);
                }
                _ => taken.push(start, end),
            }
        }
        taken
    }
}
