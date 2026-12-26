// Sphere, the film "Slice it". Flat strips from Sums spin into coins, the coins move apart, every coin gives its
// number to the slip of paper, the numbers add up, thinner coins make the error smaller, and in the end the sum
// is an integral and the coins melt into the ball. Everything here is a pure function of the state and of the film
// time `s.t`, so that a hand can stop the film anywhere and drag it back.
import {
  marks,
  words,
  ink,
  gray,
  ease,
  clamp,
  mix,
  fade,
  narrow,
  path,
  dot,
  text,
  textWidth,
  tag,
  W,
  H,
  margins,
} from './paper.js'
import { slip, fly, paper, small, equals } from './calculus.js'
import { coins, volume, written, unitsOf } from './ball.mjs'
import * as stage from './stage.js'
import * as S from './solids.mjs'

const { sqrt, max, min, floor, log10, PI } = Math,
  TAU = 2 * PI,
  names = { left: 'left', mid: 'middle', right: 'right' }

// ── The plan of the film ────────────────────────────────────────────────────
// How many coins carry the numbers: the ones that people have, but at most 8, because a film with 40 numbers
// is not one that anybody can follow.
export const few = (s) => clamp(1, s.n, 8)
// The Left rule reads the first coin at its left end, where the ball has no radius. That coin is not a coin, so the
// second one is the first that the film explains.
// (The tab Spin knows better, because its first coin can have a radius: it says `lead` itself.)
export const lead = (s) => s.lead ?? (s.rule === 'left' && few(s) > 1 ? 1 : 0)
// The coins double until there are 64, or more than that would come: 8, 16, 32, 64.
export function ladder(m) {
  const list = [m]
  while (list.at(-1) * 2 <= 64) list.push(list.at(-1) * 2)
  return list
}
// How long each coin takes while its volume is counted. The first one that is explained takes long, the others go
// faster. A number needs 0.75 s to fly to the slip, as everywhere on the site.
const slot = [1.3, 0.5, 0.36, 0.3, 0.28, 0.28, 0.28, 0.28],
  FLIGHT = 0.75
export { FLIGHT }
// All the moments of the film, in seconds. Only the number of coins with numbers and the first one to explain change them.
export function plan(m, first = 0) {
  let at = 5.3
  const weighs = Array.from({ length: m }, (_, k) => {
      const long = slot[k < first ? slot.length - 1 : k - first],
        start = at,
        depart = start + 0.6 * long
      at += long
      return { k, start, long, end: at, depart, land: depart + FLIGHT }
    }),
    land = weighs.at(-1).land,
    more = land + 1.8,
    melt = more + 2.8
  return {
    weighs,
    // The coins close, and the sum is written
    add: [land + 0.1, land + 0.8],
    total: land + 0.35,
    more: [more, more + 2],
    melt: [melt, melt + 1.1],
    // The integral writes itself while the coins melt.
    integral: melt - 0.1,
    end: Math.round((melt - 0.1 + 2.5) * 10) / 10,
  }
}
export const lasts = (s) => plan(few(s), lead(s)).end

