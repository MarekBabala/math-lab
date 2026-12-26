// Motion on a straight road, without a browser: where a car stops, how far it has driven, and what its speed does.
// Position s, velocity v = s′ and acceleration a = v′ are plain functions of the time. A positive velocity is forwards,
// to the right on the road.
import { crosses } from './numeric.mjs'

const { abs, max } = Math,
  real = Number.isFinite

// A time that is a round number within what bisection can tell
const tidy = (x) => (abs(x - Math.round(x * 1e6) / 1e6) < 1e-9 ? Math.round(x * 1e6) / 1e6 + 0 : x)
// The places where f changes its sign, also where it has no value itself, such as a corner of s, where v jumps from −1 to 1.
// A pole is no change of sign: next to it, f is as large as it gets.
function changes(f, from, to, count = 2000) {
  const found = []
  let [x, y] = [from, f(from)]
  for (let i = 1; i <= count; i++) {
    const next = from + ((to - from) * i) / count,
      high = f(next)
    if (real(y) && real(high) && y * high < 0) {
      let [l, r] = [x, next]
      for (let k = 0; k < 60; k++) {
        const m = (l + r) / 2,
          here = f(m)
        if (m <= l || m >= r) break
        if (!real(here) || Math.sign(here) !== Math.sign(y)) r = m
        else l = m
      }
      const ends = [f(l), f(r)].filter(real)
      if (max(0, ...ends.map(abs)) < 10 * (1 + max(abs(y), abs(high)))) found.push(tidy((l + r) / 2))
    }
    // A zero or a hole keeps the side that came before it.
    if (real(high) && high) [x, y] = [next, high]
  }
  return found
}

// A car that changes direction thousands of times cannot be followed, and a fast wave is not seen by a coarse scan: it
// finds fewer turns than there are. So a finer scan has to find about the same number, and not very many. Its step is
// no multiple of the coarse one, because a wave that fools one scan would fool the other in the same way.
export function crowded(vel, from, to) {
  const all = changes(vel, from, to, 11111).length
  return all > 500 || abs(all - changes(vel, from, to).length) > 2
}

// The moments in the open interval where the car is at rest, or changes direction. `turn`: v crosses 0, so the car stops
// and goes the other way. `rest`: v touches 0 and keeps its sign, as for v = (t − 1)² or v = |t − 2|: the car stops for
// a moment and goes on. `corner`: v jumps from one sign to the other, as s = |t − 2| has a corner: no velocity at all,
// but a new direction. Everything is in the order of time.
export function events(vel, from, to) {
  const inside = (x) => x > from + 1e-9 && x < to - 1e-9,
    list = changes(vel, from, to)
      .filter(inside)
      .map((at) => ({ at, kind: crosses(vel, at) ? 'turn' : 'corner' })),
    size = (x) => (real(abs(vel(x))) ? abs(vel(x)) : Infinity),
    xs = Array.from({ length: 201 }, (_, i) => from + ((to - from) * i) / 200),
    low = xs.map(size),
    tiny = 1e-7 * max(1, ...low.filter(real))
  // A touch is a low point of |v| that reaches the axis: a flat bottom, or a point where the graph has a corner.
  for (let i = 1; i < 200; i++) {
    if (low[i] > low[i - 1] || low[i] >= low[i + 1]) continue
    // The lowest point lies between the two neighbors: narrow it down by thirds.
    let [l, r] = [xs[i - 1], xs[i + 1]]
    for (let k = 0; k < 60; k++) {
      const [a, b] = [l + (r - l) / 3, r - (r - l) / 3]
      if (size(a) < size(b)) r = b
      else l = a
    }
    const at = (l + r) / 2
    if (size(at) < tiny && inside(at) && !list.some((e) => abs(e.at - at) < 1e-6))
      list.push({ at: tidy(at), kind: 'rest' })
  }
  return list.toSorted((a, b) => a.at - b.at)
}

// The pieces of the drive between two changes of direction, each with the way that the car goes in it: the signed
// change of position, which is the area under v with its sign.
export function legs(pos, list, from, to) {
  const marks = [from, ...list.filter(({ kind }) => kind !== 'rest').map(({ at }) => at), to]
  return marks.slice(1).map((end, i) => ({ from: marks[i], to: end, d: pos(end) - pos(marks[i]) }))
}

// How far from the start, and how far driven, at the time t. The distance adds up the legs: only a car that
// changes direction drives farther than it is away.
export function figures(pos, parts, from, t) {
  let driven = 0
  for (const { from: a, to: b, d } of parts) {
    if (t >= b) driven += abs(d)
    else if (t > a) driven += abs(pos(t) - pos(a))
  }
  return { displacement: pos(t) - pos(from), distance: driven }
}

// What the speed |v| is doing. Its slope is sign(v)·a, so the car speeds up when v and a have the same sign.
// `rest` is a moment with v = 0, and `steady` one without any change of speed.
export function verdict(v, a, tiny = 1e-9) {
  if (!real(v)) return 'unknown'
  if (abs(v) < tiny) return 'rest'
  if (!real(a)) return 'unknown'
  if (abs(a) < tiny) return 'steady'
  return v * a > 0 ? 'faster' : 'slower'
}

// The direction in words: forwards is to the right.
export const way = (v) => (v > 0 ? 'forwards' : 'backwards')
