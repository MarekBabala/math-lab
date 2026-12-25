//! The 3D view of Monge's theorem, painted one row of pixels at a time.
//!
//! Look straight through one pixel. That line of sight can cross the glass
//! floor, two tangent planes and a sphere. Find how deep each crossing is, then
//! paint the farthest first and the nearest last. Every pixel compares its own
//! depths, so a plane that only touches a sphere never looks like it cuts in.

use std::ops::Range;

/// Red, green and blue from 0 to 255.
pub(crate) type Color = [f32; 3];

pub(crate) const PAPER: Color = [255.0; 3];
/// The colors of A, B and C in every lesson.
const SPHERES: [Color; 3] = [
    [250.0, 135.0, 59.0],
    [8.0, 181.0, 161.0],
    [119.0, 87.0, 250.0],
];
/// The color that a ball takes on where no light reaches it.
pub(crate) const SHADOW: Color = [60.0, 50.0, 120.0];
/// The light comes from this direction (x, y, z).
const LIGHT: [f64; 3] = [0.35, -0.4, 0.8];

/// How a sheet of colored glass looks. An alpha of 0 is invisible, 1 is solid.
struct Glass {
    fill: Color,
    alpha: f32,
    ink: Color,
    ink_alpha: f32,
    line_width: f64,
}

const FLOOR: Glass = Glass {
    fill: [220.0, 215.0, 250.0],
    alpha: 0.45,
    ink: [185.0, 180.0, 216.0],
    ink_alpha: 0.7,
    line_width: 1.0,
};
/// Both tangent planes.
const TANGENT: Glass = Glass {
    fill: [91.0, 155.0, 240.0],
    alpha: 0.15,
    ink: [90.0, 143.0, 219.0],
    ink_alpha: 1.0,
    line_width: 0.45,
};

// The compiler turns these comparisons into instructions that handle four
// pixels at once. With the standard min and max, painting takes more than twice
// as long.
pub(crate) fn least(a: f32, b: f32) -> f32 {
    if a < b { a } else { b }
}
pub(crate) fn most(a: f32, b: f32) -> f32 {
    if a > b { a } else { b }
}
/// Keep a share between 0 and 1.
pub(crate) fn share(a: f32) -> f32 {
    least(most(a, 0.0), 1.0)
}

/// Where the viewer stands. JavaScript places its labels with the same numbers.
pub struct Camera {
    pub yaw: f64,
    pub pitch: f64,
    /// Pixels per unit of length.
    pub scale: f64,
    /// The point of the floor in the middle of the picture.
    pub x: f64,
    pub y: f64,
    /// Screen pixels per CSS pixel, so lines look equally thick everywhere.
    pub density: f64,
}

/// The rectangle of floor to draw, with a grid line every `step` units. A step
/// of 0 leaves the grid out.
pub struct Floor {
    pub x: [f64; 2],
    pub y: [f64; 2],
    pub step: f64,
}

/// A value that changes at a steady rate across the picture. On a flat surface
/// that is true of depth, x and y alike.
#[derive(Clone, Copy)]
struct Ramp {
    start: f64,
    right: f64,
    down: f64,
}

impl Ramp {
    fn at(&self, i: f64, j: usize) -> f64 {
        self.start + self.right * i + self.down * j as f64
    }
    /// Change over one pixel in the steepest direction.
    fn rate(&self) -> f64 {
        (self.right * self.right + self.down * self.down).sqrt()
    }
    /// Start and step along row `j` after measuring from `zero` in units of `size`.
    fn along(&self, j: usize, zero: f64, size: f64) -> [f32; 2] {
        [
            ((self.at(0.0, j) - zero) / size) as f32,
            (self.right / size) as f32,
        ]
    }
}

/// The turned axes: u points right, w points up, and depth points away.
struct View {
    sin_yaw: f64,
    cos_yaw: f64,
    sin_pitch: f64,
    cos_pitch: f64,
    scale: f64,
    /// u and w at the center of the top left pixel.
    left: f64,
    top: f64,
}

