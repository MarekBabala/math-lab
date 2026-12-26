// The tab Complete the square without a browser: the exact numbers, the words of the steps, the film as a function of time,
// the panel, the questions, the hands and the program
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
  handles as grips,
} from './test-page.mjs'

const { start: shared } = await import('./calculus.js'),
  { start, openSquare, drawSquare, squareCode } = await import('./square.js'),
  { turn, where } = await import('./squaredraw.js'),
  paper = await import('./paper.js'),
  { solve } = await import('./solve.mjs'),
  {
    model,
    ratio,
    say,
    root,
    lines,
    polynomial,
    plan,
    frame,
    look,
    adopt,
    script,
    lowest,
    reach,
    side,
    startSide,
    quarters,
    home,
    guessOf,
    formula,
    coef,
  } = await import('./square.mjs'),
  { square: bank } = await import('./guesses.mjs'),
  { frac } = await import('./square.mjs')
lesson(
  { ...shared, ...start, a: 1, b: -2, c: -3, roots: true, vertex: true },
  { square: [openSquare, drawSquare] },
)

const chips = () => [...$('#chips').innerHTML.matchAll(/data-i="\d">(.*?)</g)].map(([, label]) => label),
  pick = (i) => $('#chips').onclick({ target: { closest: () => ({ dataset: { i } }) } }),
  text = (list) => list.map(([part]) => part).join(''),
  said = () => $('#state').innerHTML.replace(/<.*?>/g, '').replaceAll('\u00a0', ' ').trim(),
  quad = (a, b, c) => model({ a, b, c }),
  // A calculation in a question stays on one line, so its signs have no ordinary spaces around them.
  ask = () => words('#ask').replaceAll('\u00a0', ' ')

test('the numbers of the plan, each one checked with SymPy', () => {
  // a(x + h)² + k, with the corner q = h², the discriminant D and the roots
  const table = [
    [[1, 6, 5], '3', '9', '−4', '16', ['−5', '−1']],
    [[1, -2, -3], '−1', '1', '−4', '16', ['−1', '3']],
    [[1, 10, -39], '5', '25', '−64', '256', ['−13', '3']],
    [[2, 12, 5], '3', '9', '−13', '104', null],
    [[1, 2, 5], '1', '1', '4', '−16', 'none'],
    [[1, 6, 9], '3', '9', '0', '0', ['−3']],
    [[5, -4, -2], '−2/5', '4/25', '−14/5', '56', null],
    [[0.5, 3, 1], '3', '9', '−7/2', '7', null],
    [[-1, 2, 3], '−1', '1', '4', '16', ['−1', '3']],
  ]
  for (const [[a, b, c], h, q, k, D, roots] of table) {
    const m = quad(a, b, c)
    assert.deepEqual([say(m.h), say(m.q), say(m.k), say(m.D)], [h, q, k, D], `${a} ${b} ${c}`)
    if (roots === 'none') assert.equal(m.kind, 'none')
    else if (roots) assert.deepEqual(m.ends?.map(say) ?? [say(m.h.times(frac(-1)))], roots)
    else assert.equal(m.ends, null)
  }
  // The roots with a square root, in their simplest form
  assert.equal(quad(2, 12, 5).r.text, '√26/2')
  assert.equal(quad(5, -4, -2).r.text, '√14/5')
  assert.equal(root(frac(8)).text, '2√2')
  assert.equal(root(frac(13, 2)).text, '√26/2')
  assert.ok(Math.abs(quad(2, 12, 5).r.value - 2.5495097) < 1e-6)
  // A number that somebody typed is the fraction that it is
  assert.equal(say(ratio(2.5)), '5/2')
  assert.equal(say(ratio(0.3333333333333333)), '1/3')
  assert.equal(say(ratio(-0.75)), '−3/4')
  assert.equal(ratio(Math.PI), null)
  // The corner of b = 5 is 25/4, not 6.25: fractions by name
  assert.equal(say(quad(1, 5, 0).h), '5/2')
  assert.equal(say(quad(1, 5, 0).q), '25/4')
})

test('the three slips of the plan fail the check, and the right form passes', () => {
  // x² + 6x + 5 at several places: the right form is the same everywhere, each slip is off by its own number
  const f = (x) => x * x + 6 * x + 5
  for (const x of [-4, 0, 1, 2.5]) {
    assert.equal((x + 3) ** 2 - 9 + 5, f(x))
    assert.equal((x + 3) ** 2 - f(x) + 5 - 5, (x + 3) ** 2 - f(x))
    assert.equal(f(x) - ((x + 3) ** 2 - 3 + 0), -1, 'took out 3 instead of 9')
    assert.equal(x * x + 6 * x - (x + 3) ** 2, -9, 'forgot to take 9 out')
    assert.equal(x * x + 6 * x + 3 - (x + 3) ** 2, -6, 'added b/2 instead of (b/2)²')
    assert.equal(2 * (x + 3) ** 2 - 9 + 5 - (2 * x * x + 12 * x + 5), 9, 'the corner counts a times')
  }
  // Every line of the algebra that the film writes is true: the first one and the last one are the same function
  for (const [a, b, c] of [
    [1, 6, 5],
    [1, -2, -3],
    [2, 12, 5],
    [5, -4, -2],
    [-1, 2, 3],
  ]) {
    const m = quad(a, b, c),
      [h, k] = [Number(m.h), Number(m.k)]
    for (const x of [-3, 0.5, 2]) assert.ok(Math.abs(a * (x + h) ** 2 + k - (a * x * x + b * x + c)) < 1e-12)
  }
})

test('the lines on the slip say the steps in the order of the film', () => {
  const l = (a, b, c) =>
    Object.fromEntries(Object.entries(lines(quad(a, b, c))).map(([k, v]) => [k, v && text(v)]))
  assert.deepEqual(l(1, 6, 5), {
    start: 'y = x² + 6x + 5',
    factor: 'y = x² + 6x + 5',
    cut: 'y = x² + 3x + 3x + 5',
    fill: 'x² + 3x + 3x + 9 = (x + 3)²',
    out: 'y = (x + 3)² − 9 + 5',
    low: 'y = (x + 3)² − 4',
    zero: '(x + 3)² − 4 = 0',
    equal: '(x + 3)² = 4',
    sides: 'x + 3 = ±2',
    ends: 'x = −3 ± 2',
  })
  // Negative b: the strips are taken away, and the corner that was taken out twice comes back once
  assert.equal(l(1, -6, 0).fill, 'x² − 3x − 3x + 9 = (x − 3)²')
  assert.equal(l(1, -6, 0).low, 'y = (x − 3)² − 9')
  // a ≠ 1: a is taken out, and the corner counts a times
  assert.equal(l(2, 12, 5).factor, 'y = 2(x² + 6x) + 5')
  assert.equal(l(2, 12, 5).out, 'y = 2(x + 3)² − 18 + 5')
  assert.equal(l(2, 12, 5).low, 'y = 2(x + 3)² − 13')
  assert.equal(l(2, 12, 5).sides, 'x + 3 = ±√26/2')
  assert.equal(l(2, 12, 5).ends, 'x = −3 ± √26/2')
  // No real root: a square is never negative. One root: it is 0.
  assert.equal(l(1, 2, 5).sides, '(x + 1)² ≥ 0 > −4')
  assert.equal(l(1, 2, 5).ends, null)
  assert.equal(l(1, 6, 9).ends, 'x = −3')
  assert.equal(polynomial(quad(1, -2, -3)), 'x² − 2x − 3')
  assert.equal(polynomial(quad(-1, 0, 4)), '−x² + 4')
  // The lines come at times that rise
  const p = plan({ a: 1, b: 6, c: 5 }),
    at = script(p).map(({ at }) => at)
  assert.deepEqual(
    at,
    [...at].sort((x, y) => x - y),
  )
})

