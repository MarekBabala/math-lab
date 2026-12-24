import { test } from 'node:test'
import assert from 'node:assert/strict'
import { read, whole } from './equations.mjs'
import { solve } from './solve.mjs'
import { look } from './trace.mjs'

// Every run gets the same random numbers.
let seed = 7
Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647

const pick = (low, high) => low + Math.floor(Math.random() * (high - low + 1)),
  some = (list) => list[pick(0, list.length - 1)],
  signed = (n) => (n < 0 ? `− ${-n}` : `+ ${n}`)
// Curves as people type them
const typed = {
  line: () =>
    some([
      `y = ${pick(-3, 3)}x ${signed(pick(-6, 6))}`,
      `${pick(1, 4)}x ${signed(pick(-4, 4))}y = ${pick(-9, 9)}`,
      `x = ${pick(-5, 5)}`,
    ]),
  circle: () =>
    some([
      `x² + y² = ${pick(1, 40)}`,
      `(x ${signed(pick(-4, 4))})² + (y ${signed(pick(-4, 4))})² = ${pick(1, 30)}`,
    ]),
  ellipse: () => `${pick(1, 4)}x² + ${pick(1, 4)}y² = ${pick(4, 40)}`,
  parabola: () =>
    some([
      `y = ${pick(1, 3)}x² ${signed(pick(-4, 4))}x ${signed(pick(-6, 6))}`,
      `x = y² ${signed(pick(-6, 6))}`,
      `x² ${signed(pick(-4, 4))}x = 2y`,
    ]),
  hyperbola: () =>
    some([`xy = ${pick(1, 9)}`, `x² − y² = ${pick(1, 9)}`, `xy ${signed(pick(-3, 3))}x = ${pick(1, 9)}`]),
  cubic: () => `y = x³ ${signed(pick(-6, 6))}x ${signed(pick(-4, 4))}`,
}
// Put numbers into a line of the film. The reader wants a letter, so it gets one on both sides.
function sides(text, { x, y }) {
  const [left, right] = text.split(' = ').map((side) =>
      side
        .replace('⁴', '^4')
        .replace(/[xy]/g, (c) => `(${c === 'x' ? 'A' : 'B'})`)
        .replaceAll('A', `${x.top}/${x.bottom}`)
        .replaceAll('B', `${y.top}/${y.bottom}`),
    ),
    all = read(`${left} + x = ${right} + x`, ['x'])
  return [all.left[''] ?? whole(0), all.right[''] ?? whole(0)]
}
const ways = {}
function check(texts) {
  const film = solve(texts),
    { answers, first, steps, result, verdict, letters } = film,
    name = texts.join(' | ')
  assert.deepEqual(letters, ['x', 'y'])
  assert.ok(result === 'many' || result === ['none', 'one'][answers.length] || answers.length > 1, name)
  assert.ok(verdict.every(Boolean), name)
  if (result === 'many') return
  const last = [...first.sides],
    found = []
  for (const step of [{ ...first, title: '', text: '' }, ...steps, { title: verdict[0], text: verdict[1] }]) {
    assert.ok(step.title.length < 28 && step.text.length < 150, `${name}: ${step.title}, ${step.text}`)
    assert.ok(!/undefined|NaN|null|\d-|-\d|\.\.|  |object/.test(step.title + step.text), step.text)
    // Both curves go through every crossing.
    for (const f of step.graph ?? [])
      for (const { x, y } of answers) {
        const size =
          f.reduce((all, n) => all + Math.abs(n), 0) * (1 + Math.abs(x.value) + Math.abs(y.value)) ** 4
        assert.ok(Math.abs(look(f, x.value, y.value)[0]) < 1e-9 * size, `${name}: ${step.title}`)
      }
    // Every number comes from a place that is there.
    if (step.slot !== undefined) {
      const places = last.flatMap((sides, i) => sides.flat().map(({ key }) => i + ':' + key))
      for (const { from } of step.sides.flat())
        for (const place of from) assert.ok(places.includes(place), `${name}: ${step.title} ${place}`)
      last[step.slot] = step.sides
      const text = step.sides.map((side) => side.map(({ text }) => text).join(' ')).join(' = ')
      if (!/[√±]/.test(text))
        for (const { x, y } of answers) {
          if (!x.exact || !y.exact) continue
          // x = 3 is true for one of the answers only when it is alone.
          const [a, b] = sides(text, { x: x.exact, y: y.exact })
          assert.ok(a.minus(b).zero, `${name}: ${text}`)
        }
    }
    for (const [i, letter, place] of step.found ?? []) {
      found.push(i + letter)
      if (place)
        assert.ok(
          last[place[0]].flat().some(({ key }) => key === place.slice(2)),
          `${name}: ${place}`,
        )
    }
  }
  assert.deepEqual(found.sort(), answers.flatMap((_, i) => [i + 'x', i + 'y']).sort(), name)
  const way = steps.map(({ title }) => title).join()
  ways[
    /Find the/.test(way) ? 'search' : /cancel/.test(way) ? 'cancel' : /Put/.test(way) ? 'put' : 'other'
  ] ??= name
}

