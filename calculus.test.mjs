// The Calculus lesson without a browser
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { smooth, sliders, trouble, tables } from './samples.mjs'
import {
  $,
  s,
  handles,
  frames,
  written,
  calm,
  wait,
  lesson,
  open,
  goTo,
  choose,
  film,
  solved,
  press,
  type,
  words,
  check,
} from './test-page.mjs'

const { start, tidy } = await import('./calculus.js'),
  { strips, total } = await import('./numeric.mjs'),
  { read, compile } = await import('./functions.mjs'),
  slope = await import('./slope.js'),
  sums = await import('./sums.js'),
  soFar = await import('./sofar.js'),
  calculator = await import('./calculator.js')
lesson(start, {
  slope: [slope.openSlope, slope.drawSlope],
  sums: [sums.openSums, sums.drawSums],
  area: [soFar.openSoFar, soFar.drawSoFar],
  calculator: [calculator.openCalculator, calculator.drawCalculator],
})
const examples = Object.entries({ smooth, sliders, trouble }).flatMap(([group, list]) =>
    list.map((_, i) => `${group} ${i}`),
  ),
  // Every part with everything that its buttons can choose
  modes = [
    ['slope', {}],
    ['slope', { both: true, guess: true, h: -0.5 }],
    ['slope', { trail: true }],
    ...['left', 'right', 'mid', 'trap', 'simpson'].map((rule) => ['sums', { rule }]),
    ['area', {}],
    ['area', { family: true }],
    ...['slope', 'area', 'zero'].map((key) => ['calculator', { key }]),
  ]