test('the film: eight steps, a quadratic without b starts at the parabola, a = 0 has no film', () => {
  const p = plan({ a: 1, b: 6, c: 5 })
  assert.equal(p.stops.length, 8)
  assert.equal(p.stops.at(-1), p.end)
  assert.deepEqual(p.ids, ['strip', 'cut', 'swing', 'fill', 'out', 'roots', 'letters', 'formula'])
  assert.deepEqual(plan({ a: 1, b: 0, c: -4 }).ids, ['out', 'roots', 'letters', 'formula'])
  assert.equal(plan({ a: 0, b: 2, c: 1 }).end, 0)
  // a ≠ 1 needs a moment to take a out, and no roots a moment less
  assert.ok(plan({ a: 2, b: 12, c: 5 }).end > p.end)
  assert.ok(plan({ a: 1, b: 2, c: 5 }).end < p.end)
  // A stop belongs to the scene that ends there, and what a hand takes over is the last scene that is over
  assert.deepEqual(adopt({ a: 1, b: 6, c: 5, t: p.stops[0] }), { seen: 1 })
  assert.deepEqual(adopt({ a: 1, b: 6, c: 5, t: p.stops[0] + 0.01 }), { seen: 2 })
  assert.deepEqual(adopt({ a: 1, b: 6, c: 5, t: p.end }), { seen: 8 })
})

test('the film never jumps: every amount moves a little between two pictures, and the rest picture is a frame of it', () => {
  for (const q of [
    { a: 1, b: 6, c: 5 },
    { a: 1, b: -6, c: 0 },
    { a: 2, b: 12, c: 5 },
    { a: 1, b: 0, c: -4 },
    { a: 1, b: 2, c: 5 },
  ]) {
    const p = plan(q)
    let before = look({ ...q, t: 0.001 })
    for (let t = 0.02; t <= p.end; t += 0.02) {
      const now = look({ ...q, t })
      for (const [key, value] of Object.entries(now))
        if (typeof value === 'number' && key !== 'scene' && key !== 't' && key !== 'home')
          assert.ok(
            Math.abs(value - before[key]) < 0.12,
            `${key} jumps at ${t.toFixed(2)} for ${q.a} ${q.b} ${q.c}`,
          )
      before = now
    }
    // At the start of a film the picture is where it rested, and at its end it is where a hand takes over.
    const rest = look({ ...q, t: 0, seen: 0 }),
      first = look({ ...q, t: 1e-6, seen: 0 })
    for (const key of ['grow', 'cut', 'swing', 'fill', 'room'])
      assert.ok(Math.abs(rest[key] - first[key]) < 1e-3, key)
    const end = look({ ...q, t: p.end }),
      over = look({ ...q, t: 0, seen: 8 })
    for (const key of ['grow', 'cut', 'swing', 'fill', 'whole', 'room', 'leave', 'fall', 'reach', 'symbols'])
      assert.equal(end[key], over[key], key)
  }
})

test('the tab opens on its own example, the first question gives nothing away, and the guess shows in the notch', () => {
  open('square')
  assert.deepEqual([s.a, s.b, s.c], [1, 6, 5])
  assert.equal(words('#ask-label'), 'Guess first')
  assert.match(ask(), /A square x by x, and two strips 3 by x\. How big is the missing corner\?/)
  assert.deepEqual(chips(), ['3', '6', '9', '18'])
  assert.equal(words('#name'), 'y = x² + 6x + 5')
  // Nothing on the page says 9, −3 or −4 yet
  assert.match(
    words('#numbers'),
    /y = \(x \+ \?\)² \+ \?Missing corner \(b\/2a\)²\?Lowest point\?Roots\?Discriminant b² − 4ac16/,
  )
  assert.match(said(), /Two strips leave a corner missing\./)
  check('first picture')
  assert.ok(!placed.some(({ text }) => /^9$|−3|−4/.test(text)))
  // Each wrong answer says its slip, and is a gray corner of its own area in the notch
  for (const [i, reason] of [
    [0, /That is b\/2, a side/],
    [1, /That is b, both strips/],
    [3, /That is two corners/],
  ]) {
    open('square')
    pick(i)
    assert.equal(words('#ask-label'), 'Not quite')
    assert.match(ask(), reason)
    film(0)
    check('guess ' + chips()[i])
  }
  open('square')
  pick(2)
  assert.ok(solved())
  film(1)
  check('after the film')
  // The film has shown it: now the panel does as well
  assert.match(
    words('#numbers'),
    /y = \(x \+ 3\)² − 4Missing corner \(b\/2a\)²9Lowest point\(−3, −4\)Roots−5, −1/,
  )
})

test('every answer of the questions is short, true for its numbers, and has one right choice', () => {
  for (const list of Object.values(bank)) {
    assert.equal(list.filter(([, , right]) => right).length, 1)
    for (const [label, why] of list) assert.ok(why.length <= 111, `${label}: ${why.length} letters`)
  }
  assert.deepEqual(
    bank.corner.map(([label]) => label),
    ['3', '6', '9', '18'],
  )
  for (const q of [
    [1, 6, 5],
    [1, -2, -3],
    [2, 12, 5],
    [-1, 2, 3],
    [1, 10, -39],
  ]) {
    const m = quad(...q),
      list = lowest(m),
      right = list.filter(([, , good]) => good)
    assert.equal(list.length, 4)
    assert.equal(right.length, 1)
    // The right place is where the bracket is 0, and no other answer is at that place
    assert.equal(right[0][3], -Number(m.h))
    assert.equal(new Set(list.map(([, , , x]) => x)).size, 4, 'two answers for one place')
  }
  assert.deepEqual(
    lowest(quad(1, 6, 5)).map(([label]) => label),
    ['x = 3', 'x = −3', 'x = −6', 'x = 5'],
  )
  // The picture of the guess: a wrong place is a gray line there, a wrong corner a gray square of that area
  open('square')
  choose('quadratics 0')
  const answers = (i) => lowest(model(s))[i]
  assert.equal(answers(1)[2], true)
})

test('the lowest-point question: the picture waits for the guess, then the film shows the parabola', () => {
  open('square', { a: 1, b: -2, c: -3, own: true })
  assert.match(ask(), /Where is the lowest point of y = x² − 2x − 3\?/)
  assert.deepEqual(chips(), ['x = −1', 'x = 1', 'x = 2', 'x = −3'])
  assert.match(words('#numbers'), /y = \(x \+ \?\)² \+ \?/)
  check('question about the lowest point')
  pick(0)
  assert.equal(words('#ask-label'), 'Not quite')
  assert.match(ask(), /The bracket \(x − 1\) is 0 at x = 1\. A minus puts the point right of 0, not left\./)
  assert.match(lowest(quad(1, 6, 5))[0][1], /A plus puts the point left of 0, not right\./)
  film(1)
  check('film after a guess')
  assert.match(words('#numbers'), /y = \(x − 1\)² − 4.*Lowest point\(1, −4\)Roots−1, 3/)
  // a = −1: the same steps, and the point is the highest
  open('square', { a: -1, b: 2, c: 3, own: true })
  assert.match(ask(), /Where is the highest point of y = −x² \+ 2x \+ 3\?/)
  film(1)
  check('opens down')
  assert.match(words('#numbers'), /Highest point/)
})

test('a, b and c: typed numbers, fractions by name, and what the page refuses', () => {
  open('square', { own: true })
  const refuse = (id, value) => {
    type(id, value)
    $(id).onkeydown({ key: 'Enter', preventDefault() {} })
    return $('#oops').textContent
  }
  type('#b-text', '5')
  assert.equal(s.b, 5)
  // This quadratic has no question about its corner, so only the lowest point is kept back.
  assert.match(words('#numbers'), /Missing corner \(b\/2a\)²25\/4Lowest point\?/, 'fractions by name')
  film(1)
  assert.match(words('#numbers'), /Lowest point\(−5\/2, −37\/4\)Roots≈ −5.541, 0.541/)
  type('#c-text', '1/4')
  assert.equal(s.c, 0.25)
  assert.match(refuse('#b-text', 'x'), /number/)
  assert.match(refuse('#b-text', '13'), /Stay between −12 and 12/)
  assert.match(refuse('#a-text', '4'), /Stay between −3 and 3/)
  assert.match(refuse('#b-text', '3.1415926535'), /up to 4 places, or a fraction/)
  assert.match(refuse('#b-text', '0.12345'), /up to 4 places/, 'a number that is no short decimal')
  // a = 0 is no square, and the page says so kindly
  type('#a-text', '0')
  assert.match(said(), /a = 0 is a line: there is no square to complete/)
  assert.match(ask(), /Try another number for a\./)
  type('#a-text', '2')
  assert.ok(solved())
  type('#a-text', '0')
  assert.equal($('#play').disabled, true)
  check('a = 0')
  assert.match(squareCode(s), /a = 0 is a line/)
})