impl View {
    fn new(width: usize, height: usize, camera: &Camera) -> View {
        let ((sin_yaw, cos_yaw), (sin_pitch, cos_pitch)) =
            (camera.yaw.sin_cos(), camera.pitch.sin_cos());
        let scale = camera.scale;
        let (left, top) = (
            (1.0 - width as f64) / (2.0 * scale),
            (height as f64 - 1.0) / (2.0 * scale),
        );
        View {
            sin_yaw,
            cos_yaw,
            sin_pitch,
            cos_pitch,
            scale,
            left,
            top,
        }
    }

    /// Turn a point or direction and return its u, w and depth.
    fn turn(&self, [x, y, z]: [f64; 3]) -> [f64; 3] {
        let u = x * self.cos_yaw - y * self.sin_yaw;
        let v = x * self.sin_yaw + y * self.cos_yaw;
        [
            u,
            v * self.sin_pitch + z * self.cos_pitch,
            v * self.cos_pitch - z * self.sin_pitch,
        ]
    }

    /// The column of pixels where a point with this u appears.
    fn column(&self, u: f64) -> f64 {
        (u - self.left) * self.scale
    }

    /// The value `base + by_u * u + by_w * w`, counted in pixels.
    fn ramp(&self, [base, by_u, by_w]: [f64; 3]) -> Ramp {
        Ramp {
            start: base + by_u * self.left + by_w * self.top,
            right: by_u / self.scale,
            down: -by_w / self.scale,
        }
    }
}

/// The part of a plane that lies above or below the floor rectangle.
struct Plane {
    look: &'static Glass,
    depth: Ramp,
    x: Ramp,
    y: Ramp,
    floor_x: [f64; 2],
    floor_y: [f64; 2],
    /// The columns of its leftmost and rightmost corner.
    ends: [f64; 2],
    /// Line width in pixels, and how much of the color below the ink hides.
    line: f32,
    ink_alpha: f32,
    /// Distance between grid lines. The tangent planes have none.
    grid: Option<f64>,
}

impl Plane {
    /// The plane z = ax + by + c. Returns nothing when it is seen exactly edge on.
    fn new(
        [a, b, c]: [f64; 3],
        view: &View,
        camera: &Camera,
        floor: &Floor,
        look: &'static Glass,
    ) -> Option<Plane> {
        // Along the floor, u points right and v points away: z = pu + qv + c.
        let p = a * view.cos_yaw - b * view.sin_yaw;
        let q = a * view.sin_yaw + b * view.cos_yaw;
        let c = c + a * camera.x + b * camera.y;
        // A line of sight keeps u and w and has v = w sin + d cos, z = w cos - d sin
        // at depth d. Put both into the equation of the plane and solve for d.
        let (sin, cos) = (view.sin_pitch, view.cos_pitch);
        let facing = sin + q * cos;
        if facing.abs() < 1e-6 {
            return None;
        }
        let depth = [-c / facing, -p / facing, (cos - q * sin) / facing];
        let v = [depth[0] * cos, depth[1] * cos, depth[2] * cos + sin];
        // Turn u and v back into x and y.
        let back = |center: f64, by_u: f64, by_v: f64| {
            view.ramp([center + by_v * v[0], by_u + by_v * v[1], by_v * v[2]])
        };
        let [mut left, mut right] = [f64::INFINITY, f64::NEG_INFINITY];
        for x in floor.x {
            for y in floor.y {
                let [u, ..] = view.turn([x - camera.x, y - camera.y, 0.0]);
                left = left.min(view.column(u));
                right = right.max(view.column(u));
            }
        }
        // A line thinner than one pixel is drawn one pixel wide but fainter, because
        // a thinner one would jump from pixel to pixel in visible steps.
        let line = (look.line_width * camera.density) as f32;
        Some(Plane {
            look,
            depth: view.ramp(depth),
            x: back(camera.x, view.cos_yaw, view.sin_yaw),
            y: back(camera.y, -view.sin_yaw, view.cos_yaw),
            floor_x: floor.x,
            floor_y: floor.y,
            ends: [left, right],
            line: line.max(1.0),
            ink_alpha: look.ink_alpha * line.min(1.0),
            grid: None,
        })
    }

