// Circle, first part: the film and the picture. A circle that is 1 wide rolls one turn and lays its rim on the
// number line. The rim is cut into slices, and the slices show where its end is. The straight edges of the
// slices are shortcuts, so together they are shorter than the rim. The pieces around the slices are a detour,
// so together they are longer. Every cut in two brings the two closer, and π lies between them.
import {
  marks,
  words,
  ink,
  gray,
  clamp,
  ease,
  ctx,
  mix,
  fade,
  guard,
  calm,
  move,
  W,
  H,
  view,
  margins,
  sheet,
  at,
  line,
  path,
  disc,
  dot,
  text,
  textWidth,
} from './paper.js'
import { bounds, certain, shared, doublings, roll, onRim, half } from './slices.mjs'
import { superscript } from './functions.mjs'
import { hunters } from './rounds.mjs'
import { drawSlice, ground, mark, shades, edge } from './pie.js'
import { small, paper, update } from './calculus.js'

const { PI, sin, cos, tan, min, max } = Math,
  // The circle is 1 wide.
  r = 0.5,
  // What the paper shows of the number line
  across = [-0.45, 4.15]

// ── The film ────────────────────────────────────────────────────────────────
// The film begins with six slices, a hexagon. Then every slice is cut in two, four times: Archimedes did the same
// and ended with 96. The seconds of every step: `cuts` has, for every cut, the moment that it begins, the moment
// that the halves stand apart, and the moment that both ways around have settled on their new numbers.
// With more slices than `most`, a hand cannot cut any more: the roots of this page have 70 digits.
export const most = 2 ** 100,
  first = 6,
  end = 17.9,
  time = {
    roll: [0.4, 3.4],
    land: [3.4, 3.8],
    // The width of the circle, laid along the rim three times, and then a bit more
    widths: [
      [3.9, 4.4],
      [4.3, 4.8],
      [4.7, 5.2],
      [5.1, 5.6],
    ],
    leave: [5.8, 6.0],
    edges: [6.0, 6.4],
    gather: [6.4, 7.7],
    inside: [7.6, 8.0],
    glass: [7.9, 8.5],
    big: [8.9, 9.6],
    around: [9.0, 9.5],
    spread: [9.6, 10.9],
    outside: [10.8, 11.2],
    figure: [11.7, 12.4],
    cuts: [
      [13.5, 14.0, 14.4],
      [14.5, 14.9, 15.2],
      [15.3, 15.6, 15.9],
      [16.0, 16.3, 16.6],
    ],
    lit: [16.7, 17.1],
  },
  // Where one step ends and the next one begins: the places for "One step"
  stops = [
    time.land[1],
    time.widths[3][1] + 0.1,
    time.glass[1] + 0.2,
    time.outside[1] + 0.3,
    time.figure[1] + 0.1,
    14.4,
    15.2,
    15.9,
    end,
  ]
const ease2 = (t, [a, b]) => ease(t, a, b),
  // At the end of its turn, the wheel has everything to show. By hand, it comes in with the last bit of the turn.
  finish = (x) => ease(x, PI - 0.3, PI)

// A cut that a hand has asked for stops with the tab.
export const forget = () => (opening = null)
// A cut in two that a hand has asked for. `step` goes from 0 to 2: the halves stand apart, and then the numbers settle.
let opening = null
export function cutByHand(s) {
  const n = s.sides / 2
  if (calm.matches || s.x < PI - 1e-9) return (opening = null)
  const own = (opening = { n, step: 0 })
  // The panel and the caption follow the picture.
  update(s)
  move((ms) => {
    own.step = min(2, own.step + ms / 600)
    // At the end, the picture is the one that the number of slices alone draws.
    if (own.step === 2 && opening === own) opening = null
    update(s)
    return own.step === 2
  })
}