test('the stops are marks on the film bar, and the bar says which step it is in', () => {
  open('square')
  const ticks = $('#progress').dataset.ticks
  assert.equal(ticks.split('linear-gradient(#fff, #fff)').length - 1, 7, 'seven marks for eight steps')
  assert.equal($('#progress')['aria-valuetext'], 'start')
  const p = plan(s)
  film((p.stops[2] - 0.01) / p.end)
  assert.equal($('#progress')['aria-valuetext'], 'step 3 of 8')
  film(p.stops[2] / p.end)
  assert.equal($('#progress')['aria-valuetext'], 'step 3 of 8')
  film(1)
  assert.equal($('#progress')['aria-valuetext'], 'step 8 of 8')
})

test('every moment of every kind of quadratic can be drawn, on paper and on a phone', () => {
  const kinds = [
    [1, 6, 5],
    [1, -2, -3],
    [1, -6, 0],
    [1, 10, -39],
    [2, 12, 5],
    [-1, 2, 3],
    [1, 2, 5],
    [1, 6, 9],
    [1, 0, -4],
    [0.5, 3, 1],
    [5, -4, -2],
    [1, 5, 0],
    [3, 12, 12],
    [0.25, -12, 40],
  ]
  for (const [width, height] of [
    [800, 520],
    [358, 560],
  ])
    for (const [a, b, c] of kinds) {
      open('square', { a, b, c, own: true })
      size(width, height)
      for (const share of [0, 0.05, 0.12, 0.2, 0.27, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1]) {
        film(share)
        check(`${a} ${b} ${c} at ${share} on ${width}`)
      }
    }
})

test('the hands: the strip sets b, the square sets x, the lowest point sets b and c, and the arrow keys work', () => {
  open('square')
  film(0)
  // handles are made in the order x, b, the lowest point
  assert.equal(handles.length, 3)
  const [hx, hb, hv] = handles
  assert.ok(
    /Side x/.test(hx['aria-label']) &&
      /Strip b/.test(hb['aria-label']) &&
      /Lowest point/.test(hv['aria-label']),
  )
  press(hb, 'ArrowRight')
  assert.equal(s.b, 7)
  press(hb, 'ArrowLeft')
  press(hb, 'ArrowLeft')
  assert.equal(s.b, 5)
  assert.ok(s.hinted)
  press(hx, 'ArrowRight')
  assert.equal(s.side, 2.5)
  for (let i = 0; i < 20; i++) press(hx, 'ArrowRight')
  assert.ok(s.side <= reach(2.5)[1], 'x stays where the picture can show it')
  press(hx, 'ArrowLeft')
  for (let i = 0; i < 20; i++) press(hx, 'ArrowLeft')
  assert.equal(s.side, 1.5)
  // The lowest point is only there once the film has shown the parabola
  assert.ok(hv.hidden)
  film(1)
  assert.ok(!hv.hidden)
  const [b, c] = [s.b, s.c]
  press(hv, 'ArrowRight')
  assert.ok(s.b < b, 'a step to the right of the lowest point is a step to the left for b')
  press(hv, 'ArrowDown')
  assert.ok(s.c < c)
  check('after the hands')
})

test('what is set in the first tab stays, a new example has its own side, and negative b needs x ≥ |b|', () => {
  open('square', { a: 1, b: -4, c: 3 })
  assert.deepEqual([s.a, s.b, s.c], [1, -4, 3])
  assert.ok(s.side >= 4, 'the strips fit into the square')
  choose('quadratics 2')
  assert.deepEqual([s.a, s.b, s.c], [1, 10, -39])
  assert.equal(s.side, startSide(frac(5)))
  assert.match(words('#numbers'), /Roots\?/)
  assert.deepEqual(reach(-3), [6, 9])
  assert.equal(side({ a: 1, b: -6, c: 0, side: 2 }), 6)
  assert.equal(side({ a: 1, b: 6, c: 0, side: 9 }), 5)
  assert.equal(startSide(-1), 3)
})

test('the other questions: a perfect square, what was forgotten, why no root, and two for the hand', () => {
  open('square')
  film(1)
  // Next goes round the questions that fit these numbers, and each one has its own words
  const asked = []
  for (let i = 0; i < 8; i++) {
    $('#another').onclick()
    asked.push(ask())
  }
  const all = asked.join('|')
  assert.match(all, /Which of these is a perfect square\?/)
  assert.match(all, /What did the pupil forget\?/)
  assert.match(all, /Where is the lowest point of y = x² \+ 6x \+ 5\?/)
  assert.match(all, /Drag the orange point on the strip until the missing corner is 4 by 4\. How big is b\?/)
  // The wrong answers of the questions about the slips
  open('square')
  while (!/perfect square/.test(ask())) $('#another').onclick()
  assert.deepEqual(chips(), ['x² + 6x + 3', 'x² + 6x + 6', 'x² + 6x + 9', 'x² + 3x + 9'])
  pick(0)
  assert.match(ask(), /The 3 is b\/2, a side/)
  while (!/pupil forget/.test(ask())) $('#another').onclick()
  pick(2)
  assert.match(ask(), /That takes out b\/2/)
  // Why x² + 2x + 5 has no real root
  open('square', { a: 1, b: 2, c: 5, own: true })
  while (!/no real root/.test(ask())) $('#another').onclick()
  assert.match(words('#numbers'), /Roots\?/)
  pick(0)
  assert.ok(solved())
  // c: x² + 6x + c is a perfect square when c = 9, and a hand can find it
  open('square', { a: 1, b: 6, c: 1, own: true })
  while (!/Change c so that/.test(ask())) $('#another').onclick()
  assert.match(ask(), /Change c so that x² \+ 6x \+ c is a perfect square\. Which c is it\?/)
  type('#c-text', '9')
  assert.ok(solved())
  assert.match(ask(), /c = 3² = 9\. The corner is exactly what c has to be/)
})

test('the Python program has the numbers of the page and says the same thing', () => {
  open('square')
  const code = squareCode(s)
  assert.match(code, /a, b, c = sp\.Rational\("1\/1"\), sp\.Rational\("6\/1"\), sp\.Rational\("5\/1"\)/)
  assert.match(code, /print\("lowest or highest point:", \(-h, k\)\)/)
  assert.match(code, /sp\.solveset\(f, x, sp\.S\.Reals\)/)
  open('square', { a: 2, b: 12, c: 5, own: true })
  assert.match(squareCode(s), /sp\.Rational\("2\/1"\), sp\.Rational\("12\/1"\), sp\.Rational\("5\/1"\)/)
  open('square', { a: 0.5, b: 5, c: 1 / 3, own: true })
  assert.match(squareCode(s), /sp\.Rational\("1\/2"\), sp\.Rational\("5\/1"\), sp\.Rational\("1\/3"\)/)
  assert.ok(!/[−]/.test(squareCode(s)), 'Python gets plain minus signs')
})

test('the half that swings lands on top of the square, for a plus and for a minus, and turns about the corner of the big square', () => {
  for (const [x, h] of [
    [2, 3],
    [3, 0.5],
    [4, 5],
    [6, -2],
    [3, -1],
  ]) {
    // The far half of the strip: from x + h to x + 2h along the bottom, as tall as the square
    const far = [
        [x + h, 0],
        [x + 2 * h, 0],
        [x + 2 * h, x],
        [x + h, x],
      ],
      hinge = [x + h, x + h],
      landed = far.map((p) => turn(p, hinge, 1)),
      [xs, ys] = [0, 1].map((i) => landed.map((p) => +p[i].toFixed(9)))
    // It lies on the square, between the sides x and x + h, as wide as the square
    assert.deepEqual([Math.min(...xs), Math.max(...xs)], [0, x], `x ${x} h ${h}`)
    assert.deepEqual(
      [Math.min(...ys), Math.max(...ys)].map((n) => +n.toFixed(9)),
      [Math.min(x, x + h), Math.max(x, x + h)],
    )
    // In the middle of the swing it is still as far from the hinge as it was
    const half = far.map((p) => turn(p, hinge, 0.5))
    far.forEach((p, i) =>
      assert.ok(
        Math.abs(
          Math.hypot(p[0] - hinge[0], p[1] - hinge[1]) -
            Math.hypot(half[i][0] - hinge[0], half[i][1] - hinge[1]),
        ) < 1e-9,
      ),
    )
    // And the clock does not stand still: nothing has turned at 0
    assert.deepEqual(
      far.map((p) => turn(p, hinge, 0)),
      far,
    )
  }
})

