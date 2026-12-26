// Algebra, the tab Complete the square, the numbers without a browser. x² + bx is a square with two strips and a missing
// corner, and the corner (b/2)² makes it the square (x + b/2)². The lowest point of the parabola, the roots and the
// quadratic formula all come from that one picture. Everything here is exact, in fractions. The words of the steps and
// the film as a function of time are here too; the paper is in squaredraw.js and the tab in square.js.
import { Fraction } from './equations.mjs'
import { square as bank } from './guesses.mjs'

const { abs, sqrt, floor, max, min } = Math

export const frac = (p, q = 1) => new Fraction(p, q)
// A number that somebody typed or set, as the fraction that it is: 2.5 is 5/2, and 0.33333333333 is 1/3. Noise is nothing.
export function ratio(v) {
  let [p, q, pp, qq, x] = [1n, 0n, 0n, 1n, v]
  for (let i = 0; i < 20 && Number.isFinite(x); i++) {
    const a = floor(x)
    ;[p, q, pp, qq] = [BigInt(a) * p + pp, BigInt(a) * q + qq, p, q]
    if (abs(v - Number(p) / Number(q)) <= 1e-12 * max(1, abs(v))) return frac(p, q)
    if (q > 10000n || x === a) break
    x = 1 / (x - a)
  }
  return null
}
// −5/2 and 3, with a real minus sign
export const say = (f) =>
  (f.negative ? '−' : '') + f.size.top + (f.size.bottom === 1n ? '' : '/' + f.size.bottom)
// A number the way people typed it: 0.5 and 2.5 stay as they are, and a third is a fraction.
const typed = (f) => {
  const v = Number(f)
  return Number.isInteger(v * 1000) ? String(v).replace('-', '−') : `(${say(f)})`
}
export const decimal = (v, digits = 4) => String(+v.toFixed(digits)).replace('-', '−')
// What a field of a number shows: a short decimal as it is, anything else as the fraction that the page uses.
export const field = (n) => {
  const f = ratio(n)
  return Number.isInteger(Number(f) * 100) ? decimal(Number(f), 2) : say(f)
}
const ease = (t, from, to) => {
  const s = to > from ? max(0, min(1, (t - from) / (to - from))) : +(t >= to)
  return s * s * (3 - 2 * s)
}

// √(P/Q) = √(PQ)/Q, and then nothing is left under the root that has a square in it: 13/2 gives √26/2, and 8 gives 2√2.
export function root(m) {
  let n = Number(m.top * m.bottom),
    s = 1
  for (let d = 2; d * d <= n; d++) while (n % (d * d) === 0) [n, s] = [n / (d * d), s * d]
  const k = frac(s, m.bottom)
  return {
    n,
    k,
    value: sqrt(Number(m)),
    text: n === 1 ? say(k) : `${k.top === 1n ? '' : k.top}√${n}${k.bottom === 1n ? '' : '/' + k.bottom}`,
  }
}

// ── The quadratic ───────────────────────────────────────────────────────────
// y = ax² + bx + c = a(x + h)² + k, with h = b/2a, the corner q = h², and the lowest (or highest) point (−h, k). Then y = 0
// means (x + h)² = m, and m has the sign of the discriminant b² − 4ac.
const models = new Map()
export function model({ a, b, c }) {
  const id = [a, b, c].join()
  if (models.has(id)) return models.get(id)
  if (models.size > 50) models.clear()
  const [A, B, C] = [a, b, c].map(ratio),
    m = { A, B, C, line: A.zero }
  if (!m.line) {
    const h = B.over(A.times(frac(2))),
      q = h.times(h)
    Object.assign(m, {
      h,
      // the whole strip, b/a, which is cut in two halves h
      p: h.times(frac(2)),
      q,
      k: C.minus(A.times(q)),
      m: q.minus(C.over(A)),
      D: B.times(B).minus(frac(4).times(A).times(C)),
    })
    m.kind = m.m.negative ? 'none' : m.m.zero ? 'one' : 'two'
    m.r = m.kind === 'none' ? null : root(m.m)
    // Whole or fractional ends: −3 ± 2 is −5 and −1. Otherwise they stay as −3 ± √5.
    const middle = m.h.times(frac(-1))
    m.ends = m.r?.n === 1 ? [middle.minus(m.r.k), middle.plus(m.r.k)] : null
  }
  models.set(id, m)
  return m
}
// The picture of the areas: the strips R and T stand between the sides x and x + h, outside the square for a plus and inside
// it for a minus. A minus needs x ≥ |b/a| for the strips to fit, a plus is free.
export const reach = (h) => (h < 0 ? [-2 * h, -2 * h + 3] : [1.5, 5])
// A new quadratic starts with an x that fits its picture.
export const startSide = (h) => (Number(h) < 0 ? reach(Number(h))[0] + 1 : 2)
// x on the paper is always one of these
export const side = (s, h = model(s).h) => {
  const [low, high] = reach(Number(h ?? 0))
  return min(high, max(low, Math.round(s.side * 2) / 2))
}

