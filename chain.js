// Proofs, the tab Chain rule: why the slope of f(g(x)) is f′(g(x)) · g′(x). Three rulers stand above each other, x, u = g(x) and
// y = f(u). A tiny step on the first ruler is stretched on its way to the second, and stretched again on its way to the third, and
// two stretchings one after the other multiply. The numbers are in chain.mjs, the paper in chaindraw.js. This file has the tab: the
// panel, the hands, the questions, the words and the program.
import { marks, words, clamp, handle } from './paper.js'
import { $, formulaBox, measures, facts, put } from './lesson.js'
import { python } from './functions.mjs'
import { begin, dial, bindDial, touch, typed, known, guessing, small, pythonPlace } from './calculus.js'
import { closest, guesses, look, adopt } from './chain.mjs'
import { paint, planOf, visitsOf, model, limits, num, is, place, edges, factor } from './chaindraw.js'

const { abs, min, log10 } = Math,
  real = Number.isFinite,
  [orange, teal] = words,
  bold = (string, color) => `<b style="color:${color}">${string}</b>`
let grip

// What this tab adds to the state of the lesson: the step Δx (x, the two functions, the film time, and the question that is open
// are the lesson's own).
export const start = { dx: 0.1 }

// ── Examples ────────────────────────────────────────────────────────────────
const examples = {
  chains: [
    'Two rulers',
    [
      { name: 'x² then √(u + 4), at 1.5', text: 'x²', g: '√(u + 4)', x: 1.5 },
      { name: 'x² then 6 − 2u, which turns', text: 'x²', g: '6 − 2u', x: 1.5 },
      { name: 'x² then sin u, at 0', text: 'x²', g: 'sin(u)', x: 0 },
      { name: 'x² then sin u, at 1.5', text: 'x²', g: 'sin(u)', x: 1.5 },
      { name: '2x − 1 then u⁴, at 1', text: '2x − 1', g: 'u⁴', x: 1 },
      { name: 'cos x then 1/u, two turns', text: 'cos(x)', g: '1/u', x: Math.PI / 3 },
      { name: '4 − x² then 10 − u², two turns', text: '4 − x²', g: '10 − u²', x: 1 },
      { name: 'x² then √(u + 4), where Δu is 0', text: 'x²', g: '√(u + 4)', x: -0.5, dx: 1 },
    ],
  ],
}
const { name: _, ...first } = examples.chains[1][0]

// ── The tab ─────────────────────────────────────────────────────────────────
export function openChain(s) {
  begin(s, {
    example: first,
    examples,
    row: typed('fx', 'g'),
    pair: () => true,
    more: (s) => [known(s, 'g').f],
    second: `<div class="function" id="with-f"><label for="gx">f(u) =</label><input id="gx" aria-describedby="oops" autocomplete="off" autocapitalize="off" spellcheck="false"></div>`,
    still: true,
    stops: (s) => planOf(s).stops,
    look: () => ({
      tools: '',
      tip: 'Drag the orange point',
      picture:
        'Three number lines above each other: x, u = g of x, and y = f of u. A thin x line at the top has an orange point and a tiny teal step. A glass shows the three lines at one scale. A teal piece goes down through them: it gets longer or shorter on the way to u and again on the way to y, and the two stretchings stand in a column on the left. At the end the two stretchings become one, and x walks along its line.',
      insight,
    }),
    panel: () =>
      `<div id="numbers" class="chain boxed"></div>
      <div class="params moves">${dial('x', 'x · Place', -5, 5, 0.1, 0)}${dial('dx', 'Δx · Step', -3, 0, 0.05, 1)}</div>`,
    bind,
    film: (s) => ({ name: 'Pass the step down', end: planOf(s).end }),
    update,
    adopt: (s) => adopt(s, planOf(s), visitsOf(s)),
    // A guess starts the film from the picture of the question, with its place and its step, also if a hand has moved them.
    reveal: (s, task) => task.start(s),
    tasks,
  })
}
export const drawChain = (s) => paint(s, grip)

