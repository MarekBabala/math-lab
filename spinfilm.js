// Sphere, third part, the film "Spin it": the numbers and words that lie over the pictures of spindraw.js. The strips of a
// region spin into coins, every coin gives its volume to the slip of paper, the numbers add up, twice as many coins make the
// error smaller, and the sum becomes the integral. The times are those of slicing.js.
import {
  marks,
  words,
  ink,
  gray,
  ease,
  clamp,
  fade,
  narrow,
  dot,
  text,
  textWidth,
  tag,
  margins,
} from './paper.js'
import { slip, fly, small, nice, equals } from './calculus.js'
import * as stage from './stage.js'
import { FLIGHT, LIFT, span, note, bracket, digits as places } from './slicing.js'
import { coins } from './spin.mjs'
import { world, second, aside } from './spindraw.js'

const { abs, hypot, min, PI } = Math,
  real = Number.isFinite,
  count = ['One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight'],
  orange = (n) => stage.tidy(n),
  // Three digits are enough for the volume of a coin, and a coin as thin as a hair is a power of ten. The sum of the
  // coins has two more, so that a calculator gives the volume that stands next to it.
  digits = (of, more = 0) => min(places(of) + more, 7),
  word = (of) => (of ? small(of, digits(of)) + 'π' : '0'),
  // A very small error is only what rounding leaves
  none = (m, x) => abs(x) < 1e-9 * (1 + abs(m.best.value))

// ── Numbers ─────────────────────────────────────────────────────────────────
// The sum of n coins and how far it is off, as the page writes them, in units of π
const sums = (s, m, n) => {
  const sum = coins(m.at, s.from, s.to, n, s.rule).sum
  return { n, sum, value: PI * sum, error: sum - m.best.value }
}
const sign = (m, x) => (none(m, x) ? '0' : (x > 0 ? '+' : '') + stage.tidy(Math.PI * x))
// What twice as many coins do to the error: how many times smaller it is, or why it is not
export function halving(s, m, n) {
  const [one, two] = [n, 2 * n].map((k) => abs(sums(s, m, k).error))
  if (none(m, one)) return 'exact'
  if (none(m, two)) return 'zero'
  const times = one / two
  return !real(times) ? 'none' : times > 1.1 ? small(times, 1) : times > 0.9 ? 'same' : 'bigger'
}

// R and r in words for the curves that were typed: the distance of each curve from the line, with bars where a curve
// goes below it. Nothing if the curves swap sides, if the region crosses the line, or if it is too long for a caption.
const away = (text, k) => (k ? `${text} ${k < 0 ? '+' : '−'} ${nice(abs(k))}` : text)
function radii(s, m, ring) {
  if (!m.outer) return ''
  const [big, little] = m.outer === 'f' ? [0, 1] : [1, 0],
    write = (i) => {
      const text = i ? (second(s) ? s.g : '') : s.text,
        body = text ? away(text, s.axis) : nice(abs(s.axis))
      return m.below[i] ? `|${body}|` : body
    },
    line = `R = ${write(big)}${ring ? ` and r = ${write(little)}` : ''}`
  return line.length <= 56 ? line : ''
}

