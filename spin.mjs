// The mathematics of the tab "Spin a curve", without a browser. A region between two curves f and g, from a to b, spins
// around the line y = k. A slice of the solid at x is a disc, or a washer if the region has a hole, and its area is
// π (R² − r²): R is the outer radius and r the inner one, both distances from the line.
//
//   Radii    u = f − k and w = g − k. If they have the same sign, R is the larger distance and r the smaller one. If the
//            region crosses the line, it has no hole: r = 0, and R is the larger distance. Without a g, g is the x-axis.
//   Coins    n strips of the same width, each one read at its left end, its middle or its right end. A coin is
//            π (R² − r²) Δx, and `sum` is in units of π, as everywhere in this lesson.
//   Volume   V = π ∫ (R² − r²) dx, by the same machinery as the areas of Sums.
import { area } from './numeric.mjs'
import * as S from './solids.mjs'

const { abs, max, min, round, PI } = Math,
  real = Number.isFinite
export const RULES = ['left', 'mid', 'right']
const share = { left: 0, mid: 0.5, right: 1 }

// ── Radii ───────────────────────────────────────────────────────────────────
// The slice at x: its two radii. Without a value of f or g, there is nothing.
export const radii = (f, g, k) => (x) => {
  const [u, w] = [f(x) - k, g(x) - k]
  if (!(real(u) && real(w))) return { R: NaN, r: NaN }
  const [p, q] = [abs(u), abs(w)]
  return { R: max(p, q), r: u * w < 0 ? 0 : min(p, q) }
}
// R² − r², the area of a slice divided by π
export const height = (at) => (x) => {
  const { R, r } = at(x)
  return R * R - r * r
}
// Does a slice have a hole somewhere?
export const hollow = (at, from, to) =>
  Array.from({ length: 201 }, (_, i) => at(from + ((to - from) * i) / 200)).some(({ r }) => r > 1e-9)

// ── Coins ───────────────────────────────────────────────────────────────────
// A place that rounding has moved off 0 is 0, because 1/x would see the difference.
const origin = (x, wide) => (abs(x) < 1e-12 * abs(wide) ? 0 : x)
// n coins, with every number that the page shows: where each one stands, its two radii, and its volume in units of π.
// `sum` is the volume of all of them, in units of π, and NaN if one of the places has no value.
export function coins(at, from, to, n, rule = 'mid') {
  const total = max(1, min(1000, round(real(n) ? n : 1))),
    thick = (to - from) / total,
    list = Array.from({ length: total }, (_, k) => {
      const a = k ? origin(from + k * thick, thick) : from,
        b = k === total - 1 ? to : origin(from + (k + 1) * thick, thick),
        x = origin(from + (k + (share[rule] ?? 0.5)) * thick, thick),
        { R, r } = at(x)
      return { a, b, x, R, r, thick, of: (R * R - r * r) * thick }
    })
  return { n: total, rule, thick, list, sum: list.reduce((all, { of }) => all + of, 0) }
}

// ── The volume ──────────────────────────────────────────────────────────────
// What the page can find out about V / π: a `value`, or the `gaps` and `poles` that leave no volume.
export const volumeOf = (at, from, to) => area(height(at), from, to)
// Which function has the trouble, when f and g both are in the slice
export function culprit(f, g, from, to, what) {
  const [first, second] = [f, g].map((h) => what(h, from, to).length)
  return first || !second ? 'f' : 'g'
}
// The places f has no value or none that is finite, for a sentence
const places = (list, write) =>
  list.slice(0, 2).map(write).join(' and ') + (list.length > 2 ? ' and other places' : '')
export function problem({ gaps: holes, poles: steep }, name, write) {
  if (holes)
    return `No volume here: ${name} has no value ${places(holes, (gap) => 'from ' + gap.map(write).join(' to '))}.`
  return steep && `No volume here: ${name} shoots up or down without end at x = ${places(steep, write)}.`
}

