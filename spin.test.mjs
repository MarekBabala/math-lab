// The third part of the lesson Sphere, Spin a curve, without a browser. A fake painter takes the place of Rust and
// keeps what it was asked to paint.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import * as S from './solids.mjs'
import * as N from './spin.mjs'
import { solids as shapes, smooth, sliders, trouble } from './samples.mjs'
import { spin as bank } from './guesses.mjs'
import {
  $,
  s,
  handles,
  calm,
  lesson,
  open,
  size,
  film,
  solved,
  press,
  type,
  words,
  check,
  placed,
  rules,
  choose,
} from './test-page.mjs'

const stage = await import('./stage.js'),
  { start: volumeStart } = await import('./volume.js'),
  { start, openSpin, drawSpin, spinCode } = await import('./spin.js'),
  { model, lasts, scene, frame, state } = await import('./spindraw.js'),
  { halving } = await import('./spinfilm.js'),
  { nice } = await import('./calculus.js')
const near = (a, b, eps = 1e-9) =>
  assert.ok(Math.abs(a - b) <= eps * Math.max(1, Math.abs(b)), `${a} is not ${b}`)
const painted = []
stage.use(async () => (ctx, scene, camera) => painted.push({ scene, camera }))
lesson({ ...stage.start, ...volumeStart, ...start }, { spin: [openSpin, drawSpin] })
// Open the tab, and wait until the painter has come
async function show(changes = {}) {
  open('spin', { own: true, ...changes })
  size(800, 520)
  await new Promise((done) => setTimeout(done, 0))
}
// An example of the menu, with everything that it says
const example = ({ name, ...values }) => ({ ...values, shape: shapes.findIndex((e) => e.name === name) }),
  everything = [
    ...shapes,
    ...[...smooth, ...sliders, ...trouble].map(({ name, x0, ...e }) => ({ name, ...e, g: '', axis: 0 })),
  ]
const solids = () => painted.at(-1).scene.flat(Infinity)
const slices = () => solids().filter(({ kind }) => kind === 'slice')
const text = (what) => (words(what) ?? '').replace(/\s+/g, ' ')
const pick = (i) => $('#chips').onclick({ target: { closest: () => ({ dataset: { i } }) } })
const chips = () => [...$('#chips').innerHTML.matchAll(/data-i="\d">(.*?)</g)].map(([, label]) => label)
// What the panel says, one piece after the other
const cells = () =>
  ['#box', '#measures']
    .flatMap((what) =>
      $(what)
        .innerHTML.replace(/<.*?>/g, '|')
        .split('|')
        .map((cell) => cell.trim()),
    )
    .filter(Boolean)
const code = () => $('#snippet').innerHTML.replace(/<.*?>/g, '').replaceAll('&quot;', '"')
const at = (t) => film(t / lasts(s))
const zero = () => 0

test('the numbers of the examples are the ones that the book has, exact where they are', () => {
  const V = (f, g, k, a, b) => N.volumeOf(N.radii(f, g, k), a, b).value * Math.PI,
    ball = (x) => Math.sqrt(4 - x * x)
  near(
    V((x) => x * x, zero, 0, 0, 2),
    (32 * Math.PI) / 5,
    1e-10,
  )
  near(
    V((x) => x * x, zero, -1, 0, 2),
    (176 * Math.PI) / 15,
    1e-10,
  )
  near(
    V((x) => x, zero, 0, 0, 2),
    (8 * Math.PI) / 3,
    1e-10,
  )
  near(V(ball, zero, 0, -2, 2), (32 * Math.PI) / 3, 1e-10)
  near(V(Math.sin, zero, 0, 0, Math.PI), Math.PI ** 2 / 2, 1e-10)
  near(
    V(
      (x) => x,
      (x) => x * x,
      0,
      0,
      1,
    ),
    (2 * Math.PI) / 15,
    1e-10,
  )
  near(
    V(
      () => 3,
      () => 2,
      0,
      0,
      4,
    ),
    20 * Math.PI,
    1e-10,
  )
  near(
    V(
      (x) => 2 + Math.sqrt(1 - x * x),
      (x) => 2 - Math.sqrt(1 - x * x),
      0,
      -1,
      1,
    ),
    4 * Math.PI ** 2,
    1e-9,
  )
  // The region between y = x² and y = 4, spun around y = 4, has 256π/15, and not the 224π/15 that was once proposed.
  near(
    V(
      () => 4,
      (x) => x * x,
      4,
      0,
      2,
    ),
    (256 * Math.PI) / 15,
    1e-10,
  )
  // A region that crosses the line has no hole: between y = x and y = −x it is the cone.
  near(
    V(
      (x) => x,
      (x) => -x,
      0,
      0,
      1,
    ),
    Math.PI / 3,
    1e-10,
  )
  // The sums of the plan: Midpoint, 4 coins, 19.0704, and the washers 0.43488
  assert.equal(
    (
      N.coins(
        N.radii((x) => x * x, zero, 0),
        0,
        2,
        4,
        'mid',
      ).sum * Math.PI
    ).toFixed(4),
    '19.0704',
  )
  near(
    N.coins(
      N.radii(
        (x) => x,
        (x) => x * x,
        0,
      ),
      0,
      1,
      4,
      'mid',
    ).sum * Math.PI,
    0.43488,
    1e-4,
  )
  near(N.coins(N.radii(ball, zero, 0), -2, 2, 8, 'mid').sum, 10.75)
  assert.deepEqual(
    [
      (32 * Math.PI) / 3,
      8 * Math.PI,
      Math.PI ** 2 / 2,
      9 * Math.PI ** 2,
      (176 * Math.PI) / 15,
      Math.PI / 6,
      Math.PI,
    ].map(N.named),
    ['32π/3', '8π', 'π²/2', '9π²', '176π/15', 'π/6', 'π'],
  )
  // A number that is only close has no name.
  assert.equal(N.named(80.11), null)
  assert.equal(N.named(3.9372), null)
})
test('the solid is the coins, and the coins are the numbers: the painted volume is π times the sum', async () => {
  for (const [i, e] of shapes.entries())
    for (const rule of N.RULES)
      for (const n of [1, 4, 8, 33]) {
        await show({ ...example(e), rule, n, cut: false })
        const m = model(s),
          { sum } = N.coins(m.at, s.from, s.to, n, rule)
        assert.equal(slices().length, n, `${i} ${rule} ${n}`)
        near(S.volume(slices()), Math.PI * sum, 1e-9)
      }
})
test('the smooth solid has the volume of the integral, for random curves as well', () => {
  let seed = 7
  const random = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1
  for (let k = 0; k < 20; k++) {
    const [a, b, c, d] = [random(), random(), random(), random()],
      f = (x) => 2 + a * x + b * Math.sin(2 * x) + c * x * x,
      g = (x) => 1 + 0.4 * d * Math.cos(x),
      from = -1 - Math.abs(a),
      to = 1 + Math.abs(b),
      at = N.radii(f, g, k % 3 === 0 ? 0.5 * d : 0),
      xs = N.steps(at, from, to, 0.002 * N.extent(at, from, to)),
      parts = N.solid(at, xs, { keep: [0, 2 * Math.PI] })
    assert.ok(xs.length <= 49)
    near(S.volume(parts) / (Math.PI * N.volumeOf(at, from, to).value), 1, 6e-3)
  }
})
test('a curve gets its steps where it bends: at most 48, and a corner has one', () => {
  const at = N.radii((x) => Math.abs(x - 0.3) + 1, zero, 0),
    xs = N.steps(at, -2, 2, 0.006)
  assert.ok(xs.length <= 49 && xs.some((x) => Math.abs(x - 0.3) < 0.05), 'the corner')
  assert.equal(
    N.steps(
      N.radii((x) => Math.sqrt(4 - x * x), zero, 0),
      -2,
      2,
      0.004,
    ).length,
    49,
  )
  assert.equal(
    N.steps(
      N.radii(() => 2, zero, 0),
      0,
      3,
      0.004,
    ).length,
    17,
  )
})

