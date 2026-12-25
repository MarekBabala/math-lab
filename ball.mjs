// The mathematics of the lesson Sphere, without a browser: coins that add up to a ball, rings and zones
// that add up to its skin, and the real balls with their units. Every number that has a π in it comes as
// { of, exact, value }: `of` is the number in front of π, `exact` is the same as a fraction (only if the
// radius is a short decimal such as 2, 0.8 or 6371), and `value` is the real number.
//
//   Volume   ball  4/3 πr³    can  2πr³ (a cylinder as wide and as high as the ball)    ball ÷ can = 2/3
//   Coins    n coins of thickness 2r/n, the radius of each read at its left end, its middle or its right end:
//            left and right sums are V · (1 − 1/n²), the middle sum is V · (1 + 1/(2n²)).
//   Skin     ball  4πr²    a zone between two planes h apart: 2πr·h, wherever it is    label of the can: 2πr by 2r
import { Fraction } from './equations.mjs'

const { PI, abs, sqrt, cbrt, asin, sin, min, max } = Math,
  real = Number.isFinite,
  fraction = (top, bottom = 1n) => new Fraction(top, bottom)
export const TAU = 2 * PI
// The rules of Sums: the radius is read at the left end of a coin, in its middle or at its right end.
export const RULES = ['left', 'mid', 'right']
const share = { left: 0, mid: 0.5, right: 1 }

// ── Numbers with π in them ──────────────────────────────────────────────────
// A number that somebody typed or picked, as a fraction: 2, 0.8 and 6371.0 are exact, 0.1 + 0.2 is not.
export function exactly(x) {
  const [, minus, whole, decimals = ''] = /^(-?)(\d+)(?:\.(\d{1,6}))?$/.exec(String(x)) ?? []
  return whole === undefined
    ? null
    : fraction(BigInt(minus + whole + decimals), 10n ** BigInt(decimals.length))
}
// `of` times π, and the same as a fraction where there is one.
const pi = (of, exact = null) => ({ of, exact, value: of * PI })
const positive = (r) => (real(r) && r > 0 ? +r : 0)
// What `make` gives for the radius as a fraction, or null if the radius is not a short decimal.
const exactOf = (r, make) => {
  const R = exactly(r)
  return R && make(R)
}

// How a number with π is written, as in a book: 10.75π, 32π/3, π, 8π. Only if it is short and exact, else null.
// A decimal has at most four digits behind the point. Without one, a short fraction is nicer, and a
// number with more than five digits is not short at all.
export function piText({ exact }) {
  if (!exact || exact.negative) return null
  const { top, bottom } = exact,
    lead = top === 1n ? '' : top
  if (bottom === 1n) return top < 100000n ? `${lead}π` : null
  if (10000n % bottom === 0n && top >= bottom)
    return top < 100000n * bottom ? `${+(Number(top) / Number(bottom)).toFixed(4)}π` : null
  return top < 100000n && bottom < 10000n ? `${lead}π/${bottom}` : null
}
// A number with π in text: the exact form where there is a short one, the rounded value in any case, and
// the sign that belongs in front of the first of them. `round` writes a number (the page gives its own).
export function written(q, round = (n) => String(+n.toPrecision(4))) {
  const exact = piText(q),
    rounded = round(q.value)
  return { text: exact ?? rounded, exact: !!exact, sign: exact ? '=' : '≈', rounded }
}

// ── Ball, can, skin ─────────────────────────────────────────────────────────
// 4/3 πr³
export function volume(r) {
  const R = positive(r)
  return pi(
    (4 / 3) * R ** 3,
    exactOf(R, (x) => fraction(4n, 3n).times(x).times(x).times(x)),
  )
}
// A can as wide and as high as the ball: π r² · 2r. The ball fills 2/3 of it.
export function can(r) {
  const R = positive(r)
  return pi(
    2 * R ** 3,
    exactOf(R, (x) => fraction(2n).times(x).times(x).times(x)),
  )
}
// 4πr²
export function skin(r) {
  const R = positive(r)
  return pi(
    4 * R * R,
    exactOf(R, (x) => fraction(4n).times(x).times(x)),
  )
}
// A flat disc as wide as the ball: πr². The skin is four of them.
export function disc(r) {
  const R = positive(r)
  return pi(
    R * R,
    exactOf(R, (x) => x.times(x)),
  )
}
// The radius of a ball that holds this volume.
export const radiusFor = (volume) => cbrt((3 * max(0, volume)) / (4 * PI))

