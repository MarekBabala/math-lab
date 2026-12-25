//! The hits and the light of the items of a stack, four pixels at a time.
//! These do the same as `hit.rs` and are tested against it. They only look at
//! the faces that can be the first ones that a line of sight meets.

use super::hit::{
    Band, CAP0, CAP1, CUT0, CUT1, Dir, HOLE, INSIDE, OUTSIDE, Round, Sheet, Slice, WALL, Wedge,
};
use super::simd::{F4, M4};
use super::view::between32;
use crate::scene::{Color, SHADOW};
use std::f32::consts::PI;

const EDGE: f32 = 1e-5;
const INF: f32 = f32::INFINITY;

fn s(x: f32) -> F4 {
    F4::splat(x)
}
fn yes() -> M4 {
    s(0.0).eq(s(0.0))
}

/// The thin dark line where neighbors meet, and around the flat faces.
#[derive(Clone, Copy)]
pub struct Ink {
    /// Pixels per unit.
    pub scale: f32,
    /// Half the width of the line plus half a pixel, in pixels.
    pub half: f32,
    /// How dark the line is at the low and the high end of the item.
    pub ends: [f32; 2],
}

/// How much of a pixel at `distance` pixels from a line of half width `half` it covers.
fn line4(distance: F4, half: f32) -> F4 {
    (s(half) - distance).max(s(0.0)).min(s(1.0))
}

/// Darken lit colors where a line runs.
fn inked(color: [F4; 3], dark: F4) -> [F4; 3] {
    let keep = s(1.0) - s(0.42) * dark;
    color.map(|c| c * keep)
}

/// The origins of four lines of sight, as a, p and q.
pub type Origins = [F4; 3];

/// What a kernel knows about its item.
pub trait Lanes {
    /// How far the first hit of each line lies, and its face (0 for none).
    fn hit4(&self, o: Origins) -> (F4, F4);
    /// The color of the surface at the hits.
    fn color4(&self, face: F4, t: F4, o: Origins) -> [F4; 3];
}

/// Colors with the light on them: where light does not reach, the color turns
/// toward the shadow, and a small spot shines where the surface faces the light.
fn lit4(base: [F4; 3], facing: F4) -> [F4; 3] {
    let dark = s(0.3) * (s(1.0) - facing);
    let spot = facing * facing;
    let spot = spot * spot;
    let spot = spot * spot;
    let shine = s(0.45) * spot * spot;
    [0, 1, 2].map(|c| {
        let color = base[c] + (s(SHADOW[c]) - base[c]) * dark;
        color + (s(255.0) - color) * shine
    })
}

fn clamp01(x: F4) -> F4 {
    x.max(s(0.0)).min(s(1.0))
}

fn kept4(wedge: &Option<Wedge>, p: F4, q: F4) -> M4 {
    let Some(w) = wedge else { return yes() };
    let from = s(w.start[0]) * q - s(w.start[1]) * p;
    let to = p * s(w.end[1]) - q * s(w.end[0]);
    if w.flat {
        from.abs().le(s(EDGE) * (p.abs() + q.abs()))
            & (s(w.start[0]) * p + s(w.start[1]) * q).ge(s(0.0))
    } else if w.narrow {
        from.ge(s(0.0)) & to.ge(s(0.0))
    } else {
        !(from.lt(s(0.0)) & to.lt(s(0.0)))
    }
}

/// Keep the nearer of two hits.
fn take(best: &mut (F4, F4), t: F4, face: f32) {
    let better = t.lt(best.0);
    best.0 = better.select(t, best.0);
    best.1 = better.select(s(face), best.1);
}

