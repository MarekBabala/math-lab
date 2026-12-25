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
  get nextElementSibling() {
    return this
  }
}
const $ = (what) => elements.get(what) ?? elements.set(what, new Element(what.slice(1))).get(what),
  wrong = [],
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
  { start } = await import('./calculus.js'),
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
  shown = () =>
    ['#numbers', '#state', '#entry', '#lines', '#reply', '#ask', '#tip', '#snippet']
      .map((what) => $(what).innerHTML + ' ' + $(what).textContent)
      .join(' ')
function check(words) {
  assert.deepEqual(wrong.splice(0), [], words + ': the pen got a strange number')
  const bad = /.{0,40}(NaN|undefined|Infinity|null|\[object).{0,20}/.exec(shown())
  assert.ok(!bad, `${words}: ${bad?.[0]}`)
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
test('every question can be solved, and none is solved before', () => {
  const heard = new Set()
  const go = (words) => {
    for (let i = 0; i < 6; i++) {
      words[1]()
      for (let k = 0; k < i; k++) $('#another').onclick()
      const question = $('#ask').textContent
      assert.ok(!solved(), `${words[0]}: "${question}" is solved before`)
      heard.add(question)
      $('#hint').onclick()
      assert.ok(solved(), `${words[0]}: "${question}" cannot be solved`)
      check(words[0] + ', ' + question)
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
  $('#hint').onclick()
  choose('smooth 3')
  assert.notEqual($('#ask').textContent, question)
})
test('people can type a function, and a mistake keeps the last one', () => {
  open('slope')
  const type = (id, text) => {
    const input = $(id)
    input.focus()
    input.value = text
    input.oninput()
  }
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
  assert.match($('#state').textContent, /3x² − 1/)
  type('#x0-text', '1/2')
  assert.equal(s.x0, 0.5)
  type('#h-text', '0')
  assert.equal(s.h, 1)
  $('#h-text').blur()
  assert.equal($('#h-text').value, '1')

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
  calm.matches = true
})