// ── The first tab ───────────────────────────────────────────────────────────
// The quadratic that the first tab opens on, and the nearest one that its sliders can hold: quarters, within these ranges.
// This tab takes any number, so the first tab only shows the nearest quadratic. What was typed here stays, until a hand
// in the first tab sets something.
export const home = { a: 1, b: -2, c: -3 }
const sliders = { a: 3, b: 6, c: 8 }
export const quarters = (s) => ({
  ...s,
  ...Object.fromEntries(
    Object.entries(sliders).map(([k, most]) => [k, max(-most, min(most, Math.round(s[k] * 4) / 4)) || 0]),
  ),
})

// ── The words ───────────────────────────────────────────────────────────────
// A line on the slip of paper is a list of [text, what it is]. The colors are in the drawing: x² and c belong to the
// function, b and its strips to the hand that holds them, the corner is teal, the lowest height is orange again.
const plus = (f) => ` ${f.negative ? '−' : '+'} ${say(f.size)}`
const lead = (f, body) => (f.is(1) ? body : f.is(-1) ? '−' + body : typed(f) + body)
export const times = (f) => (f.is(1) ? '' : f.is(-1) ? '−' : typed(f))
// A fraction in front of something has brackets: (5/2)x, because 5/2x reads as 5/(2x).
export const beside = (f, body) => (body && f.size.bottom !== 1n ? `(${say(f)})` : say(f))
// + 6x, or − 5: a term with its sign, and nothing in front of x when the number is 1
const term = (f, body, key, write = (n) => beside(n, body)) => [
  (f.negative ? ' − ' : ' + ') + (f.size.is(1) && body ? '' : write(f.size)) + body,
  key,
]
// 3x, and x for 1x
export const coef = (f) => (f.is(1) ? '' : beside(f, 'x')) + 'x'
// y = x² + 6x + 5, without the terms that are 0. For a = 0 it starts with its first term: y = 6x + 5.
export function polynomial({ A, B, C }) {
  const text =
    (A.zero ? '' : lead(A, 'x²')) +
    (B.zero ? '' : term(B, 'x', 0, typed)[0]) +
    (C.zero ? '' : term(C, '', 0, typed)[0])
  return A.zero ? text.replace(/^ \+ /, '').replace(/^ − /, '−') || '0' : text
}
// a(x + h)², with a in front when it is not 1, and x² when h is 0
export const squared = (m, inner = 'x') =>
  m.h.zero ? `${times(m.A)}${inner}²` : `${times(m.A)}(${inner}${plus(m.h)})²`

