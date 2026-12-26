// Proofs, Growing box, the paper. On the left, the box with the new area around it (a cube is drawn with a little depth) and a
// hand that makes it grow. The new area falls apart into its pieces. On the right (below it on a phone), a card divides every
// piece by h and shows a bar for each, and a glass looks at the corner when it is too small to see. Above everything, a line of
// algebra on a slip of paper. Colors keep their meaning: violet is the box and its area, orange is the strips and slabs, which
// become the slope, and everything that a hand holds, teal is the corner and the step h, which die out, and gray is a guess. A
// picture is a pure function of the state and the film time (`look`), so a film can be stopped, dragged and drawn again at any
// moment.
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
  sheet,
  at,
  line,
  path,
  arrow,
  disc,
  text,
  textWidth,
  tag,
  tagWidth,
  guard,
} from './paper.js'
import { paper, playing, choice, guessing, small, label, known, now, settled } from './calculus.js'
import { slopeAt } from './numeric.mjs'
import { pieces, plan, look, from, guessOf } from './box.mjs'

const { abs, min, max, sign, sqrt, hypot, atan2, asin, cos, sin, round, log2, PI } = Math,
  real = Number.isFinite,
  [orange, teal] = words,
  // where one step of depth goes on the paper, for a cube, in units of its sides
  depth = [0.5, 0.3]

// The hand of the open picture, made when the tab opens, and the small axis of a product that it moves along
let grips = []
export const useGrips = (list) => (grips = list)
const useKnob = (point, on) => grips[0](point, 48, on)
export const axis = { left: 0, right: 1, from: -5, to: 5 }

// ── Numbers for people ──────────────────────────────────────────────────────
// With fewer digits while things move. The sign says if the number on the paper is the number itself.
const rounded = (n, most) => +n.toPrecision(playing() ? 2 : most)
export const num = (n, most = 6) => small(rounded(n, most), 9)
// a + b − c: a minus sign for what is negative, not a plus in front of it
export const plus = (n, i, most = 5) => (i ? (n < 0 ? ' − ' : ' + ') + num(abs(n), most) : num(n, most))
// What a text of num() says as a number. A very small or large one is written with a power of ten, and with fewer digits.
export const reads = (text) => {
  const plain = text.replace('−', '-'),
    [, head = 1, power] = /^-?(?:([\d.]+)·)?10([⁻⁰¹²³⁴⁵⁶⁷⁸⁹]+)$/.exec(plain) ?? []
  if (!power) return +plain
  const digits = [...power].map((c) => (c === '⁻' ? '-' : '⁰¹²³⁴⁵⁶⁷⁸⁹'.indexOf(c))).join('')
  return (plain[0] === '-' ? -1 : 1) * head * 10 ** digits
}
// = only if the text on the paper is the number itself
export const equal = (n, most = 6) => (abs(n - reads(num(n, most))) <= 1e-11 * abs(n) + 1e-14 ? '=' : '≈')
// a number with its sign, for a result
export const is = (n, most = 6) => `${equal(n, most)} ${num(n, most)}`

// ── What the box is ─────────────────────────────────────────────────────────
// The slopes of f and g at x (those of x are 1), or null where one of them has none. Then the page claims nothing about a limit.
let found = {}
const trouble = {
  corner: 'has a corner',
  jump: 'jumps',
  steep: 'is infinitely steep',
  end: 'ends',
  none: 'has no value',
}
function slopes(s) {
  if (s.kind !== 'product') return Array(s.kind === 'cube' ? 3 : 2).fill(1)
  const id = [s.text, s.g, s.a, s.b, s.c, s.k, s.x, settled()].join('|')
  if (found.id === id) return found.value
  const kinds = [0, 1].map((i) => slopeAt(sideOf(s, i), s.x)),
    value = kinds.map(({ kind, slope }, i) => {
      if (kind !== 'smooth') return null
      const exact = known(s, i ? 'g' : 'text').slope(s.x)
      return abs(exact - slope) < 1e-3 * (1 + abs(exact)) ? exact : slope
    }),
    i = value.indexOf(null)
  found = { id, value: i < 0 ? value : null, why: i < 0 ? '' : `${'fg'[i]} ${trouble[kinds[i].kind]}` }
  return found.value
}
// Why a function has no slope here, in words: "f has a corner"
export const why = (s) => (slopes(s), found.why)
// The function of a side. While one turns into another, the paper shows what is between them.
const sideOf = (s, i) => (settled() ? known(s, i ? 'g' : 'text').f : now(s, i))
// The sides L of the box and how much they grow (D) when x grows by h, the pieces that it gains, and the slopes. A function that
// has no value at x or at x + h leaves nothing to draw.
export function model(s, h = s.h) {
  const n = s.kind === 'cube' ? 3 : 2
  let [L, D] = [Array(n).fill(s.x), Array(n).fill(h)]
  if (s.kind === 'product') {
    const sides = [0, 1].map((i) => sideOf(s, i))
    L = sides.map((f) => f(s.x))
    D = sides.map((f, i) => f(s.x + h) - L[i])
  }
  const ok = [...L, ...D].every(real)
  return { n, L, D, h, ok, list: ok ? pieces(L, D) : [], slope: ok ? slopes(s) : null }
}
// The film of this box: none if it has no values, no last two scenes if it has no slope
export function planOf(s) {
  const m = model(s)
  return m.ok ? plan(!!m.slope) : { ids: [], start: {}, stops: [], end: 0 }
}
// The bars of the card, a row for every kind of piece (strips and corner, or slabs, bars and corner). Every piece divided by h,
// and the number that it settles on: a strip settles on the slope of its side times the other sides, everything else on 0.
export function rows(m, h = m.h) {
  return Array.from({ length: m.n }, (_, i) =>
    m.list
      .filter((pc) => pc.order === i + 1)
      .map((pc) => {
        const k = log2(pc.mask),
          rest = m.L.reduce((a, l, j) => (j === k ? a : a * l), 1)
        return { pc, value: pc.area / h, limit: !m.slope ? null : pc.order > 1 ? 0 : m.slope[k] * rest }
      }),
  )
}
// For every picture: the names of its rows, the letters of its pieces, and the letters of the bars of every row, with their sums
const kinds = {
  square: [
    ['strips', 'corner'],
    ['x · h', 'x · h', 'h²'],
    [['x', 'x'], ['h']],
    ['2x', 'h'],
  ],
  cube: [
    ['slabs', 'bars', 'corner'],
    [...Array(3).fill('x² · h'), ...Array(3).fill('x · h²'), 'h³'],
    [Array(3).fill('x²'), Array(3).fill('xh'), ['h²']],
    ['3x²', '3xh', 'h²'],
  ],
  product: [
    ['strips', 'corner'],
    ['g · Δf', 'f · Δg', 'Δf · Δg'],
    [['g · f′', 'f · g′'], ['Δf · g′']],
    ['g · f′ + f · g′', 'Δf · g′'],
  ],
}
export const names = (s) => kinds[s.kind]