    /// The pixels of row `j` that this plane covers, at least partly.
    fn span(&self, j: usize, width: usize) -> Range<usize> {
        // Half of the outline lies outside, and it fades over half a pixel more.
        let edge = (self.line as f64 + 1.0) / 2.0;
        // Lines that meet at a sharp corner would otherwise run on past it.
        let mut first = (self.ends[0] - edge).ceil().max(0.0);
        let mut last = (self.ends[1] + edge).floor().min(width as f64 - 1.0);
        for (ramp, [low, high]) in [(self.x, self.floor_x), (self.y, self.floor_y)] {
            let (start, edge) = (ramp.at(0.0, j), ramp.rate() * edge);
            let (low, high) = (low - edge - start, high + edge - start);
            if ramp.right.abs() > 1e-12 {
                let (a, b) = (low / ramp.right, high / ramp.right);
                first = first.max(a.min(b).ceil());
                last = last.min(a.max(b).floor());
            } else if low > 0.0 || high < 0.0 {
                return 0..0;
            }
        }
        if first <= last {
            first as usize..last as usize + 1
        } else {
            0..0
        }
    }

    /// Lay the glass and then its lines over part of a row. `visible` is the
    /// share of each pixel where nothing solid stands in front.
    fn paint(
        &self,
        j: usize,
        span: Range<usize>,
        row: &mut Colors,
        visible: impl Fn(usize) -> f32,
    ) {
        let (x_rate, y_rate) = (self.x.rate(), self.y.rate());
        let [x, x_step] = self.x.along(j, self.floor_x[0], x_rate);
        let [y, y_step] = self.y.along(j, self.floor_y[0], y_rate);
        let wide = ((self.floor_x[1] - self.floor_x[0]) / x_rate) as f32;
        let long = ((self.floor_y[1] - self.floor_y[0]) / y_rate) as f32;
        // Pixels to the nearest border, negative outside.
        let inside = |i: usize| {
            let (x, y) = (x + x_step * i as f32, y + y_step * i as f32);
            least(least(x, wide - x), least(y, long - y))
        };
        let (alpha, ink, line) = (self.look.alpha, self.ink_alpha, self.line);
        // Line edges fade over one pixel.
        let stroke = |distance: f32| share(0.5 + 0.5 * line - distance);

        blend(row, span.clone(), self.look.fill, |i| {
            alpha * share(inside(i) + 0.5) * visible(i)
        });
        let Some(grid) = self.grid else {
            return blend(row, span, self.look.ink, |i| {
                ink * stroke(inside(i).abs()) * visible(i)
            });
        };
        let [gx, gx_step] = self.x.along(j, self.floor_x[0].ceil(), grid);
        let [gy, gy_step] = self.y.along(j, self.floor_y[0].ceil(), grid);
        let (gap_x, gap_y) = ((grid / x_rate) as f32, (grid / y_rate) as f32);
        blend(row, span, self.look.ink, |i| {
            let (x, y) = (gx + gx_step * i as f32, gy + gy_step * i as f32);
            let to_x = (x - (x + 0.5).floor()).abs() * gap_x;
            let to_y = (y - (y + 0.5).floor()).abs() * gap_y;
            let edge = inside(i);
            // Grid lines stop at the border, which is a line itself.
            let nearest = least(edge.abs(), most(least(to_x, to_y), -edge));
            ink * stroke(nearest) * visible(i)
        });
    }
}

