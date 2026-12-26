// Proofs, the tab Growing box, the numbers without a browser. A box grows a little along every side, and what it gains is a few
// pieces: for a square two strips and a corner, for a cube three slabs, three bars and a corner, for a box with the sides f(x)
// and g(x) the strips g·Δf and f·Δg and the corner Δf·Δg. Divided by the step h, the strips settle and the corner dies out,
// because it holds the step twice. The films are pure functions of the time, so that a picture can be stopped, dragged and
// drawn again at any moment.
import { ease } from './paper.js'
import { box as bank } from './guesses.mjs'

const { min } = Math

// ── The pieces ──────────────────────────────────────────────────────────────
// A box with the sides L grows by D along them. It gains one piece for every way to choose at least one side that grows. In
// the piece of the sides in `mask`, those are D long and the others L long. The areas are products of the sides, never
// differences of two large numbers, so that a tiny corner has no noise in it. Strips first, the corner last.
export function pieces(L, D) {
  return Array.from({ length: 2 ** L.length - 1 }, (_, i) => {
    const mask = i + 1,
      grows = L.map((_, k) => (mask >> k) & 1),
      sides = L.map((l, k) => (grows[k] ? D[k] : l))
    return {
      mask,
      order: grows.reduce((a, b) => a + b),
      lo: L.map((l, k) => (grows[k] ? l : 0)),
      hi: L.map((l, k) => (grows[k] ? l + D[k] : l)),
      area: sides.reduce((a, b) => a * b),
    }
  }).sort((a, b) => a.order - b.order || a.mask - b.mask)
}

// ── The film ────────────────────────────────────────────────────────────────
// Five scenes, and "One step" stops at the end of each: the new area falls apart into its pieces, every piece is divided by h
// (a bar for each), h shrinks, the strips settle and the corner is gone, and the same in letters. Where a function has no slope
// there is nothing to settle, so the film ends after h has shrunk and claims nothing.
const lengths = { split: 3.6, divide: 4.4, shrink: 6.6, limit: 3.6, letters: 4.6 }
// The picture of the question dissolves into the first scene in this time, and h falls this far.
export const opening = 0.6,
  closest = 0.001
export function plan(ok = true) {
  const ids = ok ? Object.keys(lengths) : ['split', 'divide', 'shrink'],
    start = {},
    stops = []
  let at = opening
  for (const id of ids) {
    start[id] = at
    stops.push((at = +(at + lengths[id]).toFixed(2)))
  }
  return { ids, start, stops, end: at }
}
// The scene that this moment belongs to. A stop belongs to the scene that ends there.
export const sceneAt = (p, t) => p.stops.filter((stop) => stop < t - 1e-9).length
// Everything the picture needs at the film time t, each a number from 0 to 1 that says how far it has come
export function frame(p, t) {
  const at = (id, from, to) =>
    id in p.start ? ease(t, p.start[id] + from * lengths[id], p.start[id] + to * lengths[id]) : 0
  return {
    // the pieces fall apart, their numbers come, and when the card comes they go back round the box. They keep their colors.
    split: at('split', 0.08, 0.4) * (1 - at('divide', 0, 0.22)),
    named: at('split', 0.04, 0.3),
    count: at('split', 0.4, 0.75),
    // the card with the bars comes, the bars grow, and the box steps back while they work
    room: at('divide', 0.14, 0.34),
    bars: at('divide', 0.4, 0.8),
    pale: at('divide', 0.5, 0.75),
    // how far h has fallen on its way to 0.001, and the glass that shows the corner when it is too small to see
    glide: at('shrink', 0.08, 0.92),
    lens: at('shrink', 0.3, 0.5),
    // where the bars have settled to, in the card
    settle: at('limit', 0.1, 0.5),
    // the picture speaks in letters from the last scene on
    symbols: at('letters', 0, 0.1),
  }
}
// The film starts from the step that people have set, unless that is already too small to be seen.
export const from = (s) => (s.h >= 0.02 ? s.h : 0.1)
// h falls on a scale of powers of ten. It has two digits, so that it is a number to read and the drawing moves less than a pixel
// from one value to the next.
export const stepAt = (s, glide) => +(from(s) * (closest / from(s)) ** glide).toPrecision(2)
// What the paper shows: at rest the frame of `seen`, in a film that frame dissolves into the frame of the film time.
export function look(s, p) {
  const home = frame(p, min(s.seen, p.end)),
    scene = s.seen ? p.ids[min(p.ids.length - 1, sceneAt(p, s.seen))] : ''
  if (!s.t) return { ...home, p, h: s.h, film: false, rest: 1, scene }
  const w = ease(s.t, 0, opening),
    to = frame(p, s.t),
    mixed = Object.fromEntries(Object.keys(to).map((k) => [k, home[k] + (to[k] - home[k]) * w]))
  return {
    ...mixed,
    p,
    h: +(s.h + (stepAt(s, to.glide) - s.h) * w).toPrecision(2),
    film: true,
    rest: 1 - w,
    scene: p.ids[min(p.ids.length - 1, sceneAt(p, s.t))],
  }
}
// What a hand takes over from the film: the moment where the picture rests, and the step that the film has come to.
export const adopt = (s, p) => ({ seen: +s.t.toFixed(2), h: look(s, p).h })

