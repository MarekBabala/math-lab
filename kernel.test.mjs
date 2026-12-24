// These tests use the committed WebAssembly, so they run without Rust.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { initSync, Painter } from './crates/geom-kernel/pkg/geom_kernel.js'
import { fingerprint } from './crates/geom-kernel/fingerprint.mjs'

const pkg = (name) => readFileSync(new URL('./crates/geom-kernel/pkg/' + name, import.meta.url))
const { memory } = initSync({ module: pkg('geom_kernel_bg.wasm') })
const [width, height, scale] = [700, 500, 26]
const circles = [-3, -1, 0.7, 1, 2, 1.4, 3, -1.4, 2.2]
// R(x, y) = ax + by + c equals each circle's radius at its center. Rounded to
// two decimals, these numbers would already tilt the plane into the balls.
const [a, b] = [4.78 / 19.6, -1.8 / 19.6]
const radius = [a, b, 0.7 + 3 * a + b]
function paint(planes) {
  const camera = [Math.PI / 6, (78 * Math.PI) / 180, scale, 0, 0, 1]
  const start = new Painter().draw(width, height, camera, [-8, 8, -8, 8, 1], circles, planes)
  return new Uint8Array(memory.buffer, start, width * height * 4).slice()
}

test('the WebAssembly was built from the current Rust code', () => {
  assert.equal(pkg('source.sha256').toString().trim(), fingerprint(), 'Run npm run build:rust')
})
test('the page was built with this WebAssembly', () => {
  const page = readFileSync(new URL('./index.html', import.meta.url), 'utf8')
  assert.ok(page.includes(fingerprint()), 'Run npm run build')
})
test('Rust and JavaScript paint the balls in the same colors', () => {
  const file = (name) => readFileSync(new URL(name, import.meta.url), 'utf8')
  const [, marks] = file('./paper.js').match(/marks = \[(.*?)\]/),
    [, spheres] = file('./crates/geom-kernel/src/scene.rs').match(/SPHERES: \[Color; 3\] = \[([^;]*)\];/)
  const colors = marks.match(/[0-9a-f]{6}/g).flatMap((hex) => hex.match(/../g).map((x) => parseInt(x, 16)))
  assert.deepEqual(spheres.match(/\d+\.\d/g).map(Number), colors)
})
test('the tangent plane lies over every part of the largest ball', () => {
  const bare = paint([]),
    glass = paint(radius)
  const [x, y, r] = circles.slice(6)
  const right = width / 2 + (x * Math.cos(Math.PI / 6) - y * Math.sin(Math.PI / 6)) * scale
  const up = (x * Math.sin(Math.PI / 6) + y * Math.cos(Math.PI / 6)) * Math.sin((78 * Math.PI) / 180) * scale
  let checked = 0
  for (let j = 0; j < height; j++)
    for (let i = 0; i < width; i++) {
      if (Math.hypot(i + 0.5 - right, j + 0.5 - (height / 2 - up)) > r * scale - 2) continue
      const pixel = 4 * (j * width + i)
      ;[91, 155, 240].forEach((blue, k) => {
        const tinted = bare[pixel + k] + (blue - bare[pixel + k]) * 0.15
        assert.ok(Math.abs(glass[pixel + k] - tinted) < 1.6, 'no glass over pixel ' + i + ', ' + j)
      })
      checked++
    }
  assert.ok(checked > 9000)
})