// ── Pieces of paper ─────────────────────────────────────────────────────────
// What counts as negative has stripes, as everywhere on this site.
const patterns = new Map()
function hatch(fill, edge) {
  const key = fill + edge
  if (!patterns.has(key)) {
    const tile = document.createElement('canvas'),
      pen = tile.getContext('2d')
    tile.width = tile.height = 14
    pen.fillStyle = fill
    pen.fillRect(0, 0, 14, 14)
    pen.strokeStyle = edge
    pen.lineWidth = 3
    for (const o of [-14, 0, 14]) {
      pen.beginPath()
      pen.moveTo(o - 2, 16)
      pen.lineTo(o + 16, -2)
      pen.stroke()
    }
    patterns.set(key, ctx.createPattern(tile, 'repeat'))
  }
  return patterns.get(key)
}
// k below 1 makes a color darker, above 1 lighter
const shade = (hex, k) =>
  `rgb(${[1, 3, 5].map((i) => round(((c) => (k < 1 ? c * k : c + (255 - c) * (k - 1)))(parseInt(hex.slice(i, i + 2), 16)))).join()})`
// The box, then strips (or slabs), then the corner (or the bars), then the corner cube. A ring is what the growth is before it
// has fallen apart.
const styles = [
    { fill: '#ebe6ff', edge: purple, stripes: '#c9bdff' },
    { fill: tints[0], edge: marks[0], stripes: '#f7bd92', other: '#ffd3b3' },
    { fill: tints[1], edge: marks[1], stripes: '#8fded4' },
    { fill: '#a4e4db', edge: marks[1], stripes: '#6fd0c4' },
  ],
  ring = { fill: '#f6f4ff', edge: '#9582ff', stripes: '#ddd6ff' }
// The faces that a hand can see. A flat piece has one. A cube has the front, the top and the right side.
function faces(lo, hi, off, project, cube) {
  const [x0, y0, z0 = 0] = lo.map((a, k) => a + off[k]),
    [x1, y1, z1 = 0] = hi.map((a, k) => a + off[k]),
    P = (x, y, z = 0) => project([x, y, z]),
    front = [P(x0, y0, z0), P(x1, y0, z0), P(x1, y1, z0), P(x0, y1, z0)]
  if (!cube) return [[front, 1]]
  return [
    [[P(x1, y0, z0), P(x1, y0, z1), P(x1, y1, z1), P(x1, y1, z0)], 0.84],
    [[P(x0, y1, z0), P(x1, y1, z0), P(x1, y1, z1), P(x0, y1, z1)], 1.18],
    [front, 1],
  ]
}
// The corners of a piece on the paper, as a box in pixels
const boundsOf = (list) => {
  const all = list.flatMap(([points]) => points),
    [xs, ys] = [0, 1].map((i) => all.map((p) => p[i]))
  return [min(...xs), min(...ys), max(...xs), max(...ys)]
}
// A piece of the box or of its growth. `named` is how much of its own color it has: before that, it is a part of the ring.
function piece(pc, m, v, off, project, kind, width = 2.2) {
  const cube = m.n === 3,
    style = styles[pc.order],
    negative = !cube && (pc.order ? pc.area : m.L.reduce((a, b) => a * b)) < 0,
    own = pc.order ? v.named : 1,
    base = pc.mask === 2 && kind === 'product' ? style.other : style.fill,
    all = faces(pc.lo, pc.hi, off, project, cube)
  for (const [points, k] of all)
    for (const [look, share, dash] of pc.order
      ? [
          [ring, 1 - own, [6, 5]],
          [style, own],
        ]
      : [[style, 1]]) {
      const color = look === ring ? ring.fill : base
      if (share > 0.01)
        fade(share, () =>
          path(points, look.edge, width, {
            fill: negative ? hatch(color, look.stripes) : cube ? shade(color, k) : color,
            dash,
          }),
        )
    }
  return boundsOf(all)
}

// ── The figure ──────────────────────────────────────────────────────────────
const slipAt = () => margins.top + (narrow() ? 34 : 20),
  // the room that the pieces need to fall apart: a share of the longest side
  gapOf = (m) => (m.n === 3 ? 0.36 : 0.18) * max(1e-9, ...m.L.map(abs)),
  // the way that a piece falls out, on every side that it grows: away from 0
  away = (m, k) => sign(m.L[k]) || 1,
  grows = (pc, k) => (pc.mask >> k) & 1,
  // depth is drawn short, so it falls apart farther
  shift = (m, pc, split) =>
    m.L.map((_, k) => (grows(pc, k) ? split * gapOf(m) * away(m, k) * (k === 2 ? 1.7 : 1) : 0))