// Everything that moves, at this moment. `n` slices, of which `cut` has been cut in two already. The two ways
// around are those of `lo` slices and of `hi` slices, `m` of the way from the first to the second. `top` is the
// number of slices in the last row of the table.
export function look(s) {
  const { t } = s
  if (!t) {
    const done = finish(s.x),
      held = opening && opening.n * 2 === s.sides ? opening : null,
      n = held ? held.n : s.sides,
      m = held ? ease(held.step, 1, 2) : 0
    return {
      x: s.x,
      n,
      cut: held ? ease(held.step, 0, 1) : 0,
      lo: n,
      hi: held ? 2 * n : n,
      m,
      edges: done,
      gather: done,
      around: done,
      spread: done,
      widths: [0, 0, 0, 0],
      big: done,
      figure: done,
      glass: done,
      pi: done,
      inside: done,
      outside: done,
      lit: done,
      // The numbers wait until the circle has made its turn, by a hand or by the film.
      top: !s.own || s.x < PI - 1e-9 ? 0 : held && m < 0.5 ? n : s.sides,
    }
  }
  const split = time.cuts.map(([, b]) => t >= b).filter(Boolean).length,
    going = time.cuts.findIndex(([a, b]) => t >= a && t < b),
    n = first * 2 ** (going < 0 ? split : going),
    m = split ? ease(t, time.cuts[split - 1][1], time.cuts[split - 1][2]) : 0,
    shown = t >= time.outside[1] - 0.2
  return {
    x: PI * ease2(t, time.roll),
    n,
    cut: going < 0 ? 0 : ease(t, time.cuts[going][0], time.cuts[going][1]),
    // When the numbers have settled, they are those of one number of slices alone.
    lo: first * 2 ** max(0, m === 1 ? split : split - 1),
    hi: first * 2 ** split,
    m: m === 1 ? 0 : m,
    edges: ease2(t, time.edges),
    gather: ease2(t, time.gather),
    around: ease2(t, time.around),
    spread: ease2(t, time.spread),
    widths: time.widths.map((when) => ease2(t, when) * (1 - ease2(t, time.leave))),
    figure: ease2(t, time.figure),
    big: ease2(t, time.big),
    glass: ease2(t, time.glass),
    pi: ease2(t, time.land),
    inside: ease2(t, time.inside),
    outside: ease2(t, time.outside),
    lit: ease2(t, time.lit),
    top: !shown ? 0 : split && m >= 0.5 ? first * 2 ** split : first * 2 ** max(0, split - 1),
  }
}
// What a hand takes over when it stops the film: the wheel, and the number of slices at this moment
export const adopt = (s) => {
  const { x, n, cut } = look(s)
  return { x, sides: cut > 0.5 ? 2 * n : n, own: true }
}
// The two ways around at this moment, between the numbers of `lo` slices and of `hi` slices
export function ways(f) {
  const [a, b] = [f.lo, f.hi].map(bounds)
  return {
    inside: a.inside + (b.inside - a.inside) * f.m,
    outside: a.outside + (b.outside - a.outside) * f.m,
  }
}

// The slices as they stand on the line, or on the wheel. In a cut, every slice is two halves that roll apart:
// each one has the rim in the same place, so it turns upright and moves a quarter of a piece to its side.
// A half has the shade of its slice at first, and takes the shade of its own place while it rolls apart.
const rgb = (color) => [1, 3, 5].map((at) => parseInt(color.slice(at, at + 2), 16))
export function teeth(n, x, cut) {
  if (!cut) return roll(n, r, x).map((slice, i) => ({ ...slice, fill: shades[i % 2] }))
  const part = PI / n
  return Array.from({ length: 2 * n }, (_, j) => {
    const side = j % 2 ? 1 : -1,
      turn = side * (PI / (2 * n)) * (1 - cut),
      fill = `rgb(${mix(rgb(shades[(j >> 1) % 2]), rgb(shades[j % 2]), cut).map(Math.round)})`
    return { tip: [(j >> 1) * part + part / 2 + (side * part) / 4 - r * turn, r], turn, stands: !turn, fill }
  })
}
// What the glass shows of the line: as many numbers to each side of π as this. The ends of both ways around come closer
// as 1 ÷ n, but with few slices they are far apart, and the window must still hold both.
export const lens = (n) => max(2.52 / n, 1.25 * (bounds(n).outside - PI))

// ── The words ───────────────────────────────────────────────────────────────
// A number of slices: with commas, and a power of two when it is very large
export function count(n) {
  const how = n >= 1e12 && doublings(n)
  return how
    ? how.from === 4
      ? '2' + superscript(how.times + 2)
      : '3·2' + superscript(how.times)
    : (n < 2 ** 53 ? n : BigInt(n)).toLocaleString('en-US')
}
const numbers = (n) => certain(n, 4),
  // What the page says about π for n slices: two numbers around it, or, when they are long, the digits that they share
  both = (n) =>
    places(n) <= 6
      ? `${certain(n, places(n)).low} < π < ${certain(n, places(n)).high}`
      : `π = ${bounds(n).known.slice(0, 40)}…`