// ── What the film does at this moment ───────────────────────────────────────
// `spun(k, n)`: how far coin k of n has spun, from a flat strip (0) to a whole coin (1). `pull`: the gap between
// coins as a share of their thickness. `glass`: how much of the ball's skin shows. `front`: the camera in front of
// the strips, as in Sums, and back for the spin. `stack`: how many coins are drawn, and where the new ones come from.
export function moment(s) {
  const { t } = s,
    m = few(s),
    first = lead(s),
    p = plan(m, first),
    counts = ladder(m),
    steps = counts.length - 1,
    [a, b] = p.more,
    long = (b - a) / steps,
    // The doublings that are done, and how far the next one is. The melt is one more step.
    grown = [
      ...Array.from({ length: steps }, (_, j) => ease(t, a + j * long, a + j * long + 0.65 * long)),
      ease(t, ...p.melt),
    ],
    sum = grown.reduce((all, g) => all + g, 0),
    done = min(steps + 1, floor(sum + 1e-9)),
    morph = done <= steps ? sum - done : 0,
    weighing = p.weighs.find(({ start, end }) => t >= start && t < end)
  return {
    t,
    m,
    p,
    first,
    counts,
    spun: (k, n) => {
      const late = (0.6 * k) / max(1, n - 1)
      return t < 2 ? 1 - ease(t, 0, 0.9) : ease(t, 2.7 + late, 3.8 + late)
    },
    pull: 0.9 * (ease(t, 4.5, 5.2) - ease(t, ...p.add)),
    glass: clamp(
      0,
      1 - ease(t, 0, 0.8) + ease(t, 3.8, 4.5) - ease(t, 4.6, 5.1) + ease(t, p.add[0], p.add[1] + 0.2),
      1,
    ),
    front: ease(t, 0, 0.9) - ease(t, 2.5, 3.9),
    room: ease(t, 0.9, 1.5),
    // The coins that are drawn, and the coins that they come from
    stack: {
      n: (counts[min(done, steps)] ?? 1) * (morph || done > steps ? 2 : 1),
      from: counts[min(done, steps)] ?? 1,
      share: morph || done > steps ? morph || 1 : 1,
    },
    // The coins whose sum the page shows: the doublings that are done
    sum: counts[min(done, steps)],
    smooth: grown.at(-1),
    ball: t >= p.melt[1],
    weighing,
    lift: weighing
      ? ease(t, weighing.start, weighing.start + 0.3 * weighing.long) - ease(t, weighing.depart, weighing.end)
      : 0,
  }
}
// How far along the axis the outer coins reach, when they are apart. A ball is as long as it is high, and a solid
// that is not has its own `half` length.
export const reaches = ({ r, half = r }, { m, pull }) => half + (((m - 1) / 2) * pull * 2 * half) / m
// The camera of the film: the visitor's view plus this. In front of the strips, closer, and with the middle of
// the strips in the middle of the paper. Later, room at the top for the slip of paper, and the coins that are
// apart stay on the paper.
export function look(s, mo) {
  const { r } = s,
    film = {
      yaw: -20 * mo.front,
      pitch: -8 * mo.front,
      scale:
        (1 + (s.flat ?? 0.2) * mo.front) *
        (1 - 0.12 * mo.room) *
        (1 - (1 - (s.coin ?? 1)) * ease(s.t, 3.8, 4.5)),
      shift: [0, (s.up ?? 0.5 * r) * mo.front, 0],
      down: 48 * mo.room + (narrow() ? 26 * mo.room : 0),
    }
  if (!mo.pull) return film
  // The whole row of coins must fit between the sides of the paper. Turned past 90°, the left end of the row
  // is on the right, so on each side the end that reaches farther counts, not the end with that name.
  const camera = stage.view(s, film),
    reach = reaches(s, mo),
    middle = S.project(camera, [0, 0, 0]).x,
    ends = [-1, 1].map((side) => S.project(camera, [side * reach, 0, 0]).x - middle),
    room = narrow() ? 8 : 20,
    share = min(1, (middle - room) / max(1, -min(...ends)), (W - room - middle) / max(1, ...ends))
  return { ...film, scale: film.scale * share }
}

// ── The solids ──────────────────────────────────────────────────────────────
// How high the coin that is counted rises, as a share of the radius
export const LIFT = 0.2,
  tint = (n, k) => (n > 16 ? S.VIOLET : [S.VIOLET, S.LIGHT_VIOLET][k % 2])
