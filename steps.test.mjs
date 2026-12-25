import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { solve, solveText, moves, CANNOT, placeOf, check } from './steps.mjs'
import { read, compile, Mistake } from './functions.mjs'

// steps.cases.txt has a limit in every line: function | place | answer, and sometimes a side and
// letters. SymPy found the answers, and high-precision numbers (260 digits) checked SymPy. A `?` is a
// limit that the page cannot solve by hand. It is allowed to say that, but never to be wrong.
const cases = readFileSync(new URL('./steps.cases.txt', import.meta.url), 'utf8')
    .split('\n')
    .filter((line) => line && !line.startsWith('#'))
    .map((line) => {
      const [text, at, answer, side = 'both', letters = ''] = line.split(' | ')
      const values = Object.fromEntries(
        letters
          .split(',')
          .filter(Boolean)
          .map((p) => [p[0], +p.slice(2)]),
      )
      return { text, at, answer, side: side || 'both', values }
    }),
  run = (c) => solveText(c.text, { at: c.at, side: c.side, values: c.values }),
  // Every limit of the table is solved once, for all the tests
  solved = cases.map((c) => [c, run(c)]),
  near = (a, b) => Math.abs(a - b) <= 1e-9 * (1 + Math.abs(b)),
  numberOf = (answer) =>
    answer === 'none'
      ? NaN
      : answer.endsWith('∞')
        ? answer[0] === '−'
          ? -Infinity
          : Infinity
        : compile(read(answer).tree)(0),
  // One line per step: the rule, and the expression after it
  lines = (result) => result.lines.map((l) => `${l.rule || '·'}: ${l.text}`),
  rules = ['Plug in', 'Factor', 'Cancel', 'Common denominator', 'Conjugate', 'Rewrite', 'Known limit'].concat([
    'Divide by the highest power',
    'Squeeze',
    "L'Hospital's rule",
    'Look at each side',
  ]),
  nodes = (t) => [t, ...['lo', 'a', 'b', 'hi'].flatMap((k) => (t[k] ? nodes(t[k]) : []))]

test('the limits of the table are right, or the page says that it cannot', () => {
  for (const [c, r] of solved) {
    const words = `${c.text} at ${c.at} ${c.side}`
    assert.ok(!r.limit.why?.startsWith('bug'), `${words}: ${r.limit.why}`)
    assert.notEqual(r.check, 'bad', words)
    assert.equal(r.limit.text, c.answer, words)
    if (c.answer === '?') {
      assert.equal(r.limit.kind, 'cannot')
      assert.equal(r.limit.reason, CANNOT)
      assert.equal(r.lines.length, 2, words)
    } else {
      // The text and the number say the same
      const want = numberOf(c.answer)
      assert.ok(
        Number.isNaN(want)
          ? Number.isNaN(r.limit.value)
          : near(r.limit.value, want) || r.limit.value === want,
        words,
      )
    }
  }
  assert.ok(cases.length > 600 && cases.filter((c) => c.answer === '?').length < 20)
})

