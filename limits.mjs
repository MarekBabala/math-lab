// Where do the heights of a function head to when x comes closer and closer to a place? This page
// finds that with numbers only, for any function that somebody types. When the numbers do not
// tell, it says so.
import { careful, compile, hasX } from './functions.mjs'
import { sizeOf } from './terms.mjs'

const { abs, exp, hypot, log, max, min, sign, sqrt, PI, E } = Math,
  real = Number.isFinite

// ── From one side ───────────────────────────────────────────────────────────
// `g` gives the height at the distance u from the place, for any u above 0, and how far off that
// height can be. Look through windows that are four times closer each time. Each window has a
// lowest and a highest height. That makes two rows of numbers, and a row goes to a number or
// away without end. The result is one of these:
//   number   the heights settle on `value`, which is right up to `off`
//   up, down they grow or fall without end: the lowest ones climb, or the highest ones fall
//   wiggles  they go up and down between `low` and `high`, however close you come
//   none     there are no heights at all, or only here and there
//   unsure   nothing that this page knows
// `least` is the smallest distance that still means something. Two more things are known about the
// function, for what the samples cannot see: `sizes(u)` is the size of its height beyond what a computer
// can hold, and `bottoms` are the parts that make a pole where they are 0.
const closer = 4,
  count = 90,
  wiggles = (low, high) => ({ kind: 'wiggles', low, high })
