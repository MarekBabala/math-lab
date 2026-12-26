// Proofs, the tab Growing box: why x² has the slope 2x, x³ has the slope 3x², and the product rule. A box grows a little, and
// what it gains is a few pieces: the strips, which settle when they are divided by the step h, and a corner, which dies out
// because it holds h twice. The numbers are in box.mjs, the paper in boxdraw.js. This file has the tab: the panel, the hands,
// the questions, the words and the program.
import { marks, words, clamp, view, narrow, handle } from './paper.js'
import { $, formulaBox, measures, facts, put, reopen } from './lesson.js'
import { python } from './functions.mjs'
import { box as bank } from './guesses.mjs'
import { begin, dial, bindDial, touch, known, guessing, small } from './calculus.js'
import { adopt, faster, growth, look } from './box.mjs'
import {
  drawBox,
  useGrips,
  axis as axis_,
  model,
  planOf,
  rows,
  names,
  num,
  plus,
  equal,
  is,
  why,
} from './boxdraw.js'

const { log10 } = Math

export { drawBox }

// What this tab adds to the state of the lesson: the picture (a square, a cube or a product), x and the step h, the two functions of
// the product, the film time at which the picture rests (0 is the picture of the question), whether a hand has moved something,
// and the question that is open.
export const start = {
  kind: 'square',
  x: 3,
  h: 0.1,
  text: 'x²',
  g: 'x',
  a: 1,
  b: 1,
  c: 1,
  k: 1,
  seen: 0,
  hinted: false,
  ask: '',
  t: 0,
  own: false,
}

const [orange, teal] = words,
  bold = (string, color) => `<b style="color:${color}">${string}</b>`

// ── Examples ────────────────────────────────────────────────────────────────
const examples = {
  square: {
    sizes: [
      'Squares',
      [
        { name: 'x = 3, h = 0.1', x: 3, h: 0.1 },
        { name: 'x = 2, h = 0.5', x: 2, h: 0.5 },
        { name: 'x = 1, h = 1', x: 1, h: 1 },
        { name: 'x = 5, h = 0.01', x: 5, h: 0.01 },
      ],
    ],
  },
  cube: {
    sizes: [
      'Cubes',
      [
        { name: 'x = 2, h = 0.1', x: 2, h: 0.1 },
        { name: 'x = 1, h = 0.5', x: 1, h: 0.5 },
        { name: 'x = 3, h = 0.1', x: 3, h: 0.1 },
      ],
    ],
  },
  product: {
    pairs: [
      'Pairs',
      [
        { name: 'x² · x, the cube again', text: 'x²', g: 'x', x: 2, h: 0.1 },
        { name: 'x · x³, which is x⁴', text: 'x', g: 'x³', x: 2, h: 0.1 },
        { name: '√x · (x + 1)', text: '√x', g: 'x + 1', x: 4, h: 0.1 },
        { name: 'x² · cos(x)', text: 'x²', g: 'cos(x)', x: 1, h: 0.1 },
        { name: '1/x · (x + 2), f falls', text: '1/x', g: 'x + 2', x: 1, h: 0.1 },
        { name: 'x · (4 − x), g falls', text: 'x', g: '4 − x', x: 1, h: 0.1 },
        { name: '(x − 3) · x², f is below 0', text: 'x − 3', g: 'x²', x: 1, h: 0.1 },
        { name: '(x + |x − 1|) · x², a corner at 1', text: 'x + |x − 1|', g: 'x²', x: 1, h: 0.1 },
      ],
    ],
  },
}
const { name: _, ...pair } = examples.product.pairs[1][0],
  first = { square: { x: 3, h: 0.1 }, cube: { x: 2, h: 0.1 }, product: pair }

// ── The tab ─────────────────────────────────────────────────────────────────
const pictures = (s) =>
  `<span class="pictures" role="group" aria-label="Picture">${[
    ['square', 'x²', 'Square x²'],
    ['cube', 'x³', 'Cube x³'],
    ['product', 'f · g', 'Product f · g'],
  ]
    .map(
      ([id, name, long]) =>
        `<button class="tool" data-rule="${id}" aria-label="${long}" aria-pressed="${s.kind === id}">${name}</button>`,
    )
    .join('')}</span>`