export function lines(m) {
  const { A, B, C, h, q, k } = m,
    // x² + 3x + 3x: the strip b/a, cut in two
    halves = [['x²', 'x'], term(h, 'x', 'b'), term(h, 'x', 'b')],
    // a takes the brackets, because the picture is the one of x² + (b/a)x
    outer = (inside) => (A.is(1) ? inside : [[times(A) + '(', 'x'], ...inside, [')', 'x']]),
    constant = C.zero ? [] : [term(C, '', 'c', typed)],
    height = k.zero ? [] : [term(k, '', 'k')],
    left = (list) => [['y = ', 'ink'], ...list],
    plain = h.zero ? 'x' : `x${plus(h)}`,
    { r } = m
  return {
    start: left([[lead(A, 'x²'), 'x'], ...(B.zero ? [] : [term(B, 'x', 'b', typed)]), ...constant]),
    factor: left([
      ...outer([['x²', 'x'], ...(h.zero ? [] : [term(h.times(frac(2)), 'x', 'b')])]),
      ...constant,
    ]),
    cut: left([...outer(halves), ...constant]),
    fill: [...halves, [' + ' + say(q), 'corner'], [' = ', 'ink'], [`(${plain})²`, 'x']],
    out: left([[squared(m), 'x'], term(frac(-1).times(A.times(q)), '', 'corner'), ...constant]),
    low: left([[squared(m), 'x'], ...height]),
    zero: [[squared(m), 'x'], ...height, [' = 0', 'ink']],
    equal: [
      [h.zero ? 'x²' : `(${plain})²`, 'x'],
      [' = ', 'ink'],
      [say(m.m), 'k'],
    ],
    sides:
      m.kind === 'none'
        ? [
            [h.zero ? 'x²' : `(${plain})²`, 'x'],
            [' ≥ 0 > ', 'ink'],
            [say(m.m), 'k'],
          ]
        : [[plain, 'b'], [' = ', 'ink'], m.kind === 'one' ? ['0', 'root'] : ['±' + r.text, 'root']],
    ends:
      m.kind === 'none'
        ? null
        : [
            ['x = ', 'ink'],
            ...(h.zero ? [] : [[say(h.times(frac(-1))), 'b']]),
            ...(m.kind === 'one' ? [] : [[(h.zero ? '±' : ' ± ') + r.text, 'root']]),
          ],
  }
}
// The same steps with letters
export const letters = [
  [
    ['y = ', 'ink'],
    ['ax²', 'x'],
    [' + ', 'ink'],
    ['bx', 'b'],
    [' + ', 'ink'],
    ['c', 'c'],
  ],
  [
    ['y = ', 'ink'],
    ['a(', 'x'],
    ['x²', 'x'],
    [' + ', 'ink'],
    ['(b/a)x', 'b'],
    [')', 'x'],
    [' + ', 'ink'],
    ['c', 'c'],
  ],
  [
    ['y = ', 'ink'],
    ['a(x + ', 'x'],
    ['b/2a', 'b'],
    [')²', 'x'],
    [' − ', 'ink'],
    ['b²/4a', 'corner'],
    [' + ', 'ink'],
    ['c', 'c'],
  ],
  [
    ['y = ', 'ink'],
    ['a(x + ', 'x'],
    ['b/2a', 'b'],
    [')²', 'x'],
    [' − ', 'ink'],
    ['(b² − 4ac)/4a', 'k'],
  ],
]
export const formula = [
  [
    ['a(x + b/2a)²', 'x'],
    [' = ', 'ink'],
    ['(b² − 4ac)/4a', 'k'],
  ],
  [
    ['(x + b/2a)²', 'x'],
    [' = ', 'ink'],
    ['(b² − 4ac)/4a²', 'k'],
  ],
  [
    ['x + b/2a', 'b'],
    [' = ', 'ink'],
    ['± √(b² − 4ac)/2a', 'root'],
  ],
  [
    ['x = ', 'ink'],
    ['(−b ± √(b² − 4ac))/2a', 'root'],
  ],
]

// ── The film ────────────────────────────────────────────────────────────────
// Eight scenes, and "One step" stops at the end of each. A quadratic without b has no strips: its film starts at the
// parabola. One whose a is not 1 needs a moment more to take a out. a = 0 is no square: no film.
const scenes = {
  strip: 2.6,
  cut: 2.4,
  swing: 3.2,
  fill: 3.4,
  out: 6,
  roots: 5.8,
  letters: 4.6,
  formula: 4.2,
}
// The picture of the question dissolves into the first scene in this time.
export const opening = 0.6
export function plan(s) {
  const m = model(s),
    ids = m.line ? [] : m.h.zero ? ['out', 'roots', 'letters', 'formula'] : Object.keys(scenes),
    len = {
      ...scenes,
      strip: scenes.strip + (m.line || m.A.is(1) ? 0 : 1.2),
      roots: m.kind === 'none' ? 4.4 : m.kind === 'one' ? 5 : scenes.roots,
    },
    start = {},
    stops = []
  let at = opening
  for (const id of ids) {
    start[id] = at
    stops.push((at = +(at + len[id]).toFixed(2)))
  }
  return { m, ids, len, start, stops, end: ids.length ? at : 0 }
}
// Where the picture rests when the hand has the film: after the swing, which is the question, or after the last scene
// that the film has shown. `seen` counts all eight scenes. Without a b, the four about the strip and its corner are missing.
const missing = (p) => Object.keys(scenes).length - p.ids.length
const rests = (s, p) => {
  const seen = s.seen - missing(p)
  if (s.seen && seen > 0) return p.stops[min(seen, p.stops.length) - 1]
  return p.start.swing ? p.stops[p.ids.indexOf('swing')] : opening
}
// The scene that this moment belongs to. A stop belongs to the scene that ends there.
export const sceneAt = (p, t) => p.stops.filter((stop) => stop < t - 1e-9).length
// Everything the picture needs at the film time t, each a number from 0 to 1 that says how far it has come
export function frame(p, t) {
  const at = (id, from, to) =>
      id in p.start ? ease(t, p.start[id] + from * p.len[id], p.start[id] + to * p.len[id]) : 0,
    s = p.ids[min(p.ids.length - 1, sceneAt(p, t))]
  return {
    // the strip comes, is cut in two, and one half swings round
    grow: at('strip', 0.1, 0.55),
    cut: at('cut', 0.1, 0.4),
    swing: at('swing', 0.14, 0.82),
    // the corner drops in, and the whole is one square
    fill: at('fill', 0.1, 0.5),
    whole: at('fill', 0.5, 0.85),
    // the parabola comes beside the picture, the corner leaves, and the lowest point falls to its place
    room: at('out', 0, 0.28),
    leave: at('out', 0.28, 0.58),
    fall: at('out', 0.62, 0.95),
    // the picture of the areas steps back when the parabola does the work, and the roots show on the axis
    pale: at('out', 0.5, 0.72),
    reach: at('roots', 0.62, 0.9),
    // the picture speaks in letters from the seventh scene on
    symbols: at('letters', 0, 0.12),
    scene: p.ids.indexOf(s),
  }
}
// What the paper shows: at rest the frame of `rests`, in a film that frame dissolves into the frame of the film time.
export function look(s) {
  const p = plan(s)
  if (!p.end) return { p, film: false, rest: 1, t: 0, home: 0 }
  const home = rests(s, p),
    from = frame(p, home)
  if (!s.t) return { ...from, p, film: false, rest: 1, t: home, home }
  const w = ease(s.t, 0, opening),
    to = frame(p, s.t),
    mixed = Object.fromEntries(Object.keys(to).map((k) => [k, from[k] + (to[k] - from[k]) * w]))
  return { ...mixed, scene: to.scene, p, film: true, rest: 1 - w, t: s.t, home }
}
// What a hand takes over from the film: the scenes that it has shown, so that the picture rests at the end of the last
// one that is over, or the one that is running.
export const adopt = (s) => {
  const p = plan(s)
  return { seen: p.end ? missing(p) + min(p.stops.length, sceneAt(p, s.t) + 1) : 0 }
}
// The line on the slip at this time, and the next one with how far the change has come
export function script(p) {
  const m = p.m,
    all = lines(m),
    at = (id, share) => p.start[id] + share * p.len[id],
    out = []
  const put = (id, share, line) => out.push({ at: at(id, share), line, id })
  if (m.h.zero) {
    put('out', 0, all.start)
  } else {
    put('strip', 0, all.start)
    if (!m.A.is(1)) put('strip', 0.62, all.factor)
    put('cut', 0.12, all.cut)
    put('fill', 0.2, all.fill)
  }
  // The number that leaves the corner lands in the line just as it is written, and then the two heights become one.
  if (!m.h.zero) {
    put('out', 0.32, all.out)
    put('out', 0.7, all.low)
  }
  put('roots', 0, all.zero)
  put('roots', 0.26, all.equal)
  put('roots', 0.52, all.sides)
  if (all.ends) put('roots', 0.76, all.ends)
  letters.forEach((line, i) => put('letters', i * 0.25, line))
  formula.forEach((line, i) => put('formula', i * 0.25, line))
  return out
}