// The coins of the ball: n slices around the x-axis, a quarter cut away if the layer says so. A doubling is a
// share of the way from half as many coins: every coin starts with the radius and the color of its parent.
export function stack(s, { stack: { n, from, share }, spun, pull, smooth, lift, weighing }, alpha = 1) {
  const { r, rule, cut } = s,
    f = (x) => sqrt(max(0, r * r - x * x)),
    all = S.slices(f, -r, r, n, { rule: names[rule], pull, colors: [S.VIOLET], smooth, alpha }),
    old = share < 1 ? coins(r, from, rule).list : []
  all.forEach((part, k) => {
    const color = tint(n, k)
    // A quarter of the turn is missing, or none. The strip lies where the quarter ends, and sweeps toward the back.
    part.keep = [TAU - spun(k, n) * (cut ? 1.5 * PI : TAU), TAU]
    if (share < 1) {
      part.radius = part.radius.map((now) => old[k >> 1].radius + (now - old[k >> 1].radius) * share)
      part.color = mix(S.rgb(tint(from, k >> 1)), S.rgb(color), share)
    } else part.color = color
  })
  if (weighing && lift) all[weighing.k].at = [lift * LIFT * r, 0]
  return all
}
// The exact ball, cut like the coins
const ball = (s) => S.ballPiece({ radius: s.r, keep: s.cut ? [PI / 2, TAU] : [0, TAU] })
export function solids(s, mo) {
  // A film that starts with fewer coins than the visitor has fades from their stack into its own.
  const swap = s.t && s.n > mo.m ? ease(s.t, 0, 0.35) : 1,
    yours = { ...mo, stack: { n: s.n, from: s.n, share: 1 } }
  return [
    stage.table(s.r),
    mo.ball ? ball(s) : swap < 1 ? [stack(s, mo, swap), stack(s, yours, 1 - swap)] : stack(s, mo),
    // The layer decides if there is glass, and the film fades it in and out.
    s.glass && mo.glass > 0.01 ? S.ball({ radius: s.r, alpha: 0.05 * mo.glass, rim: 1.2 * mo.glass }) : [],
  ]
}

// ── Lines and numbers over the picture ──────────────────────────────────────
const place = (x, y, z = 0) => stage.spot([x, y, z])
// Where the coin k is along the axis, from its left end to its right end, with the gap that the coins have
export function span(s, mo, coin) {
  const shift = (coin.k - (mo.m - 1) / 2) * mo.pull * coin.thick
  return [coin.a + shift, coin.b + shift]
}
// A short colored calculation on a slip of paper, over the picture. A view that is turned can bring the coin
// below the caption or into the corner of the round turn button, but the slip does not follow it there.
export function note(parts, [x, wanted]) {
  const y = min(wanted, H - margins.bottom - 20),
    sizes = parts.map(({ text: word }) => textWidth(word, { size: 15, weight: 700 })),
    wide = sizes.reduce((a, b) => a + b, 0),
    left = clamp(24, x - wide / 2, W - 74 - wide)
  paper(left, y, wide)
  let at = left
  parts.forEach(({ text: word, color = ink }, i) => {
    text(word, at, y + 1, { size: 15, weight: 700, color, align: 'left' })
    at += sizes[i]
  })
}
// A bracket below a stretch of the axis, with its number on a slip of paper
export function bracket([ax, ay], [bx, by], label, color = marks[1]) {
  const under = max(ay, by) + 24
  path(
    [
      [ax + 2, under - 8],
      [ax + 2, under],
      [bx - 2, under],
      [bx - 2, under - 8],
    ],
    color,
    2,
  )
  tag(label, (ax + bx) / 2, under + 18, words[1])
  return under + 18
}
const orange = (n) => stage.tidy(n),
  // r² as a number, unless that number is too long: 4, 6.25, but 1737.4² for a moon
  square = (r) => (small(r * r).length <= 6 ? small(r * r) : small(r) + '²')

