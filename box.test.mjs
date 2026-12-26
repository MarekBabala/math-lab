// The tab Growing box without a browser: the pieces and their numbers, the film as a function of time, the panel, the questions,
// the hands, the drawing in every state, and the program
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import {
  $,
  s,
  handles,
  lesson,
  open,
  choose,
  film,
  solved,
  press,
  type,
  words,
  check,
  placed,
  size,
  wait,
  calm,
} from './test-page.mjs'

const { compile, read } = await import('./functions.mjs'),
  paper = await import('./paper.js'),
  { start: shared } = await import('./calculus.js'),
  { start, openBox, drawBox, boxCode } = await import('./box.js'),
  { model, planOf, rows, equal } = await import('./boxdraw.js'),
  { pieces, plan, frame, look, adopt, faster, growth, guessOf, from, closest, stepAt } =
    await import('./box.mjs'),
  { box: bank } = await import('./guesses.mjs')
lesson({ ...shared, ...start }, { box: [openBox, drawBox] })

// the buttons above the drawing
const document_ = (kind) => ({
  onclick: () =>
    document
      .querySelectorAll('[data-rule]')
      .find((b) => b.dataset.rule === kind)
      .onclick(),
})
const chips = () => [...$('#chips').innerHTML.matchAll(/data-i="\d">(.*?)</g)].map(([, label]) => label),
  pick = (i) => $('#chips').onclick({ target: { closest: () => ({ dataset: { i } }) } }),
  said = () => $('#state').innerHTML.replace(/<.*?>/g, '').replaceAll('\u00a0', ' ').trim(),
  ask = () => words('#ask').replaceAll('\u00a0', ' '),
  // the three pictures
  // what the pen draws at this moment, as a list of numbers: two pictures that differ have different lists
  sketch = () => {
    const out = [],
      names = ['moveTo', 'lineTo', 'arc', 'roundRect', 'fillRect', 'fill', 'stroke']
    for (const name of names)
      paper.ctx[name] = (...list) =>
        out.push(
          name +
            list.map((v) => (typeof v === 'number' ? v.toFixed(1) : '')).join() +
            (name === 'fill' ? paper.ctx.fillStyle : name === 'stroke' ? paper.ctx.strokeStyle : ''),
        )
    paper.repaint()
    for (const name of names) delete paper.ctx[name]
    return out.join(';')
  },
  // the picture that a button chooses
  total = (list) => list.reduce((sum, { area }) => sum + area, 0),
  near = (a, b, digits = 9) => assert.ok(Math.abs(a - b) < 10 ** -digits, `${a} is not ${b}`)

test('the pieces of a square, a cube and a box, each number checked with SymPy', () => {
  // x = 3 and h = 0.1: two strips 0.3 and a corner 0.01, which are 3.1² − 3²
  const square = pieces([3, 3], [0.1, 0.1])
  assert.deepEqual(
    square.map(({ order }) => order),
    [1, 1, 2],
  )
  square.forEach(({ area }, i) => near(area, [0.3, 0.3, 0.01][i]))
  near(total(square), 3.1 ** 2 - 9, 12)
  // x = 2 and h = 0.1: three slabs 0.4, three bars 0.02 and a corner 0.001: 1.261 = 2.1³ − 2³
  const cube = pieces([2, 2, 2], [0.1, 0.1, 0.1])
  assert.deepEqual(
    cube.map(({ order }) => order),
    [1, 1, 1, 2, 2, 2, 3],
  )
  cube.forEach(({ area }, i) => near(area, [0.4, 0.4, 0.4, 0.02, 0.02, 0.02, 0.001][i]))
  near(total(cube), 1.261, 12)
  // f = x² and g = x at x = 2 with h = 0.1: Δf = 0.41 and Δg = 0.1 give 0.82, 0.4 and 0.041
  const box = pieces([4, 2], [0.41, 0.1])
  ;[0.82, 0.4, 0.041].forEach((area, i) => near(box[i].area, area, 12))
  near(total(box), 4.41 * 2.1 - 8, 12)
  // The corner is never a difference of two large numbers: for h = 0.001 it has no noise
  near(pieces([3, 3], [0.001, 0.001])[2].area, 1e-6, 20)
  // Whatever the sides, the pieces add up to the growth of the area, also for sides that fall or lie below 0
  for (const [L, D] of [
    [
      [3, 5],
      [0.2, -0.3],
    ],
    [
      [-2, 1],
      [0.1, 0.1],
    ],
    [
      [-2, -3],
      [-0.5, 0.25],
    ],
    [
      [0, 4],
      [0.1, 0.1],
    ],
    [
      [1, 2, 3],
      [0.1, -0.2, 0.3],
    ],
  ])
    near(
      total(pieces(L, D)),
      L.map((l, k) => l + D[k]).reduce((a, b) => a * b) - L.reduce((a, b) => a * b),
      9,
    )
})

test('divided by h, the strips settle and the corner is h: the numbers of the plan', () => {
  // x = 3: strips ÷ h = 6 for every h, corner ÷ h = h, corner share 14.286, 1.639, 0.166 and 0.0167 percent
  for (const [h, share] of [
    [1, 14.285714],
    [0.1, 1.639344],
    [0.01, 0.166389],
    [0.001, 0.016664],
  ]) {
    const [a, b, c] = pieces([3, 3], [h, h]),
      [one, two] = rows(model({ kind: 'square', x: 3, h }))
    near((a.area + b.area) / h, 6, 9)
    near(c.area / h, h, 12)
    near((c.area / total([a, b, c])) * 100, share, 5)
    near(
      one.reduce((t, r) => t + r.value, 0),
      6,
      9,
    )
    assert.equal(one.at(0).limit + one.at(1).limit, 6, 'the strips settle on 2x')
    assert.equal(two[0].limit, 0)
  }
  // The cube at x = 2: the slabs are 95.16 percent of the growth at h = 0.1 and 99.50 at h = 0.01
  for (const [h, share] of [
    [0.1, 95.162569],
    [0.01, 99.501663],
  ]) {
    const list = pieces([2, 2, 2], [h, h, h])
    near((total(list.slice(0, 3)) / total(list)) * 100, share, 5)
  }
  // f = x² and g = x at x = 2: the strips settle on f·g′ and g·f′, 4 and 8, which make 12 = 3x²
  const m = model({ kind: 'product', x: 2, h: 0.001, text: 'x²', g: 'x', a: 1, b: 1, c: 1, k: 1 }),
    [strips] = rows(m)
  near(strips[0].limit, 8, 6)
  near(strips[1].limit, 4, 6)
  near(strips[0].value, 8.002, 9)
  near(strips[1].value, 4, 9)
})

test('the film: five steps, none after the shrinking where there is no slope, and a hand takes over where it is', () => {
  const p = plan()
  assert.deepEqual(p.ids, ['split', 'divide', 'shrink', 'limit', 'letters'])
  assert.equal(p.stops.length, 5)
  assert.equal(p.stops.at(-1), p.end)
  assert.deepEqual(plan(false).ids, ['split', 'divide', 'shrink'])
  assert.ok(plan(false).end < p.end)
  // The film starts from the step that was set, unless it is too small to be seen, and ends at 0.001
  assert.equal(from({ h: 0.5 }), 0.5)
  assert.equal(from({ h: 0.005 }), 0.1)
  assert.equal(stepAt({ h: 0.1 }, 0), 0.1)
  assert.equal(stepAt({ h: 0.1 }, 1), closest)
  assert.equal(stepAt({ h: 0.1 }, 0.5), 0.01)
  // A hand takes over the moment and the step of the film
  const t = +(p.start.shrink + 3.3).toFixed(2),
    taken = adopt({ h: 0.1, seen: 0, t }, p)
  assert.equal(taken.seen, t)
  assert.equal(taken.h, look({ h: 0.1, seen: 0, t }, p).h)
  assert.ok(taken.h < 0.1 && taken.h > closest)
  // and the picture that rests is the frame of that moment
  const rest = look({ h: taken.h, seen: taken.seen, t: 0 }, p),
    frozen = frame(p, taken.seen)
  for (const key of ['split', 'named', 'count', 'room', 'bars', 'pale', 'lens', 'symbols'])
    assert.equal(rest[key], frozen[key], key)
  assert.equal(rest.h, taken.h)
})

