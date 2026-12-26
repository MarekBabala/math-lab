// Growth, the paper. Chop the year: a ladder of the ways to pay stands beside the balance, which runs over the years.
// Straighten it: the same dots on a y-axis that can be squeezed. Colors keep their meaning: purple is the function that is
// built, orange the heights and everything that a hand holds, teal a width or the factor between two steps, ink is exact,
// gray is a guess or a thing to compare with.
import {
  ink,
  gray,
  purple,
  marks,
  words,
  tints,
  clamp,
  ease,
  fade,
  ctx,
  W,
  H,
  view,
  margins,
  narrow,
  guard,
  sheet,
  axis,
  number,
  at,
  line,
  arrow,
  path,
  curve,
  disc,
  dot,
  text,
  textWidth,
  tagWidth,
} from './paper.js'
import { fly, label, small, tiny, equals, playing, now, slip } from './calculus.js'
import { balance, simple, doubling, squeeze, geometric, slopeAt, ways } from './growth.mjs'
import {
  yearLook,
  yearEnd,
  locked,
  cuts,
  lead,
  tread,
  riser,
  way,
  axisLook,
  axisPlan,
  reach,
  usesAB,
} from './growthfilm.js'

const { abs, max, min, round, log } = Math,
  real = Number.isFinite,
  pale = '#9582ff66'

// The handles of the open picture, made when the tab opens
let grips = []
export const useGrips = (list) => (grips = list)

