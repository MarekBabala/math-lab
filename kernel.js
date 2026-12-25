// Rust paints the 3D lessons. Its compiled file stays out of the page, so only
// visitors who open such a lesson download it. Both painters share one copy of it.
import init, { Painter } from './crates/geom-kernel/pkg/geom_kernel.js'
import version from './crates/geom-kernel/pkg/source.sha256?raw'
import { lists } from './solids.mjs'

// A tiny module with one vector instruction. A browser that cannot run those, such as Safari before 16.4, does not
// accept it, and gets the file that was built without them from the same source and starts it with the same JavaScript.
const probe = new Uint8Array([
  0, 97, 115, 109, 1, 0, 0, 0, 1, 5, 1, 96, 0, 1, 123, 3, 2, 1, 0, 10, 8, 1, 6, 0, 65, 0, 253, 15, 11,
])
const vectors = () => {
  try {
    return WebAssembly.validate(probe)
  } catch {
    return false
  }
}

// The version in the address keeps an old copy in the browser's cache from
// meeting a newer page.
const file = 'crates/geom-kernel/pkg/geom_kernel' + (vectors() ? '' : '_plain') + '_bg.wasm?' + version.trim()

// Download and start Rust the first time that a lesson asks, and never twice. When the
// browser cannot run it, this is null, and the next lesson that asks tries again.
let started = null
const start = () =>
  (started ??= init({ module_or_path: file }).then(
    ({ memory }) => ({ memory, painter: new Painter() }),
    () => ((started = null), null),
  ))

// Put what Rust painted, which lies in its memory, on the canvas.
function show(ctx, rust, address) {
  const { width, height } = ctx.canvas
  // A canvas without pixels has nothing to show, and Rust does not paint one that is far larger than any screen.
  if (!width || !height || width * height > 2 ** 26) return
  // Read the picture where Rust left it instead of copying it out. Its memory
  // can move while it draws, so look up the buffer only now.
  const pixels = new Uint8ClampedArray(rust.memory.buffer, address, width * height * 4)
  ctx.putImageData(new ImageData(pixels, width, height), 0, 0)
}

// The painter of the lesson 3D mathematics. Resolves to a function, or to null.
export const loadPainter = () =>
  start().then(
    (rust) =>
      rust &&
      ((ctx, camera, floor, circles, radius) => {
        const { width, height } = ctx.canvas
        show(ctx, rust, rust.painter.draw(width, height, camera, floor, circles, radius))
      }),
  )

// The painter of solids that turn around an axis, as described at the top of solids.mjs. Resolves
// to a function `(ctx, scene, camera)` or to null. The camera has the size of the picture in CSS pixels;
// the density comes from the canvas when the camera does not say.
export const loadSolids = () =>
  start().then(
    (rust) =>
      rust &&
      ((ctx, scene, camera) => {
        const { width, height } = ctx.canvas
        const {
          camera: numbers,
          parts,
          profiles,
        } = lists(scene, { ...camera, density: camera.density ?? width / camera.width })
        show(ctx, rust, rust.painter.draw_solids(width, height, numbers, parts, profiles))
      }),
  )