test('the film never jumps: every amount moves a little between two pictures', () => {
  for (const q of [
    { kind: 'square', x: 3, h: 0.1 },
    { kind: 'square', x: 1, h: 1 },
    { kind: 'cube', x: 2, h: 0.5 },
  ])
    for (const ok of [true, false]) {
      const p = plan(ok)
      let before = look({ ...q, seen: 0, t: 0.001 }, p)
      for (let t = 0.02; t <= p.end; t += 0.02) {
        const now = look({ ...q, seen: 0, t }, p)
        for (const [key, value] of Object.entries(now))
          if (typeof value === 'number' && key !== 'h')
            assert.ok(Math.abs(value - before[key]) < 0.12, `${key} jumps at ${t.toFixed(2)}`)
        // h has two digits. Between two pictures it moves by a few percent and the last digit, never by a jump.
        const quantum = 10 ** (Math.floor(Math.log10(before.h)) - 1)
        assert.ok(
          Math.abs(now.h - before.h) <= 0.05 * before.h + quantum + 1e-12,
          `h jumps at ${t.toFixed(2)}`,
        )
        before = now
      }
      // At the start of a film the picture is where it rested
      const rest = look({ ...q, seen: 0, t: 0 }, p),
        first = look({ ...q, seen: 0, t: 1e-6 }, p)
      for (const key of ['split', 'room', 'bars', 'lens'])
        assert.ok(Math.abs(rest[key] - first[key]) < 1e-3, key)
      assert.equal(look({ ...q, seen: 0, t: p.end }, p).h, closest)
    }
})

test('every answer is short, true for its numbers, and has one right choice', () => {
  const say4 = (n) => String(+n.toPrecision(4))
  for (const list of [
    ...Object.values(bank),
    ...[
      [3, 0.1],
      [4.56, 0.123],
      [1, 1],
      [0.5, 1],
      [1, 0.5],
      [0.5, 0.25],
      [5, 0.001],
      [4.5, 0.0022],
    ].flatMap(([x, h]) => [growth(x, h, say4), faster(x, h, say4)]),
  ]) {
    assert.equal(list.filter(([, , right]) => right).length, 1)
    assert.equal(new Set(list.map(([label]) => label)).size, 4)
    for (const [label, why] of list) assert.ok(why.length <= 111, `${label}: ${why.length} letters`)
  }
  assert.deepEqual(
    growth(3, 0.1, say4).map(([label]) => label),
    ['0.1', '0.3', '0.6', '0.61'],
  )
  // Two answers never stand for one place in the drawing
  for (const list of [...Object.values(bank), growth(3, 0.1, say4), growth(1, 1, say4), growth(0.5, 1, say4)])
    assert.equal(new Set(list.map(([, , , at]) => at)).size, 4)
  // The right one is what the numbers say: x = 3, h = 0.1 for `grow`; f = x² and g = x at 2 for `rule`; x³ at 2; x · x³ at 2
  const right = (key) => bank[key].find(([, , good]) => good)[3]
  near(growth(3, 0.1, say4).find(([, , good]) => good)[3], 3.1 ** 2 - 9, 12)
  // The first question follows x and h: whatever the numbers, the right answer is the growth of the area, and no wrong one is
  for (const [x, h] of [
    [2.5, 0.03],
    [1, 1],
    [0.5, 1],
    [5, 0.001],
  ]) {
    const list = growth(x, h, (n) => n),
      [, , good, area] = list.find(([, , good]) => good)
    near(area, (x + h) ** 2 - x ** 2, 9)
    assert.ok(good && list.filter(([, , good]) => good).length === 1)
  }
  assert.equal(right('rule'), 4 * 1 + 2 * 4)
  assert.equal(right('cube'), 3 * 2 ** 2)
  assert.equal(right('pattern'), 1 * 2 ** 3 + 2 * 3 * 2 ** 2)
  // f′ · g′ = 4, g · f′ = 8 and f′ + g′ = 5 are what the three wrong answers of `rule` say
  assert.deepEqual(
    bank.rule.map(([, , , at]) => at),
    [4, 12, 8, 5],
  )
  // What shrinks by more times: the corner (10 times smaller h makes the strips 10 times and the corner 100 times smaller)
  const list = faster(3, 0.1, (n) => String(+n.toPrecision(6)))
  assert.deepEqual(
    list.map(([label]) => label),
    ['strips', 'corner', 'both the same', 'neither shrinks'],
  )
  assert.match(list[1][1], /the strips go 0\.6 to 0\.06, but the corner 0\.01 to 0\.0001/)
  // The wrong answer is told what is true about it, in the words of the question: it is a matter of how many times, not of how much
  assert.match(
    list[0][1],
    /^The corner shrinks by more times: for h ÷ 10 the strips go 0\.6 to 0\.06, the corner 0\.01 to 0\.0001\.$/,
  )
  assert.ok(!list.some(([, why]) => /falls/.test(why)))
  assert.equal(new Set(list.map(([, , , shares]) => shares.join())).size, 4)
})

// ── The tab ─────────────────────────────────────────────────────────────────
test('the tab opens on the square with its question, and nothing on the page gives the answer away before the guess', () => {
  open('box')
  assert.deepEqual([s.kind, s.x, s.h], ['square', 3, 0.1])
  assert.equal(words('#ask-label'), 'Guess first')
  assert.equal(ask(), 'The side of a square goes from 3 to 3.1. How much does its area grow?')
  assert.deepEqual(chips(), ['0.1', '0.3', '0.6', '0.61'])
  assert.equal(said(), 'A square of side x = 3 grows by h = 0.1.')
  // The panel keeps back every number of the growth, and the paper says only what the question says
  assert.equal(words('#numbers'), '?Strips?Corner?Strips ÷ h?Corner ÷ h?Corner share of the growth?')
  check('first picture')
  const texts = placed.map(({ text }) => text).join(' | ')
  assert.ok(!/0\.61|0\.6\b|0\.3|0\.01\b|\b6\b/.test(texts.slice(texts.lastIndexOf('3² → 3.1²') - 40)), texts)
  assert.match(texts, /3² → 3\.1²/)
  // No film is running, and no number of the growth is written anywhere on the paper
  assert.equal(s.t, 0)
  assert.ok(!handles[0].hidden, 'the hand is there')
})

test('every answer is a gray mark of its own, also when it comes late or a second time', () => {
  const seen = new Map()
  for (const i of [0, 1, 2, 3]) {
    open('box')
    pick(i)
    assert.equal(words('#ask-label'), i === 3 ? 'You got it!' : 'Not quite')
    assert.ok(solved() === (i === 3))
    film(0)
    seen.set(i, sketch())
    assert.ok(
      placed.some(
        ({ text }) => text === 'Your guess: ' + growth(3, 0.1, (n) => String(+n.toPrecision(4)))[i][0],
      ),
      'the mark has its name',
    )
    check('answer ' + i)
  }
  assert.equal(new Set(seen.values()).size, 4, 'two answers left one picture')
  // After the film, and with another answer: the picture has the new mark, not the old one
  open('box')
  pick(1)
  film(1)
  const before = sketch()
  pick(2)
  const after = sketch()
  assert.notEqual(before, after)
  assert.ok(placed.some(({ text }) => text === 'Your guess: 0.6'))
  // The same guess at another moment of the film is not the same picture, but it keeps its name
  film(0.4)
  assert.ok(placed.some(({ text }) => text === 'Your guess: 0.6') || /^[0-9.]/.test(words('#numbers')))
  check('late answers')
})