test('every moment of every film can be drawn', () => {
  for (const [name, mode] of modes)
    for (const example of examples) {
      const words = [name, JSON.stringify(mode), example].join(' ')
      open(name, mode)
      choose(example)
      check(words)
      for (let i = 0; i <= 10; i++) {
        film(i / 10)
        check(`${words} at ${i}/10`)
      }
    }
  for (const table of Object.keys(tables))
    for (const rule of ['left', 'right', 'trap']) {
      open('sums', { rule, slopes: true })
      choose('table ' + table)
      for (let i = 0; i <= 10; i++) {
        film(i / 10)
        check(`${table} ${rule} at ${i}/10`)
      }
    }
})
test('the page says what a textbook says', () => {
  // x² from 0 to 2 with four strips
  for (const [rule, number, state] of [
    ['left', /L₄ = 1\.75/, /^Too low: f climbs/],
    ['right', /R₄ = 3\.75/, /^Too high: f climbs/],
    ['mid', /M₄ = 2\.625/, /^Too low: f bends up/],
    ['trap', /T₄ = 2\.75/, /^Too high: f bends up/],
    ['simpson', /S₄ = 8\/3|S₄ ≈ 2\.6667/, /every polynomial up to x³/],
  ]) {
    open('sums', { rule })
    assert.match(words('#numbers'), number)
    assert.match(words('#numbers'), /Exact area8\/3/)
    assert.match(words('#state'), state)
  }
  choose('smooth 3')
  assert.match(words('#numbers'), /Exact area2/)
  // The slope of x² at 1, first with a step of 1
  open('slope')
  assert.match(words('#numbers'), /\(4 − 1\) ÷ 1 = 3/)
  assert.match(words('#state'), /f′\(x\) = 2x/)
  film(1)
  assert.match(words('#numbers'), /0\.002001 ÷ 0\.001 = 2\.001/)
  // A slider changes the function and all its numbers.
  choose('sliders 0')
  const before = words('#numbers')
  $('#k-a').oninput({ target: { value: '2' } })
  assert.notEqual(words('#numbers'), before)
  // 1 − cos(1.2)
  open('area')
  choose('smooth 3')
  type('#x-text', '1.2')
  assert.match(words('#numbers'), /g\(1\.2\) ≈ 0\.6376/)
  // What to write in an exam, and when nobody should trust the calculator
  open('calculator', { key: 'slope' })
  film(1)
  assert.match(words('#state'), /On the exam, write: f′\(1\) ≈ 3\.000/)
  open('calculator', { key: 'area' })
  choose('trouble 4')
  film(1)
  assert.match(words('#state'), /Careful/)
  assert.ok($('#state').signs.has('alert'))
})
test('people can check every calculation by hand', () => {
  const powers = '⁰¹²³⁴⁵⁶⁷⁸⁹',
    worth = (text) =>
      Function(
        'return ' +
          text
            .replace(
              /10([⁻⁰¹²³⁴⁵⁶⁷⁸⁹]+)/g,
              (_, up) => `1e${[...up].map((d) => (d === '⁻' ? '-' : powers.indexOf(d))).join('')}`,
            )
            .replaceAll('−', '-')
            .replaceAll('·', '*')
            .replaceAll('÷', '/')
            .replaceAll('⅓', '(1/3)')
            .replace(/(\d)π/g, '$1*π')
            .replaceAll('π', 'Math.PI'),
      )()
  let exact = 0,
    close = 0
  // With =, both sides are the same. With ≈, only as close as the digits on the page allow.
  function reckon(text, most) {
    const [, left, is, right] = /^(.*) ([=≈]) (.*)$/.exec(text),
      [a, b] = [worth(left), worth(right)]
    assert.ok(Math.abs(a - b) <= (is === '=' ? 1e-9 : most) * (1 + Math.abs(b)), `${text}: ${a}, ${b}`)
    is === '=' ? exact++ : close++
  }
  for (const example of examples)
    for (const [i, h] of ['1', '0.5', '−0.3', '0.1', '0.07', '0.01', '0.001', '0.000001'].entries()) {
      open('slope')
      choose(example)
      $('#h-text').value = h
      $('#h-text').oninput()
      for (const share of i ? [0] : [0, 0.1, 0.2, 0.3, 0.33, 0.37, 0.7, 1]) {
        film(share)
        const text = $('#numbers').innerHTML.replace(/<.*?>/g, '')
        if (text !== '—') reckon(text, 2e-4)
      }
    }
  for (const rule of ['left', 'simpson'])
    for (const example of examples)
      for (let i = 1; i <= 20; i++) {
        open('sums', { rule })
        choose(example)
        written.length = 0
        film(i / 20)
        const from = written.findIndex(
            (part) =>
              /^(L|R|R − L|Midpoint|Trapezoid|S) = $/.test(part) ||
              written[written.indexOf(part) + 1] === ' + ⅓ · (',
          ),
          to = written.findIndex((part, k) => k > from && /^ [=≈] /.test(part))
        if (from < 0) continue
        const text = written.slice(from, to + 1).join('')
        reckon(text.replace(/^[A-Z][a-z]*( − L)? = /, ''), 0.03)
      }
  assert.ok(exact > 250 && close > 400, `${exact} exact, ${close} close`)
})
test('the box and the field name the same place', () => {
  for (const [name, mode, field] of [
    ['slope', { trail: true }, '#x0-text'],
    ['area', {}, '#x-text'],
  ])
    for (const example of examples) {
      open(name, mode)
      choose(example)
      for (let i = 0; i <= 20; i++) {
        film(i / 20)
        const [, place] = /[gf]′?\((.*?)\)/.exec($('#numbers').innerHTML) ?? []
        if (place) assert.equal($(field).value, place, `${name}, ${example} at ${i}/20`)
      }
    }
})
test('every question can be solved, and none is solved before', () => {
  const heard = new Set()
  const go = (words) => {
    for (let i = 0; i < 6; i++) {
      words[1]()
      for (let k = 0; k < i; k++) $('#another').onclick()
      const question = $('#ask').textContent
      assert.ok(!solved(), `${words[0]}: "${question}" is solved before`)
      heard.add(question)
      $('#show-me').onclick()
      assert.ok(solved(), `${words[0]}: "${question}" cannot be solved`)
      check(words[0] + ', ' + question)
      $('#another').onclick()
      assert.ok(!solved(), `${words[0]}: after "${question}", "${$('#ask').textContent}" is solved before`)
    }
  }
  // Layers and other rules do not change the questions.
  for (const [name, mode] of modes.filter(
    ([, { both, trail, family, rule }]) => !both && !trail && !family && (!rule || rule === 'left'),
  ))
    for (const example of examples)
      go([
        [name, JSON.stringify(mode), example].join(' '),
        () => {
          open(name, mode)
          choose(example)
        },
      ])
  for (const table of Object.keys(tables))
    go([
      table,
      () => {
        open('sums')
        choose('table ' + table)
      },
    ])
  assert.ok(heard.size > 28, 'only ' + heard.size + ' questions')
})
test('a special function brings its own question', () => {
  for (const [name, mode, example, words] of [
    ['slope', {}, 'trouble 0', /What does a calculator say/],
    ['calculator', { key: 'slope' }, 'trouble 0', /slope of this corner/],
    ['calculator', { key: 'area' }, 'trouble 3', /does not exist/],
    ['sums', {}, 'trouble 3', /does not exist/],
    ['area', {}, 'smooth 8', /no formula/],
  ]) {
    open(name, mode)
    choose(example)
    assert.match($('#ask').textContent, words, name + ', ' + example)
  }
  // Without one, a question stays until it is solved.
  open('sums')
  const question = $('#ask').textContent
  choose('smooth 2')
  assert.equal($('#ask').textContent, question)
  $('#show-me').onclick()
  choose('smooth 3')
  assert.notEqual($('#ask').textContent, question)
})
test('there is a question for every function, also where it has no slope or no height', () => {
  for (const text of [
    ...['ln(x − 1)', 'ln(0)', '√(−1)', '√(x − 3)', 'ln(−x)', 'arcsin(x − 4)', 'ln(ln(x))', 'ln(x − 12)'],
    ...['|x − 1|', 'step(x − 1)', '1/(x − 1)', '√(x − 1)', '5', '0', 'tan(x)', 'x^x'],
  ])
    for (const [name, mode] of modes) {
      open(name, { ...mode, text, from: 0, to: 2, x0: 1, own: true })
      for (let i = 0; i < 4; i++) {
        assert.ok($('#ask').textContent.length > 20, name + ', ' + text)
        $('#show-me').onclick()
        assert.ok(solved(), `${name}, ${text}: ${$('#ask').textContent}`)
        check(name + ', ' + text)
        $('#another').onclick()
      }
    }
  // A hand can find the place, too.
  open('slope', { text: 'ln(x − 1)', x0: 1, own: true })
  assert.match($('#ask').textContent, /no slope at this place/)
  // A height that is not there gives no slope, not a very large one.
  for (const row of document.querySelectorAll('[data-h]'))
    for (const cell of row.children.slice(1)) assert.match(cell.innerHTML, /—/)
  type('#x0-text', '2')
  assert.ok(solved())
})
test('people can type a function, and a mistake keeps the last one', () => {
  open('slope')
  type('#fx', 'x^3 − x')
  assert.equal(s.text, 'x^3 − x')
  assert.equal($('#fx')['aria-invalid'], false)
  type('#fx', 'x^3 − ')
  assert.equal(s.text, 'x^3 − x')
  assert.equal($('#fx')['aria-invalid'], true)
  // The same function as before is fine again.
  type('#fx', 'x^3 − x')
  assert.equal($('#fx')['aria-invalid'], false)
  $('#fx').blur()
  assert.equal($('#fx').value, 'x³ − x')
  assert.match($('#state').innerHTML, /3x² − 1/)
  type('#x0-text', '1/2')
  assert.equal(s.x0, 0.5)
  // As a calculator writes it, and as people do
  for (const [text, wanted] of [
    ['1e-3', 0.001],
    ['1E−3', 0.001],
    ['0,25', 0.25],
    ['.5', 0.5],
    ['10^-2', 0.01],
    ['10⁻⁵', 1e-5],
    ['0.12345678', 0.12345678],
    ['−1/4', -0.25],
  ]) {
    type('#h-text', text)
    assert.equal(s.h, wanted, text)
    assert.equal($('#h-text')['aria-invalid'], false, text)
  }
  // A comma is a decimal point, unless the number is large enough for groups of three.
  for (const [text, wanted] of [
    ['1,125', 1.125],
    ['1,000', 1000],
    ['1,000,000', 1000],
  ]) {
    type('#x0-text', text)
    assert.equal(s.x0, wanted, text)
  }
  assert.equal($('#x0-text')['aria-invalid'], true)
  for (const text of ['', '.', '-', 'y', 'x', '1/0', '(2', '1 000 000', '0']) {
    type('#h-text', text)
    assert.equal(s.h, -0.25, text)
    assert.equal($('#h-text')['aria-invalid'], true, text)
  }
  // The last good number comes back.
  $('#h-text').blur()
  assert.equal($('#h-text').value, '−0.25')

  open('sums')
  type('#to', 'π')
  assert.equal(s.to, Math.PI)
  type('#from', '4')
  assert.equal(s.from, 0)
  type('#n-text', '2.5')
  assert.equal(s.n, 4)
  type('#n-text', '50')
  assert.equal(s.n, 50)
  // The function stays when people go to another part.
  goTo('area')
  assert.deepEqual([s.text, s.to], ['x²', Math.PI])
})
test('nicer signs do not change a function', () => {
  const same = (text) => assert.deepEqual(read(tidy(text)).tree, read(text).tree, `${text} → ${tidy(text)}`)
  for (const [text, wanted] of [
    ['x^2 - 3*x', 'x² − 3·x'],
    ['x**3', 'x³'],
    ['2**x', '2^x'],
    ['x**0.5', 'x^0.5'],
    ['x**(1/2)', 'x^(1/2)'],
    ['x^10', 'x^10'],
  ]) {
    assert.equal(tidy(text), wanted)
    same(text)
  }
  ;['x**-1', 'x^2.5', 'x^2/3', '2^3^2', 'e^2x', 'sin^2(x)', 'x^2^x', 'x^23', '-x^2'].forEach(same)
})
test('without an area, the page says why and knows a way out', () => {
  for (const [text, from, to, reason, answer] of [
    ['1/x', -1, 2, /up or down without end at x = 0\./, null],
    ['√(1 − x²)', -2, 2, /no value from −2 to −1 and from 1 to 2\./, null],
    ['tan(x)', 0, 20, /at x = π\/2 and 3π\/2 and in other places/, null],
    // Here is no area anywhere.
    ['√(−1 − x²)', 0, 2, /no value from 0 to 2\./, 'x²'],
  ])
    for (const name of ['sums', 'area']) {
      open(name, { text, from, to, own: true })
      assert.match(words('#state'), reason, name + ', ' + text)
      assert.match($('#ask').textContent, /does not exist/)
      check(name + ', ' + text)
      $('#show-me').onclick()
      assert.ok(solved(), name + ', ' + text)
      assert.equal(s.text, answer ?? text)
      assert.ok(s.from < s.to)
      check(name + ', ' + text)
    }
})
test('a film plays by itself, and a hand can stop it', () => {
  calm.matches = false
  for (const [name, mode] of modes) {
    open(name, mode)
    wait(1000)
    $('#play').onclick()
    wait(400)
    assert.ok(s.t > 0.3 && s.t < 0.5, name + ' has not started')
    wait(20000)
    assert.equal($('#play span').textContent, 'Play again', name)
    assert.equal(frames.size, 0, name + ' does not come to rest')
    check(name)
    $('#rewind').onclick()
    assert.equal(s.t, 0)
    // An arrow key moves the first handle while the film is running.
    $('#play').onclick()
    wait(3000)
    const before = s.t,
      handle = handles.find((button) => !button.hidden)
    assert.ok(before > 2.5, name)
    if (!handle) continue
    press(handle, 'ArrowRight')
    assert.equal(s.t, 0, name + ' does not stop')
    wait(2000)
    assert.equal(s.t, 0, name + ' starts again')
  }
  // One function turns into another one, and the numbers go along.
  open('sums')
  wait(1000)
  choose('smooth 4')
  const seen = new Set()
  for (let i = 0; i < 20; i++) {
    wait(40)
    seen.add($('#numbers').innerHTML)
    check('morph')
  }
  assert.ok(seen.size > 10, 'only ' + seen.size + ' steps')
  assert.match($('#numbers').innerHTML, /1\.5124/)
  // A curve that is a billion times higher needs no longer.
  type('#fx', 'e^(8x)')
  wait(3000)
  assert.equal(frames.size, 0)
  check('e^(8x)')
  // Every answer belongs to the new function, never to the one before. The spike has the area 0.0177,
  // but the calculator walks past it.
  open('calculator', { key: 'area' })
  wait(1000)
  choose('trouble 4')
  wait(1000)
  const right = compile(read(s.text).tree)(0.25)
  assert.equal(right, 1)
  film(1)
  assert.match(words('#state'), /Careful/)
  // With motion, a question is solved when everything has arrived.
  for (const [name, mode] of modes) {
    open(name, mode)
    wait(1000)
    $('#show-me').onclick()
    wait(20000)
    assert.ok(solved(), `${name}: ${$('#ask').textContent}`)
    check(name)
  }
  calm.matches = true
})