/// The first root of `a t² + 2 b t + c = 0` (the school formula is replaced by
/// one that keeps its digits when `a` is small) that `ok` accepts, or infinity.
fn first_root(a: f32, b: F4, c: F4, ok: impl Fn(F4) -> M4) -> F4 {
    let zero = s(0.0);
    let disc = b * b - s(a) * c;
    let real = disc.ge(zero);
    let root = disc.max(zero).sqrt();
    let q = -(b + b.ge(zero).select(root, -root));
    let x = c / q;
    let y = if a.abs() > 1e-30 {
        q * s(1.0 / a)
    } else {
        s(INF)
    };
    let (t0, t1) = (x.min(y), x.max(y));
    let (v0, v1) = (real & ok(t0), real & ok(t1));
    v0.select(t0, v1.select(t1, s(INF)))
}

/// The numbers that the kernel of a slice uses at every group of four pixels, as vectors that are made once.
struct SliceV {
    da: F4,
    dp: F4,
    dq: F4,
    /// The ends of the slab, widened by a hair.
    low: F4,
    high: F4,
    /// A cone wall has a radius `alpha0 + m a`, and a sphere wall has the middle `c` and the radius `r`.
    m_outer: F4,
    alpha0: F4,
    beta: F4,
    center: F4,
    r2: F4,
    m_inner: F4,
    beta_inner: F4,
    alpha_inner: F4,
    cap_x: F4,
    cap_high: F4,
    cap_low: F4,
    inv_da: F4,
    wedge: [F4; 4],
    cut: [[F4; 3]; 2],
    zero: F4,
}

pub struct SliceK {
    v: SliceV,
    /// The coefficient of t² of the wall and of the wall of the hole.
    a_outer: f32,
    a_inner: f32,
    sphere: bool,
    d: [f32; 3],
    a: [f32; 2],
    outer: Round,
    m_outer: f32,
    inner: [f32; 2],
    m_inner: f32,
    hole: bool,
    wedge: Option<Wedge>,
    /// The flat end that faces the viewer: its face.
    cap: Option<f32>,
    /// Faces of the wedge that face the viewer: face.
    cuts: [Option<f32>; 2],
    light: [f32; 3],
    /// How much each flat face faces the light.
    flat: [(f32, f32); 4],
    k_outer: f32,
    k_inner: f32,
    color: Color,
    cut: Color,
    ink: Ink,
}