test('the card divides every piece by h, and the guess is divided with it', () => {
  open('box')
  pick(1)
  const p = planOf(s)
  film((p.start.divide + 3.5) / p.end)
  const texts = placed.map(({ text }) => text)
  assert.ok(texts.includes('strips ÷ h') && texts.includes('corner ÷ h'))
  assert.ok(texts.includes('6'), 'the strips ÷ h')
  assert.ok(
    texts.includes('Your guess ÷ h: 3'),
    'the guess has its name in the card, divided by h like the bars',
  )
  film((p.start.limit + 3) / p.end)
  assert.match(said(), /The strips ÷ h settle on 2x\. The corner ÷ h goes to 0: it holds h twice\./)
  assert.ok(
    placed.some(({ text }) => text === '→ 6'),
    'what the strips settle on',
  )
  assert.ok(
    placed.some(({ text }) => text === '→ 0'),
    'and the corner',
  )
  film(1)
  assert.match(said(), /The same in letters/)
  check('end of the film')
})

test('the cube: three slabs, three bars and a corner, and its question has gray marks of its own', () => {
  open('box', { kind: 'cube' })
  assert.deepEqual([s.x, s.h], [2, 0.1])
  assert.equal(ask(), 'A cube has the edge x = 2. What is the slope of its volume x³ there?')
  assert.deepEqual(chips(), ['6', '8', '12', '24'])
  assert.equal(words('#numbers'), '?Slabs?Corner?Slabs ÷ h?Bars ÷ h?Corner ÷ h?')
  assert.match(said(), /A cube with the edge x = 2 grows by h = 0\.1 on three sides\./)
  const marks = new Set()
  for (const i of [0, 1, 2, 3]) {
    pick(i)
    marks.add(sketch())
    film(0.4)
  }
  assert.equal(marks.size, 4)
  pick(2)
  assert.ok(solved())
  film(1)
  check('cube')
  const p = planOf(s)
  film((p.start.split + 3) / p.end)
  assert.match(
    words('#numbers'),
    /1\.2 \+ 0\.06 \+ 0\.001 = 1\.261Slabs1\.2Corner0\.001Slabs ÷ h= 12Bars ÷ h= 0\.6Corner ÷ h= 0\.01/,
  )
  assert.match(said(), /three slabs, three bars and a corner/)
  film((p.start.limit + 3) / p.end)
  assert.match(
    said(),
    /The slabs ÷ h settle on 3x²\. Bars and corner ÷ h go to 0: they hold h twice or more\./,
  )
  for (const [x, slabs] of [
    [1, 3],
    [3, 27],
    [5, 75],
  ]) {
    s.x = x
    const [row] = rows(model(s))
    near(
      row.reduce((t, r) => t + r.limit, 0),
      slabs,
      9,
    )
  }
})

test('the product: our own examples, and the question about the wrong rule f′ · g′', () => {
  open('box', { kind: 'product' })
  assert.deepEqual([s.text, s.g, s.x], ['x²', 'x', 2])
  assert.equal(ask(), 'A pupil says (f · g)′ = f′ · g′. For f = x² and g = x at 2, what is (f · g)′?')
  assert.deepEqual(chips(), ['4', '12', '8', '5'])
  assert.equal(said(), 'A box 4 by 2. When x grows by h = 0.1, both sides change.')
  assert.equal(words('#numbers'), '?Strips?Corner?Strips ÷ h?Corner ÷ h?')
  const marks = new Set()
  for (const i of [0, 1, 2, 3]) {
    pick(i)
    marks.add(sketch())
    film(0.6)
    assert.ok(
      placed.some(({ text }) => text === 'Your guess: ' + bank.rule[i][0]),
      'the mark has its name',
    )
  }
  assert.equal(marks.size, 4)
  pick(1)
  film(0.35)
  // f = x² and g = x at 2: the strips are 0.82 and 0.4, the corner is 0.041, and the growth 1.261 = 2.1³ − 2³
  assert.match(words('#numbers'), /0\.82 \+ 0\.4 \+ 0\.041 = 1\.261Strips1\.22Corner0\.041/)
  film(1)
  check('product')
  // The list has the pair of the question, then x and x³, the pairs of the brief, and some that fall or have no slope
  choose('pairs 1')
  assert.deepEqual([s.text, s.g], ['x', 'x³'])
  assert.match(ask(), /x · x³ is x⁴\. The box shows its slope at x = 2\./)
  assert.deepEqual(chips(), ['4x³', '4x²', '3x³', '4x'])
  pick(0)
  assert.ok(solved())
  assert.equal(words('#ask-label'), 'You got it!')
  type('#fx', '√x')
  assert.equal(s.text, '√x')
  check('typed')
})

test('a function that has no value, or no slope, is said so and nothing is claimed', () => {
  open('box', { kind: 'product', text: '√x', g: 'x + 1', x: -1, own: true })
  film(0)
  assert.match(said(), /^f has no value at x = −1 or at x \+ h = −0\.9, so there is no box\.$/)
  assert.equal(planOf(s).end, 0)
  assert.equal($('#play').disabled, true)
  assert.match(ask(), /^f or g has no value here/)
  check('no value')
  // The question can solve itself: it moves x to a place where both have a value
  $('#show-me').onclick()
  assert.ok(model(s).ok)
  // |x| has no slope at 0: the box is there, the bars are there, and the film stops where it would say something
  open('box', { kind: 'product', text: '|x|', g: 'x²', x: 0, h: 0.1, own: true })
  const p = planOf(s)
  assert.deepEqual(p.ids, ['split', 'divide', 'shrink'])
  assert.equal(model(s).slope, null)
  const mark = placed.length
  film(1)
  assert.match(said(), /f has a corner at x = 0, so there is no slope, and the bars need not settle\./)
  assert.ok(!placed.slice(mark).some(({ text }) => /^→/.test(text)), 'no number that anything settles on')
  assert.ok(!/settle on/.test(said()))
  check('no slope')
  // The same for a jump and for a curve that is infinitely steep
  for (const [text, x, why] of [
    ['x + 2step(x − 1)', 1, /jumps/],
    ['x^(1/3)', 0, /infinitely steep/],
  ]) {
    open('box', { kind: 'product', text, g: 'x²', x, h: 0.1, own: true })
    film(1)
    assert.match(said(), why)
    assert.deepEqual(planOf(s).ids.length, 3)
  }
})

test('sides that fall or lie below 0 have stripes, and the pieces still add up', () => {
  for (const [text, g, x] of [
    ['1/x', 'x + 2', 1],
    ['x − 3', 'x²', 1],
    ['x²', 'cos(x)', 1],
    ['x', '4 − x', 1],
  ]) {
    open('box', { kind: 'product', text, g, x, h: 0.1, own: true })
    const m = model(s),
      f = (u) => compile(read(text).tree)(u),
      h = compile(read(g).tree)
    near(total(m.list), f(x + 0.1) * h(x + 0.1) - f(x) * h(x), 12)
    film(0.4)
    check(`${text} · ${g}`)
  }
  // A negative piece is drawn with stripes: the pattern is made and used
  open('box', { kind: 'product', text: 'x − 3', g: 'x²', x: 1, h: 0.1, own: true })
  film(0.3)
  assert.ok(model(s).list.some(({ area }) => area < 0))
})

