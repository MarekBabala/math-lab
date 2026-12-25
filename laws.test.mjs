// The second part of the Limits lesson without a browser: the rules
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { laws, lawless } from './samples.mjs'
import {
  $,
  s,
  handles,
  frames,
  calm,
  table,
  rules,
  wait,
  lesson,
  open,
  choose,
  film,
  solved,
  press,
  type,
  words,
  check,
  written,
  placed,
  size,
} from './test-page.mjs'

const { start, limitIn } = await import('./near.js'),
  { openLaws, drawLaws, lawsCode } = await import('./laws.js'),
  { read, compile } = await import('./functions.mjs')
lesson(start, { laws: [openLaws, drawLaws] })
const examples = Object.entries({ laws, lawless }).flatMap(([group, list]) =>
    list.map((_, i) => `${group} ${i}`),
  ),
  names = ['sum', 'difference', 'times', 'product', 'quotient', 'power'],
  pick = (name) =>
    rules()
      .find(({ dataset }) => dataset.rule === name)
      .onclick(),
  // The table as text. A row is empty until x is that close.
  cells = () =>
    table().map((row) => row.children.slice(1).map((cell) => cell.innerHTML.replace(/<.*?>/g, ''))),
  number = (text) => +text.replace('−', '-').replaceAll(',', '')