test('a long function gets smaller letters, so that people can read all of it', () => {
  open('slope')
  const field = $('#fx'),
    size = () => parseFloat(field.style.fontSize)
  // In this field, every sign takes 9 pixels as long as the letters have their full size.
  field.clientWidth = 160
  Object.defineProperty(field, 'scrollWidth', {
    get: () => Math.max(field.clientWidth, 9 * field.value.length * size()),
  })
  type('#fx', '(3x^2+2x+1)/(x^2-5)')
  assert.ok(size() < 1, 'the letters are smaller')
  assert.equal(field.scrollWidth, field.clientWidth, 'nothing is cut off')
  type('#fx', 'x+'.repeat(40) + '1')
  assert.ok(size() > 0.7, 'but never too small to read')
  type('#fx', 'x^2')
  assert.equal(size(), 1)
})
test('"less than 0.1 off" is really less, also when a rounding error says otherwise', () => {
  const ask = (example, own) => {
    open('sums', own ?? {})
    if (!own) choose(example)
    for (let i = 0; i < 12 && !/How many strips/.test($('#ask').textContent); i++) $('#another').onclick()
    assert.match($('#ask').textContent, /How many strips/, example)
  }
  // Exact fractions: Left is 1/10 off with 45 strips of the Jump (8.4 against 17/2), and 3/32 off with 48.
  // A straight line is exactly 1/10 off with 20 strips, 2/n for the line x from 0 to 2.
  for (const [example, own, fewest] of [
    ['trouble 1', null, 48],
    ['x', { text: 'x', from: 0, to: 2, own: true }, 21],
  ]) {
    ask(example, own)
    for (const n of [fewest - 3, fewest - 1]) {
      type('#n-text', String(n))
      assert.ok(!solved(), `${example}: ${n} strips`)
    }
    type('#n-text', String(fewest))
    assert.ok(solved(), `${example}: ${fewest} strips`)
    // The page says the same without a hand.
    type('#n-text', '4')
    $('#show-me').onclick()
    assert.equal(s.n, fewest, example)
  }
})
test('beyond a pole or a gap on its left, the start has no area up to x: no number, no formula line', () => {
  const picture = (state) => {
    written.length = 0
    open('area', { own: true, ...state })
    return [words('#numbers'), words('#state'), written.join('|')]
  }
  for (const [text, from, x, reason] of [
    // The pole at 0 lies between x and the start. Its area is not −0.693, and the sum of numbers is only noise.
    ['1/x', 0.2, -0.1, /shoots up or down without end at x = 0\./],
    // Left of 0, √x has no value. There is an area from 0 to the start, but x is not in it.
    ['√x', 0.1, -0.1, /f has no value from −0\.1 to 0\./],
  ]) {
    const [numbers, state, drawn] = picture({ text, from, to: 2, x })
    assert.match(numbers, /^g\(−0\.1\) [=≈] —/, text)
    assert.ok(!/F\(−0\.1\)/.test(numbers), `${text}: a formula line: ${numbers}`)
    assert.match(state, reason, text)
    assert.ok($('#state').signs.has('alert'), text)
    assert.ok(!/slope \d|slope −/.test(drawn), `${text}: a slope of g at x`)
    check(text)
    // Between the pole or the gap and the start, and to the right of the start, there is an area.
    for (const at of [from - 0.05, from + 0.5]) {
      const [here, said, pen] = picture({ text, from, to: 2, x: at })
      assert.match(here, /^g\(/, text)
      assert.ok(/F\(.*\) − F\(/.test(here) && !/—/.test(here.split('Height')[0]), `${text} at ${at}: ${here}`)
      assert.match(said, /^The height of f/, text)
      assert.match(pen, /slope/, text)
    }
  }
  // After "Show me" for a function with a pole in it, x stands in the new area, not on the far side of the pole.
  open('area', { text: '1/x', from: -1, to: 2, x: -0.1, own: true })
  $('#show-me').onclick()
  assert.ok(solved() && s.x >= s.from && s.x <= s.to, `x = ${s.x} between ${s.from} and ${s.to}`)
  assert.doesNotMatch(words('#state'), /No area here/)
  // The program asks for g only where there is something to ask for: the end, not x.
  open('area', { text: '1/x', from: 0.2, to: 2, x: -0.1, own: true })
  assert.match(soFar.soFarCode(s), /^at = 2$/m)
  // A question about the left of the start is only asked where the area is.
  for (let i = 0; i < 8; i++) {
    assert.doesNotMatch($('#ask').textContent, /to the left of the start/)
    $('#another').onclick()
  }
  open('area', { text: 'x²', from: 0.2, to: 2, own: true })
  for (let i = 0; i < 8 && !/to the left of the start/.test($('#ask').textContent); i++)
    $('#another').onclick()
  assert.match($('#ask').textContent, /to the left of the start/)
})
test('adding up works where the area exists, even without a formula', () => {
  open('area', { text: 'e^(−x²)', from: -2, to: 2, own: true })
  for (let i = 0; i < 8 && !/no formula F/.test($('#ask').textContent); i++) $('#another').onclick()
  $('#show-me').onclick()
  assert.ok(solved())
  assert.match($('#ask').textContent, /^Yes: 1\.7642\. Adding up works wherever the area exists/)
  assert.doesNotMatch($('#ask').textContent, /always/)
})
test('the program of a whole period of sin(x) says 0, not -0.e-107', () => {
  for (const [part, name] of [
    ['area', 'Added up'],
    ['sums', 'Exact'],
  ]) {
    open(part, { text: 'sin(x)', from: 0, to: 2 * Math.PI, own: true })
    const code = (part === 'area' ? soFar.soFarCode : sums.sumsCode)(s),
      run = spawnSync('python3', ['-I', '-c', code], { encoding: 'utf8', timeout: 60000 })
    assert.equal(run.status, 0, run.stderr)
    assert.match(run.stdout, new RegExp(`^${name}:\\s+0$`, 'm'), run.stdout)
  }
})
test('the answers of Sums say what is true: Left and Right trap the area for sure on a curve that only climbs or falls', () => {
  // x² on [−1, 2] falls and then climbs, and yet 3 strips trap the area 3: Left is 2 and Right is 5.
  const f = (x) => x * x,
    [left, right] = ['left', 'right'].map((rule) => total(strips(f, -1, 2, 3, rule)))
  assert.ok(Math.abs(left - 2) < 1e-12 && Math.abs(right - 5) < 1e-12)
  open('sums', { text: 'x²', from: 0, to: 2, own: true })
  for (let i = 0; i < 12 && !/both too low/.test($('#ask').textContent); i++) $('#another').onclick()
  $('#show-me').onclick()
  assert.ok(solved())
  assert.match(
    $('#ask').textContent,
    /^Both too low\. Left and Right are sure to trap the area when the curve just climbs or just falls/,
  )
  assert.doesNotMatch($('#ask').textContent, /only if/)
})
test('the guide of Calculus says that nDeriv is a function of the calculator, not a key', () => {
  open('slope')
  assert.match(words('#insight'), /its function nDeriv takes a centered slope/)
  assert.doesNotMatch(words('#insight'), /key nDeriv/)
})