// Where the words of a picture are, as boxes: the fake pen measures 8 pixels for a letter
const boxesOf = (list) =>
  list
    .filter(({ alpha, text }) => alpha > 0.25 && text.trim())
    .map(({ text, x, y, font, align, alpha }) => {
      const size = +/([\d.]+)px/.exec(font)[1],
        wide = 8 * text.length
      return {
        text,
        alpha,
        box: [x - { left: 0, center: wide / 2, right: wide }[align], y - size / 2, wide, size],
      }
    })
const touching = ([x, y, w, h], [a, b, c, d]) =>
  x < a + c - 1 && a < x + w - 1 && y < b + d - 1 && b < y + h - 1

test('no word of a picture lies on another one, in every state of every picture, on paper and on a phone', () => {
  const states = [
    ['square', { x: 3, h: 0.1 }, 1],
    ['square', { x: 1, h: 1 }, 1],
    ['square', { x: 5, h: 0.5 }, 1],
    ['cube', { x: 2, h: 0.1 }, 1],
    ['cube', { x: 3, h: 0.5 }, 1],
    ['product', { text: 'x²', g: 'x', x: 2, h: 0.1 }, 1],
    ['product', { text: '√x', g: 'x + 1', x: 4, h: 0.5 }, 1],
    ['product', { text: '1/x', g: 'x + 2', x: 1, h: 0.1 }, 1],
    ['product', { text: 'x − 3', g: 'x²', x: 1, h: 0.2 }, 1],
  ]
  let words_ = 0
  for (const [width, height] of [
    [800, 520],
    [358, 560],
  ])
    for (const [kind, more, _] of states) {
      open('box', { kind, ...more, own: true, hinted: true, ask: '' })
      size(width, height)
      const p = planOf(s),
        times = [
          0,
          p.stops[0] - 0.01,
          p.stops[1] - 0.01,
          p.start.shrink + 3.3,
          p.stops[2] - 0.01,
          p.stops[3] - 0.01,
          p.end,
        ]
      for (const t of times) {
        placed.length = 0
        film(Math.min(1, t / p.end))
        wait(80)
        const here = `${kind} ${JSON.stringify(more)} at ${t.toFixed(1)} on ${width}`,
          all = boxesOf(placed)
        words_ += all.length
        for (let i = 0; i < all.length; i++)
          for (let j = i + 1; j < all.length; j++)
            assert.ok(!touching(all[i].box, all[j].box), `${here}: "${all[i].text}" touches "${all[j].text}"`)
      }
    }
  assert.ok(words_ > 500, 'there were words to look at: ' + words_)
})

test('the hands: the corner sets x, the small axis of a product sets x, and the arrow keys move it by a tenth', () => {
  open('box')
  film(0)
  assert.equal(handles.length, 1)
  assert.match(handles[0]['aria-label'], /Corner of the box/)
  assert.ok(!handles[0].hidden)
  press(handles[0], 'ArrowRight')
  assert.equal(s.x, 3.1)
  assert.ok(s.hinted && s.own)
  press(handles[0], 'ArrowUp')
  assert.equal(s.x, 3.2)
  press(handles[0], 'ArrowLeft')
  press(handles[0], 'ArrowLeft')
  press(handles[0], 'ArrowLeft')
  assert.equal(s.x, 2.9)
  for (let i = 0; i < 80; i++) press(handles[0], 'ArrowRight')
  assert.equal(s.x, 5, 'x stays where the sliders go')
  for (let i = 0; i < 80; i++) press(handles[0], 'ArrowLeft')
  assert.equal(s.x, 0.5)
  assert.match(said(), /A square of side x = 0\.5/)
  // The hand is gone while the film shows the bars, and it is back when a hand has taken the film over at its start
  film(0.6)
  assert.ok(handles[0].hidden, 'no hand on a box that has stepped back')
  open('box', { kind: 'product' })
  film(0)
  assert.match(handles[0]['aria-label'], /Place x/)
  press(handles[0], 'ArrowRight')
  assert.equal(s.x, 2.1)
  press(handles[0], 'ArrowLeft')
  press(handles[0], 'ArrowLeft')
  assert.equal(s.x, 1.9)
  for (let i = 0; i < 100; i++) press(handles[0], 'ArrowLeft')
  assert.equal(s.x, -5)
  check('the hands')
})

test('x and h: sliders, typed numbers, and what the page refuses', () => {
  open('box')
  film(0)
  const refuse = (id, value) => {
    type(id, value)
    $(id).onkeydown({ key: 'Enter', preventDefault() {} })
    return $('#oops').textContent
  }
  type('#x-text', '4.5')
  assert.equal(s.x, 4.5)
  assert.match(refuse('#x-text', '7'), /Keep x between 0\.5 and 5\./)
  assert.equal(s.x, 4.5)
  assert.match(refuse('#x-text', 'x'), /number/)
  // The slider of x goes where the field goes, and the product has a longer one
  assert.match($('#panel').innerHTML, /id="x" min="0\.5" max="5" step="0\.1"/)
  $('#x').value = 2.5
  $('#x').oninput()
  assert.equal(s.x, 2.5)
  type('#x-text', '4.5')
  type('#h-text', '0.05')
  assert.equal(s.h, 0.05)
  assert.equal($('#h').value, Math.log10(0.05))
  assert.match(refuse('#h-text', '0'), /Keep the step between 0\.001 and 1\./)
  assert.match(refuse('#h-text', '2'), /Keep the step between 0\.001 and 1\./)
  assert.equal(s.h, 0.05)
  // The slider is a scale of powers of ten, and h has two digits
  $('#h').value = -2
  $('#h').oninput()
  assert.equal(s.h, 0.01)
  $('#h').value = -2.65
  $('#h').oninput()
  assert.equal(s.h, 0.0022)
  // The numbers follow: the corner of 4.5 and h = 0.0022 is 0.00000484, and the sum has more digits than the page shows. They
  // wait for the guess of the first question, which follows x and h.
  assert.match(ask(), /The side of a square goes from 4\.5 to 4\.5022\./)
  assert.match(words('#numbers'), /^\?Strips\?Corner/)
  $('#show-me').onclick()
  film(0)
  assert.match(said(), /h = 0\.0022/)
  assert.match(
    words('#numbers'),
    /0\.0099 \+ 0\.0099 \+ 0\.00000484 ≈ 0\.019805Strips0\.0198Corner0\.00000484/,
  )
  // The next question is about what shrinks by more times, which the bars answer and the pieces do not
  $('#show-me').onclick()
  assert.match(ask(), /Which shrinks by more times/)
  assert.match(words('#numbers'), /Strips ÷ h\?/, 'what shrinks by more times is answered by the bars')
  check('typed')
})

