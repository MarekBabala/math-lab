//! Where one line of sight first meets a part, worked out exactly. The line is
//! given in the local coordinates of the part: `a` along its axis and `p`, `q`
//! across it. Nothing here knows about pixels.

#[cfg(test)]
use std::f32::consts::PI;

/// The faces of a part, as the number that a hit carries.
#[cfg(test)]
pub const NONE: u8 = 0;
/// The outer wall of a slice, or the outer side of a skin or a sheet.
pub const WALL: u8 = 1;
/// The wall of the hole in a slice, or the inner side of a skin or a sheet.
pub const HOLE: u8 = 2;
/// The flat ends at the lower and the higher end of the axis range.
pub const CAP0: u8 = 3;
pub const CAP1: u8 = 4;
/// The flat faces where the missing wedge begins and ends.
pub const CUT0: u8 = 5;
pub const CUT1: u8 = 6;

/// How far a hit may lie outside a range and still count. Parts that touch
/// leave no crack between them.
#[cfg(test)]
const EDGE: f32 = 1e-5;

/// A hit: how far along the line, and which face.
#[cfg(test)]
pub type Hit = (f32, u8);
#[cfg(test)]
pub const MISS: Hit = (f32::INFINITY, NONE);

/// The two solutions of `a t² + 2 b t + c = 0`, smaller first, found without
/// the loss of digits that the school formula has when `a` is small.
#[cfg(test)]
pub fn roots(a: f32, b: f32, c: f32) -> Option<[f32; 2]> {
    let disc = b * b - a * c;
    if !(disc >= 0.0) {
        return None;
    }
    let q = -(b + disc.sqrt().copysign(b));
    if q == 0.0 {
        // b and c are 0: the line touches at one place, or lies inside.
        return (a != 0.0).then_some([0.0, 0.0]);
    }
    let (x, y) = (
        c / q,
        if a.abs() > 1e-30 {
            q / a
        } else {
            f32::INFINITY
        },
    );
    Some(if x <= y { [x, y] } else { [y, x] })
}

/// The direction of every line of sight in the local coordinates of a part.
#[derive(Clone, Copy)]
pub struct Dir {
    pub a: f32,
    pub p: f32,
    pub q: f32,
}

/// The part of the turn that is there: a start angle and an end angle, as
/// unit vectors in the p-q plane.
#[derive(Clone, Copy)]
pub struct Wedge {
    /// The angle where the part that is there starts, and how far it goes, in radians.
    pub from: f64,
    pub span: f64,
    pub start: [f32; 2],
    pub end: [f32; 2],
    /// The angle that is there is at most half a turn.
    pub narrow: bool,
    /// Nothing is there but one flat face, which has no thickness.
    pub flat: bool,
}

impl Wedge {
    /// `from` and `to` are angles in radians. At least a whole turn is no wedge.
    pub fn new(from: f64, to: f64) -> Option<Wedge> {
        let span = to - from;
        if !(span < std::f64::consts::TAU - 1e-9) {
            return None;
        }
        let span = span.max(0.0);
        let (s, e) = (from.sin_cos(), (from + span).sin_cos());
        Some(Wedge {
            from,
            span,
            start: [s.1 as f32, s.0 as f32],
            end: [e.1 as f32, e.0 as f32],
            narrow: span <= std::f64::consts::PI,
            flat: span < 1e-7,
        })
    }

    #[cfg(test)]
    /// Whether the direction of (p, q) lies in the part that is there.
    pub fn has(&self, p: f32, q: f32) -> bool {
        let from_start = self.start[0] * q - self.start[1] * p;
        let to_end = p * self.end[1] - q * self.end[0];
        if self.flat {
            return from_start.abs() <= EDGE * (p.abs() + q.abs())
                && self.start[0] * p + self.start[1] * q >= 0.0;
        }
        if self.narrow {
            from_start >= 0.0 && to_end >= 0.0
        } else {
            // The missing part is the narrow one between the end and the start.
            !(from_start < 0.0 && to_end < 0.0)
        }
    }
}

/// The shape of a wall around the axis.
#[derive(Clone, Copy)]
pub enum Round {
    /// The radius changes in a straight line from `r[0]` at `a0` to `r[1]` at `a1`.
    Cone { r: [f32; 2] },
    /// A sphere with its middle at `c` on the axis.
    Sphere { c: f32, r: f32 },
}

