// Sphere, third part: any curve that people type, spun around a line, is a solid, and the solid is a stack of coins
// that add up to V = π ∫ (R² − r²) dx. The numbers without a browser are in spin.mjs, the picture in spindraw.js and the
// film "Spin it" in spinfilm.js. This file has the tab: the panel, the questions, the text and the program.
import { marks, words, clamp } from './paper.js'
import { $, layer, measures, formulaBox, put } from './lesson.js'
import { nature } from './numeric.mjs'
import { solids, smooth, sliders, trouble } from './samples.mjs'
import { spin as bank } from './guesses.mjs'
import * as stage from './stage.js'
import { python } from './functions.mjs'
import {
  known,
  begin,
  field,
  typed,
  dial,
  bindDial,
  bindField,
  bindEnds,
  bindLayer,
  touch,
  nice,
  small,
  snapped,
  nextTo,
  guessed,
  guessing,
  rescue,
  pythonNumber,
  rugged,
} from './calculus.js'
import { coins, volumeOf, named } from './spin.mjs'
import {
  model,
  second,
  other,
  lie,
  state,
  film,
  lasts,
  reset,
  useGrips,
  drawSpin as paint,
} from './spindraw.js'
import { drawFilm, caption, halving } from './spinfilm.js'

const { abs, min, max, round, PI } = Math,
  real = Number.isFinite,
  rules = { left: 'Left', mid: 'Midpoint', right: 'Right' },
  low = (n) => [...String(n)].map((d) => '₀₁₂₃₄₅₆₇₈₉'[d]).join('')

// What this tab adds to the state of the lesson: the function and its letters, the ends, the other curve (empty: the
// x-axis), the line that the region spins around, and the layer that draws the curves. The number of coins, the
// rule and the cut are the ones of Volume.
export const start = {
  text: '2 + sin(x)',
  a: 1,
  b: 1,
  c: 1,
  k: 1,
  from: 0,
  to: 5,
  g: '',
  axis: 0,
  curve: true,
  // The place of the example in `solids` that was chosen, or −1: its question stays while a hand changes its numbers.
  shape: 0,
}
// A nobody-has-guessed-yet volume stays a secret, and so does the exact one until the film has shown it. What a guess
// or the film has shown belongs to one pair of curves: another one has its own secret.
const key = (s) => `${s.text}|${s.g}`
let seen = ''

// ── Examples ────────────────────────────────────────────────────────────────
// Every example says everything: the other curve and the line as well, so that one example never keeps the hole of another.
const plain = (list) => list.map(({ name, x0, ...e }) => ({ name, ...e, g: '', axis: 0 })),
  examples = {
    solids: ['Solids', solids],
    smooth: ['Functions', plain(smooth)],
    sliders: ['With sliders', plain(sliders)],
    trouble: ['With a problem', plain(trouble)],
  },
  { name: _, ...first } = solids[0],
  // Which of the solids has an example with these numbers?
  shapeOf = (values) =>
    solids.findIndex((e) => ['text', 'from', 'to', 'g', 'axis'].every((k) => e[k] === values[k]))
// The question with answers to choose from that belongs to the example that was chosen, as long as its curves are
// the ones that are typed. Every other function has the one about the radius, which is true for every curve.
const asks = { x: 'cone', '√(4 − x²)': 'ball', 'sin(x)': 'lemon', 3: 'pipe', '2 + √(1 − x²)': 'donut' },
  asked = (s) => {
    const e = solids[s.shape]
    return (e?.text === s.text && e.g === s.g && bank[asks[e.text]]) || bank.double
  }

// ── Numbers ─────────────────────────────────────────────────────────────────
const counted = (s) => (s.t ? film(s).sum : s.n),
  // The exact volume or a rounded one, with the sign that is true: 32π/5 ≈ 20.11, or ≈ 3.94
  text = (value) => {
    const name = named(value)
    return name
      ? `${name} ≈ ${stage.tidy(value)}`
      : `${stage.same(value) === '=' ? '' : '≈ '}${stage.tidy(value)}`
  },
  // A text that is too long for a cell of the panel: only its name, which is the exact number, or else its rounded value
  brief = (value) => (text(value).length > 14 ? (named(value) ?? `≈ ${stage.tidy(value)}`) : text(value))