impl SliceK {
    pub fn new(
        slice: &Slice,
        d: &Dir,
        light: [f32; 3],
        color: Color,
        cut: Color,
        ink: Ink,
    ) -> SliceK {
        let [a0, a1] = slice.a;
        let m_outer = slice.outer.slope(a0, a1);
        let m_inner = Round::Cone { r: slice.inner }.slope(a0, a1);
        let inv_da = if d.a.abs() > 1e-9 { 1.0 / d.a } else { 0.0 };
        let mut cap_numbers = (0.0, 0.0, 0.0);
        let cap = (d.a.abs() > 1e-9).then(|| {
            let (face, x) = if d.a > 0.0 { (CAP0, a0) } else { (CAP1, a1) };
            let high = slice.outer.radius(x, a0, a1);
            let low = Round::Cone { r: slice.inner }.radius(x, a0, a1);
            cap_numbers = (
                x,
                high * high * (1.0 + 2.0 * EDGE) + EDGE * EDGE,
                low * low * (1.0 - 2.0 * EDGE),
            );
            face as f32
        });
        let mut cuts = [None, None];
        let mut cut_numbers = [[0.0; 3]; 2];
        if let Some(w) = slice.wedge {
            let faces: &[(u8, [f32; 2])] = if w.flat {
                &[(CUT0, w.start)]
            } else {
                &[(CUT0, w.start), (CUT1, w.end)]
            };
            for (k, &(face, [cs, sn])) in faces.iter().enumerate() {
                let den = d.q * cs - d.p * sn;
                let n = slice.normal(face, 0.0, 0.0, 0.0);
                let faces_viewer = n[1] * d.p + n[2] * d.q < 0.0;
                if den.abs() >= 1e-9 && (faces_viewer || w.flat) {
                    cuts[k] = Some(face as f32);
                    cut_numbers[k] = [cs, sn, 1.0 / den];
                }
            }
        }
        let flat = [CAP0, CAP1, CUT0, CUT1].map(|face| {
            let mut n = if face == CUT0 || face == CUT1 {
                match slice.wedge {
                    Some(_) => slice.normal(face, 0.0, 0.0, 0.0),
                    None => [0.0; 3],
                }
            } else {
                slice.normal(face, 0.0, 0.0, 0.0)
            };
            if n[0] * d.a + n[1] * d.p + n[2] * d.q > 0.0 {
                n = n.map(|c| -c);
            }
            (
                face as f32,
                between32(
                    n[0] * light[0] + n[1] * light[1] + n[2] * light[2],
                    0.0,
                    1.0,
                ),
            )
        });
        let across = d.p * d.p + d.q * d.q;
        // The wall of the outer cone or sphere, and of the hole, as quadratics in t.
        let (alpha0, beta, center, radius2, a_outer) = match slice.outer {
            Round::Cone { r } => {
                let beta = m_outer * d.a;
                (r[0] - m_outer * a0, beta, 0.0, 0.0, across - beta * beta)
            }
            Round::Sphere { c, r } => (0.0, 0.0, c, r * r, across + d.a * d.a),
        };
        let beta_inner = m_inner * d.a;
        let wedge = slice
            .wedge
            .map_or([0.0; 4], |w| [w.start[0], w.start[1], w.end[0], w.end[1]]);
        SliceK {
            v: SliceV {
                da: s(d.a),
                dp: s(d.p),
                dq: s(d.q),
                low: s(a0 - EDGE),
                high: s(a1 + EDGE),
                m_outer: s(m_outer),
                alpha0: s(alpha0),
                beta: s(beta),
                center: s(center),
                r2: s(radius2),
                m_inner: s(m_inner),
                beta_inner: s(beta_inner),
                alpha_inner: s(slice.inner[0] - m_inner * a0),
                cap_x: s(cap_numbers.0),
                cap_high: s(cap_numbers.1),
                cap_low: s(cap_numbers.2),
                inv_da: s(inv_da),
                wedge: wedge.map(s),
                cut: cut_numbers.map(|c| c.map(s)),
                zero: s(0.0),
            },
            a_outer,
            a_inner: across - beta_inner * beta_inner,
            sphere: matches!(slice.outer, Round::Sphere { .. }),
            d: [d.a, d.p, d.q],
            a: slice.a,
            outer: slice.outer,
            m_outer,
            inner: slice.inner,
            m_inner,
            hole: slice.hole(),
            wedge: slice.wedge,
            cap,
            cuts,
            light,
            flat,
            k_outer: 1.0 / (1.0 + m_outer * m_outer).sqrt(),
            k_inner: 1.0 / (1.0 + m_inner * m_inner).sqrt(),
            color,
            cut,
            ink,
        }
    }

    /// Whether the direction (p, q) is in the part of the turn that is there.
    #[inline(always)]
    fn kept(&self, p: F4, q: F4) -> M4 {
        let Some(w) = &self.wedge else { return yes() };
        let [s0, s1, e0, e1] = self.v.wedge;
        let from = s0 * q - s1 * p;
        let to = p * e1 - q * e0;
        if w.flat {
            from.abs().le(s(EDGE) * (p.abs() + q.abs())) & (s0 * p + s1 * q).ge(self.v.zero)
        } else if w.narrow {
            from.ge(self.v.zero) & to.ge(self.v.zero)
        } else {
            !(from.lt(self.v.zero) & to.lt(self.v.zero))
        }
    }

    /// The radius of the outer wall where the line has the places `x`.
    fn outer_at(&self, x: F4) -> F4 {
        match self.outer {
            Round::Cone { r } => s(r[0]) + s(self.m_outer) * (x - s(self.a[0])),
            Round::Sphere { c, r } => {
                let u = x - s(c);
                (s(r * r) - u * u).max(s(0.0)).sqrt()
            }
        }
    }

    fn inner_at(&self, x: F4) -> F4 {
        if self.hole {
            s(self.inner[0]) + s(self.m_inner) * (x - s(self.a[0]))
        } else {
            s(0.0)
        }
    }
}