// The window of numbers that the picture needs, with the pieces as far apart as they are now
function extent(m, split) {
  const [dx, dy] = m.n === 3 ? depth : [0, 0],
    [xs, ys] = [[0], [0]]
  for (const pc of [{ mask: 0, lo: m.L.map(() => 0), hi: m.L }, ...m.list]) {
    const off = shift(m, pc, split)
    for (let c = 0; c < 2 ** m.n; c++) {
      const q = pc.lo.map((a, k) => ((c >> k) & 1 ? pc.hi[k] : a) + off[k])
      xs.push(q[0] + (q[2] ?? 0) * dx)
      ys.push(q[1] + (q[2] ?? 0) * dy)
    }
  }
  return [xs, ys].map((list) => (([a, b]) => [a, b > a ? b : a + 1])([min(...list), max(...list)]))
}
// What a label must not cover: the faces of the pieces and the labels that are already there
const crowd = { faces: [], taken: [] }
// A label that stands outside a piece, on the side away from the middle of the box, as near as there is room. Where no place is
// free, it takes the place that covers the least.
function around(string, color, [x0, y0, x1, y1], [mx, my], fars = [17, 38, 62]) {
  const [cx, cy] = [(x0 + x1) / 2, (y0 + y1) / 2],
    way = hypot(cx - mx, cy - my) < 1 ? [1, -1] : [cx - mx, cy - my],
    size = hypot(...way),
    [dx, dy] = [way[0] / size, way[1] / size],
    // the distance from the middle of the piece to its edge along this way
    edge = min(
      abs(dx) > 1e-6 ? (x1 - x0) / 2 / abs(dx) : Infinity,
      abs(dy) > 1e-6 ? (y1 - y0) / 2 / abs(dy) : Infinity,
    ),
    wide = tagWidth(string),
    places = []
  // First away from the box, then turned to the sides, and last of all toward the box
  for (const far of fars)
    for (const turn of [0, 0.7, -0.7, 1.4, -1.4, 2.1, -2.1, PI]) {
      const [c, t] = [cos(turn), sin(turn)],
        [ux, uy] = [dx * c - dy * t, dx * t + dy * c]
      places.push([
        cx + ux * (edge + far),
        cy + uy * (edge + far),
        ux > 0.35 ? 'left' : ux < -0.35 ? 'right' : 'center',
      ])
    }
  // How many of a grid of points on the label lie on a piece or on another label, and on the slip of paper at the top
  const rectOf = ([x, y, align]) => [
      clamp(8, x - wide * { left: 0, center: 0.5, right: 1 }[align], W - wide - 8),
      y - 14,
      wide,
      28,
    ],
    cost = (place) => {
      const [a, b, w, h] = rectOf(place)
      return (
        (b < slipAt() + 22 ? 20 : 0) +
        [0, 0.2, 0.4, 0.6, 0.8, 1]
          .flatMap((u) => [0, 0.5, 1].map((v) => [a + u * w, b + v * h]))
          .filter(
            (point) =>
              crowd.faces.some((face) => within(point, face)) ||
              crowd.taken.some(
                ([c, d, e, f]) => point[0] > c && point[0] < c + e && point[1] > d && point[1] < d + f,
              ),
          ).length
      )
    },
    free = places.find(([x, y, align]) => tag(string, x, y, color, align, true)),
    best = free ?? places.reduce((a, b) => (cost(b) < cost(a) ? b : a))
  if (!free) tag(string, best[0], best[1], color, best[2])
  crowd.taken.push(rectOf(best))
}
// Is a point inside a convex shape?
const within = ([x, y], shape) => {
  const turns = shape.map(([px, py], i) => {
    const [qx, qy] = shape[(i + 1) % shape.length]
    return sign((qx - px) * (y - py) - (qy - py) * (x - px))
  })
  return turns.every((t) => t >= 0) || turns.every((t) => t <= 0)
}
// A word in the middle of a face of the piece that is large enough to hold it, and that no piece in front of it covers, and a
// label outside the piece otherwise. The box around a piece is no measure for that: a bar of a cube is a thin slanted shape.
function name(string, color, fig, i, mid) {
  const wide = textWidth(string, { size: 16 }) / 2 + 8,
    front = fig.order.slice(fig.order.indexOf(i) + 1).flatMap((j) => fig.shapes[j].map(([face]) => face)),
    area = (face) =>
      abs(
        face.reduce(
          (t, [x, y], k) => t + x * face[(k + 1) % face.length][1] - face[(k + 1) % face.length][0] * y,
          0,
        ),
      )
  for (const [face] of fig.shapes[i].toSorted((a, b) => area(b[0]) - area(a[0]))) {
    const [cx, cy] = [0, 1].map((k) => face.reduce((t, point) => t + point[k], 0) / face.length)
    if (
      [-1, 1].every((a) =>
        [-15, 15].every((b) => {
          const corner = [cx + a * wide, cy + b]
          return within(corner, face) && !front.some((other) => within(corner, other))
        }),
      )
    )
      return text(string, cx, cy + 1, { color, size: 16, weight: 760 })
  }
  around(string, color, fig.boxes[i], mid)
}