const lookAt = (s) => look(s, planOf(s), visitsOf(s))
function bind(s) {
  for (const name of ['steady', 'level']) $('#state').classList.toggle(name, true)
  const hand = (change) => touch(s, { ...change, own: true, hinted: true })
  bindDial(
    s,
    'x',
    () => lookAt(s).x,
    (x) => {
      if (x < -5 || x > 5) return 'Keep x between −5 and 5.'
      hand({ x: +x.toFixed(2) })
    },
    { text: (x) => num(x, 4) },
  )
  bindDial(
    s,
    'dx',
    () => lookAt(s).dx,
    (dx) => {
      if (dx < closest || dx > 1) return 'Keep the step between 0.001 and 1.'
      hand({ dx: +dx.toPrecision(2) })
    },
    { scale: log10, back: (p) => +(10 ** p).toPrecision(2), text: (dx) => small(dx, 6) },
  )
  // A hand takes the film over where it is, and the picture rests there while the bar says 0. The way back to the start has to
  // take the picture back as well.
  const back = $('#rewind').onclick,
    scrub = $('#progress').oninput
  $('#rewind').onclick = () => {
    s.seen = 0
    back()
  }
  $('#progress').oninput = (e) => {
    if (+e.target.value === 0) s.seen = 0
    scrub(e)
  }
  // The hand stands on the thin ruler of x, and an arrow key moves it by a tenth.
  grip = handle(
    'Place x on its ruler',
    marks[0],
    (px) => {
      const [xl, xr] = edges()
      hand({ x: +clamp(-5, -5 + ((px - xl) / (xr - xl)) * 10, 5).toFixed(1) })
    },
    () => (edges()[1] - edges()[0]) / 100,
  )
}

// ── Numbers and words ───────────────────────────────────────────────────────
function update(s) {
  // A question that is asked here changes the state, so it is asked before anything is read.
  const waiting = guessing(s),
    v = lookAt(s),
    m = model(s, v.x, v.dx),
    own = limits(s, v.x)
  if (!m.ok) {
    put(
      '#numbers',
      formulaBox('—', 1) +
        measures(['Δu ÷ Δx', '—', orange], ['Δy ÷ Δu', '—', orange]) +
        facts(['heads for', '—'], ['f′ is read at', '—']),
    )
    return {
      state: `<span>${lack(m)}, so there are no three rulers.</span>`,
      tip: '',
      warn: true,
      code: chainCode(s),
    }
  }
  // A question with answers keeps back every number that would answer it, until the paper has shown it. That holds after the guess
  // too: the panel never runs ahead of the film. (Without such a question, the rest picture shows everything.)
  const hold = (text, shown) => (s.ask in guesses && !shown ? '?' : text),
    [one, two, whole] = [v.one > 0.5, v.two > 0.5, v.whole > 0.5],
    second = m.second === null ? 'no number' : num(m.second, 5),
    product = `${factor(m.first)} · ${m.second === null ? '—' : factor(m.second)}`,
    sum = `${product} ${is(m.whole)}`
  put(
    '#numbers',
    formulaBox(hold(sum, two && one), sum.length) +
      measures(['Δu ÷ Δx', hold(num(m.first, 5), one), orange], ['Δy ÷ Δu', hold(second, two), orange]) +
      facts(
        ['heads for', hold(own.ok ? heading(own) : '—', whole || v.glide > 0.9)],
        ['f′ is read at', hold(own.ok ? `u ${place(m.u0)}` : '—', v.read > 0.5)],
      ),
  )
  return {
    state: caption(s, v, m, own),
    tip: waiting ? 'Guess first' : '',
    warn: false,
    code: chainCode(s),
  }
}
// What they head for, in the digits that fit one row of the panel
const heading = ({ first, second, whole }) => {
  const text = (d) => `${factor(first, d)} · ${factor(second, d)} ${is(whole, d)}`
  return [5, 4, 3].map(text).find((one) => one.length <= 24) ?? text(3)
}
// Which function has no value, and where. The pieces end at x and x + Δx on the first ruler, and at u and u + Δu on the second.
const lack = (m) =>
  !real(m.u0)
    ? `g has no value at x = ${num(m.x, 4)}`
    : !real(m.u1)
      ? `g has no value at x + Δx = ${num(m.x + m.dx, 4)}`
      : !real(m.y0)
        ? `f has no value at u = ${num(m.u0, 4)}, where the piece lands`
        : `f has no value at u = ${num(m.u1, 4)}, where the piece ends`
// How a piece is after a stretching, in words that are true for every number. A stretching that is 1 up to what rounding leaves
// (x + 3 moves a piece without changing it) leaves the piece as long as it was.
const how = (n) =>
  n === 0
    ? 'a point'
    : `${abs(abs(n) - 1) < 1e-9 ? 'as long' : abs(n) > 1 ? 'longer' : 'shorter'}${n < 0 ? ' and turned around' : ''}`