export function heading(plain, least = 1e-30, { sizes = () => null, bottoms = [] } = {}) {
  let [windows, usual, ended] = [[], Infinity]
  // A part of the function can be too large for the computer while the height is not: 2ˣ at 1,100, and
  // x^100/2^x is 10⁻¹⁴ there. The sizes know such a height, and a height below 10⁻³⁰⁰ is 0.
  const g = (u) => {
    const found = plain(u)
    if (!gone(found)) return found
    // A size is a logarithm, and a logarithm of 10¹⁸ is only known up to ±0.1. So it is a height up to
    // x = 10⁶, where e^(x + 10)/e^x is still e¹⁰.
    const size = u >= 1e-6 && sizes(u)
    if (!size || size.log >= 300) return found
    return [size.log <= -300 ? 0 : size.sign * 10 ** size.log, 1e-10 * 10 ** max(size.log, -300)]
  }
  // Rounding can be all that is left: close to 0, 1 − cos(x) is 0 for a computer. A height that is
  // too large for a computer is no better.
  const blind = ([y, off]) =>
      real(y)
        ? !(off <= 1e-5 * (usual + abs(y)) + 1e-11)
        : abs(y) === Infinity || (off === Infinity && y !== y),
    torn = ({ ys }) => ys.length < 0.9 * count
  for (let far = 0.5; far > least * closer; far /= closer) {
    const next = look(g, far),
      lost = next.all.filter(blind)
    if (windows.length < 4) usual = min(usual, next.usual)
    if (!lost.length) windows.push(next)
    // But a pole that x only passes on the way is very high, and soon it is behind x.
    else if (lost.some(([y]) => abs(y) < 1e9 * (1 + usual)) || look(g, far / closer ** 2).all.some(blind)) {
      ended = next
      break
    } else [windows, usual] = [[], Infinity]
  }
  const near = windows.slice(-8),
    // The computer gave up on a height that is too large or too small for it. A part of the function that is
    // beyond it is no reason: ln(1 + e^x) is only x, however large.
    gaveUp = ended?.all.some((found, i) => gone(found) && !(abs(sizes(ended.us[i])?.log) < 300))
  let poled = false
  const verdict = () => {
    // Only what happens close to the place counts.
    if (near.length < 3) return { kind: 'unsure' }
    if (near.every(({ ys }) => !ys.length)) return { kind: 'none' }
    if (near.some(torn)) return { kind: 'none', torn: true }
    // Poles can hide between the samples. If they are there, in all of the windows closest to the place,
    // the heights are not heading to a number: they run away on one side or on both.
    const poles = near.slice(-3).map((window) => polesIn(window, g, bottoms))
    const [up, down] = ['up', 'down'].map((way) => poles.some((window) => window[way]))
    poled = up || down
    if (poled && !poles.every(({ up, down }) => up || down)) return { kind: 'unsure' }
    const cut = ended?.all.findIndex(blind),
      full = windows.slice(windows.findLastIndex(torn) + 1),
      scale = full[0].usual,
      // How far a height can be off without meaning anything: a billionth of itself, and the rounding.
      judge = (run) =>
        ['low', 'high'].map((end) =>
          trend(
            run.map((window) => window[end]),
            run.map((window) => 1e-9 * (2 * abs(window[end]) + scale) + 4 * window.off),
            run.map((window) => window.far),
          ),
        )
    let [run, [a, b]] = [full, judge(full)]
    // A short run gets one more window, cut where the digits are used up, unless it is leaving already.
    if (full.length < 6 && cut > 20 && ![a, b].some((row) => ['up', 'down'].includes(row?.kind)))
      [a, b] = judge((run = [...full, look(g, ended.far, cut)]))
    const big = 1e6 * (1 + scale)
    // Poles on both sides, in every window: the lowest heights are far below, the highest far above.
    if (run.filter(({ low, high }) => low < -big && high > big).length >= 0.8 * run.length)
      return wiggles(-Infinity, Infinity)
    if (up) b = { kind: 'up' }
    if (down) a = { kind: 'down' }
    if (!a || !b) return { kind: 'unsure' }
    // The highest heights are above the lowest ones, so one row cannot leave without the other.
    if (a.kind === 'up' || b.kind === 'down') return a.kind === b.kind ? { kind: a.kind } : { kind: 'unsure' }
    if (a.kind === 'number' && b.kind === 'number' && abs(a.value - b.value) <= a.off + b.off)
      return settles(g, run, a, b)
    return wiggles(
      a.kind === 'down' ? -Infinity : min(...near.map(({ low }) => low)),
      b.kind === 'up' ? Infinity : max(...near.map(({ high }) => high)),
    )
  }
  let found = verdict()
  // What the computer saw before it ran out of numbers says little: x^100/2^x climbs to 10¹⁷² and then
  // falls to 0. The sizes can tell. Only poles are higher than any size.
  if (gaveUp && !poled) {
    const huge = bySizes(sizes, ended.far, least) || overflow(g, ended, usual)
    if (huge && (huge.kind !== 'number' || found.kind !== 'number')) found = huge
    else if (!['number', 'none'].includes(found.kind)) found = { kind: 'unsure' }
  }
  // A number that holds out to 10⁻³⁰ can still change much farther: x/10³⁰⁰ + 1 is 1 until x = 10³⁰⁰.
  const changes = ({ value, off }) =>
    least <= 1e-30 &&
    [1e-100, 1e-200, 1e-300].some((u) => {
      const [y, wrong] = g(u),
        { low, high } = near.at(-1)
      return (
        abs(y) > 1e-100 &&
        abs(y) < 1e100 &&
        wrong < 1e-9 * (1 + abs(y)) &&
        abs(y - value) > off + 1e-9 * (1 + abs(value)) + max(abs(low - value), abs(high - value))
      )
    })
  return found.kind === 'number' && near.length && changes(found) ? { kind: 'unsure' } : found
}
// ── Poles between the samples ───────────────────────────────────────────────
// Where a bottom of the function is 0, the heights run away: the bottom of a fraction, the cosine in a
// tangent or a secant, the sine in a cosecant or a cotangent, the base of a negative power. Squares and
// the like are opened up, since their base can change its sign.
function bottomsOf(t, found = []) {
  const roots = (u) =>
    u.op === '*'
      ? [...roots(u.a), ...roots(u.b)]
      : u.op === '^' && !hasX(u.b)
        ? roots(u.a)
        : u.op === 'neg' || u.name === 'abs' || u.name === 'cbrt'
          ? roots(u.a)
          : [u]
  if (!t.a) return found
  bottomsOf(t.a, found)
  if (t.b) bottomsOf(t.b, found)
  const wave = (name) => ({ op: 'f', name, a: t.a })
  if (t.op === '/') found.push(...roots(t.b))
  if (t.op === '^' && (hasX(t.b) || t.b.v < 0)) found.push(...roots(t.a))
  if (t.name === 'tan' || t.name === 'sec') found.push(wave('cos'))
  if (t.name === 'csc' || t.name === 'cot') found.push(wave('sin'))
  return found
}
// Do the samples of a window step over a pole? A bottom that changes its sign between two neighbours is 0
// in between. Look at the two numbers of the computer on both sides of the zero: if the top is not 0
// there, the heights are far above everything that the window shows, and they run away to the one side
// or the other. Where the top is 0 as well, the heights stay what they are. `up` and `down` tell which way
// they run away.
function polesIn({ us, usual }, g, bottoms) {
  const found = { up: false, down: false }
  for (const bottom of bottoms) {
    const signs = us.map((u) => sign(bottom(u))),
      flips = us.slice(1).flatMap((_, i) => (signs[i] * signs[i + 1] < 0 ? [i] : []))
    // A few of them are enough, spread over the window.
    for (const i of flips.filter((_, k) => k % Math.ceil(flips.length / 6) === 0)) {
      let [lo, hi] = [us[i + 1], us[i]]
      for (let mid = (lo + hi) / 2; mid !== lo && mid !== hi; mid = (lo + hi) / 2)
        if (sign(bottom(mid)) === signs[i + 1]) lo = mid
        else hi = mid
      for (const [y] of [lo, hi].map(g)) if (abs(y) > 30 * usual) found[y > 0 ? 'up' : 'down'] = true
    }
  }
  return found
}
function look(g, far, n = count + 1) {
  const us = Array.from({ length: n }, (_, i) => far * closer ** (-i / count)),
    all = us.map(g),
    ys = all.map(([y]) => y).filter((y) => y === y),
    sizes = [...ys.filter(real).map(abs)].sort((a, b) => a - b),
    [low, high] = [-1, 1].map((way) => extreme(g, us, all, way))
  return {
    all,
    us,
    ys,
    far,
    low,
    high,
    size: high - low || 0,
    usual: sizes[sizes.length >> 1] ?? 0,
    off: max(0, ...all.map(([y, off]) => (real(y) ? off : 0))),
  }
}
// The highest (way 1) or lowest (way −1) height of a window. The samples only say where the best
// one is. A wave can be much higher between two of them, so look closer there.
function extreme(g, us, all, way) {
  const heights = all.map(([y]) => (y === y ? way * y : -Infinity)),
    top = max(...heights),
    at = heights.indexOf(top),
    hilly = heights.some((y, i) => i > 1 && (y - heights[i - 1]) * (heights[i - 1] - heights[i - 2]) < 0)
  // Rounding makes a flat window look hilly, and a height that only rises or falls has its best at
  // one end. There is nothing to find there.
  if (!hilly || top - min(...heights) <= 8 * all[at][1]) return all[at]?.[0] ?? NaN
  const golden = (sqrt(5) - 1) / 2,
    height = (u) => {
      const [y] = g(u)
      return real(y) ? way * y : -Infinity
    }
  let [lo, hi] = [us[min(at + 1, us.length - 1)], us[max(at - 1, 0)]],
    [c, d] = [hi - golden * (hi - lo), lo + golden * (hi - lo)],
    [yc, yd] = [c, d].map(height),
    best = top,
    calm = 0
  // A hump can be hit in the middle by chance, so the two heights have to agree three times.
  while (hi - lo > 1e-15 * hi && calm < 3) {
    if (yc > yd) {
      ;[hi, d, yd] = [d, c, yc]
      yc = height((c = hi - golden * (hi - lo)))
    } else {
      ;[lo, c, yc] = [c, d, yd]
      yd = height((d = lo + golden * (hi - lo)))
    }
    best = max(best, yc, yd)
    calm = abs(yc - yd) <= 1e-11 * abs(top) + all[at][1] ? calm + 1 : 0
  }
  // A height that falls to a millionth of what the samples saw, or into the rounding, is 0: the
  // wave touches it.
  return abs(best) <= max(1e-6 * abs(top), 4 * all[at][1]) ? 0 : way * best
}
// Sizes are rough where a sum is raised to a huge power: for sizes, (1 + 1/x)^(x²) is 1, but for the
// computer it is eˣ.
const sums = (t) => !!t.a && (['+', '-'].includes(t.op) ? hasX(t) : sums(t.a) || (!!t.b && sums(t.b))),
  calm = (t) =>
    !t.a ||
    (!(t.op === '^' && sums(t.a) && (hasX(t.b) || abs(compile(t.b)(0)) > 1000)) &&
      calm(t.a) &&
      (!t.b || calm(t.b)))
