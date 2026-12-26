import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  base,
  cut,
  swing,
  corners,
  degrees,
  equalSides,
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
test('whole degrees add up to 180, stay within one degree, and equal sides get equal angles', () => {
  const check = (p) => {
    const d = degrees(p),
      raw = corners(p).map((c) => (c.angle * 180) / Math.PI)
    assert.equal(d[0] + d[1] + d[2], 180)
    d.forEach((v, i) => assert.ok(Math.abs(v - raw[i]) <= 1, `${v} for ${raw[i]}`))
    const same = equalSides(p)
    // Side i faces corner i + 2, and the next side faces corner i.
    same.forEach(
      (yes, i) => yes && assert.equal(d[(i + 2) % 3], d[i], `equal angles in ${JSON.stringify(p)}`),
    )
    return d
  }
  // The isosceles preset has two angles of 47.489° and one of 85.021°.
  for (const p of [
    [
      [80, 295],
      [520, 295],
      [300, 55],
    ],
    [
      [150, 307],
      [450, 307],
      [300, 307 - 150 * Math.sqrt(3)],
    ],
    [
      [108, 300],
      [492, 300],
      [108, 50],
    ],
  ])
    for (const q of [p, p.toReversed(), [p[1], p[2], p[0]]]) check(q)
  assert.deepEqual(
    check([
      [80, 295],
      [520, 295],
      [300, 55],
    ]),
    [47, 47, 86],
  )
  assert.deepEqual(
    check([
      [300, 55],
      [80, 295],
      [520, 295],
    ]),
    [86, 47, 47],
  )
  let seed = 7
  const random = (n) => Math.floor(((seed = (seed * 16807) % 2147483647) / 2147483647) * n)
  let twins = 0
  for (let i = 0; i < 20000; i++) {
    const p = Array.from({ length: 3 }, () => [36 + random(529), 35 + random(291)])
    if (!drawable(p)) continue
    check(p)
    // Only a few random triangles have two equal sides, so make some on purpose, too.
    const q = [p[0], [p[1][0], p[0][1]], [(p[0][0] + p[1][0]) / 2, p[2][1]]]
    if (drawable(q)) check(q)
    twins += equalSides(p).includes(true) + equalSides(q).includes(true)
  }
  assert.ok(twins > 0)
})