// ── Words ───────────────────────────────────────────────────────────────────
// What the caption says at this moment, in at most 60 letters
export function caption(s, m, { t, m: many, p, first }) {
  const ring = m.hollow
  if (t < 2.7)
    return many > 1
      ? `${count[many - 1]} strips ${ring ? 'between the curves' : 'under the curve'}. You know them from Sums`
      : `One strip ${ring ? 'between the curves' : 'under the curve'}. You know it from Sums`
  if (t < 4.5)
    return ring
      ? 'Spin them around the line: each one is a washer'
      : many > 1
        ? 'Spin them around the line, and each one is a coin'
        : 'Spin it around the line, and it is a coin'
  if (t < p.weighs[first].end)
    return ring ? 'A washer is π · (R² − r²) · thickness' : 'A coin is π · R² · thickness'
  if (t < p.total)
    return many > 1 ? 'Every coin hands its volume to the sum' : 'The coin hands its volume to the sum'
  if (t < p.more[0] - 0.2) {
    const { value } = sums(s, m, many)
    return `The ${ring ? 'washers' : 'coins'} add up to ${value ? 'about ' : ''}${stage.tidy(value)}`
  }
  if (t < p.integral) {
    const way = halving(s, m, many)
    return (
      {
        exact: 'This sum is exact, and twice as many coins keep it so',
        zero: 'Twice as many coins, and the sum is exact',
        none: 'Twice as many coins: one of them has no value',
        same: 'Twice as many coins: the error hardly changes',
        bigger: 'Twice as many coins: this error does not shrink yet',
      }[way] ?? `Twice as many coins: the error is ${way} times smaller`
    )
  }
  if (t < p.integral + 1.6) return 'Thinner and thinner: the sum becomes an integral'
  // The set-up of the integral, with the numbers of the curves that are typed
  return (
    radii(s, m, ring) ||
    (ring ? 'R is the outer radius and r the inner one' : 'The sum becomes an integral: its limit')
  )
}

// ── Lines and numbers over the picture ──────────────────────────────────────
// The slip of paper at the top, in the variants of the film: the question, the numbers that come in, the sum, the
// error of the sum, and the integral. Each one fades into the next.
function slips(s, m, mo, list) {
  const { t } = s,
    { p } = mo,
    one = sums(s, m, mo.m),
    sum = sums(s, m, mo.sum),
    terms = list.map(({ of }) => word(of)),
    // A number that is written in full is exact, and then so is the sum of the numbers.
    equal = equals(...list.map(({ of }) => [of, digits(of)])),
    landed = p.weighs.map(({ land }) => (t - land + FLIGHT) / FLIGHT >= 1),
    exact = PI * m.best.value,
    name = m.exact,
    violet = words[2],
    ring = second(s) || s.axis !== 0
  const variants = [
    // 1. what is asked
    [
      1.3,
      [
        { text: 'V ≈ ', color: violet },
        { text: '?', color: gray },
      ],
    ],
    // 2. the numbers fly in
    [
      p.weighs[0].start - 0.3,
      [
        { text: `V ${equal} `, color: violet },
        ...terms.flatMap((term, k) => [
          ...(k ? [{ text: ' + ', on: +landed[k] }] : []),
          { text: term, color: violet, on: +landed[k] },
        ]),
      ],
    ],
    // 3. they add up
    [
      p.total,
      [
        { text: `${one.n === 1 ? 'The coin' : one.n + ' coins'}: V `, color: ink },
        {
          text: one.sum
            ? `${equals([one.sum, digits(one.sum, 2)])} ${small(one.sum, digits(one.sum, 2))}π ≈ ${stage.tidy(one.value)}`
            : '= 0',
          color: violet,
        },
      ],
    ],
    // 4. the coins stick out a little, and then there are twice as many
    [
      p.more[0] - 0.2,
      [
        {
          text: `${sum.n === 1 ? '1 coin' : sum.n + ' coins'}: V ${stage.same(sum.value)} `,
          color: violet,
        },
        { text: stage.tidy(sum.value), color: violet },
        { text: ' · error ', color: ink },
        { text: sign(m, sum.error), color: gray },
      ],
    ],
    // 5. the integral, and what it is
    [
      p.integral,
      [
        { text: 'V = π ', color: violet },
        {
          text: '∫',
          color: violet,
          up: nice(s.to),
          down: nice(s.from),
          ends: ease(t, p.integral + 0.85, p.integral + 1.05),
        },
        { text: ring ? ' (R² − r²) dx ' : ' f(x)² dx ', color: violet },
        ...(name
          ? [
              { text: `= ${name} `, color: ink, on: ease(t, p.integral + 1.1, p.integral + 1.4) },
              { text: `≈ ${stage.tidy(exact)}`, color: ink, on: ease(t, p.integral + 1.6, p.integral + 1.9) },
            ]
          : [
              {
                text: `${stage.same(exact)} ${stage.tidy(exact)}`,
                color: ink,
                on: ease(t, p.integral + 1.1, p.integral + 1.4),
              },
            ]),
      ],
    ],
  ]
  const places = {}
  // One slip leaves, and then the next one comes: two papers on top of each other would be a mess.
  variants.forEach(([from, parts], i) => {
    const next = variants[i + 1]?.[0] ?? Infinity,
      alpha = ease(t, from, from + 0.25) * (1 - ease(t, next - 0.25, next))
    if (alpha > 0)
      fade(alpha, () => {
        const spots = slip(parts, { wrap: true })
        if (i === 1) {
          places.terms = spots
          // A question mark waits where every number will land.
          terms.forEach((_, k) =>
            fade(1 - landed[k], () => text('?', ...spots[2 * k + 1], { size: 16, color: gray })),
          )
        }
        if (i === 4) places.integral = spots
      })
  })
  return places
}