test('every moment of the film can be drawn, with every rule and at every place', () => {
  for (const example of examples)
    for (const rule of [null, ...names]) {
      open('laws')
      choose(example)
      if (rule) pick(rule)
      // The rule of the example gets all moments, and the other ones get a few.
      const where = `${example}, ${s.rule}`,
        [moments, places] = rule ? [12, 2] : [62, 12]
      check(where)
      for (let i = 0; i <= moments; i++) {
        film(i / moments)
        check(`${where} at ${i}/${moments}`)
      }
      film(0)
      for (let i = 0; i <= places; i++) {
        type('#x0', String((6 * i) / places - 3))
        check(`${where} at ${s.x0}`)
      }
    }
})
test('very large and very small heights stay on the paper', () => {
  for (const [text, g, rule, x0] of [
    ['x³ − 3x', 'x − x', 'quotient', 1000],
    ['999999x', 'x²', 'product', 1000],
    ['0.00001x', 'x', 'quotient', 0],
    ['e^(e^x)', '1/x²', 'sum', 0],
    ['0.0099x', '0.0001x²', 'product', 0.1],
  ]) {
    open('laws', { text, g, rule, x0, own: true })
    for (let i = 0; i <= 12; i++) {
      film(i / 12)
      check(`${text}, ${g} at ${x0}, ${i}/12`)
    }
  }
})
test('every number of k and n can be drawn', () => {
  for (const x0 of ['2', '-1.5', '0'])
    for (const [rule, id, list] of [
      ['times', '#times-text', ['-5', '-1', '-0.5', '0', '0.3', '1', '2.5', '5']],
      ['power', '#power-text', ['2', '3', '4', '5']],
    ])
      for (const text of ['x²', 'x − 1', '1/x', 'sin(x)']) {
        open('laws')
        pick(rule)
        type('#fx', text)
        type('#x0', x0)
        for (const n of list) {
          type(id, n)
          for (const share of [0, 0.2, 0.25, 0.3, 0.6, 1]) {
            film(share)
            check(`${rule}, ${text} at ${x0}, ${n}, ${share}`)
          }
        }
      }
})
test('the page says what a textbook says', () => {
  for (const [example, law, numbers, state] of [
    ['laws 0', '(f + g) = f + g', '4 + 3 = 7', 'Both bars settle, so their sum settles, too'],
    ['laws 1', '(f − g) = f − g', '1 − 3 = −2', 'Both bars settle, so their difference settles, too'],
    ['laws 2', '(k · f) = k · f', '3 · 4 = 12', 'f settles, so all copies of it settle, too'],
    ['laws 3', '(f · g) = f · g', '2 · 3 = 6', 'Both sides settle, so the area settles, too'],
    [
      'laws 4',
      '(f ÷ g) = f ÷ g',
      '6 ÷ 3 = 2',
      'Area and base settle, and the base does not head for 0. So the height settles',
    ],
    ['laws 5', 'fⁿ = (f)ⁿ', '3² = 9', 'Both sides settle, so the area settles, too'],
    ['laws 6', '(f + g) = f + g', '2 + 1 = 3', 'Both bars settle, so their sum settles, too'],
    ['lawless 0', '(f ÷ g) = f ÷ g', '0 ÷ 0 = ?', '0 ÷ 0 says nothing. Here, f ÷ g heads for 3'],
    ['lawless 1', '(f ÷ g) = f ÷ g', '0 ÷ 0 = ?', '0 ÷ 0 says nothing. Here, f ÷ g heads for 0'],
    ['lawless 2', '(f ÷ g) = f ÷ g', '0 ÷ 0 = ?', '0 ÷ 0 says nothing. Here, f ÷ g runs away on both sides'],
    ['lawless 3', '(f ÷ g) = f ÷ g', '0 ÷ 0 = ?', '0 ÷ 0 says nothing. Here, f ÷ g heads for 2'],
    ['lawless 4', '(f ÷ g) = f ÷ g', '0 ÷ 0 = ?', '0 ÷ 0 says nothing. Here, f ÷ g heads for 1'],
    ['lawless 5', '(f ÷ g) = f ÷ g', '5 ÷ 0 = ?', '5 ÷ 0 is no number. Here, f ÷ g runs away on both sides'],
    // One of them has a limit, so the sum cannot have one: it would give the other one back.
    [
      'lawless 6',
      '(f + g) = f + g',
      'f has no limit',
      'g has a limit and f has none. So f + g has none: otherwise f would have one',
    ],
    [
      'lawless 7',
      '(f + g) = f + g',
      'f has no limit',
      'f has no limit at 0, so the rule says nothing. Here, f + g heads for 0',
    ],
  ]) {
    open('laws')
    choose(example)
    const plain = () => words('#numbers').replaceAll(`limx → ${s.x0}`, '')
    // First, the page only asks.
    assert.match(plain(), /= \?$/, example)
    assert.equal(words('#state'), `Move x closer to ${s.x0}. Watch the heights`, example)
    type('#x', String(s.x0 + 0.01))
    assert.equal(plain(), law + numbers, example)
    assert.equal(words('#state'), state, example)
    // The film ends with the same words.
    film(1)
    assert.equal(plain(), law + numbers, example)
    assert.equal(words('#state'), state, example)
  }
})
test('the table fills up on the way to the limits', () => {
  open('laws')
  assert.equal($('#made').innerHTML, 'f + g')
  assert.deepEqual(cells(), [
    ['1', '2', '3'],
    ['', '', ''],
    ['', '', ''],
    ['', '', ''],
    ['', '', ''],
  ])
  type('#x', '1.99')
  assert.deepEqual(cells(), [
    ['1', '2', '3'],
    ['3.61', '2.9', '6.51'],
    ['3.9601', '2.99', '6.9501'],
    ['', '', ''],
    ['4', '3', '7'],
  ])
  // From the other side, the rows change.
  type('#x', '2.001')
  assert.deepEqual(cells()[3], ['4.004001', '3.001', '7.005001'])
  // Its buttons set the distance.
  table()[1].button.onclick()
  assert.equal(s.h, 0.1)
  assert.equal(cells().filter(([f]) => f).length, 2)
  // k · f and fⁿ have no g.
  pick('power')
  assert.equal($('#made').innerHTML, 'f²')
  assert.ok($('#laws').signs.has('single') && $('#with-g').hidden && !$('#with-n').hidden)
  pick('product')
  assert.ok(!$('#laws').signs.has('single') && !$('#with-g').hidden && $('#with-n').hidden)
  // If a rule says nothing, the last row still tells the truth.
  choose('lawless 7')
  type('#x', '-0.01')
  assert.deepEqual(cells().at(-1), ['no limit', 'no limit', '0'])
  choose('lawless 2')
  assert.equal(s.h, 1)
  type('#x', '0.01')
  assert.deepEqual(cells()[2], ['0.01', '0.0001', '100'])
  assert.deepEqual(cells().at(-1), ['0', '0', 'no limit'])
  // A g that is 0 everywhere leaves no height at all.
  open('laws', { text: 'x', g: '0', rule: 'quotient', x0: 2, own: true })
  type('#x', '1.99')
  assert.deepEqual(cells().at(-1), ['2', '0', '—'])
  assert.equal(words('#state'), '2 ÷ 0 is no number. Here, f ÷ g has no height at all')
  type('#gx', 'ln(−x)')
  assert.equal(words('#state'), 'There is no x next to 2 where both have a height')
  // In the film, too, no row comes before its distance.
  open('laws')
  for (const [share, rows] of [
    [0, 1],
    [0.25, 1],
    [0.4, 2],
    [0.56, 3],
    [0.75, 4],
    [1, 5],
  ]) {
    film(share)
    assert.equal(cells().filter(([f]) => f).length, rows, 'at ' + share)
  }
})
test('wherever a rule speaks, it is right', () => {
  // The rule only looks at the two numbers. The limit of the whole function has to be the same.
  const functions = ['x²', 'sin(x)/x', '√(x + 1)', '(x² − 1)/(x − 1)', '1/x', 'x·sin(1/x)'],
    places = [-1, 0, 1],
    seen = { rule: 0, silent: 0 }
  for (const text of functions)
    for (const g of functions)
      for (const rule of ['sum', 'difference', 'product', 'quotient']) {
        open('laws', { text, g, rule, own: true })
        const op = { sum: '+', difference: '−', product: '·', quotient: '/' }[rule],
          { tree } = read(`(${text}) ${op} (${g})`)
        for (const x0 of places) {
          type('#x0', String(x0))
          type('#x', String(x0 + 0.01))
          if ($('#x')['aria-invalid']) type('#x', String(x0 - 0.01))
          const where = `(${text}) ${op} (${g}) at ${x0}`,
            all = cells().at(-1),
            real = limitIn({ id: where, own: tree }, x0),
            [, , last] = all
          check(where)
          if (all.slice(0, 2).every((cell) => Number.isFinite(number(cell)) || /[πe/]/.test(cell)))
            seen.rule++
          else seen.silent++
          if (real.limit === undefined)
            assert.equal(
              last,
              { up: '∞', down: '−∞', none: '—', unsure: '?' }[real.kind] ?? 'no limit',
              where,
            )
          else {
            const value = compile(read(last).tree)(0)
            assert.ok(
              Math.abs(value - real.limit) <= 1e-4 * Math.max(1, Math.abs(real.limit)),
              `${where}: ${last} is not ${real.limit}`,
            )
          }
        }
      }
  assert.ok(seen.rule > 200 && seen.silent > 50, JSON.stringify(seen))
})
test('a question that does not fit the new place is not solved by chance', () => {
  // How close x must be is a question where both f and g have a limit. At 0, ln(x) · x has none.
  open('laws')
  pick('product')
  type('#fx', 'ln(x)')
  type('#gx', 'x')
  assert.match($('#ask').textContent, /^How close must x be/)
  type('#x0', '0')
  assert.ok(!solved(), $('#ask').textContent)
  assert.doesNotMatch($('#ask').textContent, /close enough/)
})
test('every question can be solved, and none is solved before', () => {
  const heard = new Set()
  for (const example of examples)
    for (const rule of [null, ...names])
      for (let i = 0; i < (rule ? 2 : 6); i++) {
        open('laws')
        choose(example)
        if (rule) pick(rule)
        for (let k = 0; k < i; k++) $('#another').onclick()
        const question = $('#ask').textContent,
          where = `${example}, ${s.rule}: "${question}"`
        assert.ok(!solved(), where + ' is solved before')
        assert.ok(question.length < 90, where)
        heard.add(question)
        $('#show-me').onclick()
        assert.ok(solved(), where + ' cannot be solved')
        // Only "You got it!" has an exclamation mark.
        assert.ok(!$('#ask').textContent.includes('!'), where)
        check(where)
        $('#another').onclick()
        assert.ok(!solved(), `after ${where}, "${$('#ask').textContent}" is solved before`)
      }
  assert.ok(heard.size > 40, 'only ' + heard.size + ' questions')
  // Whatever people type, there is always a question.
  for (const text of ['1/x', '√(−1 − x²)', 'tan(x)', '1000x²', '0', 'k·x'])
    for (const g of ['x + 1', '0', 'ln(−x)'])
      for (const rule of names)
        for (const x0 of [0, -1.01, 1.57]) {
          const where = `${text}, ${g}, ${rule} at ${x0}`
          open('laws', { text, g, rule, x0, own: true })
          check(where)
          $('#show-me').onclick()
          assert.ok(solved(), `${where}: "${$('#ask').textContent}" cannot be solved`)
          check(where + ', solved')
        }
})
test('people can guess first, and every answer says why', () => {
  const guess = (i) => $('#chips').onclick({ target: { closest: () => ({ dataset: { i } }) } }),
    labels = () => [...$('#chips').innerHTML.matchAll(/data-i="\d">(.*?)</g)].map(([, label]) => label)
  for (const example of examples) {
    open('laws')
    choose(example)
    assert.equal($('#ask-label').textContent, 'Guess first', example)
    const all = labels()
    assert.ok(all.length > 2 && all.length < 5 && new Set(all).size === all.length, example)
    let good = 0
    all.forEach((label, i) => {
      open('laws')
      choose(example)
      guess(i)
      const why = $('#ask').textContent
      assert.ok(why.length < 112 && !why.includes('!'), `${example}, ${label}: ${why}`)
      // The film has shown why, and the paper has the guess.
      assert.equal(s.t, 12.4)
      check(`${example}, guess ${label}`)
      if (solved()) {
        good++
        // The last cell of the table has the same answer.
        assert.equal(label, cells().at(-1)[2], example)
      } else assert.equal($('#ask-label').textContent, 'Not quite')
      // Every calculation in an answer is right.
      for (const [, sum, result] of why.matchAll(
        /((?:[−\d./()²³⁴⁵]+[ \u00a0][+−·÷][ \u00a0])*[−\d./()²³⁴⁵]+)[ \u00a0]=[ \u00a0]([−\d./]*\d)/g,
      ))
        assert.equal(
          compile(read(sum).tree)(0),
          compile(read(result).tree)(0),
          `${example}, ${label}: ${why}`,
        )
      $('#show-me').onclick()
      assert.ok(!solved() && s.t === 0, example)
    })
    assert.equal(good, 1, example + ' has one right answer')
  }
  // A guess can be a large number, too: 4⁵ = 1024. But nobody has to work out 25⁵.
  open('laws', { text: 'x', rule: 'power', power: 5, x0: 4, own: true })
  guess(labels().indexOf('1024'))
  assert.ok(solved())
  check('4⁵')
  open('laws', { text: 'x', rule: 'power', power: 5, x0: 25, own: true })
  assert.ok($('#chips').hidden)
  // Typed functions get answers as well, as long as somebody can find them.
  for (const [text, g, rule, x0, wanted] of [
    ['x²', '2x', 'product', 3, '54'],
    ['x', 'x + 2', 'quotient', 1, '1/3'],
    ['1/x', 'x', 'product', 0, '1'],
    ['1/x', '1/x', 'sum', 0, 'no limit'],
    ['1/x²', '1/x²', 'sum', 0, '∞'],
    ['e^x', 'x', 'sum', 0, '1'],
    ['e^x', 'x', 'sum', 1, null],
  ]) {
    open('laws', { text, g, rule, x0, own: true })
    const where = `${text}, ${g}, ${rule}`
    assert.equal($('#chips').hidden, !wanted, where)
    if (!wanted) continue
    const i = labels().indexOf(wanted)
    assert.ok(i >= 0, `${where}: ${labels()}`)
    guess(i)
    assert.ok(solved(), where)
    check(where)
  }
  // Questions lead from one example to the next one, even if an answer has changed g.
  open('laws')
  const waiting = new Set([...laws, ...lawless]),
    asked = []
  for (let i = 0; i < 40; i++) {
    for (const example of waiting)
      if (['text', 'g', 'rule'].every((key) => !(key in example) || example[key] === s[key]))
        waiting.delete(example)
    asked.push(`${s.text}, ${s.g}: ${$('#ask').textContent}`)
    $('#show-me').onclick()
    $('#chips').hidden ? $('#another').onclick() : $('#show-me').onclick()
  }
  assert.deepEqual([...waiting], [])
  // Nobody hears the same question twice before all of them have had their turn.
  const again = asked.findIndex((question, i) => asked.indexOf(question) < i)
  assert.ok(again > 20, `"${asked[again]}" comes back after ${again} questions`)
  // A typed function stays.
  open('laws')
  type('#gx', 'x³')
  for (let i = 0; i < 6; i++) $('#another').onclick()
  assert.equal(s.g, 'x³')
})
test('the answers and the captions fit every n, every k and every pair', () => {
  const guess = (i) => $('#chips').onclick({ target: { closest: () => ({ dataset: { i } }) } }),
    labels = () => [...$('#chips').innerHTML.matchAll(/data-i="\d">(.*?)</g)].map(([, label]) => label),
    // A calculation stays on one line, with spaces that do not break.
    says = (label) => (guess(labels().indexOf(label)), $('#ask').textContent.replaceAll('\u00a0', ' '))
  // 3³ is 3 · 3 · 3, and not 3 times 3. (−2)³ has brackets.
  for (const [text, x0, power, wrong, says_] of [
    ['x', 3, 3, '9', 'That is 3 · 3. But 3³ is 3 · 3 · 3.'],
    ['x', 2, 4, '8', 'That is 2 · 4. But 2⁴ is 2 · 2 · 2 · 2.'],
    ['x − 4', 2, 3, '−6', 'That is −2 · 3. But (−2)³ is (−2) · (−2) · (−2).'],
  ]) {
    open('laws', { text, rule: 'power', power, x0, own: true })
    assert.equal(says(wrong), says_, `${text}, n = ${power}`)
  }
  // A negative number after a sign has brackets, as in 3 · (−1) and 1 − (−3).
  for (const [rule, text, g, x0, wrong, says_] of [
    [
      'sum',
      'x',
      'x − 4',
      3,
      '−3',
      'That is 3 · (−1). But one bar stands on top of the other one, so add them.',
    ],
    ['difference', 'x', 'x − 4', 3, '−4', 'That is g − f. The order counts: 3 − (−1).'],
    ['product', 'x', 'x − 4', 3, '2', 'That adds the sides. The area is one side times the other: 3 · (−1).'],
    [
      'quotient',
      'x + 1',
      'x − 5',
      3,
      '−8',
      'That is f · g. But here, f is the area and g is its base: 4 ÷ (−2).',
    ],
  ]) {
    open('laws', { text, g, rule, x0, own: true })
    assert.equal(says(wrong), says_, `${text} ${rule} ${g}`)
  }
  // The same in the answers to the other questions: the base of a power, and the g of a sum.
  open('laws', { text: 'x − 4', rule: 'power', x0: 2, own: true })
  while (!/^For which n/.test($('#ask').textContent)) $('#another').onclick()
  $('#show-me').onclick()
  assert.equal($('#ask').textContent, 'For n = 4: (−2)⁴ = 16.')
  open('laws', { text: 'x² + 3', g: 'x', rule: 'sum', x0: 3, own: true })
  while (!/^Change g/.test($('#ask').textContent)) $('#another').onclick()
  $('#show-me').onclick()
  assert.equal(
    $('#ask').textContent.replaceAll('\u00a0', ' '),
    '12 + (−2) = 10. Many other functions work as well.',
  )
  // The base of f³ is f², and the base of f² is f again.
  open('laws', { text: 'x', rule: 'power', power: 3, x0: 3, own: true })
  film(0.1)
  assert.equal(words('#state'), 'f high, and f² for the base: the area is f³')
  open('laws', { text: 'x', rule: 'power', power: 2, x0: 3, own: true })
  film(0.1)
  assert.equal(words('#state'), 'f high, and f again for the base: the area is f²')
  // Every height is multiplied by k, however k looks.
  for (const [k, wrong, says_] of [
    [-2, '2', 'That adds −2. But every height is multiplied by −2.'],
    [0.5, '4.5', 'That adds 0.5. But every height is multiplied by 0.5.'],
    [3, '7', 'That adds 3. But every height is multiplied by 3.'],
  ]) {
    open('laws', { text: 'x²', rule: 'times', k, x0: 2, own: true })
    assert.equal(says(wrong), says_, `k = ${k}`)
  }
  // The base of a quotient does not head for 0, and a quotient of two zeros can be any number.
  open('laws', { text: 'x', g: 'x + 1', rule: 'quotient', x0: 2, own: true })
  film(1)
  assert.equal(
    words('#state'),
    'Area and base settle, and the base does not head for 0. So the height settles',
  )
  open('laws', { rule: 'quotient', text: 'x²', g: 'x', x0: 0, own: true })
  $('#another').onclick()
  while (!/^Both head for 0\./.test($('#ask').textContent)) $('#another').onclick()
  $('#show-me').onclick()
  assert.equal(
    $('#ask').textContent.replaceAll('\u00a0', ' '),
    'A quotient of two things that head for 0 can head for any number. Here, f shrinks just as fast as 5 · g.',
  )
  // A sum or a difference with exactly one limit has none. A product or a quotient says nothing.
  for (const [rule, text, g, state] of [
    ['sum', 'x', 'sin(1/x)', 'f has a limit and g has none. So f + g has none: otherwise g would have one'],
    [
      'difference',
      'x',
      'cos(1/x)',
      'f has a limit and g has none. So f − g has none: otherwise g would have one',
    ],
    [
      'difference',
      'sin(1/x)',
      'x',
      'g has a limit and f has none. So f − g has none: otherwise f would have one',
    ],
    ['product', 'x', 'sin(1/x)', 'g has no limit at 0, so the rule says nothing. Here, f · g heads for 0'],
    [
      'quotient',
      'sin(1/x)',
      'x + 2',
      'f has no limit at 0, so the rule says nothing. Here, f ÷ g never settles',
    ],
    // Without a limit on both sides, nothing follows.
    [
      'sum',
      '1/x',
      '1/x',
      'f has no limit at 0, so the rule says nothing. Here, f + g runs away on both sides',
    ],
    // The same function twice: the difference is 0 wherever there is a height.
    ['difference', '1/x²', '1/x²', 'f has no limit at 0, so the rule says nothing. Here, f − g heads for 0'],
    // Different formulas for the same numbers: the computer cannot tell, and says that plainly.
    [
      'difference',
      '1/x²',
      '(1/x)²',
      'f has no limit at 0, so the rule says nothing. Here, the numbers do not tell where f − g is heading',
    ],
  ]) {
    open('laws', { text, g, rule, x0: 0, own: true })
    film(1)
    assert.equal(words('#state'), state, `${text} ${rule} ${g}`)
    check(`${text} ${rule} ${g}`)
  }
})
test('the gap that is left has a lens, and 0 ÷ 0 has a scale of its own', () => {
  const badge = (text) => /^× \d+$/.test(text),
    seen = (example, share) => {
      open('laws')
      choose(example)
      written.length = 0
      film(share)
      return [...written]
    }
  // A rule with an answer: the lens comes in when the gap is only a few pixels, and goes out at the end.
  for (const example of ['laws 0', 'laws 1', 'laws 2', 'laws 3', 'laws 4', 'laws 5']) {
    assert.ok(!seen(example, 0.2).includes('gap'), example)
    const late = seen(example, 0.8)
    assert.ok(late.includes('gap') && late.some(badge), `${example}: no lens`)
    assert.ok(!seen(example, 1).includes('gap'), example)
  }
  // The rules that say nothing have no gap. 0 ÷ 0 has an area and a base that are shown larger.
  for (const example of ['lawless 6', 'lawless 7', 'lawless 5'])
    assert.ok(!seen(example, 0.8).includes('gap'), example)
  for (const example of ['lawless 0', 'lawless 1', 'lawless 2', 'lawless 3', 'lawless 4']) {
    const late = seen(example, 0.8)
    assert.ok(late.some(badge) && !late.includes('gap'), `${example}: no scale for the area`)
    assert.ok(!seen(example, 0.1).some(badge), example)
  }
  // The bars of a result that has no room on a phone: nothing is added.
  open('laws')
  size(360, 640)
  written.length = 0
  film(0.8)
  assert.ok(!written.includes('gap'))
})
test('long numbers stay on the paper', () => {
  const wide = ({ text, font }) => text.length * 0.56 * parseFloat(/(\d+(\.\d+)?)px/.exec(font)[1])
  for (const rule of ['product', 'quotient', 'sum', 'power']) {
    open('laws', {
      text: '(x³ − 8)/(x − 2) + sin(x)/x',
      g: 'e^(−x²) + 3x + 1/(x − 2)',
      rule,
      x0: 2,
      own: true,
    })
    size(639, 498)
    for (const share of [0.5, 0.8, 1]) {
      placed.length = 0
      film(share)
      for (const item of placed) {
        const w = wide(item),
          left = item.align === 'left' ? item.x : item.align === 'right' ? item.x - w : item.x - w / 2
        assert.ok(left + w <= 639, `${rule} at ${share}: "${item.text}" ends at ${Math.round(left + w)}`)
      }
    }
  }
})
test('people can type every number and both functions', () => {
  open('laws')
  for (const [id, text, key, value] of [
    ['#x0', '1/2', 'x0', 0.5],
    ['#x0', '−3', 'x0', -3],
    ['#gx', '1 − x', 'g', '1 − x'],
    ['#fx', 'sin(x)', 'text', 'sin(x)'],
    ['#x', '-2.9', 'h', 0.1],
    ['#x', '-3.05', 'h', 0.05],
  ]) {
    type(id, text)
    assert.equal(s[key], value, `${id}: ${text}`)
    assert.ok(!$(id)['aria-invalid'] || $(id)['aria-invalid'] === 'false', id)
    check(`${id}: ${text}`)
  }
  assert.equal(s.side, -1)
  // Some numbers make no sense there. Everything stays as it was.
  for (const [id, text, refusal] of [
    ['#x', '-3', 'x comes close to −3, but it never is −3.'],
    ['#x', '-3.0000001', 'Closer than 0.000001 is too close to see.'],
    ['#x', '2', 'Stay on the paper: at most 2.2 away from −3.'],
    ['#gx', 'x +', null],
    ['#x0', 'abc', null],
  ]) {
    const before = JSON.stringify(s)
    type(id, text)
    assert.equal(JSON.stringify(s), before, `${id}: ${text}`)
    assert.equal($(id)['aria-invalid'], true, `${id}: ${text}`)
    $(id).onkeydown({ key: 'Enter' })
    if (refusal) assert.equal($('#oops').textContent, refusal)
    $(id).onblur()
  }
  pick('power')
  type('#power-text', '2.5')
  assert.equal(s.power, 2)
  type('#power-text', '5')
  assert.equal(s.power, 5)
  // 1 · f would only be f again.
  pick('times')
  assert.equal(s.k, 3)
  type('#times-text', '-1.5')
  pick('sum')
  pick('times')
  assert.equal(s.k, -1.5)
  // At the end of a curve, x can only come from one side.
  open('laws', { text: '√x', g: 'x', rule: 'product', x0: 0, own: true })
  type('#x', '-0.1')
  assert.equal($('#x')['aria-invalid'], true)
  type('#x', '0.1')
  assert.equal(s.h, 0.1)
  check('√x')
})
test('the note about a mistake in f does not cover g while somebody types there', async () => {
  open('laws')
  type('#fx', 'sinn(x) +')
  $('#fx').onkeydown({ key: 'Enter' })
  assert.equal($('#oops').hidden, false)
  type('#gx', 'x + 2')
  assert.equal($('#oops').hidden, true)
  assert.equal(s.g, 'x + 2')
  // When g is left, the mistake in f is still there, and so is the note.
  $('#gx').blur()
  await new Promise((done) => setTimeout(done, 30))
  assert.equal($('#oops').hidden, false)
  assert.equal($('#oops').textContent, 'What is sinn? Did you mean sin(x)?')
})
test('hands and arrow keys move x and the place', () => {
  open('laws')
  const [f, g, result, place] = handles
  // All points move x, so the keyboard only stops at one of them.
  assert.deepEqual(
    handles.map((handle) => handle.tabIndex),
    [-1, -1, 0, 0],
  )
  assert.deepEqual(
    handles.map((handle) => handle['aria-label']),
    ['Point on f', 'Point on g', 'Point on the result', 'Place x₀'],
  )
  for (const point of [f, g, result]) {
    const { h } = s
    press(point, 'ArrowRight')
    assert.ok(s.h < h, 'x comes closer')
    check('a point')
  }
  press(place, 'ArrowRight')
  assert.equal(s.x0, 2.1)
  check('the place')
  // Without g, there is no point on it.
  pick('power')
  assert.ok(g.hidden && !f.hidden && !result.hidden)
})
test('the film plays by itself, and a hand can stop it', () => {
  calm.matches = false
  for (const example of ['laws 0', 'laws 3', 'laws 4', 'laws 5', 'lawless 0', 'lawless 7']) {
    open('laws')
    wait(1000)
    choose(example)
    wait(3000)
    assert.equal(frames.size, 0, example + ' does not come to rest')
    $('#play').onclick()
    wait(400)
    assert.ok(s.t > 0.3 && s.t < 0.5, example + ' has not started')
    wait(20000)
    assert.equal($('#play span').textContent, 'Play again', example)
    assert.equal(frames.size, 0, example + ' does not come to rest')
    check(example)
    $('#rewind').onclick()
    $('#play').onclick()
    wait(4600)
    assert.ok(s.t > 4.4, example)
    press(
      handles.find((handle) => !handle.hidden),
      'ArrowRight',
    )
    assert.equal(s.t, 0, example + ' does not stop')
    wait(2000)
    assert.equal(s.t, 0, example + ' starts again')
    check(example)
  }
  // One rule turns into another one, and nothing on the way is wrong.
  open('laws')
  for (const rule of [...names, ...names.toReversed()]) {
    pick(rule)
    for (let i = 0; i < 20; i++) {
      wait(40)
      check('on the way to ' + rule)
    }
  }
  calm.matches = true
})
test('the program has the same functions and the same place', () => {
  for (const [changes, ...lines] of [
    [{ x0: 2 }, 'f = x**2', 'g = x + 1', 'result = f + g', 'x0 = 2 '],
    [{ rule: 'quotient' }, 'result = f / g'],
    [{ rule: 'difference' }, 'result = f - g'],
    [{ rule: 'product' }, 'result = f * g'],
    [{ rule: 'power', power: 3 }, 'result = f ** 3'],
    [{ rule: 'times', k: 2.5 }, 'k = 2.5', 'result = k * f'],
    [{ text: 'a·x', g: 'b + k·x', a: 2, k: 3 }, 'a, b, k = 2, 1, 3', 'f = a*x', 'g = b + k*x'],
    [{ text: '√x', x0: 0 }, 'found = sp.limit(part, x, x0, "+")'],
    [{ x0: Math.PI / 2 }, 'x0 = sp.pi/2 '],
    // Waves that never settle are no limit, even if both sides show the same waves.
    [{ text: 'sin(1/x)', x0: 0 }, 'isinstance(found, sp.AccumBounds)', 'no limit, it swings between'],
    // Without a height, there is no row and no limit.
    [{ text: 'ln(x)', x0: 1 }, 'for h in [0.1, 0.01, 0.001]:'],
    [{ g: '0', rule: 'quotient' }, 'print("f / g has no heights next to x0'],
  ]) {
    open('laws', { text: 'x²', ...changes, own: true })
    const code = lawsCode(s)
    for (const line of lines) assert.ok(code.includes(line), `${line} is missing in\n${code}`)
    // k · f and fⁿ have no g.
    assert.equal(/^g = /m.test(code), !['times', 'power'].includes(s.rule))
  }
})