// A number as a short fraction of π or π², if it is one: 32π/3, 8π, π²/2, 9π². Close is not enough, so the sum of
// the coins never gets here.
export function named(value) {
  for (const [power, symbol] of [
    [1, 'π'],
    [2, 'π²'],
  ]) {
    const x = value / PI ** power
    if (!real(x) || !x) continue
    for (let bottom = 1; bottom <= 120; bottom++) {
      const top = round(x * bottom)
      if (top && abs(x * bottom - top) < 1e-9 * max(1, abs(x * bottom))) {
        const [p, q] = [abs(top), bottom].map((n) => n / gcd(abs(top), bottom))
        return (top < 0 ? '−' : '') + (p === 1 ? '' : p) + symbol + (q > 1 ? '/' + q : '')
      }
    }
  }
  return null
}
const gcd = (a, b) => (b ? gcd(b, a % b) : a)

// ── The picture ─────────────────────────────────────────────────────────────
// The biggest radius that a picture has to show. The radii of a pole are not meant for a picture, so only the
// smaller nine tenths of 401 radii count in that case.
export function extent(at, from, to, tame = false) {
  const sorted = Array.from({ length: 401 }, (_, i) => at(from + ((to - from) * i) / 400).R)
      .filter(real)
      .sort((a, b) => a - b),
    top = sorted.length ? sorted[round((sorted.length - 1) * (tame ? 0.9 : 1))] : 1
  return top > 0 ? top : 1
}
// Where the smooth solid has its steps: 16 equal ones to begin with, and every step whose quarter points are farther
// than `tol` from its chord is split, but never more than `most` steps. So a curve gets its steps where it bends.
export function steps(at, from, to, tol, most = 48) {
  const xs = Array.from({ length: 17 }, (_, i) => from + ((to - from) * i) / 16),
    off = (a, b) => {
      const [p, q] = [a, b].map(at)
      return max(
        ...[0.25, 0.5, 0.75].map((t) => {
          const m = at(a + (b - a) * t)
          return max(abs(m.R - (p.R + (q.R - p.R) * t)), abs(m.r - (p.r + (q.r - p.r) * t))) || 0
        }),
      )
    }
  while (xs.length - 1 < most) {
    let [worst, at] = [tol, -1]
    for (let i = 0; i + 1 < xs.length; i++) {
      const d = off(xs[i], xs[i + 1])
      if (d > worst) [worst, at] = [d, i]
    }
    if (at < 0) break
    xs.splice(at + 1, 0, (xs[at] + xs[at + 1]) / 2)
  }
  return xs
}
// The solid itself as slices that are cones: the surface of the curve that has been turned, to within a pixel. The
// light on every wall comes from the slope of the radius there, so that the steps are not seen. `place` moves the
// world to the left, `y` is where the line stands, and `keep` says which part of the turn is there.
export function solid(
  at,
  xs,
  { place = 0, y = 0, keep = [0, 2 * PI], color = S.VIOLET, alpha = 1, seam = 0 } = {},
) {
  // The slope of the radius, from inside the step: a corner has two normals.
  const normal = (x, way, wide) => {
    const e = way * wide * 1e-3,
      [p, q] = [at(x), at(x + e)],
      slope = real(q.R) && real(p.R) ? (q.R - p.R) / e : 0,
      length = Math.hypot(1, slope)
    return [-slope / length, 1 / length]
  }
  return xs.slice(0, -1).map((x0, i) => {
    const x1 = xs[i + 1],
      [p, q] = [at(x0), at(x1)]
    return S.slice({
      from: x0 - place,
      to: x1 - place,
      at: [y, 0],
      radius: [p.R, q.R].map((R) => (real(R) ? R : 0)),
      hole: [p.r, q.r].map((r) => (real(r) ? r : 0)),
      keep,
      color,
      alpha,
      seam,
      smooth: 1,
      profile: [...normal(x0, 1, x1 - x0), ...normal(x1, -1, x1 - x0)],
    })
  })
}
