import { test } from 'node:test'
import assert from 'node:assert/strict'
import { read, gap, whole, add } from './equations.mjs'
import { shapeOf, pairKind, say, spots, pull, shift } from './shapes.mjs'
import { invent } from './invent.mjs'

// Every run gets the same random numbers.
let seed = 7
Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647

const pick = (low, high) => low + Math.floor(Math.random() * (high - low + 1)),
  curve = (text) => gap(read(text, ['x', 'y'])),
  kind = (text) => shapeOf(curve(text)).kind,
  // How far the sum is from 0 at a place, compared with its parts
  off = (sum, [x, y]) => {
    const all = Object.entries(sum).map(([name, n]) =>
      [...name].reduce((n, c) => n * (c === 'x' ? x : y), +n),
    )
    return Math.abs(all.reduce((a, b) => a + b, 0)) / (1 + all.reduce((a, b) => a + Math.abs(b), 0))
  },
  same = (a, b) => {
    const keys = Object.keys(a),
      by = b[keys[0]]?.over(a[keys[0]])
    return !!by && !Object.keys(add(b, a, by.times(whole(-1)))).length
  },
  reach = { wide: 10, high: 7 }

test('typing decides what a curve is', () => {
  for (const [text, wanted] of [
    ['y = x + 1', 'line'],
    ['x = 3', 'line'],
    ['x² − x² + y = 1', 'line'],
    ['y = x² − 4', 'parabola'],
    ['x = y² − 4', 'parabola'],
    ['(x + y)² = x', 'parabola'],
    ['y = x³ − 4x', 'cubic'],
    ['x² + y² = 25', 'circle'],
    ['2x² + 2y² − 4x = 7', 'circle'],
    ['x² + 4y² = 20', 'ellipse'],
    ['x² + xy + y² = 3', 'ellipse'],
    ['−x² − y² = −4', 'circle'],
    ['xy = 6', 'hyperbola'],
    ['x² − y² = 4', 'hyperbola'],
    ['xy + x = y + 3', 'hyperbola'],
    ['x² − y² = 0', 'lines'],
    ['xy = 0', 'lines'],
    ['x² = 4', 'lines'],
    ['(x − 3)² = 0', 'lines'],
    ['x³ = 4x', 'lines'],
    ['x² + y² = 0', 'point'],
    ['x² + y² + 2x + 1 = 0', 'point'],
    ['x² + y² = −4', 'never'],
    ['x² = −4', 'never'],
    ['x³ + y³ = 9', 'curve'],
  ])
    assert.equal(kind(text), wanted, text)
  const pair = (...texts) => pairKind(texts.map((text) => shapeOf(curve(text))))
  assert.equal(pair('y = x', 'x² + y² = 4'), 'circle')
  assert.equal(pair('y = x²', 'y = 3'), 'parabola')
  assert.equal(pair('x² + y² = 4', 'x² + y² = 4x'), 'circles')
  assert.equal(pair('x² + y² = 4', 'y = x²'), 'mix')
})
test('an equation is written in its nicest form, and stays the same curve', () => {
  for (const [text, wanted] of [
    ['x² + y² = 25', 'x² + y² = 25'],
    ['x² − 8x + y² = 1', '(x − 4)² + y² = 17'],
    ['4x² + 4y² = 100', 'x² + y² = 25'],
    ['x² + 4(y + 1)² = 20', 'x² + 4(y + 1)² = 20'],
    ['y² − x² = 4', 'x² − y² = −4'],
    ['x² − y² = 4', 'x² − y² = 4'],
    ['yx = 6', 'xy = 6'],
    ['(x − 1)(y + 2) = 6', '(x − 1)(y + 2) = 6'],
    ['x(y + 2) = 6', 'x(y + 2) = 6'],
    ['(x − 1)y = 6', 'y(x − 1) = 6'],
    ['x² − y = 4', 'y = x² − 4'],
    ['y² − x = 4', 'x = y² − 4'],
    ['x − y = −1', 'y = x + 1'],
    ['2x − 4y = 6', 'y = 0.5x − 1.5'],
    ['x − 3y = 1', 'x − 3y = 1'],
    ['2x = 6', 'x = 3'],
  ]) {
    const nice = say(curve(text))
    assert.equal(nice, wanted)
    assert.ok(same(curve(text), curve(nice)), text + ' ' + nice)
  }
})
test('hands keep the kind of a curve, in 6,000 movements', () => {
  const start = [
    'y = x + 1',
    'x − 3y = 1',
    'x = 3',
    'y = x² − 4',
    'x = 2y² + 4y',
    'y = x³ − 4x',
    'y = 2x³ + 3x² − x',
    'x² + y² = 25',
    'x² + y² = 7',
    '(x − 1)² + (y + 2)² = 8',
    'x² + y² = x',
    'x² + 4y² = 20',
    'x² − y² = 4',
    'xy = 6',
    '(x − 1)(y + 2) = −3',
    'x² + xy + y² = 3',
    'x³ + y³ = 9',
    'x² + y² = 0',
  ]
  for (const text of start) {
    let sum = curve(text),
      places = spots(sum, shapeOf(sum), reach)
    const { kind } = shapeOf(sum)
    for (let i = 0; i < 334; i++) {
      const shape = shapeOf(sum),
        which = i % 3,
        next =
          (which > 1 || places[which]) &&
          pull(sum, shape, places, which, pick(-90, 90) / 10, pick(-60, 60) / 10, reach)
      if (!next) continue
      assert.equal(shapeOf(next.sum).kind, kind, text + ' → ' + say(next.sum))
      assert.ok(next.spots.every(Boolean), text)
      // What a hand writes can be read again.
      assert.ok(same(next.sum, curve(say(next.sum))), say(next.sum))
      // The second handle lies on the curve, where the hand is.
      if (next.spots[1]) assert.ok(off(next.sum, next.spots[1].map(Number)) < 1e-9, say(next.sum))
      ;({ sum, spots: places } = next)
    }
  }
})
test('at its limit a handle stays on the paper, and then nothing changes any more', () => {
  const reach = { wide: 14, high: 10 }
  const arrows = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ]
  for (const text of ['y = x³ − 4x', 'y = −x³ + x + 2', 'x = y³ − 4y', 'y = x² − 4', 'x = −y² + 3'])
    for (const [right, up] of arrows) {
      let sum = curve(text),
        places = spots(sum, shapeOf(sum), reach),
        before
      for (let i = 0; i < 30; i++) {
        const [x, y] = places[1].map(Number)
        before = say(sum) + places[1].map(Number)
        ;({ sum, spots: places } = pull(sum, shapeOf(sum), places, 1, x + right, y + up, reach))
        assert.ok(Math.abs(places[1][0]) < reach.wide && Math.abs(places[1][1]) < reach.high, say(sum))
      }
      assert.equal(say(sum) + places[1].map(Number), before, text)
    }
})
test('no handle hides another one, and a handle away from the middle moves the curve as well', () => {
  const pairs = [
    ['x² + y² = 9', 'y = x³ − 4x'],
    ['x² + y² = 25', 'x² + 4y² = 40'],
    ['x² + y² = 20', 'y = x²'],
    ['x² + y² = 25', 'xy = 6'],
    ['x² + 4y² = 7', 'x² − y² = 3'],
    ['y = x³ − 4x', 'x = y³ − 4y'],
    ...Array.from({ length: 60 }, () => invent('mix')),
  ]
  for (const texts of pairs) {
    const [one, two] = texts.map((text) => curve(text)),
      first = spots(one, shapeOf(one), reach),
      second = spots(two, shapeOf(two), reach, first, first),
      all = [...first, ...second].map((place) => place.map(Number))
    all.forEach(([x, y], i) =>
      all.slice(i + 1).forEach(([a, b]) => assert.ok(Math.hypot(x - a, y - b) > 0.5, texts.join(' | '))),
    )
    if (!second[0]) continue
    const [x, y] = second[0].map(Number),
      by = [pick(-2, 2), pick(-2, 2)],
      next = pull(two, shapeOf(two), second, 0, x + by[0], y + by[1], reach),
      [a, b] = next.spots[0].map((n, i) => n - second[0][i])
    // The hand does not go off the paper.
    if (Number.isInteger(x) && Number.isInteger(y) && Math.abs(x) < 6 && Math.abs(y) < 6)
      assert.deepEqual([a, b], by, texts[1])
    // A handle on the curve is still on it.
    if (off(two, [x, y]) < 1e-9) assert.ok(off(next.sum, next.spots[0].map(Number)) < 1e-9, say(next.sum))
    assert.ok(same(next.sum, curve(say(next.sum))), say(next.sum))
  }
})
test('moving a curve moves its points', () => {
  for (let i = 0; i < 200; i++) {
    const [x, y, a, b] = Array.from({ length: 4 }, () => pick(-5, 5)),
      sum = curve(`x³ − ${pick(1, 4)}xy + y² = ${pick(1, 9)}`),
      value = (sum, x, y) =>
        Object.entries(sum).reduce(
          (all, [name, n]) => all + [...name].reduce((n, c) => n * (c === 'x' ? x : y), +n),
          0,
        )
    assert.equal(value(shift(sum, a, b), x + a, y + b), value(sum, x, y))
  }
})
