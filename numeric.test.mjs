import { test } from 'node:test'
import assert from 'node:assert/strict'
import { read, compile } from './functions.mjs'
import {
  strips,
  strip,
  lid,
  total,
  nature,
  nodes,
  gauss,
  poles,
  gaps,
  area,
  oneSide,
  bothSides,
  slopeAt,
  turns,
  crosses,
  zeros,
  trace,
} from './numeric.mjs'

// Every run gets the same random numbers.
let seed = 7
Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
const { abs, max, min, PI, E, sqrt } = Math,
  some = (low, high) => low + Math.random() * (high - low),
  f = (text) => compile(read(text).tree),
  near = (a, b, most, words) => assert.ok(abs(a - b) <= most * (1 + abs(b)), `${words}: ${a}, ${b}`)

test('strips add up to the numbers of a textbook', () => {
  const sums = { left: 1.75, right: 3.75, mid: 2.625, trap: 2.75, simpson: 8 / 3 }
  for (const [rule, wanted] of Object.entries(sums))
    near(total(strips(f('x²'), 0, 2, 4, rule)), wanted, 1e-12, rule)
  // The strips lie side by side, from one end to the other.
  const list = strips(f('x²'), -1, 2, 7, 'left')
  assert.equal(list.length, 7)
  assert.equal(list[0].a, -1)
  assert.equal(list.at(-1).b, 2)
  list.slice(1).forEach(({ a }, i) => assert.equal(a, list[i].b))
})
test('the five rules fit together', () => {
  for (let i = 0; i < 300; i++) {
    const [a, b, c, k] = [some(-3, 3), some(-3, 3), some(0.3, 3), some(-1, 1)],
      g = (x) => a * Math.sin(c * x) + b * x * x + Math.exp(k * x),
      from = some(-3, 2),
      to = from + some(0.2, 4),
      n = 1 + Math.floor(some(0, 30)),
      sum = (rule, n) => total(strips(g, from, to, n, rule)),
      words = `${a}, ${b}, ${c}, ${k} from ${from} to ${to}, ${n} strips`
    near(sum('trap', n), (sum('left', n) + sum('right', n)) / 2, 1e-10, words)
    // What the film Squeeze shows: the difference is one column, as wide as one strip.
    near(sum('right', n) - sum('left', n), ((to - from) / n) * (g(to) - g(from)), 1e-9, words)
    // What the film Tilt the lid shows
    near(sum('simpson', 2 * n), (2 * sum('mid', n) + sum('trap', n)) / 3, 1e-10, words)
    near(sum('trap', 2 * n), (sum('trap', n) + sum('mid', n)) / 2, 1e-10, words)
  }
  // Simpson is exactly right up to x³, although its lids are parabolas.
  for (let i = 0; i < 50; i++) {
    const [a, b, c, d] = [0, 0, 0, 0].map(() => some(-3, 3)),
      F = (x) => (a * x ** 4) / 4 + (b * x ** 3) / 3 + (c * x ** 2) / 2 + d * x
    near(
      total(strips((x) => a * x ** 3 + b * x * x + c * x + d, -1, 2, 2, 'simpson')),
      F(2) - F(-1),
      1e-11,
      'x³',
    )
  }
  // The lid runs through the three places where the strip was read.
  const one = strip(Math.exp, 0, 1, 'simpson')
  for (const [x, y] of one.spots) near(lid(one)(x), y, 1e-12, 'lid at ' + x)
})
test('the captions know what a function does between two places', () => {
  const look = (text, from, to) =>
    Object.entries(nature(f(text), from, to))
      .filter(([, yes]) => yes)
      .map(([name]) => name)
      .join(' ')
  assert.equal(look('x²', 0, 2), 'rises up')
  assert.equal(look('x²', -2, 0), 'falls up')
  assert.equal(look('x²', -1, 2), 'up')
  assert.equal(look('sin(x)', 0, PI), 'down')
  assert.equal(look('√x', 0, 1), 'rises down')
  assert.equal(look('3 − 2x', 0, 4), 'falls line')
  assert.equal(look('5', 0, 4), 'flat line')
  assert.equal(look('x³ − 3x', -2, 2), '')
  assert.equal(look('ln(x)', -1, 1), '')
  // A single missing place changes nothing.
  assert.equal(look('(x² − 1)/(x − 1)', 0, 2), 'rises line')
  assert.equal(look('ln(x)', 0, 1), 'rises down')
  assert.equal(look('1/√x', 0, 1), 'falls up')
  assert.equal(look('sin(x)/x', 0, 3), 'falls')
  assert.equal(look('x + 2step(x − 1)', 0, 3), 'rises breaks')
  // Steep, but without a jump
  for (const text of ['atan(1000x)', 'cbrt(x)']) assert.equal(look(text, -1, 1), 'rises', text)
})

