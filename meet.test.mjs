import { test } from 'node:test'
import assert from 'node:assert/strict'
import { read, gap, whole, multiply, add, write, curves } from './equations.mjs'
import { meet, roots, brackets } from './meet.mjs'

// Every run gets the same random numbers.
let seed = 7
Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647

const pick = (low, high) => low + Math.floor(Math.random() * (high - low + 1)),
  curve = (text) => gap(read(text, ['x', 'y'])),
  where = (one, two) =>
    meet(curve(one), curve(two)).answers.map(({ x, y }) =>
      [x, y].map((n) => String(n.exact ?? +n.value.toFixed(4))),
    )

// A second way to find the crossings, which knows nothing about equations: start at many
// places and slide down to a spot where both sums are 0.
const names = ['xxx', 'yyy', 'xx', 'xy', 'yy', 'x', 'y', '']
function search(pair, reach) {
  const lists = pair.map((sum) => names.map((name) => Number(sum[name] ?? 0))),
    look = ([a, b, c, d, e, f, g, h], x, y) => [
      a * x ** 3 + b * y ** 3 + c * x * x + d * x * y + e * y * y + f * x + g * y + h,
      3 * a * x * x + 2 * c * x + d * y + f,
      3 * b * y * y + d * x + 2 * e * y + g,
    ],
    found = []
  for (let i = 0; i < 400; i++) {
    let x = ((i % 20) / 9.5 - 1) * reach + Math.random() * 0.1,
      y = (Math.floor(i / 20) / 9.5 - 1) * reach + Math.random() * 0.1
    for (let k = 0; k < 60; k++) {
      const [[p, a, b], [q, c, d]] = lists.map((list) => look(list, x, y)),
        turn = a * d - b * c || 1e-9,
        [u, v] = [(p * d - q * b) / turn, (a * q - c * p) / turn],
        far = Math.max(1, (Math.hypot(u, v) * 3) / reach)
      x -= u / far
      y -= v / far
      if (Math.abs(x) + Math.abs(y) > 9 * reach) break
      if (Math.hypot(u, v) > 1e-11 * (1 + Math.abs(x) + Math.abs(y))) continue
      if (Math.hypot(x, y) < reach && !found.some(([m, n]) => Math.hypot(m - x, n - y) < 1e-4))
        found.push([x, y])
      break
    }
  }
  return found
}
const random = {
  line: () => ({ x: whole(pick(-4, 4)), y: whole(pick(-4, 4)), '': whole(pick(-8, 8)) }),
  round: () => {
    const [h, k] = [pick(-4, 4), pick(-4, 4)],
      [a, b] = [pick(1, 3), pick(1, 3)]
    return {
      ...{ xx: whole(a), yy: whole(b), x: whole(-2 * a * h), y: whole(-2 * b * k) },
      '': whole(a * h * h + b * k * k - pick(1, 40)),
    }
  },
  parabola: () => {
    const [u, v] = Math.random() < 0.5 ? ['x', 'y'] : ['y', 'x']
    return {
      [v]: whole(pick(1, 3)),
      [u + u]: whole(pick(1, 3)),
      [u]: whole(pick(-4, 4)),
      '': whole(pick(-9, 9)),
    }
  },
  cubic: () => ({
    y: whole(-1),
    xxx: whole(1),
    xx: whole(pick(-2, 2)),
    x: whole(pick(-5, 5)),
    '': whole(pick(-5, 5)),
  }),
  any: () => Object.fromEntries(names.slice(2).map((name) => [name, whole(pick(-3, 3))])),
}
const tidy = (sum) => add(sum, {})

