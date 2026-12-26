// Sphere, third part, the drawing of "Spin a curve". A region between two curves spins around a line, and the solid is
// the sum of its coins. The stage and the plan of the film are the ones of Volume (stage.js, slicing.js). What is new is
// everything that a ball does not have: radii that are distances from any line, washers, and a picture that has to fit
// any curve. Everything here is a pure function of the state and of the film time `s.t`, so that a hand can stop the
// film anywhere. The words and numbers of the film are in spinfilm.js.
import {
  marks,
  words,
  purple,
  ease,
  clamp,
  mix,
  fade,
  narrow,
  text,
  tag,
  arrow,
  calm,
  holding,
  repaint,
  W,
  H,
  margins,
} from './paper.js'
import { known, now, stamp, nice } from './calculus.js'
import * as stage from './stage.js'
import * as S from './solids.mjs'
import { moment, look, reaches, few, LIFT, tint } from './slicing.js'
import { radii, coins, volumeOf, culprit, problem, hollow, extent, steps, solid, named } from './spin.mjs'
import { gaps, poles } from './numeric.mjs'

const { abs, max, min, exp, cos, hypot, PI } = Math,
  TAU = 2 * PI,
  real = Number.isFinite,
  names = { left: 'left', mid: 'middle', right: 'right' },
  // Without a second function, the other curve is the x-axis. One function for all, so that nothing looks changed.
  flat = () => 0

// ── The numbers of this picture ─────────────────────────────────────────────
// Is there a function g? The field is empty when the region reaches down to the x-axis.
export const second = (s) => s.g.trim() !== ''
export const other = (s) => (second(s) ? known(s, 'g').f : flat)
// How the curves lie to the line: does f or g (only a typed g) go below it, does the region cross it, and which curve is
// the outer one, the same one everywhere ('f', 'g', or '' if they swap or the region crosses the line).
function sides(s, f, g, why) {
  if (why) return { below: [false, false], across: false, outer: '' }
  const pairs = Array.from({ length: 201 }, (_, i) => s.from + ((s.to - s.from) * i) / 200).map((x) => [
      f(x) - s.axis,
      g(x) - s.axis,
    ]),
    tiny = 1e-9 * (1 + abs(s.axis)),
    across = pairs.some(([u, w]) => u * w < 0),
    outside = (a, b) => pairs.every((pair) => pair.every(real) && abs(pair[a]) >= abs(pair[b]))
  return {
    below: [0, 1].map((i) => (i === 0 || second(s)) && pairs.some((pair) => pair[i] < -tiny)),
    across,
    outer: across ? '' : outside(0, 1) ? 'f' : outside(1, 0) ? 'g' : '',
  }
}
// What the line does to the curves, which the verdict of the rule does not say: a curve below it counts by its
// distance from it, and a region that it cuts has no hole. It is said next to the handle of the line.
export function lie(m) {
  const names = ['f', 'g'].filter((_, i) => m.below[i]).join(', ')
  return m.across
    ? 'cuts the region: no hole'
    : names && `has ${names} below it: distance${names.length > 1 ? 's count' : ' counts'}`
}
// Everything that one picture needs, kept while nothing changes: f and g as they are now (a new function turns up
// slowly), the two radii, the volume or the reason why there is none, and how big things get.
let kept = {}
export function model(s) {
  const id = [stamp(s), s.g.trim(), s.axis].join('|')
  if (kept.id === id) return kept
  const [f, g] = [now(s), now(s, 1)],
    at = radii(f, g, s.axis),
    best = volumeOf(at, s.from, s.to),
    why = problem(best, culprit(f, g, s.from, s.to, best.gaps ? gaps : poles), (x) => nice(x, 2))
  return (kept = {
    id,
    f,
    g,
    at,
    best,
    why,
    exact: !why && named(PI * best.value),
    // A volume that is not there gets no solid, and its curves only the smaller nine tenths of their radii
    top: extent(at, s.from, s.to, !!why),
    hollow: !why && hollow(at, s.from, s.to),
    ...sides(s, f, g, why),
    steps: null,
  })
}
// The steps of the smooth solid, at most 48, and not more than half a pixel off at 250 pixels
const stepsOf = (s, m) => (m.steps ??= steps(m.at, s.from, s.to, 0.002 * m.top))