impl Round {
    pub fn radius(&self, a: f32, a0: f32, a1: f32) -> f32 {
        match *self {
            Round::Cone { r } => {
                let w = a1 - a0;
                if w > 1e-12 {
                    r[0] + (r[1] - r[0]) * (a - a0) / w
                } else {
                    r[0].max(r[1])
                }
            }
            Round::Sphere { c, r } => (r * r - (a - c) * (a - c)).max(0.0).sqrt(),
        }
    }

    /// The slope of the radius, which is the first number of the normal (-m, 1).
    pub fn slope(&self, a0: f32, a1: f32) -> f32 {
        match *self {
            Round::Cone { r } if a1 - a0 > 1e-12 => (r[1] - r[0]) / (a1 - a0),
            _ => 0.0,
        }
    }

    #[cfg(test)]
    /// Where a line `o + t d` meets the wall, as the numbers of a quadratic
    /// `a t² + 2 b t + c = 0`. A cone has `r(a) = alpha + m (a - a0)`.
    fn quadratic(&self, a0: f32, a1: f32, d: &Dir, o: [f32; 3]) -> (f32, f32, f32) {
        let [oa, op, oq] = o;
        let (across, along) = (d.p * d.p + d.q * d.q, op * d.p + oq * d.q);
        let near = op * op + oq * oq;
        match *self {
            Round::Cone { r } => {
                let m = self.slope(a0, a1);
                let (alpha, beta) = (r[0] + m * (oa - a0), m * d.a);
                (
                    across - beta * beta,
                    along - alpha * beta,
                    near - alpha * alpha,
                )
            }
            Round::Sphere { c, r } => {
                let u = oa - c;
                (across + d.a * d.a, along + u * d.a, near + u * u - r * r)
            }
        }
    }
}

/// The light on the wall of a slice that is cut from a rounder solid: how much of its own normal is replaced
/// by the normal of that solid, and that normal at both ends as (along the axis, away from it).
#[derive(Clone, Copy)]
pub struct Smooth {
    pub amount: f32,
    pub normals: [[f32; 2]; 2],
}

/// A solid between two places on the axis: a disc, a washer, a cone, a piece of
/// a ball. It can have a hole of straight sides and a missing wedge.
#[derive(Clone, Copy)]
pub struct Slice {
    pub a: [f32; 2],
    pub outer: Round,
    pub inner: [f32; 2],
    pub wedge: Option<Wedge>,
    pub smooth: Option<Smooth>,
}

impl Slice {
    pub fn hole(&self) -> bool {
        self.inner[0] > 0.0 || self.inner[1] > 0.0
    }

    #[cfg(test)]
    fn inner_radius(&self, a: f32) -> f32 {
        Round::Cone { r: self.inner }.radius(a, self.a[0], self.a[1])
    }