function caption(s, v, m, own) {
  if (m.flat && v.scene !== 'along')
    // a caption has room for one line, so in a film the repair of the proof comes when the piece goes on to f
    return v.film && v.hop2 > 0.05 && own.ok
      ? `<span>No Δy ÷ Δu here, so the proof uses ${bold('F = f′(u) ' + is(own.second, 4), orange)}: F · 0 = 0 = Δy ÷ Δx.</span>`
      : `<span>Here ${bold('Δu = 0', teal)} although ${bold('Δx', teal)} is not, so Δy ÷ Δu is 0 ÷ 0: there is no number for it.</span>`
  const text = {
    '': `A step ${bold('Δx = ' + num(m.dx, 4), teal)} on the x ruler goes through g to u, and through f to y.`,
    pass:
      v.hop2 > 0.05
        ? `Then through f, ${own.ok ? 'which is read at' : 'at'} ${bold('u = ' + num(m.u0, 4), orange)}. The piece is ${how(m.second ?? 0)}.`
        : `The step goes through g. On the u ruler the piece is ${bold(how(m.first), orange)}.`,
    smaller: own.ok
      ? `Make ${bold('Δx', teal)} smaller. The glass keeps the piece large, and the stretchings settle.`
      : `Make ${bold('Δx', teal)} smaller. ${own.why} at ${own.why[0] === 'f' ? 'u' : 'x'} = ${num(own.at, 4)}: the rule has nothing to read.`,
    together:
      v.whole > 0.5 && own.ok
        ? `In the limit the slope of y is ${bold('f′(u) · g′(x)', orange)}, with u = g(x): ${factor(own.second)} · ${factor(own.first)} ${is(own.whole)}.`
        : `Stretchings one after the other multiply: ${bold(`Δy ÷ Δx = (Δy ÷ Δu) · (Δu ÷ Δx)`, orange)}.`,
    along: `x walks along. g is read at the new x, and f at the new ${bold('u = g(x)', orange)}.`,
  }
  return `<span>${text[v.scene] ?? text['']}</span>`
}

// ── Questions ───────────────────────────────────────────────────────────────
// A question starts from the picture of the question, with the place and the step that it is about, so that nothing is shown before
// the guess. These are read before a film that runs is taken over, so a question that is asked while a film runs opens right.
const asks =
    (ask, x, dx = 0.01) =>
    (s) =>
      touch(s, { ask, seen: 0, x, dx }),
  example = (i) => {
    const { name: _, ...e } = examples.chains[1][i]
    return (s) => s.text === e.text && s.g === e.g && s.x === e.x
  },
  ok = (s) => model(s).ok && limits(s).ok,
  tasks = [
    {
      first: true,
      when: (s) => !model(s).ok,
      says: () =>
        'A ruler has no value here, so there are no three rulers. Move x or Δx to where all three have one.',
      start: (s) => touch(s, { ask: '' }),
      done: (s) => model(s).ok && 'Now all three rulers have a value, and the piece can go through.',
      solve: (s) => {
        const x = [1, 2, 3, 0.5, 1.5, 2.5, -1, -2, -3].find((x) => model({ ...s, x }).ok)
        return { x: x ?? 1, own: true }
      },
    },
    {
      first: true,
      when: example(0),
      says: () => guesses.u.says,
      chips: () => guesses.u.chips,
      start: asks('u', 1.5),
    },
    {
      first: true,
      when: example(0),
      says: () => guesses.slope.says,
      chips: () => guesses.slope.chips,
      start: asks('slope', 1.5),
    },
    {
      first: true,
      when: example(0),
      says: () => guesses.read.says,
      chips: () => guesses.read.chips,
      start: asks('read', 1.5),
    },
    {
      first: true,
      when: example(1),
      says: () => guesses.minus.says,
      chips: () => guesses.minus.chips,
      start: asks('minus', 1.5),
    },
    {
      first: true,
      when: example(2),
      says: () => guesses.flat.says,
      chips: () => guesses.flat.chips,
      start: asks('flat', 0),
    },
    {
      first: true,
      when: example(3),
      says: () => guesses.sine.says,
      chips: () => guesses.sine.chips,
      start: asks('sine', 1.5),
    },
    {
      when: ok,
      says: () => 'Drag Δx down to 0.001. What happens to the two stretchings?',
      // A step that is small already stays: nothing jumps when a hand takes the guess away.
      start: (s) => touch(s, { ask: '', seen: 0, dx: min(s.dx, 0.1) }),
      done: (s) => {
        const [m, l] = [model(s), limits(s)],
          head = (n) => is(n).replace(/^= /, '')
        return (
          ok(s) &&
          s.dx <= closest &&
          !s.t &&
          `Δu ÷ Δx ${is(m.first)} and Δy ÷ Δu ${m.second === null ? '= —' : is(m.second)}: they head for ${head(l.first)} and ${head(l.second)}.`
        )
      },
      solve: () => ({ dx: closest, own: true }),
    },
    {
      when: (s) => s.text === 'x²' && s.g === 'sin(u)',
      says: () =>
        'Find x where the slope of sin(x²) is 0, so that y neither rises nor falls. It lies between two tenths, so type x in its field. Hint: x² = π/2.',
      start: (s) => touch(s, { ask: '', seen: 0, x: 1.5, dx: 0.01 }),
      done: (s) => {
        const l = limits(s)
        return (
          l.ok &&
          abs(l.whole) < 0.05 &&
          s.x > 0.5 &&
          !s.t &&
          `At x = ${num(s.x, 3)}, g stretches by ${num(l.first, 3)} and f by ${num(l.second, 3)}, which is almost 0. The two multiply to ${num(l.whole, 2)}.`
        )
      },
      solve: () => ({ x: 1.25, own: true }),
    },
    {
      first: true,
      when: example(7),
      says: () => 'Here u = x² is 0.25 at both ends of the step. Slide Δx a little: when is Δu not 0?',
      start: (s) => touch(s, { ask: '', seen: 0, x: -0.5, dx: 1 }),
      done: (s) =>
        !model(s).flat &&
        'Now Δu is not 0, and Δy ÷ Δu has a number again: the quotient only fails at special steps.',
      solve: () => ({ dx: 0.5, own: true }),
    },
  ]

