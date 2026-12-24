import { test } from 'node:test'
import assert from 'node:assert/strict'
import { read, gap } from './equations.mjs'
import { linesOf, look, settle, toNumbers, trace } from './trace.mjs'

const paper = { W: 800, H: 560, ix: (px) => (px - 400) / 30, iy: (py) => (280 - py) / 30 },
  numbers = (text) => toNumbers(gap(read(text, ['x', 'y']))),
  // How far a pixel is from the curve
  off = (f, [px, py]) => {
    const [n, u, v] = look(f, paper.ix(px), paper.iy(py))
    return (Math.abs(n) / (Math.hypot(u, v) || 1)) * 30
  }

test('every point lies on its curve, and curves are in one piece', () => {
  for (const [text, open, closed] of [
    ['x² + y² = 25', 0, 1],
    ['x² + 9y² = 20', 0, 1],
    ['x² + xy + y² = 9', 0, 1],
    ['(x − 1)² + (y + 1)² = 0.25', 0, 1],
    ['y = x² − 4', 1, 0],
    ['x = 2y² − 4', 1, 0],
    ['xy = 6', 2, 0],
    ['x² − y² = 4', 2, 0],
    ['y = x³ − 4x', 1, 0],
    ['y = 3x³ − 9x', 1, 0],
    ['y² = x³ − 4x', 1, 1],
    ['x² + y² = 900', 0, 0],
  ]) {
    const f = numbers(text),
      chains = trace(f, paper)
    assert.equal(linesOf(f), null, text)
    assert.deepEqual(
      [false, true].map((c) => chains.filter(({ closed }) => closed === c).length),
      [open, closed],
      text,
    )
    for (const { points } of chains)
      points.forEach((p, i) => {
        assert.ok(off(f, p) < 0.02, `${text} ${p} ${off(f, p)}`)
        if (!i) return
        const q = points[i - 1]
        assert.ok(Math.hypot(p[0] - q[0], p[1] - q[1]) < 13, text)
        assert.ok(off(f, [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]) < 0.2, text)
      })
  }
  assert.deepEqual(trace(numbers('x = y').fill(NaN), paper), [])
})
test('a changing curve never leaves the crossings', () => {
  const sum = (text) => gap(read(text, ['x', 'y'])),
    answers = [
      [3, 4],
      [-4, -3],
    ].map((spot) => ({ x: { value: spot[0] }, y: { value: spot[1] } })),
    // The third pair is the second one with another sign.
    states = settle(
      [
        [sum('x² + y² = 25'), sum('y = x + 1')],
        [sum('x² + (x + 1)² = 25'), sum('y = x + 1')],
        [sum('25 = x² + (x + 1)²'), sum('x + 1 = y')],
      ],
      answers,
    )
  for (const [from, to] of [states.slice(0, 2), states.slice(1)])
    for (let p = 0; p <= 1; p += 0.125)
      for (let i = 0; i < 2; i++) {
        const f = from[i].map((n, k) => n + (to[i][k] - n) * p)
        for (const { x, y } of answers) {
          const [n, u, v] = look(f, x.value, y.value)
          assert.ok(Math.abs(n) < 1e-9)
          assert.ok(Math.hypot(u, v) > 0.2, 'halfway, the curve would be nowhere')
        }
      }
  states[1].flat().forEach((n, k) => assert.ok(Math.abs(n - states[2].flat()[k]) < 1e-9))
})
test('lines are drawn as lines', () => {
  const lines = (text) =>
    linesOf(numbers(text))
      .map(([a, b, d]) => {
        const by = b || a
        return [a, b, d].map((n) => +(n / by).toFixed(6) || 0).join()
      })
      .sort()
  assert.deepEqual(lines('y = x + 1'), ['-1,1,1'])
  assert.deepEqual(lines('x² + x = 12'), ['1,0,-4', '1,0,3'])
  assert.deepEqual(lines('(x − 3)² = 0'), ['1,0,3'])
  assert.deepEqual(lines('x² = 0'), ['1,0,0'])
  assert.deepEqual(lines('4y² = 0'), ['0,1,0'])
  assert.deepEqual(lines('y³ = 4y'), ['0,1,-2', '0,1,0', '0,1,2'])
  assert.deepEqual(lines('x² − y² = 0'), ['-1,1,0', '1,1,0'])
  assert.deepEqual(lines('(x − 1)(y + 2) = 0'), ['0,1,-2', '1,0,1'])
  assert.deepEqual(lines('(y − 2x − 1)(y + x − 3) = 0'), ['-2,1,1', '1,1,3'])
  assert.deepEqual(lines('(x + y)² = 4'), ['1,1,-2', '1,1,2'])
  assert.deepEqual(lines('(x + 3y)² = 4').length, 2)
  assert.deepEqual(lines('x² = −4'), [])
  assert.equal(linesOf(numbers('x² + y² = 0')), null)
})
