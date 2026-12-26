// Circle, tab 4, Count π: a small block stands between a wall and a heavy block that slides in. The number of hits is 3, 31,
// 314, 3141 for a mass of 1, 100, 10,000 and 1,000,000 times the small one: the digits of π. The numbers are here: the exact
// count (whole numbers only), the angle α that the proof finds, the places of the blocks at every hit, and the film as a
// function of the time, so that a picture can be stopped, dragged and drawn again at any moment.
//
// The proof in short. Let x be the speed of the small block times √(its mass), and y the same for the big one. The energy is
// (x² + y²)/2, so the point (x, y) stays on a circle. A hit with the wall flips x to −x, a mirror in the y-axis. A hit between
// the blocks keeps the energy and the sum m·v, so it is a mirror in the line along (√m₁, √m₂). The two mirrors meet at the angle
// α = arctan(√(m₁/m₂)), so a hit with the wall and a hit between the blocks turn the point by 2α. The run is over when the
// point is in the thin wedge from 90° − α to 90° at the top, and that gives ⌈π ÷ α⌉ − 1 hits.
import { clamp, ease } from './paper.js'

const { PI, atan, sqrt, cos, sin, ceil, floor, log10, max, min, abs, round } = Math

// The heaviest big block in kg. The small block always has 1 kg.
export const most = 1e6
// The mass buttons, and the 1-2-3-5 steps of the hand: four in every power of ten
export const masses = [1, 100, 10000, 1e6]
export const ladder = Array.from({ length: 25 }, (_, i) => [1, 2, 3, 5][i % 4] * 10 ** floor(i / 4)).filter(
  (m) => m <= most,
)

// ── The exact count ─────────────────────────────────────────────────────────
// A mass is a whole number of grams, and so are all of the calculations: a number of hits never comes from a speed that was
// rounded. `grams` is null for a mass that has more than three decimals or is out of range.
export const grams = (m) => {
  const g = round(m * 1000)
  return m >= 1 && m <= most && abs(g - m * 1000) < 1e-6 * max(1, m) ? g : null
}
// The speeds are a/D and b/D, with the same D for both, which is never needed. A hit between the blocks happens while the small
// block is faster to the right than the big one, and a hit with the wall while the small block goes left.
export function hits(m) {
  const [m1, m2] = [1000n, BigInt(grams(m))]
  let [a, b, n] = [0n, -1n, 0]
  while (n < 5000) {
    if (a > b) [a, b] = [(m1 - m2) * a + 2n * m2 * b, (m2 - m1) * b + 2n * m1 * a]
    else if (a < 0n) a = -a
    else return n
    n++
  }
  throw new Error('no end')
}
// The angle between the two mirrors: tan α = √(m₁ ÷ m₂). The hits are almost π ÷ α.
// For 1 and 3 kg, α is π/4 and π/6 and π ÷ α is 4 and 6: the only masses with a whole number, and exact in the film.
const whole = { 1: 4, 3: 6 }
export const angle = (m) => (whole[m] ? PI / whole[m] : atan(1 / sqrt(m)))
export const half = (m) => whole[m] ?? PI / angle(m)
// The k-th point on the circle of radius 1 (k = 0 is the start, straight down): the even ones go one way around, the odd ones
// the other way, 2α further every second hit.
export const place = (m, k) => {
  const turn = -PI / 2 + (k % 2 ? -1 : 1) * 2 * angle(m) * ceil(k / 2)
  return [cos(turn), sin(turn)]
}
// The place of a point that is between the k-th and the next one, on the straight way (a mirror moves a point along a chord)
export function between(m, J, N) {
  const k = clamp(0, floor(J), N),
    [a, b] = [place(m, k), place(m, min(k + 1, N))],
    f = J - k
  return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]
}
// ── The places of the blocks ────────────────────────────────────────────────
// Lengths along the floor are shares of the width of the floor. The small block is `ws` wide and starts `p0` from the wall.
// The big block is wider the heavier it is. It starts at the right end, and they meet where the small one stands.
export const ws = 0.12,
  p0 = 0.26,
  wide = (m) => ws + 0.045 * log10(m),
  start = (m) => 1 - wide(m) - 0.04
