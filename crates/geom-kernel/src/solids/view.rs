//! The camera of the solids painter and the axes that its parts turn around.

/// Keep a number that comes from outside inside a range where arithmetic stays
/// exact enough, and replace anything that is not a number.
pub fn tame(x: f64, fallback: f64, limit: f64) -> f64 {
    if x.is_finite() {
        between(x, -limit, limit)
    } else {
        fallback
    }
}

/// A number held between two others. The standard `clamp` writes its numbers into a message when they are
/// out of order, and the code for that doubles the size of the compiled file.
pub fn between(x: f64, low: f64, high: f64) -> f64 {
    x.max(low).min(high)
}

pub fn between32(x: f32, low: f32, high: f32) -> f32 {
    x.max(low).min(high)
}

/// Put a short list in order. Longer lists use `sort_pairs`. The standard sorts are
/// large, and each different list gets its own copy of one in the compiled file.
pub fn order<T>(items: &mut [T], before: impl Fn(&T, &T) -> bool) {
    for k in 1..items.len() {
        let mut at = k;
        while at > 0 && before(&items[k], &items[at - 1]) {
            at -= 1;
        }
        items[at..=k].rotate_right(1);
    }
}

pub type Vec3 = [f64; 3];

pub fn dot(a: Vec3, b: Vec3) -> f64 {
    a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
}

/// An orthographic camera. Every line of sight has the direction `dir`, and the
/// picture plane through `center` has depth 0. Smaller depth is closer.
pub struct View {
    pub width: usize,
    pub height: usize,
    pub right: Vec3,
    pub up: Vec3,
    pub dir: Vec3,
    /// Pixels per unit of length.
    pub scale: f64,
    pub center: Vec3,
    /// Screen pixels per CSS pixel, so lines look equally thick everywhere.
    pub density: f64,
}

impl View {
    /// `camera` is yaw, pitch, pixels per unit, the point in the middle of the
    /// picture (three numbers) and the density.
    pub fn new(width: usize, height: usize, camera: &[f64; 7]) -> View {
        let [yaw, pitch, scale, x, y, z, density] = *camera;
        let yaw = tame(yaw, 0.0, 1e6);
        let pitch = tame(pitch, 0.0, 1e6);
        let (sin_yaw, cos_yaw) = yaw.sin_cos();
        let (sin_pitch, cos_pitch) = pitch.sin_cos();
        let eye = [sin_yaw * cos_pitch, sin_pitch, cos_yaw * cos_pitch];
        View {
            width,
            height,
            right: [cos_yaw, 0.0, -sin_yaw],
            up: [-sin_yaw * sin_pitch, cos_pitch, -cos_yaw * sin_pitch],
            dir: eye.map(|c| -c),
            scale: if scale.is_finite() && scale > 1e-6 {
                scale.min(1e6)
            } else {
                1.0
            },
            center: [x, y, z].map(|c| tame(c, 0.0, 1e6)),
            density: if density.is_finite() && density > 0.0 {
                density.min(16.0)
            } else {
                1.0
            },
        }
    }

    /// The column and row (counted in pixels from the top left corner of the
    /// picture, so pixel centers lie at half numbers) and the depth of a point.
    pub fn project(&self, point: Vec3) -> Vec3 {
        let p = [0, 1, 2].map(|k| point[k] - self.center[k]);
        [
            self.width as f64 / 2.0 + dot(p, self.right) * self.scale,
            self.height as f64 / 2.0 - dot(p, self.up) * self.scale,
            dot(p, self.dir),
        ]
    }

    /// The point of the picture plane that pixel `(i, j)` looks through, for
    /// fractions of pixels as well. Pixel centers lie at half numbers.
    pub fn origin(&self, i: f64, j: f64) -> Vec3 {
        let u = (i - self.width as f64 / 2.0) / self.scale;
        let v = (self.height as f64 / 2.0 - j) / self.scale;
        [0, 1, 2].map(|k| self.center[k] + u * self.right[k] + v * self.up[k])
    }
}

/// The directions that a part turns around. Local coordinates are `a` along the
/// axis and `p`, `q` across it, measured from the axis line. A point beside the
/// axis is `a e_a + r (cos t e_p + sin t e_q)`. The axis along x has p = y and
/// q = z. The axis along y has p = z and q = x.
#[derive(Clone, Copy, PartialEq)]
pub struct Frame {
    pub along: Vec3,
    pub p: Vec3,
    pub q: Vec3,
    /// Where the axis line passes, as p and q.
    pub place: [f64; 2],
}

impl Frame {
    pub fn new(axis: f64, place: [f64; 2]) -> Frame {
        let [x, y, z] = [[1.0, 0.0, 0.0], [0.0, 1.0, 0.0], [0.0, 0.0, 1.0]];
        let (along, p, q) = if axis > 0.5 { (y, z, x) } else { (x, y, z) };
        Frame {
            along,
            p,
            q,
            place: place.map(|c| tame(c, 0.0, 1e6)),
        }
    }

    /// Local coordinates of a world point.
    pub fn local(&self, w: Vec3) -> Vec3 {
        [
            dot(w, self.along),
            dot(w, self.p) - self.place[0],
            dot(w, self.q) - self.place[1],
        ]
    }

    /// Local coordinates of a direction.
    pub fn local_dir(&self, w: Vec3) -> Vec3 {
        [dot(w, self.along), dot(w, self.p), dot(w, self.q)]
    }

    /// The world point of local coordinates.
    pub fn world(&self, [a, p, q]: Vec3) -> Vec3 {
        let (p, q) = (p + self.place[0], q + self.place[1]);
        [0, 1, 2].map(|k| a * self.along[k] + p * self.p[k] + q * self.q[k])
    }
}