test('the questions follow each other, and "Show me" does what a pupil would not know how to do', () => {
  open('box')
  pick(3)
  assert.ok(solved())
  $('#show-me').onclick()
  // The next one is about what falls faster, with numbers made from the picture
  assert.equal(ask(), 'h gets ten times smaller. Which shrinks by more times, the two strips or the corner?')
  assert.deepEqual(chips(), ['strips', 'corner', 'both the same', 'neither shrinks'])
  assert.equal(s.ask, 'faster')
  assert.equal(s.seen, 0)
  pick(0)
  assert.equal(words('#ask-label'), 'Not quite')
  assert.match(
    ask(),
    /The corner shrinks by more times: for h ÷ 10 the strips go 0\.6 to 0\.06, the corner 0\.01 to 0\.0001\./,
  )
  film(0.9)
  // The gray marks stand on both bars: the strips fall to nothing and the corner stays, which is not what the bars do
  assert.ok(placed.some(({ text }) => text === 'Your guess: strips'))
  pick(1)
  assert.ok(solved())
  $('#show-me').onclick()
  // Then the questions for the hands, which "Show me" answers
  assert.match(ask(), /Drag the orange point until the two strips ÷ h make 8\. How long is the side x\?/)
  assert.ok(!solved())
  $('#show-me').onclick()
  assert.equal(s.x, 4)
  assert.ok(solved())
  assert.match(ask(), /^x = 4: each strip ÷ h is x = 4, so the two make 8 = 2x\.$/)
  type('#x-text', '3')
  $('#another').onclick()
  assert.match(ask(), /At x = 3, make h so small that the corner is under 1 percent of the growth\./)
  type('#h-text', '0.06')
  assert.ok(solved())
  assert.match(ask(), /at h = 0\.06 it is 0\.99 %/)
  type('#h-text', '0.07')
  assert.ok(!solved())
  // The last question is for every picture: h down to 0.001
  type('#h-text', '0.1')
  for (let i = 0; i < 6 && !/Drag h down/.test(ask()); i++) $('#another').onclick()
  assert.match(ask(), /Drag h down to 0\.001\. What happens to the corner ÷ h\?/)
  $('#show-me').onclick()
  assert.equal(s.h, 0.001)
  assert.match(ask(), /The corner ÷ h is 0\.001: it fell with h\. The strips ÷ h are still 6\./)
  check('questions')
})

test('Next in the middle of a film opens the next question in a clean state, with nothing of the old film left', () => {
  calm.matches = false
  open('box')
  pick(1)
  wait(2500)
  assert.ok(s.t > 1, 'the film runs')
  $('#show-me').onclick()
  assert.equal(s.t, 0, 'the film has stopped')
  assert.equal(s.seen, 0, 'and the picture is the one of the question')
  assert.equal(s.ask, 'faster')
  wait(500)
  assert.equal(s.t, 0, 'it does not start again by itself')
  assert.match(words('#numbers'), /Strips ÷ h\?Corner ÷ h\?/)
  assert.equal(words('#ask-label'), 'Guess first')
  // The same with "Another question" and a hand in the middle of the film
  open('box')
  $('#play').onclick()
  wait(1500)
  assert.ok(s.t > 1)
  type('#x-text', '3.4')
  assert.equal(s.t, 0)
  assert.ok(s.seen > 1, 'a hand takes the film over where it is, and the new question does not take it back')
  assert.equal(s.x, 3.4)
  calm.matches = true
  film(0)
  check('clean state')
})

test('the three pictures have a button each, and a new picture opens on its own question', () => {
  open('box')
  assert.match($('#tools').innerHTML, /aria-pressed="true">x²<\/button>/)
  const [square, cube, product] = [...$('#tools').innerHTML.matchAll(/data-rule="(\w+)"/g)].map(
    ([, kind]) => kind,
  )
  assert.deepEqual([square, cube, product], ['square', 'cube', 'product'])
  for (const [kind, expected] of [
    ['cube', /A cube has the edge x = 2/],
    ['product', /A pupil says \(f · g\)′ = f′ · g′/],
    ['square', /The side of a square goes from 3 to 3\.1/],
  ]) {
    const button = document_(kind)
    button.onclick()
    assert.equal(s.kind, kind)
    assert.match(ask(), expected)
    assert.equal(s.seen, 0)
    assert.equal(s.t, 0)
  }
  // A hand that has moved x keeps it for the other pictures, and the question then is one that fits
  open('box', { own: true })
  press(handles[0], 'ArrowRight')
  document_('cube').onclick()
  assert.equal(s.x, 3.1)
  assert.match(ask(), /Drag the orange point until the three slabs ÷ h make 27/)
  document_('product').onclick()
  assert.match(ask(), /Drag h down to 0\.001/)
  check('pictures')
})

test('the Python programs have the numbers of the page, and the checks that SymPy can make', () => {
  open('box')
  assert.match(boxCode(s), /grown = sp\.expand\(\(x \+ h\)\*\*2 - x\*\*2\)/)
  assert.match(boxCode(s), /print\("h -> 0:", sp\.limit\(per_h, h, 0, dir="\+-"\)\)/)
  assert.match(boxCode(s), /sp\.nsimplify\(3\)/)
  open('box', { kind: 'cube' })
  assert.match(boxCode(s), /\(x \+ h\)\*\*3 - x\*\*3/)
  assert.match(boxCode(s), /3\*x\*\*2\*h, 3\*x\*h\*\*2, h\*\*3/)
  open('box', { kind: 'product', text: '√x', g: 'x + 1', x: 4, own: true })
  assert.match(boxCode(s), /f = sp\.sqrt\(x\)/)
  assert.match(boxCode(s), /g = x \+ 1/)
  assert.match(boxCode(s), /x0 = sp\.nsimplify\(4\)/)
  assert.match(boxCode(s), /g \* sp\.diff\(f, x\) \+ f \* sp\.diff\(g, x\)/)
  // A slope is the limit from both sides. SymPy takes one side unless it is told, and prints a number for a corner as if it were a slope.
  assert.equal(boxCode(s).match(/sp\.limit\(.*, h, 0, dir="\+-"\)/g).length, 2)
  assert.ok(!/sp\.limit\([^)]*, h, 0\)/.test(boxCode(s)))
})

test('Slope in Calculus links to this proof in one sentence, and the proof links back', () => {
  const slope = readFileSync('slope.js', 'utf8'),
    box = readFileSync('box.js', 'utf8'),
    app = readFileSync('app.js', 'utf8')
  assert.equal(slope.match(/data-module=\\?"proofs\/box\\?"/g).length, 1)
  assert.match(
    slope,
    /Why is the slope of x² equal to 2x\?[^<]*<a href=\\?"#proofs\/box\\?" data-module=\\?"proofs\/box\\?">Growing box<\/a>/,
  )
  assert.equal(box.match(/data-module="calculus\/"/g).length, 1)
  assert.match(app, /id: 'box', name: 'Growing box', icon: 'box'/)
  // A visit of the first tab of Proofs still opens Spot the cheat
  assert.match(app, /id: '', name: 'Spot the cheat'/)
})

test('every question fits into two lines of a tablet, so that the drawing keeps its height when somebody answers', () => {
  const found = new Set()
  for (const change of [
    {},
    { kind: 'cube' },
    { kind: 'product' },
    { kind: 'product', text: 'x', g: 'x³' },
    { kind: 'product', text: '√x', g: 'x', x: -1, own: true },
    { kind: 'cube', x: 2.5, own: true },
  ]) {
    open('box', change)
    for (let i = 0; i < 9; i++) {
      found.add(ask())
      $('#another').onclick?.()
    }
  }
  assert.ok(found.size >= 9, 'the questions were there to be seen: ' + found.size)
  for (const question of found) assert.ok(question.length <= 90, `${question.length} letters: ${question}`)
})

// ── What the page says is true ──────────────────────────────────────────────
// Every number that a state can write: the sides and their growth, the pieces and their sums, and all of these divided by h
const numbersOf = (state) => {
  const h = look(state, planOf(state)).h,
    m = model(state, h),
    list = rows(m, h),
    sum = (row, key) => row.reduce((t, r) => t + (r[key] ?? 0), 0)
  return [
    state.x,
    h,
    ...m.L,
    ...m.D,
    ...m.list.map(({ area }) => area),
    total(m.list),
    ...list.flatMap((row) => [
      sum(row, 'value'),
      sum(row, 'limit'),
      ...row.flatMap((r) => [r.value, r.limit]),
    ]),
  ].filter(Number.isFinite)
}