// ── Where everything stands ─────────────────────────────────────────────────
// The solid sits in the middle of the glass table, as a ball does, so that the stage can show it: the world is moved
// by `x` to the left and by `y` down, with the lowest point of the solid on the table, and `size` is the radius of a
// ball that would fit as well. A new curve, or other ends, make it glide there. A hand that holds a handle stops
// everything, so that the handle stays under it, and the world goes on when the hand lets go.
let eased = null,
  before = 0,
  loop = 0
export const reset = () => (eased = null)
export function frame(s, m) {
  const half = (s.to - s.from) / 2,
    size = max(m.top, half / 1.4),
    goal = { x: (s.from + s.to) / 2, y: s.axis - m.top + size },
    time = performance.now(),
    part = 1 - exp(-min(time - before, 50) / 70)
  before = time
  if (!eased || (calm.matches && !holding())) eased = goal
  else if (!holding()) {
    const [x, y] = [eased.x + (goal.x - eased.x) * part, eased.y + (goal.y - eased.y) * part],
      near = abs(x - goal.x) < 1e-3 * size && abs(y - goal.y) < 1e-3 * size
    eased = near ? goal : { x, y }
    if (!near) loop ||= requestAnimationFrame(() => ((loop = 0), repaint()))
  }
  return { ...eased, size, half }
}
// The place in the world of a point of the plane
export const world =
  (fr) =>
  (x, y, z = 0) => [x - fr.x, y - fr.y, z]
// The handles of the two ends are 48 pixels wide, and so are the numbers of the ends. A solid that is much higher than
// long has its ends closer than that, so each end steps aside by half of what is missing, in units of the axis. A handle
// measures from an origin that steps with it, and so the numbers still follow the hand.
export function aside(s, w) {
  const [a, b] = [0, 1].map((x) => stage.spot(w(x, 0))),
    unit = hypot(b[0] - a[0], b[1] - a[1])
  return unit ? max(0, 48 - unit * (s.to - s.from)) / 2 / unit : 0
}

// ── The solids ──────────────────────────────────────────────────────────────
// What the stage needs to know: a ball as big as the solid, which is not as long as it is high. The film looks at the
// strips, which stand on the line and are as high as the biggest radius.
// The first coin that the film explains is one that can be seen: a coin without a radius is not a coin, and a speck
// next to the biggest coin (the foot of a steep curve) has no room for its words. The coins before it only fly.
const lead = (s, m) => {
  const radius = coins(m.at, s.from, s.to, few(s), s.rule).list.map(({ R }) => (real(R) ? R : 0))
  return max(
    0,
    radius.findIndex((R) => R >= 0.2 * max(...radius) && R > 0),
  )
}
export function lens(s, m, fr) {
  const wide = { ...s, r: fr.size, ball: '', half: fr.half, up: s.axis - fr.y + 0.5 * m.top },
    // The strips of the film come closer, as far as the paper has room for them and their numbers.
    scale = stage.view(wide, {}).scale,
    room = [(0.8 * W) / ((s.to - s.from) * scale), (H - margins.top - margins.bottom - 150) / (m.top * scale)]
  // The coins that the film explains have room for their numbers above and below only up to a radius of about 100 pixels (the picture is a bit larger than the scale says).
  const first = lead(s, m),
    list = coins(m.at, s.from, s.to, few(s), s.rule).list,
    limit = narrow() ? 62 : 90,
    big = max(0, ...[first, first + 1].map((k) => list[k]?.R ?? 0)) * scale * 0.85
  return { ...wide, flat: clamp(1, min(...room), 2.5) - 1, coin: big > limit ? limit / big : 1 }
}
export const film = (s, m = model(s)) => moment({ ...s, lead: lead(s, m) })
// The film is as long as always, and nothing if there is no volume or a coin cannot be read
export const lasts = (s, m = model(s)) =>
  m.why || !real(coins(m.at, s.from, s.to, few(s), s.rule).sum) ? 0 : film({ ...s, t: 0 }, m).p.end