// The speeds after the k-th hit, and the places of the left edge of the small block (p) and of the big block, which is `q`
// of the small block's width further right, at every hit. One unit of length is p0. The distances come from the speeds, and
// the speeds from the formula, so the film has no rounding in its order, and a million times a hit in 0.001 of the way is
// only a short way.
const runs = new Map()
export function run(m) {
  if (runs.has(m)) return runs.get(m)
  const N = hits(m),
    [p, q, u, w] = [0, 1, 2, 3].map(() => new Float64Array(N + 1))
  for (let k = 1; k <= N; k++) {
    const [x, y] = place(m, k)
    u[k] = sqrt(m) * x
    w[k] = y
    if (k === 1) p[1] = q[1] = 1
    // After a hit between the blocks, the small one goes to the wall. After a hit with the wall, the blocks meet again.
    else if (k % 2 === 0) [p[k], q[k]] = [0, q[k - 1] + (w[k - 1] * p[k - 1]) / -u[k - 1]]
    else p[k] = q[k] = p[k - 1] + (u[k - 1] * max(0, q[k - 1] - p[k - 1])) / (u[k - 1] - w[k - 1])
  }
  if (runs.size > 12) runs.clear()
  const result = { N, p, q, u, w, m }
  runs.set(m, result)
  return result
}

// ── The film ────────────────────────────────────────────────────────────────
// How long the hits take. In real time they crowd together in the middle: for 100 kg, six hits in the first 0.85 s of the 31, almost
// all of the rest in the next 0.2 s, and the last one 1.3 s after the one before. So the film gives every hit the same time, and the
// page says so. The blocks go on the straight way between two hits, so their places are true, and so is the order.
export const count = (N) => (N <= 16 ? 0.45 * N : 7.2 + 1.22 * log10(N / 16))
export const ramp = 0.5
// The time of the scenes. After counting, the circle comes, the first hops go slowly one by one, then the rest, then the angle.
export function plan(N, fast = 1) {
  const lead = ramp / 2 + (2.2 - ramp / 2) / fast,
    slot = count(N) / N,
    landed = lead + (N - 1) * slot,
    counted = landed + 1.2,
    slow = min(N, 4),
    // The circle has two sentences: what the point is, and where it starts.
    read = counted + 2.4,
    circle = read + 2.4,
    hops = circle + 1.4 * slow,
    // The rest of the hops: a few seconds, however many there are.
    fill = hops + (N > slow ? clamp(1.5, 0.12 * (N - slow), 4.5) : 0),
    angled = fill + 4,
    end = angled + 4.5
  return {
    lead,
    slot,
    landed,
    counted,
    slow,
    read,
    circle,
    hops,
    fill,
    angled,
    end,
    stops: [lead, counted, circle, hops, fill, angled, end],
  }
}
const hopped = (J) => floor(J) + ease(J - floor(J), 0, 0.5)
// How far the big block has come on its way to the first hit (0 to 1): it is at rest for a moment and gets up to its speed, and
// then it goes on at that speed until it hits.
export const approach = (t, lead) => {
  const speed = 1 / (lead - ramp / 2),
    e = min(t, ramp)
  return clamp(0, (speed * e * e) / (2 * ramp) + speed * max(0, t - ramp), 1)
}
// The speed of the big block in shares of the floor per second. After the last hit, the blocks go on with this speed times their
// own, in shares of the speed that the big block has at the start.
export const speed = (m, lead) => (start(m) - p0 - ws) / (lead - ramp / 2)