// ── What a guess shows ──────────────────────────────────────────────────────
// Where is the lowest point? The answers are the typical slips: the sign (the bracket says x + 3, so the point is not at +3),
// forgetting to halve b, and taking c, which is a height, for a place.
export function lowest(m) {
  const { h, p, C } = m,
    word = m.A.negative ? 'highest' : 'lowest',
    neg = (f) => f.times(frac(-1)),
    used = [h, neg(h), neg(p)],
    height =
      [C, neg(C), p, frac(2).times(h)].find((f) => !used.some((u) => u.minus(f).zero)) ?? C.plus(frac(1)),
    bracket = `(x${plus(h)})`,
    [x, k] = [say(neg(h)), say(m.k)]
  return [
    [
      h,
      `The bracket ${bracket} is 0 at x = ${x}. A ${h.negative ? 'minus puts the point right of 0, not left' : 'plus puts the point left of 0, not right'}.`,
    ],
    [
      neg(h),
      m.A.negative
        ? `A square is never below 0, but a is negative: y is never above ${k}, and it is ${k} only at x = ${x}.`
        : `A square is never below 0, so y is never below ${k}, and it is ${k} only at x = ${x}.`,
      true,
    ],
    [
      neg(p),
      `${say(neg(p))} is −b${m.A.is(1) ? '' : '/a'}. The strip is cut in two first, so the point is at ${x}.`,
    ],
    [
      height,
      height.minus(C).zero
        ? `${say(C)} is c, a height. A place on the x-axis comes from the bracket ${bracket}, not from c.`
        : `The bracket ${bracket} is not 0 at x = ${say(height)}. The ${word} point is where ${bracket}² is 0.`,
    ],
  ].map(([value, why, right]) => [`x = ${say(value)}`, why, right, Number(value)])
}
// What somebody has chosen, as a number in the drawing: the area of a corner, or the place of the lowest point with the
// words of its answer
export function guessOf(s, i) {
  if (i < 0 || !s.ask) return {}
  if (s.ask === 'corner') return { corner: +bank.corner[i][0] }
  if (s.ask === 'vertex') {
    const [label, , , at] = lowest(model(s))[i]
    return { at, label }
  }
  return {}
}