// ── The tab ─────────────────────────────────────────────────────────────────
export function openSpin(s) {
  seen = ''
  begin(s, {
    example: { ...first, shape: 0 },
    examples,
    pick: (values) => ({ shape: shapeOf(values) }),
    still: true,
    pair: second,
    more: (s) => [other(s)],
    second: `<div class="function thin" style="color:${words[1]}">${typed('gx', 'g').replace('<input ', '<input placeholder="the x-axis" ')}</div>`,
    look: () => ({
      tools:
        Object.entries(rules)
          .map(([rule, name]) => `<button class="tool" data-rule="${rule}">${name}</button>`)
          .join('') +
        layer('cut', 'Cut open', marks[2], s.cut) +
        layer('curve', 'Curve', marks[2], s.curve),
      tip: 'Drag to turn',
      picture:
        'A glass table with a solid on it that a curve makes when it spins around a line, made of coins. The line is orange, and the curve is purple.',
      insight,
    }),
    panel:
      // The line has the widest field, because its label is the longest.
      () => `<div class="fields" style="grid-auto-columns: minmax(0, 1fr) minmax(0, 1fr) minmax(0, 1.4fr)">${field('from', 'from')}${field('to', 'to')}${field('axis', 'line y =')}</div>
      <div id="numbers" class="stack"><div id="box"></div><div id="measures"></div>
      <dl class="facts"><div><dt>Twice as many coins</dt><dd id="twice"></dd></div></dl></div>
      <div class="params slim">${dial('n', 'Coins n', 1, 100, 1, 1)}</div>`,
    bind,
    film: (s) => ({ name: 'Spin it', end: lasts(s) }),
    adopt: (s) => ({ n: clamp(1, state(s).stack.n, 100) }),
    update,
    tasks,
  })
}
function bind(s) {
  stage.open(s)
  reset()
  $('#state').classList.toggle('steady', true)
  document
    .querySelectorAll('[data-rule]')
    .forEach((b) => (b.onclick = () => touch(s, { rule: b.dataset.rule })))
  for (const id of ['cut', 'curve']) bindLayer(s, id)
  bindEnds(s)
  bindField(
    s,
    'axis',
    () => nice(s.axis),
    (n) => touch(s, { axis: n, own: true }),
  )
  bindDial(
    s,
    'n',
    () => counted(s),
    (n) => {
      if (n < 1 || n !== round(n)) return 'Type a whole number, such as 10.'
      if (n > 200) return 'Up to 200 coins fit on the table.'
      touch(s, { n })
    },
  )
  // Handles at both ends, on the x-axis, and one on the line that the region spins around
  const end = (label, set) =>
    stage.slide(label, marks[0], {
      axis: [1, 0, 0],
      set: (x) => touch(s, { ...set(snapped(s, x)), own: true }),
      step: 0.1,
    })
  useGrips([
    end('Start of the solid', (x) => ({ from: min(x, nextTo(s.to, -1)) })),
    end('End of the solid', (x) => ({ to: max(x, nextTo(s.from, 1)) })),
    stage.slide('Line to spin around', marks[0], {
      axis: [0, 1, 0],
      set: (y) => touch(s, { axis: +clamp(-20, y, 20).toFixed(1), own: true }),
      step: 0.1,
    }),
  ])
}
export const drawSpin = (s) => paint(s, drawFilm)