// Everything that depends on the time, as numbers, so that the paper can draw it. With nothing running, the picture is the one
// that a hand has made: `s.told` is 0 for the first screen, and 1 for everything that the film has shown. A film begins where
// that picture is, and fades into its first scene.
export function look(s, open = true, t = s.t) {
  const { N } = run(s.m),
    T = plan(N, s.fast),
    first = {
      K: 0,
      approach: 0,
      drift: 0,
      floor: 1,
      ghost: 0,
      split: 0,
      ring: 0,
      J: 0,
      wall: 0,
      slant: 0,
      angle: 0,
      lens: 0,
      hops: 0,
    },
    last = {
      K: N,
      approach: 1,
      drift: 0,
      floor: 0,
      ghost: 1,
      split: 1,
      ring: 1,
      J: N,
      wall: 1,
      slant: 1,
      angle: 1,
      lens: 1,
      hops: N,
    },
    // A question that waits for a guess is shown as if nothing had happened yet.
    seen = +(open && !!s.told),
    rest = seen ? last : first
  if (!t) return { ...rest, film: false, scene: -1, t: 0, k: seen ? N : 0, N, T, seen }
  const e = ease(t, 0, 1.2),
    scene = T.stops.findIndex((stop) => t < stop),
    // The counting: hit k lands at lead + (k − 1) · slot.
    K = t < T.lead ? 0 : min(N, 1 + (t - T.lead) / T.slot),
    local = (from, to) => ease(t, from, to),
    // The hops in the circle, one at a time at first. Each takes 1.4 s: the mirror comes, the point moves, the mirror rests.
    slow = clamp(0, (t - T.circle) / 1.4, T.slow),
    [j, u] = [floor(slow), slow - floor(slow)],
    // When the hops come fast, each one is over in the first half of its time, so that the point rests on the circle.
    J = t < T.hops ? j + ease(u, 0.35, 0.8) : hopped(T.slow + (N - T.slow) * ease(t, T.hops, T.fill)),
    // Of the two mirrors, the one of the hit that is moving comes in and goes out. The other one rests, once it has been there.
    current = ease(u, 0, 0.3) * (1 - ease(u, 0.85, 1)),
    mirrors =
      t < T.hops ? [j % 2 ? current : j >= 2 ? 0.3 : 0, j % 2 ? (j >= 1 ? 0.3 : 0) : current] : [0.3, 0.3],
    now = {
      K,
      approach: approach(t, T.lead),
      drift: max(0, t - T.landed),
      floor: 1 - local(T.counted, T.counted + 1.2),
      ghost: local(T.counted + 1.2, T.counted + 2.2),
      split: local(T.counted + 0.2, T.counted + 1.8),
      ring: local(T.counted + 0.8, T.counted + 2),
      J,
      wall: mirrors[0] + (1 - mirrors[0]) * local(T.fill, T.fill + 0.8),
      slant: mirrors[1] + (1 - mirrors[1]) * local(T.fill, T.fill + 0.8),
      angle: local(T.fill + 0.4, T.fill + 1.6),
      lens: local(T.circle - 0.4, T.circle + 0.3),
      hops: floor(J),
    }
  // What the hand had fades into the first scene. The places of the blocks are not blended: they are where the film begins, and
  // the blocks come in with their own fading.
  const blended = Object.fromEntries(
    Object.entries(now).map(([key, v]) => [
      key,
      ['K', 'approach', 'drift'].includes(key) ? v : rest[key] + (v - rest[key]) * e,
    ]),
  )
  return {
    ...blended,
    film: true,
    scene: scene < 0 ? T.stops.length - 1 : scene,
    t,
    N,
    T,
    k: seen && t < T.lead ? round(N * (1 - e)) : floor(K),
    seen,
  }
}
// Where the two blocks are: the left edge of each, in shares of the floor. Before the first hit, the big one is on its way. Then
// they go from hit to hit on the straight way. After the last hit, both go on with the speed that they have.
export function places(m, fast, v) {
  const r = run(m),
    T = plan(r.N, fast),
    u0 = speed(m, T.lead)
  if (v.K < 1) return [p0, start(m) - v.approach * (start(m) - p0 - ws)]
  const k = min(r.N, floor(v.K)),
    f = k < r.N ? v.K - k : 0,
    at = (a) => (k < r.N ? a[k] + (a[k + 1] - a[k]) * f : a[k]),
    drift = k < r.N ? 0 : v.drift
  return [max(0, p0 * at(r.p) + r.u[k] * u0 * drift), p0 * at(r.q) + ws + r.w[k] * u0 * drift]
}