/// A ball, measured in pixels except for its depth.
struct Sphere {
    i: f32,
    j: f32,
    radius: f32,
    depth: f32,
    color: Color,
}

impl Sphere {
    fn span(&self, j: usize, width: usize) -> Range<usize> {
        let (down, reach) = (j as f32 - self.j, self.radius + 0.5);
        let half = (reach * reach - down * down).max(0.0).sqrt();
        let (first, last) = (
            (self.i - half).ceil().max(0.0),
            (self.i + half).floor().min(width as f32 - 1.0),
        );
        if half > 0.0 && first <= last {
            first as usize..last as usize + 1
        } else {
            0..0
        }
    }
}

/// Red, green and blue for one row, kept apart so four pixels fit in one step.
type Colors = [Vec<f32>; 3];

fn blend(row: &mut Colors, span: Range<usize>, color: Color, alpha: impl Fn(usize) -> f32) {
    let start = span.start;
    let [red, green, blue] = row.each_mut().map(|channel| &mut channel[span.clone()]);
    for (k, ((red, green), blue)) in red.iter_mut().zip(green).zip(blue).enumerate() {
        let alpha = alpha(start + k);
        *red += (color[0] - *red) * alpha;
        *green += (color[1] - *green) * alpha;
        *blue += (color[2] - *blue) * alpha;
    }
}

/// Working space for one row, reused so that painting never waits for memory.
#[derive(Default)]
pub struct Row {
    picture: Colors,
    ball: Colors,
    /// Depth of the front of the ball.
    depth: Vec<f32>,
    /// Pixels from the middle of the ball to its front.
    bulge: Vec<f32>,
    /// How much of each pixel the ball covers.
    cover: Vec<f32>,
    /// Depth of the closest ball so far.
    nearest: Vec<f32>,
}

impl Row {
    pub fn resize(&mut self, width: usize) {
        let numbers = [
            &mut self.depth,
            &mut self.bulge,
            &mut self.cover,
            &mut self.nearest,
        ];
        for list in self.picture.iter_mut().chain(&mut self.ball).chain(numbers) {
            list.resize(width, 0.0);
        }
    }
}

pub struct Scene {
    planes: Vec<Plane>,
    /// Farthest first.
    spheres: Vec<Sphere>,
    light: [f32; 3],
    /// Length of one pixel.
    pixel: f32,
}

impl Scene {
    /// `circles` holds x, y and radius for each sphere. `radius` holds a, b and c
    /// of R(x, y) = ax + by + c, the flat function that equals each circle's
    /// radius at its center. Without it, only the floor and spheres are drawn.
    pub fn new(
        width: usize,
        height: usize,
        camera: &Camera,
        floor: &Floor,
        circles: &[f64],
        radius: Option<[f64; 3]>,
    ) -> Scene {
        let view = View::new(width, height, camera);
        let plane = |equation, look| Plane::new(equation, &view, camera, floor, look);
        let mut planes = Vec::with_capacity(3);
        planes.extend(plane([0.0; 3], &FLOOR).map(|glass| Plane {
            grid: (floor.step > 0.0).then_some(floor.step),
            ..glass
        }));
        if let Some(radius) = radius {
            planes.extend(plane(tangent(radius, 1.0), &TANGENT));
            planes.extend(plane(tangent(radius, -1.0), &TANGENT));
        }
        let mut spheres = Vec::with_capacity(3);
        for (&[x, y, radius], color) in circles.as_chunks().0.iter().zip(SPHERES) {
            let [u, w, depth] = view.turn([x - camera.x, y - camera.y, 0.0]);
            spheres.push(Sphere {
                i: view.column(u) as f32,
                j: ((view.top - w) * view.scale) as f32,
                radius: (radius * view.scale) as f32,
                depth: depth as f32,
                color,
            });
        }
        farthest_first(&mut spheres, |sphere| sphere.depth as f64);
        Scene {
            planes,
            spheres,
            light: view.turn(LIGHT).map(|v| v as f32),
            pixel: (1.0 / view.scale) as f32,
        }
    }