// ── Numbers ─────────────────────────────────────────────────────────────────
// Money: two digits behind the point from 10 dollars on, four for the small amounts that the number e is made of, and two
// while things move. A power of ten when it is too large for a column, or so small that it is not 0 but looks so.
export const money = (n, digits = playing() || abs(n) >= 10 ? 2 : 4) =>
  abs(n) >= 1e7 || (n && abs(n) < 1e-4)
    ? tiny(n, 3)
    : n.toLocaleString('en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits })

// The ladder has narrow cells: no cents from $1,000 on, so that its numbers can have the same size.
const rung = (n) => money(n, abs(n) >= 1000 ? 0 : undefined)

// A number by its name where it has one: e, and a fraction such as 1/3 where the decimals of 0.3333 would be rounded
export function named(b, digits = 4) {
  if (abs(b - Math.E) < 1e-9) return 'e'
  if (equals([b, digits]) === '=') return small(b, digits)
  for (let q = 2; q <= 12; q++)
    if (abs(b * q - round(b * q)) < 1e-9 && round(b * q) <= 12) return `${round(b * q)}/${q}`
  return small(b, digits)
}
export const lnOf = (b) => `ln ${named(b).includes('/') ? `(${named(b)})` : named(b)}`

// ── Chop the year ───────────────────────────────────────────────────────────
// The ladder of the ways to pay: a column beside the paper, or on a phone a row above it.
const wide = () => !narrow(),
  column = 134,
  strip = 44,
  // The right end of the plot: the ladder is a column beside it, or a row above it on a phone
  edge = () => (wide() ? W - column - 24 : W - 26)
function cellBox(j) {
  if (wide()) {
    const high = min(42, (H - margins.top - margins.bottom - 16) / ways.length)
    return [W - column - 10, margins.top + 8 + j * high, column, high - 4]
  }
  const cell = (W - 2 * margins.side) / ways.length
  return [margins.side + j * cell, margins.top, cell, strip - 6]
}
// Where the name of a way and its number stand, with the alignment of the text
function spots(j) {
  const [x, y, w, h] = cellBox(j)
  return wide()
    ? [
        [x + 11, y + h / 2, 'left'],
        [x + w - 11, y + h / 2, 'right'],
      ]
    : [
        [x + w / 2, y + 12, 'center'],
        [x + w / 2, y + 31, 'center'],
      ]
}
// The middle of a text that stands at a spot
const middle = ([x, y, align], string, size = 14) => {
  const half = textWidth(string, { size }) / 2
  return [align === 'left' ? x + half : align === 'right' ? x - half : x, y]
}

// The balance at the rate r, as a curve through the payments: for the current ways to pay
const curveOf = (s, n) => (x) => balance(s.money, s.rate, n, x)
// The staircase that a bank really holds: the balance stays until the next payment. `u` is how far the pen has come.
function stairs(s, n, u) {
  const { money: P, rate: r, years: t } = s,
    count = round(n * t),
    per = tread + riser,
    points = [[0, P]]
  let level = P
  for (let j = 0; j < count && u > j * per; j++) {
    const next = level * (1 + r / n),
      within = u - j * per,
      [x0, x1] = [j / n, (j + 1) / n]
    points.push([x0 + (x1 - x0) * min(1, within / tread), level])
    if (within > tread) points.push([x1, level + (next - level) * ease(within - tread, 0, riser)])
    level = next
  }
  return points
}
// A bank pays at most this many times in the picture, so that every step can be seen. After that, a curve is all there is.
const few = (s, n) => n * s.years <= 60,
  shown = (s, n, u = Infinity, color = purple, width = 3.5) =>
    few(s, n)
      ? path(
          stairs(s, n, u === Infinity ? u : way(round(n * s.years), u)).map(([x, y]) => at(x, y)),
          color,
          width,
        )
      : curve(curveOf(s, n), 0, min(s.years, (u === Infinity ? 1 : u) * s.years), color, width)

function ladder(s, v, lock) {
  ways.forEach((m, j) => {
    const [x, y, w, h] = cellBox(j),
      [name, value] = spots(j),
      lit = v.film ? v.scene >= 0 && min(v.scene, cuts.length) === j : m === s.pieces,
      // The number has arrived when the flight into its place is over.
      landed =
        v.film && v.scene >= 0
          ? v.scene > j || (v.scene === j && v.local > v.at + (wide() ? 0.8 : 0.3))
          : true,
      string = lock && j > 2 ? '?' : rung(balance(s.money, s.rate, m, s.years)),
      size = clamp(10, (14 * (cellBox(j)[2] - (wide() ? 70 : 8))) / textWidth(string, { size: 14 }), 14)
    if (lit) {
      ctx.beginPath()
      ctx.roundRect(x, y, w, h, 8)
      ctx.fillStyle = '#f1f0fb'
      ctx.fill()
    }
    // In the first moments of the film, the numbers go with the rest of the picture.
    const hush = v.film && v.scene < 0 ? v.hush : 1
    fade(hush, () =>
      text(m === Infinity ? '∞' : (wide() ? 'n = ' : '') + m, name[0], name[1], {
        size: 14,
        color: words[1],
        align: name[2],
      }),
    )
    fade(landed ? hush : 0, () =>
      text(string, value[0], value[1], { size, color: words[0], align: value[2] }),
    )
  })
}

export function drawYear(s) {
  const v = yearLook(s),
    { money: P, rate: r, years: t } = s,
    // The ceiling would give the answer away. The film shows it, so a guess is open only while nothing plays.
    lock = locked(s),
    high = max(P, balance(P, r, Infinity, t)),
    early = max(P, balance(P, r, 1, t)) * 1.25,
    extra = wide() ? 0 : strip + 10
  const ceiling = lock ? early : high * 1.1
  sheet([0, 1.04 * t], [-0.06 * ceiling, ceiling], {
    names: ['years', 'balance'],
    big: true,
    end: edge(),
    room: { ...margins, side: wide() ? margins.side : 34, top: margins.top + extra },
  })
  guard()
  // What rests fades while the film begins, and the film brings back what it needs.
  const hush = v.film ? v.hush : 1,
    stage = v.film ? v.scene : -1
  fade(hush, () => {
    if (s.simple) curve((x) => simple(P, r, x), 0, r < 0 ? min(t, -1 / r) : t, '#9a99b3', 2.2, [7, 6])
    doublings(s)
    // The other ways to pay, pale. The chosen one is purple. While nobody has guessed, only the yearly one is shown.
    ways.forEach((m) => {
      if (m !== v.n && (!lock || m === 1)) curve(curveOf(s, m), 0, t, pale, 2.4)
    })
    if (!lock) curve(curveOf(s, Infinity), 0, t, marks[2], 1.8, [3, 6])
    curve(curveOf(s, v.n), 0, t, purple, 3.5)
    const count = round(v.n * t)
    if (v.n !== Infinity && count <= 24)
      for (let j = 0; j <= count; j++)
        disc(at(j / v.n, balance(P, r, v.n, j / v.n)), 4.4, '#fff', purple, 2.2)
  })
  if (stage >= 0) {
    // What the film has built so far stays, pale.
    for (let j = 0; j < min(stage, cuts.length); j++) fade(0.4, () => shown(s, cuts[j], 1, purple, 2.4))
    if (stage < cuts.length) scene(s, v)
    else curveScene(s, v)
  }
  ladder(s, v, lock)
  // A hand can hold the point when nothing moves: at rest, and when the film has come to its end.
  if (!playing() && (!v.film || s.t >= yearEnd)) handleOf(s, v.n)
  else grips[0](null)
  if (stage === 6) formula(s, v)
}

// The doubling layer: equal bars of width T on the x-axis, between the heights P, 2P, 4P …
function doublings(s) {
  if (!s.doubling) return
  const { money: P, rate: r, years: t, pieces: n } = s,
    T = doubling(n === Infinity ? Math.exp(r) : (1 + r / n) ** n),
    y0 = view.sy(0)
  if (!(T > 0)) return
  // When one doubling takes longer than the years on the paper, there is no bar, and the paper says why.
  if (T > t * 1.04)
    return label(`${r < 0 ? 'Halves' : 'Doubles'} after ${small(T, 3)} years, past the end`, words[1], [
      [edge(), y0 - 60, 'right'],
      [edge(), margins.top + 20, 'right'],
    ])
  for (let k = 1; k * T <= t * 1.04 && k < 12; k++) {
    const [x, y] = at(k * T, P * (r > 0 ? 2 ** k : 0.5 ** k))
    if (y < margins.top) break
    line([view.sx(0), y], [x, y], marks[1], 1.4, { dash: [5, 6] })
    line([x, y], [x, y0], marks[1], 1.4, { dash: [5, 6] })
    if (k === 1) {
      const name = `${small(T, 3)} year${T === 1 ? '' : 's'}`,
        // Beside the end of the bar, or above the bar when the name of the axis is in the way
        right = x + 7 + textWidth(name, { size: 14 }) < edge() - 60
      text(name, x + (right ? 7 : -7), y0 - 19, {
        size: 14,
        color: words[1],
        align: right ? 'left' : 'right',
      })
    }
    ctx.beginPath()
    ctx.roundRect(view.sx((k - 1) * T), y0 - 5, x - view.sx((k - 1) * T), 10, 3)
    ctx.fillStyle = tints[1]
    ctx.fill()
    ctx.strokeStyle = marks[1]
    ctx.lineWidth = 1.6
    ctx.stroke()
  }
}

// One scene of the film: the pen draws the staircase, a ratio flies in at every riser, and at the end the balance flies into
// its place on the ladder. At the end of the scene, the staircase turns pale.
function scene(s, v) {
  const { money: P, rate: r, years: t } = s,
    n = v.n,
    count = round(n * t),
    per = tread + riser,
    [name, value] = spots(v.scene),
    ratio = small(1 + r / n, 4),
    old = ease(v.local, v.at + 0.5, v.at + 0.9)
  fade(1 - 0.6 * old, () => {
    shown(s, n, v.pen, purple, 3.5 - 1.1 * old)
    if (!few(s, n)) return
    // A ratio comes from its name to every one of the first four risers, and stays there if the staircase is short.
    for (let j = 0; j < (count <= 4 ? count : 1); j++) {
      const hit = lead + (v.at - lead) * (((j + 1) * per - riser) / (count * per)),
        level = P * (1 + r / n) ** j,
        to = at((j + 1) / n, (level + level * (1 + r / n)) / 2)
      to[0] -= 12
      if (v.local < hit) fly('×' + ratio, middle(name, '× ' + n), to, (v.local - (hit - 0.8)) / 0.8, words[1])
      else if (count <= 4) text('×' + ratio, to[0], to[1], { size: 15, color: words[1], align: 'right' })
    }
  })
  endFlight(s, v, value)
}
// The balance at the end of the curve flies into its place on the ladder.
function endFlight(s, v, value) {
  const end = balance(s.money, s.rate, v.n, s.years),
    string = rung(end)
  // On a phone, the ladder lies across the top, and a flight would cross its names. The number comes in instead.
  if (v.local >= v.at + 0.1 && wide())
    fly(string, at(s.years, end), middle(value, string), (v.local - v.at - 0.1) / 0.7, words[0])
}
// The curve that all of them head for, drawn by the pen
function curveScene(s, v) {
  curve(curveOf(s, Infinity), 0, v.pen * s.years, purple, 3.5)
  endFlight(s, v, spots(5)[1])
}

// The last scene: the formula of the curve, with its numbers. The result flies in from the ladder.
function formula(s, v) {
  const { money: P, rate: r, years: t } = s,
    u = v.local,
    result = balance(P, r, Infinity, t),
    parts = [
      { text: small(P, 4), color: words[0], on: ease(u, 0.1, 0.4) },
      { text: ' × e', color: ink, up: `${small(r, 4)} × ${t}`, on: ease(u, 0.4, 0.9) },
      { text: ' = ', color: ink, on: ease(u, 0.9, 1.2) },
      { text: money(result), color: words[0], on: ease(u, 1.8, 2.1) },
    ]
  const [dx, dy] = slipSpot(s)
  ctx.save()
  ctx.translate(dx, dy)
  const spots_ = slip(parts)
  ctx.restore()
  const [x, y] = spots_[3]
  fly(money(result), middle(spots(5)[1], rung(result)), [x + dx, y + dy], (u - 1.1) / 0.7, words[0])
}
// The slip lies where the curve is not, since it is the picture that stays: in the upper left (above a curve that rises),
// in the upper right (above one that falls), and lower down for a curve that is almost flat. How far it has to be moved
// from its place at the top and in the middle.
export function slipSpot(s) {
  const { money: P, rate: r, years: t } = s,
    [left, right] = [view.sx(0), edge()],
    home = margins.top + (narrow() ? 34 : 20),
    [half, high] = [120, 22],
    spots = [
      [0.3, home + (narrow() ? strip : 0)],
      [0.7, home + (narrow() ? strip : 0)],
      [0.7, H - margins.bottom - 70],
      [0.3, H - margins.bottom - 70],
    ].map(([share, y]) => [clamp(half + 8, left + share * (right - left), W - half - 8), y]),
    // The curve lies between the yearly one and the one for all the time, wherever the stairs are.
    clash = ([x, y]) =>
      Array.from({ length: 21 }, (_, i) => (i / 20) * t).some((year) => {
        const [a, b] = [1, Infinity].map((n) => view.sy(balance(P, r, n, year)))
        return abs(view.sx(year) - x) < half + 8 && y + high + 12 > min(a, b) && y - high - 12 < max(a, b)
      }),
    [x, y] = spots.find((spot) => !clash(spot)) ?? spots[0]
  return [x - W / 2, y - home]
}

// The orange handle on the curve, with what it says
function handleOf(s, n) {
  const { money: P, rate: r, years: t, x0 } = s,
    x = clamp(0, x0, t),
    y = balance(P, r, n, x),
    point = at(x, y)
  grips[0](point, 48)
  // At the end of the film, the formula lies where the tag would be.
  if (!s.t) {
    const string = `${small(x, 3)} year${x === 1 ? '' : 's'}: ${money(y)}`,
      // The tag never lies on the ladder, which is beside the plot.
      most = (wide() ? W - column - 10 : W - 8) - tagWidth(string)
    label(
      string,
      words[0],
      [
        [point[0] - 22, point[1] - 24, 'right'],
        [point[0] + 22, point[1] - 24, 'left'],
        [point[0] + 22, point[1] + 24, 'left'],
        [point[0] - 22, point[1] + 24, 'right'],
      ].filter(([x, , align]) => align === 'right' || x <= most),
    )
  }
}

// ── Straighten it ───────────────────────────────────────────────────────────
// The paper shows x from −0.5 to 6.5, and the curve starts at 0. The height axis is squeezed by p. Its numbers are the true
// heights, at the doublings 1, 2, 4 … that stand equally far apart when p = 0.
const across = [-0.5, 6.5],
  label2 = { size: 12.5, weight: 560, color: gray }
// The range of the squeezed axis: the curve, and the floor while it is near. The floor falls out when p comes down. The
// last scene needs room for the height 15.
function range(f, p, add) {
  const seen = Array.from({ length: 14 }, (_, i) => squeeze(f(i * 0.5), p)).filter(real),
    [low, top] = seen.length ? [min(...seen), max(...seen)] : [0, 1],
    size = max(top - low, 0.5),
    floor = squeeze(0, p),
    high = top + 0.1 * size,
    wanted = squeeze(15, p) + 0.3
  return [
    real(floor) && floor < low ? max(floor, low - 0.2 * size) : low - 0.08 * size,
    wanted > high ? high + (wanted - high) * ease(add, 0, 0.3) : high,
  ]
}
// The point halfway between two others, moved to the side that is up
const beside = (point, other, far = 17) => {
  const [dx, dy] = [other[0] - point[0], other[1] - point[1]],
    size = Math.hypot(dx, dy) || 1
  return [(point[0] + other[0]) / 2 + (dy / size) * far, (point[1] + other[1]) / 2 - (dx / size) * far]
}

export function drawAxis(s) {
  const v = axisLook(s),
    { p } = v,
    f = now(s),
    geo = geometric(f),
    Y = (y) => squeeze(y, p),
    place = (x, y) => (real(Y(y)) ? at(x, Y(y)) : null),
    [low, high] = range(f, p, v.film ? (v.add ?? 0) : 0),
    // On a phone, the numbers under the x-axis need a bit more room above the caption.
    room = { ...margins, bottom: margins.bottom + (narrow() ? 12 : 0) },
    { bottom, top } = room,
    right = W - 26
  // On a phone, the numbers of the height need more room at the left, and 1/16 is exact where 0.063 is not.
  sheet([narrow() ? -1 : across[0], across[1]], [low, high], { axes: false, end: right, room })
  guard()
  // The axes: the x-axis lies on the floor, or at the lower edge when the floor has fallen out.
  const base = clamp(top, view.sy(low), H - bottom),
    x0 = view.sx(0)
  arrow([0, base], [right - 14, base])
  arrow([x0, base + 6], [x0, top - (narrow() ? 2 : 18)])
  text('x', right - 6, base - 19, { size: 20, weight: 800 })
  text('y', x0 + 19, top - 14, { size: 20, weight: 800 })
  // The numbers stand low enough for the two orange points, which lie at the start of the curve, to leave them free.
  for (let k = 0; k <= 6; k++) text(String(k), view.sx(k), base + 24, label2)
  // The numbers are the true heights, at the doublings. Where two are too close for the eye, the larger one stays.
  let last = -Infinity
  for (let k = 40; k >= -40; k--) {
    const y = view.sy(Y(2 ** k))
    if (!real(y) || y < top - 4 || y > base - 6 || y - last < 14) continue
    last = y
    line([x0 - 4, y], [x0 + 4, y], '#aeadc4', 1.5)
    text(k < 0 && k >= -12 ? `1/${2 ** -k}` : small(2 ** k, 3), x0 - 15, y, { ...label2, align: 'right' })
  }
  const floor = view.sy(Y(0))
  if (p < 1 && floor > top && floor < base - 2) {
    line([x0, floor], [right - 14, floor], gray, 1.4, { dash: [3, 6] })
    text('y = 0', right - 10, floor - 11, { ...label2, align: 'right' })
  }
  // The curve, in pieces where it has no value (or none that fits on a squeezed axis)
  const chains = [[]]
  for (let px = x0; px <= view.sx(across[1]); px += 2) {
    const x = view.ix(px),
      point = real(f(x)) && place(x, f(x))
    if (point && abs(point[1]) < 1e5) chains.at(-1).push(point)
    else if (chains.at(-1).length) chains.push([])
  }
  for (const points of chains) if (points.length > 1) path(points, purple, 3.5)
  // The ratios, or the sizes of the steps, between neighbors. In the film, one after the other.
  const heights = Array.from({ length: 7 }, (_, k) => f(k)),
    dots = heights.map((y, k) => place(k, y)),
    times = ease(p, 0.7, 0.95),
    plus = 1 - ease(p, 0.02, 0.1)
  for (let k = 0; k < 6; k++) {
    if (!dots[k] || !dots[k + 1]) continue
    const [x, y] = beside(dots[k], dots[k + 1]),
      ratio = heights[k + 1] / heights[k],
      change = Y(heights[k + 1]) - Y(heights[k]),
      shown = max(s.ratios ? 1 : 0, v.film ? ease(v.t, 0.3 + 0.4 * k, 0.8 + 0.4 * k) : 0)
    if (real(ratio))
      fade(shown * times * v.late, () => text('× ' + named(ratio, 3), x, y, { size: 15, color: words[1] }))
    if (real(change))
      fade(shown * plus * v.late, () =>
        text((change < 0 ? '− ' : '+ ') + small(abs(change), 2), x, y, { size: 15, color: words[1] }),
      )
  }
  if (s.doubling && geo && geo.b !== 1) bars(geo, Y, base)
  fade(v.late, () => {
    if (s.slope0 || v.tangent) tangent(f, geo, v.film ? max(s.slope0 ? 1 : 0, v.tangent) : 1, Y, p)
  })
  fade(v.keep, () => {
    if (v.film && v.steps && geo) steps(s, geo, v.steps, Y, base)
  })
  if (v.film && v.add) lengths(v.add, Y)
  dots.forEach((point) => point && dot(point, purple))
  // Two orange points on the curve move a and b
  const mine = usesAB(s) && !playing() && (!v.film || s.t >= axisPlan(s).end)
  grips.forEach((grip, i) => grip(mine && dots[i] ? dots[i] : null, 48))
  // On a phone, the lengths at the end of the film need the room.
  if (mine && geo && !(narrow() && v.add)) {
    // On a narrow paper the two points are close, so each tag has a place that is higher.
    label(`a = ${small(geo.a, 3)}`, words[0], [
      [dots[0][0] + 22, dots[0][1] - 22, 'left'],
      [dots[0][0] + 22, dots[0][1] - 64, 'left'],
      [dots[0][0] + 22, dots[0][1] + 24, 'left'],
    ])
    label(`b = ${small(geo.b, 3)}`, words[0], [
      [dots[1][0] + 22, dots[1][1] - 24, 'left'],
      [dots[1][0] + 22, dots[1][1] - 58, 'left'],
      [dots[1][0] + 22, dots[1][1] + 24, 'left'],
    ])
  }
}

// The doubling layer: equal bars on the x-axis, one for every doubling (or halving) of the height
function bars({ a, b }, Y, base) {
  const T = doubling(b),
    up = b > 1 ? 2 : 0.5
  for (let k = 1; k < 14 && k * T <= across[1]; k++) {
    const [x, from, y] = [view.sx(k * T), view.sx((k - 1) * T), view.sy(Y(a * up ** k))]
    if (!(y > margins.top && y < base - 2)) break
    line([view.sx(0), y], [x, y], marks[1], 1.4, { dash: [5, 6] })
    line([x, y], [x, base], marks[1], 1.4, { dash: [5, 6] })
    ctx.beginPath()
    ctx.roundRect(from, base - 5, x - from, 10, 3)
    ctx.fillStyle = tints[1]
    ctx.fill()
    ctx.strokeStyle = marks[1]
    ctx.lineWidth = 1.6
    ctx.stroke()
  }
  text(small(T, 3), (view.sx(0) + view.sx(T)) / 2, base - 18, { size: 14, color: words[1] })
}
// The tangent at x = 0 of the curve as it is drawn, with its slope. For b^x, the squeeze changes nothing here. For a·b^x
// it does, and the panel has the slope of the curve itself, so the label says whose slope this is.
function tangent(f, geo, amount, Y, p) {
  const y0 = Y(f(0)),
    m = slopeAt((x) => Y(f(x)))
  if (!real(y0) || !real(m)) return
  const [x, y] = at(0, y0),
    turn = Math.atan2(m * view.scale[1], view.scale[0]),
    [dx, dy] = [95 * amount * Math.cos(turn), 95 * amount * Math.sin(turn)],
    ln = geo && abs(m - log(geo.b)) < 1e-3 * (1 + abs(m)),
    tilted = p < 1 && abs(f(0) - 1) > 1e-9
  line([x - dx, y + dy], [x + dx, y - dy], marks[0], 3.4)
  if (amount < 0.99) return
  label(
    `slope${tilted ? ' on this axis' : ''} ${ln ? `${lnOf(geo.b)} ${equals([m, 4])} ` : ''}${small(m, 4)}`,
    words[0],
    [
      [x + dx + 12, y - dy - 6, 'left'],
      [x + 10, y - 70, 'left'],
      [x + 10, y - 110, 'left'],
      [x - dx - 12, y + dy + 6, 'right'],
      [x + 60, y + 40, 'left'],
    ],
  )
}
// How many steps reach a height? A point rises along the y-axis, a dashed line crosses to the curve, and another one
// goes down to the x-axis, where the number of steps stands.
function steps(s, geo, u, Y, base) {
  const { a, b } = geo,
    { target, count } = reach(s, geo),
    [Ya, Yt] = [Y(a), Y(a * target)],
    height = (n) => small(max(n, 1 / n), 4),
    name =
      abs(b - 2) < 1e-9 || abs(b - 0.5) < 1e-9
        ? `log₂ ${height(target)}`
        : `ln ${height(target)} ÷ ${lnOf(max(b, 1 / b))}`
  if (!real(Ya) || !real(Yt)) return
  const [across, down] = [ease(u, 0.4, 0.7), ease(u, 0.72, 0.95)],
    spot = at(count, Yt)
  if (across)
    line(at(0, Yt), [view.sx(0) + (spot[0] - view.sx(0)) * across, spot[1]], marks[0], 2, { dash: [6, 6] })
  if (down) line(spot, [spot[0], spot[1] + (base - spot[1]) * down], marks[0], 2, { dash: [6, 6] })
  disc(at(0, Ya + (Yt - Ya) * ease(u, 0, 0.35)), 7, marks[0], '#fff', 2.5)
  if (u > 0.95)
    label(`${name} ${equals([count, 4])} ${small(count, 4)}`, words[0], [
      [spot[0] + 10, base - 30, 'left'],
      [spot[0] - 10, base - 30, 'right'],
    ])
}
// Lengths add where numbers multiply: the arrows for × 3 and × 5, end to end, are as long as the one for × 15. They stand
// in the empty part below the line.
function lengths(u, Y) {
  const [first, second, whole] = [ease(u, 0, 0.3), ease(u, 0.3, 0.6), ease(u, 0.65, 0.95)],
    [one, three, fifteen] = [1, 3, 15].map(Y),
    [near, far] = [view.sx(4.9), view.sx(4.1)],
    go = (x, from, to, amount, color, name, align) => {
      if (!amount) return
      arrow([x, view.sy(from)], [x, view.sy(from + (to - from) * amount)], color, 3)
      if (amount === 1)
        text(name, x + (align === 'left' ? 9 : -9), view.sy((from + to) / 2), { size: 14, color, align })
    }
  // On a phone, the numbers alone: the picture is too narrow for the multiplications as well.
  const [x3, x5, x15] = [3, 5, 15].map((k) => (narrow() ? '' : `× ${k} → `) + `+ ${small(log(k), 3)}`)
  go(near, one, three, first, words[1], x3, 'left')
  go(near, three, fifteen, second, words[1], x5, 'left')
  go(far, one, fifteen, whole, ink, x15, 'right')
}
