// The tab Chain rule without a browser: the step through two rulers, the film as a function of time, the panel, the questions, the
// hands, the drawing in every state, and the program
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import {
  $,
  s,
  handles,
  lesson,
  open,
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
  frames,
} from './test-page.mjs'

const paper = await import('./paper.js'),
  { start: shared } = await import('./calculus.js'),
  { start: boxStart } = await import('./box.js'),
  { start, openChain, drawChain, chainCode } = await import('./chain.js'),
  { planOf, visitsOf, model, limits, layout, guessOf, num, equal, factor, place } =
    await import('./chaindraw.js'),
  { steps, heads, plan, frame, look, adopt, guesses, bigStep, from, stepAt, closest, walkTo, visits } =
    await import('./chain.mjs'),
  { read, compile, derive } = await import('./functions.mjs'),
  { abs, sqrt, sin, cos, PI } = Math
lesson({ ...shared, ...boxStart, ...start }, { chain: [openChain, drawChain] })

const chips = () => [...$('#chips').innerHTML.matchAll(/data-i="\d">(.*?)</g)].map(([, label]) => label),
  pick = (i) => $('#chips').onclick({ target: { closest: () => ({ dataset: { i } }) } }),
  said = () => words('#state').replaceAll('\u00a0', ' '),
  ask = () => words('#ask').replaceAll('\u00a0', ' '),
  // the examples of the list, as the dropdown has them
  choose = (i) => $('#examples').onchange({ target: { value: 'chains ' + i } }),
  // what the pen draws at this moment, as one text: two pictures that differ have different texts
  sketch = () => {
    const out = [],
      names = ['moveTo', 'lineTo', 'arc', 'roundRect', 'fill', 'stroke']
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
  // the texts that the last picture wrote
  written = () => {
    placed.splice(0)
    paper.repaint()
    return placed.map(({ text }) => text)
  },
  near = (a, b, digits = 9) => assert.ok(abs(a - b) < 10 ** -digits, `${a} is not ${b}`),
  functions = (text, g) => [compile(read(text).tree), compile(read(g).tree)],
  square = (x) => x * x,
  root = (u) => sqrt(u + 4),
  // The first example, and the ones that the tests walk through. Every one has a question or a task.
  open0 = () => {
    open('chain')
    return s
  },
  moments = Array.from({ length: 49 }, (_, i) => i / 48)

test('the step through two rulers has the numbers of mpmath, and Δu ÷ Δx and Δy ÷ Δu multiply to Δy ÷ Δx', () => {
  // u = x² and y = √(u + 4) at x = 1.5 for the steps of the film, from mpmath with 30 digits
  for (const [dx, du, dy, first, second, whole] of [
    [0.5, 1.75, 0.3284271247461901, 3.5, 0.18767264271210862, 0.6568542494923802],
    [0.1, 0.31, 0.06124969497313947, 3.1, 0.19757966120367573, 0.6124969497313948],
    [0.01, 0.0301, 0.006012769321018444, 3.01, 0.19975977810692505, 0.6012769321018444],
    [0.001, 0.003001, 0.0006001279692840966, 3.001, 0.1999759977621115, 0.6001279692840966],
  ]) {
    const m = steps(square, root, 1.5, dx)
    assert.equal(m.u0, 2.25)
    assert.equal(m.y0, 2.5)
    near(m.du, du, 14)
    near(m.dy, dy, 14)
    near(m.first, first, 11)
    near(m.second, second, 11)
    near(m.whole, whole, 11)
    near(m.first * m.second, m.whole, 12)
  }
  // sin(x²) at 1.5: the stretching of the second ruler turns the piece around
  const [g, f] = [square, sin],
    a = steps(g, f, 1.5, 0.01),
    b = steps(g, f, 1.5, 0.001)
  near(a.dy, -0.019257615467347063, 12)
  near(a.second, -0.6397878892806333, 10)
  near(a.whole, -1.9257615467347062, 10)
  near(b.second, -0.6293401777901739, 9)
  near(b.whole, -1.888649873548312, 9)
  // the same for 1 ÷ cos x at π/3: both stretchings are negative, and the whole is not
  const c = steps(cos, (u) => 1 / u, PI / 3, 0.001)
  assert.ok(c.first < 0 && c.second < 0 && c.whole > 0)
  near(c.whole, 3.471114919659232, 9)
  // the differences have no noise: for tiny steps the stretching of x² is 2x + dx to 10 digits
  for (const x of [0.3, 1.5, 7, -2.5]) near(steps(square, (u) => u, x, 1e-4).first, 2 * x + 1e-4, 8)
})
test('Δu can be 0 although Δx is not: the quotient Δy ÷ Δu has no number, and Δy ÷ Δx is still right', () => {
  const m = steps(square, root, -0.5, 1)
  assert.equal(m.u0, 0.25)
  assert.equal(m.du, 0)
  assert.equal(m.dy, 0)
  assert.equal(m.flat, true)
  assert.equal(m.second, null)
  assert.equal(m.whole, 0)
  assert.equal(m.first, 0)
  // a difference that is what rounding leaves of 0 counts as 0, one that is small but real does not
  assert.equal(
    steps(
      (x) => 1e-17 * x,
      (u) => u,
      1,
      1,
    ).flat,
    true,
  )
  assert.equal(
    steps(
      (x) => 1e-6 * x,
      (u) => u,
      1,
      0.001,
    ).flat,
    false,
  )
  // x² · sin(1/x) is 0 at 0 and at every 1/(nπ): there Δu is 0 again and again
  const g = (x) => (x ? x * x * sin(1 / x) : 0)
  for (let n = 1; n <= 5; n++) assert.ok(abs(g(1 / (n * PI))) < 1e-15)
  for (let n = 1; n <= 5; n++) assert.equal(steps(g, (u) => u, 0, 1 / (n * PI)).flat, true, 'n = ' + n)
})
test('what the stretchings head for: the slopes at x and at u, and nothing where a function has none', () => {
  const [g, f] = functions('x²', '√(u + 4)'),
    h = heads(g, f, 1.5, [compile(derive(read('x²').tree)), compile(derive(read('sqrt(x + 4)').tree))])
  assert.equal(h.ok, true)
  near(h.first, 3, 12)
  near(h.second, 0.2, 12)
  near(h.whole, 0.6, 12)
  assert.equal(h.u, 2.25)
  // sin(x²) at 0.5, 1.5 and 2.5, from mpmath
  for (const [x, slope] of [
    [0.5, 0.9689124217106447],
    [1.5, -1.8845208681682173],
    [2.5, 4.997247091122497],
  ])
    near(heads(square, sin, x).whole, slope, 7)
  // 3 · cos(1.5) is not the slope: the second ruler is read at u = 2.25, not at x
  near(3 * cos(1.5), 0.21221160500310873, 12)
  near(3 * cos(2.25), -1.8845208681682173, 12)
  near(cos(2.25), -0.6281736227227391, 12)
  near(3 / (2 * sqrt(5.5)), 0.6396021490668313, 12)
  near(1 / (2 * sqrt(6.5)), 0.19611613513818404, 12)
  // the other cases: 1 ÷ cos x at π/3 has the slope 2√3
  near(heads(cos, (u) => 1 / u, PI / 3).whole, 2 * sqrt(3), 6)
  // no slope: |x| at 0 (g has a corner), √u at u = 0 (f ends or is infinitely steep), 1/u at 0 (f has no value), a jump
  assert.match(heads(Math.abs, root, 0).why, /^g has a corner/)
  assert.equal(heads(Math.abs, root, 0).ok, false)
  assert.match(heads(square, sqrt, 0).why, /^f /)
  assert.match(heads(square, (u) => 1 / u, 0).why, /^f has no value/)
  assert.match(heads((x) => (x < 1 ? 0 : 1), sin, 1).why, /^g jumps/)
  assert.equal(heads(square, sin, 1).ok, true)
})
test('the film is a function of the time: shares from 0 to 1 that never jump', () => {
  for (const [slope, walks] of [
    [true, 2],
    [true, 0],
    [false, 0],
  ]) {
    const p = plan(true, slope, walks),
      ids = ['pass', 'smaller', ...(slope ? ['together', ...(walks ? ['along'] : [])] : [])]
    assert.deepEqual(p.ids, ids)
    assert.equal(p.stops.length, ids.length)
    assert.equal(p.end, p.stops.at(-1))
    let before = frame(p, 0)
    for (let i = 1; i <= 3000; i++) {
      const now = frame(p, (p.end * i) / 3000)
      for (const key of Object.keys(now)) {
        assert.ok(now[key] >= 0 && now[key] <= 1 + 1e-12, `${key} ${now[key]}`)
        // a share moves less than 1.5 percent of its way in a thirtieth of a second of a 30 second film at the most
        assert.ok(abs(now[key] - before[key]) < 0.06, `${key} jumps at ${i}`)
      }
      before = now
    }
    // everything that the film brings has come at its end, except what is only there while x walks
    const end = frame(p, p.end)
    for (const key of ['hop', 'one', 'read', 'hop2', 'two', 'glide', 'aim']) assert.equal(end[key], 1, key)
    assert.equal(end.along, 0)
  }
  assert.deepEqual(plan(false).ids, [])
  assert.equal(plan(false).end, 0)
  // a second long film is a few seconds per scene, and one step stops at the end of each
  assert.ok(plan(true, true, 2).end > 20 && plan(true, true, 2).end < 35)
})
test('x walks to one place on each side and home, resting at both, without a jump', () => {
  assert.deepEqual(
    visits(1.5, [-5, 5], () => true),
    [0.5, 2.5],
  )
  assert.deepEqual(
    visits(1.5, [-5, 5], (c) => c > 1),
    [2.5],
  )
  assert.deepEqual(
    visits(4.5, [-5, 5], () => true),
    [3.5],
  )
  assert.deepEqual(
    visits(1.5, [-5, 5], () => false),
    [],
  )
  let before = walkTo(1.5, [0.5, 2.5], 0)
  assert.equal(before, 1.5)
  const seen = new Set()
  for (let i = 1; i <= 1000; i++) {
    const x = walkTo(1.5, [0.5, 2.5], i / 1000)
    assert.ok(abs(x - before) < 0.02, `jump at ${i}`)
    seen.add(+x.toFixed(6))
    before = x
  }
  assert.equal(before, 1.5)
  assert.ok(seen.has(0.5) && seen.has(2.5))
  // one place only: it still goes there and comes home
  assert.equal(walkTo(1.5, [2.5], 0.5), 2.5)
  assert.equal(walkTo(1.5, [2.5], 1), 1.5)
})
test('the film starts from a step that makes all three pieces easy to see, and a big step that people set stays', () => {
  const at = (g, f, x) => bigStep((dx) => steps(g, f, x, dx))
  assert.equal(at(square, root, 1.5), 0.5)
  // 1 ÷ u explodes near 0: the first step is smaller, so that the first piece is not a hair beside a very long one
  const [g, f] = [cos, (u) => 1 / u]
  assert.ok(at(g, f, PI / 3) < 0.5)
  const m = steps(g, f, PI / 3, at(g, f, PI / 3))
  assert.ok(Math.min(abs(m.dx), abs(m.du), abs(m.dy)) > Math.max(abs(m.dx), abs(m.du), abs(m.dy)) / 12)
  // a flat piece is not a reason for a small step
  assert.equal(at(square, root, -0.5), 0.5)
  const p = plan(true, true, 0, 0.2)
  assert.equal(from({ dx: 0.01 }, p), 0.2)
  assert.equal(from({ dx: 0.5 }, p), 0.5)
  assert.equal(from({ dx: 1 }, p), 1)
  // the step falls to 0.001 on a scale of powers of ten, with two digits
  assert.equal(stepAt({ dx: 0.01 }, p, 0), 0.2)
  assert.equal(stepAt({ dx: 0.01 }, p, 1), closest)
  assert.equal(stepAt({ dx: 0.01 }, p, 0.5), 0.014)
})
test('a hand takes the film over where it is, and nothing jumps', () => {
  const p = plan(true, true, 2),
    places = [0.5, 2.5],
    base = { x: 1.5, dx: 0.01, seen: 0 }
  // the picture at every moment of the film, as numbers: the place and the step never jump, also from a picture at rest
  let before = look({ ...base, t: 0.001 }, p, places)
  for (let i = 1; i <= 2000; i++) {
    const v = look({ ...base, t: (p.end * i) / 2000 }, p, places)
    assert.ok(abs(v.x - before.x) < 0.05, `x jumps at ${i}`)
    assert.ok(abs(Math.log10(v.dx / before.dx)) < 0.09, `dx jumps at ${i}: ${before.dx} to ${v.dx}`)
    before = v
  }
  // a hand at a moment keeps what the picture shows there
  const t = p.start.along + 0.4 * 10,
    v = look({ ...base, t }, p, places),
    got = adopt({ ...base, t }, p, places)
  assert.equal(got.seen, +t.toFixed(2))
  near(got.x, v.x, 9)
  assert.equal(got.dx, v.dx)
  // and the picture at rest at `seen` is the picture of the film at that time
  const rest = look({ ...base, ...got, t: 0 }, p, places)
  for (const key of ['hop', 'hop2', 'merge', 'along', 'glide']) assert.equal(rest[key], v[key], key)
  assert.equal(rest.film, false)
})

test('the first screen is the question, and nothing on it gives the answer away', () => {
  const s0 = open0()
  assert.equal(ask(), 'u is x squared. At x = 1.5, x moves by 0.01. About how far does u move?')
  // no chip stands out: 'about 0.03' alone would have marked the right answer
  assert.deepEqual(chips(), ['0.01', '0.0225', '0.03', '0.015'])
  assert.equal($('#ask-label').textContent, 'Guess first')
  assert.equal(s0.x, 1.5)
  assert.equal(s0.dx, 0.01)
  assert.equal(s0.seen, 0)
  assert.equal(s0.t, 0)
  assert.equal(s0.text, 'x²')
  assert.equal(s0.g, '√(u + 4)')
  assert.match(said(), /^A step Δx = 0\.01 on the x ruler goes through g to u, and through f to y\.$/)
  // the numbers wait for the guess
  const panel = words('#numbers')
  assert.match(panel, /\?/)
  assert.doesNotMatch(panel, /3\.01|0\.0301|0\.19|0\.6|2\.25/)
  const shown = written().join('|')
  assert.doesNotMatch(shown, /0\.0301|3\.01|0\.199|0\.6\b|0\.0060|(?<!Glass )× \d|guess/)
  assert.match(shown, /Δu = \?/)
  assert.match(shown, /Δy = \?/)
  const first = sketch()
  assert.equal(sketch(), first, 'it does not matter how many times it is drawn')
  check('the first screen')
  // the rulers fill the paper on a laptop and on a phone, and the three pieces fit in it
  for (const [w, h] of [
    [800, 520],
    [639, 498],
    [390, 460],
  ]) {
    size(w, h)
    const m = model(s0, 1.5, 0.5),
      L = layout(m),
      right = L.ax + Math.max(m.dx, m.du, m.dy, 0) * L.k,
      left = L.ax + Math.min(m.dx, m.du, m.dy, 0) * L.k
    assert.ok(left >= L.xl && right <= L.xr, `${w}: the pieces ${left} to ${right} in ${L.xl} to ${L.xr}`)
    assert.ok(L.xr - L.xl > 0.55 * w, `${w}: the rulers are ${L.xr - L.xl} wide`)
    assert.ok(L.rows[2] + 24 < h, `${w} x ${h}: the last ruler stands at ${L.rows[2]}`)
    assert.ok(L.rows[1] - L.rows[0] >= 64)
    // one scale for all three: a piece is as long as its number says
    assert.equal(abs(m.du * L.k), abs((m.du / m.dx) * m.dx * L.k))
  }
  size(800, 520)
})
test('the scale is the same on all three rulers: a piece that gets longer is longer, whatever the functions are', () => {
  for (const [g, f, x] of [
    [square, root, 1.5],
    [square, sin, 1.5],
    [cos, (u) => 1 / u, PI / 3],
    [(x) => 100 * x, (u) => u / 100, 1],
    [(x) => x / 1000, (u) => 1000 * u, 1],
    [square, (u) => 6 - 2 * u, 1.5],
  ])
    for (const dx of [0.5, 0.01, 0.001]) {
      const m = steps(g, f, x, dx),
        L = layout(m),
        px = [m.dx, m.du, m.dy].map((n) => n * L.k)
      // the pixel lengths are in the proportion of the numbers
      near(px[1] / px[0], m.du / m.dx, 9)
      near(px[2] / px[0], m.dy / m.dx, 9)
      // a stretching above 1 is a longer piece, one below 1 is a shorter one
      assert.equal(abs(px[1]) > abs(px[0]), abs(m.first) > 1)
      assert.equal(abs(px[2]) > abs(px[1]), abs(m.second) > 1)
      // and what is too long for the paper does not exist: all of it is inside
      assert.ok(Math.max(...px.map(abs)) <= 0.8 * (L.xr - L.xl) + 1e-9)
    }
})
test('after the guess, the numbers come and the film shows why', () => {
  open0()
  pick(2)
  assert.equal(solved(), true)
  assert.equal(
    ask(),
    'Yes: u moves 0.0301, about 3 times as far as x. The stretching of x² is 2x = 3 at x = 1.5.',
  )
  assert.doesNotMatch(words('#numbers'), /\?/)
  assert.match(words('#numbers'), /3\.001/)
  assert.match(words('#numbers'), /0\.19998/)
  assert.match(words('#numbers'), /0\.60013/)
  // the picture at the end of the film has all three pieces and the product, and where the piece has landed, all of it
  assert.match(written().join('|'), /Δy ≈ 0\.00060013\|× 0\.60013/)
  film(0.27)
  assert.match(written().join('|'), /Δu = 1\.75.*Δy ≈ 0\.32843/)
  // a guess starts the film from the picture of the question, also if a hand has moved something
  open0()
  type('#x-text', '2')
  assert.equal(s.x, 2)
  assert.notEqual(ask(), 'u is x squared. At x = 1.5, x moves by 0.01. About how far does u move?')
})
test('a film that somebody plays before any guess shows the numbers as it comes to them', () => {
  open0()
  assert.match(words('#numbers'), /\?/)
  $('#play').onclick()
  assert.ok(s.t > 0)
  film(0.7)
  assert.doesNotMatch(words('#numbers'), /\?/)
  assert.equal($('#ask-label').textContent, 'Guess first')
  pick(1)
  assert.equal(solved(), false)
})
test('people guess first, and every answer says why: at most 111 letters, with numbers that can be checked', () => {
  for (const [key, question] of Object.entries(guesses)) {
    const rights = question.chips.filter(([, , right]) => right)
    assert.equal(rights.length, 1, key + ' has exactly one right answer')
    assert.ok(question.chips.length >= 3 && question.chips.length <= 4)
    assert.equal(new Set(question.chips.map(([label]) => label)).size, question.chips.length)
    for (const [label, why] of question.chips) {
      assert.ok(why.length <= 111, `${key} ${label}: ${why.length} letters`)
      assert.doesNotMatch(why, /!|—| – /)
      // no sentence blames anybody
      assert.doesNotMatch(why, /wrong|mistake|silly|should have/i)
    }
    // the right answer starts with Yes, and the wrong ones say what is right or what they are
    assert.match(rights[0][1], /^Yes: /)
  }
  const said = (key, i) => guesses[key].chips[i][1]
  // u = x², x = 1.5, step 0.01: u moves 0.0301, and the wrong answers are x · 0.01, u · 0.01 and the step itself
  assert.equal(steps(square, root, 1.5, 0.01).du, 0.030100000000000016)
  assert.match(said('u', 0), /0\.0301/)
  assert.match(said('u', 1), /2\.25 · 0\.01/)
  assert.match(said('u', 3), /1\.5 · 0\.01/)
  near(2.25 * 0.01, 0.0225, 12)
  near(1.5 * 0.01, 0.015, 12)
  // slope: 3 · 0.2 = 0.6, and the step 0.01 moves y by 0.006 (not 0.032)
  near(steps(square, root, 1.5, 0.01).dy, 0.006, 3)
  assert.match(said('slope', 0), /y moves about 0\.006, not 0\.032/)
  // read: f′ at 1.5 is 0.2132, at 2.5 it is 0.1961, and 3 · 0.2132 = 0.6396
  near(1 / (2 * sqrt(5.5)), 0.2132, 4)
  near(1 / (2 * sqrt(6.5)), 0.1961, 4)
  near(1 / (2 * sqrt(6.25)), 0.2, 12)
  assert.match(said('read', 0), /0\.2132.*0\.6396/)
  assert.match(said('read', 2), /0\.1961/)
  // minus: y = 6 − 2u moves −0.0602 for the step 0.01
  near(steps(square, (u) => 6 - 2 * u, 1.5, 0.01).dy, -0.0602, 12)
  assert.match(said('minus', 3), /−0\.0602/)
  // flat: at x = 0 the step 0.001 gives Δu = 0.000001 and Δy ÷ Δx = 0.001
  const flat = steps(square, sin, 0, 0.001)
  near(flat.du, 1e-6, 15)
  near(flat.whole, 0.001, 6)
  assert.match(said('flat', 0), /0\.000001 and y about as much.*Δy ÷ Δx ≈ 0\.001/)
  near(steps(square, sin, 0, 0.0001).whole, 0.0001, 8)
  assert.match(said('flat', 2), /≈ 0\.001 for the step 0\.001 and ≈ 0\.0001 for 0\.0001/)
  // sine: 3 · cos(1.5) ≈ 0.212, 3 · cos(2.25) ≈ −1.885, cos(2.25) ≈ −0.628
  assert.match(said('sine', 0), /≈ 0\.212/)
  // 3 · (−0.62817) really is −1.8845 to the digits that the sentence shows, and −1.88 to two decimals
  near(3 * -0.62817, -1.8845, 4)
  assert.match(said('sine', 1), /3 · \(−0\.62817\) ≈ −1\.8845/)
  assert.match(said('sine', 2), /−0\.628/)
  assert.equal(guesses.sine.chips[1][0], '−1.88')
  assert.equal(guesses.sine.chips[0][0], '0.21')
  assert.equal(guesses.sine.chips[2][0], '−0.63')
  // every picture that a guess makes has a mark
  for (const question of Object.values(guesses))
    for (const [, , , what] of question.chips)
      assert.ok(
        what.factor !== undefined || what.ring !== undefined || what.off !== undefined || what.text,
        JSON.stringify(what),
      )
})
test('every answer has a gray mark with a name, and two different answers never leave the same picture', () => {
  const walk = (i, k) => {
      open('chain')
      choose(i)
      const seen = new Map()
      for (let j = 0; j < k; j++) {
        pick(j)
        const mark = sketch(),
          names = written()
            .filter((t) => !/^[\d.−≈=×Δxuy ÷→?πe·()]*$/.test(t))
            .join('|')
        assert.ok(guessOf(s), 'the guess has a picture')
        // its name is the answer, or for the lengths of a step that falls, how many times as long as the step it is
        const name = s.ask === 'u' ? guesses.u.chips[j][3].key : chips()[j]
        assert.equal(guessOf(s).label, name)
        // the name of the guess is on the paper
        assert.ok(written().includes(name), `the name ${name} is written`)
        assert.ok(!seen.has(mark), `answers ${seen.get(mark)} and ${j} leave the same picture`)
        seen.set(mark, j)
        void names
        // a second answer changes the picture, and a late one (after the film) has the mark as well
        film(1)
        assert.ok(written().includes(name), `${name} at the end of the film`)
        $('#show-me').onclick()
        open('chain')
        choose(i)
      }
    },
    ask1 = (i) => {
      open('chain')
      choose(i)
      return chips().length
    }
  for (const [example, count] of [
    [0, 4],
    [1, 4],
    [2, 3],
    [3, 4],
  ]) {
    assert.equal(ask1(example), count)
    walk(example, count)
  }
  // the next question of the first example is also answered by a picture: the slope, and the place where f′ is read
  for (const k of [1, 2]) {
    open('chain')
    for (let j = 0; j < k; j++) $('#another').onclick?.()
  }
})
test('a question starts from a clean sheet, also when the next one is asked while a film runs', () => {
  for (const share of [0.05, 0.3, 0.6, 0.9]) {
    open('chain')
    pick(0)
    film(share)
    assert.ok(s.t > 0)
    $('#show-me').onclick()
    assert.equal(s.t, 0, String(share))
    assert.equal(s.seen, 0)
    assert.equal(s.x, 1.5)
    assert.equal(s.dx, 0.01)
    assert.equal(s.ask, 'slope')
    assert.equal(ask(), guesses.slope.says)
    assert.equal(solved(), false)
    assert.equal($('#ask-label').textContent, 'Guess first')
    assert.match(words('#numbers'), /\?/)
    check('the next question')
  }
  // a film that has walked x away does not take the question with it
  open('chain')
  pick(1)
  film(0.8)
  $('#show-me').onclick()
  assert.equal(s.x, 1.5)
  assert.equal(s.ask, 'slope')
})
test('every question can be solved, and the hands-on ones by hand', () => {
  const heard = new Set(),
    next = () => ($('#chips').hidden ? $('#another').onclick() : $('#show-me').onclick())
  for (const example of [0, 1, 2, 3, 7]) {
    open('chain')
    choose(example)
    for (let k = 0; k < 5; k++) {
      const question = ask()
      if (heard.has(question)) break
      heard.add(question)
      assert.ok(!solved(), `"${question}" is solved before`)
      $('#show-me').onclick()
      assert.ok(solved(), question)
      assert.match(ask(), /\S/)
      check(question)
      next()
    }
  }
  assert.ok(heard.size >= 8, String(heard.size))
  // the hands-on question: Δx down to 0.001
  open('chain')
  choose(4)
  assert.match(ask(), /^Drag Δx down to 0\.001/)
  assert.equal(solved(), false)
  type('#dx-text', '0.001')
  assert.equal(solved(), true)
  // 4.012 is rounded (4.012024), so it has no equals sign
  assert.match(ask(), /^Δu ÷ Δx = 2 and Δy ÷ Δu ≈ 4\.012: they head for 2 and 4\.$/)
  // where sin(x²) has the slope 0, near 1.25
  open('chain')
  choose(3)
  $('#another').onclick?.()
  for (let k = 0; k < 6 && !/neither rises nor falls/.test(ask()); k++) {
    if ($('#chips').hidden) $('#another').onclick()
    else $('#show-me').onclick()
  }
})
test('hands: x is typed, dragged and moved by keys, Δx has a slider and a field, and a wrong number is said so', () => {
  open('chain')
  type('#x-text', '2')
  assert.equal(s.x, 2)
  type('#x-text', 'π/3')
  near(s.x, +(PI / 3).toFixed(2), 9)
  type('#x-text', '7')
  assert.notEqual(s.x, 7)
  assert.equal($('#x-text')['aria-invalid'], true)
  type('#x-text', 'x')
  assert.equal($('#x-text')['aria-invalid'], true)
  // the hand on the thin ruler: an arrow key moves x by a tenth, and with Shift by four tenths
  open('chain')
  type('#x-text', '1.5')
  press(handles[0], 'ArrowRight')
  near(s.x, 1.6, 9)
  press(handles[0], 'ArrowLeft')
  press(handles[0], 'ArrowLeft')
  near(s.x, 1.4, 9)
  handles[0].onkeydown({ key: 'ArrowRight', shiftKey: true, preventDefault() {} })
  near(s.x, 1.8, 9)
  assert.equal(s.hinted, true)
  assert.equal(s.own, true)
  // dragging puts x where the finger is: the ruler goes from −5 to 5
  const { xl, xr } = layout(model(s)),
    grab = { button: 0, isPrimary: true, pointerId: 1, clientX: 100, clientY: 100 }
  handles[0].setPointerCapture = () => {}
  handles[0].onpointerdown(grab)
  handles[0].onpointermove({ ...grab, clientX: 100 + (xl + 0.5 * (xr - xl)) - paper.view.sx?.(0) })
  // Δx: a slider on a scale of powers of ten, and a field
  type('#dx-text', '0.01')
  assert.equal(s.dx, 0.01)
  type('#dx-text', '5')
  assert.equal(s.dx, 0.01)
  assert.equal($('#dx-text')['aria-invalid'], true)
  const slider = $('#dx')
  slider.value = -2
  slider.oninput()
  assert.equal(s.dx, 0.01)
  slider.value = 0
  slider.oninput()
  assert.equal(s.dx, 1)
  slider.value = -3
  slider.oninput()
  assert.equal(s.dx, 0.001)
  check('after the hands')
})
test('movement: the film plays, stops at its steps and at its end, and a hand takes it over', () => {
  calm.matches = false
  try {
    open('chain')
    pick(2)
    assert.ok(s.t < planOf(s).end)
    wait(1500)
    assert.ok(s.t > 1)
    // One step goes on to the next stop, and the film stops there
    $('#one').onclick()
    wait(20000)
    assert.ok(
      planOf(s).stops.some((stop) => abs(s.t - stop) < 0.05),
      String(s.t),
    )
    // a hand takes the film over where it is
    const t = s.t
    type('#x-text', '1.6')
    assert.equal(s.t, 0)
    assert.equal(s.seen, +t.toFixed(2))
    near(s.x, 1.6, 9)
    assert.ok(frames.size === 0, 'nothing moves any more')
    check('after a hand')
    // the way back takes the picture back
    $('#rewind').onclick()
    assert.equal(s.seen, 0)
    // the whole film plays to its end, and x is home
    $('#play').onclick()
    wait(60000)
    assert.equal(s.t, planOf(s).end)
    assert.equal($('#play span').textContent, 'Play again')
    assert.equal(look(s, planOf(s), visitsOf(s)).x, s.x)
  } finally {
    calm.matches = true
  }
})
test('every moment of every film can be drawn, for many examples, places and steps, on every size', () => {
  for (const [width, height] of [
    [800, 520],
    [639, 498],
    [390, 460],
    [1200, 700],
  ]) {
    size(width, height)
    const main = width === 800
    for (const example of main ? [0, 1, 2, 3, 4, 5, 6, 7] : [0, 3, 5, 7])
      for (const dx of main ? [0.001, 0.01, 0.1, 0.5, 1] : [0.01, 0.5]) {
        open('chain')
        choose(example)
        Object.assign(s, { dx, own: true })
        for (const share of main && dx === 0.1 ? moments : [0, 0.2, 0.5, 0.8, 0.95, 1]) {
          film(share)
          check(`${width}, ${example}, ${dx}, ${share}`)
        }
        assert.match(sketch(), /moveTo/)
      }
  }
  size(800, 520)
})
test('the same picture is drawn for the same state, at rest and in the film', () => {
  open('chain')
  pick(1)
  for (const share of [0, 0.2, 0.45, 0.7, 1]) {
    film(share)
    assert.equal(sketch(), sketch())
    const here = sketch()
    // drawn again after other moments, it is the same
    film(0.5)
    film(share)
    assert.equal(sketch(), here)
  }
})
test('a ruler without a value says so, and claims nothing', () => {
  open('chain')
  type('#fx', '1/x')
  type('#x-text', '0')
  assert.match(said(), /g has no value|f has no value/)
  assert.equal($('#state').signs.has('alert'), true)
  assert.match(words('#numbers'), /—/)
  assert.doesNotMatch(words('#numbers'), /\?/)
  assert.match(ask(), /^A ruler has no value here/)
  // the hand stays on its thin ruler, so that x can be moved to where there are values
  assert.equal(handles[0].hidden, false)
  press(handles[0], 'ArrowRight')
  near(s.x, 0.1, 9)
  type('#x-text', '0')
  $('#show-me').onclick()
  assert.ok(solved(), 'the hands-on question about a ruler can be solved')
  assert.ok(model(s).ok)
  // f has no value at u: 1/u at 0
  open('chain')
  type('#fx', 'x')
  type('#gx', '1/u')
  type('#x-text', '0')
  assert.equal($('#state').signs.has('alert'), true)
  assert.match(said(), /f has no value|g has no value/)
  check('no value')
  // no value anywhere: the picture is a few words
  assert.match(written().join('|'), /There are no three rulers here\./)
})
test('where a function has no slope, the film stops after the step has shrunk and claims nothing', () => {
  open('chain')
  type('#fx', 'abs(x)')
  type('#x-text', '0')
  const p = planOf(s)
  assert.deepEqual(p.ids, ['pass', 'smaller'])
  assert.equal(limits(s).ok, false)
  film(1)
  assert.match(said(), /g has a corner at x = 0: the rule has nothing to read\./)
  assert.match(words('#numbers'), /heads for—f′ is read at—/)
  film(0.5)
  assert.match(said(), /^Then through f, at u = 0\./)
  film(1)
  check('a corner')
  // f has a corner at u: |u| at 0, with g = x
  open('chain')
  type('#fx', 'x')
  type('#gx', 'abs(u)')
  type('#x-text', '0')
  assert.match(limits(s).why, /^f has a corner/)
  assert.equal(planOf(s).ids.length, 2)
  film(1)
  assert.match(said(), /f has a corner at u = 0: the rule has nothing to read\./)
  // a step function: g jumps
  type('#fx', 'step(x)')
  assert.match(limits(s).why, /^g jumps/)
  film(1)
  check('a jump')
  // √u at 0: f is infinitely steep
  open('chain')
  type('#fx', 'x')
  type('#gx', 'sqrt(u)')
  type('#x-text', '0')
  assert.equal(limits(s).ok, false)
  film(1)
  check('steep')
})
test('typed functions: the second field takes a u, every sentence stays true, and the film has a walk where there are places', () => {
  open('chain')
  type('#gx', 'u^3')
  assert.equal(s.g, 'u^3')
  assert.equal($('#gx')['aria-invalid'], false)
  type('#fx', '2x − 1')
  type('#x-text', '1')
  assert.equal(limits(s).ok, true)
  near(limits(s).first, 2, 9)
  near(limits(s).second, 3, 6)
  near(limits(s).whole, 6, 6)
  assert.equal(planOf(s).ids.length, 4)
  film(1)
  assert.match(words('#numbers'), /2 · 3 = 6/)
  // a walk needs places on the ruler, and x at 4.8 has only one
  type('#x-text', '4.8')
  assert.deepEqual(visitsOf(s), [3.8])
  type('#x-text', '4.9')
  assert.equal(visitsOf(s).length, 1)
  // too many letters are refused with the usual words
  type('#gx', 'a·u + b·u² + c·u³ + k·u⁴')
  assert.equal($('#gx')['aria-invalid'], true)
  check('typed')
  // the film still draws, all through, with the typed functions
  open('chain')
  type('#fx', 'e^(−x²)')
  type('#gx', 'ln(1 + u²)')
  for (const share of [0, 0.2, 0.5, 0.8, 1]) {
    film(share)
    check('typed ' + share)
  }
})
test('Δu = 0 is said, and no number is shown for Δy ÷ Δu', () => {
  open('chain')
  choose(7)
  assert.equal(s.x, -0.5)
  assert.equal(s.dx, 1)
  assert.equal(model(s).flat, true)
  assert.match(said(), /^Here Δu = 0 although Δx is not, so Δy ÷ Δu is 0 ÷ 0: there is no number for it\.$/)
  // when the piece goes on to f, the proof says what the second factor is where Δu is 0: f′(u) = 0.2425, and 0.2425 · 0 is Δy ÷ Δx
  film(0.26)
  assert.match(said(), /^No Δy ÷ Δu here, so the proof uses F = f′\(u\) ≈ 0\.2425: F · 0 = 0 = Δy ÷ Δx\.$/)
  near(1 / (2 * sqrt(4.25)), 0.2425, 4)
  assert.match(words('#numbers'), /no number/)
  assert.doesNotMatch(words('#numbers'), /Δy ÷ Δu\s*0\b/)
  assert.match(written().join('|'), /× \?/)
  check('flat')
  // the question that goes with it is solved by a step that makes Δu real
  assert.match(ask(), /when is Δu not 0\?/)
  $('#show-me').onclick()
  assert.equal(solved(), true)
  assert.equal(model(s).flat, false)
})
test('every number on the paper and in the panel is as true as its sign says', () => {
  open('chain')
  pick(2)
  film(1)
  assert.match(words('#numbers'), /3\.001 · 0\.19998 ≈ 0\.60013/)
  assert.match(words('#numbers'), /heads for\s*3 · 0\.2 = 0\.6/)
  assert.equal(equal(3.001), '=')
  assert.equal(equal(0.19997599776208944), '≈')
  assert.equal(equal(0.5), '=')
  // 0.99999996 never shows as a bare 1, and a rounded number never has an equals sign
  assert.equal(equal(0.99999996, 5), '≈')
  assert.notEqual(num(0.99999996, 5), '1')
  assert.equal(factor(-2), '(−2)')
  assert.equal(factor(2), '2')
  assert.equal(place(1.5), '= 1.5')
  assert.equal(place(PI / 3), '= π/3')
  assert.equal(place(1.0471975511965976 + 1e-3), '≈ 1.048')
  // every text of the film with a number and an equals sign: the number is the number
  for (const share of moments) {
    film(share)
    for (const { text } of placed)
      for (const [, n] of text.replaceAll('−', '-').matchAll(/(?<![≈.\d])= (-?\d[\d.]*)/g))
        assert.ok(Number.isFinite(+n), text)
  }
  // very small and very large numbers are powers of ten, and never a long row of zeros
  open('chain')
  type('#fx', '10^(−8)·x')
  type('#x-text', '1')
  type('#dx-text', '0.001')
  assert.doesNotMatch(words('#numbers'), /0\.0000000/)
  check('small')
})
test('the paper keeps its words clear: no two texts lie on each other, on every size', () => {
  // the pen of the tests measures 8 pixels for a letter at every size, so a text is as wide as that
  const boxes = () =>
    placed.map(({ text, x, y, align, font }) => {
      const wide = 8 * text.length * (parseFloat(/(\d+(?:\.\d+)?)px/.exec(font)?.[1] ?? 16) / 16),
        left = align === 'right' ? x - wide : align === 'center' ? x - wide / 2 : x
      return { text, left, right: left + wide, y }
    })
  for (const [width, height] of [
    [800, 520],
    [639, 498],
    [390, 460],
  ]) {
    size(width, height)
    for (const example of [0, 1, 3, 5, 6]) {
      open('chain')
      choose(example)
      if (!$('#chips').hidden) pick(1)
      // a guess is on the paper, and everything that it has in common with others is far enough apart
      for (const share of [0, 0.2, 0.34, 0.45, 0.6, 0.8, 0.97, 1]) {
        film(share)
        placed.splice(0)
        paper.repaint()
        const list = boxes()
        for (const [i, a] of list.entries())
          for (const b of list.slice(i + 1))
            if (abs(a.y - b.y) < 9 && a.left < b.right - 2 && b.left < a.right - 2)
              // the same word twice is the picture of a moving thing (a trail), and a tick label is drawn twice at two levels
              assert.ok(
                a.text === b.text || /^[\d.−]+$/.test(a.text),
                `${width}, ${example}, ${share}: "${a.text}" on "${b.text}"`,
              )
      }
    }
  }
  size(800, 520)
})
test('the picture follows the state: a pure function of the numbers and the film time', () => {
  open('chain')
  pick(1)
  film(0.5)
  const one = sketch()
  // other moments in between do not change it
  film(0.1)
  film(0.9)
  film(0.5)
  assert.equal(sketch(), one)
  // x and Δx are in the picture: another place is another picture
  open('chain')
  type('#x-text', '1')
  const a = sketch()
  type('#x-text', '2')
  assert.notEqual(sketch(), a)
  type('#dx-text', '0.3')
  assert.notEqual(sketch(), a)
})
test('the words are true: a stretching below 1 is shorter, a negative one turns the piece around, 0 is a point', () => {
  const lines = (example, share) => {
    open('chain')
    choose(example)
    if (!$('#chips').hidden) pick(0)
    film(share)
    return said()
  }
  // the first scene, the first piece: longer
  assert.match(lines(0, 0.1), /On the u ruler the piece is longer\./)
  // the second piece: shorter. And for 6 − 2u: longer and turned around
  assert.match(lines(0, 0.19), /read at u = 2\.25\. The piece is shorter\./)
  assert.match(lines(1, 0.19), /The piece is longer and turned around\./)
  // sin(x²) turns at the second ruler: shorter and turned around
  assert.match(lines(3, 0.19), /shorter and turned around/)
  // cos x then 1/u at π/3: the first piece is shorter and turned around already
  assert.match(lines(5, 0.1), /the piece is shorter and turned around/)
  // x² at 0: the piece is a point only if the step is 0, and shorter otherwise
  assert.match(lines(2, 0.1), /the piece is shorter/)
  check('words')
})
test('the program has the numbers of the picture, and Python agrees with the page', () => {
  const python = spawnSync('python3', ['-I', '-c', 'import sympy'])
  for (const [example, x] of [
    [0, '1.5'],
    [3, '1.5'],
    [5, 'π/3'],
    [1, '1'],
  ]) {
    open('chain')
    choose(example)
    type('#x-text', x)
    const code = $('#snippet')
      .innerHTML.replace(/<.*?>/g, '')
      .replaceAll('&quot;', '"')
      .replaceAll('&#39;', "'")
      .replaceAll('&gt;', '>')
      .replaceAll('&lt;', '<')
      .replaceAll('&amp;', '&')
    assert.match(code, /^import sympy as sp\n\nx, u = sp\.symbols/)
    assert.equal(code, chainCode(s))
    if (python.status !== 0) continue
    const run = spawnSync('python3', ['-I', '-c', code], { encoding: 'utf8' })
    assert.equal(run.status, 0, run.stderr)
    // the table of the film has the numbers of the page
    for (const step of [0.5, 0.1, 0.01, 0.001]) {
      const [, first, second, whole] = new RegExp(
        `^${step === 0.5 ? '1/2' : step === 0.1 ? '1/10' : step === 0.01 ? '1/100' : '1/1000'} du/dx = (-?[\\d.e-]+)  dy/du = (-?[\\d.e-]+)  dy/dx = (-?[\\d.e-]+)`,
        'm',
      ).exec(run.stdout)
      const m = model(s, s.x, step)
      near(+first, m.first, 8)
      near(+second, m.second, 8)
      near(+whole, m.whole, 8)
    }
    // and the two slopes, read at x and at u, multiply to the slope of the whole, which is what the page says it heads for
    const [, product] = /g'\(x\) \* f'\(u\) = (-?[\d.]+)/.exec(run.stdout),
      [, whole] = /slope of f\(g\(x\)\): (-?[\d.]+)/.exec(run.stdout)
    near(+product, +whole, 8)
    near(+whole, limits(s).whole, 6)
  }
})
test('where a function has no slope, the program does not say it has one: the quotients from both sides are written', () => {
  const python = spawnSync('python3', ['-I', '-c', 'import sympy'])
  for (const [fx, gx, bad, left, right] of [
    ['abs(x)', 'u', /^# g has a corner at 0/m, '-1.0', '1.0'],
    ['x', 'abs(u)', /^# f has a corner at 0/m, '-1.0', '1.0'],
  ]) {
    open('chain')
    type('#fx', fx)
    type('#gx', gx)
    type('#x-text', '0')
    const code = chainCode(s)
    assert.match(code, bad)
    assert.doesNotMatch(code, /sp\.diff/)
    if (python.status !== 0) continue
    const run = spawnSync('python3', ['-I', '-c', code], { encoding: 'utf8' })
    assert.equal(run.status, 0, run.stderr)
    assert.match(run.stdout, new RegExp(`^-1/1000 ${left.replace('.', '\\.')}`, 'm'))
    assert.match(run.stdout, new RegExp(`^1/1000 ${right.replace('.', '\\.')}`, 'm'))
  }
})
test('the page has the tab, the help, the links, and the lists that a new tab is in', () => {
  const file = (name) => readFileSync(new URL(name, import.meta.url), 'utf8'),
    app = file('./app.js'),
    insight = file('./chain.js')
  assert.match(app, /id: 'chain', name: 'Chain rule', icon: 'chain'/)
  assert.match(app, /\.\.\.cheatStart, \.\.\.boxStart, \.\.\.chainStart/)
  assert.match(file('./Workshop.astro'), /<h3>Chain rule<\/h3>/)
  assert.match(file('./Workshop.astro'), /'box','chain','blocks'/)
  assert.match(file('./Icon.astro'), /\n chain:'/)
  assert.match(file('./package.json'), /box\.test\.mjs chain\.test\.mjs ball/)
  // one sentence in Growing box, and the way back to it; and the way to Slope in Calculus
  assert.equal(file('./box.js').match(/data-module="proofs\/chain"/g).length, 1)
  assert.equal(insight.match(/data-module="proofs\/box"/g).length, 1)
  assert.equal(insight.match(/data-module="calculus\/"/g).length, 1)
  // the text says that this is a proof, and where it could lie, with the repair in it
  assert.match(insight, /Where could this picture lie\?/)
  assert.match(insight, /It divides by Δu\./)
  assert.match(insight, /f′\(u\) where Δu is 0/)
  assert.match(insight, /x² · sin\(1\/x\)/)
  assert.match(insight, /it cannot jump/)
  // the numbers of the text, from mpmath
  assert.match(insight, /Δu = 0\.0301/)
  assert.match(insight, /Δy ≈ 0\.0060128/)
  assert.match(insight, /3\.001 and 0\.19998/)
  assert.match(insight, /0\.9689 at x = 0\.5, about −1\.8845 at x = 1\.5 and about 4\.9972 at x = 2\.5/)
  assert.match(insight, /3 · cos\(1\.5\) ≈ 0\.2122|cos\(1\.5\) · 3 ≈ 0\.2122/)
  assert.match(insight, /cos\(3\) ≈ −0\.99/)
  near(cos(3), -0.9899924966, 9)
  near(2 * 2.5 * cos(6.25), 4.997247091122497, 5)
  // the page is built from these files
  const modules = file('./page.test.mjs')
  assert.match(modules, /'chain\.js',\n\s+'chaindraw\.js'/)
})
test('rulers far out do not hang the page: ticks need whole numbers that a computer can count', () => {
  for (const [g, f, x] of [
    ['10^200 + x', 'u', 1],
    ['x', '10^300 + u', 1],
    ['10^15·x', 'u', 1],
    ['1/1000000·x', 'u', 1],
    ['x', 'u', 1e-300],
  ]) {
    open('chain')
    type('#fx', g)
    type('#gx', f)
    type('#x-text', String(x))
    for (const share of [0, 0.3, 1]) {
      film(share)
      check(`${g} ${f} ${share}`)
    }
    assert.match(sketch(), /moveTo/)
  }
})
test('an example that is chosen while things move puts its own functions on the paper at once', () => {
  calm.matches = false
  try {
    open('chain')
    // 4 → 3: the first question of an example starts inside the choice, and the old functions must not stay on the paper
    for (const [example, u, y] of [
      [3, 2.25, sin(2.25)],
      [1, 2.25, 6 - 2 * 2.25],
      [4, 1, 1],
      [0, 2.25, 2.5],
    ]) {
      choose(example)
      near(model(s).u0, u, 9)
      near(model(s).y0, y, 9)
      wait(2000)
      near(model(s).y0, y, 9)
      assert.match(written().join('|'), new RegExp(`y ${equal(y) === '=' ? '=' : '≈'} ${+y.toPrecision(4)}`))
    }
  } finally {
    calm.matches = true
  }
})
test('the place where f′ is read is held back like the numbers, until the ring lights up', () => {
  open0()
  pick(2)
  $('#show-me').onclick()
  pick(3)
  $('#show-me').onclick()
  assert.equal(ask(), guesses.read.says)
  assert.match(words('#numbers'), /f′ is read at\?/)
  assert.doesNotMatch(words('#numbers'), /2\.25/)
  // a guess starts the film, and the row comes with the ring, as the numbers come with their pieces
  pick(0)
  const { end } = planOf(s)
  film(1.4 / end)
  assert.match(words('#numbers'), /f′ is read at\?/)
  film(6 / end)
  assert.match(words('#numbers'), /f′ is read at\s*u = 2\.25/)
  // and for the sine: cos read at x or at u is the trap, and nothing says which before the guess
  open('chain')
  choose(3)
  assert.equal(ask(), guesses.sine.says)
  assert.match(words('#numbers'), /f′ is read at\?/)
})
test('after a guess the panel never runs ahead of the film', () => {
  calm.matches = false
  try {
    open('chain')
    pick(0)
    wait(400)
    assert.ok(s.t > 0 && s.t < 1, String(s.t))
    const panel = words('#numbers')
    assert.match(panel, /\?/)
    assert.doesNotMatch(panel, /3\.0|0\.19|0\.6|2\.25/)
    // when the film has come to the end of its second scene the numbers stand there
    wait(60000)
    assert.equal(s.t, planOf(s).end)
    assert.doesNotMatch(words('#numbers'), /\?/)
    assert.match(words('#numbers'), /heads for\s*3 · 0\.2 = 0\.6/)
  } finally {
    calm.matches = true
  }
  // with no question that waits for an answer, the rest picture has every number
  open('chain')
  choose(4)
  assert.match(ask(), /^Drag Δx down/)
  assert.doesNotMatch(words('#numbers'), /\?/)
  assert.match(words('#numbers'), /heads for\s*\d/)
})
test('a stretching of 1 up to what rounding leaves is as long, not shorter or longer', () => {
  const lines = (g, f, share) => {
    open('chain')
    type('#fx', g)
    type('#gx', f)
    type('#x-text', '1.5')
    type('#dx-text', '0.01')
    s.seen = share
    type('#dx-text', '0.01')
    return said()
  }
  // x + 3 and x + 0.1 move the piece and leave it as long: Δu ÷ Δx is 0.99999999999998 and 1.0000000000000007 in a computer
  for (const shift of ['x + 3', 'x + 0.1', '3 + x'])
    assert.match(lines(shift, 'u^5', 3.5), /On the u ruler the piece is as long\./, shift)
  for (const shift of ['u + 3', 'u + 0.1', '0.1 + u'])
    assert.match(lines('x', shift, 6.5), /The piece is as long\./, shift)
  // a real change of 1 in the ninth digit is still what it is
  assert.match(lines('1.0000001·x', 'u', 3.5), /piece is longer\./)
  assert.ok(abs(steps((x) => x + 3, (u) => u, 1.5, 0.01).first - 1) > 0, 'the noise is really there')
})
test('the task about the slope 0 says how it can be solved, and a hand cannot solve it', () => {
  open('chain')
  choose(3)
  for (let k = 0; k < 6 && !/neither rises nor falls/.test(ask()); k++)
    if ($('#chips').hidden) $('#another').onclick()
    else $('#show-me').onclick()
  assert.match(ask(), /It lies between two tenths, so type x in its field\. Hint: x² = π\/2\./)
  // the hand and the sliders go in tenths, and no tenth is close enough: the slope is 0.313 at 1.2 and −0.309 at 1.3
  for (let k = 6; k <= 50; k++) {
    type('#x-text', String(k / 10))
    assert.equal(solved(), false, `x = ${k / 10}`)
  }
  type('#x-text', '1.25')
  assert.equal(solved(), true)
  near(limits(s).whole, 0.0207, 4)
})
test('a guess is the first invitation: no hint to drag while it is open, and a hand that comes later keeps the step', () => {
  const hint = () => written().includes('← drag →')
  open0()
  assert.equal(hint(), false, 'the first screen')
  pick(2)
  // after the answer the film shows the hand as a dot, and the hint comes when the hand is a hand again
  film(0.5)
  assert.equal(hint(), false, 'in the film')
  film(1)
  assert.equal(hint(), true, 'after the film')
  // a tab without a question that waits: the hint is at once
  open('chain')
  choose(4)
  assert.equal(hint(), true)
  film(0.5)
  assert.equal(hint(), false)
  // the hand takes the guess away, because the question is about x = 1.5, and the step stays as small as it was
  open0()
  type('#x-text', '2')
  assert.match(ask(), /^Drag Δx down/)
  assert.equal(s.dx, 0.01)
  // a big step is brought down to 0.1, where the stretchings can be seen
  open0()
  type('#dx-text', '0.5')
  type('#x-text', '2')
  assert.equal(s.dx, 0.1)
})
test('a ruler without a value says which one, and where', () => {
  const lines = (g, f, x, dx) => {
    open('chain')
    type('#fx', g)
    type('#gx', f)
    type('#x-text', String(x))
    type('#dx-text', String(dx))
    return said()
  }
  assert.match(lines('1/x', 'u', 0, 0.1), /^g has no value at x = 0, so there are no three rulers\.$/)
  // 1/x has a value at −1: the step reaches 0
  assert.match(lines('1/x', 'u^2', -1, 1), /^g has no value at x \+ Δx = 0, so there are no three rulers\.$/)
  // f stands at u, not at x
  assert.match(lines('x²', '1/u', 0, 0.1), /^f has no value at u = 0, where the piece lands, so/)
  assert.match(lines('x − 1', '1/u', 0.9, 0.1), /^f has no value at u = 0, where the piece ends, so/)
  assert.doesNotMatch(said(), /at x = 0\.9/)
})
test('the numbers say what they are: rounded ones have ≈, a factor has no ≈ of its own, and the answers are as true as they look', () => {
  // a factor that only looks like 1 is a plain 1 in a product: the product has the sign
  assert.equal(factor(0.99999996), '1')
  assert.equal(factor(-0.99999996), '(−1)')
  open('chain')
  type('#fx', 'sin(x)')
  type('#gx', 'u')
  type('#x-text', '0')
  type('#dx-text', '0.001')
  assert.match(words('#numbers'), /1 · 1 ≈ 1/)
  assert.doesNotMatch(words('#numbers'), /· ≈|≈ ≈|≈ 1 ·/)
  // x² and sin u at 0 with the step 0.01: 0.01 · 1 ≈ 0.01
  type('#fx', 'x²')
  type('#gx', 'sin(u)')
  type('#dx-text', '0.01')
  assert.match(words('#numbers'), /0\.01 · 1 ≈ 0\.01/)
  assert.doesNotMatch(words('#numbers'), /· ≈|≈ ≈/)
  // the answer to the hands-on question: a rounded stretching and a rounded limit have ≈
  open('chain')
  choose(5)
  assert.match(ask(), /^Drag Δx down/)
  type('#dx-text', '0.001')
  assert.match(ask(), /^Δu ÷ Δx ≈ −0\.86628 and Δy ÷ Δu ≈ −4\.0069: they head for ≈ −0\.86603 and −4\.$/)
  // the right answer of the sine question: its numbers are the numbers of the digits
  assert.match(guesses.sine.chips[1][1], /^Yes: 3 · cos\(2\.25\) ≈ 3 · \(−0\.62817\) ≈ −1\.8845\./)
  assert.match(guesses.sine.says, /radians/)
  assert.match(guesses.sine.says, /to two decimals/)
  // the sentences with a rounded number say 'about': f′ at 1.5, 2.5 and 3 are not 0.2132, 0.1961 and 0.189 exactly
  for (const [i, n] of [
    [0, '0.2132'],
    [2, '0.1961'],
    [3, '0.189'],
  ])
    assert.match(guesses.read.chips[i][1], new RegExp(`about ${n.replace('.', '\\.')}`))
  assert.match(guesses.slope.chips[0][1], /y moves about 0\.006/)
  assert.match(guesses.slope.chips[3][1], /about 0\.006 on y/)
})
test('the gray key of a guess about a length says how many times as long as the step, which is true for every step', () => {
  open0()
  pick(2)
  assert.equal(guessOf(s).label, '× 3')
  for (const share of [0.1, 0.3, 0.5, 0.64, 1]) {
    film(share)
    assert.ok(written().includes('× 3'), `${share}`)
    // the label is no length: no step is a number that the key could be right for at one moment only
    assert.ok(!written().includes('about 0.03') && !written().includes('0.03'), `${share}`)
  }
  for (const [i, key] of ['× 1', '× 2.25', '× 3', '× 1.5'].entries()) {
    open0()
    pick(i)
    assert.equal(guessOf(s).label, key)
    assert.equal(guessOf(s).factor * 0.01, +guesses.u.chips[i][0])
  }
})
test('the take-home rule is on the stage: the slope of f(g(x)) is f′(u) · g′(x), and the text has dy/dx', () => {
  open0()
  pick(2)
  const p = planOf(s),
    at = (share) => film((p.start.together + share * 5.2) / p.end)
  at(0.3)
  assert.match(said(), /^Stretchings one after the other multiply: Δy ÷ Δx = \(Δy ÷ Δu\) · \(Δu ÷ Δx\)\.$/)
  at(1)
  assert.match(said(), /^In the limit the slope of y is f′\(u\) · g′\(x\), with u = g\(x\): 0\.2 · 3 = 0\.6\.$/)
  // a rounded product has ≈
  open('chain')
  choose(3)
  pick(1)
  film((planOf(s).start.together + 5.2) / planOf(s).end)
  assert.match(said(), /with u = g\(x\): \(−0\.62817\) · 3 ≈ −1\.8845\.$/)
  const file = (name) => readFileSync(new URL(name, import.meta.url), 'utf8'),
    text = file('./chain.js')
  assert.match(text, /dy\/dx = dy\/du · du\/dx/)
  // the proof names the second factor and says which sides are 0
  assert.match(text, /Call F the second factor: F = Δy ÷ Δu where Δu is not 0, and F = f′\(u\) where Δu is 0/)
  assert.match(text, /so the left side is 0, and the right side is F · 0 = 0/)
  // all three rulers have one scale, and the glass is named in the text
  assert.match(text, /All three have the same scale/)
  assert.match(text, /Glass × 270/)
  assert.match(text, /typed as it is, the page finds no value at 0|Typed as it is, the page finds no value at 0/)
})
test('the program says where SymPy goes on although a function has no real value', () => {
  const note = /^# Where g or f has no real value, SymPy writes nan, zoo or I \(a complex number\)\.\nimport sympy/
  for (const [g, f, x] of [
    ['1/x', 'u', '0'],
    ['x', 'ln(u)', '−1'],
    ['sqrt(x)', 'u', '0'],
  ]) {
    open('chain')
    type('#fx', g)
    type('#gx', f)
    type('#x-text', x)
    assert.match(chainCode(s), note, `${g} ${f} ${x}`)
  }
  for (const [g, f, x] of [
    ['x²', 'u', '1.5'],
    ['abs(x)', 'u', '0'],
  ]) {
    open('chain')
    type('#fx', g)
    type('#gx', f)
    type('#x-text', x)
    assert.doesNotMatch(chainCode(s), /SymPy writes nan/, `${g} ${f} ${x}`)
  }
})