const pictureOf = {
  square:
    'A square of side x in violet. On its top and right edges a thin ring of width h. The ring falls apart into two orange strips and a small teal corner. A card divides every piece by h and shows bars: the strips stay as long as 2x, the corner bar shrinks to nothing. A round glass shows the corner larger. A line of algebra above the picture says every step.',
  cube: 'A cube in violet, drawn with a little depth. A thin shell of width h on three of its faces falls apart into three orange slabs, three teal bars and a small teal cube. A card divides every piece by h and shows a bar for each: the slabs stay as long as 3x², the others shrink to nothing. A round glass shows the corner larger.',
  product:
    'A box with the sides f of x and g of x in violet. When x grows by h, both sides change: two orange strips and a small teal corner fall apart. A small axis below the box shows x and x plus h, and has an orange point that moves x. A card divides every piece by h and shows a bar for each.',
}
// How far x may go: the paper of a box has its sides, and a product has the small axis from −5 to 5
const limits = { square: [0.5, 5], cube: [0.5, 5], product: [-5, 5] }
export function openBox(s) {
  begin(s, tab(s))
}
function tab(s) {
  const product = s.kind === 'product',
    cube = s.kind === 'cube'
  return {
    example: first[s.kind],
    examples: examples[s.kind],
    plain: product ? undefined : s.kind,
    label: cube ? 'Cube' : 'Square',
    title: product ? undefined : (s) => (cube ? 'x³' : 'x²') + ` = ${num(s.x ** (cube ? 3 : 2), 6)}`,
    pair: product ? () => true : undefined,
    more: product ? (s) => [known(s, 'g').f] : undefined,
    second: product ? `<div class="function" id="with-g" style="color:${words[1]}">${gfield()}</div>` : '',
    still: true,
    stops: (s) => planOf(s).stops,
    look: () => ({
      tools: pictures(s),
      tip: 'Drag the orange point',
      picture: pictureOf[s.kind],
      insight,
    }),
    panel: () =>
      `<div id="numbers" class="boxed"></div>
      <div class="params moves">${dial('x', product ? 'x · Place' : 'x · Side', ...limits[s.kind], 0.1, 0)}${dial('h', 'h · Step', -3, 0, 0.05, 1)}</div>`,
    bind,
    film: (s) => ({ name: 'Grow the box', end: planOf(s).end }),
    update,
    adopt: (s) => adopt(s, planOf(s)),
    // Questions with answers start from the picture of the question, so that the film can show why.
    reveal: (s) => Object.assign(s, { seen: 0 }),
    tasks,
  }
}
const gfield = () =>
  `<label for="gx">g(x) =</label><input id="gx" aria-describedby="oops" autocomplete="off" autocapitalize="off" spellcheck="false">`