// The growth as pieces. A cube is drawn from the back to the front: what is farther from the viewer comes first.
function figure(s, v, m, ghost) {
  const cube = m.n === 3,
    [dx, dy] = cube ? depth : [0, 0],
    project = ([X, Y, Z = 0]) => at(X + Z * dx, Y + Z * dy),
    all = [{ mask: 0, order: 0, lo: m.L.map(() => 0), hi: m.L }, ...m.list],
    offs = all.map((pc) => shift(m, pc, v.split)),
    key = (i) => {
      const [x, y, z] = all[i].lo.map((a, k) => (a + all[i].hi[k]) / 2 + offs[i][k])
      return z - dx * x - dy * y
    },
    order = all.map((_, i) => i).sort((a, b) => (cube ? key(b) - key(a) : a - b)),
    boxes = []
  for (const i of order) boxes[i] = piece(all[i], m, v, offs[i], project, s.kind)
  const shapes = all.map((pc, i) => faces(pc.lo, pc.hi, offs[i], project, cube))
  Object.assign(crowd, { faces: shapes.flatMap((list) => list.map(([face]) => face)), taken: [] })
  // What a guess counts of the growth is filled in gray, piece after piece: the right strip from below, then the top strip
  // from the left, then the corner. What stays empty is what the guess leaves out.
  if (ghost?.fill !== undefined && !cube && ghost.fill < m.list.reduce((t, { area }) => t + area, 0) - 1e-9) {
    let left = ghost.fill
    all.forEach((pc, i) => {
      if (!pc.order) return
      const use = min(left, abs(pc.area)),
        part = abs(pc.area) ? use / abs(pc.area) : 0,
        k = pc.mask === 1 ? 1 : 0,
        hi = pc.hi.map((a, j) => (j === k ? pc.lo[j] + part * (a - pc.lo[j]) : a))
      left -= use
      if (part > 0.001)
        path(faces(pc.lo, hi, offs[i], project, false)[0][0], gray, 1.8, { fill: '#68697f40', dash: [5, 4] })
    })
  }
  return { boxes, project, offs, all, order, shapes }
}

// ── The card with the bars ──────────────────────────────────────────────────
// It stands beside the picture, or below it on a phone, and slides in when every piece is divided by h. On a phone, the name of a
// row stands in front of its bar and not above it, and a guess has a row of its own above the bars.
const gh = (n, ghost) => n * 36 + 24 + (ghost ? 30 : 0),
  cardOf = (room, n, ghost) =>
    narrow()
      ? [
          margins.side,
          H - margins.bottom - gh(n, ghost) + (1 - room) * (gh(n, ghost) + 20),
          W - 2 * margins.side,
          gh(n, ghost) - 4,
        ]
      : [W - 274 + (1 - room) * 290, margins.top + 56, 262, H - margins.bottom - margins.top - 62]
