import { test } from 'node:test'
import assert from 'node:assert/strict'
import { invent } from './invent.mjs'

// Every run gets the same random numbers.
let seed = 7
Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647

// The film needs a page, so here is a very small one.
class Element {
  children = []
  parentElement = null
  text = ''
  className = ''
  style = { setProperty() {}, removeProperty() {} }
  classList = { toggle() {}, add() {}, remove() {} }
  get textContent() {
    return this.text + this.children.map((child) => child.textContent).join('')
  }
  set textContent(text) {
    this.text = text
    this.children = []
  }
  append(child) {
    child.parentElement = this
    this.children.push(child)
  }
  replaceChildren() {
    this.children = []
  }
  before(box) {
    boxes.push(box)
  }
}
let boxes, cells, badges
const verdict = new Element()
globalThis.matchMedia = () => ({ matches: false })
globalThis.ResizeObserver = class {}
globalThis.document = {
  createElement: () => new Element(),
  querySelectorAll: (what) => (what === '#rows .cells' ? cells : what === '.badge' ? badges : []),
  querySelector: (what) =>
    what === '.verdict'
      ? verdict
      : what === '#icons'
        ? { content: { querySelector: () => ({ innerHTML: '' }) } }
        : new Element(),
}
const { shoot } = await import('./film.js')
const film = (...texts) => {
  boxes = []
  badges = texts.map(() => new Element())
  cells = texts.map(() => {
    const el = new Element()
    new Element().append(el)
    return el
  })
  return shoot({ texts, at: 0 })
}

function check(made, texts) {
  const { shots, flights, places, answers, values, result, end } = made
  let time = 0
  const inside = ([from, to], { start, end }) => from >= start && to > from && to <= end + 1e-9,
    flat = (rows) => rows.every((row) => row.every(Number.isFinite))
  for (const shot of shots) {
    assert.ok(Math.abs(shot.start - time) < 1e-9 && shot.end > shot.start, texts + ': a gap in the film')
    assert.ok(shot.title && shot.text, texts + ': a step without words')
    time = shot.end
    for (const i of shot.rows ?? []) assert.ok(i in cells, `${texts}: there is no row ${i}`)
    // A line moves or shines while its step is running, and it starts where the last one ended.
    for (const window of [shot.move, shot.shine])
      assert.ok(!window || inside(window, shot), `${texts}: ${shot.title} takes too long`)
    if (shot.move) {
      const { before, after, says } = shot
      assert.ok(flat(before) && flat(after) && before.length === after.length, texts)
      before.forEach((row, i) => assert.equal(row.length, after[i].length, texts))
      assert.ok(!says || says.length === after.length, texts)
    }
    for (const { answer, at } of shot.close ?? [])
      assert.ok(answer in answers && at >= shot.start && at <= shot.end, texts)
    if (shot.verdict) assert.ok(shot === shots.at(-1) && shot.verdict < shot.end, texts)
  }
  // Multiplying a row of a system does not move its line, so only curves go on exactly like this.
  const moves = made.tape ? shots.filter(({ move }) => move) : []
  moves.slice(1).forEach(({ before }, i) => assert.deepEqual(before, moves[i].after, texts))
  assert.equal(end, time)
  assert.ok(end < 60, `${texts} takes ${end} seconds`)
  for (const { start, end: land } of flights) assert.ok(start >= 0 && land > start && land <= end)
  for (const { looks } of places)
    looks.forEach(({ at }, i) => assert.ok(!i || at >= looks[i - 1].at, texts + ': a number comes too early'))
  // Every number has reached its box.
  const known = answers?.length || result === 'one'
  if (known) assert.ok(!boxes.some((box) => box.textContent.endsWith('?')), texts + ': an empty box')
  assert.equal(
    boxes.length,
    answers ? Math.max(1, answers.length) : Object.keys(values).length || boxes.length,
  )
}

test('the films of the first equations', () => {
  const pair = film('x² + y² = 25', 'y = x + 1')
  check(pair, 'circle and line')
  assert.equal(pair.kind, 'circle')
  assert.deepEqual(
    pair.shots.map(({ title }) => title),
    ['Put y in', 'Tidy up', 'Split it into brackets', 'One bracket is 0', 'Now y', 'Both fit'],
  )
  // Every place shows a question mark first.
  assert.deepEqual(
    boxes.map((box) => box.textContent.replaceAll('\u00a0', ' ')),
    ['x = ?−4y = ?−3', 'x = ?3y = ?4'],
  )
  assert.equal(film('3x − 4 = x + 2').kind, 1)
  assert.equal(film('x³ − 4x = x² − 4').kind, 3)
  assert.equal(film('2x + y = 7', 'x − y = 2').kind, 'lines')
  assert.equal(film('x + y + z = 6', '2x − y + z = 3', 'x + 2y − z = 2').kind, 'planes')
})
test('new numbers always give a good film', () => {
  for (const kind of [1, 2, 3, 'lines', 'planes', 'parabola', 'circle', 'circles', 'mix'])
    for (let i = 0; i < 60; i++) {
      const texts = invent(kind),
        made = film(...texts)
      check(made, texts.join(' and '))
      assert.equal(made.kind, kind, texts.join(' and '))
    }
})
test('films without an answer end with a verdict', () => {
  for (const [texts, words] of [
    [['x² + y² = 4', 'y = x + 7'], 'No solution'],
    [['x² + y² = 25', 'x² + y² = 9'], 'No solution'],
    [['x² + y² = −4', 'y = x'], 'No solution'],
    [['x² + y² = 4', '2x² + 2y² = 8'], 'Endless solutions'],
    [['xy = 0', 'x² = 0'], 'Endless solutions'],
    [['x² = −4'], 'No solution'],
    [['x + y = 1', 'x + y = 2'], 'No solution'],
  ]) {
    check(film(...texts), texts.join(' and '))
    assert.equal(verdict.textContent, words, texts.join(' and '))
  }
})
