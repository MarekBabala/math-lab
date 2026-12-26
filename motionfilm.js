// Motion, the film: the car, its three graphs, and what every second of "Drive" shows. The model comes first: position,
// velocity and acceleration as plain functions of the time, from what is typed. Then the film, as the time of the
// drive at every moment of the film. A picture is a pure function of the film time, so it can be stopped, dragged and
// drawn again at any moment.
import { clamp, ease } from './paper.js'
import { derive, compile } from './functions.mjs'
import { poles, gaps, gauss, trace } from './numeric.mjs'
import { events, legs, crowded } from './motion.mjs'
import { known, now, settled, stamp, formula, heights, nice } from './calculus.js'

const { abs, max, min } = Math,
  real = Number.isFinite

// ── The model ───────────────────────────────────────────────────────────────
// A slope from the numbers only, while a new function turns up. At a corner, both sides disagree and there is none.
const slope = (f) => (x) => {
  const h = 1e-5 * max(1, abs(x)),
    [l, r] = [(f(x) - f(x - h)) / h, (f(x + h) - f(x)) / h]
  return abs(l - r) < 0.01 * (1 + abs(l)) + 1e-3 ? (l + r) / 2 : NaN
}
// The change of the area under f from the start up to x, added up once in small pieces
function cumulative(f, from, to) {
  const parts = 160,
    step = (to - from) / parts,
    piece = (a, b) => gauss(f, a, b, { good: 1e-10, least: 1, most: 60 }).value,
    list = [0]
  for (let i = 0; i < parts; i++) list.push(list[i] + piece(from + i * step, from + (i + 1) * step))
  return (x) => {
    const i = clamp(0, Math.floor((x - from) / step + 1e-9), parts - 1),
      a = from + i * step
    return abs(x - a) < 1e-12 ? list[i] : list[i] + piece(a, x)
  }
}
// Why no car can drive like this: a time where there is no position, or none that a car can have.
export function problemOf(s) {
  const { f, slope: first } = known(s),
    name = s.typing === 'velocity' ? 'v' : 's',
    time = (xs) =>
      xs
        .slice(0, 2)
        .map((x) => nice(x, 2))
        .join(' and ') + (xs.length > 2 ? ' and other times' : ''),
    lost = []
  for (let x = Math.ceil(s.from * 2) / 2; x <= s.to; x += 0.5) if (!real(f(x))) lost.push(x)
  for (const x of [s.from, s.to]) if (!real(f(x)) && !lost.includes(x)) lost.push(x)
  const empty = gaps(f, s.from, s.to),
    steep = poles(f, s.from, s.to),
    // A car does not jump. A velocity that jumps is fine: the car has the same place before and after.
    [low, high] = heights(f, s.from, s.to),
    jumps =
      s.typing === 'velocity'
        ? []
        : trace(f, s.from, s.to, (s.to - s.from) / 600, high - low).jumps.map(([x]) => x),
    fast = s.typing === 'velocity' ? [] : poles(first, s.from, s.to)
  if (empty.length)
    return `The car cannot be there: ${name}(t) has no value from t = ${empty[0].map((x) => nice(x, 2)).join(' to t = ')}.`
  if (steep.length)
    return `The car cannot be there: ${name}(t) shoots up or down without end at t = ${time(steep)}.`
  if (lost.length)
    return `The car cannot be there: ${name}(t) has no value at t = ${time(lost.toSorted((a, b) => a - b))}.`
  if (jumps.length) return `The car cannot be there: s(t) jumps at t = ${time(jumps)}.`
  if (fast.length)
    return `The car cannot be there: its velocity shoots up or down without end at t = ${time(fast)}.`
  if (crowded(s.typing === 'velocity' ? f : first, s.from, s.to))
    return 'The car changes direction too often to follow. Make the drive shorter.'
  return ''
}

// Everything about the drive that one picture needs, kept while nothing changes. `pos`, `vel` and `acc` are the three
// functions of the time. While a new function turns up, the slopes are the numbers' own, and after that they are exact.
let saved = {}
export function model(s) {
  const id = [stamp(s), s.typing, s.s0].join('|')
  if (saved.id === id) return saved.model
  const all = known(s),
    f = now(s),
    exact = settled(),
    velocity = s.typing === 'velocity',
    first = exact ? all.slope : slope(f),
    second = exact ? (all.second ??= compile(derive(derive(all.own)))) : slope(first)
  let pos = f,
    vel = first,
    acc = second
  if (velocity) {
    // The position is where the car started, plus the area under v. Where the formula of the area is known, it is exact.
    const F = exact && formula(s)
    const added = F ? (x) => F.F(x) - F.F(s.from) : cumulative(f, s.from, s.to)
    pos = (x) => s.s0 + added(x)
    vel = f
    acc = first
  }
  const m = { pos, vel, acc, f, velocity, problem: problemOf(s), list: [], legs: [] }
  // Without a problem, the car's stops, its legs and the ranges of the three lanes. With one, the lanes show what the
  // typed function has.
  if (m.problem) {
    const span = heights(f, s.from, s.to)
    m.span = { pos: span, vel: span, acc: span }
  } else {
    m.list = events(vel, s.from, s.to)
    m.legs = legs(pos, m.list, s.from, s.to)
    m.span = {
      pos: heights(pos, s.from, s.to, { floor: false }),
      vel: heights(vel, s.from, s.to, { tame: true }),
      acc: heights(acc, s.from, s.to, { tame: true }),
    }
  }
  saved = { id, model: m }
  return m
}

