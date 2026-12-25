//! Painting one stack: the nearest part first, and each part only where nothing
//! in front of it has covered the pixel yet.

use super::glass::Layer;
use super::kernel::{ItemK, Lanes};
use super::outline::Spans;
use super::parts::Stack;
use super::simd::F4;
use super::view::between32;
use std::ops::Range;

/// Which face is in front of each pixel of a row, kept for the next row's edges.
#[derive(Default)]
pub struct Scan {
    /// The pixels where `id` may not be 0. Everything else is 0.
    pub range: Range<usize>,
    /// One bit for every pixel that a part has already covered.
    covered: Vec<u64>,
    /// The item and face of the first hit: (item + 1) * 16 + face, or 0. Pixel `i`
    /// is at `i + 1`, so that every pixel has a neighbor on each side.
    pub id: Vec<f32>,
    /// Where each item can be in this row.
    spans: Vec<Spans>,
}

impl Scan {
    pub fn resize(&mut self, width: usize) {
        self.covered.resize(width / 64 + 2, 0);
        self.id.resize(width + 8, 0.0);
    }

    /// Forget everything, after the width has changed.
    pub fn reset(&mut self) {
        self.id.fill(0.0);
        self.range = 0..0;
    }

    /// Forget the hits of the row before.
    pub fn clear(&mut self) {
        self.id[self.range.start..self.range.end + 2].fill(0.0);
        self.range = 0..0;
    }
}

/// The next stretch of pixels in `from..to` that no part has covered.
fn free_run(covered: &[u64], from: usize, to: usize) -> Option<(usize, usize)> {
    let mut i = from;
    while i < to {
        let (word, bit) = (i / 64, i % 64);
        let free = !covered[word] >> bit << bit;
        if free == 0 {
            i = (word + 1) * 64;
            continue;
        }
        let start = word * 64 + free.trailing_zeros() as usize;
        if start >= to {
            return None;
        }
        // Find where the free stretch ends.
        let mut end = start;
        loop {
            let (word, bit) = (end / 64, end % 64);
            let taken = covered[word] >> bit << bit;
            if taken != 0 {
                end = word * 64 + taken.trailing_zeros() as usize;
                break;
            }
            end = (word + 1) * 64;
            if end >= to {
                break;
            }
        }
        return Some((start, end.min(to)));
    }
    None
}

/// The origin of the line of sight through the middle of the first pixel of a
/// row, and the change from one pixel to the next.
type Row = ([f32; 3], [f32; 3]);

fn origins((base, step): &Row, at: f32, lane: F4) -> [F4; 3] {
    [0, 1, 2].map(|k| F4::splat(base[k] + step[k] * at) + F4::splat(step[k]) * lane)
}

/// What a run of pixels is painted with: the tag that names its item and part, whether colors are needed, and how much shows.
#[derive(Clone, Copy)]
struct Paint {
    tag: u32,
    shaded: bool,
    alpha: f32,
}

/// Test the pixels of a run against one item, four at a time.
#[inline(always)]
fn run4(
    scan: &mut Scan,
    layer: &mut Layer,
    row: &Row,
    pixels: Range<usize>,
    how: Paint,
    kernel: &impl Lanes,
) {
    let Paint { tag, shaded, alpha } = how;
    let (zero, one) = (F4::splat(0.0), F4::splat(alpha));
    let lane = F4::new([0.0, 1.0, 2.0, 3.0]);
    let mut i = pixels.start;
    while i + 4 <= pixels.end {
        let o = origins(row, i as f32, lane);
        let (t, face) = kernel.hit4(o);
        let hit = face.gt(zero);
        t.store(&mut layer.depth[i..]);
        hit.select(one, zero).store(&mut layer.alpha[i..]);
        if hit.any() {
            hit.select(F4::splat(tag as f32) + face, zero)
                .store(&mut scan.id[i + 1..]);
            let (bits, shift) = (hit.bits() as u64, i % 64);
            scan.covered[i / 64] |= bits << shift;
            if shift > 60 {
                scan.covered[i / 64 + 1] |= bits >> (64 - shift);
            }
            if shaded {
                let color = kernel.color4(face, t, o);
                for c in 0..3 {
                    color[c].store(&mut layer.rgb[c][i..]);
                }
            }
        }
        i += 4;
    }
    if i < pixels.end {
        // The last pixels of the run may not fill four lanes.
        let o = origins(row, i as f32, lane);
        let (t, face) = kernel.hit4(o);
        let (faces, times) = (face.array(), t.array());
        let color = if shaded && faces.iter().any(|&f| f != 0.0) {
            kernel.color4(face, t, o).map(|c| c.array())
        } else {
            [[0.0; 4]; 3]
        };
        for k in 0..pixels.end - i {
            if faces[k] != 0.0 {
                let at = i + k;
                layer.depth[at] = times[k];
                layer.alpha[at] = alpha;
                scan.id[at + 1] = tag as f32 + faces[k];
                scan.covered[at / 64] |= 1 << (at % 64);
                for c in 0..3 {
                    layer.rgb[c][at] = color[c][k];
                }
            }
        }
    }
}