    /// Paint row `j`, counted from the top, into `pixels`.
    pub fn paint(&self, j: usize, row: &mut Row, pixels: &mut [u32]) {
        let width = pixels.len();
        let glass: [_; 3] = std::array::from_fn(|k| {
            self.planes
                .get(k)
                .map_or(0..0, |plane| plane.span(j, width))
        });
        let balls: [_; 3] = std::array::from_fn(|k| {
            self.spheres
                .get(k)
                .map_or(0..0, |sphere| sphere.span(j, width))
        });
        let used = || glass.iter().chain(&balls).filter(|span| !span.is_empty());
        let first = used().map(|span| span.start).min().unwrap_or(0);
        let last = used().map(|span| span.end).max().unwrap_or(0);

        let paper = pack(PAPER);
        pixels[..first].fill(paper);
        pixels[last..].fill(paper);
        for (channel, color) in row.picture.iter_mut().zip(PAPER) {
            channel[first..last].fill(color);
        }
        row.nearest[first..last].fill(f32::INFINITY);

        // The floor and both tangent planes meet in a single line. The front one
        // becomes the back one there, so a row has at most two orders of glass.
        let swap = self.crossing(j).map_or(last, |i| {
            i.max(first as f64).min(last as f64).ceil() as usize
        });
        for part in [first..swap, swap..last] {
            if part.is_empty() {
                continue;
            }
            // Halfway between the first and the last pixel of this part.
            let middle = (part.start + part.end - 1) as f64 / 2.0;
            let mut order: [usize; 3] = [0, 1, 2];
            let order = &mut order[..self.planes.len()];
            farthest_first(order, |&k| self.planes[k].depth.at(middle, j));

            for &k in &*order {
                self.planes[k].paint(j, overlap(&part, &glass[k]), &mut row.picture, |_| 1.0);
            }
            for (sphere, ball) in self.spheres.iter().zip(&balls) {
                let span = overlap(&part, ball);
                self.shade(sphere, j, span.clone(), row);
                for &k in &*order {
                    self.cover(&self.planes[k], sphere, j, overlap(&span, &glass[k]), row);
                }
                self.place(span, row);
            }
        }
        let [red, green, blue] = row.picture.each_ref().map(|channel| &channel[first..last]);
        for (((pixel, red), green), blue) in
            pixels[first..last].iter_mut().zip(red).zip(green).zip(blue)
        {
            *pixel = pack([*red, *green, *blue]);
        }
    }

    /// Where row `j` crosses the line shared by all the planes.
    fn crossing(&self, j: usize) -> Option<f64> {
        let [a, b, ..] = &self.planes[..] else {
            return None;
        };
        let (gap, change) = (
            a.depth.at(0.0, j) - b.depth.at(0.0, j),
            a.depth.right - b.depth.right,
        );
        (change.abs() > 1e-12).then(|| -gap / change)
    }

    /// Light one row of a ball. The surface faces away from the ball's center.
    fn shade(&self, sphere: &Sphere, j: usize, span: Range<usize>, row: &mut Row) {
        let down = j as f32 - sphere.j;
        let [right, up, away] = self.light;
        let start = span.start;
        let [red, green, blue] = row
            .ball
            .each_mut()
            .map(|channel| &mut channel[span.clone()]);
        let depth = &mut row.depth[span.clone()];
        let bulge = &mut row.bulge[span.clone()];
        let cover = &mut row.cover[span.clone()];
        for k in 0..span.len() {
            let across = (start + k) as f32 - sphere.i;
            // Pythagoras: across² + down² + bulge² = radius².
            let square = sphere.radius * sphere.radius - across * across - down * down;
            let out = most(square, 0.25).sqrt();
            let facing = (across * right - down * up - out * away) / sphere.radius;
            let facing = most(facing, 0.0);
            let dark = 0.3 * (1.0 - facing);
            // Multiplying four times leaves a small bright spot where the ball
            // faces the light.
            let spot = facing * facing;
            let spot = spot * spot;
            let spot = spot * spot;
            let shine = 0.45 * spot * spot;
            for (c, channel) in [&mut *red, &mut *green, &mut *blue].into_iter().enumerate() {
                let color = sphere.color[c] + (SHADOW[c] - sphere.color[c]) * dark;
                channel[k] = color + (255.0 - color) * shine;
            }
            bulge[k] = out;
            depth[k] = sphere.depth - out * self.pixel;
            // Near the outline this is the distance to it in pixels.
            cover[k] = share(square / (2.0 * sphere.radius) + 0.5);
        }
    }

