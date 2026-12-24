import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  read,
  write,
  toRow,
  writeRow,
  fill,
  simplest,
  through,
  solveOne,
  solveRows,
  powers,
  curves,
  whole,
  Fraction,
  Mistake,
} from './equations.mjs'

const letters = { 1: ['x'], 2: ['x', 'y'], 3: ['x', 'y', 'z'] }
const both = (text, n = 1) => {
  const { left, right } = read(text, letters[n]),
    names = n === 1 ? powers : letters[n]
  return write(left, names) + ' = ' + write(right, names)
}
const row = (text, n) => toRow(read(text, letters[n]), letters[n])
// The same numbers in every run.
let seed = 7
const pick = (low, high) => {
  seed = (seed * 48271) % 2147483647
  return low + (seed % (high - low + 1))
}
const value = (sum, at) =>
  Object.entries(sum).reduce((all, [name, n]) => all.plus(name ? n.times(at[name]) : n), whole(0))

test('people can type equations in many ways', () => {
  for (const [typed, tidy] of [
    ['3x − 4 = x + 2', '3x − 4 = x + 2'],
    ['2(x+1)=6-x', '2x + 2 = −x + 6'],
    ['-(x - 3)·2 = 0', '−2x + 6 = 0'],
    ['x/4 + 0,5 = 1.25', '0.25x + 0.5 = 1.25'],
    ['x/3 = 2', 'x/3 = 2'],
    ['2x/3 - x = 2', '−x/3 = 2'],
    ['2x/3 = 2', '2x/3 = 2'],
    ['½x = 2^3', '0.5x = 8'],
    ['x + x + 2 = 10 − 3', '2x + 2 = 7'],
    ['3/2x = 6', '1.5x = 6'],
    ['x² − x² + x = 1', 'x = 1'],
    ['x^2 - 4 = x + 2', 'x² − 4 = x + 2'],
    ['2x**3 = -x²/3', '2x³ = −x²/3'],
    ['(x − 1)(x + 2)x = 0', 'x³ + x² − 2x = 0'],
    ['(x + 1)³ = 8', 'x³ + 3x² + 3x + 1 = 8'],
  ])
    assert.equal(both(typed), tidy)
  assert.equal(both('y = 2X − 1', 2), 'y = 2x − 1')
  assert.equal(writeRow(row('y = 2x − 1', 2), letters[2]), '−2x + y = −1')
  assert.equal(read('2x + y = 7', letters[2]).tidy, true)
  assert.equal(read('y = 7 − 2x', letters[2]).tidy, false)
})
test('a mistake gets an explanation', () => {
  for (const [typed, words] of [
    ['', 'Type an equation'],
    ['2x + 1', 'equals sign'],
    ['x = 1 = 2', 'Only one equation'],
    ['1/x = 4', 'divide by a letter'],
    ['y = 6/x', 'type xy = 6'],
    ['z = 4', 'Choose more variables'],
    ['a = 4', 'does not fit'],
    ['3 = 3', 'no x or y'],
    ['2x + = 4', 'missing'],
    ['(x = 4', 'still open'],
    ['x) = 4', 'too early'],
    ['x = 4)', 'too early'],
    ['x/0 = 4', 'divided by 0'],
    ['x2 = 4', 'type x^2'],
    ['y3 = 4', 'type y^3'],
    ['x^4 = 1', 'up to x³'],
    ['x⁹ = 1', 'up to x³'],
    ['x = 1, y = 2', 'Only one equation'],
    ['(x + y + 1)^9^9 = 1', 'up to x³'],
    ['x squared = 4', 'type x^2'],
    ['x²y² = 1', 'too much'],
    ['(x + y)³ = 0', 'too much'],
    ['1234567x = 1', 'too long'],
    ['y = √x', 'Roots'],
    ['y = sin(x)', 'Roots'],
    ['x ? 2 = 4', 'What does'],
    ['x^y = 4', 'whole numbers'],
  ])
    assert.throws(
      () => read(typed, letters[2]),
      (e) => e instanceof Mistake && e.message.includes(words),
      typed,
    )
})
test('two variables can make a curve', () => {
  for (const [typed, tidy, neat] of [
    ['y = x^2 - 4', 'y = x² − 4', true],
    ['x² + y² = 25', 'x² + y² = 25', true],
    ['(x − 6)² + y^2 = 25', 'x² + y² − 12x + 36 = 25', false],
    ['xy = 6', 'xy = 6', true],
    ['2yx = 6', '2xy = 6', false],
    ['x³ + y³ = 6xy', 'x³ + y³ = 6xy', true],
    ['(x + y)² = 0', 'x² + 2xy + y² = 0', false],
    ['x(x − y) = x² + 1', 'x² − xy = x² + 1', false],
  ]) {
    const { left, right, neat: inOrder } = read(typed, letters[2])
    assert.equal(write(left, curves) + ' = ' + write(right, curves), tidy)
    assert.equal(inOrder, neat, typed)
  }
  // Three planes stay flat.
  assert.throws(() => read('x^2 = 4', letters[3]), /curved surface/)
  assert.throws(() => read('xy = 4', letters[3]), /curved surface/)
})
test('one variable has its own mistakes', () => {
  for (const [typed, words] of [
    ['x^4 = 1', 'up to x³'],
    ['x⁴ = 1', 'up to x³'],
    ['x² · x² = 1', 'up to x³'],
    ['x2 = 4', 'type x^2'],
    ['x3 = 8', 'type x^3'],
    ['x5 = 8', 'before its letter'],
    ['x² − x² = 3', 'no x'],
    ['y² = 4', 'Choose more variables'],
  ])
    assert.throws(
      () => read(typed, letters[1]),
      (e) => e instanceof Mistake && e.message.includes(words),
      typed,
    )
})
test('one variable: every step keeps the answer, for 500 equations', () => {
  for (let i = 0; i < 500; i++) {
    const [a, b, c, d] = [pick(-9, 9), pick(-9, 9), pick(-9, 9), pick(-9, 9)]
    const { left, right } = { left: { x: whole(a), '': whole(b) }, right: { x: whole(c), '': whole(d) } }
    const { steps, result, values } = solveOne({ left, right })
    assert.equal(result, a !== c ? 'one' : b === d ? 'many' : 'none')
    assert.ok(steps.length <= 3)
    if (result !== 'one') continue
    assert.ok(values.x.times(whole(a - c)).is(d - b))
    for (const step of steps) assert.ok(value(step.left, values).minus(value(step.right, values)).zero)
  }
})
test('two and three variables: every step keeps the answer, for 1,000 systems', () => {
  for (const n of [2, 3])
    for (let i = 0; i < 500; i++) {
      const answer = Object.fromEntries(letters[n].map((letter) => [letter, whole(pick(-6, 6))]))
      const rows = letters[n].map(() => {
        const sum = Object.fromEntries(letters[n].map((letter) => [letter, whole(pick(-4, 4))]))
        return { ...sum, '': value(sum, answer) }
      })
      const { steps, result, values } = solveRows(rows, letters[n])
      for (const step of steps)
        for (const { '': right, ...left } of step.rows) assert.ok(value(left, answer).minus(right).zero)
      assert.notEqual(result, 'none')
      if (result === 'one')
        for (const letter of letters[n]) assert.ok(values[letter].minus(answer[letter]).zero)
      else assert.equal(determinant(rows.map((r) => letters[n].map((letter) => Number(r[letter])))), 0)
    }
})
const determinant = (m) =>
  m.length === 1
    ? m[0][0]
    : m[0].reduce(
        (sum, a, i) => sum + (-1) ** i * a * determinant(m.slice(1).map((r) => r.filter((_, j) => j !== i))),
        0,
      )