impl Lanes for SliceK {
    #[inline(never)]
    fn hit4(&self, [oa, op, oq]: Origins) -> (F4, F4) {
        let v = &self.v;
        let along = op * v.dp + oq * v.dq;
        let near = op * op + oq * oq;
        let mut best = (s(INF), v.zero);
        let valid = |t: F4| {
            let x = oa + t * v.da;
            x.ge(v.low) & x.le(v.high) & self.kept(op + t * v.dp, oq + t * v.dq)
        };

        let (b, c) = if self.sphere {
            let u = oa - v.center;
            (along + u * v.da, near + u * u - v.r2)
        } else {
            let alpha = v.alpha0 + v.m_outer * oa;
            (along - alpha * v.beta, near - alpha * alpha)
        };
        take(
            &mut best,
            first_root(self.a_outer, b, c, valid),
            WALL as f32,
        );
        if self.hole {
            let alpha = v.alpha_inner + v.m_inner * oa;
            let (b, c) = (along - alpha * v.beta_inner, near - alpha * alpha);
            take(
                &mut best,
                first_root(self.a_inner, b, c, valid),
                HOLE as f32,
            );
        }
        if let Some(face) = self.cap {
            let t = (v.cap_x - oa) * v.inv_da;
            let (p, q) = (op + t * v.dp, oq + t * v.dq);
            let rho2 = p * p + q * q;
            let ok = rho2.le(v.cap_high) & rho2.ge(v.cap_low) & self.kept(p, q);
            take(&mut best, ok.select(t, s(INF)), face);
        }
        for (k, face) in self.cuts.iter().enumerate() {
            let Some(face) = face else { continue };
            let [cs, sn, inv_den] = v.cut[k];
            let t = -(oq * cs - op * sn) * inv_den;
            let x = oa + t * v.da;
            let radial = (op + t * v.dp) * cs + (oq + t * v.dq) * sn;
            let (low, high) = (self.inner_at(x), self.outer_at(x));
            let ok = x.ge(v.low)
                & x.le(v.high)
                & radial.ge(low * s(1.0 - EDGE) - s(EDGE))
                & radial.le(high * s(1.0 + EDGE) + s(EDGE));
            take(&mut best, ok.select(t, s(INF)), *face);
        }
        let hit = best.0.lt(s(INF));
        (best.0, hit.select(best.1, v.zero))
    }