    /// Lay a plane over the ball wherever the plane is closer to the viewer.
    fn cover(&self, plane: &Plane, sphere: &Sphere, j: usize, span: Range<usize>, row: &mut Row) {
        let [start, step] = plane.depth.along(j, 0.0, 1.0);
        let tilt = plane.depth.down as f32;
        let down = j as f32 - sphere.j;
        let (depth, bulge) = (&row.depth[..span.end], &row.bulge[..span.end]);
        plane.paint(j, span, &mut row.ball, |i| {
            // Fade over about one pixel where the two surfaces cross. The tiny
            // extra gap counts a plane that only touches the ball as in front.
            let lean = self.pixel / bulge[i];
            let across = i as f32 - sphere.i;
            let blur = (across * lean - step).abs() + (down * lean - tilt).abs() + 1e-6;
            let gap = depth[i] - (start + step * i as f32) + 0.02 * self.pixel;
            share(0.5 + gap / blur)
        });
    }

    /// Put the finished ball into the picture unless a closer ball hides it.
    fn place(&self, span: Range<usize>, row: &mut Row) {
        let [red, green, blue] = row
            .picture
            .each_mut()
            .map(|channel| &mut channel[span.clone()]);
        let ball = row.ball.each_ref().map(|channel| &channel[span.clone()]);
        let (depth, cover) = (&row.depth[span.clone()], &row.cover[span.clone()]);
        let nearest = &mut row.nearest[span.clone()];
        for k in 0..span.len() {
            let alpha = cover[k] * share(0.5 + (nearest[k] - depth[k]) / self.pixel);
            red[k] += (ball[0][k] - red[k]) * alpha;
            green[k] += (ball[1][k] - green[k]) * alpha;
            blue[k] += (ball[2][k] - blue[k]) * alpha;
            nearest[k] = if cover[k] > 0.5 {
                least(nearest[k], depth[k])
            } else {
                nearest[k]
            };
        }
    }
}

/// The plane z = ±R(x, y) / √(1 − a² − b²), which touches every sphere once.
fn tangent([a, b, c]: [f64; 3], side: f64) -> [f64; 3] {
    let k = side / (1.0 - a * a - b * b).sqrt();
    [a * k, b * k, c * k]
}

fn overlap(a: &Range<usize>, b: &Range<usize>) -> Range<usize> {
    let start = a.start.max(b.start);
    start..a.end.min(b.end).max(start)
}

fn farthest_first<T>(items: &mut [T], depth: impl Fn(&T) -> f64) {
    items.sort_by(|a, b| depth(b).total_cmp(&depth(a)));
}

/// One canvas pixel: red in the lowest byte, then green, blue and full opacity.
pub(crate) fn pack([red, green, blue]: Color) -> u32 {
    0xff00_0000 | ((blue + 0.5) as u32) << 16 | ((green + 0.5) as u32) << 8 | (red + 0.5) as u32
}

#[cfg(test)]
mod tests {
    use super::*;

    const CIRCLES: [f64; 9] = [-3.0, -1.0, 0.7, 1.0, 2.0, 1.4, 3.0, -1.4, 2.2];

