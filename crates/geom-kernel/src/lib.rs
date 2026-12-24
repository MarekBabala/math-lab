//! The part of Math-Lab that needs Rust. JavaScript calls it once per frame with
//! plain lists of numbers, then reads the finished pixels from its memory.

mod scene;

use scene::{Camera, Floor, Row, Scene};
use wasm_bindgen::prelude::*;

/// Paints the 3D view and keeps its memory from one frame to the next.
#[wasm_bindgen]
#[derive(Default)]
pub struct Painter {
    pixels: Vec<u32>,
    row: Row,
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
        let &[yaw, pitch, scale, x, y, density] = camera else {
            wasm_bindgen::throw_str("camera needs 6 numbers")
        };
        let &[x0, x1, y0, y1, step] = floor else {
            wasm_bindgen::throw_str("floor needs 5 numbers")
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

        self.pixels.resize(width * height, 0);
        self.row.resize(width);
        for (j, pixels) in self.pixels.chunks_exact_mut(width).enumerate() {
            scene.paint(j, &mut self.row, pixels);
        }
        self.pixels.as_ptr()
    }
}