    #[inline(never)]
    fn color4(&self, face: F4, t: F4, [oa, op, oq]: Origins) -> [F4; 3] {
        let [da, dp, dq] = self.d;
        let [la, lp, lq] = self.light;
        let (x, p, q) = (oa + t * s(da), op + t * s(dp), oq + t * s(dq));
        let across = p * s(lp) + q * s(lq);
        let across_d = p * s(dp) + q * s(dq);
        let is = |code: u8| face.eq(s(code as f32));
        let mut facing = s(0.0);
        for (code, value) in self.flat {
            facing = face.eq(s(code)).select(s(value), facing);
        }
        let wall = is(WALL);
        if wall.any() {
            let f = match self.outer {
                Round::Cone { .. } => {
                    let rho = self.outer_at(x).max(s(1e-6));
                    s(self.k_outer) * (s(-self.m_outer * la) + across / rho)
                }
                Round::Sphere { c, r } => ((x - s(c)) * s(la) + across) * s(1.0 / r),
            };
            facing = wall.select(f, facing);
        }
        let hole = is(HOLE);
        if hole.any() {
            let rho = self.inner_at(x).max(s(1e-6));
            let f = s(self.k_inner) * (s(self.m_inner * la) - across / rho);
            facing = hole.select(f, facing);
        }
        let cut = is(CUT0) | is(CUT1);
        let base = [0, 1, 2].map(|c| cut.select(s(self.cut[c]), s(self.color[c])));
        let color = lit4(base, clamp01(facing));
        if self.ink.ends == [0.0, 0.0] {
            return color;
        }
        // Lines at the ends of the wall, and around the rim of the flat faces.
        let rho = (p * p + q * q).sqrt().max(s(1e-6));
        let w = across_d / rho;
        let mut dark = s(0.0);
        if wall.any() || hole.any() {
            let slope = wall.select(s(self.m_outer), s(self.m_inner));
            let along = s(da) + slope * w;
            let speed =
                (s(1.0) + slope * slope - along * along).max(s(1e-4)).sqrt() * s(self.ink.scale);
            let ends = line4((x - s(self.a[0])) * speed, self.ink.half) * s(self.ink.ends[0])
                + line4((s(self.a[1]) - x) * speed, self.ink.half) * s(self.ink.ends[1]);
            dark = (wall | hole).select(ends, dark);
        }
        // A cut face runs straight along the axis, so its lines are as on a cylinder.
        let cuts = is(CUT0) | is(CUT1);
        if cuts.any() {
            let speed = s((1.0 - da * da).max(1e-4).sqrt() * self.ink.scale);
            let ends = line4((x - s(self.a[0])) * speed, self.ink.half) * s(self.ink.ends[0])
                + line4((s(self.a[1]) - x) * speed, self.ink.half) * s(self.ink.ends[1]);
            dark = cuts.select(ends, dark);
        }
        let flat_face = is(CAP0) | is(CAP1);
        if flat_face.any() {
            let speed = (s(1.0) - w * w).max(s(1e-4)).sqrt() * s(self.ink.scale);
            let (outer, inner) = (
                self.outer_at(x_cap(self, face)),
                self.inner_at(x_cap(self, face)),
            );
            let rim = line4((outer - rho) * speed, self.ink.half).max(if self.hole {
                line4((rho - inner) * speed, self.ink.half)
            } else {
                s(0.0)
            });
            dark = flat_face.select(rim * s(0.6 * self.ink.ends[0].max(self.ink.ends[1])), dark);
        }
        inked(color, dark.min(s(1.0)))
    }
}

/// The place on the axis of the flat end that a face is on.
fn x_cap(k: &SliceK, face: F4) -> F4 {
    face.eq(s(CAP0 as f32)).select(s(k.a[0]), s(k.a[1]))
}

pub struct BandK {
    d: [f32; 3],
    across: f32,
    a: [f32; 2],
    round: Round,
    m: f32,
    wedge: Option<Wedge>,
    normals: [[f32; 2]; 2],
    inv_w: f32,
    smooth: bool,
    light: [f32; 3],
    color: Color,
    pale: Color,
    ink: Ink,
}

impl BandK {
    pub fn new(band: &Band, d: &Dir, light: [f32; 3], color: Color, pale: f32, ink: Ink) -> BandK {
        let [a0, a1] = band.a;
        BandK {
            d: [d.a, d.p, d.q],
            across: d.p * d.p + d.q * d.q,
            a: band.a,
            round: band.round,
            m: band.round.slope(a0, a1),
            wedge: band.wedge,
            normals: band.normals,
            inv_w: if a1 - a0 > 1e-12 {
                1.0 / (a1 - a0)
            } else {
                0.0
            },
            smooth: matches!(band.round, Round::Cone { .. }) && a1 - a0 > 1e-12,
            light,
            color,
            pale: color.map(|c| c + (255.0 - c) * pale),
            ink,
        }
    }

    fn radius_at(&self, x: F4) -> F4 {
        match self.round {
            Round::Cone { r } => s(r[0]) + s(self.m) * (x - s(self.a[0])),
            Round::Sphere { c, r } => {
                let u = x - s(c);
                (s(r * r) - u * u).max(s(0.0)).sqrt()
            }
        }
    }
}