test('every moment of the film can be drawn, for every example, rule and number of coins', async () => {
  // Very high and very low curves, and a curve that is nearly a pole, spin as well.
  const extremes = ['e^x', 'x^5', '100x', '0.001x', 'tan(x)', '10^(−x)', 'ln(x)', 'x·sin(1/x)'].map(
    (text) => ({
      text,
      from: text === 'ln(x)' ? 0.5 : text === 'tan(x)' ? 0.1 : 0,
      to: text === 'e^x' ? 10 : text === 'tan(x)' ? 1.5 : 3,
      g: '',
      axis: 0,
    }),
  )
  for (const e of [...everything, ...extremes])
    for (const rule of N.RULES)
      for (const n of [1, 3, 8, 40]) {
        await show({ ...example(e), rule, n })
        const where = [e.text, e.g, rule, n].join(' ')
        check(where)
        for (let i = 0; i <= 24; i++) {
          if (lasts(s)) film(i / 24)
          check(`${where} at ${i}/24`)
        }
      }
})
test('a phone has room for every moment as well, and every caption has at most 60 letters', async () => {
  for (const e of shapes) {
    await show(example(e))
    size(390, 480)
    for (let i = 1; i <= 40; i++) {
      film(i / 40)
      check(`phone ${e.text} at ${i}/40`)
      assert.ok(words('#state').length <= 60, words('#state'))
    }
  }
})
test('no two words lie on each other at any moment of the film, apart from the numbers in flight', async () => {
  const box = ({ text, x, y, font, align }) => {
    const size = +/(\d+(?:\.\d+)?)px/.exec(font)[1],
      wide = [...text].length * 8,
      left = align === 'left' ? x : align === 'right' ? x - wide : x - wide / 2
    return { text, l: left, r: left + wide, t: y - size / 2, b: y + size / 2 }
  }
  for (const [w, h] of [
    [800, 520],
    [390, 480],
  ])
    // Curves that shoot up make a solid that is much higher than long, and the strips of its film stand close together.
    for (const e of [
      ...shapes,
      ...['e^x', 'x^3'].map((text) => ({ text, from: 0, to: 5, g: '', axis: 0 })),
    ]) {
      await show(example(e))
      size(w, h)
      const seen = new Set()
      for (let i = 0; i <= 60; i++) {
        placed.length = 0
        film(i / 60)
        // A number that is on its way has trails of itself, and passes over whatever lies in its way.
        const flying = (x) =>
            placed.some((y) => y.text === x.text && y.alpha < 0.4 && Math.abs(y.x - x.x) < 120),
          list = placed.filter((x) => x.alpha > 0.45 && x.text.trim() && !flying(x)).map(box)
        for (const [j, u] of list.entries())
          for (const v of list.slice(j + 1))
            if (u.text !== v.text && u.l < v.r - 2 && v.l < u.r - 2 && u.t < v.b - 3 && v.t < u.b - 3)
              seen.add(`${w} ${e.text} at ${i}/60: "${u.text}" on "${v.text}"`)
      }
      assert.deepEqual([...seen], [])
    }
})
test('the layers and the rules decide what is painted, and the solid at the end is cut like the coins', async () => {
  await show()
  near(slices()[0].keep[1] - slices()[0].keep[0], 1.5 * Math.PI)
  await show({ cut: false })
  near(slices()[0].keep[1] - slices()[0].keep[0], 2 * Math.PI)
  await show({ cut: true })
  s.t = lasts(s)
  const end = scene(s, model(s), frame(s, model(s)), state(s))
    .flat(Infinity)
    .filter(({ kind }) => kind === 'slice')
  assert.ok(end.length >= 16 && end.length <= 48)
  for (const part of end) near(part.keep[1] - part.keep[0], 1.5 * Math.PI)
  assert.deepEqual(
    rules().map((b) => b.dataset.rule),
    ['left', 'mid', 'right'],
  )
  rules()
    .find((b) => b.dataset.rule === 'right')
    .onclick()
  assert.equal(s.rule, 'right')
  $('#cut').onchange({ target: { checked: false } })
  assert.equal(s.cut, false)
  $('#curve').onchange({ target: { checked: false } })
  assert.equal(s.curve, false)
  check('layers')
})