// Where the bars end, one after another, in every row
const ends = (row) => row.reduce((all, { value }) => [...all, all.at(-1) + value], [0])
function card(s, v, m, ghost) {
  if (v.room < 0.02) return
  const wide = !narrow(),
    [bx, by, bw, bh] = cardOf(v.room, m.n, ghost),
    now_ = rows(m, v.h),
    // the same scale from the start of the film to its end, so that nothing in the card breathes
    sets = [now_, ...[from(s), 0.001].map((h) => rows(model(s, h), h))],
    reach = sets.flatMap((set) => set.flatMap((row) => ends(row))).concat(0),
    [low, high] = [min(...reach), max(...reach)],
    size = wide ? 17 : 15,
    thick = wide ? 28 : 20,
    title = (i) => `${kinds[s.kind][0][i]} ÷ h`,
    front = wide ? 0 : max(...now_.map((_, i) => textWidth(title(i), { size, weight: 760 }))) + 12,
    // the room for the number at the end of a bar: the longest of what the film writes there, with what it settles on. On a wide
    // card the letters stand in the line of the name of the row, so that the bars are long enough to name their parts.
    numbers = { size: size + 3, weight: 760 },
    room =
      12 +
      max(
        ...sets.flatMap((set) =>
          set.map((row, i) => {
            const settled = row.some((r) => r.limit === null)
              ? 0
              : 14 +
                textWidth(
                  `→ ${num(
                    row.reduce((t, r) => t + r.limit, 0),
                    5,
                  )}`,
                  numbers,
                )
            return (
              settled +
              max(
                textWidth(num(ends(row).at(-1), 5), numbers),
                wide ? 0 : textWidth(kinds[s.kind][3][i], numbers),
              )
            )
          }),
        ),
      ),
    k = (bw - 28 - front - room) / max(1e-9, high - low),
    x0 = bx + 14 + front - low * k,
    pitch = wide ? min(116, (bh - 20) / m.n) : 36,
    top = wide ? by + (bh - pitch * m.n) / 2 + 4 : by + 12 + (ghost ? 30 : 0),
    shown = ease(v.bars, 0, 1),
    // a row: where its name, its bar and the middle of its bar are
    at_ = (i) => {
      const y = top + i * pitch,
        yb = wide ? y + size + 12 : y
      return { y, yb, ym: yb + thick / 2 }
    }
  // the glass and the labels keep away from the card
  crowd.taken.push([bx, by, bw, bh])
  fade(v.room, () => {
    ctx.save()
    ctx.beginPath()
    ctx.roundRect(bx, by, bw, bh, 14)
    ctx.fillStyle = '#fffffff2'
    ctx.fill()
    ctx.strokeStyle = '#d9d1ff'
    ctx.lineWidth = 1.4
    ctx.stroke()
    ctx.clip()
    now_.forEach((row, i) => {
      const { y, yb, ym } = at_(i),
        total = ends(row).at(-1),
        // the number stands beyond the farthest end of the bars
        far = x0 + max(0, ...ends(row)) * k * shown,
        tone = i ? teal : orange
      text(title(i), bx + 14, wide ? y + 8 : ym, { color: tone, size, weight: 760, align: 'left' })
      let sofar = 0
      // Pieces that count up and down would lie on each other, so a row of both is one bar, the sum.
      const mixed = row.some((r) => r.value > 0) && row.some((r) => r.value < 0)
      ;(mixed ? [{ value: total }] : row).forEach(({ value }, j) => {
        const [a, b] = [sofar, (sofar += value)],
          [p, q] = [x0 + min(a, b) * k * shown, x0 + max(a, b) * k * shown],
          style = styles[i ? (m.n === 2 ? 2 : i + 1) : 1],
          color = i === 0 && j % 2 && s.kind === 'product' ? style.other : style.fill,
          // A bar can be too short to see: it keeps a hair of width, and its number says how long it is.
          w = max(q - p, 1.4)
        path(
          [
            [p, yb],
            [p + w, yb],
            [p + w, yb + thick],
            [p, yb + thick],
          ],
          style.edge,
          1.8,
          { fill: value < 0 ? hatch(color, style.stripes) : color },
        )
        // The numbers turn into letters when the film speaks in letters. A part that is too short for its number has fewer digits,
        // and then smaller letters, but is never left without a word.
        for (const [options, share] of [
          [[4, 3, 2, 1].map((digits) => num(value, digits)), 1 - v.symbols],
          [
            (mixed ? [kinds[s.kind][3][i]] : [kinds[s.kind][2][i][j]]).flatMap((string) => [
              string,
              string.replaceAll(' ', ''),
            ]),
            v.symbols,
          ],
        ])
          for (const small_ of [size, size - 2, size - 4, size - 6])
            if (value && share > 0) {
              const string = options.find((one) => w > textWidth(one, { size: small_, weight: 760 }) + 6)
              if (string === undefined) continue
              fade(share, () => text(string, p + w / 2, ym, { color: tone, size: small_, weight: 760 }))
              break
            }
      })
      // The number, and what it settles on once the film has said so
      const limit = row.some((r) => r.limit === null) ? null : row.reduce((sum, r) => sum + r.limit, 0),
        string = num(total, 5),
        sum = kinds[s.kind][3][i]
      fade(v.bars, () => {
        fade(1 - v.symbols, () =>
          text(string, far + 10, ym, { color: ink, size: size + 3, weight: 760, align: 'left' }),
        )
        fade(v.symbols, () =>
          wide
            ? text(sum, bx + bw - 14, y + 8, { color: tone, size, weight: 760, align: 'right' })
            : text(sum, far + 10, ym, { color: ink, size: size + 3, weight: 760, align: 'left' }),
        )
        if (limit !== null && v.settle > 0.02)
          fade(v.settle, () =>
            text(
              `→ ${num(limit, 5)}`,
              far +
                14 +
                (1 - v.symbols) * textWidth(string, { size: size + 3 }) +
                (wide ? 0 : v.symbols * textWidth(sum, { size: size + 3 })),
              ym,
              {
                color: tone,
                size: size + 3,
                weight: 760,
                align: 'left',
              },
            ),
          )
      })
    })
    // What the guess says, as gray marks on the bars. A guess for the growth is divided by h as well, by the step that the
    // question was about.
    const tick = ghost?.fill === undefined ? ghost?.tick : ghost.fill / from(s)
    if (ghost && (tick !== undefined || ghost.shares)) {
      const marks_ = ghost.shares
          ? ghost.shares.map((share, i) => [i, share * ends(rows(model(s, from(s)), from(s))[i]).at(-1)])
          : [[0, tick]],
        point = (value) => x0 + value * k
      marks_.forEach(([i, value], n) => {
        const { y, yb, ym } = at_(i),
          far = point(value) > bx + bw - 14 || value === Infinity,
          px = far ? bx + bw - 16 : point(value)
        if (far) arrow([px - 30, ym], [px, ym], gray, 2.4)
        // A marker above the bar, so that no number inside the bar has a line through it.
        else
          path(
            [
              [px - 7, yb - 13],
              [px + 7, yb - 13],
              [px, yb - 1],
            ],
            gray,
            1.4,
            { fill: gray },
          )
        if (!n) {
          // A guess for the growth stands on the bars as that growth divided by h, and its name says so.
          const words_ =
              ghost.fill === undefined ? `Your guess: ${ghost.label}` : `Your guess ÷ h: ${num(tick, 4)}`,
            half = tagWidth(words_) / 2,
            inside = (x) => clamp(bx + 8 + half, x, bx + bw - 8 - half)
          label(
            words_,
            gray,
            wide
              ? [
                  // on the line of the name of the row, where nothing else stands
                  [
                    min(bx + 14 + textWidth(title(i), { size, weight: 760 }) + 9, bx + bw - 8 - 2 * half),
                    y + 8,
                    'left',
                  ],
                  [inside(px), yb + thick + 22, 'center'],
                  [inside(px), yb - 34, 'center'],
                ]
              : [[inside(px), by + 22, 'center']],
          )
        }
      })
    }
    ctx.restore()
  })
}