test('every line of every solution is well made', () => {
  let count = 0
  for (const [c, r] of solved) {
    const at = `${c.text} at ${c.at}`
    assert.ok(r.lines.length >= 2 && r.lines.length <= 16, at)
    assert.equal(r.lines[0].rule, '', at)
    assert.equal(r.lines[0].after, -1, at)
    for (const [i, l] of r.lines.entries()) {
      count++
      const here = nodes(l.tree),
        before = l.after >= 0 ? nodes(r.lines[l.after].tree) : []
      // Every node has an id, each one only once in a line.
      assert.ok(
        here.every((u) => typeof u.id === 'string') && new Set(here.map((u) => u.id)).size === here.length,
        `${at}, line ${i}`,
      )
      if (i)
        assert.ok(
          l.after >= 0 && l.after < i && (rules.includes(l.rule) || r.limit.kind === 'cannot'),
          `${at}: ${l.rule}`,
        )
      // A node that cancels was in the line before, and a verdict joins lines of its own.
      for (const id of l.gone)
        assert.ok(
          before.some((u) => u.id === id),
          `${at}, line ${i}: ${id} cancels but is not there`,
        )
      for (const j of l.join ?? []) assert.ok(Number.isInteger(j) && j > 0 && j < i, `${at}, line ${i}: join`)
      for (const u of here) if (u.from) assert.equal(typeof u.from, 'string')
      // One short sentence, and no sentence says the same thing twice or has a long dash
      assert.ok(l.says.length > 5 && l.says.length < 230 && /[.?]$/.test(l.says), `${at}: ${l.says}`)
      assert.ok(!/[—–]|^(.+): \1\.$/.test(l.says), `${at}: ${l.says}`)
      // It reads like a person wrote it. Only the line where a number is put in for x may show 1 · e^1.
      for (const bad of [/\+ −/, /− −/, /x\^1(?!\d)/, /\bx\^\d/, /\(\)/, /NaN|undefined|Infinity/, /  /])
        assert.ok(!bad.test(l.text), `${at}: ${l.text}`)
      if (l.rule !== 'Plug in')
        for (const bad of [/(^|[ (])1 ?· ?[a-z(]/, /(^|[ (])0 ?· ?[a-z(]/, /(^|[ (])−0( |$|\))/])
          assert.ok(!bad.test(l.text), `${at}: ${l.text}`)
      assert.ok(['both', 'left', 'right'].includes(l.side), at)
    }
  }
  assert.ok(count > 2000)
})

// The worked examples of the lesson, line by line
test('solutions read like a teacher wrote them', () => {
  const one = (text, at) => lines(solveText(text, { at }))
  assert.deepEqual(one('(x^2 − 1)/(x − 1)', '1'), [
    '·: (x² − 1)/(x − 1)',
    'Factor: (x − 1)(x + 1)/(x − 1)',
    'Cancel: x + 1',
    'Plug in: 1 + 1',
    'Plug in: 2',
  ])
  assert.deepEqual(one('(√(x + 4) − 2)/x', '0'), [
    '·: (√(x + 4) − 2)/x',
    'Conjugate: (√(x + 4) − 2)(√(x + 4) + 2)/(x(√(x + 4) + 2))',
    'Conjugate: x/(x(√(x + 4) + 2))',
    'Cancel: 1/(√(x + 4) + 2)',
    'Plug in: 1/(√(0 + 4) + 2)',
    'Plug in: 1/4',
  ])
  assert.deepEqual(one('sin(3x)/x', '0'), [
    '·: sin(3x)/x',
    'Known limit: sin(3x)/(3x) · 3',
    'Known limit: 3 · 1',
    'Plug in: 3',
  ])
  assert.deepEqual(one('(3x² + 2x)/(5x² − 1)', '∞'), [
    '·: (3x² + 2x)/(5x² − 1)',
    'Divide by the highest power: (3 + 2/x)/(5 − 1/x²)',
    'Known limit: (3 + 0)/(5 − 0)',
    'Plug in: 3/5',
  ])
  assert.deepEqual(one('x sin(1/x)', '0'), [
    '·: x sin(1/x)',
    'Squeeze: −|x| ≤ x sin(1/x) ≤ |x|',
    'Squeeze: 0',
  ])
  assert.deepEqual(one('|x|/x', '0'), [
    '·: |x|/x',
    'Look at each side: (−x)/x',
    'Cancel: −1',
    'Look at each side: x/x',
    'Cancel: 1',
    'Look at each side: no limit',
  ])
  assert.deepEqual(one('1/x', '0'), [
    '·: 1/x',
    'Look at each side: −∞',
    'Look at each side: ∞',
    'Look at each side: no limit',
  ])
  assert.deepEqual(one('(sin(x) − x)/x³', '0'), [
    '·: (sin(x) − x)/x³',
    "L'Hospital's rule: (cos(x) − 1)/(3x²)",
    'Known limit: −(1 − cos(x))/x² · (1/3)',
    'Known limit: −1/6',
  ])
  assert.deepEqual(one('1/(x − 1) − 2/(x² − 1)', '1').slice(1, 4), [
    'Factor: 1/(x − 1) − 2/((x − 1)(x + 1))',
    'Common denominator: (x + 1 − 2)/((x − 1)(x + 1))',
    'Common denominator: (x − 1)/((x − 1)(x + 1))',
  ])
  assert.equal(solveText('sin(x)/x', { at: '0' }).lines[1].says, 'sin(x)/x → 1, because x → 0.')
  // Every rule shows up somewhere in the table.
  const used = new Set()
  for (const [, r] of solved) for (const l of r.lines) used.add(l.rule)
  for (const name of rules) assert.ok(used.has(name), name)
})

test('a part that stays keeps its id, and a part that cancels is marked', () => {
  const r = solveText('(x^2 − 1)/(x − 1)', { at: '1' }),
    [start, factored, cancelled] = r.lines,
    top = (t) => (t.op === '/' ? t.a : t),
    plus = top(factored.tree).b
  // The fraction bar stays where it is while the top is rewritten.
  assert.equal(start.tree.id, factored.tree.id)
  // x + 1 is the same node in the factored line and after the cancel.
  assert.equal(plus.op, '+')
  assert.equal(cancelled.tree.id, plus.id)
  // The two factors x − 1 cancel, and both were in the line before.
  assert.equal(cancelled.gone.length, 2)
  const before = nodes(factored.tree).map((u) => u.id)
  for (const id of cancelled.gone) assert.ok(before.includes(id))
  const m = moves(r, 2)
  assert.deepEqual(m.gone, cancelled.gone)
  assert.ok(m.stay.includes(plus.id) && m.leave.length > 0 && m.fresh.length === 0)
  // The number that is plugged in remembers the x that it replaces.
  assert.ok(nodes(r.lines[3].tree).some((u) => u.from))
  assert.ok(Object.keys(moves(r, 3).from).length > 0)
  // The second side of a split starts where the first one started.
  const split = solveText('|x|/x', { at: '0' })
  assert.deepEqual(
    split.lines.map((l) => [l.after, l.side]),
    [
      [-1, 'both'],
      [0, 'left'],
      [1, 'left'],
      [0, 'right'],
      [3, 'right'],
      [0, 'both'],
    ],
  )
  assert.deepEqual(split.lines.at(-1).join, [2, 4])
  assert.deepEqual(solveText('1/x²', { at: '0' }).lines.at(-1).join, [1, 2])
  // What plugging the place in says is written next to the line, while a rule is needed.
  assert.deepEqual(
    r.lines.map((l) => l.test?.form),
    ['0/0', '0/0', undefined, undefined, undefined],
  )
  assert.equal(r.lines[0].test.text, '(1² − 1)/(1 − 1)')
})

test('where there is no limit, the page says why', () => {
  for (const [text, at, side, kind, reason] of [
    ['1/x', '0', 'both', 'none', /falls without end.*grows without end/],
    ['1/x', '0', 'right', 'up'],
    ['1/x', '0', 'left', 'down'],
    ['1/x²', '0', 'both', 'up'],
    ['|x|/x', '0', 'both', 'none', /heads to −1.*heads to 1/],
    ['x + 2step(x − 1)', '1', 'both', 'none', /heads to 1.*heads to 3/],
    ['sin(1/x)', '0', 'both', 'none', /never settles/],
    ['sin(x)', '∞', 'both', 'none', /never settles/],
    ['√x', '0', 'both', 'none', /no values/],
    ['√x', '0', 'right', 'number'],
    ['ln(x)', '0', 'both', 'none', /no values/],
    ['tan(x)', 'π/2', 'both', 'none'],
    ['e^(1/x)', '0', 'both', 'none'],
    ['e^(1/x)', '0', 'left', 'number'],
  ]) {
    const r = solveText(text, { at, side })
    assert.equal(r.limit.kind, kind, `${text} at ${at} ${side}`)
    if (reason) assert.match(r.limit.reason, reason)
  }
  assert.equal(solveText('e^(1/x)', { at: '0', side: 'left' }).limit.value, 0)
  assert.equal(solveText('tan(x)', { at: 'π/2', side: 'left' }).limit.text, '∞')
  assert.equal(solveText('tan(x)', { at: 'π/2', side: 'right' }).limit.text, '−∞')
})

test('the answers are exact', () => {
  for (const [text, at, answer, value] of [
    ['(1 − cos(x))/x²', '0', '1/2', 0.5],
    ['sin(5x)/sin(3x)', '0', '5/3', 5 / 3],
    ['(1 + 2x)^(1/x)', '0', 'e²', Math.E ** 2],
    ['(1 + 1/x)^x', '∞', 'e', Math.E],
    ['cos(x)^(1/x²)', '0', 'e^(−1/2)', Math.E ** -0.5],
    ['sin(x)/x', '1/2', '2 sin(1/2)', 2 * Math.sin(0.5)],
    ['sin(x)', 'π/6', '1/2', 0.5],
    ['atan(x)', '∞', 'π/2', Math.PI / 2],
    ['atan(x)', '−∞', '−π/2', -Math.PI / 2],
    ['(2^x − 1)/x', '0', 'ln(2)', Math.LN2],
    ['√(x² + 1)/x', '−∞', '−1', -1],
    ['(√x − 1)/(x − 1)', '1', '1/2', 0.5],
    ['(√(x + 3) − √3)/x', '0', '√3/6', Math.sqrt(3) / 6],
    ['√(x² + x) − x', '∞', '1/2', 0.5],
    ['(x² − 2)/(x − √2)', '√2', '2√2', 2 * Math.SQRT2],
    ['e^x', '2', 'e²', Math.E ** 2],
    ['(x − π)/tan(x)', 'π', '1', 1],
  ]) {
    const r = solveText(text, { at })
    assert.equal(r.limit.text, answer, `${text} at ${at}`)
    assert.ok(near(r.limit.value, value), `${text} at ${at}: ${r.limit.value}`)
  }
})

test('numbers have the last word against an answer, and never for it', () => {
  // They do not veto a right answer, and they confirm most of the right ones.
  const book = solved.filter(([c]) => c.answer !== '?'),
    good = book.filter(([, r]) => r.check === 'good').length
  assert.ok(good > 0.8 * book.length, `${good} of ${book.length} are confirmed`)
  // And they notice a wrong answer.
  const f = read('(x^2 − 1)/(x − 1)').tree,
    place = placeOf('1')
  assert.equal(check(f, place, [-1, 1], { kind: 'number', value: 2 }), 'good')
  assert.equal(check(f, place, [-1, 1], { kind: 'number', value: 3 }), 'bad')
  assert.equal(check(f, place, [-1, 1], { kind: 'up', value: Infinity }), 'bad')
  assert.equal(check(f, place, [-1, 1], { kind: 'none' }), 'bad')
  const g = read('1/x').tree
  assert.equal(check(g, placeOf('0'), [-1, 1], { kind: 'none' }), 'good')
  assert.equal(check(g, placeOf('0'), [1], { kind: 'up' }), 'good')
  assert.equal(check(g, placeOf('0'), [1], { kind: 'number', value: 0 }), 'bad')
})

test('what cannot be solved by hand is said so, and nothing wrong comes out', () => {
  for (const [text, at] of [
    ['tan(x)/x', '∞'],
    ['sin(tan(x)^3)', '∞'],
    ['sin(x)^x', '∞'],
    ['(1 + sin(x)/x)^x', '∞'],
    ['x^2*sin(1/x) − x', '∞'],
    ['(tan(cos(3)))/cos(2/x)', '0'],
  ]) {
    const r = solveText(text, { at })
    assert.equal(r.limit.kind, 'cannot', text)
    assert.equal(r.limit.text, '?')
    assert.equal(r.limit.reason, CANNOT)
    assert.equal(r.lines.at(-1).says, CANNOT)
  }
  // But a limit that is hard to see is often solved.
  assert.equal(solveText('1/x − 1/(e^x − 1)', { at: '0' }).limit.text, '1/2')
  assert.equal(solveText('x*(√(x² + 1) − x)', { at: '∞' }).limit.text, '1/2')
  assert.equal(solveText('(sin(x)/x − 1)/x²', { at: '0' }).limit.text, '−1/6')
  // These ended in a `bug:` before: a part with a negative power, and a |g| inside one side.
  assert.equal(solveText('x^(-1)*x', { at: '0' }).limit.text, '1')
  assert.equal(solveText('(x^(1/2)*x^(1/2)*(x + 1))/(x^2 + x)', { at: '0', side: 'right' }).limit.text, '1')
  assert.ok(!solveText('abs(sqrt(x)) * ((3 / 1/2) / tan(x))', { at: '0' }).limit.why?.startsWith('bug'))
})

test('places and sides', () => {
  for (const [text, value, inf] of [
    ['1', 1, 0],
    ['−3', -3, 0],
    ['1/2', 0.5, 0],
    ['0.25', 0.25, 0],
    ['π/2', Math.PI / 2, 0],
    ['2π', 2 * Math.PI, 0],
    ['e', Math.E, 0],
    ['√2', Math.SQRT2, 0],
    ['∞', Infinity, 1],
    ['inf', Infinity, 1],
    ['+∞', Infinity, 1],
    ['−∞', -Infinity, -1],
    ['-infinity', -Infinity, -1],
  ]) {
    const p = placeOf(text)
    assert.equal(p.inf, inf, text)
    assert.ok(near(p.n, value) || p.n === value, text)
  }
  for (const bad of ['x', '1/0', '1/(1 − 1)', 'sin(', '']) assert.throws(() => placeOf(bad), Mistake, bad)
  assert.throws(() => solveText('x +', { at: '0' }), Mistake)
  // Far out there is one way to come, and a number as the place can be typed in many ways.
  assert.equal(solveText('1/x', { at: '∞', side: 'left' }).limit.text, '0')
  assert.equal(solveText('x²', { at: '0.5' }).limit.text, '1/4')
  assert.equal(solve(read('a·x + b').tree, { at: '2', values: { a: 3, b: 1 } }).limit.text, '7')
  assert.equal(solveText('sin(a·x)/(b·x)', { at: '0', values: { a: 3, b: 2 } }).limit.text, '3/2')
})

test('the sentences are true for every function, not only for the examples', () => {
  const one = (text, at, side = 'both') => solveText(text, { at, side }),
    says = (text, at, i, side) => one(text, at, side).lines[i].says
  // Far out at −∞, a root of x² is −x. The minus sign that comes out of it has a reason.
  for (const text of ['√(x² + 1)/x', '√(4x² + 1)/(x + 1)', 'x/√(x² + 1)', '(2x + 1)/√(x² + 3)', '√(9x² + x)/(3x)'])
    assert.match(says(text, '−∞', 1), /x is negative here, so √\(x²\) = −x/, text)
  assert.match(says('√(x⁶ + 1)/x³', '−∞', 1), /√\(x⁶\) = −x³/)
  // And only there: not at +∞, not for an even power, not without a root.
  for (const [text, at] of [['√(x² + 1)/x', '∞'], ['√(x⁴ + 1)/x²', '−∞'], ['(3x² + 2x)/(5x² − 1)', '−∞']])
    assert.doesNotMatch(says(text, at, 1), /negative/, text)
  // In all cases: a minus sign that appears in front of a root is explained.
  let divides = 0
  for (const [c, r] of solved)
    if (/^[−-]∞$/.test(c.at))
      for (const l of r.lines)
        if (l.rule === 'Divide by the highest power' && /√/.test(l.text)) {
          divides++
          const more = (l.text.match(/−/g) ?? []).length > (r.lines[l.after].text.match(/−/g) ?? []).length
          assert.equal(/negative/.test(l.says), more, `${c.text}: ${l.text}`)
        }
  assert.ok(divides > 3, divides + ' lines')
  // Powers of x beat logarithms only where there is a logarithm.
  for (const [text, at, kind] of [['x³/x²', '∞', 'higher'], ['√x/x', '∞', 'higher'], ['x²/√x', '∞', 'higher']])
    assert.match(says(text, at, 1), new RegExp(kind), text)
  for (const [c, r] of solved)
    for (const l of r.lines)
      if (/logarithms/.test(l.says))
        assert.match(r.lines[l.after].text, /ln|log/, `${c.text}: ${l.says}`)
  // Where a root vanishes next to a polynomial, the conjugate comes first, and factoring says what is true.
  assert.deepEqual(
    one('(3 − √x)/(9 − x)', '9').lines.map((l) => l.rule),
    ['', 'Conjugate', 'Conjugate', 'Cancel', 'Plug in', 'Plug in'],
  )
  assert.equal(one('(3 − √x)/(9 − x)', '9').lines[3].text, '1/(3 + √x)')
  assert.match(says('(x² − 1)/(x − 1)', '1', 1), /Both are 0 at x = 1, so x − 1 is a factor of both/)
  assert.match(says('ln(x)/(x² − 1)', '1', 1), /^x² − 1 is 0 at x = 1, so x − 1 is a factor of it\./)
  // Over a tiny number, the sign of the top counts as well.
  assert.match(says('(x² − x − 12)/(x² − 9)', '3', 1, 'left'), /^From the left, the top is near −6 and x² − 9 is a tiny negative/)
  assert.match(says('1/x', '0', 1, 'left'), /^From the left, x is a tiny negative number/)
  // ln(x + c)/(x + d) is a plain quotient for L'Hospital's rule.
  for (const [a, b] of [[1, 2], [3, 5], [0, 7], [4, 1]]) {
    const r = one(`ln(x + ${a})/(x + ${b})`, '∞')
    assert.equal(r.limit.text, '0', r.text)
    assert.equal(r.lines[1].rule, "L'Hospital's rule")
  }
  // L'Hospital's rule shows what cancels in the quotient of the slopes. A known limit that leaves a 0/0
  // behind gets nowhere, so the rule goes first.
  const slopes = one('(1 − sin(x))/cos²(x)', 'π/2').lines
  assert.deepEqual(
    slopes.map((l) => l.rule),
    ['', "L'Hospital's rule", 'Cancel', 'Plug in', 'Plug in'],
  )
  assert.deepEqual([slopes[1].text, slopes[2].text, slopes[2].gone.length], ['(−cos(x))/(−2 cos(x) sin(x))', '1/(2 sin(x))', 2])
  assert.deepEqual(
    one('sin(x)/(sin(x) + x)', '0').lines.map((l) => l.rule),
    ['', "L'Hospital's rule", 'Plug in', 'Plug in'],
  )
  // Plugging in can give nothing at all, and then the first line says so.
  for (const [text, at] of [['1/x', '0'], ['1/(x − 2)²', '2'], ['x sin(1/x)', '0'], ['tan(x)', 'π/2'], ['cos(x)/x', '0']])
    assert.deepEqual(one(text, at).lines[0].test?.form, 'no value', text)
  assert.equal(one('1/x', '0').lines[0].test.text, '1/0')
  assert.equal(one('x + 2step(x − 1)', '1').lines[0].test, undefined)
  // The names are true. An identity is a rewrite, and a cancel has something on both sides.
  assert.equal(one('x^x', '0', 'right').lines[1].rule, 'Rewrite')
  const diff = one('ln(x + 1) − ln(x)', '∞').lines[1]
  assert.deepEqual([diff.rule, /^A difference of logarithms is the logarithm of a quotient/.test(diff.says)], ['Rewrite', true])
  assert.match(one('ln(x + 1) + ln(1/x)', '∞').lines[1].says, /^A sum of logarithms is the logarithm of a product/)
  const zero = one('step(x)·step(−x)', '0').lines[1]
  assert.deepEqual([zero.rule, zero.says], ['Rewrite', 'step(x) step(−x) is 0 for every x close to 0.'])
  // A number in front is said when the parts that cancel do not read the same.
  assert.match(says('(1 − √x)/(x − 1)', '1', 3), /^1 − x = −\(x − 1\)\. x − 1 is on the top and on the bottom/)
  assert.match(says('(√(2x + 1) − 3)/(x − 4)', '4', 3), /^2x − 8 = 2\(x − 4\)\./)
  // Nothing is written that nobody writes.
  const texts = (text, at, side) => one(text, at, side).lines.flatMap((l) => [l.text, l.says])
  assert.ok(!texts('(1/x − 1/(x + 1))x²', '∞').some((t) => /1x/.test(t)))
  assert.ok(!texts('(2^x + 3^x)/4^x', '∞').some((t) => /\/1\)?$/.test(t)))
  assert.match(one('(2 + sin(x))/x', '∞').lines[1].text, /^−3\/x ≤ .* ≤ 3\/x$/)
  assert.ok(!texts('(cbrt(x) − 2)/(x − 8)', '8').some((t) => /cbrt/.test(t)))
  assert.match(says('|x|/(x² + |x|)', '0', 1, 'left'), /^From the left, x is below 0, so \|x\| = −x\.$/)
  assert.match(says('(√(x + 5) − 3)/(x − 4)', '4', 2), /\(√\(x \+ 5\) − 3\)\(√\(x \+ 5\) \+ 3\) is x \+ 5 − 9 = x − 4/)
})

test('it is quick, and it does not matter how often it runs', () => {
  const start = performance.now()
  for (const c of cases) run(c)
  const each = (performance.now() - start) / cases.length
  assert.ok(each < 5, `${each.toFixed(2)} ms for a limit`)
  const f = () => lines(solveText('(x² − 4)/(x − 2)', { at: '2' }))
  assert.deepEqual(f(), f())
})