test('answers to choose from are short buttons, and the caption is one piece', () => {
  // A long label pushes the row of the question out of the window.
  for (const list of Object.values(bank)) for (const [label] of list) assert.ok(label.length <= 20, label)
  for (const [label] of lowest(quad(1, 10, -39))) assert.ok(label.length <= 20, label)
  // The caption has coloured words, and must stay one item of its row.
  open('square')
  assert.match($('#state').innerHTML, /^<span>.*<\/span>$/)
  film(0.4)
  assert.match($('#state').innerHTML, /^<span>.*<\/span>$/)
  assert.ok($('#state').signs.has('steady'), 'two lines on a phone do not move the paper')
})

// ── What a second look found ────────────────────────────────────────────────
// The film at the end of the scene `id`, or in it at a share of its length
const caption = (q, id, share = 1, extra = {}) => {
  open('square', { ...q, own: true, hinted: true, ask: '', ...extra })
  const p = plan(q)
  film(share === 1 ? (p.stops[p.ids.indexOf(id)] - 0.01) / p.end : (p.start[id] + share * p.len[id]) / p.end)
  wait(80)
  return said()
}

test('a visit to the first tab changes no number, and only a hand there writes what its sliders show', () => {
  // The sliders of the first tab hold quarters within ±3, ±6 and ±8. This tab takes any number.
  const typed = { a: 1 / 3, b: 10, c: -39, own: true }
  assert.deepEqual({ ...quarters(typed), own: undefined }, { a: 0.25, b: 6, c: -8, own: undefined })
  assert.deepEqual(typed, { a: 1 / 3, b: 10, c: -39, own: true }, 'nothing is written back')
  assert.deepEqual(quarters({ a: -0.1, b: 0.1, c: 7.9 }), { a: 0, b: 0, c: 8 })
  // app.js needs a whole page, so the test takes only the function that opens the first tab.
  const app = readFileSync(new URL('./app.js', import.meta.url), 'utf8'),
    body = app.match(/^function algebra\(\) \{[\s\S]*?^}/m)[0],
    shown = {},
    bound = {},
    state = { algebra: { ...start, ...home, a: 1, b: 10, c: -39, own: true, roots: true, vertex: true } },
    open1 = new Function(
      'state home quarters clamp shell key layer purple marks slider handle setSlider bindSlider bindCheck updateAlgebra'.replaceAll(
        ' ',
        ',',
      ),
      `let grips\n${body}\nreturn algebra`,
    )(
      state,
      home,
      quarters,
      (low, n, high) => Math.min(high, Math.max(low, n)),
      () => {},
      () => '',
      () => '',
      '',
      [],
      (id, label, low, high, step, value) => (shown[id] = value),
      () => ({}),
      () => {},
      (id, object, prop, update) => (bound[id] = { object, prop, update }),
      () => {},
      () => {},
    ),
    numbers = () => [state.algebra.a, state.algebra.b, state.algebra.c]
  open1()
  assert.deepEqual(numbers(), [1, 10, -39], 'opening the tab keeps what was typed in the other one')
  assert.deepEqual(shown, { a: 1, b: 6, c: -8 }, 'the sliders show the nearest quadratic they can hold')
  // A hand on a slider writes everything that the sliders show
  bound.a.object.a = 2
  bound.a.update()
  assert.deepEqual(numbers(), [2, 6, -8])
  // Until somebody sets something, each tab has its own example
  state.algebra.own = false
  Object.assign(state.algebra, { a: 1, b: 6, c: 5 })
  open1()
  assert.deepEqual(numbers(), [home.a, home.b, home.c])
})

test('the captions say what the picture shows, for a plus, a minus and no b', () => {
  const p = plan({ a: 1, b: -6, c: 0 })
  // Minus: the strips are taken away, and they overlap in the corner
  open('square', { a: 1, b: -6, c: 1, own: true })
  while (!/Change c so that/.test(ask())) $('#another').onclick()
  assert.equal(said(), 'Two strips are taken away. They overlap in a corner.')
  open('square', { a: 1, b: -6, c: 1, own: true })
  assert.equal(said(), 'One half swings round: the strips overlap in a corner.', 'at rest after the swing')
  assert.equal(caption({ a: 1, b: -6, c: 0 }, 'strip'), 'x² is a square. Take away 6x, a strip 6 by x.')
  assert.equal(
    caption({ a: 1, b: -6, c: 0 }, 'swing'),
    'One half swings round: the strips overlap in a corner.',
  )
  assert.equal(
    caption({ a: 1, b: -6, c: 0 }, 'fill'),
    'Put the corner 3 · 3 = 9 back once: now it is (x − 3)².',
  )
  assert.equal(
    caption({ a: 1, b: -6, c: 0 }, 'formula'),
    'The strips need x ≥ 6 here. The formula has no such limit.',
  )
  assert.ok(p.stops.length === 8)
  // Plus: as before
  assert.equal(caption({ a: 1, b: 6, c: 5 }, 'strip'), 'x² is a square, 6x a strip 6 by x.')
  assert.equal(caption({ a: 1, b: 6, c: 5 }, 'formula'), 'The areas need x > 0. The formula does not.')
  assert.equal(caption({ a: 1, b: 6, c: 5 }, 'roots'), 'y = 0: x + 3 is ±2. One square root, two signs.')
  // No b: there are no strips, so nothing says "strips", not even at rest
  open('square', { a: 1, b: 0, c: -4, own: true, hinted: true })
  film(0)
  assert.equal(said(), 'x² is never below 0, so y is never below −4, and it is −4 only at x = 0.')
})

test('the scene where the corner goes out says what happens, and then why the lowest point is where it is', () => {
  const at = (q, share) => caption(q, 'out', share),
    p = (q) => plan(q)
  // x² + 6x + 5: the corner goes, and then the proof of the lowest point
  assert.equal(at({ a: 1, b: 6, c: 5 }, 0.05), 'Take the corner out again.')
  assert.equal(
    at({ a: 1, b: 6, c: 5 }),
    '(x + 3)² is never below 0, so y is never below −4, and it is −4 only at x = −3.',
  )
  // The lowest point can lie above the axis: it does not "fall" there
  assert.equal(
    at({ a: 1, b: 2, c: 5 }),
    '(x + 1)² is never below 0, so y is never below 4, and it is 4 only at x = −1.',
  )
  // a < 0: the highest point. a = −1 is not "1 times".
  assert.equal(at({ a: -1, b: 2, c: 3 }, 0.05), 'Take the corner out again, counted a times: −1 · 1 = −1.')
  assert.equal(
    at({ a: -1, b: 2, c: 3 }),
    '−(x − 1)² is never above 0, so y is never above 4, and it is 4 only at x = 1.',
  )
  // a = 1/2, a = 2 and a perfect square
  assert.equal(at({ a: 0.5, b: 3, c: 1 }, 0.05), 'Take the corner out again, counted a times: 1/2 · 9 = 9/2.')
  assert.equal(at({ a: 2, b: 12, c: 5 }, 0.05), 'Take the corner out again, counted a times: 2 · 9 = 18.')
  assert.equal(
    at({ a: 1, b: 6, c: 9 }),
    '(x + 3)² is never below 0, so y is never below 0, and it is 0 only at x = −3.',
  )
  assert.ok(p({ a: 1, b: 6, c: 5 }).ids.includes('out'))
})

test('the right answer of the lowest-point question gives the proof, also for a minus in front', () => {
  const right = (a, b, c) => lowest(quad(a, b, c)).find(([, , good]) => good)[1]
  assert.equal(
    right(1, 6, 5),
    'A square is never below 0, so y is never below −4, and it is −4 only at x = −3.',
  )
  assert.equal(
    right(-1, 2, 3),
    'A square is never below 0, but a is negative: y is never above 4, and it is 4 only at x = 1.',
  )
  // A number that is no place at all says so, and it is never the one that the bracket makes 0
  for (const [a, b, c] of [
    [1, 6, 3],
    [1, 6, -3],
    [1, 6, -6],
  ])
    for (const [label, why, good] of lowest(quad(a, b, c)))
      if (!good) assert.ok(!/not in the square/.test(why), `${label}: ${why}`)
})