test('"=" stands only for a number that is on the paper as it is, in the panel, on the slip and in the labels', () => {
  // A very small number has fewer digits on the paper than it has digits of its own
  assert.equal(equal(1.728e-9, 5), '≈')
  assert.equal(equal(1.5129e-6, 5), '≈')
  assert.equal(equal(-1.5129e-6, 5), '≈')
  assert.equal(equal(0.0248457, 4), '≈')
  assert.equal(equal(1e-9, 5), '=')
  assert.equal(equal(4.84e-6, 5), '=')
  assert.equal(equal(0.41, 4), '=')
  assert.equal(equal(-2e-7, 4), '=')
  let rounded = 0,
    exact = 0
  for (const [kind, more] of [
    ['product', { text: '√x', g: 'x + 1', x: 4, h: 0.1 }],
    ['product', { text: 'x²', g: 'cos(x)', x: 1, h: 0.1 }],
    ['product', { text: '1/x', g: 'x + 2', x: 1, h: 0.1 }],
    ['product', { text: 'x', g: 'x³', x: 2, h: 0.1 }],
    ['cube', { x: 2.5, h: 0.03 }],
    ['square', { x: 1.7, h: 0.03 }],
    ['cube', { x: 3, h: 0.0012 }],
  ]) {
    open('box', { kind, ...more, own: true, hinted: true, ask: '' })
    const p = planOf(s)
    for (const t of [
      0,
      ...p.stops,
      p.start.divide + 2,
      p.start.shrink + 1,
      p.start.shrink + 3.3,
      p.start.limit + 1,
    ]) {
      placed.length = 0
      film(Math.min(1, t / p.end))
      wait(80)
      const known = numbersOf(s)
      for (const { text } of placed)
        for (const [, sign, digits] of text.matchAll(/([=≈]) −?(\d[\d.]*)(?![\d.·⁰-⁹])/g)) {
          const [near] = known.map(Math.abs).sort((a, b) => Math.abs(a - digits) - Math.abs(b - digits))
          if (near === undefined || Math.abs(near - digits) > 1e-3 * digits) continue
          const same = Math.abs(near - digits) <= 1e-11 * digits + 1e-14
          sign === '=' ? exact++ : rounded++
          if (sign === '=')
            assert.ok(same, `${kind} ${JSON.stringify(more)} at ${t}: "${text}" says = for ${near}`)
        }
    }
  }
  assert.ok(rounded > 40 && exact > 40, `there were signs to look at: ${rounded} and ${exact}`)
  // The slip, the labels and the panel say the same: √x · (x + 1) at x = 4 grows by 0.1
  open('box', { kind: 'product', text: '√x', g: 'x + 1', x: 4, h: 0.1, own: true, hinted: true, ask: '' })
  const p = planOf(s),
    at = (t) => {
      placed.length = 0
      film(t / p.end)
      return placed.map(({ text }) => text)
    }
  assert.ok(at(0).includes('Δf ≈ 0.02485'), 'f grows by 0.0248457…')
  assert.ok(
    at(0).includes('f = 2') && at(0).includes('g = 5') && at(0).includes('Δg = 0.1'),
    'what is exact stays',
  )
  assert.ok(at(p.stops[1]).includes('strips ÷ h ≈ 3.2423'))
  assert.match(words('#numbers'), /Strips ÷ h≈ 3\.2423/)
  assert.ok(
    at(p.stops[0]).some((text) => /^ ≈ 0\.3\d+$/.test(text)),
    'the sum of the pieces of the growth',
  )
  // A number that is exact has the sign of an exact number
  open('box', { kind: 'product', text: 'x²', g: 'x', x: 2, h: 0.1, own: true, hinted: true, ask: '' })
  assert.ok(at(0).includes('Δf = 0.41'))
  assert.ok(at(p.stops[1]).includes('strips ÷ h = 12.2'))
  assert.ok(at(p.stops[0]).some((text) => text === ' = 1.261'))
  // Where f · g settles on a number that is not exact, the slip does not say that it is g · f′ + f · g′
  open('box', { kind: 'product', text: 'x²', g: 'cos(x)', x: 1, h: 0.1, own: true, hinted: true, ask: '' })
  assert.ok(at(p.stops[3]).includes('strips ÷ h → 0.23913 ≈ g · f′ + f · g′'))
  open('box', { kind: 'product', text: 'x²', g: 'x', x: 2, h: 0.1, own: true, hinted: true, ask: '' })
  assert.ok(at(p.stops[3]).includes('strips ÷ h → 12 = g · f′ + f · g′'))
  // Pieces that are written with fewer digits than they have are not "= the growth"
  open('box', { kind: 'product', text: '√x', g: 'x + 1', x: 4, h: 0.1, own: true, hinted: true, ask: '' })
  const [grown, pieces_] = [at(p.stops[0]).indexOf('growth'), at(p.stops[0])]
  assert.equal(pieces_[grown + 1], ' ≈ ')
})

test('the captions of the film say why, and are true for every box: big steps, sides that fall, sides that are 0', () => {
  const scene = (id, change) => {
    open('box', { own: true, hinted: true, ask: '', ...change })
    const p = planOf(s)
    film((p.start[id] + 3.3) / p.end)
    return said()
  }
  // Slope is a growth per unit of h, and the corner holds h twice: the film says so, and not only the text below it
  for (const change of [{}, { kind: 'cube', x: 2 }, { kind: 'product', text: 'x²', g: 'x', x: 2 }])
    assert.match(
      scene('divide', change),
      /^Slope is growth per unit of h, so divide every piece by h\. Each one becomes a bar\.$/,
    )
  assert.match(scene('limit', {}), /The corner ÷ h goes to 0: it holds h twice\.$/)
  assert.match(
    scene('limit', { kind: 'product', text: 'x²', g: 'x', x: 2 }),
    /The corner ÷ h goes to 0: it holds h twice\.$/,
  )
  assert.match(
    scene('limit', { kind: 'cube', x: 2 }),
    /Bars and corner ÷ h go to 0: they hold h twice or more\.$/,
  )
  // One small piece takes a verb of its own
  assert.match(scene('shrink', {}), /The corner ÷ h falls with h\.$/)
  assert.match(scene('shrink', { kind: 'cube', x: 2 }), /The bars and the corner ÷ h fall with h\.$/)
  // The strips of a square and of a cube hold still, those of a box only settle
  assert.match(scene('shrink', {}), /The strips ÷ h hold still\./)
  assert.match(scene('shrink', { kind: 'cube', x: 2 }), /The slabs ÷ h hold still\./)
  assert.match(
    scene('shrink', { kind: 'product', text: 'x²', g: 'cos(x)', x: 1 }),
    /The strips ÷ h settle down\./,
  )
  // The corner is tiny only when h is small. A caption does not say so for a step as long as the side, or when a side falls.
  for (const change of [
    { x: 1, h: 1 },
    { x: 0.5, h: 1 },
    { kind: 'product', text: '1/x', g: 'x + 2', x: 1 },
  ]) {
    const text = scene('split', change)
    assert.equal(text, 'The new area is two strips and a corner.')
  }
  // Nothing says that both sides grow where one of them falls
  open('box', { kind: 'product', text: '1/x', g: 'x + 2', x: 1, h: 0.1, own: true, ask: '' })
  film(0)
  assert.match(said(), /^A box 1 by 3\. When x grows by h = 0\.1, both sides change\./)
  assert.ok(!/grow\b/.test(said().replace('x grows by', '')))
  // A box with a side of 0 has no strips: the corner is all that it gains
  assert.equal(
    scene('split', { kind: 'product', text: 'x²', g: 'x', x: 0 }),
    'The strips are 0 here, and the corner is all of the growth.',
  )
  // but a box with one strip that is 0 and one that is not keeps its words, and so does a box that gains nothing
  assert.equal(
    scene('split', { kind: 'product', text: 'x', g: '0', x: 2 }),
    'The new area is two strips and a corner.',
  )
  // The words below the picture say why Δf goes to 0
  assert.match(
    readFileSync('box.js', 'utf8'),
    /Δf = \(Δf ÷ h\) · h is a number that settles, times h, so Δf goes to 0\. Δg ÷ h settles on g′\. So the corner ÷ h goes to 0\./,
  )
  // and the help of the page does not call the corner tiny for every step
  assert.ok(!/tiny corner/.test(readFileSync('Workshop.astro', 'utf8')))
})