export function caption(s) {
  const f = look(s),
    { t } = s,
    { low, high } = numbers(f.top || f.n)
  if (!t) return f.top ? `${count(f.top)} slices: ${both(f.top)}` : 'A circle that is 1 wide'
  // A step of the film has a sentence for as long as the eyes need.
  if (t < time.roll[1]) return 'A circle that is 1 wide rolls along the number line'
  // A sentence changes when its picture does, and says why: a straight edge is a shortcut, a piece around a detour.
  if (t < time.edges[0]) return 'The rim is now π long: its width fits 3 times, and a bit more'
  if (t < time.spread[0]) return `The ${first} straight edges are shortcuts, so ${plain(low)} < π`
  if (t < time.figure[0]) return `The ${first} pieces around are a detour, so π < ${high}`
  if (!f.top || f.top === first) return `So π is between ${plain(low)} and ${high}. Cut every slice in two`
  if (t >= time.lit[0]) return `Both start with ${shared(low, high)}, so π starts with ${shared(low, high)}`
  return `${count(f.top)} slices: ${both(f.top)}`
}

// ── The room ────────────────────────────────────────────────────────────────
// The line, the rows of straight edges and of pieces below it, and in the free band above the wheel, the large
// slice and the glass. Everything is in pixels of the paper, so that a phone and a laptop have the same picture.
function room(note = []) {
  // The caption below can be a pixel higher or lower with its words. The picture must not move with it.
  const { side, top } = margins,
    bottom = Math.ceil(margins.bottom / 12) * 12,
    wide = W - 2 * side,
    k = wide / (across[1] - across[0]),
    ground = H - bottom - 62,
    // A fact about an example takes a few lines at the top.
    ceiling = top + 2 + (note.length ? 17 * note.length + 12 : 0),
    // Only the ghost of the wheel is in the way up there, and the hand on its middle.
    floor = ground - k * r - 30,
    band = floor - ceiling,
    // On tall paper, the slice and the glass lie above each other.
    tall = band > 330 && wide < 520,
    glassW = clamp(170, tall ? wide : wide * 0.46, 280),
    glassH = clamp(92, band * 0.55, 120),
    slice = tall
      ? { x: side, y: ceiling, w: wide, h: band - glassH - 16 }
      : { x: side, y: ceiling, w: wide - glassW - 14, h: band },
    // The glass is in the middle of the free band, and its tail points down to the rows.
    glass = tall
      ? { x: side + (wide - glassW) / 2, y: floor - glassH, w: glassW, h: glassH }
      : { x: W - side - glassW, y: ceiling + (band - glassH) / 2 + 6, w: glassW, h: glassH }
  return { k, ground, rows: [ground + 15, ground + 33], floor, slice, glass }
}