// A height with nothing left of it: ∞, ∞ − ∞, or 0 that came from dividing by ∞
const gone = ([y, off]) => abs(y) === Infinity || (off === Infinity && !(abs(y) > 0))
// What `heading` needs to know about the tree: the sizes of its heights, and its bottoms. `at(u)` is the x
// that belongs to the distance u.
const parts = (tree, at) => ({
  sizes: calm(tree) ? (u) => sizeOf(tree, at(u)) : undefined,
  bottoms: bottomsOf(tree).map((part) => {
    const f = compile(part)
    return (u) => f(at(u))
  }),
})
// Heights that no computer can hold: x^100/2^x climbs to 10¹⁷² and then falls to 0 beyond x = 1,200, where
// the computer has no numbers any more. terms.mjs knows the size of such a height as its sign and the
// logarithm of its size: `sizes(u)` is { sign, log } or null. They are looked at in windows as before, and
// only the end counts: the biggest ones fall below 10⁻³⁰⁰ and keep falling, or even the smallest ones climb
// above 10³⁰⁰ and keep climbing.
function bySizes(sizes, from, least) {
  const rows = []
  for (let far = from; far > least * closer; far /= closer) {
    const all = Array.from({ length: 16 }, (_, i) => sizes(far * closer ** (-i / 16)))
    if (!all.every(Boolean)) break
    const logs = all.map(({ sign, log }) => (sign ? log : -Infinity))
    rows.push({
      low: min(...logs),
      high: max(...logs),
      plus: all.some(({ sign }) => sign > 0),
      minus: all.some(({ sign }) => sign < 0),
    })
  }
  const end = rows.slice(-6),
    last = end.at(-1),
    [plus, minus] = ['plus', 'minus'].map((sign) => end.some((row) => row[sign]))
  if (end.length < 6) return null
  if (
    end.every((row, i) => !i || row.high - end[i - 1].high <= -0.1 || row.high === -Infinity) &&
    last.high <= -300
  )
    return { kind: 'number', value: 0, off: 0 }
  if (plus !== minus && end.every((row, i) => !i || row.low - end[i - 1].low >= 0.1) && last.low >= 300)
    return { kind: plus ? 'up' : 'down' }
  return plus && minus && end.every((row, i) => !i || row.high - end[i - 1].high >= 0.1) && last.high >= 300
    ? wiggles(-Infinity, Infinity)
    : null
}
// A height that is too large for a computer ends the run. If the heights were climbing into it, they
// run away, but only when even the lowest ones do. Waves that were already huge on both sides leave in
// both directions. Anything else says nothing, since x − ln(eˣ + 1) is 0 but eˣ is too large from x = 710 on.
function overflow(g, ended, usual) {
  const at = ended?.all.findIndex(([y]) => abs(y) === Infinity),
    [edge, us] = [ended?.all, ended?.us].map((list) => list?.slice(max(0, at - 10), at)),
    ys = edge?.map(([y]) => y).filter(real) ?? [],
    big = 1e30 * (1 + usual),
    climbs = (way) => ys.every((y, i) => way * y > big && (!i || way * (y - ys[i - 1]) > 0))
  if (!(at > 0) || ys.length < 3) return null
  if (min(...ys) < -big && max(...ys) > big) return wiggles(-Infinity, Infinity)
  if (climbs(1) && extreme(g, us, edge, -1) > big) return { kind: 'up' }
  return climbs(-1) && extreme(g, us, edge, 1) < -big ? { kind: 'down' } : null
}
// Where does a row of heights go? To a number, away without end, back and forth, or nobody can
// tell. `tol` says how far a step can be from 0 without meaning anything. The sizes of the steps
// tell how it goes on: they shrink by a fixed factor every time (1/x), or like a power of the
// number of windows (1/ln(x)), which is much slower. The whole run tells these two apart.
function trend(row, tol, far, again) {
  const steps = row.slice(1).map((y, i) => y - row[i]),
    small = steps.map((s, i) => abs(s) <= max(tol[i], tol[i + 1])),
    last = small.lastIndexOf(false),
    way = sign(steps[last]),
    // After the last big step, the row has settled. Its end is the best value, and how far the calm part
    // still moved is part of what can be off.
    settled = row.slice(last + 1),
    flat = {
      kind: 'number',
      value: last < 0 ? row[tol.indexOf(min(...tol))] : row.at(-1),
      off: 4 * max(...tol.slice(-3)) + (last < 0 ? 0 : max(...settled.map((y) => abs(y - row.at(-1))))),
      from: 0,
    }
  if (steps.length < 3) return null
  if (last < 0) return flat
  // The end of the run, where all steps go the same way
  let from = last
  while (from > 0 && (small[from - 1] || sign(steps[from - 1]) === way)) from--
  flat.from = from
  const used = steps.map((_, i) => i).filter((i) => i >= from && !small[i]),
    sizes = used.map((i) => abs(steps[i])),
    // The steps after the last one that means something can still add up.
    slack = tol.slice(last + 1).reduce((sum, n) => sum + n, 0),
    // Where in the run a step lies, counted in windows
    at = (i) => -(log(far[i]) + log(far[i + 1])) / (2 * log(closer)),
    points = used.slice(used.length < 9 ? 0 : (used.length / 3) | 0),
    law =
      used.length > 2 &&
      laws(
        points.map(at),
        points.map((i) => log(abs(steps[i]))),
      ),
    tail = law?.slow
      ? (exp(law.intercept) * (at(last) + 0.5) ** (law.slope + 1)) / -(law.slope + 1)
      : law && exp(law.intercept + law.slope * (at(last) + 1)) / (1 - exp(law.slope))
  let found = null
  // How fast the last steps shrink
  const last4 = sizes.slice(-4),
    shrink = max(0.27, ...last4.slice(1).map((size, i) => size / last4[i]))
  if (used.length > 2 && shrink <= 0.3) {
    // At least three times smaller every time (1/x is four times): what is left is less than half of
    // the last step.
    const rest = (abs(steps.at(-1)) * shrink) / (1 - shrink)
    found = { kind: 'number', value: row[last + 1] + (way * rest) / 2, off: rest / 2 + slack, from }
  } else if (law?.say === 'go') found = { kind: way > 0 ? 'up' : 'down' }
  else if (law)
    found = {
      kind: 'number',
      value: row[last + 1] + way * tail,
      off: (law.slow ? 0.5 : 0.05) * tail + slack,
      slow: law.slow,
      from,
    }
  // 1/ln(x) comes closer to 0 so slowly that it never seems to settle. But 1 over it has no end. The
  // same goes for 10 + 1/ln(x), when the guess of the steps that are left points to 10.
  const end = row.slice(from),
    near = found
      ? [0, Math.round(found.value * 2) / 2].filter((c) => abs(c - found.value) <= 0.2 * found.off)
      : [0]
  for (const c of again || (found && !found.slow) ? [] : near) {
    const rest = end.map((y) => y - c),
      back =
        rest.every((y) => y * rest.at(-1) > 0) &&
        trend(
          rest.map((y) => 1 / y),
          tol.slice(from).map((n, i) => n / rest[i] ** 2),
          far.slice(from),
          true,
        )
    if (back?.kind === 'up' || back?.kind === 'down') return { kind: 'number', value: c, off: 0, slow: true }
  }
  if (found) return found
  // The steps are gone, or they die out so fast that nothing is left.
  const dying = steps.slice(last).map(abs)
  if (
    steps.length - 1 - last >= 3 ||
    (dying.length > 1 && dying.every((s, i) => !i || s <= 0.25 * dying[i - 1]))
  )
    return flat
  if (used.length >= 4) return null
  // Waves that go on in the same way
  const third = Math.ceil(steps.length / 3),
    turns = steps.slice(-third).filter((s, i) => !small[small.length - third + i]),
    range = (part) => max(...part) - min(...part)
  return turns.some((s) => s > 0) &&
    turns.some((s) => s < 0) &&
    range(row.slice(-third)) >= 0.8 * range(row.slice(-2 * third, -third))
    ? { kind: 'restless' }
    : null
}
// How the sizes of the steps (their logarithms `size`) go with the number of windows `t`. A law says
// `go` (no end), `end`, or nothing. The same law has to hold in both halves of the run, and two laws
// that fit about as well have to agree on an end.
function laws(t, size) {
  const half = t.length >> 1,
    fit = (x, floor) => {
      const [all, early, late] = [
        [0, t.length],
        [0, half],
        [half, t.length],
      ].map(([from, to]) => line(t.slice(from, to).map(x), size.slice(from, to)))
      const steady =
        abs(early.slope - late.slope) <= 3 * hypot(early.se, late.se) + 0.15 * abs(all.slope) + floor
      return { ...all, steady: t.length < 6 || steady }
    },
    [geometric, power] = [fit((n) => n, 1e-6), fit(log, 0.1)],
    [best, other] = [
      {
        ...geometric,
        say:
          // The steps must shrink by half within the run, or an end that is far beyond it is a guess.
          geometric.slope < -max(3 * geometric.se, 1e-9, t.length < 5 ? 1 : 0, 0.7 / t.length)
            ? 'end'
            : (t.length >= 6 && geometric.slope + 3 * geometric.se >= 0) ||
                geometric.slope - 3 * geometric.se >= 0.4
              ? 'go'
              : false,
      },
      {
        ...power,
        say:
          // Steps like n⁹⁹ come from a function that is about to turn: ln(x)^100/x^0.01 only seems to climb.
          t.length >= 8 &&
          abs(power.slope) <= 8 &&
          (-power.slope - 3 * power.se >= 1.8 ? 'end' : -power.slope + 3 * power.se <= 1.1 && 'go'),
        slow: true,
      },
    ]
      .filter((model) => model.rms <= 0.3 && model.steady)
      .sort((a, b) => a.rms - b.rms)
  const agree = !other || other.rms > 3 * best.rms || (best.say === 'end') === (other.say === 'end')
  return best?.say && agree ? best : null
}
// The straight line through the points: how steep it is, and how far off it is
function line(xs, ys) {
  const [mx, my] = [xs, ys].map((list) => list.reduce((sum, y) => sum + y, 0) / list.length),
    spread = xs.reduce((sum, x) => sum + (x - mx) ** 2, 0),
    slope = xs.reduce((sum, x, i) => sum + (x - mx) * (ys[i] - my), 0) / spread,
    rms = sqrt(ys.reduce((sum, y, i) => sum + (y - my - slope * (xs[i] - mx)) ** 2, 0) / ys.length)
  return { slope, intercept: my - slope * mx, rms, se: rms / sqrt(spread) }
}
// Both rows go to the same number. The heights themselves tell better which one. The method of
// Wynn takes them from two rows of places that lie between each other. If they do not agree with
// the rows, or with each other, the rows are all there is.
function settles(g, run, a, b) {
  const guess = { kind: 'number', value: (a.value + b.value) / 2, off: a.off + b.off }
  if (a.slow || b.slow) return guess
  const [x, y] = [1, 0.7].map((part) =>
      ahead(g, run[max(0, min(max(a.from, b.from), run.length - 5))].far * part, run.at(-1).far / closer),
    ),
    { value, off: wrong } = x.off < y.off ? x : y,
    apart = abs(x.value - y.value) + wrong
  return abs(value - guess.value) <= guess.off + apart ? { kind: 'number', value, off: apart } : guess
}
// The number that a row is heading to, long before it gets there. This is the method of Wynn: it
// takes away one error after another, as long as each one shrinks by a fixed factor.
function ahead(g, from, to) {
  let best = { value: NaN, off: Infinity }
  const list = []
  for (let u = from; u >= to && list.length < 60; u /= 2) list.push(g(u))
  let [before, now] = [list.map(() => 0), list.map(([y]) => y)]
  for (let column = 0; now.length > 1; column++) {
    // Only every second column has values of its own. Its neighbors tell how good a value is.
    if (column % 2 === 0)
      now.forEach((y, i) => {
        if (i < 2) return
        const off =
          abs(y - now[i - 1]) + abs(now[i - 1] - now[i - 2]) + 2 * list[i + column][1] + 4e-16 * abs(y)
        if (off < best.off) best = { value: y, off }
      })
    ;[before, now] = [now, now.slice(1).map((y, i) => before[i + 1] + 1 / (y - now[i]))]
  }
  return best
}

