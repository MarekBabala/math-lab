// Rust paints the 3D lesson. Its compiled file stays out of the page, so only
// visitors who open that lesson download it.
import init, { Painter } from './crates/geom-kernel/pkg/geom_kernel.js'
import version from './crates/geom-kernel/pkg/source.sha256?raw'

// The version in the address keeps an old copy in the browser's cache from
// meeting a newer page.
const file = 'crates/geom-kernel/pkg/geom_kernel_bg.wasm?' + version.trim()

// Download and start Rust. Resolves to null in a browser that cannot run it.
export const loadPainter = () =>
  init({ module_or_path: file }).then(
    ({ memory }) => {
      const painter = new Painter()
      return (ctx, camera, floor, circles, radius) => {
        const { width, height } = ctx.canvas
        const start = painter.draw(width, height, camera, floor, circles, radius)
        // Read the picture where Rust left it instead of copying it out. Its memory
        // can move while it draws, so look up the buffer only now.
        const pixels = new Uint8ClampedArray(memory.buffer, start, width * height * 4)
        ctx.putImageData(new ImageData(pixels, width, height), 0, 0)
      }
    },
    () => null,
  )