// ── The drawing ─────────────────────────────────────────────────────────────
const noteStyle = { size: 13, weight: 600 }
// A text in lines that are not wider than `width`
function wrap(string, width) {
  const lines = []
  let line = ''
  for (const word of string.split(' ')) {
    const next = line ? line + ' ' + word : word
    if (line && textWidth(next, noteStyle) > width) {
      lines.push(line)
      line = word
    } else line = next
  }
  return [...lines, line]
}
export function draw(s, grip) {
  const f = look(s),
    { x, n } = f,
    fact = !s.t && hunters.find(({ name, sides }) => name === s.who && sides === s.sides)?.says,
    note = fact ? wrap(fact, W - 2 * margins.side) : [],
    fr = room(note),
    { k } = fr,
    high = H - margins.top - margins.bottom,
    // The sheet puts the ground where `room` wants it.
    middle = (fr.ground - margins.top - high / 2) / k
  sheet(across, [middle - high / (2 * k), middle + high / (2 * k)], { equal: true, axes: false, film: true })
  const X = (u) => view.sx(u),
    Y = view.sy(0),
    gone = 1 - f.figure,
    // The numbers of the line make room for the rows below it.
    low = 20 + 14 * max(f.edges, f.gather) + 18 * max(f.around, f.spread)
  ground(-0.35, 4.05, 0, { low })
  guard()
  line(at(0, 0), at(x, 0), marks[1], 5)
  fade(f.around * gone, () => around(f, X, Y, k))
  // Nobody can see more than 96 slices, and from there a cut shows only in the numbers.
  const shown = min(n, 96),
    open = n < 96 && f.cut > 0
  teeth(shown, x, open ? f.cut : 0).forEach((slice) =>
    drawSlice(slice, r, open ? 2 * shown : shown, { fill: slice.fill }),
  )
  fade(f.edges * gone, () => edges(f, X, Y, k))
  wheel(s, f, grip, X, k)
  fade(f.pi, () => place(fr, X, Y))
  widths(f, X, Y, k)
  note.forEach((line, i) =>
    text(line, margins.side, margins.top + 12 + 17 * i, { ...noteStyle, color: ink, align: 'left' }),
  )
  rows(f, fr, X, Y, k)
  tags(f, fr, X)
  if (f.big) bigSlice(f, fr, X, Y, k)
  if (f.figure) figure(f, fr)
  // The colors mean the same on the slice and on the circle.
  legend(
    fr.slice,
    max((1 - ease(f.figure, 0, 0.5)) * ease(f.big, 0.6, 1), ease(f.figure, 0.5, 1)),
    where(fr.slice).legend,
  )
  if (f.glass) glass(f, fr, X, Y, k)
}
// The wheel: its rim, its middle, and the orange point that was on the line at the start. At the end of the turn, the
// wheel is empty and fades. A hand can still take it by its middle and roll it back.
function wheel(s, f, grip, X, k) {
  const alone = 1 - 0.88 * f.pi,
    hub = at(f.x, r)
  // The orange point is the end of the width of the circle. The width turns with the wheel.
  const point = { tip: [f.x, r], turn: -f.x / r }
  fade(alone, () => {
    disc(hub, k * r, null, '#a9a6c4', 1.6)
    line(at(...onRim(point, r)), at(...onRim({ ...point, turn: point.turn + PI }, r)), marks[0], 3)
  })
  // Its width, as long as the wheel is whole: 1
  fade(1 - f.pi, () => {
    const y = view.sy(0) - 2 * k * r - 16,
      [left, right] = [X(f.x - r), X(f.x + r)]
    line([left, y], [right, y], marks[0], 2)
    for (const px of [left, right]) line([px, y - 5], [px, y + 5], marks[0], 2)
    text('1', (left + right) / 2, y - 14, { size: 16, weight: 760, color: words[0] })
  })
  mark(at(...onRim(point, r)))
  // The handle comes back while the film ends, so that it does not appear out of nowhere.
  const free = s.t ? ease(s.t, end - 0.5, end) : 1
  grip(hub, 48, free)
  if (free < 1) fade(alone, () => dot(hub, marks[0]))
}
// The width of the circle, laid along the rim one piece after the other: three of them, and a bit more
function widths(f, X, Y, k) {
  const y = Y - k * r - 28
  f.widths.forEach((g, i) => {
    if (!g) return
    const bit = i === 3,
      long = bit ? PI - 3 : 1,
      [a, b] = [X(i) + 1.5, X(i + long * g) - 1.5]
    if (b > a) line([a, y], [b, y], marks[0], 5)
    const label = ease(g, 0.75, 1)
    fade(label, () =>
      text(bit ? 'a bit' : String(i + 1), X(i + long / 2), y - 17, {
        size: bit ? 13.5 : 16,
        weight: 760,
        color: words[0],
      }),
    )
  })
}
// The place where the rim ends
function place(fr, X, Y) {
  const x = X(PI)
  line([x, Y], [x, fr.rows[1] + 12], marks[1] + 'b0', 1.4, { dash: [3, 5] })
  text('π', x + 10, Y - 15, { size: 21, weight: 800, color: words[1], align: 'left' })
}
// The straight edges as they stand on the slices: a short orange bar at the foot of every slice
function edges(f, X, Y, k) {
  const { n } = f
  if (n > 24) return
  for (let i = 0; i < n; i++) {
    const c = (i + 0.5) * (PI / n),
      lift = k * r * (1 - cos(half(n))),
      w = (k * bounds(n).inside) / n / 2
    line([X(c) - w, Y - lift], [X(c) + w, Y - lift], marks[0], 3.4)
  }
}
// The pieces around the slices: a triangle around every slice, as high as the slice, down to the line
function around(f, X, Y, k) {
  const { n } = f
  if (n > 24) return
  const o = bounds(n).outside / n
  for (let i = 0; i < n; i++) {
    const c = (i + 0.5) * (PI / n)
    path([at(c, r), at(c - o / 2, 0), at(c + o / 2, 0)], marks[2], 1.5, { fill: '#7757fa14', dash: [5, 4] })
  }
}
// The two rows below the line: the straight edges, and the pieces around, end to end
function rows(f, fr, X, Y, k) {
  const { inside, outside } = ways(f),
    { n } = f
  for (const [kind, total, g, color, y] of [
    ['in', inside, f.gather, marks[0], fr.rows[0]],
    ['out', outside, f.spread, marks[2], fr.rows[1]],
  ]) {
    if (!g) continue
    const piece = total / n
    if (g < 1 && n <= 24) {
      // The pieces come in softly: the violet ones would lie on the teal rim, and the orange ones on their edges.
      fade(ease(g, 0, 0.1), () => {
        for (let i = 0; i < n; i++) {
          const own = ease(g, (0.5 * i) / n, 0.5 + (0.5 * i) / n),
            start = (i + 0.5) * (PI / n),
            [px, py] = mix(
              [X(start), kind === 'in' ? Y - k * r * (1 - cos(half(n))) : Y],
              [X((i + 0.5) * piece), y],
              own,
            )
          line([px - (k * piece) / 2 + 1, py], [px + (k * piece) / 2 - 1, py], color, 5)
        }
      })
    } else {
      fade(g, () => line([X(0), y], [X(total), y], color, 5))
      // The pieces are told apart by small gaps, as long as there are not too many. A cut brings the new ones in.
      for (const [count, alpha] of [
        [n, 1 - f.cut],
        [2 * n, f.cut],
      ])
        if (count <= 24)
          fade(alpha * g, () => {
            for (let i = 1; i < count; i++)
              line([X((i * total) / count), y - 3.5], [X((i * total) / count), y + 3.5], '#fff', 1.6)
          })
    }
  }
}
// How many decimals say all that two ways around share, and two more
export const places = (n) => clamp(4, bounds(n).known.length, 12)
// A number of the glass as an inequality: 3.0000 is 3
const plain = (text) => text.replace(/^(\d+)\.0+$/, '$1')
// The totals at the end of the two rows, right of the line that marks π.
function tags(f, fr, X) {
  const { inside, outside } = ways(f),
    style = { size: 14.5, weight: 760, align: 'left' }
  for (const [label, total, show, y, color] of [
    [`${plain(certain(f.n, 4).low)} < π`, inside, f.inside, fr.rows[0], words[0]],
    [`π < ${certain(f.n, 4).high}`, outside, f.outside, fr.rows[1], words[2]],
  ])
    // On a narrow paper, a label that does not fit would lie on its bar and on the line of π. It stays out: the
    // caption and the glass say the same number.
    if (X(max(total, PI)) + 12 + textWidth(label, style) <= W - 8)
      fade(show * (1 - f.figure), () => text(label, X(max(total, PI)) + 12, y, { ...style, color }))
}