/// Colors this close, in steps of 0 to 255, look the same.
const SAME: f32 = 5.0;

/// Eight places inside a pixel, no two in the same eighth of a row or a column,
/// so that edges of any slope get eight levels. Two groups of four.
const SAMPLE_X: [[f32; 4]; 2] = [
    [-0.4375, -0.3125, -0.1875, -0.0625],
    [0.0625, 0.1875, 0.3125, 0.4375],
];
const SAMPLE_Y: [[f32; 4]; 2] = [
    [-0.0625, 0.3125, -0.3125, 0.1875],
    [-0.4375, 0.0625, 0.4375, -0.1875],
];

impl Stack {
    /// The origin of the line of sight through the middle of pixel 0 of row `j`,
    /// and the change from one pixel to the next.
    pub fn row_origin(&self, j: usize) -> Row {
        let base = [0, 1, 2].map(|k| {
            (self.base[k] + self.across[k] * 0.5 + self.down[k] * (j as f64 + 0.5)) as f32
        });
        (base, self.across.map(|c| c as f32))
    }

    /// Work out where each item can be in row `j`, and return the pixels that any of them can touch.
    pub fn plan(&self, j: usize, width: usize, scan: &mut Scan) -> Range<usize> {
        scan.spans.clear();
        let (mut lo, mut hi) = (usize::MAX, 0);
        for item in &self.items {
            let spans = match &item.region {
                Some(region) if item.rows.contains(&j) => region.row(j, width),
                _ => Spans::default(),
            };
            for (l, r) in spans.iter() {
                lo = lo.min(l);
                hi = hi.max(r);
            }
            scan.spans.push(spans);
        }
        if lo < hi { lo..hi } else { 0..0 }
    }

    /// Find the first hit of every pixel of row `j` in `range`, with its color.
    pub fn scan(
        &self,
        range: Range<usize>,
        shaded: bool,
        scan: &mut Scan,
        layer: &mut Layer,
        j: usize,
    ) {
        scan.clear();
        layer.span = 0..0;
        if range.is_empty() {
            return;
        }
        let Range {
            start: first,
            end: last,
        } = range.clone();
        scan.range = range.clone();
        layer.span = range;
        scan.covered[first / 64..last.div_ceil(64) + 1].fill(0);
        layer.depth[first..last].fill(f32::INFINITY);
        layer.alpha[first..last].fill(0.0);
        let row = self.row_origin(j);
        let spans = std::mem::take(&mut scan.spans);
        for (item, spans) in self.items.iter().zip(&spans) {
            let how = Paint {
                tag: (item.part + 1) << 4,
                shaded,
                alpha: item.alpha,
            };
            for (l, r) in spans.iter() {
                let (mut from, to) = (l.max(first), r.min(last));
                while let Some((start, end)) = free_run(&scan.covered, from, to) {
                    match item.kernel.as_ref().unwrap() {
                        ItemK::Slice(k) => run4(scan, layer, &row, start..end, how, k),
                        ItemK::Band(k) => run4(scan, layer, &row, start..end, how, k),
                        ItemK::Sheet(k) => run4(scan, layer, &row, start..end, how, k),
                    }
                    from = end;
                }
            }
        }
        scan.spans = spans;
    }

