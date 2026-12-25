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
} from './test-page.mjs'

const { start } = await import('./near.js'),
  { openFar, drawFar, farOf, farCode } = await import('./far.js'),
  { read, compile } = await import('./functions.mjs')
lesson(start, { far: [openFar, drawFar] })
const examples = Object.entries({ lies, grows, swings, tuned }).flatMap(([group, list]) =>
    list.map((_, i) => `${group} ${i}`),
  ),
  // The table as text. A row is empty until x has come that far.
  cells = () =>
    table().map((row) => row.children.slice(1).map((cell) => cell.innerHTML.replace(/<.*?>/g, ''))),
  // The ends: the first button is x → ∞.
  turn = (way) => ways()[way > 0 ? 0 : 1].onclick()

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
    // The film ends with the same words.
    open('far')
    choose(example)
    if (s.way !== way) turn(way)
    film(1)
    assert.ok(words('#numbers').endsWith(`x → ${sign} f(x) ${answer}`), `${example}: ${words('#numbers')}`)
    assert.equal(words('#state'), state, example)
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
    [0.1, 1],
    [0.3, 2],
    [0.55, 3],
    [0.8, 4],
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
  assert.match(text('lies 0', 1), /^From x = 208 on, every height is within 0.01 of 3\./)
  assert.match(text('lies 0', 2), /^Yes: y = 3 at both ends\./)
  assert.match(text('lies 0', 3), /^3x² makes up 99.9 % of the top, and x² makes up 99.999 % of the bottom\./)
  assert.match(text('lies 0', 4), /^eˣ has 10⁴³, then 2ˣ has 10³⁰, and x¹⁰ has 10²⁰\./)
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