test('the question about h = 0.001 says "slabs" for a cube and "about" where the strips only settle', () => {
  const done = (change) => {
    open('box', { own: true, hinted: true, ...change })
    for (let i = 0; i < 12 && !/Drag h down/.test(ask()); i++) $('#another').onclick()
    $('#show-me').onclick()
    return ask()
  }
  assert.match(done({}), /The strips ÷ h are still 6\.$/)
  assert.match(done({ kind: 'cube', x: 3 }), /The slabs ÷ h are still 27\.$/)
  assert.match(
    done({ kind: 'product', text: 'x²', g: 'cos(x)', x: 1 }),
    /The strips ÷ h are about 0\.2394\.$/,
  )
})

// ── Where the pieces and the words lie ──────────────────────────────────────
// The outlines that a hand can see, the white labels and the slip of paper, as the pen draws them. An outline under a piece that
// is drawn after it is hidden.
const geometry = () => {
  const polys = [],
    rects = [],
    arcs = []
  let now = []
  const pen = {
    beginPath: () => (now = []),
    moveTo: (x, y) => now.push([x, y]),
    lineTo: (x, y) => now.push([x, y]),
    closePath: () => now.length && now.push(now[0]),
    stroke: () => now.length > 1 && polys.push(now),
    roundRect: (x, y, w, h) => rects.push([x, y, w, h]),
    arc: (x, y, r) => arcs.push([x, y, r]),
  }
  placed.length = 0
  Object.assign(paper.ctx, pen)
  paper.repaint()
  for (const name of Object.keys(pen)) delete paper.ctx[name]
  const inside = ([x, y], poly) => {
      const turns = poly.slice(0, -1).map(([px, py], i) => {
        const [qx, qy] = poly[(i + 1) % (poly.length - 1)]
        return Math.sign((qx - px) * (y - py) - (qy - py) * (x - px))
      })
      return turns.every((t) => t > 0) || turns.every((t) => t < 0)
    },
    onOutline = ([a, b, w, h]) =>
      polys.some((pts, j) => {
        if (pts.length < 3 || pts.length > 11) return false
        const later = polys.slice(j + 1).filter((other) => other.length === 5)
        return pts.some((p, i) => {
          const q = pts[i - 1]
          if (!q) return false
          for (let k = 0; k <= 40; k++) {
            const P = [q[0] + ((p[0] - q[0]) * k) / 40, q[1] + ((p[1] - q[1]) * k) / 40]
            if (
              P[0] > a &&
              P[0] < a + w &&
              P[1] > b &&
              P[1] < b + h &&
              !later.some((other) => inside(P, other))
            )
              return true
          }
          return false
        })
      })
  const pills = rects.filter(([, , w, h]) => h === 28 && w < 200),
    slip = rects.find(([, , , h]) => h === 36 || h === 62),
    // the words of the pieces: the fake pen is 8 pixels wide for a letter
    words_ = boxesOf(placed).map(({ text, box: [x, y, w, h] }) => ({
      text,
      box: [x + 1, y + h * 0.1, w - 2, h * 0.8],
    }))
  // the glass that shows the corner: the biggest circle (a dot is small)
  const glass = arcs.find(([, , r]) => r >= 20 && r <= 60)
  return { pills, slip, words: words_, onOutline, glass }
}
const apart = (kind, change, width, height) => {
  open('box', { kind, ...change, own: true, hinted: true, ask: '' })
  size(width, height)
  const p = planOf(s)
  film(p.stops[0] / p.end)
  wait(80)
  return geometry()
}
test('the labels of a cube that has fallen apart lie on no outline and not on the slip of paper, and a hand is far from the title', () => {
  let looked = 0
  for (const [width, height, change] of [
    [639, 476, { x: 2, h: 0.1 }],
    [639, 476, { x: 3, h: 0.1 }],
    [639, 476, { x: 1, h: 0.5 }],
    [639, 476, { x: 0.5, h: 0.1 }],
    [639, 476, { x: 5, h: 0.05 }],
    [800, 520, { x: 2, h: 0.1 }],
    [800, 520, { x: 3, h: 0.1 }],
    [358, 500, { x: 2, h: 0.1 }],
    [358, 500, { x: 3, h: 0.1 }],
  ]) {
    const { pills, slip, words: here, onOutline } = apart('cube', change, width, height),
      where = `${width} ${JSON.stringify(change)}`
    for (const [x, y, w, h] of pills) {
      looked++
      assert.ok(y >= slip[1] + slip[3] - 0.5, `${where}: the label at ${x},${y} lies on the slip of paper`)
      if (width < 800 || change.x < 5)
        assert.ok(!onOutline([x + 2, y + 2, w - 4, h - 4]), `${where}: a label at ${x},${y} lies on a piece`)
    }
    if (width === 639)
      for (const { text, box } of here)
        if (/^0\./.test(text)) assert.ok(!onOutline(box), `${where}: "${text}" lies on an outline`)
  }
  assert.ok(looked > 30, 'there were labels to look at: ' + looked)
  // The hand is at the corner, inside the box, and the title is in the middle of the front: they stay apart on a phone too
  for (const [width, height] of [
    [639, 476],
    [358, 500],
  ])
    for (const x of [0.5, 1, 1.5, 3, 4]) {
      open('box', { kind: 'cube', x, h: 0.1, own: true, hinted: true, ask: '' })
      size(width, height)
      film(0)
      const title = placed.find(({ text }) => text === 'x³'),
        [, hx, hy] = /calc\(([\d.-]+)px - 50%\) calc\(([\d.-]+)px - 50%\)/
          .exec(handles[0].style.translate)
          .map(Number)
      assert.ok(Math.hypot(title.x - hx, title.y - hy) > 34, `x = ${x} on ${width}: the hand lies on x³`)
    }
})

test('the side labels of a box stand clear of every piece, also when a side falls or is below 0, and the glass does not lie on a word', () => {
  let looked = 0
  for (const change of [
    { text: 'x − 3', g: 'x²', x: 1, h: 0.1 },
    { text: 'x²', g: 'cos(x)', x: 1, h: 0.1 },
    { text: 'x²', g: 'x', x: -0.1, h: 0.1 },
    { text: 'x²', g: 'x', x: 2, h: 0.1 },
    { text: '√x', g: 'x + 1', x: 4, h: 0.1 },
    { text: 'x', g: '4 − x', x: 1, h: 0.1 },
  ]) {
    const { words: here, onOutline } = apart('product', change, 639, 476)
    for (const { text, box } of here)
      if (/^(f|g|Δg|Δf) [=≈]/.test(text)) {
        looked++
        assert.ok(!onOutline(box), `${JSON.stringify(change)}: "${text}" lies on a piece`)
        assert.ok(box[0] >= 0, `${JSON.stringify(change)}: "${text}" leaves the paper`)
      }
  }
  assert.ok(looked >= 20, 'there were labels to look at: ' + looked)
  // On a phone the picture of a guess is squeezed: the glass goes where no word is
  const pick = (i) => $('#chips').onclick({ target: { closest: () => ({ dataset: { i } }) } })
  for (const share of [0.5, 0.6, 0.7, 0.9]) {
    open('box', { kind: 'product' })
    size(358, 500)
    pick(1)
    film(share)
    wait(80)
    const { words: here, glass } = geometry()
    if (!glass) continue
    looked++
    for (const {
      text,
      box: [a, b, w, h],
    } of here) {
      if (/^×/.test(text)) continue
      const near = Math.hypot(
        Math.max(a, Math.min(glass[0], a + w)) - glass[0],
        Math.max(b, Math.min(glass[1], b + h)) - glass[1],
      )
      assert.ok(near >= glass[2], `at ${share}: "${text}" lies on the glass`)
    }
  }
})