// ── The large slice ─────────────────────────────────────────────────────────
// A point at the distance R from the tip T, in the direction `angle`: 0 is straight down.
const ray = ([x, y], R, angle) => [x + R * sin(angle), y + R * cos(angle)]
// A slice that is `half` wide on both sides of its middle ray, with the three ways along its foot: the straight edge,
// the rim, and the piece around. `turn` says where the middle points, `alpha` how much of it is there.
function wedge(T, R, a, turn, alpha) {
  if (alpha <= 0) return
  const rim = Array.from({ length: 21 }, (_, i) => ray(T, R, turn + a * (i / 10 - 1))),
    [left, right] = [rim[0], rim.at(-1)],
    far = [turn - a, turn + a].map((angle) => ray(T, R / cos(a), angle))
  fade(alpha, () => {
    path([T, ...far.toReversed(), T], marks[2], 1.6, { fill: '#7757fa12' })
    path([T, ...rim], edge, 1.4, { fill: shades[0] })
    line(left, right, marks[0], 3.4)
    path(rim, marks[1], 3.4)
    line(...far, marks[2], 3.4)
  })
}
// What the colors mean. On a wide slot the colors stand at the right of the slice or the circle, and on a narrow one
// below it. `where` has the room that is left for the picture, and where the middle of it is.
function legend(slot, alpha, top) {
  const { x, w } = slot,
    items = [
      [marks[0], 'straight edge'],
      [marks[1], 'rim'],
      [marks[2], 'piece around'],
    ],
    style = { size: 13, weight: 680 },
    side = w > 250
  fade(alpha, () =>
    items.forEach(([color, name], i) => {
      const left = side ? x + w - 108 : x + w / 2 - 50,
        up = side ? slot.y + slot.h / 2 - 18 + 24 * i : top + 17 * i - 4
      line([left, up], [left + 16, up], color, 3.4)
      text(name, left + 22, up, { ...style, color: ink, align: 'left' })
    }),
  )
}
const where = (slot, label = 30) => {
  const side = slot.w > 250,
    wide = slot.w - (side ? 120 : 0),
    high = slot.h - label - (side ? 0 : 56)
  return { wide, high, x: slot.x + wide / 2, top: slot.y + label, legend: slot.y + label + high + 22 }
}
function bigSlice(f, fr, X, Y, k) {
  const { x, y } = fr.slice,
    { n } = f,
    a = PI / n,
    room = where(fr.slice),
    // The slice is the same size at every number of slices, so that nobody sees it jump.
    R = clamp(24, min(room.high - 6, (room.wide - 16) / (2 * tan(min(a, 1.2)))), 190),
    own = ease(f.big, 0, 1),
    tooth = [X(0.5 * (PI / n)), Y - k * r],
    T = mix(tooth, [room.x, room.top + 6], own),
    size = k * r + (R - k * r) * own,
    // The slice goes out, and then the circle comes in.
    gone = 1 - ease(f.figure, 0, 0.5),
    show = gone * ease(f.big, 0, 0.3)
  fade(show, () => {
    const apart = ease(f.cut, 0, 0.3),
      fold = ease(f.cut, 0.35, 1),
      b = PI / (2 * n)
    wedge(T, size, a, 0, 1 - apart)
    for (const side of [-1, 1]) wedge(T, size, b, side * b * (1 - fold), apart)
  })
  fade(gone * ease(f.big, 0.6, 1), () =>
    text(`One of the ${count(n)} slices`, x + room.wide / 2, y + 12, { size: 14.5, weight: 740 }),
  )
}
// The whole circle with the shapes inside and around it: the corners of both lie on the lines between the slices.
// In a cut, the new lines come in, the new corners of the inside shape move out to the circle, and the corners of the
// shape around move in.
function figure(f, fr) {
  const { y } = fr.slice,
    n = min(f.n, 96),
    big = f.n < 96 && f.cut > 0,
    a = PI / n,
    room = where(fr.slice),
    // The shape around has corners at 1 ÷ cos(a) of the radius, and that is much for three or four slices. The
    // circle keeps its size through the film, so it takes the corners of the first shape.
    out = 1 / cos(PI / min(f.n, first)),
    R = clamp(30, min(room.high / 2 / out, room.wide / 2 / out), 112),
    C = [room.x, room.top + R * out],
    cut = big ? f.cut : 0,
    // The corners, by the angle of their line from straight down: the old ones, and the new ones in between
    angles = Array.from({ length: cut ? 2 * n : n }, (_, i) => (i * 2 * a) / (cut ? 2 : 1)),
    corner = (i, inner) => {
      const old = !cut || i % 2 === 0,
        from = old ? (inner ? R : R / cos(a)) : inner ? R * cos(a) : R,
        to = inner ? R : R / cos(cut ? a / 2 : a)
      return ray(C, cut ? from + (to - from) * cut : from, angles[i])
    }
  const come = ease(f.figure, 0.5, 1)
  fade(come, () => {
    disc(C, R, shades[1], null)
    // The lines between the slices, and the circle
    for (let i = 0; i < n; i++) line(C, ray(C, R / cos(a), 2 * a * i), edge + '90', 1)
    if (cut) for (let i = 0; i < n; i++) fade(cut, () => line(C, ray(C, R, 2 * a * i + a), edge + '90', 1))
    path(
      angles.map((_, i) => corner(i, false)),
      marks[2],
      2.6,
      { close: true },
    )
    path(
      angles.map((_, i) => corner(i, true)),
      marks[0],
      2.6,
      { close: true },
    )
    disc(C, R, null, marks[1], 3)
    text(`${count(f.n)} slices`, room.x, y + 12, { size: 14.5, weight: 740 })
  })
}

