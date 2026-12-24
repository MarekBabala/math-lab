import { test } from 'node:test'
import assert from 'node:assert/strict'
import { solve, solveSides, degreeOf, about } from './solve.mjs'
import { read, whole, Fraction } from './equations.mjs'

// The same numbers in every run.
let seed = 11
const pick = (low, high) => {
  seed = (seed * 48271) % 2147483647
  return low + (seed % (high - low + 1))
}
const names = ['', 'x', 'xx', 'xxx'],
  worth = (list, x) => list.reduceRight((all, n) => all * x + n, 0),
  numbers = (sum) => names.map((name) => Number(sum[name] ?? 0)),
  close = (a, b) => Math.abs(a - b) < 1e-6 * (1 + Math.abs(a) + Math.abs(b)),
  line = (sides) => sides.map((side) => side.map((part) => part.text).join(' ')).join(' = '),
  sum = (...list) => Object.fromEntries(list.map((n, k) => [names[k], whole(n)]).filter(([, n]) => !n.zero)),
  texts = (text) => solve([text]).answers.map((a) => (a.exact ? '' : '≈ ') + a.text)

// Whatever the steps do, every answer has to stay an answer.
function check(sides, note) {
  const { steps, answers, first, result } = solveSides(sides),
    both = [sides.left, sides.right].map(numbers)
  assert.equal(result, answers.length > 1 ? 'some' : answers.length ? 'one' : result, note)
  answers.forEach(({ x }, i) => {
    assert.ok(close(...both.map((side) => worth(side, x))), `${note}: ${x} is no answer`)
    if (i) assert.ok(x > answers[i - 1].x, note + ': the answers are in order')
  })
  let known = line(first.sides)
  assert.ok(first.graph.every((pair) => pair.every(({ list }, i) => list.every((n, k) => n === both[i][k]))))
  const found = []
  for (const step of steps) {
    assert.equal(step.graph.length, first.graph.length)
    answers.forEach(({ x }, i) =>
      assert.ok(
        close(...step.graph[i].map(({ list }) => worth(list, x))),
        `${note}: ${step.title} loses ${x}`,
      ),
    )
    // An answer that is there does not have to fit the equation that is left.
    step.found?.forEach(([i]) => found.push(i))
    if (step.sides) {
      known = line(step.sides)
      // Text without a root is an equation again, and it has the same answers.
      if (!/[√∛±]/.test(known) && known.includes('x')) {
        const { left, right } = read(known, ['x']),
          open = answers.filter((_, i) => !found.includes(i))
        for (const { x } of open)
          assert.ok(
            close(...[left, right].map((side) => worth(numbers(side), x))),
            `${note}: ${known} loses ${x}`,
          )
      }
    }
  }
  assert.deepEqual(
    found.sort(),
    answers.map((_, i) => i),
    note + ': every answer arrives once',
  )
  // The parts that numbers fly from are there.
  let parts = first.sides.flat()
  for (const step of steps) {
    const now = step.sides?.flat() ?? parts,
      keys = parts.map(({ key }) => key)
    if (step.sides)
      for (const { from } of now) for (const key of from) assert.ok(keys.includes(key), note + ' ' + key)
    for (const [, key] of step.found ?? [])
      assert.ok(
        [...now, ...parts].some((part) => part.key === key),
        `${note}: ${step.title} has no ${key}`,
      )
    parts = now
  }
  return { steps, answers, result }
}