// The slip of paper at the top, in the variants of the film: the question, the numbers that come in, the sum, the
// error of the sum, and the integral. Each one fades into the next.
function slips(s, mo, list) {
  const { t } = s,
    { p } = mo,
    one = coins(s.r, mo.m, s.rule),
    sum = coins(s.r, mo.sum, s.rule),
    terms = list.map(({ of }) => word(of)),
    // A number that is written in full is exact, and then so is the sum of the numbers.
    equal = equals(...list.map(({ of }) => [of, digits(of)])),
    landed = p.weighs.map(({ land }) => (t - land + FLIGHT) / FLIGHT >= 1),
    exact = volume(s.r),
    total = written(exact, stage.tidy),
    units = unitsOf(s.ball),
    error = sum.error,
    sign = (n) => (Math.abs(n) < 1e-9 * exact.value ? '0' : (n > 0 ? '+' : '') + stage.tidy(n)),
    violet = words[2]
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
          // The sum of nothing is 0, and not 0π = 0.
          text: one.sum.value
            ? stage.pi(one.sum, units?.volume).replace(/^(?!≈)/, '= ')
            : '= 0' + (units ? ' ' + units.volume : ''),
          color: violet,
        },
      ],
    ],
    // 4. the coins stick out a little, and then there are twice as many
    [
      p.more[0] - 0.2,
      [
        {
          text: `${sum.n === 1 ? '1 coin' : sum.n + ' coins'}: V ${stage.same(sum.sum.value)} `,
          color: violet,
        },
        { text: stage.tidy(sum.sum.value), color: violet },
        { text: ' · error ', color: ink },
        { text: sign(error), color: gray },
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
          up: small(s.r),
          down: '−' + small(s.r),
          ends: ease(t, p.integral + 0.85, p.integral + 1.05),
        },
        { text: ` (${square(s.r)} − x²) dx `, color: violet },
        ...(total.exact
          ? [
              {
                text: `= ${total.text}${units ? ' ' + units.volume : ''} `,
                color: ink,
                on: ease(t, p.integral + 1.1, p.integral + 1.4),
              },
              { text: '= 4/3 πr³', color: ink, on: ease(t, p.integral + 1.6, p.integral + 1.9) },
            ]
          : [
              { text: '= 4/3 πr³ ', color: ink, on: ease(t, p.integral + 1.1, p.integral + 1.4) },
              {
                text: `≈ ${total.rounded}${units ? ' ' + units.volume : ''}`,
                color: ink,
                on: ease(t, p.integral + 1.6, p.integral + 1.9),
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

export function draw(s, mo) {
  const { r, rule, t } = s,
    { p } = mo,
    list = coins(r, mo.m, rule).list.map((coin, k) => ({ ...coin, k, thick: coin.b - coin.a })),
    center = place(0, 0),
    // A real ball has lengths with a unit, and the first numbers say which.
    length = unitsOf(s.ball) ? ' ' + unitsOf(s.ball).length : ''
  // The strips from Sums: the height at the place where it is read, as an orange dot with its number
  const flat = ease(t, 1.1, 1.7) * (1 - ease(t, 2.9, 3.4))
  if (flat)
    fade(flat, () => {
      list.forEach(({ x, radius }, k) => {
        const [px, py] = place(x, radius),
          [dx, dy] = [px - center[0], py - center[1]],
          far = Math.hypot(dx, dy) || 1,
          // On a phone the strips are too narrow for their numbers to stand side by side.
          out = 22 + (narrow() && k % 2 ? 15 : 0)
        dot([px, py], marks[0])
        text(orange(radius), px + (dx / far) * out, py + (dy / far) * out - 2, {
          size: 14.5,
          color: words[0],
        })
      })
      const [a, b] = [list[0].a, list[0].b]
      bracket(place(a, 0), place(b, 0), 'width ' + small(b - a, 3) + length)
    })
  const places = slips(s, mo, list)
  // The coin that is counted: its radius, its thickness, and the calculation. A coin without a radius has nothing
  // to show: only its number, 0, flies.
  const w = mo.weighing
  if (w && list[w.k].radius) {
    const coin = list[w.k],
      [a, b] = span(s, mo, coin),
      lift = mo.lift * LIFT * r,
      show = ease(t, w.start, w.start + 0.25 * w.long) * (1 - ease(t, w.depart + 0.1 * w.long, w.end)),
      cx = (a + b) / 2,
      // The first coin that is explained gets words, the others only numbers
      first = w.k === mo.first
    fade(show, () => {
      if (s.cut)
        stage.trace(
          [
            [cx, lift, 0],
            [cx, lift + coin.radius, 0],
          ],
          () => stage.eye()[2] > 0,
          marks[0],
          3,
        )
      const [tx, ty] = place(cx, lift + coin.radius / 2),
        down = bracket(
          place(a, lift - coin.radius),
          place(b, lift - coin.radius),
          (first ? 'thickness ' : '') + small(coin.thick, 3) + (first ? length : ''),
        )
      // The number stands on the free side of the spoke, not on the coins next to it.
      const left = w.k < mo.m / 2
      tag(
        (first ? 'radius ' : '') + orange(coin.radius) + (first ? length : ''),
        tx + (left ? -12 : 12),
        ty,
        words[0],
        left ? 'right' : 'left',
      )
      // The first two coins show their calculation. The numbers in it have one digit more than the result has, so
      // that a calculator gives the same result.
      if (w.k - mo.first < 2)
        note(
          [
            { text: 'π · ' },
            { text: small(coin.radius, 4) + '²', color: words[0] },
            { text: ' · ' },
            { text: small(coin.thick, 4), color: words[1] },
            { text: ` ${equals([coin.radius, 4], [coin.thick, 4], [coin.of, digits(coin.of)])} ` },
            { text: word(coin.of), color: words[2] },
          ],
          [tx, narrow() ? margins.top + 104 : down + 38],
        )
    })
  }
  // The ends of the integral are the ends of the ball
  const bounds = places.integral?.[1]
  ;[-1, 1].forEach((side, i) => {
    if (!bounds) return
    const flight = (t - p.integral - 0.1 - 0.12 * i) / FLIGHT,
      string = side < 0 ? '−' + small(r) : small(r),
      [bx, by] = place(side * r, 0)
    if (flight <= 0)
      fade(ease(t, p.integral - 0.2, p.integral + 0.1), () =>
        text(string, bx, by + 26, { size: 17, color: words[1] }),
      )
    else fly(string, [bx, by + 26], [bounds[0] + 7, bounds[1] + (side < 0 ? 8 : -8)], flight, words[1])
  })
  // Every number that is on its way to the slip
  p.weighs.forEach((weigh, k) => {
    const coin = list[k],
      [a, b] = span(s, mo, coin),
      up = weigh === w ? mo.lift * LIFT * r : 0
    fly(
      word(coin.of),
      place((a + b) / 2, up + coin.radius),
      places.terms?.[2 * k + 1],
      (t - weigh.depart) / FLIGHT,
      words[2],
    )
  })
}
// The volume of a coin, in units of π. Three digits are enough for a number on a slip: 0.469, 5.376, 78.1, 203. The
// terms of the sum then add up to the sum, as far as the sum is written.
export const digits = (of) => (!of ? 0 : of < 1 ? 2 - floor(log10(of)) : of < 10 ? 3 : of < 100 ? 1 : 0),
  word = (of) => (of ? small(of, digits(of)) + 'π' : '0')

// ── Words ───────────────────────────────────────────────────────────────────
const count = ['One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight']
// What the caption says at this moment, in at most 60 letters
export function caption(s, { t, m, p, first }) {
  const many = m > 1
  if (t < 2.7)
    return many
      ? `${count[m - 1]} strips under the curve. You know them from Sums`
      : 'One strip under the curve. You know it from Sums'
  if (t < 4.5)
    return many
      ? 'Spin them around the x-axis, and each one is a coin'
      : 'Spin it around the x-axis, and it is a coin'
  if (t < p.weighs[first].end) return 'A coin is π · R² · thickness'
  if (t < p.total)
    return many ? 'Every coin hands its volume to the sum' : 'The coin hands its volume to the sum'
  if (t < p.more[0] - 0.2) {
    const { value } = coins(s.r, m, s.rule).sum
    return `The coins add up to ${value ? 'about ' : ''}${stage.tidy(value)}`
  }
  if (t < p.integral) return 'Twice as many coins: the error is 4 times smaller'
  if (t < p.integral + 1.6) return 'R² = r² − x² by Pythagoras, so the sum is an integral'
  return 'The 1/3 comes from the integral of x²: it is x³/3'
}