// ── Python ──────────────────────────────────────────────────────────────────
export function chainCode(s) {
  const [g, f] = [python(known(s).own), python(known(s, 'g').own)],
    own = limits(s),
    // SymPy goes on where a function has no real value, and writes nan, zoo or a complex number
    note =
      !model(s).ok || /ends|no value/.test(own.why ?? '')
        ? '# Where g or f has no real value, SymPy writes nan, zoo or I (a complex number).\n'
        : '',
    // where a function has no slope, SymPy would say 0 for |x| at 0: the quotients from both sides show that they do not meet
    end = own.ok
      ? `# The two stretchings that they head for: g′ is read at x, and f′ at u. The chain rule says they multiply.
first = sp.diff(g, x).subs(x, x0)
second = sp.diff(f, u).subs(u, u0)
print("g'(x) =", first, " f'(u) =", second)
print("g'(x) * f'(u) =", sp.N(first * second, 10))
print("slope of f(g(x)):", sp.N(sp.diff(f.subs(u, g), x).subs(x, x0), 10))`
      : `# ${own.why} at ${num(own.at, 4)}, so there is no slope to read. The quotients from both sides do not meet.
for step in [sp.Rational(-1, 1000), sp.Rational(1, 1000)]:
    print(step, sp.N(${own.why.startsWith('g') ? '(g.subs(x, x0 + step) - u0)' : '(f.subs(u, u0 + step) - f.subs(u, u0))'} / step))`
  return `${note}import sympy as sp

x, u = sp.symbols("x u", real=True)
g = ${g}                      # the first ruler: u = g(x)
f = (${f}).subs(x, u)         # the second ruler: y = f(u)
x0 = ${pythonPlace(s.x)}
u0 = g.subs(x, x0)
print("x =", x0, " u =", u0, " y =", f.subs(u, u0))

# The piece that goes down through both rulers, for the steps of the film. The steps are exact fractions, so that a tiny difference
# has no noise in it.
for step in [sp.Rational(1, 2), sp.Rational(1, 10), sp.Rational(1, 100), sp.Rational(1, 1000)]:
    du = sp.N(g.subs(x, x0 + step) - u0, 15)
    dy = sp.N(f.subs(u, g.subs(x, x0 + step)) - f.subs(u, u0), 15)
    print(step, "du/dx =", du / step, " dy/du =", dy / du if du else "no number", " dy/dx =", dy / step)

${end}`
}