// ── Coins ───────────────────────────────────────────────────────────────────
// n coins of the ball: strips of the same width under y = √(r² − x²), each one spun around the x-axis.
// A coin is π R² · thickness, where R is read at the `x` of its rule. All the numbers are what the page
// shows: `list` has the coins from left to right, `sum` is their volume, and `error` is how much too
// large (+) or too small (−) that is.
export function coins(r, n, rule = 'mid') {
  const R = positive(r),
    total = max(1, min(10000, Math.round(real(n) ? n : 1))),
    thick = (2 * R) / total,
    where = share[rule] ?? 0.5,
    exact = exactly(R),
    // The same in fractions: the strip k starts at −r + k·dx and its radius is read k + s steps from there.
    dx =
      exact &&
      fraction(2n)
        .times(exact)
        .over(fraction(BigInt(total))),
    s = fraction(BigInt(2 * where), 2n),
    coin = (k) => {
      const x = dx.times(fraction(BigInt(k)).plus(s)).minus(exact)
      return exact.times(exact).minus(x.times(x)).times(dx)
    },
    list = Array.from({ length: total }, (_, k) => {
      const a = -R + k * thick,
        x = -R + (k + where) * thick,
        reach = max(0, R * R - x * x)
      return { a, b: a + thick, x, radius: sqrt(reach), of: reach * thick, exact: exact && coin(k) }
    }),
    sum = pi(
      list.reduce((all, { of }) => all + of, 0),
      exact && list.reduce((all, { exact }) => all.plus(exact), fraction(0n)),
    )
  return { r: R, n: total, rule, thick, list, sum, volume: volume(R), error: sum.value - volume(R).value }
}
// The sum of the coins as a share of the volume, from the closed forms that SymPy proves:
// 1 + 1/(2n²) for the middle rule, 1 − 1/n² for the left and the right one.
export function factor(rule, n) {
  const square = BigInt(Math.round(n)) ** 2n
  return rule === 'mid' ? fraction(2n * square + 1n, 2n * square) : fraction(square - 1n, square)
}
// How many coins it takes until the sum is less than this share (0.01 is 1 %) off the volume.
export function fewest(rule, tolerance) {
  let n = 1
  while (n < 1e6 && !(abs(+factor(rule, n) - 1) < tolerance)) n++
  return n
}
// How much of the ball's volume is in a round cut at x = c: its radius √(r² − c²), where the
// right triangle with the sides c and the radius has the hypotenuse r, and its area π(r² − c²).
export function cut(r, c) {
  const R = positive(r),
    reach = max(0, R * R - c * c),
    exact = exactly(R),
    place = exactly(c)
  return {
    radius: sqrt(reach),
    area: pi(reach, exact && place && exact.times(exact).minus(place.times(place))),
  }
}

// ── The skin ────────────────────────────────────────────────────────────────
// The part of a plane between −r and r, as a number.
const inside = (R, x) => min(max(+x, -R), R)
// A zone of the ball between the planes at a and b on its axis. Its area is 2πr·h, wherever it is.
// A plane beyond the ball cuts nothing, so the zone ends at the pole.
export function zone(r, a, b) {
  const R = positive(r),
    [low, high] = [inside(R, min(a, b)), inside(R, max(a, b))],
    h = high - low,
    exact = exactly(R),
    [from, to] = [exactly(low), exactly(high)]
  return {
    h,
    from: low,
    to: high,
    area: pi(2 * R * h, exact && from && to && fraction(2n).times(exact).times(to.minus(from))),
  }
}
// The part of the whole skin that a zone has: h / 2r, as a number between 0 and 1.
export const part = (r, a, b) => (positive(r) ? zone(r, a, b).h / (2 * positive(r)) : 0)
// The width of a ring of the ball, measured along the ball: an arc of the circle with radius r.
export const slant = (r, a, b) => {
  const R = positive(r)
  return R ? R * abs(asin(inside(R, max(a, b)) / R) - asin(inside(R, min(a, b)) / R)) : 0
}
// n rings of equal height. Near the poles they are wide along the ball but short around, and in the middle it is the
// other way round. Every one of them has the area 2πr·h.
export function rings(r, n) {
  const R = positive(r),
    total = max(1, min(10000, Math.round(real(n) ? n : 1))),
    h = (2 * R) / total
  return Array.from({ length: total }, (_, k) => {
    const [a, b] = [-R + k * h, -R + (k + 1) * h],
      middle = (a + b) / 2
    return {
      a,
      b,
      h,
      middle,
      radius: sqrt(max(0, R * R - middle * middle)),
      slant: slant(R, a, b),
      area: zone(R, a, b).area,
    }
  })
}
// The wall of a can around the ball rolls out flat as a rectangle: 2πr long and 2r high. That is 4πr²,
// the same as the skin of the ball.
export const label = (r) => ({ length: TAU * positive(r), height: 2 * positive(r), area: skin(r) })
// The strip of a triangle with the legs 2πr and r that is at the distance d from its tip is 2πd long.
// Rolled up, it is the ring at the distance d from the middle of a flat disc.
export const strip = (d) => TAU * d
// How far up the ball a latitude is, and how much of the skin lies between the latitude north and south of it:
// the height r·sin(φ) is exactly the share of the skin 2πr · 2r sin(φ) / 4πr² = sin(φ).
export const latitude = (r, degrees) => ({
  height: positive(r) * sin((degrees * PI) / 180),
  part: sin((degrees * PI) / 180),
})

// ── Real balls ──────────────────────────────────────────────────────────────
// The radius is exact only as far as the ball is: the rules of tennis and football give a range.
export const balls = {
  marble: { name: 'Marble', r: 0.8, unit: 'cm' },
  tennis: {
    name: 'Tennis ball',
    r: 3.35,
    unit: 'cm',
    source: 'The rules of tennis (ITF) say 6.54 to 6.86 cm across.',
  },
  soccer: {
    name: 'Soccer ball',
    r: 11,
    unit: 'cm',
    source: 'The rules of football (The FA) say 68 to 70 cm around.',
  },
  earth: {
    name: 'Earth',
    r: 6371.0,
    unit: 'km',
    source: 'NASA gives 6,371.0 km for the mean radius of the Earth.',
    tilt: 23.44,
  },
  moon: {
    name: 'Moon',
    r: 1737.4,
    unit: 'km',
    source: 'NASA gives 1,737.4 km for the mean radius of the Moon.',
  },
}
// The units of a ball with a length: cm, cm² and cm³ for a marble, km, km² and km³ for the Earth. A ball
// that is only a radius has none.
export const unitsOf = (id) => {
  const { unit } = balls[id] ?? {}
  return unit ? { length: unit, area: unit + '²', volume: unit + '³' } : null
}
// A volume in cubic centimeters, in liters
export const liters = (cm3) => cm3 / 1000
