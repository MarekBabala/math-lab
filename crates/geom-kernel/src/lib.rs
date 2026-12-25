//! The part of Math-Lab that needs Rust. JavaScript calls it once per frame with
//! plain lists of numbers, then reads the finished pixels from its memory.

mod scene;
mod solids;

use scene::{Camera, Floor, PAPER, Row, Scene, pack};
use wasm_bindgen::prelude::*;

/// Pictures of more pixels than this are not painted, which keeps the memory in check. It is far above any screen.
const MOST_PIXELS: usize = 1 << 26;

/// Paints the 3D view and keeps its memory from one frame to the next.
///
/// A call never stops the painter, whatever it is given: a list that is too short or has numbers left over,
/// numbers that are not numbers, a picture of no pixels. A picture that cannot be made stays plain paper.
#[wasm_bindgen]
#[derive(Default)]
pub struct Painter {
    pixels: Vec<u32>,
    row: Row,
    work: solids::Work,
}

#[wasm_bindgen]
impl Painter {
    #[wasm_bindgen(constructor)]
    pub fn new() -> Painter {
        Painter::default()
    }

    /// Paint one frame and return the address of its first pixel.
    ///
    /// * `camera`: yaw and pitch in radians, pixels per unit, the x and y in the
    ///   middle of the picture, and screen pixels per CSS pixel.
    /// * `floor`: lowest and highest x, lowest and highest y, and the grid step,
    ///   which is 0 for a floor without a grid.
    /// * `circles`: x, y and radius of each sphere.
    /// * `radius`: a, b and c of R(x, y) = ax + by + c, or an empty list to leave
    ///   out the tangent planes.
    pub fn draw(
        &mut self,
        width: usize,
        height: usize,
        camera: &[f64],
        floor: &[f64],
        circles: &[f64],
        radius: &[f64],
    ) -> *const u32 {
        if !self.room(width, height) {
            return self.pixels.as_ptr();
        }
        let (Some(&[yaw, pitch, scale, x, y, density]), Some(&[x0, x1, y0, y1, step])) =
            (camera.first_chunk(), floor.first_chunk())
        else {
            self.pixels.fill(pack(PAPER));
            return self.pixels.as_ptr();
        };
        let camera = Camera {
            yaw,
            pitch,
            scale,
            x,
            y,
            density,
        };
        let floor = Floor {
            x: [x0, x1],
            y: [y0, y1],
            step,
        };
        let scene = Scene::new(
            width,
            height,
            &camera,
            &floor,
            circles,
            radius.try_into().ok(),
        );

        self.row.resize(width);
        for (j, pixels) in self.pixels.chunks_exact_mut(width).enumerate() {
            scene.paint(j, &mut self.row, pixels);
        }
        self.pixels.as_ptr()
    }

    /// Paint a picture of solids that turn around an axis, and return the address
    /// of its first pixel. The numbers are described at the top of `solids.rs`
    /// and of `solids.mjs`, which makes them.
    ///
    /// * `camera`: yaw and pitch in radians, pixels per unit, the point in the
    ///   middle of the picture (x, y, z), and screen pixels per CSS pixel.
    /// * `parts`: 32 numbers for each part: the kind, the axis, the place of the axis
    ///   line, the color and alpha, and then what the kind needs.
    /// * `profiles`: 4 numbers for each corner of the profile of a skin.
    pub fn draw_solids(
        &mut self,
        width: usize,
        height: usize,
        camera: &[f64],
        parts: &[f64],
        profiles: &[f64],
    ) -> *const u32 {
        self.solids(false, width, height, camera, parts, profiles)
    }

    /// Like `draw_solids`, but every pixel holds which face is in front instead
    /// of a color: (part number + 1) * 256 + face. The tests use it.
    pub fn draw_solid_faces(
        &mut self,
        width: usize,
        height: usize,
        camera: &[f64],
        parts: &[f64],
        profiles: &[f64],
    ) -> *const u32 {
        self.solids(true, width, height, camera, parts, profiles)
    }
}

impl Painter {
    /// Room for a picture, unless it has no pixels or too many.
    fn room(&mut self, width: usize, height: usize) -> bool {
        let size = width
            .checked_mul(height)
            .filter(|n| (1..=MOST_PIXELS).contains(n));
        self.pixels.resize(size.unwrap_or(0), 0);
        size.is_some()
    }

    fn solids(
        &mut self,
        faces: bool,
        width: usize,
        height: usize,
        camera: &[f64],
        parts: &[f64],
        profiles: &[f64],
    ) -> *const u32 {
        if self.room(width, height) {
            let camera = solids::camera_from(camera);
            let scene = solids::Solids::new(width, height, &camera, parts, profiles);
            scene.paint(&mut self.work, faces, &mut self.pixels);
        }
        self.pixels.as_ptr()
    }
}