test('500 pairs: every line is true for every answer, and no crossing moves', () => {
  const kinds = Object.keys(typed)
  let count = 0
  for (let i = 0; i < 500; i++) {
    const texts = [kinds[i % 6], kinds[Math.floor(i / 6) % 6]].map((kind) => typed[kind]())
    if (
      texts.every((text) => !/[²³]|xy/.test(text)) ||
      texts.some((text) => !/[xy]/.test(text.replace(/0[xy]/g, '')))
    )
      continue
    check(texts)
    count++
  }
  assert.ok(count > 450)
  assert.equal(Object.keys(ways).length, 4)
})
test('the films that the buttons start with', () => {
  const titles = (...texts) => solve(texts).steps.map(({ title }) => title)
  assert.deepEqual(titles('x² + y² = 25', 'y = x + 1'), [
    'Put y in',
    'Tidy up',
    'Split it into brackets',
    'One bracket is 0',
    'Now y',
  ])
  assert.deepEqual(titles('x² + y² = 25', '(x − 6)² + y² = 25'), [
    'Put it in order',
    'x² and y² cancel out',
    'x is alone',
    'Now y',
  ])
  assert.deepEqual(titles('x² + y² = 25', 'y = x² − 5'), [
    'x² on its own',
    'Put x² in',
    'Tidy up',
    'Split it into brackets',
    'One bracket is 0',
    'Now x',
  ])
  assert.equal(titles('y = x² − 2', 'y = x').length, 5)
  assert.equal(titles('y = x² − 1', 'y = x')[2], 'Use the formula')
  assert.equal(titles('y = x³ − 4x', 'y = x + 1')[2], 'Close in on the answers')
})
test('every step says what it does', () => {
  const steps = (...texts) =>
    solve(texts).steps.map(({ title, text }) => `${title}: ${text}`.replaceAll('\u00a0', ' '))
  assert.equal(
    steps('x² + y² = 25', '(x − 6)² + y² = 25')[1],
    'x² and y² cancel out: Take equation 2 away from equation 1. A straight line is left. A crossing fits both equations, so it lies on this line, too.',
  )
  assert.ok(steps('x² + y² = 9', 'x − y² = 3').some((text) => text.includes('Add both equations.')))
  assert.ok(steps('x² + y² = 1.25', 'y = x/2').at(-1).includes('y = 0.5·(−1) = −0.5'))
  assert.ok(
    steps('x² − 3x + 2 = 0', 'y² − 5y + 6 = 0').at(-1).includes('It says y = 2 or y = 3 for every x.'),
  )
  assert.deepEqual(solve(['x² + y² = 1', 'y = x']).verdict, [
    'Both fit',
    'Put every pair into both equations. Both sides are equal each time, except for the rounding.',
  ])
  assert.equal(
    solve(['x² + y² = 0', '2x² + 2y² = 0']).verdict[1].replaceAll('\u00a0', ' '),
    'Put x = 0 and y = 0 in: 0² + 0² = 0 and 2·0² + 2·0² = 0. Both are true.',
  )
  // With y = x² + 1 put in, this is (x² + 1)² = 0, and the bracket has no roots.
  assert.equal(solve(['y² = 0', 'y = x² + 1']).result, 'none')
})
test('curves that share a part say which one', () => {
  for (const [one, two, state, words] of [
    ['x² + y² = 4', '2x² + 2y² = 8', 'The same curve twice', 'the same curve'],
    ['x² − 3x + 2 = 0', 'xy − 2x − y + 2 = 0', 'They share a line', 'The point (2, 2) fits as well.'],
    ['x² = 4', 'x³ = 4x', 'They share a pair of lines', 'the same pair of lines'],
    ['xy = x', 'x³ = x', 'They share a line', 'The points (−1, 1) and (1, 1) fit as well.'],
    ['x² + y² = x² + y²', 'y = x²', 'Endless solutions', 'always true'],
  ]) {
    const film = solve([one, two])
    assert.equal(film.state, state)
    assert.ok(film.verdict[1].includes(words), film.verdict[1])
  }
})
test('curves that never meet, or meet everywhere', () => {
  for (const [one, two, result, words] of [
    ['x² + y² = 4', 'y = x + 5', 'none', 'the circle and the line never meet'],
    ['x² + y² = 4', 'x² + y² = 9', 'none', 'the two circles never meet'],
    ['y = x²', 'y = x² + 1', 'none', 'the two parabolas never meet'],
    ['x² + y² = −4', 'y = x', 'none', 'has no point at all'],
    ['x² + y² = 4', '2x² + 2y² = 8', 'many', 'the same curve'],
    ['xy = 0', 'x = 0', 'many', 'the same line'],
    ['x² + y² = x² + y²', 'y = x²', 'many', 'always true'],
    ['xy = 9', 'x² + y² = 4', 'none', 'finds no crossing'],
    ['x² + y² = −1', 'x = x', 'none', 'has no point at all'],
  ]) {
    const { verdict, ...film } = solve([one, two])
    assert.equal(film.result, result, one)
    assert.ok(verdict[1].includes(words), verdict[1])
  }
})