impl Lanes for BandK {
    #[inline(never)]
    fn hit4(&self, [oa, op, oq]: Origins) -> (F4, F4) {
        let [da, dp, dq] = self.d;
        let [a0, a1] = self.a;
        let along = op * s(dp) + oq * s(dq);
        let near = op * op + oq * oq;
        let valid = |t: F4| {
            let x = oa + t * s(da);
            x.ge(s(a0 - EDGE))
                & x.le(s(a1 + EDGE))
                & kept4(&self.wedge, op + t * s(dp), oq + t * s(dq))
        };
        let (a, b, c) = match self.round {
            Round::Cone { r } => {
                let alpha = s(r[0]) + s(self.m) * (oa - s(a0));
                let beta = self.m * da;
                (
                    self.across - beta * beta,
                    along - alpha * s(beta),
                    near - alpha * alpha,
                )
            }
            Round::Sphere { c, r } => {
                let u = oa - s(c);
                (
                    self.across + da * da,
                    along + u * s(da),
                    near + u * u - s(r * r),
                )
            }
        };
        let t = first_root(a, b, c, valid);
        let (x, p, q) = (oa + t * s(da), op + t * s(dp), oq + t * s(dq));
        // The straight normal against the line of sight tells which side is seen.
        let toward = match self.round {
            Round::Cone { .. } => {
                s(-self.m * da) + (p * s(dp) + q * s(dq)) / self.radius_at(x).max(s(1e-6))
            }
            Round::Sphere { c, .. } => (x - s(c)) * s(da) + p * s(dp) + q * s(dq),
        };
        let face = toward
            .lt(s(0.0))
            .select(s(OUTSIDE as f32), s(INSIDE as f32));
        (t, t.lt(s(INF)).select(face, s(0.0)))
    }

    #[inline(never)]
    fn color4(&self, face: F4, t: F4, [oa, op, oq]: Origins) -> [F4; 3] {
        let [da, dp, dq] = self.d;
        let [la, lp, lq] = self.light;
        let (x, p, q) = (oa + t * s(da), op + t * s(dp), oq + t * s(dq));
        let across = p * s(lp) + q * s(lq);
        let facing = if self.smooth {
            let u = ((x - s(self.a[0])) * s(self.inv_w)).max(s(0.0)).min(s(1.0));
            let [n0, n1] = self.normals;
            let na = s(n0[0]) + s(n1[0] - n0[0]) * u;
            let nr = s(n0[1]) + s(n1[1] - n0[1]) * u;
            let rho = self.radius_at(x).max(s(1e-6));
            (na * s(la) + nr * across / rho) / (na * na + nr * nr).max(s(1e-12)).sqrt()
        } else {
            match self.round {
                Round::Cone { .. } => {
                    let rho = self.radius_at(x).max(s(1e-6));
                    (s(-self.m * la) + across / rho) * s(1.0 / (1.0 + self.m * self.m).sqrt())
                }
                Round::Sphere { c, r } => ((x - s(c)) * s(la) + across) * s(1.0 / r),
            }
        };
        // The side that the viewer sees faces the viewer.
        let inside = face.eq(s(INSIDE as f32));
        let facing = inside.select(-facing, facing);
        let base = [0, 1, 2].map(|c| inside.select(s(self.pale[c]), s(self.color[c])));
        let color = lit4(base, clamp01(facing));
        if self.ink.ends == [0.0, 0.0] {
            return color;
        }
        let rho = self.radius_at(x).max(s(1e-6));
        let w = (p * s(dp) + q * s(dq)) / rho;
        let slope = match self.round {
            Round::Cone { .. } => s(self.m),
            Round::Sphere { c, .. } => -(x - s(c)) / rho,
        };
        let along = s(da) + slope * w;
        let speed =
            (s(1.0) + slope * slope - along * along).max(s(1e-4)).sqrt() * s(self.ink.scale);
        let dark = line4((x - s(self.a[0])) * speed, self.ink.half) * s(self.ink.ends[0])
            + line4((s(self.a[1]) - x) * speed, self.ink.half) * s(self.ink.ends[1]);
        inked(color, dark.min(s(1.0)))
    }
}