// ── Reading ─────────────────────────────────────────────────────────────────
const insight = `<h2>A step through two rulers</h2>
<p>Three rulers stand above each other: x, then u = g(x), then y = f(u). All three have the same scale, so a longer piece is a bigger step. A glass shows the tiny step larger, and "Glass × 270" says how many times. Where one stretching is huge, the other pieces shrink to dots, and the numbers in the left column tell the story. Take u = x² and y = √(u + 4) at x = 1.5, so u = 2.25 and y = 2.5. A tiny step Δx = 0.01 on the first ruler lands on the second ruler as Δu = 0.0301, which is 3.01 times as long. On the third ruler it is Δy ≈ 0.0060128, which is 0.19976 times as long as Δu. So the step has grown by 3.01 and then shrunk to 0.19976 of that: Δy ÷ Δx ≈ 3.01 · 0.19976 ≈ 0.60128. Make the step smaller, and the stretchings settle: for Δx = 0.001 they are 3.001 and 0.19998. They head for 3, the slope of x² at 1.5, and for 0.2, the slope of √(u + 4) at u = 2.25. Together they make 3 · 0.2 = 0.6.</p>
<h2>Why the stretchings multiply</h2>
<p>For every step where Δu is not 0, Δy ÷ Δx = (Δy ÷ Δu) · (Δu ÷ Δx), because Δu stands above and below and cancels. Now let Δx go to 0. If g has a slope at x, the first factor Δu ÷ Δx heads for g′(x). Then g has no jump at x either, so Δu goes to 0 as well, and if f has a slope at u, the second factor Δy ÷ Δu heads for <em>that</em> slope, f′(u). It is read where the piece lands, at u = g(x), and not at x. So the slope of f(g(x)) is f′(g(x)) · g′(x). In the other notation, dy/dx = dy/du · du/dx.</p>
<h2>Three mistakes</h2>
<p>For y = sin(u) and u = x² at x = 1.5, the first ruler stretches by g′(1.5) = 3. The true slope is cos(2.25) · 3 ≈ −0.62817 · 3 ≈ −1.8845. A pupil who reads cos at x instead of u gets f′(x) · g′(x) = cos(1.5) · 3 ≈ 0.2122. One who forgets the first ruler gets f′(u) alone, cos(2.25) ≈ −0.6282. One who puts the first stretching where the place is needed gets f′(g′(x)) = cos(3) ≈ −0.99. The picture shows which number is a place and which is a stretching: f′ is read at a place on a ruler, and the stretching g′ is how much that ruler pulls a piece.</p>
<h2>The stretching changes along the ruler</h2>
<p>A stretching is not one number for the whole ruler. For sin(x²) the two together are 2x · cos(x²), which is about 0.9689 at x = 0.5, about −1.8845 at x = 1.5 and about 4.9972 at x = 2.5: the piece turns around where the product is negative. A sign counts: where one of the two stretchings is negative, the piece is turned around, and where both are negative it points the same way again, as for 1/cos x at π/3, where the slope is 2√3.</p>
<h2>Where could this picture lie?</h2>
<p>It divides by Δu. For a real step, Δu can be 0 although Δx is not: x² goes from −0.5 to 0.5 and is 0.25 both times, so Δy ÷ Δu is 0 ÷ 0, and the page shows no number for it. The full proof repairs this in one line. Call F the second factor: F = Δy ÷ Δu where Δu is not 0, and F = f′(u) where Δu is 0. Then Δy ÷ Δx = F · (Δu ÷ Δx) is true for every step. Where Δu is 0, Δy is 0 too, so the left side is 0, and the right side is F · 0 = 0. When Δx goes to 0, Δu goes to 0 (g has a slope there, so it cannot jump), and F goes to f′(u). The rule needs a slope of g at x and a slope of f at u. Where g has no slope, such as |x| at 0, or f has none at u, such as √u at 0 or 1/u at 0, the page claims nothing. The repair matters for functions such as x² · sin(1/x) with the value 0 at 0: it is 0 at 0 and at every 1/(nπ), so that Δu is 0 again and again for tiny steps. (Typed as it is, the page finds no value at 0, because 1/0 has none.) See also <a href="#proofs/box" data-module="proofs/box">Growing box</a>, which proves the product rule with a box that grows, and <a href="#calculus" data-module="calculus/">Slope in Calculus</a>, which finds the slope of any function you type.</p>`