    #[cfg(test)]
    /// The first surface of the slice that the line `o + t d` meets.
    pub fn hit(&self, d: &Dir, o: [f32; 3]) -> Hit {
        let [a0, a1] = self.a;
        let [oa, op, oq] = o;
        let mut best = MISS;
        let mut take = |t: f32, face: u8| {
            if t < best.0 {
                best = (t, face)
            }
        };
        let kept = |p: f32, q: f32| self.wedge.is_none_or(|w| w.has(p, q));
        let (inside, outside) = (a0 - EDGE, a1 + EDGE);

        // Walls: the outer one, and the hole's.
        let (a, b, c) = self.outer.quadratic(a0, a1, d, o);
        if let Some(ts) = roots(a, b, c) {
            for t in ts {
                let x = oa + t * d.a;
                if x >= inside && x <= outside && kept(op + t * d.p, oq + t * d.q) {
                    if let Round::Cone { r } = self.outer {
                        let m = self.outer.slope(a0, a1);
                        if r[0] + m * (x - a0) < -EDGE {
                            continue;
                        }
                    }
                    take(t, WALL);
                    break;
                }
            }
        }
        if self.hole() {
            let cone = Round::Cone { r: self.inner };
            let (a, b, c) = cone.quadratic(a0, a1, d, o);
            if let Some(ts) = roots(a, b, c) {
                for t in ts {
                    let x = oa + t * d.a;
                    if x >= inside
                        && x <= outside
                        && kept(op + t * d.p, oq + t * d.q)
                        && self.inner_radius(x) >= -EDGE
                    {
                        take(t, HOLE);
                        break;
                    }
                }
            }
        }
        // The flat ends are rings between the hole and the wall.
        if d.a.abs() > 1e-9 {
            for (face, x) in [(CAP0, a0), (CAP1, a1)] {
                let t = (x - oa) / d.a;
                let (p, q) = (op + t * d.p, oq + t * d.q);
                let rho2 = p * p + q * q;
                let (low, high) = (self.inner_radius(x), self.outer.radius(x, a0, a1));
                if rho2 <= high * high * (1.0 + 2.0 * EDGE) + EDGE * EDGE
                    && rho2 >= low * low * (1.0 - 2.0 * EDGE)
                    && kept(p, q)
                {
                    take(t, face);
                }
            }
        }
        // The two faces of the wedge that is missing, both flat, both through the axis.
        if let Some(w) = self.wedge {
            let faces: &[(u8, [f32; 2])] = if w.flat {
                &[(CUT0, w.start)]
            } else {
                &[(CUT0, w.start), (CUT1, w.end)]
            };
            for &(face, [cs, sn]) in faces {
                // Points with q cos - p sin = 0 and a positive share of (cos, sin).
                let (den, num) = (d.q * cs - d.p * sn, oq * cs - op * sn);
                if den.abs() < 1e-9 {
                    continue;
                }
                let t = -num / den;
                let x = oa + t * d.a;
                if x < inside || x > outside {
                    continue;
                }
                let radial = (op + t * d.p) * cs + (oq + t * d.q) * sn;
                let (low, high) = (self.inner_radius(x), self.outer.radius(x, a0, a1));
                if radial >= low * (1.0 - EDGE) - EDGE && radial <= high * (1.0 + EDGE) + EDGE {
                    take(t, face);
                }
            }
        }
        best
    }

    /// The outward normal at a hit (before it is turned to face the viewer):
    /// its parts along the axis and across it, where `across` is the unit
    /// direction from the axis to the hit point.
    pub fn normal(&self, face: u8, x: f32, p: f32, q: f32) -> [f32; 3] {
        let (a0, a1) = (self.a[0], self.a[1]);
        let rho = (p * p + q * q).sqrt().max(1e-20);
        let (cp, cq) = (p / rho, q / rho);
        match face {
            WALL => match self.outer {
                Round::Cone { .. } => {
                    let m = self.outer.slope(a0, a1);
                    let k = 1.0 / (1.0 + m * m).sqrt();
                    [-m * k, cp * k, cq * k]
                }
                Round::Sphere { c, r } => [(x - c) / r, p / r, q / r],
            },
            HOLE => {
                let m = Round::Cone { r: self.inner }.slope(a0, a1);
                let k = 1.0 / (1.0 + m * m).sqrt();
                [m * k, -cp * k, -cq * k]
            }
            CAP0 => [-1.0, 0.0, 0.0],
            CAP1 => [1.0, 0.0, 0.0],
            CUT0 => {
                let w = self.wedge.unwrap();
                [0.0, w.start[1], -w.start[0]]
            }
            _ => {
                let w = self.wedge.unwrap();
                [0.0, -w.end[1], w.end[0]]
            }
        }
    }
}

/// A surface without an inside, between two places on the axis. Its radius
/// changes in a straight line or follows a sphere, and the light can use
/// a smoother normal than the straight one.
#[derive(Clone, Copy)]
pub struct Band {
    pub a: [f32; 2],
    pub round: Round,
    /// The normals at both ends as (along the axis, away from the axis).
    pub normals: [[f32; 2]; 2],
    pub wedge: Option<Wedge>,
}

/// Which side of a band or sheet a hit is on.
pub const OUTSIDE: u8 = WALL;
pub const INSIDE: u8 = HOLE;

