// Growth, the films: what the two pictures show at every second. A picture is a pure function of the film time, so it
// can be stopped, dragged and drawn again at any moment. A film begins where the picture rests, and a hand that takes
// it over keeps what the film shows at that moment.
import { clamp, ease } from './paper.js'
import { known, now, guessing } from './calculus.js'
import { geometric } from './growth.mjs'

const { min, max, log } = Math,
  real = Number.isFinite

// ── Chop the year ───────────────────────────────────────────────────────────
// The bank pays more and more often: once, twice, four times, every month, every day. Then the curve that all of them are
// heading for, and the formula of that curve. Every scene has its n. In a scene, the pen starts after `lead` seconds and
// draws for a while, and then the balance flies into its place on the ladder.
// The first question is about $1 at 100%. While nobody has answered it, the ceiling and the fast ways to pay wait.
export const isFirst = (s) => s.money === 1 && s.rate === 1 && s.years === 1
export const locked = (s) => guessing(s) && isFirst(s) && !s.t
export const cuts = [1, 2, 4, 12, 365]
export const lead = 0.2
const intro = 0.6,
  lengths = [3.4, 3.2, 2.7, 2.5, 2.4],
  draws = [1.6, 1.5, 1.3, 1.2, 1],
  ceiling = 3,
  last = 3.4,
  // The start of every scene, and of the curve that they head for
  starts = lengths.reduce((all, long) => [...all, all.at(-1) + long], [intro]),
  total = starts.at(-1) + ceiling + last
export const yearEnd = +total.toFixed(2)
// "One step" goes to the end of a scene
export const yearStops = [...starts.slice(1), starts.at(-1) + ceiling, yearEnd]
// Each piece of the staircase takes this much of the pen's way for its tread, and this much for its riser.
export const tread = 1,
  riser = 0.45
// How far the pen has come in a scene of this many pieces, from 0 to the length of the whole way
export const way = (pieces, pen) => pen * pieces * (tread + riser)

export function yearLook(s) {
  const { t } = s
  if (!t) return { film: false, n: s.pieces, scene: -1 }
  const scene = t < intro ? -1 : starts.findLastIndex((start) => t >= start),
    local = scene < 0 ? t : t - starts[scene],
    v = { film: true, t, scene, local, hush: 1 - ease(t, 0, intro - 0.1) }
  if (scene < 0) return { ...v, n: s.pieces }
  if (scene < cuts.length) {
    const draw = draws[scene]
    return { ...v, n: cuts[scene], pen: clamp(0, (local - lead) / draw, 1), at: lead + draw }
  }
  // After the last cut: the curve is drawn, and then the formula that makes it.
  const over = t - starts.at(-1)
  return over < ceiling
    ? { ...v, scene: 5, n: Infinity, local: over, pen: clamp(0, (over - 0.3) / 1.3, 1), at: 1.6 }
    : { ...v, scene: 6, n: Infinity, local: over - ceiling, pen: 1, at: -10 }
}

// ── Straighten it ───────────────────────────────────────────────────────────
// First the heights are multiplied from dot to dot. Then the tall part of the axis is squeezed until the curve is a
// straight line. Then the slope at 0, and then the line is used: how many steps reach a height, and how lengths add.
// Only a function that grows by one number, and reaches the height within the paper, has the last two. A function with
// heights of 0 or below has no film.
const parts = { arrows: 3, squeeze: 5, slope: 2.6, steps: 3.6, add: 3.4 }
// The height that the film asks for, as a multiple of the start: 3 times (or a third) unless a question says another one,
// and the number of steps that it takes to get there
export function reach(s, { b }) {
  const target = s.aim > 0 && log(s.aim) / log(b) > 0 ? s.aim : b > 1 ? 3 : 1 / 3
  return { target, count: log(target) / log(b) }
}
export function axisPlan(s) {
  const f = now(s),
    seen = Array.from({ length: 7 }, (_, k) => f(k)),
    gap = seen.findIndex((y) => !real(y)),
    usable = gap < 0 && seen.every((y) => y >= 0),
    geo = geometric(f),
    rules = !!geo && geo.b !== 1 && reach(s, geo).count <= 6.3,
    cuts = [0, parts.arrows, parts.squeeze, parts.slope, ...(rules ? [parts.steps, parts.add] : [])]
  let at = 0
  const marks = cuts.map((long) => +(at += long).toFixed(3))
  return {
    geo: rules && geo,
    usable,
    gap,
    zero: usable && seen.includes(0),
    marks,
    end: usable ? +at.toFixed(2) : 0,
  }
}
export const axisStops = (s) => axisPlan(s).marks.slice(1)

// The squeeze at this moment: where it was at rest, and then on its way to 0 in the second scene
export function axisLook(s) {
  const { t, squeeze: rest } = s,
    { marks, geo } = axisPlan(s)
  if (!t) return { film: false, p: rest, scene: -1, late: 1, keep: 1 }
  const scene = max(
      0,
      marks.findLastIndex((start) => t >= start),
    ),
    [from, to] = [marks[1], marks[2]]
  return {
    film: true,
    t,
    scene,
    p: rest * (1 - ease(t, from, to)),
    // The ratios come one by one in the first scene, and the tangent when the line is straight
    tangent: ease(t, to + 0.2, to + 1.2),
    // How many steps reach the height, and then the sum of two lengths. The first one goes away for the second one.
    steps: geo ? ease(t, marks[3], marks[3] + 2.4) : 0,
    add: geo ? ease(t, marks[4], marks[4] + 2) : 0,
    late: geo ? 1 - ease(t, marks[3] - 0.5, marks[3]) : 1,
    keep: geo ? 1 - ease(t, marks[4] - 0.6, marks[4]) : 1,
  }
}
// What a hand takes over from the picture at this moment: the squeeze
export const axisAdopt = (s) => ({ squeeze: +min(1, max(0, axisLook(s).p)).toFixed(2) })

// Does the text say a·b^x, so that two orange points can move the letters a and b?
export const usesAB = (s) => known(s).used.includes('a') && known(s).used.includes('b') && !!geometric(now(s))