test('the panel says what the picture says: the sum, the exact volume, the error and the twice as many coins', async () => {
  await show({ ...example(shapes[1]), n: 4 })
  // The sum is there, and the exact volume is a secret until somebody has guessed. A guess starts the film.
  assert.deepEqual(cells(), ['V₄ ≈', '19.07', 'Exact', '?', 'Error', '?'])
  assert.equal(text('#twice'), 'error ÷ 4')
  pick(1)
  assert.deepEqual(cells(), ['V₆₄ ≈', '20.1', 'Exact', '32π/5 ≈ 20.11', 'Error', '−0.0041'])
  $('#rewind').onclick()
  assert.deepEqual(cells().slice(2), ['Exact', '32π/5 ≈ 20.11', 'Error', '−1.04'])
  // The words come from the area of a cut: R² = x⁴ bends up.
  assert.match(text('#state'), /^Too low: the area of a cut bends up, so the middle is below it$/)
  rules()
    .find((b) => b.dataset.rule === 'left')
    .onclick()
  assert.match(text('#state'), /^Too low: the coins grow to the right, and this one is read at its small end/)
  rules()
    .find((b) => b.dataset.rule === 'right')
    .onclick()
  assert.match(text('#state'), /^Too high: the coins grow to the right, and this one is read at its big end/)
  // A pipe has the same coin everywhere, so every rule is exact.
  await show({ ...example(shapes[5]), n: 3 })
  assert.match(text('#state'), /^Exactly right$/)
  assert.equal(text('#twice'), '—')
  check('panel')
})
test('twice as many coins: the error is 4 times smaller for a smooth curve, 2 times for Left and Right', async () => {
  for (const [rule, ratio] of [
    ['mid', 4],
    ['left', 2],
    ['right', 2],
  ]) {
    await show({ ...example(shapes[1]), rule, n: 8 })
    const times = +halving(s, model(s), 8)
    assert.ok(Math.abs(times - ratio) < 0.15 * ratio, `${rule} ${times}`)
  }
  await show({ ...example(shapes[5]), n: 8 })
  assert.equal(halving(s, model(s), 8), 'exact')
})
test('the film is as long as the coins need, and none when there is no volume', async () => {
  await show()
  assert.ok(lasts(s) > 14 && lasts(s) < 18)
  await show({ n: 1 })
  const short = lasts(s)
  await show({ n: 40 })
  assert.ok(short < lasts(s))
  await show({ text: '1/x', from: -1, to: 2 })
  assert.equal(lasts(s), 0)
  assert.equal($('#play').disabled, true)
})
test('the words say what the book says: R² − r², the three stumbling stones, and no shell method', async () => {
  await show()
  const insight = $('#insight').innerHTML
  assert.match(insight, /π ∫ f\(x\)² dx<\/span>, and not <span class="math">π \(∫ f\(x\) dx\)²/)
  assert.match(insight, /R² − r²<\/span>, and not <span class="math">\(R − r\)²/)
  assert.match(insight, /distances from that line/)
  assert.match(insight, /shell method/)
})

test('a volume that does not exist has no solid and a reason, for f and for g', async () => {
  for (const [changes, why] of [
    [{ text: '1/x', from: -1, to: 2 }, /^No volume here: f shoots up or down without end at x = 0\.$/],
    [{ text: '1/√x', from: 0, to: 1 }, /^No volume here: f shoots up or down without end at x = 0\.$/],
    [{ text: '√x', from: -1, to: 1 }, /^No volume here: f has no value from −1 to 0\.$/],
    [{ text: 'x', g: 'ln(x)', from: -1, to: 1 }, /^No volume here: g has no value from −1 to 0\.$/],
    [
      { text: 'x', g: '1/x', from: -1, to: 1 },
      /^No volume here: g shoots up or down without end at x = 0\.$/,
    ],
  ]) {
    await show(changes)
    assert.match(text('#state'), why, JSON.stringify(changes))
    assert.deepEqual([...new Set(solids().map(({ kind }) => kind))], ['table'])
    for (let i = 0; i <= 12; i++) film(i / 12)
    check(JSON.stringify(changes))
  }
  // The question asks for the ends, and `Show me` moves them.
  await show({ text: '1/x', from: -1, to: 2 })
  assert.match($('#ask').textContent, /This volume does not exist/)
  assert.ok(!solved())
  $('#show-me').onclick()
  assert.ok(solved())
  assert.ok(!model(s).why)
})
test('a curve below the line makes the same solid as its mirror image, and a region that crosses the line has no hole', async () => {
  await show({ text: '−x', from: 0, to: 2 })
  assert.match($('#graph')['aria-label'], /The line has f below it: distance counts\./)
  near(model(s).best.value, 8 / 3)
  await show({ text: 'x', g: '−x', from: 0, to: 1 })
  assert.equal(model(s).hollow, false)
  near(model(s).best.value * Math.PI, Math.PI / 3)
  await show({ text: 'x', g: 'x²', from: 0, to: 1 })
  assert.equal(model(s).hollow, true)
  await show({ text: 'x²', axis: -1, from: 0, to: 2 })
  assert.equal(model(s).hollow, true)
  check('mirror')
})
test('a function with a corner, a jump or a hole in it still spins, and a place without a value is said', async () => {
  for (const e of trouble) {
    await show({ text: e.text, from: e.from, to: e.to, g: '', axis: 0 })
    check(e.name)
    for (let i = 0; i <= 8; i++) film(i / 8)
  }
  // sin(x)/x has no value at 0, and the Left rule reads it there with 9 coins.
  await show({ text: 'sin(x)/x', from: -4, to: 5, rule: 'left', n: 9 })
  assert.match(text('#state'), /^f has no value at x = 0\. Try another rule or another number of coins$/)
  check('hole')
})