test('the equations in the lesson', () => {
  for (const [text, ...answers] of [
    ['3x − 4 = x + 2', '3'],
    ['x² − 4 = x + 2', '−2', '3'],
    ['x³ − 4x = x² − 4', '−2', '1', '2'],
    ['x² = 9', '−3', '3'],
    ['x² = 0', '0'],
    ['x² = −1'],
    ['x² = 3x', '0', '3'],
    ['x² = 2x + 1', '≈ −0.414', '≈ 2.414'],
    ['2x² + 3x = 2', '−2', '0.5'],
    ['(x − 3)² = 0', '3'],
    ['x² + x + 1 = 0'],
    ['x³ = −8', '−2'],
    ['x³ = 5', '≈ 1.71'],
    ['x³ = x', '−1', '0', '1'],
    ['x³ + x = 2', '1'],
    ['x³ − 3x + 1 = 0', '≈ −1.879', '≈ 0.347', '≈ 1.532'],
    ['x³ + x² = x³ + 4', '−2', '2'],
    ['x² + 2x = x² + 4', '2'],
    ['x³ = x³ + 1'],
    ['4x³ − 3x = 0.5', '≈ −0.766', '≈ −0.174', '≈ 0.94'],
  ]) {
    assert.deepEqual(texts(text), answers, text)
    check(read(text, ['x']), text)
  }
  assert.equal(solve(['x² = x²']).result, 'many')
  assert.equal(solve(['x² = x² + 1']).result, 'none')
  assert.match(solve(['x² + 4 = 0']).reason, /never negative/)
})
test('x²: 2,000 equations from their answers', () => {
  for (let i = 0; i < 2000; i++) {
    const [p, q, a, b, c] = [
        pick(-9, 9),
        pick(-9, 9),
        pick(1, 3) * (pick(0, 1) || -1),
        pick(-9, 9),
        pick(-9, 9),
      ],
      m = pick(-3, 3) || 1
    // a(x − p)(x − q)·m, with the same line added on both sides
    const sides = { left: sum(m * a * p * q + b, -m * a * (p + q) + c, m * a), right: sum(b, c) }
    const { answers } = check(sides, `${p} ${q} ${a}·${m}`)
    assert.deepEqual(
      answers.map(({ exact }) => Number(exact)),
      [...new Set([p, q])].sort((s, t) => s - t),
    )
  }
})
test('x² and x³: 4,000 random equations have as many answers as crossings', () => {
  for (let i = 0; i < 4000; i++) {
    const cube = i % 2,
      side = () => sum(pick(-9, 9), pick(-9, 9), pick(-4, 4), cube ? pick(-3, 3) : 0),
      sides = { left: side(), right: side() },
      { answers, result } = check(sides, JSON.stringify([sides.left, sides.right].map(numbers)))
    if (result === 'many') continue
    // Count the crossings in small steps. Where the curves only touch, a step can miss it.
    const gap = numbers(sides.left).map((n, k) => n - numbers(sides.right)[k])
    let crossings = 0,
      last = 0
    for (let x = -40; x <= 40; x += 0.0101) {
      const now = Math.sign(worth(gap, x))
      if (last && now && now !== last) crossings++
      last = now || last
    }
    const inside = answers.filter(({ x }) => Math.abs(x) < 40).length,
      touching = answers.filter(({ x }) => {
        const slope = gap.slice(1).reduceRight((all, n, k) => all * x + n * (k + 1), 0)
        return Math.abs(slope) < 1e-6 || Math.abs(x) > 39.9
      }).length
    assert.ok(Math.abs(inside - crossings) <= touching || inside - crossings === 2, JSON.stringify(gap))
  }
})
test('x³: 1,000 equations with three fractions as answers', () => {
  for (let i = 0; i < 1000; i++) {
    const roots = [0, 1, 2].map(() => new Fraction(pick(-9, 9), pick(1, 3)))
    let list = [whole(1)]
    for (const x of roots)
      list = [...list, whole(0)].map((_, k) =>
        (list[k - 1] ?? whole(0)).minus((list[k] ?? whole(0)).times(x)),
      )
    const left = Object.fromEntries(list.map((n, k) => [names[k], n]).filter(([, n]) => !n.zero)),
      { answers } = check({ left, right: {} }, roots.join())
    assert.deepEqual(
      answers.map(({ text }) => text),
      [...new Set(roots.toSorted((a, b) => a - b).map(String))],
    )
  }
})
test('two and three variables go the way of the straight lines', () => {
  const { values, letters } = solve(['x + y + z = 6', '2x - y + z = 3', 'x + 2y - z = 2'])
  assert.deepEqual(
    letters.map((letter) => String(values[letter])),
    ['1', '2', '3'],
  )
  assert.equal(String(solve(['3x - 4 = x + 2']).values.x), '3')
})
test('the highest power decides what an equation is, and decimals stay short', () => {
  const degree = (text) => degreeOf(read(text, ['x']))
  assert.deepEqual(['x = 1', 'x² = x', 'x = x³ + 1', 'x² = x²'].map(degree), [1, 2, 3, 2])
  assert.deepEqual([Math.SQRT2, -0.0123456, 1234.5678, 2].map(about), ['1.414', '−0.0123', '1234.568', '2'])
})