test('the questions about the slips: why no real root, and the corner that counts a times', () => {
  // x² + 2x + 5 has a root when b is large enough, so "b is too small" is not a plain mistake
  assert.ok(!bank.none.some(([label]) => /b is too small/.test(label)))
  assert.ok(!bank.none.some(([, why]) => /b only moves/.test(why)))
  // 2x² + 12x + 5 = 2(x + 3)² − 18 + 5: the answers are the slips about a
  const m = quad(2, 12, 5)
  assert.equal(say(m.k), '−13')
  assert.deepEqual(
    bank.times.map(([label]) => label),
    ['−13', '−4', '14', '5'],
  )
  assert.equal(bank.times.find(([, , good]) => good)[0], say(m.k))
  assert.equal(say(quad(1, 6, 5).k), '−4', 'forgot a: the answer for a = 1')
  open('square', { a: 2, b: 12, c: 5, own: true })
  const heard = []
  for (let i = 0; i < 6; i++) {
    heard.push(ask())
    $('#another').onclick()
  }
  const times = heard.find((words) => /number at the end of 2\(x \+ 3\)²/.test(words))
  assert.ok(times, heard.join(' | '))
  while (!/number at the end/.test(ask())) $('#another').onclick()
  assert.deepEqual(chips(), ['−13', '−4', '14', '5'])
  // The picture keeps the answer back until the film has shown it
  assert.match(words('#numbers'), /y = 2\(x \+ \?\)² \+ \?/)
  pick(1)
  assert.match(ask(), /the corner 9 counts 2 times/)
  film(1)
  assert.match(words('#numbers'), /y = 2\(x \+ 3\)² − 13/)
})

test('fractions in front of x have brackets, and a number that is no short decimal is a fraction', () => {
  const l = (a, b, c) =>
    Object.fromEntries(Object.entries(lines(quad(a, b, c))).map(([k, v]) => [k, v && text(v)]))
  assert.equal(l(1, 5, 0).fill, 'x² + (5/2)x + (5/2)x + 25/4 = (x + 5/2)²')
  assert.equal(l(1, -1, 0).cut, 'y = x² − (1/2)x − (1/2)x')
  assert.equal(l(1, 6, 5).cut, 'y = x² + 3x + 3x + 5', 'whole numbers as before')
  assert.equal(coef(frac(5, 2)), '(5/2)x')
  assert.equal(coef(frac(3)), '3x')
  // A constant has no x, so it has no brackets: − 13/4
  assert.equal(l(1, 5, 0).low, 'y = (x + 5/2)² − 25/4')
  // The fields: what is there is what the page uses
  open('square', { own: true })
  type('#a-text', '1/3')
  assert.equal($('#a-text').show(), '1/3')
  type('#b-text', '2.5')
  assert.equal($('#b-text').show(), '2.5')
  type('#c-text', '0.001')
  assert.equal($('#c-text').show(), '1/1000')
  film(1)
  assert.match(words('#numbers'), /^y = \(1\/3\)\(x \+ 15\/4\)² − /, 'the title says (1/3) as well')
  assert.equal(words('#name'), 'y = (1/3)x² + 2.5x + 0.001')
  // The guess says the place that the answer says
  const [label, , , at] = lowest(quad(3, -1, 2))[0]
  assert.deepEqual(guessOf({ a: 3, b: -1, c: 2, ask: 'vertex' }, 0), { at, label })
  assert.equal(label, 'x = −1/6')
})

test('a = 0 is a line: the panel keeps its places and has no number of the quadratic before it', () => {
  open('square', { a: 1, b: 6, c: 5, own: true })
  film(1)
  assert.match(words('#numbers'), /Discriminant b² − 4ac16/)
  type('#a-text', '0')
  assert.equal(words('#name'), 'y = 6x + 5')
  assert.match(
    words('#numbers'),
    /^y = 6x \+ 5Missing corner \(b\/2a\)²—Lowest point—Roots—Discriminant b² − 4ac—$/,
  )
  type('#b-text', '0')
  assert.equal(words('#name'), 'y = 5')
  type('#c-text', '0')
  assert.equal(words('#name'), 'y = 0')
  check('a line')
  assert.equal(polynomial(quad(0, -2, 0)), '−2x')
})

test('the first sentence of the lesson about the Equations is true: the solver completes this square', () => {
  const [, equation] = /such as (x² \+ 6x \+ 2 = 0)\./.exec(
    readFileSync(new URL('./square.js', import.meta.url), 'utf8'),
  )
  const titles = (text) => solve([text]).steps.map(({ title }) => title)
  assert.ok(titles(equation).includes('Complete the square'))
  // x² + 10x − 39 is split into brackets there, so the page does not say that it is completed
  assert.ok(!titles('x² + 10x − 39 = 0').includes('Complete the square'))
})

test('the formula has every step of the letters, and the film waits for none of them', () => {
  assert.equal(formula.length, 4)
  assert.equal(text(formula[1]), '(x + b/2a)² = (b² − 4ac)/4a²')
  assert.equal(text(formula[2]), 'x + b/2a = ± √(b² − 4ac)/2a')
  const p = plan({ a: 1, b: 6, c: 5 }),
    last = script(p).filter(({ id }) => id === 'formula')
  assert.equal(last.length, 4)
  assert.ok(last.at(-1).at < p.end - 0.5, 'the last line has time to be read')
})

test('the task for c is true for a ≠ 1 and for fractions, and is not asked without b', () => {
  const done = (a, b, c, want) => {
    open('square', { a, b, c, own: true })
    for (let i = 0; i < 9 && !/Change c/.test(ask()); i++) $('#another').onclick()
    const question = ask()
    type('#c-text', want)
    return [question, ask()]
  }
  let [question, answer] = done(2, 12, 5, '18')
  assert.match(question, /Change c so that y = 2x² \+ 12x \+ c touches the x-axis in one point\./)
  assert.equal(
    answer,
    'c = a · 3² = 2 · 9 = 18. The corner counts a times, and then the parabola touches the x-axis in one point.',
  )
  ;[question, answer] = done(1, 5, 0, '6.25')
  assert.match(answer, /^c = \(5\/2\)² = 25\/4\./)
  ;[question, answer] = done(-1, 2, 3, '-1')
  assert.match(answer, /^c = a · 1² = −1 · 1 = −1\./)
  // x² + c has nothing to complete
  open('square', { a: 1, b: 0, c: -4, own: true })
  for (let i = 0; i < 9; i++) {
    assert.ok(!/Change c/.test(ask()), ask())
    $('#another').onclick()
  }
})

test('with a other than 1, the picture says that it counts a times', () => {
  const marks = (a, b, c) => {
    open('square', { a, b, c, own: true, hinted: true, ask: '' })
    placed.length = 0
    film(0.5)
    wait(80)
    return placed.filter(({ text }) => text.startsWith('×')).map(({ text }) => text)
  }
  assert.ok(marks(2, 12, 5).includes('× 2'))
  assert.ok(marks(0.5, 3, 1).includes('× 1/2'))
  assert.deepEqual(marks(1, 6, 5), [])
})

test('the hand on the lowest point keeps the parabola, also when the new b asks a new question', () => {
  open('square')
  film(1)
  assert.equal(look(s).room, 1)
  const [, , lowestHand] = grips,
    b = s.b
  press(lowestHand, 'ArrowRight')
  assert.notEqual(s.b, b, 'the hand has moved the lowest point')
  assert.equal(s.seen, 8, 'what the film has shown stays')
  assert.equal(look(s).room, 1, 'the parabola is still there')
  assert.ok(!lowestHand.hidden, 'and so is the hand that holds it')
  // The question about the new numbers has begun
  assert.match(ask(), /Where is the lowest point of y = x² \+ /)
})