// ── The glass ───────────────────────────────────────────────────────────────
// A close-up of the ends of the three rows, around π: the rim in the middle, the straight edges end before it, the
// pieces around end after it. Every cut brings them closer, and the glass comes closer with them.
function glass(f, fr, X, Y, k) {
  const { x: gx, y: gy, w, h } = fr.glass,
    cx = gx + w / 2,
    [a, b] = [lens(f.lo), lens(f.hi)],
    win = a * (b / a) ** f.m,
    z = (w / 2 - 18) / win,
    { inside, outside } = ways(f),
    ends = [cx - (PI - inside) * z, cx + (outside - PI) * z],
    zoom = z / k,
    n = f.m >= 0.5 ? f.hi : f.lo,
    // With three or four slices, the ends are far apart, and a glass would make everything smaller.
    seen = f.glass * ease(zoom, 1.1, 1.6),
    // A slip of paper, and a small tail that points down to the place that it shows
    tail = clamp(gx + 24, X(PI), gx + w - 24)
  if (!seen) return
  ctx.save()
  ctx.globalAlpha *= seen
  paper(gx + 14, gy + h / 2, w - 28, h)
  path(
    [
      [tail - 7, gy + h],
      [tail, gy + h + 8],
      [tail + 7, gy + h],
    ],
    '#d9d1ff',
    1.4,
    { fill: '#fffffff5' },
  )
  line([tail - 6, gy + h - 0.7], [tail + 6, gy + h - 0.7], '#fffffff5', 2)
  const bars = [0.4, 0.54, 0.68].map((part) => gy + h * part),
    thick = 5 + (h - 92) / 12
  line([cx, gy + 28], [cx, bars[2] + 8], marks[1] + 'b0', 1.4, { dash: [3, 4] })
  // The rim is there from the start. The rows come in when they have been laid.
  for (const [y, end, color, on] of [
    [bars[0], cx, marks[1], 1],
    [bars[1], ends[0], marks[0], f.gather],
    [bars[2], ends[1], marks[2], f.spread],
  ])
    fade(on, () => line([gx + 14, y], [end, y], color, thick))
  text('π', cx, gy + 15, { size: 19, weight: 800, color: words[1] })
  text('× ' + times(zoom), gx + w - 16, gy + 15, { size: 14, weight: 760, color: gray, align: 'right' })
  // The numbers as they are printed, with their sign, as people read them: 3.1410 < π and π < 3.1428. The digits that
  // light up are the ones that these two numbers share, and not more: the exact numbers share more than they print.
  const [down, up] = Object.values(certain(n, min(7, places(n)))).map(plain),
    [low, high] = [down + ' <', '< ' + up],
    same = shared(down, up),
    row = gy + h - 15
  // A label never leaves the slip of paper.
  const [x0, x1] = [gx + 16, gx + w - 16],
    wide = (label) => textWidth(label, { size: 13.5, weight: 740 })
  fade(f.inside, () => lit(low, same, clamp(x0 + wide(low), ends[0] - 3, x1), row, 'right', words[0], f.lit))
  fade(f.outside, () =>
    lit(high, same, clamp(x0, ends[1] + 3, x1 - wide(high)), row, 'left', words[2], f.lit),
  )
  ctx.restore()
}
// How many times closer, in a few signs
const times = (z) =>
  z < 10 ? (+z.toFixed(1)).toString() : z < 1e7 ? Math.round(z).toLocaleString('en-US') : small(z, 2)
// A number whose first digits, the ones that both ways around share, light up
function lit(label, shared, x, y, align, color, on) {
  const style = { size: 13.5, weight: 740, align }
  text(label, x, y, { ...style, color })
  // The shared digits are written again in dark ink, on top of the first ones.
  const wide = textWidth(label, style),
    start = align === 'right' ? x - wide : x,
    part = label.startsWith('<') ? label.slice(0, 2) + shared : shared
  fade(on, () => text(part, start, y, { ...style, color: ink, align: 'left' }))
}