// ── The glass ───────────────────────────────────────────────────────────────
// Lines from a place to a glass, which touch it on both sides, as on a map
function leaders(from, [cx, cy], R) {
  const far = hypot(cx - from[0], cy - from[1])
  if (far <= R) return
  const to = atan2(cy - from[1], cx - from[0]),
    open = asin(R / far),
    long = sqrt(far * far - R * R)
  for (const side of [-1, 1])
    line(
      from,
      [from[0] + long * cos(to + side * open), from[1] + long * sin(to + side * open)],
      ink + '66',
      1.3,
      { dash: [3, 4] },
    )
}
// The corner as large as it needs to be to be seen, with the pieces next to it as they are
function lens(s, v, m, fig) {
  const where = m.L.map((l, k) => l + m.D[k] / 2),
    here = fig.project(where),
    size = abs(m.D[0]) * view.scale[0],
    // the corner square is 30 pixels wide in the glass
    zoom = clamp(2, 30 / max(size, 1e-9), 5000),
    // The glass goes where the paper has room for it and for its number: inside the box if that is large, else beside it. On a
    // small paper it is smaller.
    right = narrow() ? W : W - 278 * v.room,
    // and above the labels under the box
    [floor, ceiling] = [slipAt() + 22, fig.boxes[0][3] + 6],
    R = clamp(24, (ceiling - floor - 22) / 2, narrow() ? 46 : 56),
    inside = fig.boxes[0][2] - fig.boxes[0][0] > 3 * R,
    d = R + 26,
    spots = (
      inside
        ? [
            [-d, d],
            [d, -d],
            [-d, -d],
            [d, d],
          ]
        : [
            [d, -d],
            [-d, d],
            [-d, -d],
            [d, d],
          ]
    ).map(([a, b]) => [here[0] + a, here[1] + b]),
    fits = ([x, y]) => x - R > 6 && x + R < right - 6 && y - R > floor && y + R + 18 < ceiling,
    // Where no place is clear of the labels, it takes the one that covers the least of them.
    lies = ([x, y]) =>
      crowd.taken.reduce(
        (t, [a, b, w, h]) =>
          t + max(0, min(x + R, a + w) - max(x - R, a)) * max(0, min(y + R, b + h) - max(y - R, b)),
        0,
      ) + (y - R < floor || x - R < 6 || x + R > right - 6 ? 1e6 : 0),
    ring = [d, 2 * d].flatMap((far) =>
      Array.from({ length: 8 }, (_, k) => [
        here[0] + far * cos((k * PI) / 4),
        here[1] + far * sin((k * PI) / 4),
      ]),
    ),
    [cx, cy] = spots.find(fits) ?? ring.reduce((a, b) => (lies(b) < lies(a) ? b : a)),
    project = (q) => {
      const [px, py] = fig.project(q)
      return [cx + (px - here[0]) * zoom, cy + (py - here[1]) * zoom]
    },
    zero = fig.all.map(() => m.L.map(() => 0))
  fade(v.lens * clamp(0, (24 - size) / 8, 1), () => {
    leaders(here, [cx, cy], R)
    disc(here, 3.6, null, ink, 1.5)
    ctx.beginPath()
    ctx.arc(cx, cy, R, 0, 7)
    ctx.fillStyle = '#fffffff7'
    ctx.fill()
    ctx.save()
    ctx.clip()
    for (const i of fig.order ?? fig.all.keys())
      piece(fig.all[i], m, { named: 1 }, zero[i], project, s.kind, 1.3)
    ctx.restore()
    disc([cx, cy], R, null, ink, 2.2)
    // a number that has no room under the glass is left out
    if (cy + R + 18 > ceiling) return
    const string = `× ${num(zoom, 2)}`,
      wide = textWidth(string, { size: 15 }) + 18,
      [px, py] = [clamp(wide / 2 + 6, cx, W - wide / 2 - 6), cy + R + 4]
    ctx.beginPath()
    ctx.roundRect(px - wide / 2, py - 14, wide, 28, 8)
    ctx.fillStyle = '#fffffff2'
    ctx.fill()
    ctx.strokeStyle = '#e1e0ee'
    ctx.lineWidth = 1
    ctx.stroke()
    text(string, px, py + 1, { size: 15, weight: 700 })
  })
}

// ── The slip of paper ───────────────────────────────────────────────────────
// A line is a list of [text, color]. The lines of the film, each from the moment that it starts: the old line is gone before the
// new one comes, and the slip takes the width in between, so that nothing jumps.
const slopeWords = { square: '2x', cube: '3x²', product: 'g · f′ + f · g′' },
  power = { square: '²', cube: '³', product: '' }