    /// Repeatable numbers from 0 to 1.
    struct Dice(u64);
    impl Dice {
        fn roll(&mut self, low: f64, high: f64) -> f64 {
            self.0 = self.0 * 16807 % 2147483647;
            low + (high - low) * self.0 as f64 / 2147483647.0
        }
        /// Circles whose tangent planes exist, with their R(x, y).
        fn circles(&mut self) -> ([f64; 9], [f64; 3]) {
            loop {
                let c: [f64; 9] = std::array::from_fn(|k| {
                    if k % 3 == 2 {
                        self.roll(0.3, 2.8)
                    } else {
                        self.roll(-6.0, 6.0)
                    }
                });
                let radius = radius_function(&c);
                if radius[0].hypot(radius[1]) < 0.999 {
                    return (c, radius);
                }
            }
        }
    }

    /// Solve R(center) = radius for all three circles.
    fn radius_function(c: &[f64; 9]) -> [f64; 3] {
        let [x1, y1, r1] = [c[3] - c[0], c[4] - c[1], c[5] - c[2]];
        let [x2, y2, r2] = [c[6] - c[0], c[7] - c[1], c[8] - c[2]];
        let area = x1 * y2 - y1 * x2;
        let (a, b) = ((r1 * y2 - y1 * r2) / area, (x1 * r2 - r1 * x2) / area);
        [a, b, c[2] - a * c[0] - b * c[1]]
    }

    fn camera(yaw: f64, pitch: f64, scale: f64) -> Camera {
        Camera {
            yaw: yaw.to_radians(),
            pitch: pitch.to_radians(),
            scale,
            x: 0.0,
            y: 0.0,
            density: 1.0,
        }
    }

    const ROOM: Floor = Floor {
        x: [-8.0, 8.0],
        y: [-8.0, 8.0],
        step: 1.0,
    };

    fn picture(width: usize, height: usize, scene: &Scene) -> Vec<u32> {
        let (mut row, mut pixels) = (Row::default(), vec![0; width * height]);
        row.resize(width);
        for (j, line) in pixels.chunks_exact_mut(width).enumerate() {
            scene.paint(j, &mut row, line);
        }
        pixels
    }

    #[test]
    fn tangent_planes_touch_every_sphere_once() {
        let mut dice = Dice(7);
        for _ in 0..2000 {
            let (circles, radius) = dice.circles();
            for [a, b, c] in [tangent(radius, 1.0), tangent(radius, -1.0)] {
                for &[x, y, radius] in circles.as_chunks().0 {
                    let distance = (a * x + b * y + c).abs() / (a * a + b * b + 1.0).sqrt();
                    assert!(
                        (distance - radius).abs() < 1e-9,
                        "{distance} is not {radius}"
                    );
                }
            }
        }
    }

    #[test]
    fn a_tangent_plane_stays_on_one_side_of_every_ball() {
        let mut dice = Dice(11);
        for _ in 0..300 {
            let (circles, radius) = dice.circles();
            let camera = camera(dice.roll(-180.0, 180.0), dice.roll(5.0, 80.0), 24.0);
            let scene = Scene::new(400, 300, &camera, &ROOM, &circles, Some(radius));
            for plane in scene.planes.iter().filter(|plane| plane.grid.is_none()) {
                for ball in &scene.spheres {
                    let (mut in_front, mut behind) = (0.0_f64, 0.0_f64);
                    for j in 0..300 {
                        for i in ball.span(j, 400) {
                            let (across, down) = (i as f32 - ball.i, j as f32 - ball.j);
                            let square = ball.radius * ball.radius - across * across - down * down;
                            let front = ball.depth - square.max(0.0).sqrt() * scene.pixel;
                            let gap = plane.depth.at(i as f64, j) - front as f64;
                            // On the outline the front and back of the ball meet.
                            if square > 0.0 {
                                in_front = in_front.max(-gap);
                                behind = behind.max(gap);
                            }
                        }
                    }
                    assert!(
                        in_front.min(behind) < 1e-3,
                        "cuts {} deep",
                        in_front.min(behind)
                    );
                }
            }
        }
    }

