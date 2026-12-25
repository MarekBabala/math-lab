// The Calculus lesson without a browser: a very small page, and a pen that checks every number.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { smooth, sliders, trouble, tables } from './samples.mjs'

// ── A page and a pen ────────────────────────────────────────────────────────
let elements = new Map(),
  handles = [],
  frames = new Map(),
  pictures = 0,
  clock = 0,
  resize
class Element {
  constructor(id = '') {
    this.id = id
  }
  hidden = false
  value = ''
  textContent = ''
  innerHTML = ''
  dataset = {}
  offsetHeight = 40
  style = { setProperty() {} }
  signs = new Set()
  classList = { toggle: (name, on) => this.signs[on ? 'add' : 'delete'](name) }
  setAttribute(name, value) {
    this[name] = value
  }
  append(button) {
    if (button) handles.push(button)
  }
  // The lesson gets a new page.
  replaceChildren() {
    elements.clear()
    handles = []
  }
  focus() {
    document.activeElement = this
  }
  select() {}
  blur() {
    document.activeElement = null
    this.onblur?.()
  }
  cloneNode() {}
  querySelector() {
    return new Element()
  }
  querySelectorAll() {
    return []
  }
  getContext() {
    return pen
  }
  get content() {
    return this
  }
  get parentElement() {
    return this
  }
  get offsetParent() {
    return this
  }
  closest() {
    return this
  }
  getBoundingClientRect() {
    return { top: 0, bottom: 40, height: 40 }
  }
  get nextElementSibling() {
    return this
  }
}
const $ = (what) => elements.get(what) ?? elements.set(what, new Element(what.slice(1))).get(what),
  wrong = [],
  written = [],
  pen = new Proxy(
    {
      globalAlpha: 1,
      measureText: (text) => ({ width: 8 * text.length }),
      createPattern: () => new DOMMatrix(),
    },
    {
      get: (kept, name) =>
        name in kept
          ? kept[name]
          : (...list) => {
              if (name === 'fillText') written.push(list[0])
              if (list.some((n) => typeof n === 'number' && !Number.isFinite(n)))
                wrong.push(`${name}(${list.join(', ')})`)
            },
    },
  ),
  calm = { matches: true }
globalThis.DOMMatrix = class {
  scale() {}
  setTransform() {}
}
globalThis.devicePixelRatio = 1
globalThis.ResizeObserverEntry = class {}
globalThis.ResizeObserver = class {
  constructor(tell) {
    resize = tell
  }
  observe() {}
  disconnect() {}
}
globalThis.matchMedia = () => calm
globalThis.performance = { now: () => clock }
globalThis.requestAnimationFrame = (work) => {
  frames.set(++pictures, work)
  return pictures
}
globalThis.cancelAnimationFrame = (id) => frames.delete(id)
globalThis.document = {
  activeElement: null,
  createElement: () => new Element(),
  querySelector: $,
  querySelectorAll: (what) =>
    what === '#panel input'
      ? [...elements.values()].filter((el) => el.show || el.place || el.id === 'fx')
      : [],
}
// Let the time pass, picture by picture.
function wait(ms) {
  for (const end = clock + ms; clock < end;) {
    clock += 40
    const now = [...frames.values()]
    frames.clear()
    now.forEach((work) => work(clock))
  }
}

// ── The lesson ──────────────────────────────────────────────────────────────
const paper = await import('./paper.js'),
  { onReopen } = await import('./lesson.js'),
  { start, tidy } = await import('./calculus.js'),
  { read, compile } = await import('./functions.mjs'),
  slope = await import('./slope.js'),
  sums = await import('./sums.js'),
  soFar = await import('./sofar.js'),
  calculator = await import('./calculator.js'),
  parts = {
    slope: [slope.openSlope, slope.drawSlope, slope.slopeCode],
    sums: [sums.openSums, sums.drawSums, sums.sumsCode],
    area: [soFar.openSoFar, soFar.drawSoFar, soFar.soFarCode],
    calculator: [calculator.openCalculator, calculator.drawCalculator, calculator.calculatorCode],
  }
let s, part
paper.onDraw(() => {
  if (!paper.W) return
  paper.measure()
  paper.clear()
  parts[part][1](s)
  paper.writeNumbers()
})
function layOut() {
  paper.closePaper()
  parts[part][0](s)
  resize([{ contentRect: { width: 800, height: 520 } }])
}
onReopen(layOut)
function open(name, changes = {}) {
  part = name
  s = { ...structuredClone(start), ...changes }
  layOut()
}
const choose = (value) => $('#examples').onchange({ target: { value } }),
  film = (share) => $('#progress').oninput({ target: { value: 1000 * share } }),
  solved = () => $('#ask-label').textContent === 'You got it!',
  examples = Object.entries({ smooth, sliders, trouble }).flatMap(([group, list]) =>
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
  ],
  type = (id, text) => {
    const input = $(id)
    input.focus()
    input.value = text
    input.oninput()
  },
  // What people read there
  words = (what) => ($(what).innerHTML.replace(/<.*?>/g, '') || $(what).textContent).trim(),
  shown = () =>
    ['#numbers', '#state', '#entry', '#lines', '#ask', '#tip', '#snippet']
      .map((what) => $(what).innerHTML + ' ' + $(what).textContent)
      .join(' ')
function check(where) {
  assert.deepEqual(wrong.splice(0), [], where + ': the pen got a strange number')
  const bad = /.{0,40}(NaN|undefined|Infinity|null|\[object).{0,20}/.exec(shown())
  assert.ok(!bad, `${where}: ${bad?.[0]}`)
}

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
  part = 'area'
  layOut()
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
    handle.onkeydown({ key: 'ArrowRight', preventDefault() {} })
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