function script(s, v, m) {
  const { start } = v.p,
    list = rows(m, v.h),
    [a, b] = [m.L, m.L.map((l, k) => l + m.D[k])],
    grown = m.list.reduce((t, { area }) => t + area, 0),
    pow = (n) => num(n) + power[s.kind],
    total = (row, key) => row.reduce((t, r) => t + (r[key] ?? 0), 0),
    // cubes have seven pieces: the sum of every kind makes a short line
    areas =
      m.n === 3
        ? list.map((row, i) => [row.reduce((t, r) => t + r.pc.area, 0), i === 0 ? orange : teal])
        : m.list.map(({ area, order }) => [area, order === 1 ? orange : teal]),
    names_ = kinds[s.kind][0],
    arrow_ =
      s.kind === 'product'
        ? `${num(a[0])} · ${num(a[1])} → ${num(b[0])} · ${num(b[1])}`
        : `${pow(a[0])} → ${pow(b[0])}`,
    letters = {
      square: ['(x + h)² − x² = 2xh + h²', '2x + h'],
      cube: ['(x + h)³ − x³ = 3x²h + 3xh² + h³', '3x² + 3xh + h²'],
      product: ['(f + Δf)(g + Δg) − f · g = g · Δf + f · Δg + Δf · Δg', 'g · Δf/h + f · Δg/h + Δf · Δg/h'],
    }[s.kind],
    // the numbers of the strips, one by one, for a flat box
    split = [
      [s.kind === 'product' ? 'growth' : `${pow(b[0])} − ${pow(a[0])}`, ink],
      // the pieces are written with the digits that fit, and this is a sign for what stands there
      [areas.every(([n]) => equal(n, 5) === '=') ? ' = ' : ' ≈ ', ink],
      ...areas.flatMap(([n, color], i) => [
        ...(i ? [[n < 0 ? ' − ' : ' + ', ink]] : []),
        [num(i ? abs(n) : n, 5), color],
      ]),
      [` ${is(grown, 5)}`, ink],
    ],
    divide = [
      [`${names_[0]} ÷ h ${is(total(list[0], 'value'), 5)}`, orange],
      [`   ${names_.at(-1)} ÷ h ${is(total(list.at(-1), 'value'), 5)}`, teal],
    ]
  return [
    { at: 0, line: [[arrow_, ink]] },
    { at: start.split + 1.4, line: split },
    { at: start.divide + 0.8, line: divide },
    ...(start.limit
      ? [
          {
            at: start.limit + 1.4,
            line: [
              [
                `${names_[0]} ÷ h → ${num(total(list[0], 'limit'), 5)} ${equal(total(list[0], 'limit'), 5)} ${slopeWords[s.kind]}`,
                orange,
              ],
              [`   ${names_.at(-1)} ÷ h → 0`, teal],
            ],
          },
          { at: start.letters + 0.4, line: [[letters[0], ink]] },
          {
            at: start.letters + 2.6,
            line: [
              ['÷ h:  ', ink],
              [letters[1], orange],
              [`  →  ${slopeWords[s.kind]}`, orange],
            ],
          },
        ]
      : []),
  ]
}
function ribbon(s, v, m) {
  const entries = script(s, v, m),
    mix = (time, weight) => {
      const j = max(
          0,
          entries.findLastIndex((entry) => entry.at <= time + 1e-9),
        ),
        w = j ? ease(time, entries[j].at, entries[j].at + 0.5) : 1
      return [...(w < 1 ? [[entries[j - 1], (1 - w) * weight]] : []), [entries[j], w * weight]]
    },
    all =
      v.film && v.rest > 0.001
        ? [...mix(s.seen, v.rest), ...mix(s.t, 1 - v.rest)]
        : mix(v.film ? s.t : s.seen, 1),
    sum = all.reduce((t, [, w]) => t + w, 0),
    size = (line) => {
      const wide = (n) => line.reduce((t, [string]) => t + textWidth(string, { size: n }), 0)
      return min(17, max(11, (17 * (W - 64)) / wide(17)))
    },
    fitted = all.map(([{ line }, w]) => {
      const n = size(line)
      return { line, w, n, parts: line.map(([string]) => textWidth(string, { size: n })) }
    }),
    wide = fitted.reduce((t, { parts, w }) => t + parts.reduce((x, y) => x + y, 0) * w, 0) / sum,
    y = slipAt()
  paper(W / 2 - wide / 2, y, wide)
  for (const { line, w, n, parts } of fitted) {
    let x = W / 2 - parts.reduce((p, q) => p + q, 0) / 2
    ctx.save()
    // while the slip changes its width, no letter stands outside it
    ctx.beginPath()
    ctx.rect(W / 2 - wide / 2 - 14, y - 18, wide + 28, 36)
    ctx.clip()
    ctx.textAlign = 'left'
    ctx.textBaseline = 'middle'
    ctx.font = `720 ${n}px DM, Greek, sans-serif`
    ctx.globalAlpha *= max(0, (2 * w) / sum - 1)
    line.forEach(([string, color], i) => {
      ctx.fillStyle = color
      ctx.fillText(string, x, y + 1)
      x += parts[i]
    })
    ctx.restore()
  }
}