    /// Smooth the edges of row `j`, which is in `here`: a pixel that has a neighbor showing
    /// another surface takes eight more lines of sight inside it. A surface is the same
    /// at two pixels when both show the same face of the same part, or faces of the same
    /// kind of parts that are nearly as far away, because the line between parts is drawn smooth already.
    pub fn resolve(
        &self,
        j: usize,
        rows: [&Scan; 3],
        around: [&Layer; 2],
        width: usize,
        here: &mut Layer,
    ) {
        let [above, middle, below] = rows;
        let start = rows
            .iter()
            .filter(|s| !s.range.is_empty())
            .map(|s| s.range.start)
            .min();
        let end = rows
            .iter()
            .filter(|s| !s.range.is_empty())
            .map(|s| s.range.end)
            .max();
        let (Some(start), Some(end)) = (start, end) else {
            here.span = 0..0;
            return;
        };
        let range = start.saturating_sub(1)..(end + 1).min(width);
        // Pixels outside the scan of this row hold nothing, and the neighbors may still do.
        for i in range.clone() {
            if !middle.range.contains(&i) {
                here.alpha[i] = 0.0;
                here.depth[i] = f32::INFINITY;
            }
        }
        here.span = range.clone();
        let (a, h, b) = (&above.id[..], &middle.id[..], &below.id[..]);
        let [layer_above, layer_below] = around;
        let (base, step) = self.row_origin(j);
        let down = self.down.map(|c| c as f32);
        // Two pixels on the same kind of face with a depth that differs by less than this belong together.
        let close = 2.0 / self.scale;
        let mut at = range.start;
        while at < range.end {
            // Groups of four pixels in which no pixel has a neighbor that shows something else are skipped.
            let id4 = F4::load(&h[at + 1..]);
            let mut different = id4.lt(id4);
            for (row, skip_middle) in [(a, false), (h, true), (b, false)] {
                for offset in 0..3 {
                    if !(skip_middle && offset == 1) {
                        different = different | !F4::load(&row[at + offset..]).eq(id4);
                    }
                }
            }
            let mut flagged = different.bits();
            if range.end - at < 4 {
                flagged &= (1 << (range.end - at)) - 1;
            }
            let group = at;
            at += 4;
            while flagged != 0 {
                let i = group + flagged.trailing_zeros() as usize;
                flagged &= flagged - 1;
                let id = h[i + 1];
                // Which neighbors really show something else? And do they all look like this pixel?
                let (mut edge, mut like) = (false, id != 0.0);
                let me = here.depth[i];
                let color = [0, 1, 2].map(|c| here.rgb[c][i]);
                for (ids, layer, row) in [(a, layer_above, 0), (h, &*here, 1), (b, layer_below, 2)]
                {
                    for k in 0..3 {
                        let other = ids[i + k];
                        if other == id || (row == 1 && k == 1) {
                            continue;
                        }
                        let at = (i + k).saturating_sub(1);
                        let alike = other != 0.0
                            && id != 0.0
                            && (other as u32) & 15 == (id as u32) & 15
                            && (layer.depth[at] - me).abs() <= close;
                        edge |= !alike;
                        like &= other != 0.0
                            && (0..3).all(|c| (layer.rgb[c][at] - color[c]).abs() < SAME);
                    }
                }
                // Two surfaces whose colors differ less than the eye can tell need no smoothing between them.
                if !edge || like {
                    continue;
                }
                // The parts that show up around this pixel are the ones that can be in it.
                let (mut low, mut high) = (usize::MAX, 0usize);
                for ids in [a, h, b] {
                    for other in &ids[i..i + 3] {
                        if *other != 0.0 {
                            let [first, last] = self.parts[(*other as u32 >> 4) as usize];
                            low = low.min(first);
                            high = high.max(last);
                        }
                    }
                }
                let mut origin = [[F4::splat(0.0); 3]; 2];
                for (g, o) in origin.iter_mut().enumerate() {
                    for k in 0..3 {
                        let at = base[k] + step[k] * i as f32;
                        o[k] = F4::splat(at)
                            + F4::splat(step[k]) * F4::new(SAMPLE_X[g])
                            + F4::splat(down[k]) * F4::new(SAMPLE_Y[g]);
                    }
                }
                let mut sum = [F4::splat(0.0); 3];
                // How many lines of sight hit something, how much of it shows, and how near it is.
                let (mut hits, mut shown, mut near) =
                    (F4::splat(0.0), F4::splat(0.0), F4::splat(f32::INFINITY));
                let mut done = [F4::splat(0.0).lt(F4::splat(0.0)); 2];
                for index in low..=high.max(low) {
                    // Only the items that can be at this pixel are worth a line of sight.
                    if !middle.spans[index].iter().any(|(l, r)| l <= i && i < r) {
                        continue;
                    }
                    let kernel = self.items[index].kernel.as_ref().unwrap();
                    for g in 0..2 {
                        if done[g].all() {
                            continue;
                        }
                        let (t, face) = match kernel {
                            ItemK::Slice(k) => k.hit4(origin[g]),
                            ItemK::Band(k) => k.hit4(origin[g]),
                            ItemK::Sheet(k) => k.hit4(origin[g]),
                        };
                        let new = face.gt(F4::splat(0.0)) & !done[g];
                        if new.any() {
                            let color = match kernel {
                                ItemK::Slice(k) => k.color4(face, t, origin[g]),
                                ItemK::Band(k) => k.color4(face, t, origin[g]),
                                ItemK::Sheet(k) => k.color4(face, t, origin[g]),
                            };
                            for c in 0..3 {
                                sum[c] = sum[c] + new.select(color[c], F4::splat(0.0));
                            }
                            hits = hits + new.select(F4::splat(1.0), F4::splat(0.0));
                            shown = shown
                                + new.select(F4::splat(self.items[index].alpha), F4::splat(0.0));
                            near = new.select(t.min(near), near);
                            done[g] = done[g] | new;
                        }
                    }
                    if done[0].all() && done[1].all() {
                        break;
                    }
                }
                let (hits, shown): (f32, f32) =
                    (hits.array().iter().sum(), shown.array().iter().sum());
                // A gap that is narrower than a pixel, between pixels that show this stack, would only make dots that
                // come and go as things move. It opens when it is wide enough to be steady.
                let mut open = 1.0 - hits / 8.0;
                if (h[i] != 0.0 && h[i + 2] != 0.0) || (a[i + 1] != 0.0 && b[i + 1] != 0.0) {
                    let x = between32((open - 0.25) / 0.65, 0.0, 1.0);
                    open = x * x * (3.0 - 2.0 * x);
                }
                here.alpha[i] = shown / hits.max(1.0) * (1.0 - open);
                here.depth[i] = near.array().iter().fold(f32::INFINITY, |m, &t| m.min(t));
                for c in 0..3 {
                    here.rgb[c][i] = sum[c].array().iter().sum::<f32>() / hits.max(1.0);
                }
            }
        }
    }
}