// How much too high (+) or too low (−) the sum is, with its sign even for a plus. In units of π; the number is the volume.
const error = (x, V) => (abs(x) < 1e-9 * (1 + V) ? '0' : (x > 0 ? '+' : '') + stage.tidy(x))
// Why the sum is too low or too high, from what the area of a slice, R² − r², does: it climbs, falls or bends.
function verdict(s, m, off) {
  if (abs(off) < 1e-9 * (1 + m.best.value)) return 'Exactly right'
  const { rises, falls, up, down } = (m.nature ??= nature(
      (x) => m.at(x).R ** 2 - m.at(x).r ** 2,
      s.from,
      s.to,
    )),
    word = off < 0 ? 'Too low' : 'Too high',
    [way, why] =
      {
        left:
          (rises && [-1, 'the coins grow to the right, and this one is read at its small end']) ||
          (falls && [1, 'the coins shrink to the right, and this one is read at its big end']),
        right:
          (rises && [1, 'the coins grow to the right, and this one is read at its big end']) ||
          (falls && [-1, 'the coins shrink to the right, and this one is read at its small end']),
        mid:
          (up && [-1, 'the area of a cut bends up, so the middle is below it']) ||
          (down && [1, 'the area of a cut bends down, so the middle is above it']),
      }[s.rule] || []
  return way === Math.sign(off)
    ? `${word}: ${why}`
    : `${word}: ${s.rule === 'mid' ? 'the area of a cut bends up and down' : 'the coins grow and shrink along the solid'}`
}
function update(s) {
  const m = model(s),
    mo = state(s, m),
    n = counted(s),
    { list, sum } = coins(m.at, s.from, s.to, n, s.rule),
    V = PI * m.best.value
  if (m.why) {
    put('#box', formulaBox('V ≈ <em>—</em>', 4))
    put('#measures', measures(['Exact', '—', '#211f3c'], ['Error', '—', '#68697f']))
    $('#twice').textContent = '—'
    stage.describe('No solid: the volume does not exist. ' + m.why)
    return { state: m.why, warn: true, tip: '', code: spinCode(s) }
  }
  const name = 'V' + low(n),
    // While the film counts, the sum is not known before the numbers have flown in.
    known = !s.t || s.t >= mo.p.total,
    value = PI * sum,
    // The volume stays secret until somebody has guessed, or the film has shown it, as it does in Volume. A question
    // about the volume itself keeps the sums secret as well.
    secret = guessing(s) && asked(s).secret
  if (guessed(s) || (s.t && s.t >= mo.p.more[0] - 0.2)) seen = key(s)
  const open = seen === key(s) && known,
    hush = secret && !open,
    odd = list.find(({ of }) => !real(of))
  put(
    '#box',
    formulaBox(
      `${name} ${known && !hush && real(value) ? stage.same(value) : '≈'} <em>${known && !hush && real(value) ? stage.tidy(value) : '?'}</em>`,
      name.length + 6,
    ),
  )
  put(
    '#measures',
    measures(
      ['Exact', open ? brief(V) : '?', '#211f3c'],
      ['Error', open && real(value) ? error(value - V, V) : '?', '#68697f'],
    ),
  )
  const way = halving(s, m, n)
  $('#twice').textContent =
    { exact: '—', none: '—', zero: 'no error', same: 'error ÷ 1', bigger: 'error grows' }[way] ??
    `error ÷ ${way}`
  document
    .querySelectorAll('[data-rule]')
    .forEach((b) => b.setAttribute('aria-pressed', b.dataset.rule === s.rule))
  const about = (x) => (stage.same(x) === '=' ? '' : 'about ') + stage.tidy(x)
  stage.describe(
    `A solid that the ${second(s) ? 'region between two curves' : 'curve'} makes when it spins around the line y = ${nice(s.axis)}, made of ${n === 1 ? '1 coin' : n + ' coins'}.` +
      (hush
        ? ' The sum waits for your guess.'
        : known
          ? ` The coins add up to ${real(value) ? about(value) : 'nothing that has a value'}.`
          : ' The film is counting the coins.') +
      (open
        ? ` The exact volume is ${named(V) ? `${named(V)}, which is about ${stage.tidy(V)}` : about(V)}.`
        : '') +
      (lie(m) ? ` The line ${lie(m)}.` : ''),
  )
  return {
    state: s.t
      ? caption(s, m, mo)
      : odd
        ? `${real(m.f(odd.x)) ? 'g' : 'f'} has no value at x = ${nice(odd.x)}. Try another rule or another number of coins`
        : verdict(s, m, value - V),
    warn: !s.t && !!odd,
    tip: 'Drag to turn',
    code: spinCode(s),
  }
}