test('every part of a bar that is not whole keeps a number, and then its name', () => {
  // f = x² and g = x at 2: the strips ÷ h are 8.002 and 4. The first part had no room for its digits, and was left blank.
  open('box', { kind: 'product', text: 'x²', g: 'x', x: 2, h: 0.1, own: true, hinted: true, ask: '' })
  const at = (share) => {
    film(share)
    wait(80)
    return placed.filter(({ alpha }) => alpha > 0.3).map(({ text }) => text)
  }
  const middle = at(0.7)
  assert.ok(
    middle.some((text) => /^8(\.\d+)?$/.test(text)),
    'the first part: ' + middle.filter((t) => /^\d/.test(t)),
  )
  assert.ok(middle.includes('4'), 'the second part')
  // At the end, the parts have their names, and the name of the sum stands in the line of the name of the row
  const last = at(1)
  assert.ok(
    last.some((text) => /^g ?· ?f′$/.test(text)),
    'g · f′',
  )
  assert.ok(
    last.some((text) => /^f ?· ?g′$/.test(text)),
    'f · g′',
  )
  assert.ok(last.includes('g · f′ + f · g′'))
})

test('after a hand has taken the film over, the way back to the start takes the picture back too', () => {
  for (const back of [() => $('#rewind').onclick(), () => film(0)]) {
    open('box', { own: true, hinted: true, ask: '', x: 3, h: 0.1 })
    film(0.3)
    type('#x-text', '3.5')
    assert.equal(s.t, 0, 'the bar of the film is at the start')
    assert.ok(s.seen > 1, 'and the picture rests where the hand has found the film')
    assert.match(said(), /^Divide every piece by h|^Slope is growth per unit of h/)
    back()
    assert.equal(s.seen, 0, 'the way back leaves nothing of the film')
    assert.match(said(), /A square of side x = 3\.5 grows by h = /)
    assert.equal(s.x, 3.5, 'and the hand keeps what it has set')
  }
})

test('what a guess says on the card is divided by h like the bars, and the name stays inside the card', () => {
  const pick = (i) => $('#chips').onclick({ target: { closest: () => ({ dataset: { i } }) } })
  // the guess for the growth: 0.61 is 6.1 on the bars, and the name says so
  open('box')
  pick(3)
  const p = planOf(s)
  film((p.start.divide + 3.5) / p.end)
  assert.ok(placed.some(({ text }) => text === 'Your guess ÷ h: 6.1'))
  // the guess for what shrinks more: a long name, and the card ends at the right edge of the paper
  open('box')
  pick(3)
  $('#show-me').onclick()
  pick(0)
  film((planOf(s).start.divide + 3.5) / planOf(s).end)
  const mark = placed.find(({ text, alpha }) => text === 'Your guess: strips' && alpha > 0.3)
  assert.ok(mark, 'the name of the guess is there')
  assert.ok(mark.x - 9 + 8 * mark.text.length + 18 <= 800 - 12 - 8 + 1, 'and ends inside the card: ' + mark.x)
})

test('the tip points at a hand only where there is one', () => {
  open('box', { kind: 'cube', own: true, hinted: true, x: 3, h: 0.1 })
  film(0)
  assert.equal(words('#tip'), 'Drag the orange point')
  assert.ok(!handles[0].hidden)
  // a hand has taken the film over while the bars are there: the box is pale, and its hand is gone
  film(0.3)
  type('#x-text', '3.5')
  assert.ok(handles[0].hidden, 'no hand on the pale box')
  assert.equal(words('#tip'), 'Move x with the slider')
  $('#rewind').onclick()
  assert.equal(words('#tip'), 'Drag the orange point')
  assert.ok(!handles[0].hidden)
})

test('on a phone the card takes the place of the small axis of a product, and the hand goes with it', () => {
  open('box', { kind: 'product', own: true, hinted: true })
  size(358, 470)
  try {
    film(0)
    assert.ok(!handles[0].hidden)
    film(1)
    assert.ok(handles[0].hidden, 'no hand on the card')
    // a hand on the slider in the middle of the film: the tip does not point at a hand that is gone
    film(0.5)
    type('#x-text', '2.5')
    assert.ok(handles[0].hidden)
    assert.equal(words('#tip'), 'Move x with the slider')
    film(0)
    assert.ok(!handles[0].hidden)
  } finally {
    size(800, 520)
  }
})

test('Proofs fits a laptop window that is 720 pixels high: a heading of one line, and a drawing that gives way to the question below it', () => {
  // The tab bar and a description of two lines pushed the question of Spot the cheat and of this tab below the window
  // (measured in Chromium at 1280 × 720: 768 and 744 pixels, where 720 is the window).
  const app = readFileSync('app.js', 'utf8'),
    css = readFileSync('lab.css', 'utf8'),
    [, description] = /proofs: \{\s*heading: '[^']*',\s*description:\s*'([^']*)'/.exec(app)
  assert.ok(description.length <= 90, `${description.length} letters make two lines: ${description}`)
  assert.match(app, /\$\('#content'\)\.dataset\.lesson = id/)
  assert.match(
    css,
    /@media \(max-height: 740px\) and \(min-width: 761px\) \{\s*#content\[data-lesson='proofs'\] > \.stage \{\s*min-height: 476px;/,
  )
})

test('a hand before the first guess keeps the first question, which follows x and h, and nothing of its answer is shown', () => {
  open('box')
  type('#x-text', '3.5')
  assert.match(ask(), /^The side of a square goes from 3\.5 to 3\.6\. How much does its area grow\?$/)
  assert.equal(words('#ask-label'), 'Guess first')
  assert.match(words('#numbers'), /^\?Strips\?Corner/, 'the pieces wait for the guess')
  type('#h-text', '0.2')
  assert.match(ask(), /from 3\.5 to 3\.7\./)
  assert.deepEqual(chips(), ['0.2', '0.7', '1.4', '1.44'])
  // Where two of the easy answers are the same number, there are still four different ones
  type('#x-text', '1')
  type('#h-text', '1')
  assert.deepEqual(chips(), ['1', '2', '4', '3'])
  assert.equal(new Set(chips()).size, 4)
  pick(3)
  assert.ok(solved())
  assert.match(ask(), /^Yes: two strips 1 · 1 and a corner 1 · 1 make 3, the same as 2² − 1²\.$/)
  film(0.5)
  check('first question that follows')
})

test('a caption of the film stays in one line on a laptop, so that the drawing does not change its height in the middle of a film', () => {
  // (measured in Chromium at 1280 × 720: 46 pixels for a line, 63 for two, and the figure moves when that changes)
  let longest = 0
  for (const change of [
    {},
    { kind: 'cube', x: 2 },
    { kind: 'product', text: 'x²', g: 'cos(x)', x: 1 },
    { kind: 'product', text: 'x + |x − 1|', g: 'x²', x: 1 },
    { kind: 'product', text: 'x²', g: 'x', x: 0 },
  ]) {
    open('box', { own: true, hinted: true, ask: '', ...change })
    const p = planOf(s)
    for (const id of p.ids) {
      film((p.start[id] + 3.3) / p.end)
      longest = Math.max(longest, said().length)
      assert.ok(said().length <= 90, `${said().length} letters: ${said()}`)
    }
  }
  assert.ok(longest > 80, 'the longest caption is long enough to matter: ' + longest)
})