pub struct SheetK {
    d: [f32; 3],
    across: f32,
    a: [f32; 2],
    kappa: f32,
    half: f32,
    /// 1 - kappa p must be at least this for a point of the circle to be on the strip.
    limit: f32,
    flat: bool,
    light: [f32; 3],
    color: Color,
    pale: Color,
    ink: Ink,
}

impl SheetK {
    pub fn new(
        sheet: &Sheet,
        d: &Dir,
        light: [f32; 3],
        color: Color,
        pale: f32,
        ink: Ink,
    ) -> SheetK {
        SheetK {
            d: [d.a, d.p, d.q],
            across: d.p * d.p + d.q * d.q,
            a: sheet.a,
            kappa: sheet.kappa,
            half: sheet.half,
            limit: ((sheet.kappa * sheet.half).min(PI) as f64).cos() as f32 - EDGE,
            flat: sheet.kappa.abs() * sheet.half < 1e-4,
            light,
            color,
            pale: color.map(|c| c + (255.0 - c) * pale),
            ink,
        }
    }
}

impl Lanes for SheetK {
    #[inline(never)]
    fn hit4(&self, [oa, op, oq]: Origins) -> (F4, F4) {
        let [da, dp, dq] = self.d;
        let [a0, a1] = self.a;
        let k = self.kappa;
        let along = op * s(dp) + oq * s(dq);
        let near = op * op + oq * oq;
        let valid = |t: F4| {
            let x = oa + t * s(da);
            let (p, q) = (op + t * s(dp), oq + t * s(dq));
            let on = if self.flat {
                (q * (s(1.0) + s(k) * p)).abs().le(s(self.half + EDGE))
            } else {
                (s(1.0) - s(k) * p).ge(s(self.limit))
            };
            x.ge(s(a0 - EDGE)) & x.le(s(a1 + EDGE)) & on
        };
        let a = k * self.across;
        let (b, c) = (along * s(k) - s(dp), near * s(k) - s(2.0) * op);
        let t = if a.abs() < 1e-12 {
            // A flat strip: the line meets the plane p = 0 once.
            let t = -c / (s(2.0) * b);
            valid(t).select(t, s(INF))
        } else {
            first_root(a, b, c, valid)
        };
        let (p, q) = (op + t * s(dp), oq + t * s(dq));
        let toward = (s(k) * p - s(1.0)) * s(dp) + s(k) * q * s(dq);
        let face = toward
            .lt(s(0.0))
            .select(s(OUTSIDE as f32), s(INSIDE as f32));
        (t, t.lt(s(INF)).select(face, s(0.0)))
    }

    #[inline(never)]
    fn color4(&self, face: F4, t: F4, [oa, op, oq]: Origins) -> [F4; 3] {
        let [da, dp, dq] = self.d;
        let [_, lp, lq] = self.light;
        let (x, p, q) = (oa + t * s(da), op + t * s(dp), oq + t * s(dq));
        let facing = (s(self.kappa) * p - s(1.0)) * s(lp) + s(self.kappa) * q * s(lq);
        let inside = face.eq(s(INSIDE as f32));
        let facing = inside.select(-facing, facing);
        let base = [0, 1, 2].map(|c| inside.select(s(self.pale[c]), s(self.color[c])));
        let color = lit4(base, clamp01(facing));
        if self.ink.ends == [0.0, 0.0] {
            return color;
        }
        // The strip runs straight along the axis.
        let speed = s((1.0 - da * da).max(1e-4).sqrt() * self.ink.scale);
        let dark = line4((x - s(self.a[0])) * speed, self.ink.half) * s(self.ink.ends[0])
            + line4((s(self.a[1]) - x) * speed, self.ink.half) * s(self.ink.ends[1]);
        inked(color, dark.min(s(1.0)))
    }
}

/// The kernel of any item. There are few items, so the size of the largest does not matter.
#[allow(clippy::large_enum_variant)]
pub enum ItemK {
    Slice(SliceK),
    Band(BandK),
    Sheet(SheetK),
}