// ── The time of the film ────────────────────────────────────────────────────
// The film starts with the curves running back to the start (1 s). Then the car drives: the whole drive takes 7.5 s,
// and the car waits for 0.9 s at each of the first four stops. It ends with the legs, added up (the outro).
export const intro = 1.2,
  wait = 0.9,
  drive = 7.5,
  // The outro: the numbers of the legs fly into a slip, which first says displacement and then distance traveled.
  outro = { clear: 0.5, fly: 0.55, first: 1.9, morph: 3.3, second: 4.1, away: 5.3, end: 5.9 }
// The film as pieces: legs of the drive that begin and end where the car is at rest, and the waits between them.
const plans = new Map()
export function plan(s) {
  const m = model(s),
    key = [stamp(s), s.typing, s.s0].join('|')
  if (plans.has(key)) return plans.get(key)
  if (plans.size > 8) plans.clear()
  const stops = m.problem ? [] : m.list.slice(0, 4),
    marks = [s.from, ...stops.map(({ at }) => at), s.to],
    legsOf = []
  let t = intro
  marks.slice(1).forEach((b, i) => {
    const a = marks[i],
      long = max(0.8, (drive * (b - a)) / (s.to - s.from)),
      leg = { a, b, t0: t, t1: t + long, kind: stops[i]?.kind }
    legsOf.push(leg)
    t += long + (stops[i] ? wait : 0)
  })
  const result = { legs: legsOf, stops, driven: t, end: m.problem ? 0 : +(t + outro.end).toFixed(3) }
  plans.set(key, result)
  return result
}
// The time of the drive at the film time t: the car moves eased within every leg, and stands still at the stops.
export function clock(p, t, s) {
  for (const { a, b, t0, t1 } of p.legs) {
    if (t < t0) return a
    if (t < t1) return a + (b - a) * ease(t, t0, t1)
  }
  return s.to
}
// The film times where "One step" ends: a moment into every wait, when the flag has risen, and the end
export const stops = (s) => [
  ...plan(s)
    .legs.slice(0, -1)
    .map(({ t1 }) => +(t1 + 0.4).toFixed(3)),
  plan(s).end,
]

// Everything that moves, at this moment. `tau` is the time of the drive, `reach` how much of the graphs is drawn, `stop`
// the number of the stop that the car waits at (or −1) and `wait` how long it has waited there, and `out` the seconds
// of the outro (or −1). `running` is false when a hand holds the time.
export function look(s) {
  const { t } = s,
    x0 = clamp(s.from, s.x0, s.to)
  const p = plan(s)
  if (!t || !p.legs.length) return { t, tau: x0, reach: s.to, stop: -1, wait: -1, out: -1, running: false }
  if (t < intro) {
    // The curves run back to the start, and the cursor goes along with them.
    const reach = s.to + (s.from - s.to) * ease(t, 0, intro - 0.2)
    return { t, tau: Math.min(x0, reach), reach, stop: -1, wait: -1, out: -1, running: true }
  }
  const tau = clock(p, t, s),
    stop = p.legs.findIndex(({ t1 }, i) => i < p.legs.length - 1 && t >= t1 && t < t1 + wait)
  return {
    t,
    tau,
    reach: tau,
    stop,
    wait: stop >= 0 ? t - p.legs[stop].t1 : -1,
    out: t >= p.driven ? t - p.driven : -1,
    running: true,
  }
}
// What a hand keeps when it takes the film over: the time of the drive
export const adopted = (s) => +look(s).tau.toFixed(2)
// Where the car has been: one footprint for every thirtieth of the drive, and how much of it is visible
export const prints = (s, tau) =>
  Array.from({ length: 31 }, (_, j) => s.from + ((s.to - s.from) * j) / 30)
    .map((time) => ({ time, alpha: ease(tau - time, 0, (s.to - s.from) / 75) }))
    .filter(({ alpha }) => alpha > 0)