// ── From both sides ─────────────────────────────────────────────────────────
// Most places are rounded a bit, but whole numbers and halves are not.
const blur = (place) => (Number.isInteger(place * 64) ? 0 : 2.3e-16 * abs(place))
// The height at a place, NaN if there is none, or ±∞ if it is too large for a computer. For a
// computer, 1/0 is ∞, and arctan(1/0) is π/2. But where a part of f has no value, f has none either.
// The same is true for 0⁰ in xˣ, and for tan(x) at π/2.
export function heightAt(tree, place) {
  const [a, b] = [tree.a, tree.b].map((part) => part && heightAt(part, place)),
    [y, off] = careful(tree)(place, blur(place)),
    endless = abs(y) === Infinity,
    missing = {
      '/': b === 0,
      '^': a === 0 && (hasX(tree.b ?? tree) ? b <= 0 : b < 0),
      // ln(0), but not e¹⁰⁰⁰
      f: endless && real(a) && tree.name !== 'exp',
    }
  if (Number.isNaN(a) || Number.isNaN(b) || missing[tree.op]) return NaN
  return endless || off < 1e-6 + 0.01 * abs(y) ? y : NaN
}
// x/(x − x) has no height anywhere, but a computer makes ∞ of it.
const empty = (tree, places) => places.every((x) => Number.isNaN(heightAt(tree, x)))
// What the function of a tree heads to at a place. `way` is −1 for the left and 1 for the right.
export function side(tree, place, way) {
  const f = careful(tree),
    height = heightAt(tree, place),
    g = (u) => f(place + way * u, blur(place)),
    steps = [0.1, 1e-2, 1e-3, 1e-5, 1e-7, 1e-9].map((u) => place + way * u * max(1, abs(place)))
  if (empty(tree, steps)) return { kind: 'none' }
  // Where the heights run into the one that is there, nothing has to be found.
  if (real(height)) {
    const [far, near, close] = [1e-5, 1e-7, 1e-9].map((u) => abs(g(u * max(1, abs(place)))[0] - height)),
      small = 1e-13 * (1 + abs(height))
    if (close < 1e-3 * (1 + abs(height)) && near <= 0.7 * far + small && close <= 0.7 * near + small)
      return named({ kind: 'number', value: height, off: 0, there: true })
  }
  const found = heading(
      g,
      place ? 1e-14 * abs(place) : undefined,
      parts(tree, (u) => place + way * u),
    ),
    // Next to a pole, or where the curve is as steep as √x at 0, the heights run in late.
    there = real(height) && abs(found.value - height) <= 1e-9 * (1 + abs(height)) + found.off
  return named(found.kind === 'number' && there ? { kind: 'number', value: height, off: 0, there } : found)
}
// The same far out, where x grows without end (1) or falls without end (−1). From 2⁵² on, every
// number of a computer is whole, so xˣ for x < 0 only looks like a function there. It is not.
export const farOut = (tree, way) => {
  const f = careful(tree),
    steps = Array.from({ length: 60 }, (_, k) => way * exp(0.3 + k / 2))
  if (empty(tree, steps)) return { kind: 'none' }
  return named(
    heading(
      (u) => f(way / u, 2.3e-16 / u),
      undefined,
      parts(tree, (u) => way / u),
    ),
  )
}
// Both sides, the height at the place itself, and what they mean together: `limit` is the limit if
// there is one, and `kind` tells what happens:
//   smooth   the heights head to the one that is there: f is continuous
//   hole     they head to one number, but the place has no height
//   apart    the place has a height of its own, somewhere else
//   jump     every side heads to another number
//   up, down, split   they have no end: on both sides, or in different ways
//   wiggles, end, none, unsure
// At the end of a curve, x can only come from one side. That is the `way`.
export function limitAt(tree, place) {
  const [left, right] = [-1, 1].map((way) => side(tree, place, way)),
    height = heightAt(tree, place),
    value = real(height) ? height : null
  return { left, right, value, ...together(left, right, value) }
}
function together(left, right, value) {
  const [a, b] = [left.kind, right.kind]
  if (a === 'unsure' || b === 'unsure') return { kind: 'unsure' }
  if (a === 'none' && b === 'none') return { kind: 'none' }
  if (a === 'none' || b === 'none') {
    const only = a === 'none' ? right : left
    return {
      kind: only.kind === 'number' ? 'end' : only.kind,
      way: a === 'none' ? 1 : -1,
      limit: only.value,
      name: only.name,
    }
  }
  if (a === 'number' && b === 'number') {
    if (abs(left.value - right.value) > 1e-7 * (1 + abs(left.value)) + left.off + right.off)
      return { kind: 'jump' }
    const { value: limit, name } = left.off <= right.off ? left : right
    return { kind: value === null ? 'hole' : left.there && right.there ? 'smooth' : 'apart', limit, name }
  }
  if (a === b) return { kind: a }
  return { kind: a === 'wiggles' || b === 'wiggles' ? 'wiggles' : 'split' }
}