// A new picture is a new tab layout, so the lesson opens it again.
function choosePicture(s) {
  document.querySelectorAll('[data-rule]').forEach((button) => {
    button.onclick = () => {
      if (button.dataset.rule === s.kind) return
      touch(s, { kind: button.dataset.rule, seen: 0, ask: '', h: s.h })
      reopen()
      $(`[data-rule="${s.kind}"]`).focus()
    }
  })
}
function bind(s) {
  $('#state').classList.toggle('steady', true)
  choosePicture(s)
  const hand = (change) => {
    holds = true
    touch(s, { ...change, own: true, hinted: true })
    holds = false
  }
  bindDial(
    s,
    'x',
    () => s.x,
    (x) => {
      const [low, high] = limits[s.kind]
      if (x < low || x > high) return `Keep x between ${small(low)} and ${small(high)}.`
      hand({ x: +x.toFixed(2) })
    },
    { text: (x) => num(x, 4) },
  )
  bindDial(
    s,
    'h',
    () => look(s, planOf(s)).h,
    (h) => {
      if (h < 0.001 || h > 1) return 'Keep the step between 0.001 and 1.'
      hand({ h: +h.toPrecision(3) })
    },
    { scale: log10, back: (p) => +(10 ** p).toPrecision(2), text: (h) => small(h, 6) },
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
  // A hand holds the corner. It stands inside the box, and the stem tells which corner it moves. For the product it is the point
  // x on the small axis.
  const [low, high] = limits[s.kind],
    set = (x) => hand({ x: clamp(low, +x.toFixed(1), high) })
  useGrips([
    handle(
      s.kind === 'product' ? 'Place x' : 'Corner of the box',
      marks[0],
      (wx, wy) => {
        if (s.kind !== 'product') return set((wx + wy) / 2 + 26 / view.scale[0])
        const near = clamp(0, (view.sx(wx) - axis_.left) / (axis_.right - axis_.left), 1)
        set(axis_.from + near * (axis_.to - axis_.from))
      },
      // an arrow key moves x by a tenth: the corner is the middle of its two numbers, and the axis has a scale of its own
      () =>
        s.kind === 'product'
          ? (0.1 * (axis_.right - axis_.left)) / (axis_.to - axis_.from) / view.scale[0]
          : 0.2,
    ),
  ])
}

// ── Numbers and words ───────────────────────────────────────────────────────
// The sums of the pieces, for the panel: a row of numbers and the total
function update(s) {
  const p = planOf(s),
    v = look(s, p),
    m = model(s, v.h),
    kinds = names(s)[0],
    none = '—',
    cap = (word) => word[0].toUpperCase() + word.slice(1)
  if (!m.ok) {
    const bad = ['f', 'g'].find((_, i) => !Number.isFinite(m.L[i]) || !Number.isFinite(m.D[i]))
    put(
      '#numbers',
      formulaBox(none, 1) +
        measures(['Strips', none, orange], ['Corner', none, teal]) +
        facts(['Strips ÷ h', none], ['Corner ÷ h', none]),
    )
    return {
      state: `<span>${bad} has no value at x = ${num(s.x, 4)} or at x + h = ${num(s.x + s.h, 4)}, so there is no box.</span>`,
      tip: '',
      warn: true,
      code: boxCode(s),
    }
  }
  const list = rows(m, v.h),
    total = m.list.reduce((t, { area }) => t + area, 0),
    sums = list.map((row) => row.reduce((t, r) => t + r.pc.area, 0)),
    divided = list.map((row) => row.reduce((t, r) => t + r.value, 0)),
    share = (sums.at(-1) / total) * 100,
    line = m.n === 3 ? sums : m.list.map(({ area }) => area),
    // A question that waits for a guess keeps back every number that would answer it, until the film has shown it.
    waiting = guessing(s),
    hold = (text, shown) => (waiting && !shown ? '?' : text),
    // which shrinks by more times is not answered by the pieces, only by the bars
    [pieces, bars] = [v.count > 0.5 || s.ask === 'faster', v.bars > 0.5],
    sum = hold(`${line.map((n, i) => plus(n, i)).join('')} ${equal(total, 5)} ${num(total, 5)}`, pieces)
  put(
    '#numbers',
    formulaBox(sum, sum.length) +
      measures(
        [cap(kinds[0]), hold(num(sums[0], 5), pieces), orange],
        ['Corner', hold(num(sums.at(-1), 5), pieces), teal],
      ) +
      facts(
        ...kinds.map((word, i) => [`${cap(word)} ÷ h`, hold(is(divided[i], 5), bars)]),
        // The panel of a product has a row more for g, and no room for this one.
        ...(m.n === 3 || s.kind === 'product'
          ? []
          : [['Corner share of the growth', hold(`${equal(share, 4)} ${num(share, 4)} %`, bars)]]),
      ),
  )
  return {
    state: caption(s, v, m),
    // The hand of a box is gone while the bars are there, and the tip does not point at it.
    tip:
      waiting && !(pieces && bars)
        ? 'Guess first'
        : (s.kind === 'product' ? narrow() && v.room > 0.25 : v.pale >= 0.5)
          ? 'Move x with the slider'
          : 'Drag the orange point',
    warn: false,
    code: boxCode(s),
  }
}
const say = {
  square: (m) =>
    `A square of side ${bold('x = ' + num(m.L[0], 4), '#5841db')} grows by ${bold('h = ' + num(m.h, 4), teal)}.`,
  cube: (m) =>
    `A cube with the edge ${bold('x = ' + num(m.L[0], 4), '#5841db')} grows by ${bold('h = ' + num(m.h, 4), teal)} on three sides.`,
  product: (m) =>
    `A box ${bold(num(m.L[0], 4) + ' by ' + num(m.L[1], 4), '#5841db')}. When x grows by ${bold('h = ' + num(m.h, 4), teal)}, both sides change.`,
}
function caption(s, v, m) {
  const product = s.kind === 'product',
    slope = { square: '2x', cube: '3x²', product: 'g · f′ + f · g′' }[s.kind],
    [first, ...rest] = names(s)[0],
    last = rest.at(-1),
    one = bold(first, orange),
    // The corner of a square or a box is one small piece, the bars and the corner of a cube are two kinds.
    many = rest.length > 1,
    [fall, go, hold] = many ? ['fall', 'go', 'hold'] : ['falls', 'goes', 'holds'],
    corner = bold(last, teal),
    small_ = many ? `${bold(rest[0], teal)} and the ${corner}` : corner,
    // A box with a side that is 0 has no strips: the corner is all of what it gains.
    flat = product && m.list.every(({ order, area }) => (order === 1 ? area === 0 : area !== 0)),
    lines = {
      split:
        s.kind === 'cube'
          ? `The new volume is three ${one}, three ${bold('bars', teal)} and a ${bold('corner', teal)}.`
          : flat
            ? `The ${one} are 0 here, and the ${bold('corner', teal)} is all of the growth.`
            : `The new area is two ${one} and a ${bold('corner', teal)}.`,
      divide: `Slope is growth per unit of ${bold('h', teal)}, so divide every piece by h. Each one becomes a bar.`,
      shrink: m.slope
        ? `${bold('h', teal)} shrinks. The ${one} ÷ h ${product ? 'settle down' : 'hold still'}. The ${small_} ÷ h ${fall} with h.`
        : `${bold('h', teal)} shrinks. ${why(s)} at x = ${num(s.x, 4)}, so there is no slope, and the bars need not settle.`,
      // (a caption stays in one line on a laptop, so that the drawing does not change its height)
      limit: `The ${one} ÷ h settle on ${bold(slope, orange)}. ${many ? `${bold('Bars', teal)} and ${corner}` : `The ${corner}`} ÷ h ${go} to 0: ${many ? 'they' : 'it'} ${hold} h twice${many ? ' or more' : ''}.`,
      letters: `The same in letters: when h goes to 0, what is left is ${bold(slope, orange)}.`,
    },
    text = !v.scene ? say[s.kind](m) : lines[v.scene]
  return `<span>${text}</span>${v.film || s.seen || guessing(s) ? '' : `<span class="unseen"> ${heard(s, m)}</span>`}`
}
// What people hear who cannot see the picture, at rest
function heard(s, m) {
  const list = rows(m),
    parts = list.map((row, i) => `${names(s)[0][i]} ${row.map((r) => num(r.pc.area, 5)).join(' and ')}`)
  return `The growth has the pieces: ${parts.join(', ')}. Divided by h: ${list
    .map(
      (row, i) =>
        `${names(s)[0][i]} ${num(
          row.reduce((t, r) => t + r.value, 0),
          5,
        )}`,
    )
    .join(', ')}.`
}

// ── Questions ───────────────────────────────────────────────────────────────
// A question starts from the picture of the question, so that nothing is shown before the guess.
// It keeps the step that the film was started from, not the one that the film has come to.
// A hand that holds the picture keeps it, also when its change makes the old question moot and a new one begins.
let holds = false
const asks = (ask, more) => (s) => touch(s, { ask, seen: holds ? s.seen : 0, h: s.h, ...more?.(s) }),
  square = (s) => s.kind === 'square',
  tasks = [
    {
      first: true,
      when: (s) => s.kind === 'product' && !model(s).ok,
      says: () => 'f or g has no value here, so there is no box. Move x to where both have one.',
      start: asks(''),
      done: (s) => model(s).ok && 'Now both sides have a length, and the box can grow.',
      solve: (s) => {
        const at = [1, 2, 3, 4, 0.5, 1.5, 2.5, -1, -2, -3].find((x) => model({ ...s, x, h: s.h }).ok)
        return { x: at ?? 2, own: true }
      },
    },
    {
      first: true,
      when: square,
      says: (s) =>
        `The side of a square goes from ${num(s.x, 4)} to ${num(s.x + s.h, 6)}. How much does its area grow?`,
      chips: (s) => growth(s.x, s.h, (n) => num(n, 4)),
      start: asks('grow'),
    },
    {
      first: true,
      when: (s) => s.kind === 'cube' && s.x === 2,
      says: () => 'A cube has the edge x = 2. What is the slope of its volume x³ there?',
      chips: () => bank.cube,
      start: asks('cube'),
    },
    {
      first: true,
      when: (s) => s.kind === 'product' && s.text === 'x²' && s.g === 'x' && s.x === 2,
      says: () => 'A pupil says (f · g)′ = f′ · g′. For f = x² and g = x at 2, what is (f · g)′?',
      chips: () => bank.rule,
      start: asks('rule'),
    },
    {
      first: true,
      when: (s) => s.kind === 'product' && s.text === 'x' && s.g === 'x³' && s.x === 2,
      says: () => 'x · x³ is x⁴. The box shows its slope at x = 2. What is the slope of x⁴?',
      chips: () => bank.pattern,
      start: asks('pattern'),
    },
    {
      when: square,
      says: () => 'h gets ten times smaller. Which shrinks by more times, the two strips or the corner?',
      chips: (s) => faster(s.x, s.h, (n) => num(n, 4)),
      start: asks('faster'),
    },
    {
      when: (s) => square(s) && s.x !== 4,
      says: () => 'Drag the orange point until the two strips ÷ h make 8. How long is the side x?',
      start: asks(''),
      done: (s) =>
        square(s) && s.x === 4 && !s.t && 'x = 4: each strip ÷ h is x = 4, so the two make 8 = 2x.',
      solve: () => ({ x: 4, own: true }),
    },
    {
      when: (s) => square(s) && s.x === 3,
      says: () => 'At x = 3, make h so small that the corner is under 1 percent of the growth.',
      start: asks(''),
      done: (s) =>
        square(s) &&
        s.x === 3 &&
        s.h / (6 + s.h) < 0.01 &&
        !s.t &&
        `The corner is h ÷ (6 + h) of the growth: at h = ${s.h} it is ${num((s.h / (6 + s.h)) * 100, 3)} %.`,
      solve: () => ({ h: 0.06, own: true }),
    },
    {
      when: (s) => s.kind === 'cube' && s.x !== 3,
      says: () => 'Drag the orange point until the three slabs ÷ h make 27. How long is the edge?',
      start: asks(''),
      done: (s) =>
        s.kind === 'cube' && s.x === 3 && !s.t && 'x = 3: each slab ÷ h is x² = 9, and three make 27 = 3x².',
      solve: () => ({ x: 3, own: true }),
    },
    {
      when: (s) => model(s).ok,
      says: () => 'Drag h down to 0.001. What happens to the corner ÷ h?',
      start: asks(''),
      done: (s) => {
        const m = model(s)
        return (
          m.ok &&
          s.h <= 0.001 &&
          !s.t &&
          `The corner ÷ h is ${num(m.list.at(-1).area / m.h, 4)}: it fell with h. The ${names(s)[0][0]} ÷ h are ${
            s.kind === 'product' ? 'about' : 'still'
          } ${num(
            rows(m)[0].reduce((t, r) => t + r.value, 0),
            4,
          )}.`
        )
      },
      solve: () => ({ h: 0.001, own: true }),
    },
  ]

// ── Python ──────────────────────────────────────────────────────────────────
export function boxCode(s) {
  const known_ = (key) => python(known(s, key).own),
    sides = {
      square: ['x', 'x'],
      cube: ['x', 'x', 'x'],
      product: [known_('text'), known_('g')],
    }[s.kind],
    n = s.kind === 'cube' ? 3 : 2,
    pow = s.kind === 'cube' ? 3 : 2
  if (s.kind !== 'product')
    return `import sympy as sp

x, h = sp.symbols("x h", positive=True)
grown = sp.expand((x + h)**${pow} - x**${pow})   # what the ${s.kind} gains
print("growth:", grown)
${n === 2 ? 'strips, corner = 2*x*h, h**2\nprint("strips + corner:", sp.expand(strips + corner) == grown)' : 'slabs, bars, corner = 3*x**2*h, 3*x*h**2, h**3\nprint("slabs + bars + corner:", sp.expand(slabs + bars + corner) == grown)'}

per_h = sp.expand(grown / h)                     # divide every piece by h
print("divided by h:", per_h)
print("h -> 0:", sp.limit(per_h, h, 0, dir="+-"))
# at x = ${s.x}, with the steps of the film
for step in [1, sp.Rational(1, 10), sp.Rational(1, 100), sp.Rational(1, 1000)]:
    print(step, per_h.subs({x: sp.nsimplify(${s.x}), h: step}))`
  return `import sympy as sp

x, h = sp.symbols("x h", real=True)
f = ${sides[0]}
g = ${sides[1]}
df = f.subs(x, x + h) - f                       # how much f grows
dg = g.subs(x, x + h) - g
grown = (f + df) * (g + dg) - f * g             # what the box gains
pieces = g*df + f*dg + df*dg                    # two strips and a corner
print("the pieces add up:", sp.simplify(grown - pieces) == 0)

x0 = sp.nsimplify(${s.x})
# divide every piece by h, and let h go to 0 from both sides, as a slope does
for name, piece in [("g * df", g*df), ("f * dg", f*dg), ("df * dg (corner)", df*dg)]:
    print(name, "/ h ->", sp.limit((piece / h).subs(x, x0), h, 0, dir="+-"))
slope = sp.limit((grown / h).subs(x, x0), h, 0, dir="+-")
print("slope of f * g at", x0, ":", slope)
print("g * f' + f * g':", (g * sp.diff(f, x) + f * sp.diff(g, x)).subs(x, x0))`
}

// ── Reading ─────────────────────────────────────────────────────────────────
const insight = `<h2>Two strips and a tiny corner</h2>
<p>A square of side x grows a little: its side becomes x + h. The new area is an L around the old square, and it falls apart into three pieces: two strips, each x by h, and a corner h by h. So (x + h)² − x² = xh + xh + h². For x = 3 and h = 0.1 that is 0.3 + 0.3 + 0.01 = 0.61.</p>
<p>The slope asks how much the area grows <em>for each unit of h</em>, so every piece is divided by h. A strip becomes a bar as long as the side, x. The two strips make 2x, and the corner becomes h. Let h shrink, and the strips stay at 2x while the corner goes to 0. That is the slope of x²: it is 2x.</p>
<h2>Why the corner may go</h2>
<p>Not because it is tiny. The strips are tiny too: at h = 0.001, they are only 0.006. The corner is tiny <em>compared with h</em>. It is h · h, so divided by h it is h, which goes to 0. The strips are x · h, and divided by h they are x, which stays. That is the whole difference: the corner has h twice, the strips only once.</p>
<h2>The cube, and the pattern</h2>
<p>A cube grows by three slabs x · x · h, three bars x · h · h, and a small cube h · h · h. Divide by h: the slabs stay at 3x², the bars become 3xh, and the cube becomes h². Both go to 0. So x³ has the slope 3x². The pattern is easy to guess: x² gives 2x and x³ gives 3x², so x⁴ gives 4x³. The product rule below proves it for x · x³.</p>
<h2>The product rule</h2>
<p>A box with the sides f(x) and g(x) grows when x grows by h. The side f becomes f + Δf and g becomes g + Δg, so the box gains a strip g · Δf, a strip f · Δg and a corner Δf · Δg. Divided by h, the strips become g · (Δf ÷ h) and f · (Δg ÷ h), which settle on g · f′ and f · g′. The corner becomes Δf · (Δg ÷ h). Δf = (Δf ÷ h) · h is a number that settles, times h, so Δf goes to 0. Δg ÷ h settles on g′. So the corner ÷ h goes to 0. This works because both f and g have a slope at x. The rule is (f · g)′ = f · g′ + g · f′. It is not f′ · g′: for f = x² and g = x at x = 2 that would be 4 · 1 = 4, but the box says 12.</p>
<h2>Where could this picture lie?</h2>
<p>A side of a box cannot be negative, but the letters do not mind. For a negative side or a side that shrinks, the picture draws a piece with stripes. It counts as negative, as an area below the axis does, and the three pieces still add up to the new area. Where f or g has no slope, such as |x| at 0, the strips need not settle on one number, and the page claims nothing. The rule needs both slopes. See also <a href="#calculus" data-module="calculus/">Slope in Calculus</a>, which finds the slope of x² with two points on a curve, and <a href="#proofs/chain" data-module="proofs/chain">Chain rule</a>, which proves the slope of a function of a function.</p>`