test('crossings that everybody can check', () => {
  assert.deepEqual(where('x² + y² = 25', 'y = x + 1'), [
    ['−4', '−3'],
    ['3', '4'],
  ])
  assert.deepEqual(where('y = x² − 4', 'y = x + 2'), [
    ['−2', '0'],
    ['3', '5'],
  ])
  assert.deepEqual(where('x² + y² = 25', '(x − 6)² + y² = 25'), [
    ['3', '−4'],
    ['3', '4'],
  ])
  assert.deepEqual(where('x² + y² = 25', 'y = x² − 5'), [
    ['−3', '4'],
    ['0', '−5'],
    ['3', '4'],
  ])
  assert.deepEqual(where('xy = 6', 'y = x − 1'), [
    ['−2', '−3'],
    ['3', '2'],
  ])
  assert.deepEqual(where('xy = 6', 'x² + y² = 13'), [
    ['−3', '−2'],
    ['−2', '−3'],
    ['2', '3'],
    ['3', '2'],
  ])
  assert.deepEqual(where('x² + 4y² = 52', 'x² + y² = 25'), [
    ['−4', '−3'],
    ['−4', '3'],
    ['4', '−3'],
    ['4', '3'],
  ])
  assert.deepEqual(where('y = x²', 'x = y²'), [
    ['0', '0'],
    ['1', '1'],
  ])
  assert.deepEqual(where('y = x³ − 4x', 'y = x² − 2x'), [
    ['−1', '3'],
    ['0', '0'],
    ['2', '0'],
  ])
  assert.equal(where('y = x³ − 3x', 'x = y³ − 3y').length, 9)
  assert.deepEqual(where('x² + y² = 1', 'y = x + 5'), [])
  assert.deepEqual(where('x = 3', 'x² + y² = 25'), [
    ['3', '−4'],
    ['3', '4'],
  ])
  assert.deepEqual(where('x² + y² = 0', 'y = x'), [['0', '0']])
  // One letter is 0, and the other one is a root.
  const [root, five] = ['1.4142', '2.2361']
  assert.deepEqual(where('x² = 2', 'y² = 0'), [
    ['-' + root, '0'],
    [root, '0'],
  ])
  assert.deepEqual(where('x² + y² = 2', 'y² = 2'), [
    ['0', '-' + root],
    ['0', root],
  ])
  assert.deepEqual(where('x² + y² = 5', 'x² = 5'), [
    ['-' + five, '0'],
    [five, '0'],
  ])
  // y is exact although x is not.
  assert.deepEqual(where('x² + y² = 4', 'x² + (y − 2)² = 4'), [
    ['-1.7321', '1'],
    ['1.7321', '1'],
  ])
})
test('curves that share a part', () => {
  const same = (one, two) => !!meet(curve(one), curve(two)).same
  assert.ok(same('x² + y² = 25', '2x² + 2y² = 50'))
  assert.ok(same('xy = 0', 'x = 0'))
  assert.ok(same('x² − y² = 0', 'y = x'))
  assert.ok(same('x² = 2', 'x³ = 2x'))
  assert.ok(!same('x² + y² = 25', 'x² + y² = 24'))
  // Two pairs of lines with one line in common
  for (let i = 0; i < 200; i++) {
    const [a, b, c] = Array.from({ length: 3 }, () => add(random.line(), {}))
    if ([a, b, c].some((sum) => !sum.x && !sum.y)) continue
    assert.ok(meet(multiply(a, b), multiply(a, c)).same)
  }
})
test('a shared part does not hide the other crossings', () => {
  const shared = (one, two) => {
    const { same, answers } = meet(curve(one), curve(two))
    return [
      write(same, ['xxx', ...curves]),
      ...answers.map(({ x, y }) => [x, y].map((n) => String(n.exact ?? +n.value.toFixed(4))).join()),
    ]
  }
  assert.deepEqual(shared('x² − 3x + 2 = 0', 'xy − 2x − y + 2 = 0'), ['x − 1', '2,2'])
  assert.deepEqual(shared('x² = 4', 'x³ = 4x'), ['x² − 4'])
  assert.deepEqual(shared('(x + y)(x − 1) = 0', '(x + y)(y − 2) = 0'), ['x + y', '1,2'])
})
test('steep curves lose no crossing', () => {
  // Near x = 0, the first curve is 3,000 below the axis. It meets the second one three times.
  for (const [one, two] of [
    ['y = 1000x² − 3000', 'x³ + y³ = 1'],
    ['y = 500x³ − 1500x', 'x³ + y³ = 2'],
    ['y = 2x³ − 3x + 6', 'y = 20000x² − 60000'],
  ]) {
    const { answers } = meet(curve(one), curve(two))
    assert.ok(answers.length > 1, one)
    for (const { x, y } of answers)
      for (const sum of [curve(one), curve(two)]) {
        const parts = Object.entries(sum).map(([name, n]) =>
          [...name].reduce((all, c) => all * (c === 'x' ? x : y).value, Number(n)),
        )
        const [off, size] = [parts, parts.map(Math.abs)].map((all) => all.reduce((a, b) => a + b))
        assert.ok(Math.abs(off) < 1e-9 * size, one)
      }
  }
})
test('a touch is no crossing', () => {
  const touch = (one, two) => meet(curve(one), curve(two)).answers.map(({ touch }) => touch)
  assert.deepEqual(touch('y = x²', 'y = 0'), [true])
  // The next crossing is close.
  assert.deepEqual(touch('y = x³ − x²', 'y = 0'), [true, false])
  assert.deepEqual(touch('x = y² − 20y³', 'x = 0'), [true, false])
  assert.deepEqual(touch('y = 2x³ − 16x² + 42x − 36', 'y = 0'), [false, true])
  assert.deepEqual(touch('4x³ + 2y³ + 3x² + 4xy − x = 0', '2y³ + xy + 4x = 0'), [false, false, false])
  assert.deepEqual(touch('y = 1000x² − 2000x + 1000', 'y = 0'), [true])
  assert.deepEqual(touch('y = x³', 'y = 0'), [false])
  assert.deepEqual(touch('x² + y² = 25', 'y = 5'), [true])
  assert.deepEqual(touch('x² + y² = 25', '3x + 4y = 25'), [true])
  assert.deepEqual(touch('x² + y² = 25', '(x − 8)² + y² = 9'), [true])
  assert.deepEqual(touch('x² + y² = 4', 'y = x² − 2'), [false, true, false])
  assert.deepEqual(touch('x² + y² = 4', 'y = x²/4 − 2'), [true])
})
test('nothing is missing, and nothing is too much, in 600 pairs of curves', () => {
  const kinds = Object.keys(random)
  for (let i = 0; i < 600; i++) {
    const pair = [kinds[i % 5], kinds[Math.floor(i / 5) % 5]].map((kind) => tidy(random[kind]()))
    if (pair.some((sum) => Object.keys(sum).every((name) => !name))) continue
    const { answers, same } = meet(...pair),
      say = JSON.stringify(
        pair.map((sum) => Object.fromEntries(Object.entries(sum).map(([k, n]) => [k, +n]))),
      )
    if (same) continue
    // Every answer makes both sums 0. With fractions, exactly.
    for (const { x, y } of answers)
      for (const sum of pair) {
        const all = Object.entries(sum).map(([name, n]) =>
          [...name].reduce((n, c) => n * (c === 'x' ? x : y).value, Number(n)),
        )
        assert.ok(
          Math.abs(all.reduce((a, b) => a + b)) < 1e-6 * all.reduce((a, b) => a + Math.abs(b), 1),
          say,
        )
        if (x.exact && y.exact)
          assert.ok(
            Object.entries(sum)
              .reduce(
                (all, [name, n]) =>
                  all.plus([...name].reduce((n, c) => n.times((c === 'x' ? x : y).exact), n)),
                whole(0),
              )
              .is(0),
            say,
          )
      }
    for (const [x, y] of search(pair, 12))
      assert.ok(
        answers.some((one) => Math.hypot(one.x.value - x, one.y.value - y) < 1e-3),
        `${say} ${x} ${y}`,
      )
  }
})
test('brackets give the same sum again', () => {
  const lists = [
    [-12, 1, 1],
    [0, -4, 0, 1],
    [4, 0, -5, 0, 1],
    [-2, 0, 1],
    [2, 0, -3, 0, 1],
    [1, -4, 6, -4, 1],
    [-1, 0, 0, 1],
    [3, 1, 0, 0, 1],
  ].map((list) => list.map(whole))
  for (const list of lists) {
    const all = brackets(list).flatMap(({ list, times }) => Array(times).fill(list)),
      back = all.reduce((a, b) => multiply(a, Object.fromEntries(b.map((n, k) => ['x'.repeat(k), n]))), {
        '': whole(1),
      })
    list.forEach((n, k) => assert.ok((back['x'.repeat(k)] ?? whole(0)).minus(n).zero))
  }
  assert.deepEqual(
    roots(lists[2]).map(({ exact }) => String(exact)),
    ['−2', '−1', '1', '2'],
  )
  assert.deepEqual(
    roots(lists[5]).map(({ exact }) => String(exact)),
    ['1'],
  )
  assert.deepEqual(
    brackets(lists[4]).map(({ list }) => list.length),
    [2, 2, 3],
  )
})