const rest = (s, m) => ({ ...film({ ...s, t: 0 }, m), stack: { n: s.n, from: s.n, share: 1 } })
export const state = (s, m = model(s)) => (s.t ? film(s, m) : rest(s, m))

// The coins of the solid, n slices around the line, a quarter cut away if the layer says so. A doubling is a share of
// the way from half as many coins: every coin starts with the radius and the color of its parent.
function stack(s, m, fr, { stack: { n, from, share }, spun, pull, smooth, lift, weighing }, alpha = 1) {
  const { rule, cut, from: a, to: b } = s,
    all = S.slices((u) => m.at(u + fr.x).R, a - fr.x, b - fr.x, n, {
      rule: names[rule],
      pull,
      colors: [S.VIOLET],
      smooth,
      alpha,
      hole: (u) => m.at(u + fr.x).r,
      at: [s.axis - fr.y, 0],
    }),
    old = share < 1 ? coins(m.at, a, b, from, rule).list : []
  all.forEach((part, k) => {
    const color = tint(n, k)
    // A quarter of the turn is missing, or none. The strip lies where the quarter ends, and sweeps toward the back.
    part.keep = [TAU - spun(k, n) * (cut ? 1.5 * PI : TAU), TAU]
    if (share < 1) {
      const parent = old[k >> 1]
      part.radius = part.radius.map((now) => parent.R + (now - parent.R) * share)
      part.hole = part.hole.map((now) => parent.r + (now - parent.r) * share)
      part.color = mix(S.rgb(tint(from, k >> 1)), S.rgb(color), share)
    } else part.color = color
  })
  if (weighing && lift) all[weighing.k].at = [s.axis - fr.y + lift * LIFT * m.top, 0]
  return all
}
// The solid itself, cut like the coins
const whole = (s, m, fr) =>
  solid(m.at, stepsOf(s, m), { place: fr.x, y: s.axis - fr.y, keep: s.cut ? [PI / 2, TAU] : [0, TAU] })
export function scene(s, m, fr, mo) {
  if (m.why) return [stage.table(fr.size)]
  // A film that starts with fewer coins than the visitor has fades from their stack into its own.
  const swap = s.t && s.n > mo.m ? ease(s.t, 0, 0.35) : 1,
    yours = { ...mo, stack: { n: s.n, from: s.n, share: 1 } }
  return [
    stage.table(fr.size),
    mo.ball
      ? whole(s, m, fr)
      : swap < 1
        ? [stack(s, m, fr, mo, swap), stack(s, m, fr, yours, 1 - swap)]
        : stack(s, m, fr, mo),
  ]
}