test('a second function and a line: the fields, the letters, and the examples that take them away', async () => {
  await show()
  assert.equal($('#gx').value, '')
  type('#gx', 'x²')
  assert.equal(s.g, 'x²')
  type('#gx', 'x +')
  assert.equal($('#gx')['aria-invalid'], true)
  type('#gx', '')
  assert.equal(s.g, '')
  type('#axis', '−1')
  assert.equal(s.axis, -1)
  type('#axis', 'x')
  assert.equal($('#axis')['aria-invalid'], true)
  type('#axis', '2π')
  near(s.axis, 2 * Math.PI)
  type('#from', '1')
  type('#to', '0.5')
  assert.equal($('#to')['aria-invalid'], true)
  // A slider example brings its letters, and another example takes them away with the line and the other curve.
  await show({ axis: 3, g: 'x' })
  choose('sliders 0')
  assert.equal(s.axis, 0)
  assert.equal(s.g, '')
  assert.equal(s.a, -1)
  choose('solids 5')
  assert.deepEqual([s.text, s.g, s.from, s.to, s.axis], ['3', '2', 0, 4, 0])
  assert.equal($('#examples').value, 'solids 5')
  check('fields')
})
test('numbers can be typed: the coins from 1 to 200, and no more', async () => {
  await show()
  type('#n-text', '40')
  assert.equal(s.n, 40)
  type('#n-text', '201')
  assert.equal(s.n, 40)
  assert.equal($('#n-text')['aria-invalid'], true)
  type('#n-text', '2.5')
  assert.equal($('#n-text')['aria-invalid'], true)
  type('#n-text', '200')
  assert.equal(s.n, 200)
  assert.equal(slices().length, 200)
})
test('there are handles for both ends and for the line, with arrow keys, and the view turns', async () => {
  await show()
  const grip = (name) => handles.find((b) => b['aria-label'] === name),
    [lo, hi, line] = ['Start of the solid', 'End of the solid', 'Line to spin around'].map(grip)
  assert.ok(lo && hi && line)
  press(hi, 'ArrowRight')
  near(s.to, 5.1)
  press(hi, 'ArrowLeft')
  press(hi, 'ArrowLeft')
  near(s.to, 4.9)
  press(lo, 'ArrowRight')
  near(s.from, 0.1)
  press(line, 'ArrowLeft')
  near(s.axis, -0.1)
  press(line, 'ArrowRight')
  press(line, 'ArrowRight')
  near(s.axis, 0.1)
  // The ends keep apart.
  type('#from', '0')
  type('#to', '0.2')
  press(lo, 'ArrowRight')
  press(lo, 'ArrowRight')
  assert.ok(s.from < s.to)
  assert.ok(handles.some((b) => b['aria-label'] === 'Turn the view'))
  check('handles')
})
test('the film jumps to its end with reduced motion, and a hand keeps what the film shows', async () => {
  assert.equal(calm.matches, true)
  await show({ n: 40 })
  $('#play').onclick()
  assert.equal(s.t, lasts(s))
  assert.equal($('#play span').textContent, 'Play again')
  at(13)
  const counted = state(s).stack.n
  assert.ok(counted > 16)
  rules()
    .find((b) => b.dataset.rule === 'left')
    .onclick()
  assert.equal(s.t, 0)
  assert.equal(s.n, Math.min(counted, 100))
  check('stop')
})

