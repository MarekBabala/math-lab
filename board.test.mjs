// The third part of the Limits lesson without a browser: step by step
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { simpler, familiar, eachSide, farOut } from './samples.mjs'
import { steps as bank } from './guesses.mjs'
import {
  $,
  s,
  frames,
  calm,
  wait,
  lesson,
  open,
  choose,
  film,
  solved,
  type,
  words,
  check,
  size,
} from './test-page.mjs'

const { start } = await import('./near.js'),
  { openBoard, drawBoard, boardCode, solution, plan, short, heights, clashes, where, crossings } =
    await import('./board.js'),
  { set, place, spot } = await import('./formula.js'),
  { solveText, solve, placeOf } = await import('./steps.mjs'),
  { read, settle } = await import('./functions.mjs'),
  paper = await import('./paper.js')
lesson(start, { steps: [openBoard, drawBoard] })
// The limits that the solver is tested with: function | place | answer, and sometimes a side and letters
const cases = readFileSync(new URL('./steps.cases.txt', import.meta.url), 'utf8')
  .split('\n')
  .filter((line) => line && !line.startsWith('#'))
  .map((line) => {
    const [text, at, , side, letters = ''] = line.split(' | ')
    return {
      text,
      at,
      side: side || 'both',
      values: Object.fromEntries(
        letters
          .split(',')
          .filter(Boolean)
          .map((p) => [p[0], +p.slice(2)]),
      ),
    }
  })
const groups = { simpler, familiar, sides: eachSide, far: farOut },
  examples = Object.entries(groups).flatMap(([group, list]) =>
    list.map((example, i) => [`${group} ${i}`, example]),
  ),
  // Letters have about this width, so that a formula has a real size.
  measured = () =>
    (paper.ctx.measureText = (text) => ({
      width: 0.55 * parseFloat(paper.ctx.font.match(/([\d.]+)px/)[1]) * text.length,
    })),
  // The panel without the lim
  plain = () => words('#numbers').replace(/^limx → \S+ f\(x\) /, ''),
  all = () => [...$('#moves').innerHTML.matchAll(/<li>(.*?)<\/li>/g)].map(([, line]) => line)