// ── Lines that are not solids ───────────────────────────────────────────────
// The axis comes out of the solid at both ends, and inside it shows where the eye can look into the missing quarter.
const inside = () => stage.eye()[1] > 0 && stage.eye()[2] > 0
// A curve as the distance of f from the line: y = k + |f − k|, which is f itself where f is above the line. Its places
// lie closer together near the ends, where a curve is steepest. Every place knows which way the wall of the solid
// faces there, and if the wall is this curve's (it is the outer one) or the hole's. A place without a value, one that
// is far out, and a jump are not drawn.
function curve(s, m, fr, pick, outer) {
  const N = 160,
    w = world(fr),
    xs = Array.from({ length: N + 1 }, (_, i) => s.from + ((s.to - s.from) * (1 - cos((PI * i) / N))) / 2),
    ys = xs.map((x) => s.axis + abs(pick(x) - s.axis)),
    good = (i) => real(ys[i]) && ys[i] - s.axis <= 4 * m.top && !(i && abs(ys[i] - ys[i - 1]) > 0.25 * m.top)
  return xs.map((x, i) => {
    const [l, r] = [max(i - 1, 0), min(i + 1, N)],
      slope = (ys[r] - ys[l]) / (xs[r] - xs[l])
    return [...w(x, good(i) ? ys[i] : NaN), real(slope) ? -slope : 0, outer(x)]
  })
}
const sees = (p) => real(p[1]) && (p[4] ? stage.eye()[2] > 0 || stage.facing([p[3], 1, 0]) : inside())
// The line that the region spins around, the x-axis if that is another line, and the curves
function lines(s, m, fr, mo) {
  const w = world(fr),
    reach = reaches({ r: m.top, half: fr.half }, mo),
    pad = 0.5 * fr.size,
    middle = (s.from + s.to) / 2,
    at = (x, y) => w(middle + x, y),
    bar = (y, color, width) => {
      stage.trace([at(-reach - pad, y), at(-reach, y)], () => true, color, width)
      stage.trace([at(-reach, y), at(reach, y)], inside, color, width)
    }
  // The x-axis is a line of its own only where the other line is not on top of it, and where it is part of the picture.
  const own = s.axis && abs(s.axis) <= m.top,
    line = own || !s.axis ? 0 : s.axis
  if (own) {
    bar(0, '#aeadc4', 1.6)
    stage.trace([at(reach, s.axis), at(reach + pad, s.axis)], () => true, marks[0], 2.2)
  }
  bar(s.axis, s.axis ? marks[0] : '#aeadc4', s.axis ? 2.2 : 1.6)
  // The arrow with the letter x is on the x-axis, or on the line if the x-axis is far away.
  const [ax, ay] = stage.spot(at(reach + pad, line))
  arrow(stage.spot(at(reach, line)), [ax, ay])
  // The letter stands beyond the tip, where the words of the film are not, and stays on the paper when the coins fly
  // so far apart that the arrow does not.
  text('x', clamp(14, ax + 14, W - 14), clamp(16, ay + 1, H - 16), { size: 20, weight: 800 })
  // The curves lie on the edge of the cut face, and fade while the coins slide apart.
  if (!s.curve && !s.t) return
  const outer = (a, b) => (x) => abs(a(x) - s.axis) >= abs(b(x) - s.axis)
  fade(1 - clamp(0, mo.pull / 0.9, 1), () => {
    stage.trace(curve(s, m, fr, m.f, outer(m.f, m.g)), sees, purple, 3.5)
    if (second(s)) stage.trace(curve(s, m, fr, m.g, outer(m.g, m.f)), sees, marks[1], 3.5)
  })
}

// ── The picture at rest, and the handles ────────────────────────────────────
let grips = null
// Handles: one at each end, on the x-axis, and one at the left end of the line that the region spins around
export function useGrips(list) {
  grips = list
}
export function drawSpin(s, film) {
  const m = model(s),
    fr = frame(s, m),
    mo = state(s, m),
    wide = lens(s, m, fr)
  // The words under the table would lie under the numbers of the film.
  if (!stage.paint(wide, scene(s, m, fr, mo), { ...look(wide, mo), grid: 1 - ease(s.t, 0.3, 0.9) })) return
  lines(s, m, fr, mo)
  // The handles come with the panel, a moment later than the first picture.
  if (!grips) return s.t ? film(s, m, fr, mo) : undefined
  const [lo, hi, rod] = grips,
    w = world(fr)
  if (s.t) return ([lo, hi, rod].forEach((grip) => grip(null)), film(s, m, fr, mo))
  const pad = 0.5 * fr.size,
    apart = aside(s, w)
  // The ends are on the line that the region spins around, where the solid begins and ends.
  lo(s.from, [-fr.x - apart, s.axis - fr.y, 0])
  hi(s.to, [-fr.x + apart, s.axis - fr.y, 0])
  rod(s.axis, [w((s.from + s.to) / 2 - fr.half - pad, 0)[0], -fr.y, 0])
  for (const [x, place] of [
    [s.from, w(s.from - apart, s.axis)],
    [s.to, w(s.to + apart, s.axis)],
  ]) {
    const [px, py] = stage.spot(place)
    tag(nice(x), px, py + 34, words[0])
  }
  // The number of the line is above its handle. At the left edge of the paper there is no room for it on the left,
  // and a tag cannot leave the paper.
  if (s.axis || lie(m)) {
    const [px, py] = stage.spot(w((s.from + s.to) / 2 - fr.half - pad, s.axis))
    tag(
      [s.axis ? 'y = ' + nice(s.axis) : 'x-axis', lie(m)].filter(Boolean).join(' · '),
      px,
      py - 40,
      words[0],
    )
  }
}