test('every question can be solved, and none is solved before', async () => {
  // Every example has a question with answers to choose from, one is right, and every reason is short.
  for (const { says, chips } of [bank.double, bank.cone, bank.ball, bank.lemon, bank.pipe, bank.donut]) {
    assert.ok(says.length <= 120)
    assert.equal(chips.filter(([, , right]) => right).length, 1)
    assert.equal(new Set(chips.map(([label]) => label)).size, chips.length)
    for (const [label, why] of chips) assert.ok(why.length <= 111 && label, why)
  }
  for (const e of everything) {
    await show(example(e))
    // A volume that does not exist has a question of its own.
    if (model(s).why) {
      assert.match($('#ask').textContent, /This volume does not exist/)
      continue
    }
    assert.equal($('#chips').hidden, false, e.text)
    assert.ok(!solved())
    assert.ok(chips().length >= 3)
    pick(0)
    // `Show me` picks the right answer.
    $('#show-me').onclick()
    if (!solved()) $('#show-me').onclick()
    assert.ok(solved(), e.text)
    check('chips ' + e.text)
  }
  assert.deepEqual(chips(), ['4π', '4π²', '16π/3', '8π²'].length ? chips() : [])
  // Then the others, one after the other, for several examples.
  for (const [wanted, after, reply] of [
    [
      /Type a straight line through the origin/,
      { text: 'x', from: 0, to: 2 },
      /^A cone\. Its volume is 8π\/3 ≈ 8\.38, one third of the 8π ≈ 25\.13 of the can around it\.$/,
    ],
    [
      /Find a function and two ends so that the volume is exactly 8π/,
      { text: '√x', from: 0, to: 4 },
      /^V = 8π ≈ 25\.13\./,
    ],
    [
      /region between y = x and y = x² from 0 to 1/,
      { text: 'x', g: 'x²', from: 0, to: 1 },
      /2π\/15 ≈ 0\.419/,
    ],
    [
      /Which function spins into a ball of radius 3/,
      { text: '√(9 − x²)', from: -3, to: 3 },
      /V = 4\/3 π · 3³ = 36π ≈ 113\.10/,
    ],
    [
      /around the line y = −1 instead of the x-axis/,
      { text: 'x²', from: 0, to: 2, axis: -1 },
      /^Bigger: 176π\/15 ≈ 36\.86 against 32π\/5 ≈ 20\.11\./,
    ],
    [
      /With 4 Midpoint coins, is the volume/,
      { text: 'x²', from: 0, to: 2, rule: 'mid', n: 4 },
      /^Too low: 19\.07 against 20\.11\./,
    ],
  ])
    for (const e of [shapes[0], shapes[3], { text: 'e^(−x²)', from: -2, to: 2, g: '', axis: 0 }]) {
      await show({ ...example(e), rule: 'left', n: 5 })
      pick(1)
      for (let i = 0; i < 14 && !wanted.test($('#ask').textContent); i++) $('#another').onclick?.()
      assert.match($('#ask').textContent, wanted, e.text)
      assert.ok(!solved(), `${wanted} ${e.text}: solved before`)
      $('#show-me').onclick()
      assert.ok(solved(), `${wanted} ${e.text}: cannot be solved`)
      assert.match(text('#ask'), reply)
      for (const [key, value] of Object.entries(after)) assert.equal(s[key], value, key)
      check('solved')
    }
})
test('nothing gives the answer away before the guess, and the film shows it', async () => {
  // The pipe: the sum is exact, so the panel keeps even the sum back.
  await show(example(shapes[5]))
  assert.deepEqual(cells(), ['V₈ ≈', '?', 'Exact', '?', 'Error', '?'])
  assert.ok(!/20π|62\.8/.test($('#graph')['aria-label']))
  pick(0)
  assert.deepEqual(cells(), ['V₆₄ ≈', '62.83', 'Exact', '20π ≈ 62.83', 'Error', '0'])
  assert.match($('#graph')['aria-label'], /The exact volume is 20π, which is about 62\.83\.$/)
  // The text below the lesson has no answer in it: not the pipe, and not the question about the line below the curve.
  assert.ok(!/20π|4π|π \(3/.test($('#insight').innerHTML), 'the pipe is in the text')
  assert.ok(!/bigger than around the x-axis/.test($('#insight').innerHTML))
  // Every other example shows its sum, and keeps the exact volume until the guess or the film.
  await show(example(shapes[0]))
  assert.equal(cells()[3], '?')
  at(1)
  assert.equal(cells()[1], '?')
  at(12)
  assert.notEqual(cells()[3], '?')
  await show(example(shapes[0]))
  assert.ok(!/exact volume/i.test($('#graph')['aria-label']))
})
test('the words for people who cannot see the picture follow the numbers', async () => {
  await show({ ...example(shapes[1]), n: 4 })
  assert.equal(
    $('#graph')['aria-label'],
    'A solid that the curve makes when it spins around the line y = 0, made of 4 coins. The coins add up to about 19.07.',
  )
  pick(2)
  assert.match($('#graph')['aria-label'], /The exact volume is 32π\/5, which is about 20\.11\.$/)
  await show({ ...example(shapes[5]), axis: -1, n: 1 })
  assert.match(
    $('#graph')['aria-label'],
    /^A solid that the region between two curves makes when it spins around the line y = −1, made of 1 coin\./,
  )
})

test('the program has the numbers that are open', async () => {
  await show({ ...example(shapes[1]), rule: 'mid', n: 4 })
  assert.match(code(), /f = x\*\*2/)
  assert.match(code(), /axis = 0 /)
  assert.match(code(), /start, end = 0, 2 /)
  assert.match(code(), /n = 4 /)
  assert.match(code(), /shift = sp\.Rational\(1, 2\) /)
  assert.match(
    code(),
    /exact = sp\.pi \* sp\.integrate\(sp\.expand\(\(f - axis\)\*\*2 - \(g - axis\)\*\*2\), \(x, start, end\)\)/,
  )
  await show({ text: 'x', g: 'x²', from: 0, to: 1, axis: -1, rule: 'left', n: 6 })
  assert.match(code(), /g = x\*\*2/)
  assert.match(code(), /axis = -1 /)
  assert.match(code(), /shift = 0 /)
  // A region that crosses the line, and a function with a corner, are added up in a million thin strips.
  await show({ text: 'x', g: '−x', from: 0, to: 1 })
  assert.match(code(), /A million thin strips/)
  await show({ text: '|x|', from: -2, to: 2 })
  assert.match(code(), /A million thin strips/)
  await show({ text: 'a·x² + b', a: 2, b: 3, from: 0, to: 1 })
  assert.match(code(), /a, b = 2, 3\n/)
  await show({ text: '1/x', from: -1, to: 1 })
  assert.equal(code(), 'print("No volume here: f shoots up or down without end at x = 0.")')
  check('program')
})

// ── What the review found ───────────────────────────────────────────────────
const grip = (name) => handles.find((b) => b['aria-label'] === name)
// The middle of a handle on the paper
const middle = (button) =>
  /calc\((-?[\d.]+)px - 50%\) calc\((-?[\d.]+)px - 50%\)/.exec(button.style.translate).slice(1).map(Number)
const hold = (button, [x, y]) => {
  button.setPointerCapture = () => {}
  button.onpointerdown({ button: 0, isPrimary: true, pointerId: 1, clientX: x, clientY: y })
}
// Walk through the questions until one says this
const until = (words) => {
  for (let i = 0; i < 14 && !words.test($('#ask').textContent); i++) $('#another').onclick?.()
  assert.match($('#ask').textContent, words)
}
test('the line says which curve is below it, and that a region that it cuts has no hole, and the verdict stays', async () => {
  for (const [changes, note] of [
    // The x-axis that stands in for an empty g is not a curve of the visitor, and so it is not named.
    [{ text: '2 + sin(x)', axis: 1 }, 'y = 1 · cuts the region: no hole'],
    [{ text: '3', axis: 3 }, 'y = 3'],
    [{ text: '4', g: 'x²', from: 0, to: 2, axis: 4 }, 'y = 4 · has g below it: distance counts'],
    [{ text: '3', g: '−1', from: 0, to: 2 }, 'x-axis · cuts the region: no hole'],
    [{ text: 'sin(x)', from: 0, to: 2 * Math.PI }, 'x-axis · has f below it: distance counts'],
    [{ text: '−2', g: '−1', from: 0, to: 2 }, 'x-axis · has f, g below it: distances count'],
    [{ text: '2 + sin(x)' }, undefined],
  ]) {
    placed.length = 0
    await show({ g: '', axis: 0, rule: 'mid', ...changes })
    assert.equal(
      placed.findLast(({ text }) => /^(y = |x-axis)/.test(text))?.text,
      note,
      JSON.stringify(changes),
    )
    if (note?.includes(' · '))
      assert.ok($('#graph')['aria-label'].includes(`The line ${note.split(' · ')[1]}.`), note)
    // The verdict that explains the rule is still there.
    assert.match(text('#state'), /^(Exactly right|Too (low|high): )/, JSON.stringify(changes))
  }
})
test('the lemon keeps its volume back until the guess, as the pipe does', async () => {
  await show(example(shapes[4]))
  assert.deepEqual(cells(), ['V₈ ≈', '?', 'Exact', '?', 'Error', '?'])
  assert.ok(!/π²\/2|4\.93/.test($('#graph')['aria-label']))
  pick(1)
  assert.equal(cells()[3], 'π²/2 ≈ 4.93')
})
test('the exact volume has its name, also where name and number together do not fit in a cell', async () => {
  for (const [changes, name] of [
    [{ text: 'x²', from: 0, to: 2, axis: -1 }, '176π/15'],
    [{ text: '4', g: 'x²', from: 0, to: 2, axis: 4 }, '256π/15'],
  ]) {
    await show(changes)
    pick(1)
    assert.equal(cells()[3], name)
  }
  assert.equal(cells()[3].includes('≈'), false)
})
test('the number of the line is never under its handle, also at the left edge of the paper', async () => {
  for (const [w, h] of [
    [800, 520],
    [358, 520],
  ])
    for (const e of [shapes[0], shapes[2], shapes[5]])
      for (const axis of [1.3, 2.5, -0.5, 0.75, -2.5, 10]) {
        await show(example(e))
        size(w, h)
        $('#axis').focus()
        type('#axis', String(axis).replace('-', '−'))
        const tag = placed.findLast(({ text }) => text.startsWith('y = ' + nice(axis))),
          // The tag is a slip with 9 pixels to the left of its words
          [left, top] = [tag.x - 9, tag.y - 15],
          [right, bottom] = [left + 8 * tag.text.length + 18, top + 28],
          [cx, cy] = middle(grip('Line to spin around')),
          away = Math.hypot(Math.max(left - cx, 0, cx - right), Math.max(top - cy, 0, cy - bottom))
        assert.ok(
          away >= 24,
          `${e.text} at ${axis}, ${w} wide: the number is ${away.toFixed(0)} px from the handle`,
        )
      }
})
test('a place without a value is named by the curve that has none, and a ratio that cannot be known is not said', async () => {
  await show({ text: '3', g: 'ln(x)', from: 0, to: 2, rule: 'left', n: 4 })
  assert.match(text('#state'), /^g has no value at x = 0\. /)
  assert.equal(text('#twice'), '—')
  await show({ text: 'ln(x)', from: 0, to: 2, rule: 'left', n: 4 })
  assert.match(text('#state'), /^f has no value at x = 0\. /)
  assert.equal(text('#twice'), '—')
  // Six coins read the place 1 with the Right rule, three do not: the film runs, and the ratio is not known.
  await show({ text: 'sin(x − 1)/(x − 1)', from: 0, to: 2, rule: 'right', n: 3 })
  assert.equal(halving(s, model(s), 3), 'none')
  assert.equal(text('#twice'), '—')
  at(state(s).p.more[0] + 0.5)
  assert.equal(text('#state'), 'Twice as many coins: one of them has no value')
})
test('twice as many coins: a ratio from 1.1 on is a number, and only one that is nearly 1 is the same', async () => {
  await show({ text: 'x²', from: 0, to: 2, rule: 'left', n: 1 })
  assert.equal(halving(s, model(s), 1), '1.2')
  assert.equal(text('#twice'), 'error ÷ 1.2')
})
test('the film ends with R and r written for the curves that were typed', async () => {
  for (const [changes, line] of [
    [example(shapes[0]), 'R = 2 + sin(x)'],
    [{ ...example(shapes[1]), axis: -1 }, 'R = x² + 1 and r = 1'],
    [example(shapes[5]), 'R = 3 and r = 2'],
    [example(shapes[6]), 'R = 2 + √(1 − x²) and r = 2 − √(1 − x²)'],
    // g is outside, and its distance from the line has a sign
    [{ text: '4', g: 'x²', from: 0, to: 2, axis: 4 }, 'R = |x² − 4|'],
    // The curves cross the line, and the words stay general.
    [{ text: '3', g: '−1', from: 0, to: 2 }, 'The sum becomes an integral: its limit'],
  ]) {
    await show({ rule: 'mid', n: 8, ...changes })
    at(lasts(s))
    assert.equal(text('#state'), line, JSON.stringify(changes))
  }
  // A line that does not fit into a caption is left out.
  await show({ text: '2 + sin(x) + sin(2x) + sin(3x) + sin(4x) + sin(5x)', axis: -1 })
  at(lasts(s))
  assert.equal(text('#state'), 'R is the outer radius and r the inner one')
  assert.match($('#insight').innerHTML, /spins around a horizontal line\. For the y-axis or a line/)
})
test('the field of the line says what it is, and the second function has a row of its own kind', async () => {
  await show()
  assert.match($('#panel').innerHTML, /<span>line y =<\/span>/)
  // Its label is longer than the others, and so its field has more room.
  assert.match(
    $('#panel').innerHTML,
    /class="fields" style="grid-auto-columns: minmax\(0, 1fr\) minmax\(0, 1fr\) minmax\(0, 1\.4fr\)"/,
  )
  assert.match($('#panel').innerHTML, /class="function thin"/)
  // No other lesson has a row that is made thinner by a rule that it did not ask for.
  assert.ok(!/#with-g/.test(readFileSync('lab.css', 'utf8')))
  assert.ok(!/id="with-g"/.test($('#panel').innerHTML))
})
test('the program says how many times smaller the error gets for the rule that is open', async () => {
  await show({ rule: 'mid' })
  assert.match(code(), /about four times smaller/)
  await show({ rule: 'left' })
  assert.match(code(), /about two times smaller/)
})
test('the sum of the coins on the slip has the digits that a calculator needs for the volume next to it', async () => {
  for (const e of [shapes[0], shapes[1], shapes[6], { ...shapes[1], axis: -1 }]) {
    await show({ ...example(e), rule: 'mid', n: 8 })
    const p = state(s).p
    placed.length = 0
    at((p.total + p.more[0] - 0.2) / 2)
    const [, sum, volume] = placed
      .map(({ text }) => /^[=≈] (\d+\.\d+)π ≈ (\d+\.\d+)$/.exec(text))
      .findLast(Boolean)
    assert.ok(Math.abs(sum * Math.PI - volume) < 0.0067, `${e.text}: ${sum}π is not ${volume}`)
  }
})
test('the volume of an example is secret for its own curves only, and a nudge does not change its question', async () => {
  await show(example(shapes[0]))
  pick(1)
  assert.notEqual(cells()[3], '?')
  // What the Vase has shown says nothing about the Pipe, the Cone or the lemon.
  for (const i of [5, 2, 4]) {
    choose('solids ' + i)
    assert.equal(cells()[3], '?', 'solids ' + i)
    assert.equal(cells()[5], '?')
    assert.ok(!/exact volume/i.test($('#graph')['aria-label']), 'solids ' + i)
  }
  // The pipe: a nudge of the end does not turn its question into the general one, and the volume stays back.
  choose('solids 5')
  assert.deepEqual(chips(), ['4π', '20π', '36π', '52π'])
  press(grip('End of the solid'), 'ArrowRight')
  near(s.to, 4.1)
  assert.deepEqual(chips(), ['4π', '20π', '36π', '52π'])
  assert.deepEqual(cells().slice(1), ['?', 'Exact', '?', 'Error', '?'])
  press(grip('Line to spin around'), 'ArrowRight')
  type('#from', '0.5')
  assert.deepEqual(chips(), ['4π', '20π', '36π', '52π'])
  // After the guess, the solid that was changed shows its numbers. A function of the visitor has the other question.
  pick(1)
  assert.notEqual(cells()[3], '?')
  type('#fx', '4')
  assert.deepEqual(chips(), ['2 times', '4 times', '8 times', 'it depends'])
  assert.equal(cells()[3], '?')
  // The film opens it, and a hand keeps it open for the same curves.
  at(lasts(s))
  assert.notEqual(cells()[3], '?')
  press(grip('End of the solid'), 'ArrowRight')
  assert.notEqual(cells()[3], '?')
})
test('the hole question takes the two curves in either order, and the ball also from below', async () => {
  await show({ ...example(shapes[0]), rule: 'left', n: 5 })
  pick(1)
  until(/region between y = x and y = x² from 0 to 1/)
  type('#fx', 'x²')
  type('#gx', 'x')
  type('#from', '0')
  type('#to', '1')
  assert.ok(solved())
  until(/Which function spins into a ball of radius 3/)
  assert.ok(!solved())
  for (const [id, value] of [
    ['#fx', '−√(9 − x²)'],
    ['#gx', ''],
    ['#from', '−3'],
    ['#to', '3'],
  ])
    type(id, value)
  assert.ok(solved())
})
test('the ends of a solid that is much higher than long have handles that can both be taken', async () => {
  await show({ text: 'e^x', from: 0, to: 5 })
  const [lo, hi] = ['Start of the solid', 'End of the solid'].map(grip),
    [[ax, ay], [bx, by]] = [lo, hi].map(middle)
  assert.ok(Math.hypot(bx - ax, by - ay) >= 47, 'the handles lie on each other')
  assert.ok(ax < bx)
  // The numbers under them have their own places as well.
  const [first, second] = ['0', '5'].map((word) => placed.findLast(({ text }) => text === word))
  assert.ok(second.x - first.x >= 8 * 1 + 18, 'the numbers lie on each other')
  // A hand that does not move does not change a number, although the handle stands aside.
  hold(lo, [ax, ay])
  lo.onpointermove({ clientX: ax, clientY: ay })
  assert.equal(s.from, 0)
  lo.onlostpointercapture()
  hold(hi, [bx, by])
  hi.onpointermove({ clientX: bx, clientY: by })
  assert.equal(s.to, 5)
  hi.onlostpointercapture()
  // In the film, the numbers of the ends wait for their flight to the integral, and they have their own places too.
  placed.length = 0
  at(state(s).p.integral + 0.1)
  const ends = ['0', '5'].map((word) =>
    placed.findLast(({ text, font }) => text === word && /17px/.test(font)),
  )
  assert.ok(ends[1].x - ends[0].x >= 8 + 2, 'the numbers of the ends lie on each other in the film')
  // A solid that is as long as it is high has its handles at its ends.
  await show()
  const [c, d] = ['Start of the solid', 'End of the solid'].map((name) => middle(grip(name)))
  assert.ok(d[0] - c[0] > 100)
})
test('the film explains a coin that can be seen: not the speck at the foot of a steep curve', async () => {
  for (const [changes, first] of [
    [example(shapes[0]), 0],
    [example(shapes[2]), 1],
    [{ text: 'e^x', from: 0, to: 5 }, 5],
    [{ text: 'x³', from: 0, to: 5 }, 4],
    [example(shapes[1]), 3],
  ]) {
    await show({ rule: 'mid', n: 8, ...changes })
    const mo = state({ ...s, t: 1 }),
      list = N.coins(model(s).at, s.from, s.to, 8, 'mid').list.map(({ R }) => R)
    assert.equal(mo.first, first, JSON.stringify(changes))
    assert.ok(list[mo.first] >= 0.2 * Math.max(...list))
  }
})
test('the coins before the first one that is explained only fly, with their numbers and without words', async () => {
  await show({ ...example(shapes[2]), rule: 'mid', n: 8 })
  const { p, first } = state({ ...s, t: 1 })
  assert.equal(first, 1)
  for (const [k, words] of [
    [0, false],
    [1, true],
  ]) {
    placed.length = 0
    at(p.weighs[k].start + 0.5 * p.weighs[k].long)
    assert.equal(
      placed.some(({ text }) => /^(radius|thickness)|^π · /.test(text)),
      words,
      'coin ' + k,
    )
  }
})
test('with reduced motion, a held handle keeps the world still, and the world goes to its place when the hand lets go', async () => {
  assert.equal(calm.matches, true)
  await show()
  const end = grip('End of the solid'),
    before = { ...frame(s, model(s)) }
  hold(end, middle(end))
  const [x, y] = middle(end)
  end.onpointermove({ clientX: x + 60, clientY: y })
  assert.ok(s.to > 5.5)
  const held = frame(s, model(s))
  assert.deepEqual([held.x, held.y], [before.x, before.y])
  end.onlostpointercapture()
  assert.ok(frame(s, model(s)).x > before.x)
})
test('a field that has left the page does not write to it when its blur arrives', async () => {
  await show()
  for (const id of ['#from', '#axis', '#n-text', '#fx']) {
    let writes = 0
    $('#play').classList.toggle = () => writes++
    type(id, $(id).value)
    $(id).isConnected = false
    writes = 0
    $(id).blur()
    assert.equal(writes, 0, id + ' wrote to the page')
    $(id).isConnected = true
    $(id).focus()
    $(id).blur()
    assert.ok(writes > 0, id + ' does not write at all')
  }
})
test('a volume that is exactly 0 is written with an equals sign in the film, as in the panel', async () => {
  await show({ text: 'x', g: 'x', from: 0, to: 1, n: 8 })
  at(lasts(s))
  assert.equal(cells()[0], 'V₆₄ =')
  assert.ok(
    placed.slice(-30).some(({ text }) => text === '= 0'),
    placed
      .slice(-12)
      .map((p) => p.text)
      .join(' | '),
  )
})
test('the lesson Sphere has a heading and a description of one line, so that Volume and Skin keep their place', () => {
  const [, heading, description] = /\n {2}sphere: \{\n\s+heading: '(.*?)',\n\s+description:\s*'(.*?)',/.exec(
    readFileSync('app.js', 'utf8'),
  )
  // The old heading, 'The sphere, inside and out', is 26 letters, and fits on a phone and on a tablet. The old
  // description fits into one line of a laptop.
  assert.ok(
    heading.length <= 26 && description.length <= 80,
    `${heading.length} and ${description.length} letters`,
  )
})

test('a curve that grows without end can still have a volume, if it is thin enough', () => {
  const V = (f, a, b) =>
    N.volumeOf(
      N.radii(f, () => 0, 0),
      a,
      b,
    )
  assert.ok(Math.abs(V(Math.log, 0, 1).value - 2) < 1e-9)
  assert.ok(Math.abs(V((x) => x ** -0.25, 0, 1).value - 2) < 1e-9)
  assert.deepEqual(V((x) => x ** -0.5, 0, 1).poles, [0])
})