// ── Questions ───────────────────────────────────────────────────────────────
const same = (f, h) =>
    !!f &&
    [0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9].every((x) => abs(f(x) - h(x)) < 1e-9 * (1 + abs(h(x)))),
  vol = (s) => PI * model(s).best.value,
  // Everything that a coin tells about itself: the numbers of the example
  tasks = [
    {
      ...rescue,
      says: () => 'This volume does not exist. Can you move the ends so that it does?',
      when: (s) => !!model(s).why,
      done: (s) => !model(s).why && 'Now there is a volume between the two ends.',
      solve: (s) => {
        const wide = max(1, Math.ceil(s.to - s.from)),
          found = [1, -1, 2, -2, 3, -3]
            .map((k) => [s.from, s.to].map((x) => +(x + k * wide).toFixed(1)))
            .concat([
              [0, 2],
              [1, 3],
              [0.5, 2],
              [-2, -0.5],
            ])
            .find(([a, b]) => b - a > 0.25 && 'value' in volumeOf(model({ ...s, from: a, to: b }).at, a, b))
        return found ? { from: found[0], to: found[1], own: true } : { ...first, own: true }
      },
    },
    {
      first: true,
      when: (s) => !model(s).why,
      says: (s) => asked(s).says,
      chips: (s) => asked(s).chips,
    },
    {
      when: (s) => !model(s).why,
      says: () =>
        'Type a straight line through the origin and spin it from 0 to 2. What solid is it, and what is its volume?',
      done: (s) => {
        const f = known(s).f,
          R = f(s.to),
          L = s.to
        return (
          s.from === 0 &&
          s.to > 0 &&
          !second(s) &&
          !s.axis &&
          abs(f(0)) < 1e-9 &&
          abs(R) > 1e-9 &&
          nature(f, s.from, s.to).line &&
          !model(s).why &&
          `A cone. Its volume is ${text(vol(s))}, one third of the ${text(PI * R * R * L)} of the can around it.`
        )
      },
      solve: () => ({ text: 'x', from: 0, to: 2, g: '', axis: 0, own: true }),
    },
    {
      when: (s) => !model(s).why,
      says: () => 'Find a function and two ends so that the volume is exactly 8π.',
      done: (s) =>
        !model(s).why &&
        abs(vol(s) - 8 * PI) < 1e-6 &&
        `V = 8π ≈ 25.13. One example is y = √x on [0, 4]: f² = x, and π ∫ x dx from 0 to 4 is 8π.`,
      solve: () => ({ text: '√x', from: 0, to: 4, g: '', axis: 0, own: true }),
    },
    {
      when: (s) => !model(s).why,
      says: () =>
        'The region between y = x and y = x² from 0 to 1 spins around the x-axis. Why is there a hole, and what is the volume?',
      done: (s) =>
        !s.axis &&
        s.from === 0 &&
        s.to === 1 &&
        second(s) &&
        // The solid is the same when the curves change places.
        [
          [known(s).f, known(s, 'g').f],
          [known(s, 'g').f, known(s).f],
        ].some(([outer, inner]) => same(outer, (x) => x) && same(inner, (x) => x * x)) &&
        'A pipe with a changing wall: the outer radius is x and the inner radius is x², so V = π ∫ (x² − x⁴) dx = 2π/15 ≈ 0.419.',
      solve: () => ({ text: 'x', g: 'x²', from: 0, to: 1, axis: 0, own: true }),
    },
    {
      when: (s) => !model(s).why,
      says: () => 'Which function spins into a ball of radius 3? Type it, with the two ends.',
      done: (s) =>
        !s.axis &&
        !second(s) &&
        abs(s.from + s.to) < 1e-9 &&
        abs(abs(known(s).f(0)) - 3) < 1e-9 &&
        abs(vol(s) - 36 * PI) < 0.005 * 36 * PI &&
        'The ball: V = 4/3 π · 3³ = 36π ≈ 113.10.',
      solve: () => ({ text: '√(9 − x²)', from: -3, to: 3, g: '', axis: 0, own: true }),
    },
    {
      when: (s) => !model(s).why,
      says: () =>
        'Spin y = x² from 0 to 2 around the line y = −1 instead of the x-axis. Is the volume bigger or smaller, and what is it?',
      done: (s) =>
        s.axis === -1 &&
        s.from === 0 &&
        s.to === 2 &&
        !second(s) &&
        same(known(s).f, (x) => x * x) &&
        'Bigger: 176π/15 ≈ 36.86 against 32π/5 ≈ 20.11. The outer radius is x² + 1 and the inner radius is 1.',
      solve: () => ({ text: 'x²', from: 0, to: 2, g: '', axis: -1, own: true }),
    },
    {
      when: (s) => !model(s).why,
      says: () => 'With 4 Midpoint coins, is the volume of y = x² from 0 to 2 too low or too high?',
      done: (s) =>
        s.rule === 'mid' &&
        s.n === 4 &&
        s.from === 0 &&
        s.to === 2 &&
        !second(s) &&
        !s.axis &&
        same(known(s).f, (x) => x * x) &&
        !s.t &&
        'Too low: 19.07 against 20.11. R² = x⁴ bends up, so a coin as big as its middle is too small.',
      solve: () => ({ text: 'x²', from: 0, to: 2, g: '', axis: 0, rule: 'mid', n: 4, own: true }),
    },
  ]