test('Gauss and Kronrod are exact for long polynomials', () => {
  assert.equal(nodes.length, 15)
  assert.equal(nodes.filter(({ seven }) => seven).length, 7)
  for (const [name, most] of [
    ['count', 22],
    ['seven', 13],
  ])
    for (let power = 0; power <= most; power++) {
      const sum = nodes.reduce((all, node) => all + node[name] * node.x ** power, 0)
      assert.ok(abs(sum - (power % 2 ? 0 : 2 / (power + 1))) < 1e-14, `${name}, x to the ${power}`)
    }
  // Every cut replaces one panel by its two halves.
  const { value, history } = gauss(Math.sqrt, 0, 1)
  near(value, 2 / 3, 1e-9, '√x')
  history.forEach((panels, i) => {
    assert.equal(panels.length, i + 1)
    near(
      panels.reduce((all, { a, b }) => all + b - a, 0),
      1,
      1e-12,
      'all panels',
    )
  })
})
test('areas are right, also next to difficult places', () => {
  for (const [text, from, to, wanted] of [
    ['x²', 0, 2, 8 / 3],
    ['x² − 2', 0, 2, -4 / 3],
    ['x³ − 3x', 0, 2, -2],
    ['sin(x)', 0, PI, 2],
    ['sin(x)', 0, 2 * PI, 0],
    ['e^x', 0, 1, E - 1],
    ['ln(x)', 1, 4, 4 * Math.log(4) - 3],
    ['1/x', 1, 3, Math.log(3)],
    ['e^(−x²)', -2, 2, 1.764162781524843],
    ['|x|', -2, 2, 4],
    ['x + 2step(x − 1)', 0, 3, 8.5],
    // A missing place in the middle has no width.
    ['sin(x)/x', -4, 5, 1.758203138949053 + 1.549931244944674],
    // High, but so thin that there is an area
    ['1/√x', 0, 1, 2],
    ['ln(x)', 0, 1, -1],
    ['x^(−0.9)', 0, 1, 10],
    // The same beside other numbers, where a computer sees less
    ['1/√(1 − x)', 0, 1, 2],
    ['1/(x − 1)^(2/3)', 0, 3, 3 * (1 + 2 ** (1 / 3))],
    ['(1 − x)^(−0.8)', 0, 1, 5],
    ['1/√(1 − x²)', -1, 1, PI],
    ['√x', 0, 1, 2 / 3],
    // The careful way does not miss the spike.
    ['e^(−10000(x − 0.25)²)', 0, 1, sqrt(PI) / 100],
    ['7', -1, 3, 28],
  ]) {
    near(area(f(text), from, to).value, wanted, 1e-7, `${text} from ${from} to ${to}`)
    near(area(f(text), to, from).value, -wanted, 1e-7, `${text} from ${to} to ${from}`)
  }
  assert.equal(area(f('x²'), 1, 1).value, 0)
})
test('without an area, there is a reason', () => {
  for (const [text, from, to, pole] of [
    ['1/x', -1, 2, 0],
    ['1/x', 0, 2, 0],
    ['1/x²', -1, 1, 0],
    ['tan(x)', 0, 2, PI / 2],
    ['1/(x − 3)', 0, 3, 3],
    ['1/(x² − 2)', 0, 2, sqrt(2)],
  ])
    near(area(f(text), from, to).poles[0], pole, 1e-6, `${text} from ${from} to ${to}`)
  assert.equal(area(f('tan(x)'), 0, 10).poles.length, 3)
  for (const [text, from, to, ...wanted] of [
    ['√x', -1, 1, -1, 0],
    ['ln(x)', -2, 3, -2, 0],
    ['ln(x)', -2, -1, -2, -1],
    ['√(x² − 1)', -2, 2, -1, 1],
    ['asin(x)', 0, 3, 1, 3],
    // Two parts, one on each side
    ['√(1 − x²)', -2, 2, -2, -1, 1, 2],
    ['√(sin(x))', 0, 20, PI, 2 * PI, 3 * PI, 4 * PI, 5 * PI, 6 * PI],
  ]) {
    const found = area(f(text), from, to).gaps.flat()
    assert.equal(found.length, wanted.length, text)
    found.forEach((x, i) => near(x, wanted[i], 1e-6, text))
  }
  assert.deepEqual(gaps(f('x²'), -1, 1), [])
  // A steep mountain is no pole.
  assert.deepEqual(poles(f('1/(x² + 0.001)'), -1, 1), [])
  assert.deepEqual(poles(f('e^(5x)'), -1, 3), [])
})