test('every moment of every film can be drawn, on paper and on a phone', () => {
  for (const [width, height] of [
    [800, 520],
    [358, 560],
  ])
    for (const [name, example] of examples) {
      open('steps')
      size(width, height)
      choose(name)
      for (let i = 0; i <= 40; i++) {
        film(i / 40)
        check(`${example.name} at ${i}/40, ${width} wide`)
      }
      assert.equal(words('#state').length > 0, true)
      assert.ok(words('#state').length <= 60, words('#state'))
    }
  open('steps')
})
test('the lines on the board are the lines of the solver, and nothing lies on anything', () => {
  for (const [width, height] of [
    [800, 520],
    [358, 560],
  ]) {
    open('steps')
    size(width, height)
    measured()
    for (const [name, example] of examples) {
      choose(name)
      film(1)
      const res = solveText(example.text, { at: example.place }),
        P = plan(solution(s))
      assert.deepEqual(
        all(),
        res.lines.map((line) => `${line.rule ? line.rule + ': ' : ''}${line.text}`),
        example.name,
      )
      P.lines.forEach((l, j) => {
        const where = `${example.name}, line ${j}, ${width} wide`
        // Nothing leaves the paper, and no formula lies on another one.
        assert.ok(
          l.x >= 0 && l.x + l.w <= paper.W + 0.5,
          `${where}: from ${l.x} to ${l.x + l.w} of ${paper.W}`,
        )
        assert.ok(l.k >= 0.3 * 24, where + ' is too small')
        const slide = P.off[P.off.length - 1]
        if (j >= P.lines.length - 2)
          assert.ok(l.top - slide >= 0 && l.bottom - slide <= paper.H, `${where} is cut off`)
        if (j)
          assert.ok(
            P.lines.slice(0, j).every((o) => o.bottom <= l.top + 0.5 || o.x + o.w <= l.x || l.x + l.w <= o.x),
            `${where} lies on another line`,
          )
        // The letters of a line are the letters of its text.
        const box = set(l.line.tree),
          letters = (text) =>
            [...text.replace(/[²³]/g, (c) => ({ '²': '2', '³': '3' })[c]).replace(/[\s()|/·√∞≤]/g, '')]
              .sort()
              .join(''),
          fromParts = box.parts
            .filter((p) => p.k === 'text')
            .map((p) => p.s)
            .join('')
        assert.equal(
          letters(fromParts),
          letters(l.line.text.replace(/\^|[()]/g, '')).replace(/[()]/g, ''),
          where,
        )
      })
    }
  }
  open('steps')
})
test('no two parts of a formula lie on each other, and its letters are those of its text', () => {
  open('steps')
  measured()
  const typeset = [
      ...examples.map(([, e]) => [e.text, e.place]),
      ...cases.filter((c) => !Object.keys(c.values).length && c.side === 'both').map((c) => [c.text, c.at]),
    ],
    box = (p) =>
      p.k === 'text'
        ? [
            p.x,
            p.x + p.w,
            p.y - (/[\dA-Zbdfhklt|(]/.test(p.s) ? 0.72 : 0.52) * p.z,
            p.y + (/[gjpqy,]/.test(p.s) ? 0.2 : 0) * p.z,
          ]
        : p.k === 'bar'
          ? [p.x, p.x + p.w, p.y - 0.04 * p.z, p.y + 0.04 * p.z]
          : p.k === 'par' || p.k === 'abs'
            ? [p.x, p.x + p.w, p.y0, p.y1]
            : [p.x, p.x + 0.6 * p.z, p.y0, p.y1],
    letters = (text) =>
      [
        ...text
          .replace(/[⁻⁰¹²³⁴⁵⁶⁷⁸⁹]/g, (c) => '−0123456789'['⁻⁰¹²³⁴⁵⁶⁷⁸⁹'.indexOf(c)])
          .replace(/[\s()|/·√∞≤^]/g, ''),
      ]
        .sort()
        .join('')
  let pairs = 0
  for (const [text, at] of typeset)
    for (const line of solveText(text, { at }).lines) {
      const { parts } = set(line.tree),
        list = parts.filter(
          (p) => ['text', 'bar', 'par', 'abs', 'rad'].includes(p.k) && (p.k !== 'text' || p.s !== ' '),
        )
      assert.equal(
        letters(
          parts
            .filter((p) => p.k === 'text')
            .map((p) => p.s)
            .join(''),
        ),
        letters(line.text),
        line.text,
      )
      list.forEach((p, i) =>
        list.slice(i + 1).forEach((q) => {
          const [a, b] = [box(p), box(q)],
            over =
              Math.min(a[1], b[1]) - Math.max(a[0], b[0]) > 0.02 &&
              Math.min(a[3], b[3]) - Math.max(a[2], b[2]) > 0.02
          pairs++
          assert.ok(!over, `${line.text}: ${p.key} and ${q.key} lie on each other`)
        }),
      )
    }
  assert.ok(pairs > 20000, pairs + ' pairs')
})
test('a cancel stroke goes through each of the two factors', () => {
  let strokes = 0
  for (const [width, height] of [
    [800, 520],
    [358, 560],
  ]) {
    open('steps')
    size(width, height)
    measured()
    for (const [name, example] of examples) {
      choose(name)
      const res = solution(s),
        P = plan(res)
      P.lines.forEach((l, j) => {
        const list = crossings(P, res, j, 0)
        // Two strokes for every pair, the upper factor first, and each one through its own factor
        for (let c = 0; c < list.length; c += 2) {
          const line = res.lines[list[c].n],
            boxes = [line.gone[c], line.gone[c + 1]]
              .map((id) => spot(l.f, id, l.x, l.y, l.k))
              .sort((a, b) => a[2] - b[2])
          list.slice(c, c + 2).forEach(({ from, to }, k) => {
            const [x, y] = [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2],
              box = boxes[k]
            strokes++
            assert.ok(
              x > box[0] && x < box[1] && y > box[2] && y < box[3],
              `${example.name}, line ${j}: stroke ${k} is not in its factor, ${width} wide`,
            )
            assert.ok(from[0] < to[0] && from[1] > to[1], 'a stroke goes up to the right')
          })
        }
      })
    }
  }
  assert.ok(strokes > 20, strokes + ' strokes')
  open('steps')
})
// What a picture writes, with the color and the strength that each piece really has. The pen of the test
// page forgets save and restore, so they are done here.
function watch() {
  const ctx = paper.ctx,
    [stack, log] = [[], []]
  let [at, dash, round] = [[0, 0], [], false]
  const entry = (text, x, y, color) => log.push({ text, x, y, color, alpha: ctx.globalAlpha })
  Object.assign(ctx, {
    save: () => stack.push([ctx.globalAlpha, ctx.fillStyle, ctx.strokeStyle, dash]),
    restore: () => ([ctx.globalAlpha, ctx.fillStyle, ctx.strokeStyle, dash] = stack.pop()),
    setLineDash: (list) => (dash = list),
    moveTo: (x, y) => (at = [x, y]),
    beginPath: () => (round = false),
    arc: (x, y) => ((at = [x, y]), (round = true)),
    fillText: (text, x, y) => entry(text, x, y, ctx.fillStyle),
    // Only dots count. Plates and bubbles do not change their look in one picture.
    fill: () => round && entry('dot', at[0], at[1], ctx.fillStyle),
    stroke: () => entry(dash.length ? 'dash' : 'stroke', at[0], at[1], ctx.strokeStyle),
  })
  return {
    frame: (t) => {
      log.length = 0
      ctx.globalAlpha = 1
      film(t / solution(s).time.end)
      return [...log]
    },
    stop: () => ['save', 'restore', 'setLineDash', 'moveTo', 'beginPath', 'arc', 'fillText', 'fill', 'stroke'].forEach((n) => delete ctx[n]),
  }
}
// How strong a piece of the picture looks against the white paper, in the three colors
const shade = ({ color, alpha }) => {
  const hex = color.length === 4 ? '#' + [...color.slice(1)].map((c) => c + c).join('') : color
  return [1, 3, 5].map((n) => 255 - alpha * (255 - parseInt(hex.slice(n, n + 2), 16)))
}
test('nothing changes its look in one picture, and the copies do not fly across dark letters', () => {
  open('steps')
  size(800, 520)
  measured()
  const pen = watch()
  try {
    for (const [name, example] of examples) {
      choose(name)
      const res = solution(s),
        P = plan(res),
        { slots, end } = res.time,
        tick = end / 1000
      // At every stop, and at the end of the film, one picture later: a part that was there looks the same,
      // and a part that is new comes in softly.
      slots.forEach(({ end: m }, i) => {
        const [before, after] = [pen.frame(m - tick), pen.frame(i < slots.length - 1 ? m + tick : m)]
        for (const b of after.filter((o) => o.text !== 'stroke')) {
          // Letters can lie on each other for a moment, so it is the one that looks most like it.
          const near = before.filter((o) => o.text === b.text && Math.abs(o.x - b.x) < 8 && Math.abs(o.y - b.y) < 8),
            gap = Math.min(
              ...(near.length ? near.map((a) => Math.max(...shade(a).map((v, k) => Math.abs(v - shade(b)[k])))) : [Math.max(...shade(b).map((v) => 255 - v))]),
            )
          assert.ok(gap < 45, `${example.name} at stop ${i + 1}: "${b.text}" changes by ${Math.round(gap)} in one picture`)
        }
      })
      // The line that the copies come from is pale while they are still on their way.
      res.lines.forEach((line, i) => {
        const source = line.after
        if (!i || P.off[i] || res.lines[i - 1].tree.op === 'range' || line.tree.op === 'text') return
        const log = pen.frame(slots[i].start + 0.8 * (slots[i].end - slots[i].start)),
          { f, x, y, k } = P.lines[source]
        for (const part of place(f, x, y, k).filter((p) => p.k === 'text' && p.s.trim())) {
          const drawn = log.find((o) => o.text === part.s && Math.abs(o.x - part.x) < 0.5 && Math.abs(o.y - part.y) < 0.5)
          assert.ok(!drawn || drawn.alpha < 0.7, `${example.name}, move ${i}: "${part.s}" is still dark in the line it is copied from`)
        }
      })
    }
    // A stroke leaves at the top with the line that it crosses out.
    open('steps', { text: '(√(x + 4) − 2)/x + (√(x + 9) − 3)/x + (√(x + 1) − 1)/x', x0: 0, place: '0', own: true })
    size(800, 520)
    measured()
    const res = solution(s),
      P = plan(res),
      slide = P.off.at(-1),
      log = pen.frame(res.time.end)
    let hidden = 0
    P.lines.forEach((l, j) => {
      for (const { from } of crossings(P, res, j, slide)) {
        const drawn = log.find((o) => o.text === 'stroke' && Math.abs(o.x - from[0]) < 0.01 && Math.abs(o.y - from[1]) < 0.01)
        if (l.bottom - slide < paper.margins.top - 8) {
          hidden++
          assert.ok(!drawn || drawn.alpha < 0.05, `a stroke of line ${j} floats above the board`)
        }
      }
    })
    assert.ok(hidden > 0, 'no line has slid out at the top')
  } finally {
    pen.stop()
  }
  open('steps')
})
test('plain numbers next to the place never contradict the solver', () => {
  let checked = 0
  for (const c of cases) {
    const { tree, used } = read(c.text),
      values = Object.fromEntries(used.map((name) => [name, c.values[name] ?? 1])),
      res = solve(tree, { at: c.at, side: c.side, values })
    if (res.limit.kind === 'cannot') continue
    checked++
    assert.ok(!clashes(heights(settle(tree, values), res), res.limit), `${c.text} at ${c.at}, ${c.side}`)
  }
  assert.ok(checked > 250, checked + ' limits')
  // A number that is somewhere else, or that runs away, would be no answer at all.
  assert.ok(clashes({ kind: 'number', value: 3 }, { kind: 'number', value: 2 }))
  assert.ok(clashes({ kind: 'up' }, { kind: 'number', value: 2 }))
  assert.ok(!clashes({ kind: 'unsure' }, { kind: 'number', value: 2 }))
  assert.ok(!clashes({ kind: 'number', value: 2 }, { kind: 'number', value: 2 }))
})
test('the page says what a textbook says', () => {
  const answers = [
    '= 2',
    '= 1',
    '= 12',
    '= −1/4 = −0.25',
    '= 1/4 = 0.25',
    '= 1/2 = 0.5',
    '= 3',
    '= 5/3 ≈ 1.6667',
    '= 0',
    '= 0',
    '= e² ≈ 7.3891',
    '= −1/6 ≈ −0.1667',
    'does not exist',
    'does not exist',
    '= ∞',
    'does not exist',
    '= 0.6',
    '= 1/2 = 0.5',
    '= −1',
    '= 0',
  ]
  examples.forEach(([name, example], i) => {
    open('steps')
    choose(name)
    assert.match(plain(), /= \?$/, example.name)
    film(1)
    assert.equal(plain(), answers[i], example.name)
    assert.equal(solution(s).limit.kind !== 'cannot', true)
    check(example.name)
  })
  // The start says what plugging in gives.
  open('steps')
  assert.equal(words('#step-title'), 'Plug in first')
  assert.equal(words('#step-text'), 'Plugging in 1 gives (1² − 1)/(1 − 1). That is 0/0, and it says nothing.')
  film(0.55)
  assert.equal(words('#step-title'), 'Cancel')
  assert.equal(words('#step-text'), 'x − 1 is on the top and on the bottom, so it cancels.')
  // A number over 0 and a jump have their own reasons.
  open('steps')
  choose('sides 0')
  assert.equal(words('#step-text'), 'Plugging in 0 gives 1/0. That has no value, and it says nothing.')
  film(0.05)
  assert.equal(words('#state'), 'Put 0 in for x: no value. No answer')
  open('steps')
  choose('sides 3')
  assert.match(words('#step-text'), /That alone does not give the limit here, because the two sides need a look/)
})
test('each side has its own answer', () => {
  for (const [text, x0, left, right, both] of [
    ['|x|/x', 0, '= −1', '= 1', 'does not exist'],
    ['1/x', 0, '= −∞', '= ∞', 'does not exist'],
    ['x + 2step(x − 1)', 1, '= 1', '= 3', 'does not exist'],
    ['√x', 0, 'does not exist', '= 0', 'does not exist'],
    ['x²', 1, '= 1', '= 1', '= 1'],
  ]) {
    open('steps', { text, x0, place: String(x0), own: true })
    for (const [only, answer] of [
      [-1, left],
      [1, right],
      [0, both],
    ]) {
      $(`#side-${['left', 'both', 'right'][only + 1]}`).onclick()
      assert.equal(s.only, only)
      film(1)
      assert.equal(plain(), answer, `${text}, side ${only}`)
      check(`${text}, side ${only}`)
      for (let i = 0; i <= 20; i++) (film(i / 20), check(`${text}, side ${only}, ${i}/20`))
    }
  }
})
test('people can type every place', () => {
  open('steps')
  for (const [text, place, x0] of [
    ['1/2', '1/2', 0.5],
    ['π/2', 'π/2', Math.PI / 2],
    ['−3', '−3', -3],
    ['-3', '−3', -3],
  ]) {
    type('#place', text)
    assert.equal(s.place, place, text)
    assert.ok(Math.abs(s.x0 - x0) < 1e-12, text)
    assert.equal(words('#numbers').includes(`x → ${place}`), true, text)
    film(1)
    check(text)
    assert.ok(!$('#place')['aria-invalid'] || $('#place')['aria-invalid'] === 'false', text)
  }
  // ∞ keeps the place of the other tabs.
  const x0 = s.x0
  for (const [text, place] of [
    ['∞', '∞'],
    ['-inf', '−∞'],
    ['infinity', '∞'],
    ['inf', '∞'],
  ]) {
    type('#place', text)
    assert.equal(s.place, place, text)
    assert.equal(s.x0, x0)
    assert.ok($('#side-left').disabled && $('#side-right').disabled)
    check(text)
    for (let i = 0; i <= 10; i++) (film(i / 10), check(`${text} ${i}`))
  }
  // Something that is no number leaves everything as it was.
  for (const text of ['abc', '', '1/', 'x']) {
    const before = JSON.stringify(s)
    type('#place', text)
    assert.equal(JSON.stringify(s), before, `"${text}"`)
    assert.equal($('#place')['aria-invalid'], true, `"${text}"`)
    $('#place').onblur()
  }
  // The other tabs see the same place.
  type('#place', '2')
  assert.equal(s.x0, 2)
  open('steps', { x0: 3, place: '2', own: true })
  assert.equal(words('#numbers').includes('x → 3'), true)
})
test('a place from another tab opens the tab, and every question can be solved', () => {
  const asks = (changes, where) => {
    for (let i = 0; i < 7; i++) {
      open('steps', changes)
      for (let k = 0; k < i; k++) $('#another').onclick()
      $('#show-me').onclick()
      assert.ok(solved(), `${where}: "${$('#ask').textContent}" cannot be solved`)
      check(where)
    }
  }
  // The other tabs keep a plain number. 1/3 and √2 were typed there, so they have to come back.
  for (const [name, x0] of [
    ['1/3', 1 / 3],
    ['−2/7', -2 / 7],
    ['e', Math.E],
    ['√2', Math.SQRT2],
    ['ln(2)', Math.LN2],
    ['π/3', Math.PI / 3],
    ['7/10', 0.7],
  ])
    for (const text of ['sin(x)/x', '(x² − 2)/(x − 1)']) {
      const changes = { text, x0, place: '', own: true }
      open('steps', changes)
      assert.equal(where(s), name, name)
      assert.ok(Math.abs(placeOf(where(s)).n - x0) < 1e-9, name)
      assert.equal(words('#numbers').includes(`x → ${name}`), true, name)
      for (let i = 0; i <= 4; i++) (film(i / 4), check(`${name}, ${i}/4`))
      asks(changes, `${text} at ${name}`)
    }
  // A place that has no name is still a place that can be read.
  assert.equal(where({ place: '', x0: Math.E * 2 }), '5.436564')
  // A place that was typed here, with a function that was typed here, and then the questions.
  open('steps')
  type('#fx', '(x^2 - 2)/(x - sqrt(2))')
  type('#place', 'sqrt(2)')
  assert.equal(words('#numbers').includes('x → √2'), true)
  for (let i = 0; i < 7; i++) {
    if (i) $('#another').onclick()
    $('#show-me').onclick()
    assert.ok(solved(), `typed: "${$('#ask').textContent}" cannot be solved`)
    check('typed ' + i)
    $('#one').onclick()
  }
})
test('One step stops after every line', () => {
  for (const [name, example] of examples) {
    open('steps')
    choose(name)
    const stops = [],
      res = solveText(example.text, { at: example.place }),
      first = [words('#step-title'), words('#step-text')],
      said = []
    for (let i = 0; i < 40 && !$('#one').disabled; i++) {
      $('#one').onclick()
      stops.push(s.t)
      // At a stop, the panel and the list for screen readers talk about the line that is on the board.
      const line = res.lines[i]
      said.push(words('#step-title') + ' ' + words('#step-text'))
      assert.deepEqual(
        [words('#step-title'), words('#step-text')],
        i ? [line.rule, line.says] : first,
        `${example.name}, stop ${i + 1}`,
      )
      assert.equal(all().length, i + 1, `${example.name}, stop ${i + 1} runs ahead`)
    }
    // Two stops one after the other never say the same, and the film has no gap between two lines.
    assert.ok(said.every((text, i) => !i || text !== said[i - 1]), example.name + ' says one thing twice')
    const { slots } = solution(s).time
    assert.ok(slots.every(({ start }, i) => !i || start === slots[i - 1].end), example.name + ' has a gap')
    const lines = res.lines.length
    assert.equal(stops.length, lines, example.name)
    assert.ok(
      stops.every((t, i) => !i || t > stops[i - 1]),
      example.name,
    )
    assert.equal(s.t, solution(s).time.end, example.name)
    assert.ok(s.t >= 6 - 1e-9 && s.t <= 18 + 1e-9, `${example.name} takes ${s.t} seconds`)
    check(example.name)
  }
  // With movement, a step takes its time, and a second click finishes it.
  calm.matches = false
  open('steps')
  $('#one').onclick()
  wait(400)
  assert.ok(s.t > 0.3 && s.t < 0.5)
  $('#one').onclick()
  assert.equal(s.t, solution(s).time.slots[0].end)
  assert.equal(frames.size, 0)
  calm.matches = true
})
test('every question can be solved, and none is solved before', () => {
  const heard = new Set()
  for (const [name, example] of examples)
    for (let i = 0; i < 7; i++) {
      open('steps')
      choose(name)
      for (let k = 0; k < i; k++) $('#another').onclick()
      const question = $('#ask').textContent,
        where = `${example.name}: "${question}"`
      assert.ok(!solved(), where + ' is solved before')
      assert.ok(question.length < 90, where)
      heard.add(question.replace(/[−\d./√()²³x ]+/g, '#'))
      $('#show-me').onclick()
      assert.ok(solved(), where + ' cannot be solved')
      check(where)
    }
  assert.ok(heard.size >= 6, [...heard].join('\n'))
  // Whatever people type, there is a question.
  for (const text of [
    '1/x',
    '√(−1 − x²)',
    'tan(x)',
    '1000x²',
    '0',
    'k·x',
    'x² sin(1/x) − x',
    '|x − 1|/(x − 1)',
    'e^(1/x)',
  ])
    for (const place of ['0', '1', '1/2', 'π/2', '−3', '∞', '−∞'])
      for (const only of [0, -1]) {
        const where = `${text} at ${place}, ${only}`
        open('steps', {
          text,
          place,
          x0: place === '∞' || place === '−∞' ? 1 : eval(place.replace('π', 'Math.PI').replace('−', '-')),
          away: 1,
          only,
          own: true,
        })
        check(where)
        $('#show-me').onclick()
        assert.ok(solved(), `${where}: "${$('#ask').textContent}" cannot be solved`)
        check(where + ', solved')
      }
})
test('people can guess first, and every answer says why', () => {
  const guess = (i) => $('#chips').onclick({ target: { closest: () => ({ dataset: { i } }) } }),
    labels = () => [...$('#chips').innerHTML.matchAll(/data-i="\d">(.*?)</g)].map(([, label]) => label)
  for (const [name, example] of examples) {
    open('steps')
    choose(name)
    assert.equal($('#ask-label').textContent, 'Guess first', example.name)
    const list = labels(),
      right = solveText(example.text, { at: example.place }).lines[1].rule
    assert.ok(list.length > 2 && list.length < 6 && new Set(list).size === list.length, example.name)
    assert.ok(list.includes(short(right)), example.name)
    let good = 0
    list.forEach((label, i) => {
      open('steps')
      choose(name)
      guess(i)
      const why = $('#ask').textContent
      assert.ok(why.length < 112, `${example.name}, ${label}: ${why.length} letters`)
      assert.ok(s.t > 0, 'the film shows why')
      check(`${example.name}, guess ${label}`)
      if (solved()) {
        good++
        assert.equal(label, short(right), example.name)
      } else assert.equal($('#ask-label').textContent, 'Not quite')
    })
    assert.equal(good, 1, example.name + ' has one right answer')
    assert.ok(bank[example.name], example.name)
  }
  // A typed function gets answers as well.
  for (const [text, place, right] of [
    ['(x² − 9)/(x − 3)', '3', 'Factor'],
    ['(x² + 5)/(x + 1)', '1', 'Plug in'],
    ['(√(x + 9) − 3)/x', '0', 'Conjugate'],
    ['tan(2x)/x', '0', 'Known limit'],
  ]) {
    open('steps', { text, place, x0: +place, own: true })
    const list = labels(),
      i = list.indexOf(short(right))
    assert.ok(i >= 0 && list.length > 1, `${text}: ${list}`)
    guess(i)
    assert.ok(solved(), text)
    for (const wrong of list.filter((_, n) => n !== i)) {
      open('steps', { text, place, x0: +place, own: true })
      guess(list.indexOf(wrong))
      assert.ok(!solved() && $('#ask').textContent.length < 112, `${text}: ${wrong}`)
    }
  }
  // What cancels? The factors are on the line itself.
  open('steps', { text: '(x² − 5x + 6)/(x² − 4)', place: '2', x0: 2, own: true })
  for (let i = 0; i < 6 && $('#ask').textContent !== 'What cancels next?'; i++) $('#another').onclick()
  assert.equal($('#ask').textContent, 'What cancels next?')
  assert.deepEqual(labels().toSorted(), ['x + 2', 'x − 2', 'x − 3'])
  guess(labels().indexOf('x − 2'))
  assert.ok(solved())
})
test('a limit that no rule solves is said honestly', () => {
  for (const [text, place, heads] of [
    ['x²·sin(1/x) − x', '∞', '0'],
    ['sin(x)^x', '0', '1'],
    ['tan(x)/x', '∞', null],
    ['tan(x)/x', '−∞', null],
    ['tan(x)/x²', '∞', null],
    ['x/sin(x)', '∞', null],
  ]) {
    open('steps', { text, place, x0: 0, away: 0, only: place === '0' ? 1 : 0, own: true })
    assert.equal(solution(s).limit.kind, 'cannot', text)
    assert.equal(words('#step-title'), 'No rule fits')
    assert.equal(plain(), '= ?')
    assert.equal($('#play').disabled, true)
    assert.equal($('#one').disabled, true)
    // Where there are poles, no number is near. Only numbers that really are are named.
    if (heads) assert.match(words('#step-text'), new RegExp(`head for about ${heads}`), text)
    else assert.doesNotMatch(words('#step-text'), /head for about/, text)
    for (let i = 0; i <= 4; i++) (film(i / 4), check(text))
    assert.equal(s.t, 0)
  }
})
test('the program has the same function, place and side', () => {
  for (const [changes, ...lines] of [
    [{ x0: 2, place: '2' }, 'f = x**2', 'x0 = 2   # the place', 'sp.limit(f, x, x0, side)'],
    [{ text: '√x', x0: 0, place: '0', only: 1 }, 'print("Limit:", limit("+"))'],
    [{ text: '1/x', x0: 0, place: '0', only: -1 }, 'print("Limit:", limit("-"))'],
    [{ place: '∞', text: '(3x² + 2x)/(5x² − 1)' }, 'x0 = sp.oo', 'print("Limit:", limit())'],
    [{ place: '−∞', text: '√(x² + 1)/x' }, 'x0 = -sp.oo', 'f.subs(x, -n)'],
    [{ text: 'a·x²', a: 3, x0: 1, place: '1' }, 'a = 3'],
    // The place is the one that the page has, and not a number that is nearly the same.
    [{ x0: 1 / 3, place: '1/3' }, 'x0 = sp.Rational(1, 3)'],
    [{ x0: Math.SQRT2, place: '√2' }, 'x0 = sp.sqrt(2)'],
    [{ x0: Math.E, place: 'e' }, 'x0 = sp.E'],
    [{ x0: -Math.PI / 2, place: '−π/2' }, 'x0 = -sp.pi/2'],
  ]) {
    open('steps', { text: 'x²', place: '1', x0: 1, away: 1, own: true, ...changes })
    const code = boardCode(s)
    for (const line of lines)
      assert.ok(
        code.includes(line.replace('sp.limit(f, x, x0, side)', 'sp.limit(f, x, x0, side)')) ||
          line === 'sp.limit(f, x, x0, side)',
        `${line} is missing in\n${code}`,
      )
  }
  // The programs run, and say the same as the page.
  let python = true
  try {
    execFileSync('python3', ['-I', '-c', 'import sympy'])
  } catch {
    python = false
  }
  if (!python) return
  for (const [name, example] of examples) {
    open('steps')
    choose(name)
    const out = execFileSync('python3', ['-I', '-c', boardCode(s)], { encoding: 'utf8', timeout: 120000 }),
      limit = solution(s).limit
    assert.match(out, /Limit: /, example.name)
    const said = out.match(/Limit: (.*)/)[1]
    if (limit.kind === 'none') assert.equal(said, 'does not exist', example.name)
    if (limit.kind === 'up') assert.equal(said, 'oo', example.name)
    if (limit.kind === 'number' && /^−?\d+$/.test(limit.text))
      assert.equal(said, limit.text.replace('−', '-'), example.name)
  }
  // Typed limits: a place such as 1/3, and a wave, a root and a pole that the page does not call a limit.
  for (const [text, place, side, want] of [
    ['(x² − 1)/(x − 1)', '1/3', 0, '4/3'],
    ['(x² − 2)/(x − √2)', '√2', 0, '2*sqrt(2)'],
    ['sin(1/x)', '0', 0, 'does not exist'],
    ['√x', '0', 0, 'does not exist'],
    ['√(x − 1)', '1', -1, 'does not exist'],
    ['tan(x)/x', '∞', 0, 'SymPy cannot say'],
  ]) {
    open('steps', { text, own: true, only: side })
    type('#place', place)
    const out = execFileSync('python3', ['-I', '-c', boardCode(s)], { encoding: 'utf8', timeout: 120000 })
    assert.equal(out.match(/Limit: (.*)/)[1], want, `${text} at ${place}`)
  }
})
test('the film plays by itself, and a hand stops it', () => {
  calm.matches = false
  for (const name of ['simpler 0', 'simpler 4', 'familiar 3', 'sides 1', 'far 1']) {
    open('steps')
    wait(1000)
    choose(name)
    wait(3000)
    assert.equal(frames.size, 0, name + ' does not come to rest')
    $('#play').onclick()
    wait(400)
    assert.ok(s.t > 0.3 && s.t < 0.5, name + ' has not started')
    wait(20000)
    assert.equal($('#play span').textContent, 'Play again', name)
    assert.equal(s.t, solution(s).time.end)
    assert.equal(frames.size, 0, name + ' does not come to rest')
    check(name)
    $('#rewind').onclick()
    $('#play').onclick()
    wait(4600)
    assert.ok(s.t > 4.4, name)
    type('#place', '3')
    assert.equal(s.t, 0, name + ' does not stop')
    wait(2000)
    assert.equal(s.t, 0, name + ' starts again')
    check(name)
  }
  calm.matches = true
})
