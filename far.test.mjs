// The second part of the Limits lesson without a browser: x walks away without end
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { lies, grows, swings, tuned } from './samples.mjs'
import {
  $,
  s,
  handles,
  frames,
  calm,
  table,
  ways,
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

const { start } = await import('./near.js'),
  { openFar, drawFar, farOf, farCode, spots } = await import('./far.js'),
  { percent } = await import('./lanes.js'),
  { ribbonShare, wavesAt } = await import('./swings.js'),
  paper = await import('./paper.js'),
  { ticks, grouped } = paper,
  reachings = await import('./reach.mjs'),
  { far: guesses } = await import('./guesses.mjs'),
  { read, compile } = await import('./functions.mjs')
lesson(start, { far: [openFar, drawFar] })
const examples = Object.entries({ lies, grows, swings, tuned }).flatMap(([group, list]) =>
    list.map((_, i) => `${group} ${i}`),
  ),
  // The table as text. A row is empty until x has come that far.
  cells = () =>
    table().map((row) => row.children.slice(1).map((cell) => cell.innerHTML.replace(/<.*?>/g, ''))),
  // The ends: the first button is x → ∞.
  turn = (way) => ways()[way > 0 ? 0 : 1].onclick(),
  // The number that a text of the page spells: −1,234 and 0.155 and 3.7·10⁻⁴⁴ and 10⁶
  numeric = (text) => {
    const [, sign, head = '1', power] =
      /^(-?)(?:(\d[\d.]*)·)?10([⁻⁰¹²³⁴⁵⁶⁷⁸⁹]+)$/.exec(text.replace(/,/g, '').replace('−', '-')) ?? []
    return power
      ? +(sign + head + 'e' + [...power].map((c) => (c === '⁻' ? '-' : '⁰¹²³⁴⁵⁶⁷⁸⁹'.indexOf(c))).join(''))
      : +text.replace(/,/g, '').replace('−', '-')
  }

test('every moment of every film can be drawn, in both directions and with both lanes', () => {
  for (const example of examples)
    for (const mode of [{}, { beyond: false, lane: 'terms' }, { lane: 'race' }])
      for (const way of [1, -1]) {
        open('far', mode)
        choose(example)
        if (s.way !== way) turn(way)
        const where = [example, JSON.stringify(mode), way].join(' ')
        check(where)
        for (let i = 0; i <= 48; i++) {
          film(i / 48)
          check(`${where} at ${i}/48`)
          // The words below the drawing are short, and they use no dash.
          const state = words('#state')
          assert.ok(state.length <= 60 && !state.includes('—'), `${where} at ${i}/48: "${state}"`)
        }
        film(0)
        // And all other places
        for (const x of [1, 3, 10, 250, 1000, 31.6, 1e4, 1e6, 1e12, 1e15]) {
          type('#far-text', String(way * x))
          check(`${where} at ${way * x}`)
        }
      }
})
test('a typed function never breaks a picture', () => {
  for (const text of [
    '1/x',
    'x',
    '5',
    '0',
    'e^(−x)',
    'x·sin(x)',
    'tan(x)',
    '1/sin(x)',
    'ln(sin(x))',
    '√x',
    'x^x',
    '2^x',
    'x²·e^(−x)',
    'atan(x)',
    '|x|',
    'sin(x²)',
    'ln(ln(x))',
    '1/ln(x)',
    'x^0.001',
    'e^(x²)',
    'x/(x − 100)',
    'cos(x)/x',
    '(x + 1)^(1/x)',
    'step(x − 5)',
    'x − √(x² + 1)',
  ])
    for (const way of [1, -1])
      for (const lane of ['', 'terms', 'race']) {
        open('far', { text, own: true, way, lane })
        const where = `${text} ${way} ${lane}`
        for (let i = 0; i <= 12; i++) {
          film(i / 12)
          check(`${where} at ${i}/12`)
          assert.ok(words('#state').length <= 60, `${where}: ${words('#state')}`)
        }
        for (const x of [1, 77, 1e5, 1e15]) {
          type('#far-text', String(way * x))
          check(`${where} at ${way * x}`)
        }
      }
})
test('the page says what a textbook says', () => {
  for (const [example, way, answer, state] of [
    ['lies 0', 1, '= 3', 'The curve lies down on y = 3, its asymptote'],
    ['lies 0', -1, '= 3', 'The curve lies down on y = 3, its asymptote'],
    ['lies 1', 1, '= 0', 'The curve lies down on y = 0, its asymptote'],
    ['lies 2', 1, '= 1', 'The curve lies down on y = 1, its asymptote'],
    ['lies 3', -1, '= −1', 'The curve lies down on y = −1, its asymptote'],
    ['lies 4', 1, '= 1/2 = 0.5', 'The curve lies down on y = 1/2, its asymptote'],
    ['lies 4', -1, '= ∞', 'No flat line, but the curve follows y = −2x − 1/2'],
    ['lies 5', 1, '= e ≈ 2.7183', 'The curve lies down on y = e, its asymptote'],
    ['lies 6', 1, '= 0', 'The curve lies down on y = 0, its asymptote'],
    ['lies 6', -1, '= ∞', 'The heights grow without end. No number is the limit'],
    ['grows 0', 1, '= ∞', 'No flat line, but the curve follows y = x − 1'],
    ['grows 0', -1, '= −∞', 'No flat line, but the curve follows y = x − 1'],
    ['grows 1', -1, '= −∞', 'No flat line, but the curve follows y = x'],
    ['grows 2', 1, '= ∞', 'The heights grow without end. No number is the limit'],
    ['grows 2', -1, '= 0', 'The curve lies down on y = 0, its asymptote'],
    ['grows 3', 1, '= ∞', 'The heights grow without end. No number is the limit'],
    ['grows 3', -1, 'does not exist', 'f has no heights on this side'],
    ['swings 0', 1, 'does not exist', 'The heights never settle, so there is no limit'],
    ['swings 1', 1, '= 0', 'The curve lies down on y = 0, its asymptote'],
    ['tuned 0', 1, '= 3/2 = 1.5', 'The curve lies down on y = 3/2, its asymptote'],
    ['tuned 1', 1, '= 4', 'The curve lies down on y = 4, its asymptote'],
    ['tuned 1', -1, '= 0', 'The curve lies down on y = 0, its asymptote'],
  ]) {
    open('far')
    choose(example)
    if (s.way !== way) turn(way)
    const sign = way > 0 ? '∞' : '−∞'
    // First, the page only asks, unless there is nothing to ask.
    if (answer !== 'does not exist') {
      assert.match(words('#numbers'), /= \?$/, example)
      assert.match(words('#state'), /But what happens beyond it\?$/, example)
    }
    type('#far-text', String(way * 1000))
    assert.ok(words('#numbers').endsWith(`x → ${sign} f(x) ${answer}`), `${example}: ${words('#numbers')}`)
    assert.equal(words('#state'), state, example)
    // The film says the same, and then it ends with words of its own.
    open('far')
    choose(example)
    if (s.way !== way) turn(way)
    const said = []
    for (let k = 60; k <= 100; k++) {
      film(k / 100)
      said.push(words('#state'))
    }
    assert.ok(said.includes(state), `${example}: the film does not say "${state}"`)
    film(1)
    assert.ok(words('#numbers').endsWith(`x → ${sign} f(x) ${answer}`), `${example}: ${words('#numbers')}`)
    assert.match(
      words('#state'),
      /^Nobody gets to −?∞, (but|and) beyond x |^f has no heights|^The numbers do not tell/,
      example,
    )
  }
  // Both ends of x/√(x² + 1) are known, and the code agrees.
  open('far')
  choose('lies 2')
  assert.equal(farOf(s, 1).value, 1)
  assert.equal(farOf(s, -1).value, -1)
  // Without values on one side, there is no film.
  choose('grows 3')
  turn(-1)
  assert.equal($('#play').disabled, true)
  turn(1)
  assert.equal($('#play').disabled, false)
})
test('the table fills up on the way to the limit', () => {
  open('far')
  assert.deepEqual(cells(), [
    ['3.378947', ''],
    ['', ''],
    ['', ''],
    ['', ''],
    ['', ''],
  ])
  // The third column comes with the answer: how far each height is from the limit.
  type('#far-text', '1000')
  assert.deepEqual(cells(), [
    ['3.378947', '0.379'],
    ['3.021611', '0.0216'],
    ['3.002016', '0.00202'],
    ['', ''],
    ['3', '0'],
  ])
  assert.equal(words('#third'), 'Gap')
  // Its buttons set x.
  table()[2].button.onclick()
  assert.equal(s.far, 1000)
  table()[0].button.onclick()
  assert.equal(s.far, 10)
  assert.equal(cells().filter(([height]) => height).length, 1)
  // No end: how many times higher than the row above
  choose('grows 0')
  type('#far-text', '10000')
  assert.deepEqual(
    cells().map(([, more]) => more),
    ['', '× 10.9', '× 10.1', '× 10', ''],
  )
  assert.deepEqual(cells().at(-1), ['∞', ''])
  assert.equal(words('#third'), 'Growth')
  // Waves have no third column.
  choose('swings 0')
  type('#far-text', '10000')
  assert.deepEqual(
    cells().map(([, more]) => more),
    ['', '', '', '', ''],
  )
  assert.equal(words('#third'), 'More')
  assert.deepEqual(cells().at(-1), ['no limit', ''])
  // The left end has its own signs.
  choose('lies 3')
  assert.equal(table()[1].button.textContent, '−100')
  assert.equal(table().at(-1).button.textContent, '→ −∞')
  // In the film, too, no row comes before its place.
  open('far')
  for (const [share, rows] of [
    [0, 1],
    [0.09, 1],
    [0.27, 2],
    [0.49, 3],
    [0.72, 4],
    [1, 4],
  ]) {
    film(share)
    assert.equal(cells().filter(([height], i) => i < 4 && height).length, rows, 'at ' + share)
  }
  // An example starts at x = 10 again.
  type('#far-text', '5000')
  choose('lies 1')
  assert.equal(s.far, 10)
})
test('every question can be solved, and none is solved before', () => {
  const heard = new Set()
  for (const example of examples)
    for (let i = 0; i < 8; i++) {
      open('far')
      choose(example)
      for (let k = 0; k < i; k++) $('#another').onclick()
      const question = $('#ask').textContent
      assert.ok(!solved(), `${example}: "${question}" is solved before`)
      heard.add(question.replace(/[−\d.,]+/g, 'N'))
      $('#show-me').onclick()
      assert.ok(solved(), `${example}: "${question}" cannot be solved`)
      check(example + ', ' + question)
      assert.ok(!$('#ask').textContent.includes('—'), question)
      $('#another').onclick()
      assert.ok(!solved(), `${example}: after "${question}", "${$('#ask').textContent}" is solved before`)
    }
  assert.ok(heard.size >= 8, 'only ' + heard.size + ' questions: ' + [...heard].join(' | '))
  // The questions that the brief asks for are there.
  for (const part of ['within N', 'Switch to', 'Terms', 'Race', 'crosses', 'y = N'])
    assert.ok(
      [...heard].some((question) => question.includes(part)),
      part,
    )
})
test('questions give true answers', () => {
  const text = (example, count) => {
    open('far')
    choose(example)
    for (let k = 0; k < count; k++) $('#another').onclick()
    $('#show-me').onclick()
    return words('#ask')
  }
  // chips, 0.01, the other end, terms, race, crossing, y = 5
  assert.match(text('lies 0', 1), /^Beyond x = 208, every height is within 0.01 of 3\./)
  assert.match(text('lies 0', 2), /^Yes: y = 3 at both ends\./)
  assert.match(
    text('lies 0', 3),
    /^3x² makes up 99.93 % of the top, and x² makes up 99.9995 % of the bottom\./,
  )
  assert.match(text('lies 0', 4), /^eˣ is about 10⁴³, then 2ˣ about 10³⁰, and x¹⁰ about 10²⁰\./)
  assert.match(text('lies 0', 5), /^At x = −8 the curve crosses its asymptote\./)
  assert.match(text('lies 0', 6), /^Yes: its heights come as close to 5/)
  assert.equal(s.text, '5x/(x + 1)')
  assert.match(text('lies 2', 1), /^No: y = 1 on the right, but y = −1 on the left\./)
  // The crossing is where the curve really is on its line.
  open('far')
  assert.ok(Math.abs(compile(read(s.text).tree)(-8) - 3) < 1e-12)
})
test('people can guess first, and every answer says why', () => {
  const pick = (i) => $('#chips').onclick({ target: { closest: () => ({ dataset: { i } }) } }),
    labels = () => [...$('#chips').innerHTML.matchAll(/data-i="\d">(.*?)</g)].map(([, label]) => label),
    numbers = new Set()
  for (const example of examples) {
    open('far')
    choose(example)
    assert.equal($('#ask-label').textContent, 'Guess first', example)
    assert.match($('#ask').textContent, /^As x → −?∞, what does f\(x\) head for\?$/)
    const found = farOf(s),
      right = {
        up: '∞',
        down: '−∞',
        wiggles: 'no limit',
      }[found.kind],
      all = labels(),
      f = compile(read(s.text).tree, s)
    assert.ok(all.length > 2 && all.length < 5 && new Set(all).size === all.length, example)
    let good = 0
    all.forEach((label, i) => {
      open('far')
      choose(example)
      pick(i)
      const why = $('#ask').textContent
      assert.ok(why.length < 112, `${example}, ${label}: ${why.length} letters`)
      assert.ok(!why.includes('—'), why)
      // The film has shown why, and the paper has the guess.
      assert.equal($('#progress').value, 1000)
      check(`${example}, guess ${label}`)
      if (solved()) {
        good++
        if (right) assert.equal(label, right, example)
        else {
          const value = compile(read(label).tree)(0)
          assert.ok(Math.abs(value - found.value) < 1e-9, `${example}: ${label} is not ${found.value}`)
        }
      } else assert.equal($('#ask-label').textContent, 'Not quite')
      // Every height in an answer is right.
      for (const [, x, y] of why.matchAll(/at x\s=\s(−?[\d,.]+) the height is (−?[\d,.]*\d)/gi)) {
        const [place, height] = [x, y].map((n) => +n.replace('−', '-').replaceAll(',', '')),
          digits = y.split('.')[1]?.length ?? 0
        assert.ok(
          Math.abs(f(place) - height) <= 0.5001 * 10 ** -digits,
          `${example}, ${label}: f(${x}) is ${f(place)}, not ${y}`,
        )
        numbers.add(example + x)
      }
      // Another answer can follow, and the next question as well.
      pick((i + 1) % all.length)
      assert.notEqual($('#ask').textContent, why, example)
      $('#show-me').onclick()
      assert.ok(!solved() && s.t === 0, example)
    })
    assert.equal(good, 1, example + ' has one right answer')
  }
  assert.ok(numbers.size > 12, 'only ' + numbers.size + ' heights')
  // A function that somebody has typed gets answers as well.
  for (const [text, way, wanted, chips] of [
    ['(x² − 4)/(x² + 4)', 1, '1', ['0', '1', '∞', 'no limit']],
    ['2x/(x + 1)', -1, '2', ['0', '2', '∞', 'no limit']],
    ['5/x', 1, '0', ['1', '0', '∞', 'no limit']],
    ['x³ − x', 1, '∞', ['0', '∞', '−∞']],
    ['−x²', 1, '−∞', ['0', '∞', '−∞']],
    ['cos(x)', 1, 'no limit', ['0', 'no limit']],
    ['atan(x)', 1, 'π/2', ['0', 'π/2', '∞', 'no limit']],
    // Nobody can guess 0.1414.
    ['√2/10 + 1/x', 1, null, []],
  ]) {
    open('far')
    type('#fx', text)
    if (s.way !== way) turn(way)
    assert.equal($('#chips').hidden, !wanted, text)
    if (!wanted) continue
    assert.deepEqual(labels().toSorted(), chips.toSorted(), text)
    labels().forEach((label, i) => {
      open('far', { text, way, own: true })
      pick(i)
      assert.equal(solved(), label === wanted, `${text}: ${label}`)
      check(`${text}, guess ${label}`)
    })
  }
  // Questions lead from one example to the next one, but a typed function stays.
  open('far')
  const seen = new Set()
  for (let i = 0; i < 80; i++) {
    // Typing a function of your own ends the walk through the examples.
    if (!$('#ask').textContent.startsWith('Type a function')) $('#show-me').onclick()
    if (!$('#chips').hidden) $('#show-me').onclick()
    else $('#another').onclick()
    seen.add(s.text + s.way)
  }
  assert.equal(seen.size, examples.length + 1, 'every example, and then the one that was typed')
  type('#fx', 'x³')
  for (let i = 0; i < 8; i++) $('#another').onclick()
  assert.equal(s.text, 'x³')
})
test('people can type a place, and its end comes with it', () => {
  open('far')
  for (const [text, far, way] of [
    ['250', 250, 1],
    ['−500', 500, -1],
    ['-500', 500, -1],
    ['10^6', 1e6, 1],
    ['1e9', 1e9, 1],
    ['10^15', 1e15, 1],
    ['2.5', 2.5, 1],
  ]) {
    type('#far-text', text)
    assert.equal([s.far, s.way].join(), [far, way].join(), text)
    check(text)
  }
  // The field shows what x is, with its sign.
  type('#far-text', '−500')
  $('#far-text').blur()
  assert.equal($('#far-text').value, '−500')
  for (const text of ['0', '0.5', '1e16', '10^20', 'x', '']) {
    open('far')
    type('#far-text', text)
    assert.equal($('#far-text')['aria-invalid'], true, text)
  }
  assert.equal(s.far, 10)
  // The reasons are said.
  open('far')
  type('#far-text', '1e16')
  $('#far-text').onkeydown({ key: 'Enter', preventDefault() {} })
  assert.equal($('#oops').textContent, 'That is too far out. Stay between −10¹⁵ and 10¹⁵.')
  // The other lessons keep their limit.
  assert.equal(typeof farCode, 'function')
  // The slider is a scale of powers of ten.
  open('far')
  $('#far').value = 3
  $('#far').oninput()
  assert.equal(s.far, 1000)
  // A function with a typed place has its limits.
  for (const [text, wanted, back] of [
    ['(3x² + 2x + 1)/(x² − 5)', 3, 3],
    ['(2x + 1)/(x − 1)', 2, 2],
    ['(1 − 1/x)^x', 1 / Math.E, 1 / Math.E],
    ['x·sin(1/x)', 1, 1],
  ]) {
    type('#fx', text)
    assert.ok(Math.abs(farOf(s, 1).value - wanted) < 1e-9, text)
    assert.ok(Math.abs(farOf(s, -1).value - back) < 1e-9, text)
    check(text)
  }
})
test('a hand on the paper moves x, and the film does not jump', () => {
  open('far')
  const grip = handles.find((button) => !button.hidden)
  assert.ok(grip, 'the point can be moved')
  press(grip, 'ArrowRight')
  assert.equal(s.far, 11)
  press(grip, 'ArrowLeft')
  assert.equal(s.far, 10)
  // The film is a pure function of its time: the same place twice is the same picture.
  film(0.4)
  const [x, text] = [s.t, words('#state')]
  film(0.9)
  film(0.4)
  assert.equal(words('#state'), text)
  assert.equal(s.t, x)
})
test('the program asks for the same limit', () => {
  for (const [changes, wanted, extra] of [
    [{}, /^limit = sp\.limit\(f, x, sp\.oo\)$/m, null],
    [{ way: -1, own: true }, /^limit = sp\.limit\(f, x, -sp\.oo\)$/m, null],
    [{ text: 'x²/(x + 1)', own: true }, /sp\.oo\)$/m, /^q = sp\.limit\(f - m \* x, x, sp\.oo\)$/m],
    [{ text: 'sin(x)', own: true }, /sp\.oo\)$/m, /AccumBounds/],
    [{ text: 'ln(x)', way: -1, own: true }, /nothing to find/, null],
  ]) {
    open('far', changes)
    const code = $('#snippet')
      .innerHTML.replace(/<.*?>/g, '')
      .replaceAll('&quot;', '"')
      .replaceAll('&gt;', '>')
      .replaceAll('&lt;', '<')
    assert.match(code, wanted)
    if (extra) assert.match(code, extra)
    assert.equal(code, farCode(s), 'the page shows the program')
  }
})
test('the left end has its own terms, race and distance', () => {
  // Open an example, and go on asking until the question says `part`. Then solve it.
  const ask = (example, way, part) => {
    open('far')
    choose(example)
    if (s.way !== way) turn(way)
    for (let k = 0; k < 10 && !words('#ask').includes(part); k++) $('#another').onclick()
    const question = words('#ask')
    $('#show-me').onclick()
    return [question, words('#ask')]
  }
  // How far out: the minus sign is there, and it is true at that place.
  const [far, said] = ask('lies 0', -1, 'How far out')
  assert.match(far, /^How far out/)
  assert.match(said, /^Beyond x = −192, every height is within 0.01 of 3\./)
  const f = compile(read(s.text).tree)
  assert.ok(Math.abs(f(-192) - 3) < 0.01 && Math.abs(f(192) - 3) < 0.0109)
  // Terms: at the left end, e^(−x) is the term that takes over, not the 1.
  const [, terms] = ask('tuned 1', -1, 'Terms')
  assert.match(terms, /^3e\^\(−x\) makes up more than 99.9999 % of the bottom/)
  const right = ask('tuned 1', 1, 'Terms')[1]
  assert.match(right, /^1 makes up more than 99.9999 % of the bottom/)
  // Race: the runners have the names that they have there, and f is about as big as it is.
  const [, race] = ask('lies 0', -1, 'Race')
  assert.match(
    race,
    /^e⁻ˣ is about 10⁴³, then 2⁻ˣ about 10³⁰, and x¹⁰ about 10²⁰\. At x = −10, x¹⁰ was in front\./,
  )
  assert.match(race, /never keeps up with e⁻ˣ\.$/)
  // f is "Your f" at the start of the sentence, and "your f" in the middle of it.
  for (const [text, wanted] of [
    ['e^(0.8x)', /^eˣ is about 10⁴³, then your f about 10³⁴, and 2ˣ/],
    ['e^(1.5x)', /^Your f is about 10⁶⁵, then eˣ about 10⁴³/],
  ]) {
    open('far', { text, own: true })
    for (let k = 0; k < 10 && !words('#ask').includes('Race'); k++) $('#another').onclick()
    $('#show-me').onclick()
    assert.match(words('#ask'), wanted)
  }
  // The text of the lanes themselves at x = −100
  written.length = 0
  open('far', { lane: 'race', way: -1 })
  type('#far-text', '−100')
  // The raised signs are written as small letters of their own.
  assert.ok(
    written.includes('How big is each one at x = −100?') && written.includes('−x') && written.includes('e'),
  )
  // Both lanes keep the minus sign of x in their rows.
  written.length = 0
  open('far', { lane: 'terms', way: -1 })
  type('#far-text', '−1000')
  assert.ok(written.includes('−1,000') && written.includes('−10'))
})
test('a pole is no crossing, and once means once', () => {
  const crossings = (text) => {
    open('far', { text, own: true })
    for (let k = 0; k < 8; k++) {
      if (/crosses its own line/.test(words('#ask'))) return words('#ask')
      $('#another').onclick()
    }
    return null
  }
  assert.match(crossings('(3x² + 2x + 1)/(x² − 5)'), /y = 3 once/)
  // 1/(x − 7) is never 2 − 2: x = 7 is a pole. And the cube root of −100 is a pole of the second one,
  // while its real crossings are x = 1 and x = 2.
  assert.equal(crossings('1/(x − 7) + 2'), null)
  assert.equal(crossings('1 + (x − 1)(x − 2)/(x³ + 100)'), null)
  assert.equal(crossings('sin(x)/x'), null)
  // One more crossing far out, and it is no longer once.
  assert.equal(crossings('(3x² + 2x + 1)/(x² − 5) + sin(x)/x'), null)
})
test('a height that a computer cannot hold is a power of ten, and never a wrong 0', () => {
  const column = (text, way, x) => {
    open('far', { text, own: true, way })
    type('#far-text', String(way * x))
    return cells()
  }
  // Too small: the population fills its room, but it never reaches it.
  let rows = column('a/(1 + b·e^(−k·x))', -1, 10000)
  assert.deepEqual(
    rows.map(([height]) => height),
    ['0.0000454', '3.7·10⁻⁴⁴', '5.1·10⁻⁴³⁵', '1.1·10⁻⁴³⁴³', '0'],
  )
  assert.ok(
    rows.every(([height, gap], i) => i === 4 || gap === height),
    'the gap of a height near 0 is the height',
  )
  rows = column('a/(1 + b·e^(−k·x))', 1, 10000)
  assert.deepEqual(
    rows.map(([, gap]) => gap),
    ['0.0000454', '&lt; 10⁻¹⁴', '&lt; 10⁻¹⁴', '&lt; 10⁻¹⁴', '0'],
  )
  // Too small for x¹⁰/2ˣ, too large for 3ˣ/2ˣ where a computer says ∞ ÷ finite or NaN.
  assert.equal(column('x^10/2^x', 1, 10000)[3][0], '5·10⁻²⁹⁷¹')
  assert.deepEqual(
    column('3^x/2^x', 1, 10000).map(([height]) => height),
    ['57.66504', '4.1·10¹⁷', '1.2·10¹⁷⁶', '8.2·10¹⁷⁶⁰', '∞'],
  )
  assert.deepEqual(
    column('3^x/2^x', 1, 10000).map(([, more]) => more),
    ['', '× 7.1·10¹⁵', '× 3·10¹⁵⁸', '× 6.6·10¹⁵⁸⁴', ''],
  )
  assert.equal(column('2^x/3^x', 1, 1000)[2][0], '8.1·10⁻¹⁷⁷')
  // Where it cannot be worked out, there is a dash, and never 0 or a size.
  rows = column('x − ln(e^x + 1)', 1, 1000)
  assert.deepEqual(rows[2], ['—', '—'])
  open('far', { text: 'x − ln(e^x + 1)', own: true, far: 500 })
  assert.equal(words('#state'), 'A computer cannot work out f(500). But what happens beyond it?')
  // The sentence before the answer says how big, and it says ≈ for a rounded number.
  open('far', { text: 'e^(−x)', own: true })
  type('#far-text', '1000')
  assert.equal(words('#state'), 'The curve lies down on y = 0, its asymptote')
  open('far', { text: 'x·e^(−x)', own: true, far: 800 })
  assert.equal(words('#state'), 'f(800) ≈ 2.9·10⁻³⁴⁵. But what happens beyond it?')
  open('far')
  assert.equal(words('#state'), 'f(10) ≈ 3.3789. But what happens beyond it?')
  // = only where the number says all of the height. e^(−100) is not 0, and 100·e¹⁰ is not 2202646.5795.
  const first = (text, x, way = 1) => {
    open('far', { text, own: true, way })
    type('#far-text', String(way * x))
    return words('#state').replace(/\. But what happens beyond it\?$/, '')
  }
  assert.equal(first('e^(−x)', 100), 'f(100) ≈ 3.7·10⁻⁴⁴')
  assert.equal(first('x²·e^(−x)', 10, -1), 'f(−10) ≈ 2.20265·10⁶')
  assert.equal(first('x² − 1 + 1/(3x²)', 100), 'f(100) ≈ 9,999')
  assert.equal(first('e^x', 10), 'f(10) ≈ 22,026')
  assert.equal(first('√x', 100), 'f(100) = 10')
  assert.equal(first('x³', 100), 'f(100) = 10⁶')
  assert.equal(first('(3x + 1)/(2x²)', 10), 'f(10) = 0.155')
  assert.equal(first('x²/(x + 1)', 1), 'f(1) = 0.5')
  assert.equal(first('x^10/2^x', 10), 'f(10) ≈ 9.76563·10⁶')
  // Whatever function and place: = is only there where the number that is written is the height itself.
  for (const text of [
    'x²',
    'x³ + 1/3',
    '√x',
    'e^x',
    '1/x',
    'x/7',
    '2^x',
    'ln(x)',
    'x·e^(−x)',
    '(x² + 1)/(x² − 3)',
    '1/x^5',
    'x^10/2^x',
  ])
    for (const x of [1, 2, 3, 7, 10, 50, 100, 123.456, 999]) {
      const sentence = first(text, x)
      if (!/^f\(.*\) [=≈] /.test(sentence)) continue
      const [, sign, number] = /^f\(.*?\) ([=≈]) (.*)$/.exec(sentence),
        height = compile(read(text).tree)(x)
      if (sign === '=') assert.ok(numeric(number) === height, `${text} at ${x}: ${sentence} is ${height}`)
    }
  // The table has the commas of the paper: 9,999, and 1,000 times more.
  rows = column('x − 1', 1, 10000)
  assert.deepEqual(
    rows.map(([height]) => height),
    ['9', '99', '999', '9,999', '∞'],
  )
  rows = column('x³', 1, 10000)
  assert.deepEqual(
    rows.map(([, more]) => more),
    ['', '× 1,000', '× 1,000', '× 1,000', ''],
  )
  assert.equal(column('10000 + 1/x', 1, 10000)[0][0], '10,000.1')
  open('far', { text: '1000x/(x + 1000)', own: true })
  type('#far-text', '10000')
  assert.equal(words('#state'), 'The curve lies down on y = 1,000, its asymptote')
  // The answers quote a place where f has a height, never a dash.
  for (const [text, way] of [
    ['1000x/(x + 1000)', -1],
    ['(e^x + 1)/(e^x − 1)', 1],
    ['x − ln(e^x + 1)', 1],
  ]) {
    open('far', { text, own: true, way })
    const count = [...$('#chips').innerHTML.matchAll(/data-i="\d">/g)].length
    for (let k = 0; k < count; k++) {
      open('far', { text, own: true, way })
      $('#chips').onclick({ target: { closest: () => ({ dataset: { i: k } }) } })
      assert.ok(!words('#ask').includes('—'), `${text}: ${words('#ask')}`)
    }
  }
})
test('the words hold for every function', () => {
  const say = (text, way = 1) => {
    open('far', { text, own: true, way })
    film(0.63)
    return words('#state')
  }
  // Waves that stay as high, and waves that grow: two different stories
  assert.equal(say('sin(x)'), 'However far x goes, the box stays as high')
  assert.equal(say('x·sin(x)'), 'However far x goes, the box has no top and no bottom')
  assert.equal(say('tan(x)'), 'However far x goes, the box has no top and no bottom')
  // x·sin(x)² is never below 0, and −x·sin(x)² never above: they lack only one end of the box.
  assert.equal(say('x·sin(x)²'), 'However far x goes, the box has no top')
  assert.equal(say('−x·sin(x)²'), 'However far x goes, the box has no bottom')
  assert.equal(say('x·cos(x)² − 5'), 'However far x goes, the box has no top')
  const last = (text) => {
    open('far', { text, own: true })
    film(0.98)
    return words('#state')
  }
  assert.equal(last('x·sin(x)'), 'Nobody gets to ∞, and beyond x the box has no top or bottom')
  assert.equal(last('x·sin(x)²'), 'Nobody gets to ∞, and beyond x the box has no top')
  assert.equal(last('−x·sin(x)²'), 'Nobody gets to ∞, and beyond x the box has no bottom')
  open('far', { text: 'x·sin(x)', own: true })
  type('#far-text', '1000')
  assert.equal(words('#state'), 'The swings grow wider and wider, so there is no limit')
  // A formula is one piece: a phone does not break "y = x − 1" after the minus, or "y" from "= 3".
  const html = () => $('#state').innerHTML
  open('far', { text: 'x − 1', own: true })
  type('#far-text', '1000')
  assert.match(html(), /follows <span class="whole">y = x − 1<\/span><\/span>$/)
  open('far', { text: '3x/(x + 1)', own: true })
  type('#far-text', '1000')
  assert.match(html(), /on <span class="whole">y = 3<\/span>, its/)
  open('far')
  assert.match(html(), /^<span><span class="whole">f\(10\) ≈ 3\.3789\.<\/span> But what/)
  choose('lies 4')
  turn(-1)
  film(1)
  assert.match(html(), /follows <span class="whole">y = −2x − 1\/2<\/span><\/span>$/)
  // Where the numbers do not tell, the page says that, and it does not guess "slowly".
  open('far', { text: 'sin(x)/x^0.0001', own: true })
  type('#far-text', '1000')
  assert.equal(farOf(s).kind, 'unsure')
  assert.equal(words('#state'), 'The numbers do not tell where these heights are heading')
  film(0.63)
  assert.equal(words('#state'), 'The numbers do not tell where the box ends')
  // ≈ for a rounded line, and = for an exact one
  open('far', { text: '√2/10 + 1/x', own: true })
  type('#far-text', '1000')
  assert.equal(words('#state'), 'The curve lies down on y ≈ 0.1414, its asymptote')
  open('far', { text: 'e·x − e/2 + 1/x', own: true })
  type('#far-text', '1000')
  assert.equal(words('#state'), 'No flat line, but the curve follows y ≈ e·x − 1.3591')
  open('far', { text: 'x/2 + 1/x', own: true })
  type('#far-text', '1000')
  assert.equal(words('#state'), 'No flat line, but the curve follows y = 1/2·x')
  // No sentence of a guess has an exclamation mark or a long dash, and none is longer than 111 letters.
  for (const [, list] of Object.entries(guesses))
    for (const [label, why] of list) assert.ok(!/[!—]/.test(why) && why.length < 112, `${label}: ${why}`)
})
test('the program runs for a constant, and for a number to the power x at the left end', () => {
  open('far', { text: '7', own: true })
  assert.match(farCode(s), /^f = sp\.sympify\(f\)/m)
  open('far', { text: '2^x', own: true, way: -1 })
  assert.match(farCode(s), /sp\.exp\(e\.exp \* sp\.log\(e\.base\)\)/)
  assert.match(farCode(s), /^limit = sp\.limit\(g, x, -sp\.oo\)$/m)
  // The right end is right without it, and e^x is no such power.
  open('far', { text: '2^x', own: true })
  assert.doesNotMatch(farCode(s), /e\.exp/)
  open('far', { text: 'e^x', own: true, way: -1 })
  assert.doesNotMatch(farCode(s), /e\.exp/)
  // Swings that grow have a line of their own.
  open('far', { text: 'x·sin(x)', own: true })
  assert.match(farCode(s), /swings grow/)
})
test('percentages have at most four decimals and never claim 100 %', () => {
  assert.deepEqual(
    [0.935, 0.99334, 0.99933, 0.999995, 0.9999996, 1, 0.5].map((p) => percent(p)),
    ['93.5 %', '99.3 %', '99.93 %', '99.9995 %', '> 99.9999 %', '> 99.9999 %', '50 %'],
  )
  assert.equal(percent(1, true), 'more than 99.9999 %')
})
test('a wave is a line or a ribbon because of the function, and it changes once', () => {
  open('far')
  const f = (text) => compile(read(text).tree),
    window = (x) => [-0.2 * x, 1.22 * x],
    at = (text, x) => ribbonShare(wavesAt(f(text), '', x, window))
  // sin(x) at the paper of 800 pixels: a line up to x = 100, the ribbon from x = 300 on, and no flicker
  // in between, whatever x is. Before, x = 2,500 and 100,000 showed a slow wave that is not there.
  for (const text of ['sin(x)', 'cos(x)', 'x·sin(x)', 'sin(x²)', 'sin(x)/x', 'tan(x)']) {
    let before = 0
    for (let k = 0; k <= 520; k++) {
      const x = 10 ** (1 + k / 100),
        now = at(text, x)
      assert.ok(now >= before - 0.02 && now - before < 0.2, `${text} at ${x}: ${before} to ${now}`)
      before = now
    }
  }
  assert.equal(at('sin(x)', 100), 0)
  for (const x of [400, 1500, 2000, 2500, 3000, 4000, 20000, 100000, 1e6, 1e9])
    assert.equal(at('sin(x)', x), 1, x)
  // A curve that does not swing is never a ribbon.
  for (const x of [10, 1e3, 1e6]) assert.equal(at('x/(x² + 1)', x) + at('e^(−x)', x) + at('atan(x)', x), 0)
  // The same with a cache, which is what the film uses: the grid is smooth in the logarithm of x.
  let last = 0
  for (let k = 0; k <= 400; k++) {
    const now = ribbonShare(wavesAt(f('sin(x)'), 'film sin', 10 ** (1 + k / 100), window))
    assert.ok(now >= last - 0.02 && now - last < 0.12, `cache at ${k}: ${last} to ${now}`)
    last = now
  }
})
test('with a ribbon, the point is a bar with its two heights', () => {
  open('far', { text: 'sin(x)', own: true })
  written.length = 0
  type('#far-text', '10000')
  assert.ok(written.includes('1') && written.includes('−1'), 'the two heights are at the ribbon: ' + written)
  // Waves that grow have ends that grow.
  open('far', { text: 'x·sin(x)', own: true })
  written.length = 0
  type('#far-text', '10000')
  assert.ok(written.includes('10,000') && written.includes('−10,000'), written.join(' '))
  // A curve that settles has the number at its point, and no bar.
  open('far')
  written.length = 0
  type('#far-text', '10000')
  assert.ok(written.includes('3.0002') && !written.includes('−1'))
})
test('the labels of the point never jump', () => {
  const bottom = 440,
    top = 60,
    look = { top, bottom, lane: false, narrow: false },
    sweep = (name, make) => {
      let before = null
      for (let k = 0; k <= 800; k++) {
        const found = spots(make(k / 2)),
          now = [found.under, found.above, found.other]
        // One pixel of the point moves a label by less than four pixels.
        if (before)
          now
            .slice(0, 2)
            .forEach((y, i) => assert.ok(Math.abs(y - before[i]) < 4, `${name} ${k}: ${before[i]} to ${y}`))
        if (before) assert.ok(Math.abs(now[2] - before[2]) < 0.2, `${name} ${k}`)
        before = now
      }
    }
  // The point walks up and down along the paper, or the axis does.
  sweep('point', (y) => ({ ...look, py: top + y, ground: 300 }))
  sweep('axis', (y) => ({ ...look, py: 200, ground: top + y }))
  sweep('lane', (y) => ({ ...look, py: top + y / 2, ground: 200 + y / 8, lane: true }))
  // On the usual place, x is below the axis, and the height is above the point.
  const usual = spots({ ...look, py: 200, ground: 300 })
  assert.deepEqual([usual.other, usual.under, usual.above], [0, 340, 170])
  // A point below the axis has the labels on the two sides away from each other.
  const below = spots({ ...look, py: 360, ground: 300 })
  assert.ok(below.other === 1 && below.under < 300 && below.above > 360)
  // An axis at the bottom has x above it, and the height of a point on the axis is above that.
  const low = spots({ ...look, py: bottom - 4, ground: bottom - 4 })
  assert.ok(low.under < bottom - 4 && low.above < low.under - 28, `${low.under} ${low.above}`)
  // The paper is cut 16 pixels under its lower edge, so no label is lower than 2 pixels under it.
  for (let ground = top; ground <= bottom; ground += 10)
    for (let py = top - 6; py <= bottom + 6; py += 2) {
      const found = spots({ ...look, py, ground })
      assert.ok(
        found.under <= bottom + 2 && found.above <= bottom + 2,
        `${py} ${ground}: ${found.under} ${found.above}`,
      )
    }
  // A point close to the lower edge has no room under it, and so its height is above it.
  const edge = spots({ ...look, py: bottom - 10, ground: 200 })
  assert.ok(edge.above < bottom - 10 - 25 && edge.other === 1, `${edge.above}`)
  // On a short paper under a lane, a point near the top has no room above it, and none under it: its
  // height is under it, as far as the paper goes, and not hidden under the slip of paper.
  const short = spots({ top: 128, bottom: 183.4, py: 154.3, ground: 171.7, apart: true })
  assert.ok(short.above > 154.3 + 20 && short.above <= 185.4, `${short.above}`)
  // x does not lie on a curve that runs next to an axis at the bottom: it stands above the curve.
  const along = spots({ ...look, py: bottom - 12, ground: bottom - 4 })
  assert.ok(along.under + 14 <= bottom - 12 - 3, `${along.under}`)
  // The lens at the top pushes the height of a point on the axis below it. x stands next to it, not on it.
  const lens = spots({ ...look, top: 206, py: 200, ground: 200 })
  assert.ok(lens.above > 200 && lens.other === 1 && lens.under > 220, JSON.stringify(lens))
})
test('no tag is cut at the lower edge of the paper', () => {
  const bad = []
  // The paper is cut 16 pixels under its lower edge, and a tag is 28 high. The middle of its text is 1
  // pixel under the middle of the tag.
  const check = (where) => {
    for (const { text, y, font } of placed)
      if (font.startsWith('700 15px') && y + 13 > paper.H - paper.margins.bottom + 16)
        bad.push(`${where}: "${text}" at ${y}`)
    placed.length = 0
  }
  for (const example of [...examples])
    for (const way of [1, -1]) {
      open('far')
      choose(example)
      if (s.way !== way) turn(way)
      for (const t of [0.05, 0.25, 0.5, 0.75, 1]) {
        placed.length = 0
        film(t)
        check(`${example} ${way} at ${t}`)
      }
      for (const x of [2, 100, 1e4]) {
        type('#far-text', String(way * x))
        check(`${example} ${way} at x = ${way * x}`)
      }
    }
  // The first example, with x close to the pole, has a height far below the paper.
  open('far')
  type('#far-text', '2')
  check('the first example at x = 2')
  assert.deepEqual(bad, [])
})
test('a number flies from its label', () => {
  calm.matches = false
  open('far')
  film(0.001)
  // The height of x = 10 has a label of its own. The number takes off from there, in the first moments
  // of its flight, and not from the point that is 30 pixels below.
  const labelAt = () => {
    written.length = 0
    placed.length = 0
    film(0.001 + 0.35 / 13.4)
    const { x, y } = placed.find(({ text }) => text === '3.38') ?? {}
    return [x, y]
  }
  const [lx, ly] = labelAt(),
    starts = placed.filter(({ text }) => text === '3.38')
  assert.ok(starts.length >= 3, 'the label and the flying copies: ' + starts.length)
  film(0.001 + 0.372 / 13.4)
  const { x: fx, y: fy } = placed.findLast(({ text }) => text === '3.38')
  assert.ok(
    Math.hypot(fx - lx, fy - ly) < 26,
    `the copy is ${Math.hypot(fx - lx, fy - ly)} away from its label`,
  )
  calm.matches = true
})
// The words of the lens: its strength, and how high the box is
const lens = (text, x, changes = {}) => {
  open('far', { text, own: true, ...changes })
  written.length = 0
  type('#far-text', String(x))
  return written.filter((string) => /^× [\d,.·⁰¹²³⁴⁵⁶⁷⁸⁹]+$|^box .* high$/.test(string))
}
test('the box has a lens when it is too flat to see, and the answer waits', () => {
  assert.deepEqual(lens('(3x² + 2x + 1)/(x² − 5)', 10), [])
  const flat = lens('(3x² + 2x + 1)/(x² − 5)', 1000)
  assert.match(flat[0], /^× \d/)
  assert.equal(flat[1], 'box 0.00202 high')
  assert.equal(lens('(3x² + 2x + 1)/(x² − 5)', 1e4)[1], 'box 0.0002 high')
  // Ten times farther, ten times flatter: the lens is about ten times stronger.
  const strength = (list) => +list[0].replace(/[^\d.]/g, '')
  assert.ok(strength(lens('(3x² + 2x + 1)/(x² − 5)', 1e5)) / strength(flat) > 50)
  // Not for a box that stays as high, a box without a top, a constant, or a box under a lane.
  for (const text of ['sin(x)', 'x²', 'e^x/x²', '5', 'x·sin(x)']) assert.deepEqual(lens(text, 1e4), [], text)
  assert.deepEqual(lens('(3x² + 2x + 1)/(x² − 5)', 1e4, { lane: 'terms' }), [])
  // A box that is as high as the rounding of a computer is no news.
  assert.deepEqual(lens('(3x² + 2x + 1)/(x² − 5)', 1e14), [])
  // The orange line is the answer, and the box in the lens does not know it before.
  const { beyond } = reachings
  const f = compile(read('x²').tree)
  assert.ok(beyond(f, 10, 1, null)[1] < Infinity && beyond(f, 10, 1, { kind: 'up' })[1] === Infinity)
  const g = compile(read('(3x² + 2x + 1)/(x² − 5)').tree)
  assert.ok(beyond(g, 1000, 1, null)[0] > 3 - 1e-9, 'it has only seen heights')
})
test('the lens has a strength for every paper, however high it is', () => {
  // This curve climbs to 10¹⁷¹ before it falls to 0.
  const [strength, box] = lens('x^100/2^x', 1000)
  assert.match(strength, /^× \d(\.\d)?·10¹[⁰¹²³⁴⁵⁶⁷⁸⁹]+$/)
  assert.equal(box, 'box 0.0933 high')
})
test('the lens says only what the numbers can tell: not the rounding of a computer far out', () => {
  // (1 + 1/x)ˣ is e − e/(2x), and the box is e/(2x) high. A computer is off by 10⁻⁴ at x = 10¹², so a box
  // that looked that far out was 0.000492 high at x = 10,000, and 0.0045 at x = 100,000.
  const box = (text, x) => lens(text, x)[1]
  assert.equal(box('(1 + 1/x)^x', 1e4), 'box 0.000136 high')
  assert.equal(box('(1 + 1/x)^x', 1e5), 'box 0.000014 high')
  assert.equal(box('√(x² + x) − x', 1e4), 'box 0.000013 high')
  assert.equal(box('√(x² + x) − x', 1e5), 'box 1.3·10⁻⁶ high')
  // Where the box is lost in the rounding, there is no lens.
  assert.deepEqual(lens('(1 + 1/x)^x', 1e8), [])
  assert.deepEqual(lens('√(x² + x) − x', 1e7), [])
  // Waves: the tops are at x, and a box 30 % too low missed them.
  assert.equal(box('sin(x)/x', 1e4), 'box 0.0002 high')
  assert.equal(box('sin(x)/x', 1e3), 'box 0.002 high')
  // Ten times farther, ten times flatter, never taller. Below 0.00001 there are two digits: 1.4·10⁻⁶.
  const value = (string) => numeric(string.replace(/^box | high$/g, ''))
  for (const text of ['(1 + 1/x)^x', '√(x² + x) − x', 'sin(x)/x', '(3x² + 2x + 1)/(x² − 5)']) {
    const heights = [1e3, 1e4, 1e5, 1e6].map((x) => value(box(text, x)))
    heights.slice(1).forEach((h, i) => assert.ok(h < heights[i] / 5, `${text}: ${heights}`))
  }
  assert.equal(box('(1 + 1/x)^x', 1e6), 'box 1.4·10⁻⁶ high')
  assert.equal(box('sin(x)/x', 1e6), 'box 2·10⁻⁶ high')
  // The film at its last stop, before the answer: the box is as low as the answer says.
  open('far', { text: '(1 + 1/x)^x', own: true })
  written.length = 0
  film(0.7)
  assert.equal(written.filter((string) => /^box /.test(string)).at(-1), 'box 0.000136 high')
  assert.ok(!words('#numbers').includes('= e'), 'the answer is not there yet')
})
test('the numbers of an axis that goes far out', () => {
  assert.deepEqual([0, 5, 1000, 9999, 10000, -12500, 999999, 1e6, 2.5e6, -3e9, 1e15, 12345.5].map(grouped), [
    '0',
    '5',
    '1,000',
    '9,999',
    '10,000',
    '−12,500',
    '999,999',
    '10⁶',
    '2.5·10⁶',
    '−3·10⁹',
    '10¹⁵',
    '12,345.5',
  ])
  assert.deepEqual(
    ticks(5e14, 1, 1e15, true).map(([, label]) => label),
    ['5·10¹⁴', '10¹⁵'],
  )
  // No garbage in the last digits: 9.999999999999999·10²⁷⁵ is 10²⁷⁶.
  for (const [, label] of ticks(1e275, 0, 1e276, true)) assert.ok(!/9999|0000/.test(label), label)
  // Other lessons keep their ticks.
  assert.deepEqual(
    ticks(5000, 0, 10000).map(([, label]) => label),
    ['0', '5000', '10000'],
  )
})
test('the lanes have letters of 12 pixels or more, and raised exponents are letters of their own', () => {
  for (const lane of ['race', 'terms'])
    for (const text of ['(3x² + 2x + 1)/(x² − 5)', 'e^x/x²']) {
      open('far', { lane, text, own: true })
      placed.length = 0
      type('#far-text', '100')
      const small = placed.filter(({ font }) => +/(\d+(?:\.\d+)?)px/.exec(font)[1] < 12)
      assert.deepEqual(small, [], `${lane} ${text}`)
      if (lane === 'race') {
        // 10⁴³ is written as 10 and 43, and x¹⁰ as x and 10.
        const texts = placed.map((item) => item.text)
        assert.ok(texts.includes('43') && texts.includes('10') && texts.includes('e') && texts.includes('x'))
      }
    }
})
test('a height that a computer cannot hold still has a point, with its size', () => {
  open('far', { text: 'e^x/x²', own: true })
  written.length = 0
  type('#far-text', '1000')
  assert.ok(
    handles.some((button) => !button.hidden),
    'the point can be moved',
  )
  assert.ok(written.includes('2·10⁴²⁸'), written.join(' '))
  open('far', { text: 'x^10/2^x', own: true, way: -1 })
  written.length = 0
  type('#far-text', '-1000')
  assert.ok(
    written.some((text) => /^1\.3·10³³¹$|^1\.\d·10³³¹$/.test(text)),
    written.join(' '),
  )
})
test('in the race, runners that are far apart never lie on each other', () => {
  for (const [text, x] of [
    ['x/√(x² + 1)', 100],
    ['(1 + 1/x)^x', 100],
    ['(3x² + 2x + 1)/(x² − 5)', 1000],
  ]) {
    open('far', { text, own: true, lane: 'race' })
    placed.length = 0
    type('#far-text', String(x))
    const rows = ['ln x', '√x', 'f'].map((name) => placed.findLast((item) => item.text === name)?.y)
    assert.ok(rows.every(Boolean), `${text}: ${rows}`)
    for (let i = 1; i < rows.length; i++)
      assert.ok(Math.abs(rows[i] - rows[i - 1]) >= 13, `${text}: rows ${rows}`)
  }
  // At the place where two runners are level, they change places by gliding: the row of eˣ is
  // between its two places, and it comes to the first row after x = 36.
  const rowOf = (x) => {
    open('far', { text: 'x^10/2^x', own: true, lane: 'race' })
    placed.length = 0
    type('#far-text', String(x))
    return placed.findLast((item) => item.text === 'e' && /^\d+ 16px/.test(item.font))?.y
  }
  const [before, level, after] = [30, 35.77, 42].map(rowOf)
  assert.ok(before > level && level > after, `${before} ${level} ${after}`)
})
test('a phone has room for six runners in the race', () => {
  open('far', { lane: 'race' })
  size(390, 844)
  placed.length = 0
  type('#far-text', '100')
  const names = placed.map(({ text }) => text)
  assert.ok(
    names.includes('How big is each one at x = 100?') && names.includes('A longer bar has more digits'),
  )
  assert.ok(!names.includes('ln x') && !names.includes('√x'))
  size(800, 520)
  placed.length = 0
  type('#far-text', '100')
  assert.ok(placed.map(({ text }) => text).includes('ln x'), 'a laptop has all of them')
})
test('the film plays by itself, and a hand can stop it', () => {
  calm.matches = false
  for (const example of ['lies 0', 'grows 2', 'swings 0', 'tuned 1']) {
    open('far')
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
    // An arrow key moves a handle while the film is running. x stays where the film was.
    $('#rewind').onclick()
    $('#play').onclick()
    wait(4600)
    assert.ok(s.t > 4.4, example)
    const place = handles.find((button) => !button.hidden)
    if (place) press(place, 'ArrowRight')
    else type('#far-text', '5000')
    assert.equal(s.t, 0, example + ' does not stop')
    assert.ok(s.far > 10, example + ' x stays where the film was')
    wait(2000)
    assert.equal(s.t, 0, example + ' starts again')
    check(example)
  }
  // One function turns into another one, and nothing on the way is wrong.
  for (const example of examples) {
    choose(example)
    for (let i = 0; i < 20; i++) {
      wait(40)
      check('on the way to ' + example)
    }
  }
  calm.matches = true
})
