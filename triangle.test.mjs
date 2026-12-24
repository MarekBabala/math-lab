import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  base,
  cut,
  swing,
  corners,
  degrees,
  centroid,
  medians,
  lerp,
  signedDoubleArea,
  drawable,
} from './geometry.mjs'
const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-6, a + ' differs from ' + b)
const same = (a, b) => a.forEach((v, i) => close(v, b[i]))
function verify(p) {
  const { a, z, c, b, h, d, foot } = base(p)
  assert.ok(d >= -1e-8 && d <= b + 1e-8)
  close(
    corners(p).reduce((sum, c) => sum + c.angle, 0),
    Math.PI,
  )
  assert.equal(
    degrees(p).reduce((x, y) => x + y),
    180,
  )
  medians(p).forEach((m, i) => same(centroid(p), lerp(p[i], m, 2 / 3)))
  close(Math.abs(signedDoubleArea(p)), b * h)
  const pieces = cut(a, z, c, foot)
  const [, p1, l] = swing(pieces.left, Math.PI),
    [, p2, r] = swing(pieces.right, -Math.PI)
  same(p1, a)
  same(p2, z)
  same(l, [a[0] + (c[0] - foot[0]) / 2, a[1] + (c[1] - foot[1]) / 2])
  same(r, [z[0] + (c[0] - foot[0]) / 2, z[1] + (c[1] - foot[1]) / 2])
}
test('right, equilateral, obtuse, mirrored and vertical bases', () => {
  for (const p of [
    [
      [0, 0],
      [3, 0],
      [0, 4],
    ],
    [
      [0, 0],
      [1, Math.sqrt(3)],
      [2, 0],
    ],
    [
      [2, 1],
      [9, 1],
      [30, 3],
    ],
    [
      [5, 1],
      [5, 24],
      [8, 10],
    ],
  ]) {
    verify(p)
    verify(p.toReversed())
  }
})
test('sample 2000 drawings and check both rotated pieces and all medians', () => {
  let seed = 192
  function random() {
    seed = (seed * 16807) % 2147483647
    return seed / 2147483647
  }
  for (let i = 0; i < 2000; i++) {
    const p = Array.from({ length: 3 }, () => [random() * 600, random() * 360])
    if (drawable(p)) verify(p)
  }
})
test('reject collapsed triangles', () => {
  assert.equal(
    drawable([
      [0, 1],
      [1, 1],
      [2, 1],
    ]),
    false,
  )
  assert.equal(
    drawable([
      [200, 20],
      [200, 20],
      [0, 40],
    ]),
    false,
  )
})