test('One step in the middle of a film goes to the next stop, not to the end', () => {
  calm.matches = false
  open('square')
  const p = plan(s)
  $('#play').onclick()
  wait(2000)
  assert.ok(s.t > 1.5 && s.t < p.stops[0])
  $('#one').onclick()
  wait(200)
  assert.ok(s.t <= p.stops[0] + 1e-9, `at ${s.t}, the next stop is ${p.stops[0]}`)
  wait(3000)
  assert.equal(s.t, p.stops[0])
  // A second click finishes the step that runs
  $('#one').onclick()
  wait(300)
  $('#one').onclick()
  assert.equal(s.t, p.stops[1])
  calm.matches = true
})

test('the words above the big square never lie under the slip of paper, nor does anything of the parabola leave its card', () => {
  const kinds = [
    [1, 6, 5],
    [1, 10, -39],
    [1, 12, 5],
    [1, -12, 5],
    [1, -6, 0],
    [2, 12, 5],
    [-1, 2, 3],
    [0.25, 12, 3],
    [1, 2, 5],
    [1, 6, 9],
  ]
  let labels = 0
  for (const [width, height] of [
    [800, 520],
    [358, 560],
  ])
    for (const [a, b, c] of kinds) {
      open('square', { a, b, c, own: true, hinted: true, ask: '' })
      size(width, height)
      const p = plan(s),
        times = [(p.stops[3] - 0.01) / p.end, (p.start.out + 0.1 * p.len.out) / p.end, 1]
      times.forEach((t, i) => {
        placed.length = 0
        film(t)
        wait(80)
        const where2 = `${a} ${b} ${c} on ${width}`,
          slip = placed.find(({ font }) => font.startsWith('720'))
        // The line above the figure has its words in a gap: they must be clear of the slip, which is 36 pixels high
        for (const label of placed.filter(
          ({ text, font }) => font.startsWith('760 16px') && /^x [+−] /.test(text),
        )) {
          labels++
          assert.ok(
            label.y - 8 > slip.y - 1 + 18,
            `${where2}: the words are at ${label.y}, the slip ends at ${slip.y + 17}`,
          )
        }
        // The pills of the card, and the card
        if (i < 2) return
        const [left, top, wide, high] = where.box
        for (const pill of placed.filter(
          ({ font, alpha, x, y }) =>
            font.startsWith('700 15px') &&
            alpha > 0.3 &&
            x > left - 90 &&
            x < left + wide + 90 &&
            y > top - 30 &&
            y < top + high + 30,
        )) {
          const long = 8 * pill.text.length + 18
          assert.ok(
            pill.x - 9 >= left && pill.x - 9 + long <= left + wide,
            `${where2}: "${pill.text}" at ${pill.x} sticks out of the card ${left}..${left + wide}`,
          )
          assert.ok(
            pill.y - 14 >= top && pill.y + 14 <= top + high,
            `${where2}: "${pill.text}" at ${pill.y} is not in the card`,
          )
        }
      })
    }
  assert.ok(labels > 20, 'the words were there to be seen: ' + labels)
})

test('letters on a strip are drawn only where the strip is wide enough for them', () => {
  open('square', { a: 1, b: 10, c: -39, own: true, hinted: true, ask: '' })
  size(358, 560)
  const p = plan(s)
  placed.length = 0
  film((p.stops[6] - 0.01) / p.end)
  wait(80)
  // On the test page a text is 8 pixels a letter, and a label needs 14 pixels more than its text
  const u = paper.view.scale[0],
    x = side(s, model(s).h),
    fitting = [
      [5 * u, x * u],
      [x * u, 5 * u],
    ].filter(([wide, high]) => wide > 8 * 'bx/2a'.length + 14 && high > 30).length
  assert.equal(fitting, 1, 'one strip is too narrow for its letters')
  assert.equal(placed.filter(({ text, alpha }) => text === 'bx/2a' && alpha > 0.3).length, fitting)
})

test('for a minus, x² and the strips have places of their own, and the words about b stand outside the square', () => {
  open('square', { a: 1, b: -6, c: 0, own: true, ask: '' })
  const p = plan(s),
    x = side(s, model(s).h)
  placed.length = 0
  film((p.stops[2] - 0.01) / p.end)
  wait(80)
  const u = paper.view.scale[0],
    [px, py] = [paper.view.sx(0), paper.view.sy(0)],
    // a place in numbers
    world = ({ x: sx, y: sy }) => [(sx - px) / u, (py - sy) / u].map((n) => +n.toFixed(1)),
    at = (text) =>
      placed.filter((q) => q.text === text && q.font.startsWith('760') && q.alpha > 0.3).map(world)
  // The strips take 3 on each side of the square, so x² has what is left, and each strip has its arm beyond the corner
  assert.deepEqual(at('x²'), [[(x - 3) / 2, (x - 3) / 2]])
  assert.deepEqual(
    at('3x').toSorted(),
    [
      [(x - 3) / 2, x - 1.5],
      [x - 1.5, (x - 3) / 2],
    ].toSorted(),
  )
  // The hint for b, at rest, is outside the square, to the right of its edge
  placed.length = 0
  film(0)
  wait(80)
  const hint = placed.find(({ text }) => /b = −6/.test(text))
  assert.ok(hint.x > px + x * u, `${hint.x} is inside the square, which ends at ${px + x * u}`)
})

// A card on its own: what the pen wrote in the last pictures, once for each place
const once = (list) => [...new Map(list.map((q) => [`${q.text}|${q.x}|${q.y}|${q.font}`, q])).values()]
const gap = (p, q) => Math.max(q[0] - p[2], p[0] - q[2], q[1] - p[3], p[1] - q[3])

test('the words of the parabola card never touch each other, the curve, a dot or a letter, and the lowest point keeps its place', () => {
  const kinds = [
    [1, 6, 5],
    [1, -2, -3],
    [1, 10, -39],
    [2, 12, 5],
    [1, 2, 5],
    [1, 6, 9],
    [1, 0, 4],
    [-1, 6, 5],
    [1, 12, 5],
    [0.25, 12, 3],
    // the lowest point close to the axis: the roots, the half widths and the lowest point crowd each other
    [1, 6, 8.5],
    [1, 6, 8.95],
    [1, -6, 8.75],
    [2, 6, 4.25],
    [0.5, 2, 1],
    [-1, -6, -8.75],
    [3, 10, 7.5],
    [1, 7.5, 1],
  ]
  let words = 0
  for (const [width, height] of [
    [360, 458],
    [330, 423],
    [382, 484],
    [639, 498],
    [400, 669],
  ])
    for (const [a, b, c] of kinds) {
      open('square', { a, b, c, own: true, hinted: true, ask: '' })
      size(width, height)
      const p = plan(s),
        m = model(s),
        low = {}
      for (const [name, t] of [
        ['before', p.start.roots + 0.02],
        ['after', p.start.roots + 0.95 * p.len.roots],
      ]) {
        placed.length = 0
        film(t / p.end)
        wait(80)
        const [left, top, wide, high] = where.box,
          shown = once(placed).filter(
            (q) =>
              q.alpha > 0.3 && q.x > left - 50 && q.x < left + wide + 50 && q.y > top && q.y < top + high,
          ),
          // a pill has its text 9 pixels from its left edge, and is 28 pixels high, a text of the test page 8 pixels a letter
          boxes = shown
            .filter((q) => /^(700 15|760 15|700 14)px/.test(q.font))
            .map((q) => {
              const wide = 8 * q.text.length
              return q.font.startsWith('700 15')
                ? { text: q.text, box: [q.x - 9, q.y - 15, q.x - 9 + wide + 18, q.y + 13] }
                : { text: q.text, box: [q.x - wide / 2, q.y - 8, q.x + wide / 2, q.y + 8] }
            }),
          [vx, vy] = where.at(-Number(m.h), Number(m.k)),
          dots = [[vx, vy, 14]].concat(
            name === 'after' && m.kind === 'two'
              ? [-1, 1].map((way) => [...where.at(-Number(m.h) + way * m.r.value, 0), 9])
              : [],
          ),
          // the curve, a point for every two pixels
          curve = Array.from({ length: Math.floor(wide / 2) }, (_, i) => {
            const [wx] = where.to(left + 2 * i, 0)
            return where.at(wx, Number(m.A) * (wx + Number(m.h)) ** 2 + Number(m.k))
          }).filter(([, y]) => y > top && y < top + high),
          here = `${a} ${b} ${c} on ${width}, ${name}`
        words += boxes.length
        for (const [i, { text, box }] of boxes.entries()) {
          assert.ok(
            box[0] >= left && box[2] <= left + wide && box[1] >= top && box[3] <= top + high,
            `${here}: "${text}" is not in the card`,
          )
          for (const other of boxes.slice(i + 1))
            assert.ok(gap(box, other.box) >= 1.5, `${here}: "${text}" touches "${other.text}"`)
          for (const [dx, dy, r] of dots)
            assert.ok(gap(box, [dx - r, dy - r, dx + r, dy + r]) >= 1.5, `${here}: "${text}" touches a dot`)
          for (const [cx, cy] of curve)
            assert.ok(
              !(cx > box[0] - 2.5 && cx < box[2] + 2.5 && cy > box[1] - 2.5 && cy < box[3] + 2.5),
              `${here}: "${text}" touches the curve at ${cx}, ${cy}`,
            )
        }
        low[name] = boxes.find(({ text }) => text.startsWith('('))?.box
      }
      assert.ok(low.after, `${a} ${b} ${c} on ${width}: the lowest point has its words`)
      assert.deepEqual(
        low.before,
        low.after,
        `${a} ${b} ${c} on ${width}: the words of the lowest point move`,
      )
    }
  assert.ok(words > 400, 'the words were there to be seen: ' + words)
})