// ── Everything ──────────────────────────────────────────────────────────────
// The live numbers of the sides and of the step, under the box and beside it
function dimensions(s, v, m, fig, end) {
  const [main, right, top] = [
      0,
      m.list.findIndex((pc) => pc.mask === 1) + 1,
      m.list.findIndex((pc) => pc.mask === 2) + 1,
    ],
    product = s.kind === 'product',
    // under the lowest piece: a piece that falls below the box, because a side is negative, does not lie on a label
    bottom = max(...fig.boxes.map((box) => box[3])) + 22,
    // under the box, ending at the foot of the strip, or beside the foot where the box is narrow and the 'x' stands there
    long = fig.boxes[main][2] - fig.boxes[main][0] > 230,
    foot = fig.boxes[right][2] + (long ? 2 : 8),
    big = { size: 16, weight: 760 },
    whole = product ? `f ${is(m.L[0], 4)}` : `x = ${num(s.x, 4)}`,
    // On the left the labels have little room, and two of them can stand at the same height when a side is very short.
    mid = (box) => (box[1] + box[3]) / 2,
    [y1, y2] = [mid(fig.boxes[main]), mid(fig.boxes[top] ?? fig.boxes[main])],
    close = abs(y1 - y2) < 20,
    sides = [
      [product ? `g ${is(m.L[1], 3)}` : 'x', y1 - (close ? 11 : 0), ink],
      [product ? `Δg ${is(m.D[1], 3)}` : 'h', y2 - (close ? 33 : 0), teal],
    ]
  // What the step is stays at full strength, also when the box steps back: it is the number that the film changes.
  const keep = ctx.globalAlpha
  ctx.globalAlpha = 1
  const step = product ? `Δf ${is(m.D[0], 4)}` : `h = ${num(v.h, 4)}`
  const wide = textWidth(step, { size: 16, weight: 760 }),
    // where the label of the whole side ends: the step stands beside it, not touching it
    sideEnd = (fig.boxes[main][0] + fig.boxes[main][2] + textWidth(whole, { size: 16, weight: 760 })) / 2,
    stepAt = clamp(long ? 8 + wide : max(8, sideEnd + 12), foot, long ? end - 8 : end - 8 - wide)
  text(step, stepAt, bottom, { ...big, color: teal, align: long ? 'right' : 'left' })
  // the glass looks for a place where it does not lie on a word
  crowd.taken.push([long ? stepAt - wide : stepAt, bottom - 9, wide, 18])
  ctx.globalAlpha = keep
  fade((1 - v.pale) * (1 - v.room), () => {
    const middle = (fig.boxes[main][0] + fig.boxes[main][2]) / 2,
      across = textWidth(whole, { size: 16, weight: 760 })
    text(whole, middle, bottom, { ...big, color: ink })
    crowd.taken.push([middle - across / 2, bottom - 9, across, 18])
    if (m.n === 2)
      for (const [string, y, color] of sides) {
        // to the left of every piece that stands at this height
        const left =
          min(
            fig.boxes[main][0],
            ...fig.boxes.filter((box) => box[1] < y + 9 && box[3] > y - 9).map((box) => box[0]),
          ) - 12
        const size = narrow() ? 14 : 15
        text(string, max(left, textWidth(string, { size, weight: 760 }) + 6), y, {
          color,
          size,
          weight: 760,
          align: 'right',
        })
      }
  })
}
// The hand on a small axis below the box of a product, where x moves. h is the step that the teal piece of the axis shows.
function ruler(s, v, m, on, shown) {
  const y = H - margins.bottom - (narrow() ? 28 : 6),
    px = (x) => axis.left + ((x - axis.from) / (axis.to - axis.from)) * (axis.right - axis.left),
    here = px(s.x)
  line([axis.left, y], [axis.right, y], '#aeadc4', 1.5)
  for (let t = axis.from; t <= axis.to; t++) {
    line([px(t), y - 4], [px(t), y + 4], '#aeadc4', 1.3)
    // the numbers keep away from the tag of the hand, which stands below the axis
    if (abs(px(t) - here) > 56 && (axis.right - axis.left) / (axis.to - axis.from) > 24)
      text(String(t).replace('-', '−'), px(t), y + 17, { size: 12, weight: 560, color: gray })
  }
  line([here, y], [px(s.x + v.h) + 1.5, y], teal, 5)
  useKnob(shown ? [here, y] : null, on)
  if (shown)
    label(`${s.hinted ? '' : '← '}x = ${num(s.x, 4)}${s.hinted ? '' : ' →'}`, orange, [
      [here, y + 20, 'center'],
    ])
}
function nothing() {
  useKnob(null, 1)
  sheet([-4, 4], [-3, 3], { axes: false })
}
export function drawBox(s) {
  const p = planOf(s),
    v = look(s, p),
    m = model(s, v.h)
  if (!m.ok) return nothing()
  const product = s.kind === 'product',
    wide = !narrow(),
    ghost = guessOf(s, choice(s), num),
    // In a film the paper keeps the size that it has when the step starts, so that the ring is seen getting thinner.
    [xs, ys] = extent(v.film ? model(s, from(s)) : m, v.split),
    end = wide ? W - 278 * v.room : W
  axis.left = margins.side
  axis.right = end - margins.side
  sheet(xs, ys, {
    equal: true,
    axes: false,
    film: v.film,
    cell: product ? undefined : (u) => (u < 16 ? 2 : 1),
    end,
    room: {
      side:
        margins.side +
        (product ? (wide ? 68 - 44 * v.room : 52) : wide ? 18 : 8) +
        (m.n === 3 && !wide ? 30 * v.split : 0),
      // The label of a bar above a cube needs a place under the slip of paper, while the pieces are apart.
      top: slipAt() + 34 + (wide ? 0 : 14 * (1 - v.room)) + (m.n === 3 ? 20 * v.split : 0),
      bottom:
        margins.bottom +
        (wide ? 8 : 30 + (gh(m.n, ghost) + 8) * v.room) +
        (product ? (narrow() ? 62 * (1 - v.room) : 40) : 0),
    },
  })
  guard()
  ribbon(s, v, m)
  // A hand can hold something when nothing moves: at rest, and when the film has come to its end.
  const live = !playing() && (!v.film || s.t >= p.end),
    on = live ? 1 : v.rest,
    near = 1 - 0.45 * v.pale
  let fig
  // On a phone the card takes the place of the small axis, so that the box stays large enough to see.
  if (product) {
    const left = wide ? 1 : clamp(0, 1 - 2 * v.room, 1)
    // the hand goes with the axis
    useKnob(null, 1)
    fade(left, () => ruler(s, v, m, on, left > 0.5 && (on > 0.02 || live)))
  }
  fade(near, () => {
    fig = figure(s, v, m, ghost)
    const mid = fig.project(m.L.map((l) => l / 2)),
      // The hand sits inside the box, with a stem to its far corner, so that no piece is hidden under it.
      corner = fig.project([m.L[0], m.L[1], 0]),
      shown = !product && (on > 0.02 || live) && v.pale < 0.5
    if (!product) useKnob(shown ? [corner[0] - 26, corner[1] + 26] : null, on)
    if (shown) fade(on, () => line(corner, [corner[0] - 26, corner[1] + 26], ink + 'aa', 1.8))
    dimensions(s, v, m, fig, end)
    // A box that is a line or a point has no room for a word in its middle.
    fade(
      (1 - v.pale) * (fig.boxes[0][2] - fig.boxes[0][0] > 60 && fig.boxes[0][3] - fig.boxes[0][1] > 34),
      () => {
        // in the middle of the front, where the hand is far from it: the middle of a cube lies near the hand
        text(
          ['x²', 'x³', 'f · g'][['square', 'cube', 'product'].indexOf(s.kind)],
          ...fig.project([m.L[0] / 2, m.L[1] / 2, 0]),
          {
            color: purple,
            size: 20,
            weight: 760,
          },
        )
      },
    )
    m.list.forEach((pc, i) => {
      const letters = kinds[s.kind][1][i]
      fade(v.count * v.split, () =>
        name(v.symbols > 0.5 ? letters : num(pc.area, 4), pc.order === 1 ? orange : teal, fig, i + 1, mid),
      )
    })
    if (ghost?.fill !== undefined)
      fade(clamp(0, 1 - 4 * v.room, 1), () =>
        around(`Your guess: ${ghost.label}`, gray, fig.boxes[m.list.length], mid, [44, 70, 96]),
      )
    else if (guessing(s) && v.count < 0.05) around('?', words[2], fig.boxes[m.list.length], mid)
  })
  card(s, v, m, ghost)
  if (v.lens > 0.02) lens(s, v, m, fig)
}