export function drawFilm(s, m, fr, mo) {
  const { t, axis: K } = s,
    { p } = mo,
    list = coins(m.at, s.from, s.to, mo.m, s.rule).list.map((coin, k) => ({ ...coin, k })),
    w = world(fr),
    P = (x, y) => stage.spot(w(x, y))
  // The strips from Sums: the height at the place where it is read, as an orange dot with its number. The number stands
  // on the side of the curve that is away from the solid.
  const flat = ease(t, 1.1, 1.7) * (1 - ease(t, 2.9, 3.4))
  if (flat)
    fade(flat, () => {
      // A number that would lie on its neighbor stays out: narrow strips share their numbers.
      const shown = [],
        number = (string, x, y) => {
          const wide = textWidth(string, { size: 14.5 }) + 4
          if (shown.some(([u, v, other]) => abs(u - x) < (wide + other) / 2 && abs(v - y) < 18)) return
          shown.push([x, y, wide])
          text(string, x, y, { size: 14.5, color: words[0] })
        }
      list.forEach(({ x, R, r, a, b }, k) => {
        // The number stands straight out from the curve, away from the line (or toward it, for the hole). On a phone
        // the neighbors take turns, because a strip is narrow there.
        const h = 0.02 * (b - a),
          // The direction of the curve is read from inside the interval, and a curve without a value there points up.
          [u0] = [clamp(s.from, x - h, s.to - 2 * h)],
          reach = 22 + (narrow() && k % 2 ? 15 : 0),
          out = (y, way) => {
            const [near, far] = [u0, u0 + 2 * h].map((u) => P(u, K + y(u))),
              [dx, dy] = [far[0] - near[0], far[1] - near[1]],
              long = hypot(dx, dy),
              [px, py] = P(x, K + y(x)),
              [lx, ly] = P(x, K),
              flip = (dy / long) * (px - lx) - (dx / long) * (py - ly) < 0 ? -1 : 1,
              [ox, oy] = real(long) && long ? [dy / long, -dx / long] : [0, -1]
            return [px, py, ox * flip * way * reach, oy * flip * way * reach]
          },
          [px, py, ox, oy] = out((u) => m.at(u).R, 1)
        dot([px, py], marks[0])
        number(orange(R), px + ox, py + oy - 2)
        // The hole has its own radius, if there is room between it and the line for a number.
        if (m.hollow && r > 0) {
          const [qx, qy, ix, iy] = out((u) => m.at(u).r, -1)
          dot([qx, qy], marks[0])
          if (hypot(qx - P(x, K)[0], qy - P(x, K)[1]) > 38) number(orange(r), qx + ix, qy + iy - 2)
        }
      })
      const { a, b, thick } = list[0]
      bracket(P(a, K), P(b, K), 'width ' + small(thick, 3))
    })
  const places = slips(s, m, mo, list)
  // The coin that is counted: its radius, its thickness, and the calculation. A coin without a radius, or one before
  // the first that is explained (the film has no words for a speck), has nothing to show: only its number flies.
  const weighing = mo.weighing
  if (weighing && weighing.k >= mo.first && list[weighing.k].R) {
    const coin = list[weighing.k],
      [a, b] = span(s, mo, coin),
      lift = mo.lift * LIFT * m.top,
      show =
        ease(t, weighing.start, weighing.start + 0.25 * weighing.long) *
        (1 - ease(t, weighing.depart + 0.1 * weighing.long, weighing.end)),
      cx = (a + b) / 2,
      // The first coin that is explained gets words, the others only numbers
      first = weighing.k === mo.first
    fade(show, () => {
      const [R, r] = [coin.R, m.hollow ? coin.r : 0]
      if (s.cut) {
        stage.trace([w(cx, K + lift), w(cx, K + lift + r)], () => stage.eye()[2] > 0, marks[0], 3)
        stage.trace([w(cx, K + lift + r), w(cx, K + lift + R)], () => stage.eye()[2] > 0, marks[0], 3)
      }
      const [tx, ty] = P(cx, K + lift + (r + R) / 2),
        down = bracket(
          P(a, K + lift - R),
          P(b, K + lift - R),
          (first ? 'thickness ' : '') + small(coin.thick, 3),
        ),
        // The number stands on the free side of the spoke, not on the coins next to it.
        left = weighing.k < mo.m / 2,
        side = left ? 'right' : 'left'
      tag(
        (first ? (narrow() ? 'R = ' : r ? 'outer radius ' : 'radius ') : '') + orange(R),
        tx + (left ? -12 : 12),
        ty,
        words[0],
        side,
      )
      if (r > 0 && P(cx, K + lift + r / 2)[1] - ty > 34)
        tag(
          (first ? (narrow() ? 'r = ' : 'inner radius ') : '') + orange(r),
          tx + (left ? -12 : 12),
          P(cx, K + lift + r / 2)[1],
          words[0],
          side,
        )
      // The first two coins show their calculation. The numbers in it have one digit more than the result has, so
      // that a calculator gives the same result.
      if (weighing.k - mo.first < 2)
        note(
          [
            { text: r ? 'π · (' : 'π · ' },
            { text: small(R, 4) + '²', color: words[0] },
            ...(r ? [{ text: ' − ' }, { text: small(r, 4) + '²', color: words[0] }, { text: ')' }] : []),
            { text: ' · ' },
            { text: small(coin.thick, 4), color: words[1] },
            { text: ` ${equals([R, 4], [r, 4], [coin.thick, 4], [coin.of, digits(coin.of)])} ` },
            { text: word(coin.of), color: words[2] },
          ],
          [tx, narrow() ? margins.top + 104 : down + 38],
        )
    })
  }
  // The ends of the integral are the ends of the interval
  const bounds = places.integral?.[1]
  ;[s.from, s.to].forEach((x, i) => {
    if (!bounds) return
    const flight = (t - p.integral - 0.1 - 0.12 * i) / FLIGHT,
      [bx, by] = P(x + (i ? 1 : -1) * aside(s, w), K)
    if (flight <= 0)
      fade(ease(t, p.integral - 0.2, p.integral + 0.1), () =>
        text(nice(x), bx, by + 26, { size: 17, color: words[1] }),
      )
    else fly(nice(x), [bx, by + 26], [bounds[0] + 7, bounds[1] + (i ? -8 : 8)], flight, words[1])
  })
  // Every number that is on its way to the slip
  p.weighs.forEach((weigh, k) => {
    const coin = list[k],
      [a, b] = span(s, mo, coin),
      up = weigh === weighing ? mo.lift * LIFT * m.top : 0
    fly(
      word(coin.of),
      P((a + b) / 2, K + up + coin.R),
      places.terms?.[2 * k + 1],
      (t - weigh.depart) / FLIGHT,
      words[2],
    )
  })
}