test('the number that the corner turns into rises from below into its empty place, and nothing else in the slip moves', () => {
  for (const [width, height] of [
    [800, 520],
    [358, 560],
  ]) {
    open('square', { a: 1, b: 6, c: 5, own: true, hinted: true, ask: '' })
    size(width, height)
    const p = plan(s),
      slip = (share) => {
        placed.length = 0
        film((p.start.out + share * p.len.out) / p.end)
        wait(80)
        return once(placed).filter(({ font, alpha }) => font.startsWith('720') && alpha > 0.02)
      },
      // the corner is out and its number has landed, and the line has not yet become the next one
      end = slip(0.62),
      final = end.find(({ text }) => text === ' − 9')
    assert.ok(final, `${width}: the number is in the line`)
    for (const share of [0.4, 0.44, 0.48, 0.52]) {
      const now = slip(share)
      assert.ok(!now.some(({ text }) => /^[−+]9$/.test(text)), `${width}: a copy of the number flies across`)
      const number = now.find(({ text }) => text === ' − 9')
      assert.equal(number.x, final.x, `${width} at ${share}: the number moves sideways`)
      assert.ok(
        number.y >= final.y && number.y - final.y <= 28,
        `${width} at ${share}: it comes from below, ${number.y - final.y}`,
      )
      // Every other piece of the line is where it will stay
      for (const piece of now.filter(({ text }) => text !== ' − 9')) {
        const stays = end.find(({ text }) => text === piece.text)
        assert.ok(
          stays && stays.x === piece.x && stays.y === piece.y,
          `${width} at ${share}: "${piece.text}" moves`,
        )
      }
    }
    // It is on its way at the start and in place at the end
    assert.ok(slip(0.42).find(({ text }) => text === ' − 9').y - final.y > 3)
    assert.equal(slip(0.56).find(({ text }) => text === ' − 9').y, final.y)
  }
})

test('at rest the figure is as large as the paper allows and in the middle, and the camera glides when the film starts', () => {
  for (const [width, height] of [
    [800, 520],
    [639, 498],
    [358, 560],
  ]) {
    open('square', { a: 1, b: 6, c: 5, own: true, hinted: true, ask: '' })
    size(width, height)
    film(0)
    wait(80)
    // the paper gets a new view with every picture
    const { margins } = paper,
      x = side(s, model(s).h),
      figure = [paper.view.sx(0), paper.view.sx(x + 3)],
      // what the paper allows: below the slip of paper and above the caption, with 30 pixels for the words under the figure, and
      // between the sides with a unit and a half of air
      allowed = Math.min(
        height - margins.bottom - (margins.top + 20 + 18 + 8) - 30,
        ((width - 2 * margins.side) * (x + 3)) / (x + 3 + 1.7),
      ),
      shown = paper.view.sy(0) - paper.view.sy(x + 3)
    assert.ok(
      shown >= 0.9 * allowed,
      `${width}: the figure is ${Math.round(shown)} high, the paper allows ${Math.round(allowed)}`,
    )
    assert.ok(
      Math.abs((figure[0] + figure[1]) / 2 - width / 2) < 8,
      `${width}: the figure is not in the middle`,
    )
    // The camera opens up to the strip beside the square without a jump
    const p = plan(s),
      track = []
    for (let i = 0; i <= 12; i++) {
      film(((i / 12) * p.start.strip) / p.end)
      wait(80)
      track.push([paper.view.scale[0], paper.view.sx(0)])
    }
    for (let i = 1; i < track.length; i++) {
      assert.ok(
        Math.abs(track[i][0] - track[i - 1][0]) < 0.08 * track[0][0],
        `${width}: the scale jumps at step ${i}`,
      )
      assert.ok(
        Math.abs(track[i][1] - track[i - 1][1]) < 0.05 * width,
        `${width}: the figure jumps at step ${i}`,
      )
    }
    assert.ok(track.at(-1)[0] < track[0][0], `${width}: the camera has opened up for the strip`)
    assert.ok(paper.view.sx(x + 6) < width - 8, `${width}: the strip beside the square is on the paper`)
  }
})

test('the hint at the strip stays on the paper where the figure fills it, and does not lie on a word of the picture', () => {
  open('square', { a: 1, b: 12, c: 5, own: true, ask: '' })
  size(358, 560)
  placed.length = 0
  film(0)
  wait(80)
  const hint = once(placed).find(({ text }) => /b = 12/.test(text)),
    left = hint.x - 9,
    right = left + 8 * hint.text.length + 18
  assert.ok(left >= 8 && right <= 358 - 8, `the hint is at ${left}..${right}`)
  for (const word of once(placed).filter(({ font, alpha }) => font.startsWith('760') && alpha > 0.3)) {
    const wide = 4 * word.text.length
    assert.ok(
      word.x + wide < left || word.x - wide > right || word.y + 8 < hint.y - 15 || word.y - 8 > hint.y + 13,
      `the hint lies on "${word.text}"`,
    )
  }
})

// ── The hand of the strip, held with a finger ───────────────────────────────
// The middle of a handle on the paper
const middle = (button) =>
  /calc\((-?[\d.]+)px - 50%\) calc\((-?[\d.]+)px - 50%\)/.exec(button.style.translate).slice(1).map(Number)