// ── Numbers with a name ─────────────────────────────────────────────────────
// 0.1666666666 is 1/6 and 2.7182818284 is e. Only a number that is known well enough gets a name.
// Each one has its top and its bottom.
const famous = [
  ...[1, 2, 3, 4, 6].map((q) => [PI / q, 'π', q]),
  [1 / PI, '', 'π'],
  [E, 'e'],
  [E ** 2, 'e²'],
  [1 / E, '', 'e'],
  [sqrt(E), '√e'],
  [1 / sqrt(E), '', '√e'],
  ...[2, 3, 5, 6, 7].flatMap((n) => [1, 2, 3, 4, 6].map((q) => [sqrt(n) / q, '√' + n, q])),
  ...[2, 3, 5, 10, 1.5].map((n) => [Math.log(n), `ln(${n})`]),
].flatMap(([n, top, bottom = 1]) =>
  [1, -1, 2, -2, 3, -3].map((k) => ({
    value: k * n,
    name: (k < 0 ? '−' : '') + (abs(k) > 1 || !top ? abs(k) : '') + top + (bottom === 1 ? '' : '/' + bottom),
  })),
)
export function named(found) {
  const { kind, value, off } = found
  if (kind !== 'number' || off > 1e-5 * (1 + abs(value))) return found
  const good = (n) => abs(n - value) <= max(3 * off, 1e-12 * (1 + abs(value))),
    // A number that is only roughly known is close to many fractions.
    q = Array.from({ length: 24 }, (_, i) => i + 1).find(
      (q) => off * q * q < 1e-4 && good(Math.round(value * q) / q),
    )
  if (q) {
    const top = Math.round(value * q)
    return { ...found, value: top / q + 0, off: 0, name: q > 1 ? `${top}/${q}`.replace('-', '−') : '' }
  }
  const known = off < 1e-7 && famous.find(({ value }) => good(value))
  return known ? { ...found, ...known, off: 0 } : found
}

// ── Heights inside a window ─────────────────────────────────────────────────
// The lowest and the highest height between the distances 0 and h on one side
export function reach(f, place, way, h) {
  let [low, high] = [Infinity, -Infinity]
  const add = (y) => {
    if (Number.isNaN(y)) return
    low = min(low, y)
    high = max(high, y)
  }
  // Evenly for waves far from the place, and closer and closer for everything that happens there
  for (let i = 1; i <= 200; i++) add(f(place + (way * h * i) / 200))
  for (let i = 1; i <= 100; i++) add(f(place + way * h * 10 ** (-i / 25)))
  return low <= high ? [low, high] : null
}
