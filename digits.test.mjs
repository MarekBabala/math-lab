import { test } from 'node:test'
import assert from 'node:assert/strict'
import { points, onRuler, address, ends, offBy } from './digits.mjs'

// The first hundred digits, from the tables of the OEIS (A000796 and A002193).
const pi =
  '3.1415926535897932384626433832795028841971693993751058209749445923078164062862089986280348253421170679'
const root =
  '1.4142135623730950488016887242096980785696718753769480731766797379907324784621070388503875343276415727'
const best = (point, k) => address(point, k, Math.round(onRuler(point, k) * 10))

test('π, √2 and ⅓ are right in every one of the first hundred digits', () => {
  for (const [point, digits] of [
    [points.pi, pi],
    [points.root, root],
    [points.third, '0.' + '3'.repeat(100)],
    [points.half, '0.5' + '0'.repeat(99)],
  ])
    for (let k = 0; k <= 99; k++) {
      assert.equal(ends(point, k + 1)[0], digits.slice(0, k ? k + 2 : 1))
      assert.equal(Math.floor(onRuler(point, k)), Number(digits.replace('.', '')[k]))
    }
})
test('the best dot is at most half of its last digit away', () => {
  assert.equal(best(points.third, 0), '0.3')
  assert.equal(best(points.pi, 2), '3.142')
  assert.equal(best(points.root, 100).length, 103)
  for (const point of Object.values(points))
    for (let k = 0; k <= 100; k++) {
      const tenths = Math.round(onRuler(point, k) * 10),
        near = offBy(point, k, tenths)
      if (near)
        assert.ok(near.zeros > k || Number(near.digits) <= 500, k + ': ' + near.zeros + ' ' + near.digits)
    }
})
test('only the dot on ½ is exact', () => {
  const exact = (point) =>
    [0, 1, 7, 100].map((k) => offBy(point, k, Math.round(onRuler(point, k) * 10)) === null)
  assert.deepEqual(exact(points.half), [true, true, true, true])
  for (const name of ['third', 'root', 'pi'])
    assert.deepEqual(exact(points[name]), [false, false, false, false])
})
test('a gap keeps its zeros', () => {
  assert.deepEqual(offBy(points.third, 0, 3), { zeros: 1, digits: '333' })
  assert.deepEqual(offBy(points.half, 0, 4), { zeros: 0, digits: '100' })
  assert.deepEqual(offBy(points.third, 57, 33), { zeros: 58, digits: '333' })
})