// One drag of the strip hand (or of the hand of x, which is 0) from where it rests: to the right edge of the paper, to the left edge, and back. For every place of
// the finger it says b, how far the hand is from the finger, and the box of the figure on the paper.
function drag(width, height, changes = {}, which = 1) {
  open('square', { own: true, hinted: true, ask: '', ...changes })
  size(width, height)
  film(0)
  wait(80)
  const hand = handles[which],
    [x0, y] = middle(hand),
    seen = [],
    go = (x) => {
      hand.onpointermove({ clientX: x, clientY: y })
      wait(40)
      const m = model(s),
        across = side(s, m.h),
        top = across + Math.max(0, Number(m.h)),
        slip = placed.findLast(({ font }) => font.startsWith('720'))
      seen.push({
        x,
        b: s.b,
        side: across,
        off: middle(hand)[0] - x,
        left: paper.view.sx(0),
        right: paper.view.sx(across + Math.max(0, Number(m.h))),
        top: paper.view.sy(top),
        bottom: paper.view.sy(0),
        slip: slip.y + 18,
      })
    }
  hand.setPointerCapture = () => {}
  hand.onpointerdown({ button: 0, isPrimary: true, pointerId: 1, clientX: x0, clientY: y })
  assert.ok(paper.holding())
  const edge = paper.W - paper.margins.side
  for (let x = x0; x <= edge; x += 4) go(x)
  for (let x = edge; x >= 6; x -= 4) go(x)
  for (let x = 6; x <= x0; x += 4) go(x)
  hand.onlostpointercapture()
  return seen
}
test('one drag of the strip hand reaches the whole range from b = 6, with the hand under the finger and the figure on the paper', () => {
  calm.matches = true
  for (const [width, height] of [
    [360, 458],
    [330, 423],
    [400, 669],
    [639, 498],
  ]) {
    const seen = drag(width, height, { a: 1, b: 6, c: 5 }),
      where2 = `${width}x${height}`,
      bs = seen.map(({ b }) => b)
    assert.equal(Math.max(...bs), 12, `${where2}: the strip hand reaches b = 12`)
    assert.equal(Math.min(...bs), -12, `${where2}: and −12 in the same drag`)
    assert.equal(bs.at(-1), 6, `${where2}: and comes back to 6`)
    for (const f of seen) {
      // Between its ends the hand stands under the finger, to within the steps of b
      if (Math.abs(f.b) < 12)
        assert.ok(
          Math.abs(f.off) < 0.1 * width,
          `${where2}: at ${f.x} the hand is ${f.off} px from the finger`,
        )
      assert.ok(f.left >= 0 && f.right <= width, `${where2}: b = ${f.b}: the figure leaves the paper`)
      assert.ok(f.top >= f.slip, `${where2}: b = ${f.b}: the figure goes under the slip of paper`)
      assert.ok(
        f.bottom <= height - paper.margins.bottom,
        `${where2}: b = ${f.b}: the figure goes under the caption`,
      )
    }
    // One place of the finger, one b: sorted by the place, b never turns round
    const sorted = [...seen].sort((p, q) => p.x - q.x)
    for (let i = 1; i < sorted.length; i++)
      assert.ok(sorted[i].b >= sorted[i - 1].b, `${where2}: b turns round at ${sorted[i].x}`)
  }
})
test('the hand of the strip stays under the finger for a other than 1, and for a minus', () => {
  for (const [a, b] of [
    [2, 12],
    [0.25, 12],
    [-1, 6],
    [1, -4],
    [1, 0],
  ]) {
    const seen = drag(360, 458, { a, b, c: 3 }),
      bs = seen.map((f) => f.b)
    assert.equal(Math.max(...bs), 12, `${a}, ${b}`)
    assert.equal(Math.min(...bs), -12, `${a}, ${b}`)
    for (const f of seen) {
      if (Math.abs(f.b) < 12)
        assert.ok(Math.abs(f.off) < 36, `${a}, ${b}: ${f.off} px from the finger at b = ${f.b}`)
      assert.ok(f.left >= 0 && f.right <= 360 && f.top >= f.slip, `${a}, ${b}: the figure at b = ${f.b}`)
    }
  }
})
test('one drag of the hand of x reaches the whole range, and the figure stays below the slip of paper', () => {
  calm.matches = true
  for (const [width, height] of [
    [360, 458],
    [330, 423],
    [400, 669],
    [639, 498],
  ])
    for (const [a, b] of [
      [1, 6],
      [1, 12],
      [1, -4],
      [2, 12],
    ]) {
      const seen = drag(width, height, { a, b, c: 5 }, 0),
        name = `${width}x${height}, ${a}, ${b}`,
        xs = seen.map((f) => f.side),
        [low, high] = reach(b / (2 * a))
      assert.equal(Math.max(...xs), high, name)
      assert.equal(Math.min(...xs), low, name)
      assert.equal(xs.at(-1), xs[0], name)
      for (const f of seen) {
        if (f.side > low && f.side < high)
          assert.ok(Math.abs(f.off) < 0.1 * width, `${name}: ${f.off} at ${f.side}`)
        assert.ok(f.left >= 0 && f.right <= width, `${name}: x = ${f.side}: the figure leaves the paper`)
        assert.ok(f.top >= f.slip, `${name}: x = ${f.side}: the figure goes under the slip of paper`)
        assert.ok(f.bottom <= height - paper.margins.bottom, `${name}: x = ${f.side}: under the caption`)
      }
      const sorted = [...seen].sort((p, q) => p.x - q.x)
      for (let i = 1; i < sorted.length; i++) assert.ok(sorted[i].side >= sorted[i - 1].side, name)
    }
})
test('a key moves b by 1 whatever a is, also through 0, and the hand of the strip stays on the paper', () => {
  calm.matches = true
  for (const a of [1, 2, 0.25, -1, -0.5]) {
    open('square', { own: true, hinted: true, a, b: 3, c: 5 })
    s.seen = 3
    size(639, 498)
    const more = a > 0 ? 'ArrowRight' : 'ArrowLeft',
      less = a > 0 ? 'ArrowLeft' : 'ArrowRight',
      key = (k) => handles[1].onkeydown({ key: k, preventDefault() {} })
    for (let b = 2; b >= -3; b--) {
      key(less)
      assert.equal(s.b, b, `a = ${a}`)
      assert.ok(!handles[1].hidden, `a = ${a}: no hand at b = ${b}`)
      if (!b) assert.equal(look(s).p.ids[look(s).scene], 'out')
    }
    key(more)
    assert.equal(s.b, -2, `a = ${a}`)
  }
})
test('a tiny a does not cover the paper with millions of dots', () => {
  const { ctx } = paper,
    { arc } = ctx
  let count = 0
  ctx.arc = () => count++
  try {
    for (const a of [0.0001, 0.001, 0.05]) {
      open('square', { own: true, hinted: true, a, b: 6, c: 1 })
      size(639, 498)
      count = 0
      paper.repaint()
      assert.ok(count < 5000, `${a}: ${count}`)
    }
  } finally {
    ctx.arc = arc
  }
})
test('the paper does not move while the strip hand is held still, and takes its room back when it lets go', () => {
  calm.matches = false
  open('square', { own: true, hinted: true, ask: '', a: 1, b: 6, c: 5 })
  size(639, 498)
  film(0)
  wait(400)
  const hand = handles[1],
    [x0, y] = middle(hand),
    before = paper.view.scale[0]
  hand.setPointerCapture = () => {}
  hand.onpointerdown({ button: 0, isPrimary: true, pointerId: 1, clientX: x0, clientY: y })
  for (let x = x0; x <= x0 + 100; x += 10) hand.onpointermove({ clientX: x, clientY: y })
  wait(100)
  const held = [s.b, paper.view.scale[0], paper.view.sx(0)]
  wait(600)
  assert.deepEqual(
    [s.b, paper.view.scale[0], paper.view.sx(0)],
    held,
    'a finger that does not move moves nothing',
  )
  assert.ok(held[1] < before, 'the paper has made room for the strip')
  hand.onlostpointercapture()
  let [last, most] = [paper.view.sx(0), 0]
  for (let i = 0; i < 30; i++) {
    wait(40)
    most = Math.max(most, Math.abs(paper.view.sx(0) - last))
    last = paper.view.sx(0)
  }
  assert.ok(Math.abs(last - held[2]) > 10, 'the paper glides back')
  assert.ok(most < 30, `the paper jumps by ${most} px`)
  calm.matches = true
})
test('the hint at the strip lies in the notch of the first screen of a phone, between its dashed lines', () => {
  open('square', { ask: '' })
  size(358, 560)
  placed.length = 0
  film(0)
  wait(80)
  const hint = once(placed).find(({ text }) => /b = 6/.test(text)),
    left = hint.x - 9,
    right = left + 8 * hint.text.length + 18,
    x = side(s, model(s).h)
  assert.ok(
    left > paper.view.sx(x) + 2 && right < paper.view.sx(x + 3) - 2,
    `the hint is at ${left}..${right}`,
  )
  // and below the top of the notch, above its dashed bottom
  assert.ok(hint.y - 14 > paper.view.sy(x + 3) && hint.y + 14 < paper.view.sy(x) - 2)
})
test('the axis of the parabola has its letter x also when the roots take the tip of the axis', () => {
  for (const [width, height] of [
    [800, 520],
    [358, 560],
    [360, 458],
    [330, 423],
  ]) {
    open('square', { a: 1, b: 10, c: -39, own: true, hinted: true, ask: '' })
    size(width, height)
    placed.length = 0
    film(1)
    wait(80)
    const letters = once(placed).filter(({ text, font }) => text === 'x' && font.startsWith('700 14px'))
    assert.equal(letters.length, 1, `${width}x${height}: the letter x of the axis`)
    const [left, top, wide, high] = where.box
    assert.ok(
      letters[0].x > left && letters[0].x < left + wide && letters[0].y > top && letters[0].y < top + high,
      `${width}x${height}: and it is in the card`,
    )
  }
})