impl Band {
    #[cfg(test)]
    pub fn hit(&self, d: &Dir, o: [f32; 3]) -> Hit {
        let [a0, a1] = self.a;
        let (a, b, c) = self.round.quadratic(a0, a1, d, o);
        let Some(ts) = roots(a, b, c) else {
            return MISS;
        };
        for t in ts {
            let x = o[0] + t * d.a;
            if x < a0 - EDGE || x > a1 + EDGE {
                continue;
            }
            let (p, q) = (o[1] + t * d.p, o[2] + t * d.q);
            if !self.wedge.is_none_or(|w| w.has(p, q)) {
                continue;
            }
            if let Round::Cone { r } = self.round
                && r[0] + self.round.slope(a0, a1) * (x - a0) < -EDGE
            {
                continue;
            }
            let n = self.straight(x, p, q);
            let outside = n[0] * d.a + n[1] * d.p + n[2] * d.q < 0.0;
            return (t, if outside { OUTSIDE } else { INSIDE });
        }
        MISS
    }

    #[cfg(test)]
    /// The normal of the straight surface, pointing away from the axis.
    pub fn straight(&self, x: f32, p: f32, q: f32) -> [f32; 3] {
        let rho = (p * p + q * q).sqrt().max(1e-20);
        let (cp, cq) = (p / rho, q / rho);
        match self.round {
            Round::Cone { .. } => {
                let m = self.round.slope(self.a[0], self.a[1]);
                let k = 1.0 / (1.0 + m * m).sqrt();
                [-m * k, cp * k, cq * k]
            }
            Round::Sphere { c, r } => [(x - c) / r, p / r, q / r],
        }
    }
}

/// A strip of cloth along the axis that lies on a circle around the point
/// (1 / kappa, 0) of the p-q plane through (0, 0). A flat strip has kappa 0.
/// The strip reaches `half` to both sides of that point along the circle, and
/// from `a[0]` to `a[1]` along the axis.
#[derive(Clone, Copy)]
pub struct Sheet {
    pub a: [f32; 2],
    pub kappa: f32,
    pub half: f32,
}

impl Sheet {
    #[cfg(test)]
    /// Whether a point of the circle is on the strip. Its distance from the
    /// bottom of the circle is `half` or less when the cosine of the turn is
    /// at least cos(kappa * half).
    pub fn has(&self, p: f32, q: f32) -> bool {
        let k = self.kappa;
        // The far side of the circle is never on the strip, however large the circle is.
        let near = 1.0 - k * p >= (k * self.half).min(PI).cos() - super::kernel::SLACK;
        if k.abs() * self.half < super::kernel::FLAT {
            near && (q * (1.0 + k * p)).abs() <= self.half + EDGE
        } else {
            near
        }
    }

    #[cfg(test)]
    pub fn hit(&self, d: &Dir, o: [f32; 3]) -> Hit {
        let [a0, a1] = self.a;
        let k = self.kappa;
        let [oa, op, oq] = o;
        // k (p² + q²) = 2 p along the line, which stays a line when k is 0.
        let across = d.p * d.p + d.q * d.q;
        let (a, b, c) = (
            k * across,
            k * (op * d.p + oq * d.q) - d.p,
            k * (op * op + oq * oq) - 2.0 * op,
        );
        let ts = if a.abs() < 1e-12 {
            if b == 0.0 {
                return MISS;
            }
            let t = -c / (2.0 * b);
            [t, t]
        } else if let Some(ts) = roots(a, b, c) {
            ts
        } else {
            return MISS;
        };
        for t in ts {
            let x = oa + t * d.a;
            if x < a0 - EDGE || x > a1 + EDGE {
                continue;
            }
            let (p, q) = (op + t * d.p, oq + t * d.q);
            if !self.has(p, q) {
                continue;
            }
            let n = self.normal(p, q);
            let outside = n[1] * d.p + n[2] * d.q < 0.0;
            return (t, if outside { OUTSIDE } else { INSIDE });
        }
        MISS
    }

    #[cfg(test)]
    /// The normal that points away from the center of the circle.
    pub fn normal(&self, p: f32, q: f32) -> [f32; 3] {
        [0.0, self.kappa * p - 1.0, self.kappa * q]
    }

    /// The place on the p-q plane at distance `s` along the strip.
    pub fn at(&self, s: f64) -> [f64; 2] {
        let k = self.kappa as f64;
        if k.abs() < 1e-9 {
            [0.0, s]
        } else {
            [(1.0 - (k * s).cos()) / k, (k * s).sin() / k]
        }
    }
}