// ── Python ──────────────────────────────────────────────────────────────────
// SymPy adds up the washers exactly where one curve is always outside the other and the region does not cross the line,
// and a million thin strips do it everywhere else.
export function spinCode(s) {
  const f = known(s),
    g = second(s) && known(s, 'g'),
    used = [...new Set([...f.used, ...(g ? g.used : [])])],
    shift = { left: 0, mid: 'sp.Rational(1, 2)', right: 1 }[s.rule],
    m = model(s),
    // A region that stays on one side of the line, with the same curve outside, has a formula for the volume.
    clean =
      !m.why &&
      !rugged(f.tree) &&
      !(g && rugged(g.tree)) &&
      { f: '(f - axis)**2 - (g - axis)**2', g: '(g - axis)**2 - (f - axis)**2' }[m.outer]
  // A volume that does not exist has no program, only the reason.
  if (m.why) return `print(${JSON.stringify(m.why)})`
  return `import numpy as np
import sympy as sp

x = sp.symbols("x", real=True)
${used.length ? `${used.join(', ')} = ${used.map((name) => +s[name].toFixed(4)).join(', ')}\n` : ''}f = ${python(f.tree)}   # the curve
g = ${g ? python(g.tree) : '0'}   # the other curve (0 is the x-axis)
axis = ${pythonNumber(s.axis)}   # the region spins around the line y = axis
start, end = ${pythonNumber(s.from)}, ${pythonNumber(s.to)}   # the two ends
n = ${s.n}   # the number of coins
shift = ${shift}   # where a coin has its radius: 0 at its left end, 1/2 in its middle, 1 at its right end

def values(h, t):
    # h(x) as an ordinary number at every place of t
    return np.broadcast_to(np.asarray(sp.lambdify(x, h)(t), dtype=float), np.shape(t))

def radii(t):
    # The distances from the line. If the region crosses it, there is no hole.
    u, w = values(f, t) - axis, values(g, t) - axis
    return np.maximum(abs(u), abs(w)), np.where(u * w < 0, 0, np.minimum(abs(u), abs(w)))

def coins(n):
    dx = (float(end) - float(start)) / n   # the thickness of a coin
    R, r = radii(float(start) + dx * (np.arange(n) + float(shift)))
    # A disc, or a washer if there is a hole: pi * (R**2 - r**2) * thickness
    return np.pi * (R**2 - r**2) * dx

print("coins:", coins(n).round(3), "sum =", coins(n).sum().round(4))
${
  clean
    ? `exact = sp.pi * sp.integrate(sp.expand(${clean}), (x, start, end))   # the integral of the area of a cut
print("exact =", exact, "=", sp.N(exact, 6))`
    : `# A million thin strips, because the region crosses the line, or f has corners or roots
wide = (float(end) - float(start)) / 10**6
R, r = radii(float(start) + wide * (np.arange(10**6) + 0.5))
exact = np.pi * np.sum(R**2 - r**2) * wide
print("about", round(float(exact), 6))`
}
print("error:", round(coins(n).sum() - float(exact), 8) + 0)
# Twice as many coins: the error gets about ${s.rule === 'mid' ? 'four' : 'two'} times smaller for a smooth curve
print("error with", 2 * n, "coins:", round(coins(2 * n).sum() - float(exact), 8) + 0)`
}
const insight = `<h2>Spin a curve, and a solid appears</h2>
<p>Take a region next to a line, and spin it around that line. You get a solid. Cut it into thin slices at a right angle to the line, and every slice is almost a coin, a disc with a radius <span class="math">R</span> and a thickness <span class="math">Δx</span>. Its volume is about <span class="math">π · R² · Δx</span>. Add up the coins and you have a Riemann sum, the same as in Sums, but with <span class="math">π R²</span> in place of the height. When the coins get thinner and thinner, the sum becomes an integral: <span class="math">V = π ∫ R² dx</span>.</p>
<p>Around the x-axis, the radius of a coin is the height of the curve, so <span class="math">V = π ∫ f(x)² dx</span>. That is the disc method of AP Calculus. Everybody stumbles over the same thing here: the radius is squared first, and then added up. It is <span class="math">π ∫ f(x)² dx</span>, and not <span class="math">π (∫ f(x) dx)²</span>.</p>
<p>If the region has a hole, such as the region between two curves <span class="math">f</span> and <span class="math">g</span>, every coin is a <strong>washer</strong>, a disc with a round hole. With the outer radius <span class="math">R</span> and the inner radius <span class="math">r</span>, its area is <span class="math">π R² − π r²</span>, so <span class="math">V = π ∫ (R² − r²) dx</span>. That is the washer method. The second stumbling stone: it is <span class="math">R² − r²</span>, and not <span class="math">(R − r)²</span>. Check the difference with a pipe of your own: the two give different volumes.</p>
<p>Around another line <span class="math">y = k</span>, the radii are the distances from that line: <span class="math">R</span> is the larger of the two distances and <span class="math">r</span> the smaller one. With <span class="math">f</span> outside, that is <span class="math">R = |f(x) − k|</span> and <span class="math">r = |g(x) − k|</span>. That is the third stumbling stone: moving the line changes every distance, and with them the volume. A curve below the line makes the same solid as its mirror image above it, so the picture shows distances. If the region crosses the line, it has no hole, and the radius is the larger distance. This tab spins around a horizontal line. For the y-axis or a line <span class="math">x = c</span>, write x as a function of y and type that: the letter is only a name.</p>
<p>The coins read their radius at the left end, in the middle or at the right end of a strip. For smooth curves, twice as many coins usually make the error about four times smaller with the Midpoint rule, and about half as big with Left and Right, as in Sums. A curve that shoots up without end can have no volume: <span class="math">1/√x</span> has an area from 0 to 1, but its solid has no finite volume. The shell method, which uses cylinders around the y-axis, and surface area are not in the AP course and not on this page.</p>`