    /// Sorting whole planes instead of pixels once let ball C poke through here.
    #[test]
    fn glass_covers_the_whole_ball_from_above() {
        let camera = camera(30.0, 78.0, 26.0);
        let radius = radius_function(&CIRCLES);
        let glass = picture(
            700,
            500,
            &Scene::new(700, 500, &camera, &ROOM, &CIRCLES, Some(radius)),
        );
        let bare_scene = Scene::new(700, 500, &camera, &ROOM, &CIRCLES, None);
        let bare = picture(700, 500, &bare_scene);
        let ball = bare_scene
            .spheres
            .iter()
            .find(|ball| ball.color == SPHERES[2])
            .unwrap();
        let mut checked = 0;
        for j in 0..500 {
            for i in ball.span(j, 700) {
                if (i as f32 - ball.i).hypot(j as f32 - ball.j) > ball.radius - 2.0 {
                    continue;
                }
                let before = bare[j * 700 + i].to_le_bytes();
                let after = glass[j * 700 + i].to_le_bytes();
                for k in 0..3 {
                    let tinted =
                        before[k] as f32 + (TANGENT.fill[k] - before[k] as f32) * TANGENT.alpha;
                    assert!(
                        (after[k] as f32 - tinted).abs() < 1.6,
                        "no glass over pixel {i}, {j}"
                    );
                }
                checked += 1;
            }
        }
        assert!(checked > 9000, "only {checked} pixels checked");
    }

    #[test]
    fn the_closer_ball_hides_the_other() {
        let view = camera(0.0, 5.0, 20.0);
        for (circles, color) in [
            ([0.0, -4.0, 1.0, 0.0, 4.0, 1.0], SPHERES[0]),
            ([0.0, 4.0, 1.0, 0.0, -4.0, 1.0], SPHERES[1]),
        ] {
            let scene = Scene::new(101, 101, &view, &ROOM, &circles, None);
            let ball = scene.spheres.last().unwrap();
            assert_eq!(ball.color, color);
            let pixel = picture(101, 101, &scene)[(ball.j - 12.0) as usize * 101 + ball.i as usize]
                .to_le_bytes();
            let strongest = |c: [f32; 3]| (0..3).max_by(|&a, &b| c[a].total_cmp(&c[b])).unwrap();
            assert_eq!(
                strongest([pixel[0] as f32, pixel[1] as f32, pixel[2] as f32]),
                strongest(color)
            );
        }
    }

    #[test]
    fn odd_numbers_never_stop_the_painter() {
        let odd = [
            f64::NAN,
            f64::INFINITY,
            -1e300,
            1e300,
            0.0,
            -0.0,
            1e-300,
            90.0,
            180.0,
        ];
        for bad in odd {
            for spot in 0..11 {
                let mut n = [30.0, 27.0, 26.0, 0.0, 0.0, 1.0, 1.0, -3.0, 0.7, 0.24, 1.3];
                n[spot] = bad;
                let camera = Camera {
                    yaw: n[0],
                    pitch: n[1],
                    scale: n[2],
                    x: n[3],
                    y: n[4],
                    density: n[5],
                };
                let floor = Floor { step: n[6], ..ROOM };
                let mut circles = CIRCLES;
                (circles[0], circles[2]) = (n[7], n[8]);
                for (width, height) in [(1, 1), (64, 40)] {
                    let scene = Scene::new(
                        width,
                        height,
                        &camera,
                        &floor,
                        &circles,
                        Some([n[9], 0.1, n[10]]),
                    );
                    assert!(
                        picture(width, height, &scene)
                            .iter()
                            .all(|pixel| pixel >> 24 == 255)
                    );
                }
            }
        }
    }
}