// ── What a guess shows ──────────────────────────────────────────────────────
// What the two bars do, as shares of what they start with: the strips ÷ h and the corner ÷ h. When h gets ten times smaller, the
// strips shrink by more times (then their bar goes to 0), the corner does (right), both by the same number of times (both bars
// stay), or neither shrinks (then both bars grow without end).
const shares = [
  [0, 1],
  [1, 0],
  [1, 1],
  [Infinity, Infinity],
]
// The answers of the question about what shrinks by more times, made from the numbers of the picture: the strips 2xh and the
// corner h², and what they are when h is ten times smaller. The fourth part of an answer is what it says about the two bars.
const names = ['strips', 'corner', 'both the same', 'neither shrinks']
export function faster(x, h, say) {
  const [S, C, S1, C1] = [2 * x * h, h * h, 0.2 * x * h, 0.01 * h * h].map((n) => say(n))
  return [
    `The corner shrinks by more times: for h ÷ 10 the strips go ${S} to ${S1}, the corner ${C} to ${C1}.`,
    `Yes: for h ÷ 10, the strips go ${S} to ${S1}, but the corner ${C} to ${C1}. It holds h twice.`,
    `Ten times less for the strips (${S} to ${S1}), a hundred times less for the corner (${C} to ${C1}).`,
    `Both go to 0 with h: for h ÷ 10, the strips go ${S} to ${S1} and the corner ${C} to ${C1}.`,
  ].map((why, i) => [names[i], why, i === 1, shares[i]])
}
// The answers of the first question, made from the numbers of the picture: the side grows by h, and then what is easy to count
// instead of the growth of the area. The fourth answer is right. Each one is [label, why, right, the area that it counts].
export function growth(x, h, say) {
  const [strip, corner] = [x * h, h * h],
    all = 2 * strip + corner,
    wrong = [
      [h, `The side grows by ${say(h)}, but area is not length: the area grows by ${say(all)}.`],
      [strip, `That is one strip, ${say(x)} · ${say(h)}. A square grows on two sides, and has a corner too.`],
      [2 * strip, `Two strips make ${say(2 * strip)}. The corner ${say(h)} · ${say(h)} is new area too.`],
      [corner, `That is the corner alone, ${say(h)} · ${say(h)}. The two strips are new area too.`],
      [
        (x + h) ** 2,
        `That is the whole new square. The growth is what it gains over ${say(x)}²: ${say(all)}.`,
      ],
    ].filter(([n], i, list) => say(n) !== say(all) && list.findIndex(([m]) => say(m) === say(n)) === i)
  return [
    ...wrong.slice(0, 3),
    [
      all,
      `Yes: two strips ${say(x)} · ${say(h)} and a corner ${say(h)} · ${say(h)} make ${say(all)}, the same as ${say(x + h)}² − ${say(x)}².`,
    ],
  ].map(([n, why], i) => [say(n), why, i === 3, n])
}
// What the chosen answer stands for: an area (the drawing fills the growth with gray up to it), a place on the first bar, or
// shares of the two bars. `label` is the answer as the button says it.
export function guessOf(s, i, say) {
  if (i < 0) return null
  if (s.ask === 'faster') return { shares: shares[i], label: names[i] }
  const [label, , , what] = (s.ask === 'grow' ? growth(s.x, s.h, say) : bank[s.ask])?.[i] ?? []
  return label && (s.ask === 'grow' ? { fill: what, label } : { tick: what, label })
}