test('slopes know when there is none', () => {
  for (const [text, x, kind, slope] of [
    ['x²', 1, 'smooth', 2],
    ['sin(x)', 0, 'smooth', 1],
    ['x^(1/3)', 1, 'smooth', 1 / 3],
    ['e^(5x)', 2, 'smooth', 5 * Math.exp(10)],
    ['1000x²', 1, 'smooth', 2000],
    // Sharp peaks are no corners.
    ['e^(−10000(x − 0.25)²)', 0.25, 'smooth', 0],
    ['sin(300x)', PI / 600, 'smooth', 0],
    ['x|x|', 0, 'smooth', 0],
    ['x^(4/3)', 0, 'smooth', 0],
    ['x^(6/5)', 0, 'smooth', 0],
    ['|x|', 0, 'corner'],
    ['0.001|x|', 0, 'corner'],
    ['|x − 1000|', 1000, 'corner'],
    ['|x|', 1, 'smooth', 1],
    ['|x² − 1|', 1, 'corner'],
    ['x^(1/3)', 0, 'steep'],
    ['x^(2/3)', 0, 'steep'],
    ['x + 2step(x − 1)', 1, 'jump'],
    ['1/x', 0, 'none'],
    ['√x', -1, 'none'],
    ['√x', 0, 'end'],
    ['√(1 − x²)', 1, 'end'],
  ]) {
    const found = slopeAt(f(text), x)
    assert.equal(found.kind, kind, `${text} at ${x}`)
    if (slope !== undefined) near(found.slope, slope, 1e-6, `${text} at ${x}`)
  }
  const corner = slopeAt(f('|x|'), 0)
  near(corner.left, -1, 1e-9, 'left')
  near(corner.right, 1, 1e-9, 'right')
  // What the calculator shows: for x³ the error is exactly h², and a corner fools it.
  near(bothSides(f('x³ − 2'), 1, 0.001), 3.000001, 1e-9, 'nDeriv')
  near(oneSide(f('x²'), 1, 0.1), 2.1, 1e-12, 'one side')
  assert.equal(bothSides(f('|x|'), 0, 0.001), 0)
})
test('zeros are where a curve crosses the axis', () => {
  const list = (text, from, to) => zeros(f(text), from, to).map((x) => +x.toFixed(6))
  assert.deepEqual(list('x² − 2', -2, 2), [-1.414214, 1.414214])
  assert.deepEqual(list('x³ − 3x', -2, 2), [-1.732051, 0, 1.732051])
  assert.deepEqual(list('sin(x)', 1, 10), [3.141593, 6.283185, 9.424778])
  // A zero can be as steep as a wall.
  assert.deepEqual(list('cbrt(x − 1)', -1, 4), [1])
  assert.deepEqual(list('x^(1/5)', -1, 2), [0])
  assert.ok(crosses(f('cbrt(x)'), 0) && !crosses(f('2step(x) − 1'), 0) && !crosses(f('1/x'), 0))
  // It only touches, or it jumps, or it goes around the other way.
  assert.deepEqual(list('x²', -1, 1), [])
  assert.deepEqual(list('1/x', -1, 2), [])
  assert.deepEqual(list('2step(x) − 1', -1, 2), [])
  // For the area so far, a jump over the axis is a turn as well.
  assert.deepEqual(turns(f('2step(x) − 1'), -1, 2), [0])
})
test('no line runs through a pole, a jump or a gap', () => {
  const draw = (text, from = -4, to = 4) => trace(f(text), from, to, 0.02, 10),
    ends = (text, from, to) =>
      draw(text, from, to).chains.map((c) => [c[0][0], c.at(-1)[0]].map((x) => +x.toFixed(4) + 0))
  assert.deepEqual(ends('x²'), [[-4, 4]])
  assert.deepEqual(ends('1/x'), [
    [-4, 0],
    [0, 4],
  ])
  assert.deepEqual(ends('√x'), [[0, 4]])
  assert.deepEqual(ends('√(x² − 1)'), [
    [-4, -1],
    [1, 4],
  ])
  assert.equal(draw('tan(x)').chains.length, 3)
  const [[x, y], ...others] = draw('sin(x)/x').holes
  near(y, 1, 1e-9, 'hole at ' + x)
  assert.deepEqual([x + 0, others], [0, []])
  assert.deepEqual(
    draw('x + 2step(x − 1)').jumps.map((jump) => jump.map((n) => +n.toFixed(4))),
    [[1, 1, 3]],
  )
  // Where only one place is missing, both sides of a jump have an end. sin(1/x) has none at 0,
  // because it swings faster and faster.
  assert.deepEqual(draw('|x|/x').jumps, [[0, -1, 1]])
  assert.deepEqual(draw('1/(1 + e^(1/x))').jumps, [[0, 1, 0]])
  for (const text of ['sin(1/x)', 'cos(1/x)', '2 + cos(1/x²)'])
    assert.deepEqual([draw(text).jumps, draw(text).holes], [[], []], text)
  assert.equal(draw('x·sin(1/x)').holes.length, 1)
  // With a negative x, x^x has a value at a few single places only.
  assert.equal(draw('x^x').chains.length, 1)
  // A peak that fits between two places still has its height.
  for (const [text, high] of [
    ['e^(−10000(x − 0.25)²)', 1],
    ['3 − 3e^(−10000(x − 0.25)²)', 3],
    ['sin(50x)', 1],
  ])
    near(max(...draw(text).chains.flatMap((chain) => chain.map(([, y]) => y))), high, 1e-9, text)
  near(
    min(...draw('−e^(−10000(x − 0.25)²)').chains.flatMap((chain) => chain.map(([, y]) => y))),
    -1,
    1e-9,
    'dip',
  )
  // Steep is not broken.
  for (const text of ['x³', 'e^(3x)', '50sin(3x)', 'x^(1/3)', 'atan(50x)'])
    assert.equal(draw(text).chains.length, 1, text)
  // Every place on the paper is a number.
  for (const text of ['1/x', 'ln(x)', 'tan(x)', '1/x²', 'x^x', 'e^(e^x)', '|x|/x'])
    for (const chain of draw(text).chains) assert.ok(chain.flat().every(Number.isFinite), text)
})