test('parallel and equal lines have no single answer', () => {
  const result = (texts) =>
    solveRows(
      texts.map((t) => row(t, texts.length)),
      letters[texts.length],
    ).result
  assert.equal(result(['x + y = 2', '2x + 2y = 5']), 'none')
  assert.equal(result(['x + y = 2', '2x + 2y = 4']), 'many')
  assert.equal(result(['x + y + z = 1', 'x + y + z = 2', 'x = 1']), 'none')
  assert.equal(result(['x + y = 1', 'y + z = 1', 'x − z = 5']), 'none')
  assert.equal(result(['x + y + z = 3', 'x − y = 0', '2x + z = 3']), 'many')
  assert.equal(result(['x + y = 3', 'x − y = 1', '2x = 4']), 'many')
})
test('a line through two points, with the smallest whole numbers', () => {
  const line = (...list) => {
    const [x, y, u, v] = list.map((n) => (n instanceof Fraction ? n : whole(n)))
    return writeRow(through([x, y], [u, v]), letters[2])
  }
  assert.equal(line(3, 1, 0, 7), '2x + y = 7')
  assert.equal(line(3, 1, 0, -2), 'x − y = 2')
  assert.equal(line(3, 1, 3, 4), 'x = 3')
  assert.equal(line(-4, 2, 5, 2), 'y = 2')
  assert.equal(line(0, 0, 4, 6), '3x − 2y = 0')
  assert.equal(line(new Fraction(1, 2), 0, 0, new Fraction(1, 3)), '2x + 3y = 1')
  assert.equal(writeRow(simplest(row('-x/2 + y/3 = 1', 2), letters[2]), letters[2]), '3x − 2y = −6')
})
test('the check puts numbers in the place of letters', () => {
  const n = whole
  assert.equal(fill(n(2), n(3)), '2·3')
  assert.equal(fill(n(1), n(3)), '3')
  assert.equal(fill(n(1), n(-3)), '−3')
  assert.equal(fill(n(-1), n(-3)), '−(−3)')
  assert.equal(fill(n(-2), n(3), false), '− 2·3')
  assert.equal(fill(n(1), n(-3), false), '+ (−3)')
  assert.equal(fill(n(0), n(3)), '')
  assert.equal(fill(new Fraction(1, 3), new Fraction(33, 14)), '1/3·33/14')
  assert.equal(fill(n(1), n(3), true, '²'), '3²')
  assert.equal(fill(n(1), n(-3), true, '²'), '(−3)²')
  assert.equal(fill(n(-2), new Fraction(1, 3), false, '³'), '− 2·(1/3)³')
})
