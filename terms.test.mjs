// The terms of a function, the race of the usual functions, and what a function does far out
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { read, settle, compile } from './functions.mjs'
import { terms, whole, shares, leader, race, power } from './terms.mjs'
import { endOf, beyond, reachOf, crossingOf } from './reach.mjs'

const tree = (text, values = {}) => {
  const { tree, used } = read(text)
  return settle(tree, Object.fromEntries(used.map((name) => [name, values[name] ?? 1])))
}
const labels = (list) => list.map(({ label }) => label)

test('a function is split into the terms of its top and of its bottom', () => {
  const found = terms(tree('(3x² + 2x + 1)/(x² − 5)'))
  assert.deepEqual(labels(found.top), ['3x²', '2x', '1'])
  assert.deepEqual(labels(found.bottom), ['x²', '−5'])
  // Brackets are multiplied out first.
  assert.deepEqual(labels(terms(tree('(x + 1)^2')).top), ['x²', '2x', '1'])
  assert.equal(terms(tree('(x + 1)^2')).bottom, null)
  assert.deepEqual(labels(terms(tree('x − 2x² + 7')).top), ['−2x²', 'x', '7'])
  // What is not a polynomial is split at its plus and minus signs.
  assert.deepEqual(labels(terms(tree('√(x² + x) − x')).top), ['√(x² + x)', '−x'])
  assert.deepEqual(labels(terms(tree('a/(1 + b·e^(−k·x))', { a: 4, b: 3 })).bottom), ['1', '3e^(−x)'])
  // A single term has nothing to split.
  for (const text of ['sin(x)', 'e^x/x²', 'x^10/2^x', '(1 + 1/x)^x', 'ln(x)'])
    assert.ok(whole(terms(tree(text))), text)
  assert.ok(!whole(terms(tree('x²/(x + 1)'))))
})
test('the shares add up to 1, and the largest term takes over', () => {
  const { top, bottom } = terms(tree('(3x² + 2x + 1)/(x² − 5)')),
    near = (a, b) => assert.ok(Math.abs(a - b) < 1e-4, `${a} is not ${b}`)
  near(shares(top, 10)[0], 300 / 321)
  near(shares(top, 1000)[0], 3e6 / (3e6 + 2000 + 1))
  near(shares(bottom, 10)[0], 100 / 105)
  for (const x of [10, 100, 1e4, 1e8])
    near(
      shares(top, x).reduce((a, b) => a + b),
      1,
    )
  assert.equal(leader(top), 0)
  // Where the large terms cancel, nobody takes over.
  const [first, second] = shares(terms(tree('√(x² + x) − x')).top, 1e4)
  near(first, 0.5)
  near(second, 0.5)
  // A term that is too large for a computer takes everything, and a smaller x tells who leads.
  const big = terms(tree('e^x + x²')).top
  assert.deepEqual(shares(big, 1e4), [1, 0])
  assert.equal(leader(big), 0)
})
test('the race has the same order as in a book', () => {
  const order = (x) =>
    race(x, null)
      .toSorted((a, b) => b.digits - a.digits)
      .map(({ name }) => name)
      .join(' ')
  assert.equal(order(10), 'x¹⁰ eˣ 2ˣ x² x √x ln x')
  // eˣ passes x¹⁰ at x = 35.77, and 2ˣ at x = 58.77.
  assert.equal(order(35), 'x¹⁰ eˣ 2ˣ x² x √x ln x')
  assert.equal(order(36), 'eˣ x¹⁰ 2ˣ x² x √x ln x')
  assert.equal(order(58), 'eˣ x¹⁰ 2ˣ x² x √x ln x')
  assert.equal(order(59), 'eˣ 2ˣ x¹⁰ x² x √x ln x')
  assert.equal(order(1e4), 'eˣ 2ˣ x¹⁰ x² x √x ln x')
  const at100 = Object.fromEntries(race(100, 3).map(({ name, digits }) => [name, power(digits)]))
  assert.deepEqual(at100, {
    eˣ: '10⁴³',
    '2ˣ': '10³⁰',
    'x¹⁰': '10²⁰',
    'x²': '10⁴',
    x: '10²',
    '√x': '10¹',
    'ln x': '< 10',
    f: '< 10',
  })
  assert.equal(power(Infinity), '> 10¹⁰⁰⁰⁰⁰⁰')
  assert.equal(race(100, null).length, 7)
})
test('what a function does far out', () => {
  const kinds = (text, way = 1) => endOf(tree(text), way)
  assert.equal(kinds('(3x² + 2x + 1)/(x² − 5)').value, 3)
  assert.equal(kinds('√(x² + x) − x').name, '1/2')
  const slant = kinds('x²/(x + 1)').slant
  assert.deepEqual([slant.m.value, slant.q.value], [1, -1])
  assert.equal(kinds('x²/(x + 1)', -1).kind, 'down')
  assert.equal(kinds('√(x² + x) − x', -1).slant.m.value, -2)
  assert.equal(kinds('e^x/x²').slant, undefined)
  // The heights beyond x: a box that gets flat, stays high, or has no top
  const f = (text) => compile(tree(text))
  const [low, high] = beyond(f('(3x² + 2x + 1)/(x² − 5)'), 1000, 1, endOf(tree('(3x² + 2x + 1)/(x² − 5)'), 1))
  assert.ok(Math.abs(low - 3) < 1e-12 && Math.abs(high - 3.002016) < 1e-6, `${low} ${high}`)
  const [a, b] = beyond(f('sin(x)'), 1e4, 1, endOf(tree('sin(x)'), 1))
  assert.ok(a < -0.9999 && b > 0.9999)
  assert.equal(beyond(f('x²'), 10, 1, endOf(tree('x²'), 1))[1], Infinity)
  // How far out: x = 208 for the first example, and the left end is farther.
  const first = tree('(3x² + 2x + 1)/(x² − 5)'),
    [right, left] = [1, -1].map((way) => reachOf(compile(first), way, endOf(first, way)))
  assert.ok(Math.abs(right - 207.7) < 0.1, right)
  assert.ok(left > 20 && left < 2000, left)
  assert.equal(reachOf(compile(tree('x²')), 1, endOf(tree('x²'), 1)), Infinity)
  // Where it crosses its own line: once, at x = −8
  const at = (way) => endOf(first, way)
  assert.ok(Math.abs(crossingOf(compile(first), at) + 8) < 1e-9)
  for (const text of ['sin(x)/x', 'x/√(x² + 1)', '(5x + 1)/(x² + 3)'])
    assert.equal(
      crossingOf(compile(tree(text)), (way) => endOf(tree(text), way)),
      null,
      text,
    )
})
