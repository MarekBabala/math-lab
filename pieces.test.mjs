import { test } from 'node:test'
import assert from 'node:assert/strict'
import { add, sub, cross, dot, length } from './geometry.mjs'
import { perigal, printed } from './pieces.mjs'

const near = (a, b, note) => assert.ok(Math.abs(a - b) < 1e-9, `${note}: ${a} is not ${b}`)
const edges = (p) => p.map((v, i) => sub(p[(i + 1) % p.length], v))
const area = (p) => Math.abs(p.reduce((sum, v, i) => sum + cross(v, p[(i + 1) % p.length]), 0)) / 2
// Whether a place lies in a shape without dents, and not on its edge.
const inside = (p, q) => {
  const sides = p.map((v, i) => cross(sub(p[(i + 1) % p.length], v), sub(q, v)))
  return sides.every((x) => x > 1e-9) || sides.every((x) => x < -1e-9)
}
let seed = 1801
const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
const legs = [
  [3, 4],
  [4, 3],
  [5, 12],
  [1, 1],
  [7, 7],
  [15, 1],
  [0.4, 9],
  ...Array.from({ length: 300 }, () => [0.5 + 14 * random(), 0.5 + 14 * random()]),
]

test('five pieces fill the big square without a gap and without overlap', () => {
  for (const [a, b] of legs) {
    const { c, pieces } = perigal(a, b),
      placed = pieces.map(({ points, by }) => points.map((p) => add(p, by)))
    near(
      placed.reduce((sum, p) => sum + area(p), 0),
      c * c,
      'area',
    )
    for (const [x, y] of placed.flat()) assert.ok(x > -1e-9 && x < c + 1e-9 && y < 1e-9 && y > -c - 1e-9)
    for (let i = 0; i < 40; i++) {
      const spot = [c * random(), -c * random()]
      assert.ok(placed.filter((p) => inside(p, spot)).length <= 1, 'two pieces cover the same place')
    }
  }
})
test('the pieces come from the squares on the legs, and the corner lies on the circle', () => {
  for (const [a, b] of legs) {
    const { c, corner, pieces } = perigal(a, b)
    near(length(corner), a, 'leg a')
    near(length(sub(corner, [c, 0])), b, 'leg b')
    near(length(sub(corner, [c / 2, 0])), c / 2, 'circle')
    near(area(pieces[0].points), Math.min(a, b) ** 2, 'small square')
    for (const { points } of pieces.slice(1)) near(area(points), Math.max(a, b) ** 2 / 4, 'quarter')
    // Every piece has a right angle between two halves of the cuts.
    for (const { points } of pieces.slice(1)) {
      const sides = edges(points)
      near(length(sides[0]), c / 2, 'half a cut')
      near(length(sides[3]), c / 2, 'half a cut')
      near(dot(sides[0], sides[3]), 0, 'right angle')
    }
  }
})
test('3, 4 and 5 give whole unit squares', () => {
  const { pieces } = perigal(3, 4)
  assert.equal(printed(pieces[0]).length, 4)
  assert.ok(printed(pieces[1]).length >= 2)
})
