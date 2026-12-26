// Count π, the paper. On the left the floor: a wall, a small block of paper and a heavy one that slides in, and a number that
// counts the hits. On the right the hidden circle: the speed of the small block across and of the big block up, each times
// the square root of its mass. Every hit moves the point to a place on the circle. Colors keep their meaning: the blocks are
// plain paper, violet is a hit (the counter, the flash, the dots), teal is the circle and the way around, orange is the angle α
// between the two mirrors and what a hand holds, ink is the point and what is exact, and gray is a guess.
import {
  ink,
  gray,
  marks,
  words,
  clamp,
  fade,
  ctx,
  W,
  H,
  margins,
  setView,
  dots,
  line,
  path,
  disc,
  text,
  textWidth,
  tag,
  tagWidth,
  arrow,
} from './paper.js'
import { choice, guessing, small } from './calculus.js'
import { blocks as bank } from './guesses.mjs'
import { look, run, place, between, angle, places, wide, start, ws, p0, most } from './blocks.mjs'

const { PI, sin, cos, sqrt, hypot, min, max, floor } = Math,
  slate = '#e3e8f3',
  sand = '#f4ecda',
  faint = '#b4b3c9',
  [orange, teal, violet] = marks

// The handle on the big block, made when the tab opens
let grips = []
export const useGrips = (list) => (grips = list)
// While a guess is open, nothing may give the answer away: the picture is the first screen, whatever a hand has done.
export const locked = (s) => guessing(s) && !s.told
export const film = (s) => look(s, !locked(s))

// What a guess says, as a number of hits and as words, or null if it is not about a number of hits. The answers of "twice as fast"
// are shares of the true number, in the order of their buttons.
export function guessOf(s, N) {
  const picked = s.query ? choice(s) : -1
  if (picked < 0 || !['hits', 'equal', 'heavy', 'fast'].includes(s.query)) return null
  // The question was about one mass. When a hand has chosen another one, the guess is not about what the paper shows.
  if (s.query !== 'fast' && s.m !== { hits: 100, equal: 1, heavy: 1e4 }[s.query]) return null
  const label = bank[s.query][picked][0],
    numbers = bank[s.query].map(([name]) => +name.replaceAll(',', ''))
  // The bar is as long as the largest answer, so that it says nothing about the true number before the film has counted it.
  return s.query === 'fast'
    ? { n: N * [2, 1, 0.5, 4][picked], label, scale: 4 * N }
    : { n: numbers[picked], label, scale: max(...numbers) }
}

// ── Where things are ────────────────────────────────────────────────────────
// Two pictures side by side, or one above the other on a narrow paper. `split` is how much of the circle has come in. The number
// of hits goes where it has room: above the blocks, and later, on a narrow paper, to the right of them.
export function layout(split) {
  const { side, top, bottom } = margins,
    [x, y, w, h] = [side, top, W - 2 * side, H - top - bottom],
    row = w >= 1.3 * h,
    cut = row ? w * (1 - 0.55 * split) : h * (1 - 0.66 * split),
    floorBox = row ? { x, y, w: cut, h } : { x, y, w, h: cut },
    F0 = row ? min(cut, 2.4 * h) : min(w * (1 - 0.5 * split), 2.4 * cut),
    size = clamp(30, F0 * 0.11, 58),
    base = floorBox.y + floorBox.h * (row ? 0.84 : 0.76),
    // The heaviest block still has to stand below the number and its bar, which are beside the blocks on a narrow paper later.
    F = max(40, min(F0, (base - floorBox.y - (size + 76) * (row ? 1 : 1 - split)) / wide(1e6))),
    // The room of the ring: its words above it, and the angle and what the axes are below it, or beside it on a narrow paper.
    ringBox = row ? { x: x + cut + 8, y, w: w - cut - 8, h } : { x, y: y + cut + 4, w, h: h - cut - 4 },
    R = max(20, min(row ? ringBox.w / 2 - 30 : (ringBox.w - 150) / 2, (ringBox.h - (row ? 104 : 64)) / 2)),
    cy = ringBox.y + 34 + max(0, (ringBox.h - (row ? 104 : 64) - 2 * R) / 2) + R,
    cx = row ? ringBox.x + ringBox.w / 2 : ringBox.x + 30 + R,
    // Where the number stands, and how long its bar is
    [bx, by, bw] = row
      ? [x + 12, y + 4, min(F * 0.8, 270)]
      : [
          x + 12 + split * (F + 8),
          y + 4 + (split * (cut - 2 * size - 36)) / 2,
          split ? w - 24 - split * (F - 14) : min(F * 0.8, 270),
        ]
  return {
    row,
    floor: { ...floorBox, F, base, size, count: [bx, by, bw] },
    ring: {
      ...ringBox,
      R,
      cx,
      cy,
      legend: row ? [ringBox.x, ringBox.y + ringBox.h - 42] : [cx + R + 20, cy - 9],
    },
  }
}
// The side of the big block in pixels: the heavier, the larger. A hand on its top gives the mass back.
const side = (m, F) => wide(m) * F
export function massAt(s, y) {
  const { floor } = layout(film(s).split)
  return 10 ** clamp(0, ((floor.base - (H - y)) / floor.F - ws) / 0.045, 6)
}

export function drawBlocks(s) {
  const v = film(s),
    L = layout(v.split),
    r = run(s.m)
  // The paper is measured in pixels, with y upwards as for every picture of this page, so that its dots and its handles work.
  setView(
    (x) => x,
    (y) => H - y,
    (x) => x,
    (y) => H - y,
  )
  dots(28, 28)
  floorPicture(s, v, L, r)
  if (v.ring > 0.01) fade(v.ring, () => circlePicture(s, v, L, r))
}

// ── The floor ───────────────────────────────────────────────────────────────
const box = (x, w, h, base) => [
  [x, base],
  [x + w, base],
  [x + w, base - h],
  [x, base - h],
]
const kg = (m) => m.toLocaleString('en-US') + ' kg'
function floorPicture(s, v, L, r) {
  const { x, base, F, w } = L.floor,
    m = s.m,
    X = (f) => x + f * F,
    [near, far] = places(m, s.fast, v),
    hs = ws * F,
    hb = side(m, F),
    tall = base - max(1.3 * hb, 0.3 * L.floor.h)
  // The wall is hatched on its other side, and the floor goes on to the right.
  line([x, tall], [x, base], ink, 3.4)
  for (let y = tall; y < base; y += 9) line([x, y + 8], [x - 9, y], ink + '88', 1.4)
  line([x - 12, base], [x + w - v.split * max(0, w - F - 8), base], '#aeadc4', 1.8)
  // The ghost of the start is where the film begins, and what stays when it is over. A hand can take hold of it.
  fade(v.ghost, () => {
    fade(0.5, () => {
      // While the real blocks are there, they have the words.
      blockOf(X(p0), hs, hs, base, sand, '1 kg', true, 1 - v.floor)
      blockOf(X(start(m)), wide(m) * F, hb, base, slate, kg(m), false, 1 - v.floor)
    })
    path(box(X(start(m)), wide(m) * F, hb, base), faint, 1.5, { dash: [5, 5], close: true })
  })
  fade(v.floor, () => {
    blockOf(X(near), hs, hs, base, sand, '1 kg', true)
    blockOf(X(far), wide(m) * F, hb, base, slate, kg(m))
    flashes(v, r, X, base, hs)
  })
  counter(s, v, L, r)
  const top = [X(start(m)) + (wide(m) * F) / 2, base - hb]
  grips[0]?.(v.film ? false : top)
  // The first thing to drag says so where the eye is, until somebody has chosen an answer.
  if (!v.film && !v.seen && choice(s) < 0) {
    // And which way it comes from, between the two blocks
    const gap = X(start(m)) - X(p0 + ws)
    if (gap > 30) arrow([X(start(m)) - 8, base - hs / 2], [X(start(m)) - min(44, gap - 10), base - hs / 2])
    if (s.m < most) tag('heavier ↑', top[0], top[1] - 34, words[0])
  }
}
// A block of paper with a soft shadow, a pencil edge, and its mass: above the small block and below the big one, so that two
// labels never meet, however close the blocks are. A block that leaves the paper takes its words with it.
function blockOf(x, w, h, base, fill, label, above, named = 1) {
  path(box(x + 3, w, h, base), null, 0, { fill: 'rgba(33,28,82,0.07)' })
  path(box(x, w, h, base), ink, 2.2, { fill, close: true })
  fade(named * clamp(0, (W - 8 - (x + w / 2)) / 30, 1), () =>
    text(label, x + w / 2, above ? base - h - 14 : base + 17, { size: 13, weight: 720 }),
  )
}
// A hit is a ring where it happens: between the blocks, or at the wall. The last few stay a moment, so that many fast hits
// make a glow instead of a flicker.
function flashes(v, r, X, base, hs) {
  if (!v.film || v.K < 1) return
  const k = min(r.N, floor(v.K))
  for (let j = k; j > max(0, k - 7); j--) {
    const age = (v.K - j) * v.T.slot + v.drift,
      alpha = clamp(0, 1 - age / 0.3, 1) ** 1.5
    if (alpha < 0.03) continue
    const at = [X(j % 2 ? p0 * r.p[j] + ws : 0), base - hs / 2]
    fade(alpha, () => {
      disc(at, 6 + 20 * (age / 0.3) ** 0.6, null, violet, 3)
      if (age < 0.08) disc(at, 5, violet)
    })
  }
}

// ── The number of hits, and the bar for a guess ─────────────────────────────
// Digits sit in cells of the same width, so that nothing moves while they change.
function counter(s, v, L, r) {
  const { size, count } = L.floor,
    [left, top, barW] = count,
    cell = size * 0.6,
    wideN = String(r.N).length,
    mid = top + size / 2
  ;[...String(v.k).padStart(wideN)].forEach(
    (d, i) => d.trim() && text(d, left + cell * (i + 0.5), mid, { size, weight: 800, color: words[2] }),
  )
  text(v.k === 1 ? 'hit' : 'hits', left + cell * wideN + 10, mid + size * 0.18, {
    size: 15,
    weight: 620,
    color: gray,
    align: 'left',
  })
  const g = guessOf(s, r.N),
    by = mid + size / 2 + 20
  if (g === null) return readout(s, v, r, left, by)
  // The violet part is the hits so far, and the gray tick is the guess. Its words stand under the tick, on the paper, and on two
  // lines where the bar is short.
  const { scale } = g,
    mark = left + (barW * g.n) / scale,
    one = `your guess: ${g.label}`,
    wideOne = textWidth(one, { size: 13, weight: 720 }),
    lines = wideOne <= barW ? [one] : ['your guess:', g.label],
    wideAll = max(...lines.map((line) => textWidth(line, { size: 13, weight: 720 }))),
    middle = barW > wideAll ? clamp(left + wideAll / 2, mark, left + barW - wideAll / 2) : left + barW / 2
  path(
    [
      [left, by],
      [left + barW, by],
    ],
    '#e6e4f2',
    9,
  )
  if (v.k > 0)
    path(
      [
        [left, by],
        [left + (barW * min(v.k, scale)) / scale, by],
      ],
      violet,
      9,
    )
  line([mark, by - 14], [mark, by + 14], gray, 2.4)
  lines.forEach((line, i) => text(line, middle, by + 27 + 16 * i, { size: 13, weight: 720, color: gray }))
}
// What a guess about "what stays the same" says: the number that it names, in gray, as the film goes on. The numbers are shares
// of what they were at the start.
function readout(s, v, r, left, by) {
  const picked = s.query === 'same' ? choice(s) : -1
  if (picked < 0) return
  const k = v.film ? min(r.N, floor(v.K)) : v.seen ? r.N : 0,
    [v1, v2] = k ? [r.u[k], r.w[k]] : [0, -1],
    M = s.m,
    value = [Math.abs(v2), Math.abs(v1), (v1 * v1 + M * v2 * v2) / M, (v1 + M * v2) / M][picked],
    // While the hits are counted, two digits are enough to see the number change. At rest, three.
    shown = small(+(100 * value).toPrecision(v.film && v.k < r.N ? 2 : 3), 3)
  tag(`${['big block', 'small block', 'energy', 'mass × speed'][picked]}: ${shown} %`, left, by, gray, 'left')
}

// ── The circle ──────────────────────────────────────────────────────────────
// A hop of 2α is 2 pixels long at 10,000 kg, and shorter for a heavier block. Where it is too small to see, a lens magnifies the
// place where the hops begin (the start at the bottom) and the place where they end (the wedge at the top), until a hop is about
// 18 pixels long.
// The two lenses stand one above the other inside the circle, and leave a little air between them.
const lensSize = (R) => clamp(22, (R - 12) / 2 - 4, 44),
  zoom = (R, a) => lensSize(R) / (4.8 * a * R)
function circlePicture(s, v, L, r) {
  const { cx, cy, R } = L.ring,
    m = s.m,
    a = angle(m),
    f = zoom(R, a),
    magnify = f > 1.5
  // The axes, and the circle: the speeds can only make points on it, because the energy stays. Twice the speed makes the
  // circle twice as big, and the one before stays as a ghost.
  line([cx - R - 10, cy], [cx + R + 10, cy], '#cfcde0', 1.4)
  line([cx, cy - R - 10], [cx, cy + R + 10], '#cfcde0', 1.4)
  if (s.fast > 1) {
    disc([cx, cy], R / s.fast, null, teal + '77', 2)
    // Both circles have a name, as the speed of the big block at the start
    for (const k of [1 / s.fast, 1])
      text(`speed ${k * s.fast}`, cx + 0.71 * k * R + 7, cy + 0.71 * k * R + 11, {
        size: 12.5,
        weight: 720,
        color: words[1],
        align: 'left',
      })
  }
  disc([cx, cy], R, null, teal, 3)
  hops(m, v, r, ([x, y]) => [cx + R * x, cy - R * y], R, +magnify)
  if (magnify) for (const side of [-1, 1]) lens(m, v, r, L.ring, side, f)
  legend(L.ring)
}
// What happens on the circle, drawn where `P` puts the places of the unit circle, with `S` pixels to the unit. `kind` is 0 for the
// circle, 1 for the circle with lenses (which take the place of the numbers beside the angle) and 2 for a lens, which only draws
// the dots that are inside it: `view` is its middle and its radius.
function hops(m, v, r, P, S, kind, view) {
  const big = kind < 2,
    a = angle(m),
    N = r.N,
    Q = (turn, k = 1) => P([k * cos(turn), k * sin(turn)]),
    [cx, cy] = P([0, 0]),
    ring = 1 + (big ? 12 : 8) / S
  // The stopping wedge, and the angle that makes it: between the wall's mirror and the blocks' mirror
  fade(v.angle, () => {
    const turns = Array.from({ length: 24 }, (_, i) => PI / 2 - a + (a * i) / 23)
    path([[cx, cy], ...turns.map((t) => Q(t))], null, 0, { fill: orange + '55' })
    // The points that the hits land on are 2α apart, a mirror and the other one turn a point by 2α.
    path(
      Array.from({ length: 12 }, (_, i) => Q(-PI / 2 + (2 * a * i) / 11, ring)),
      orange,
      3,
    )
    if (kind) return
    path(
      turns.map((t) => Q(t, 0.5)),
      orange,
      3,
    )
    // The number stands beside the angle where it fits inside the circle, and the letter alone where it does not.
    const named = `α ${m === 1 || m === 3 ? '=' : '≈'} ${+((a * 180) / PI).toFixed(a < 0.1 ? 2 : 1)}°`
    if (tagWidth(named) < S - 14) tag(named, cx - 14, cy - S * 0.3, words[0], 'right')
    else text('α', cx - 14, cy - S * 0.55, { size: 17, weight: 800, color: words[0], align: 'right' })
    text('2α', cx + 22, cy + S + 28, { size: 14, weight: 800, color: words[0], align: 'left' })
  })
  // The two mirrors, each with its name at its upper end
  const mirror = (x, y, alpha, name, away) =>
    fade(alpha, () => {
      line(P([-x * ring, -y * ring]), P([x * ring, y * ring]), ink, 1.8, { dash: [7, 6] })
      if (!big) return
      const [nx, ny] = P([x * (1 + 14 / S), y * (1 + 14 / S)])
      text(name, nx + away * 5, ny - 9, { size: 13, weight: 720, align: away > 0 ? 'left' : 'right' })
    })
  mirror(0, 1, v.wall, 'wall', -1)
  mirror(sin(a), cos(a), v.slant, 'blocks', 1)
  // Every hit that has happened is a violet dot. The first point is the start.
  const upTo = min(N, floor(v.J)),
    size = !big ? 3.6 : N < 50 ? 3.4 : N < 400 ? 2.2 : 1.3
  ctx.beginPath()
  for (let k = 1; k <= upTo; k++) {
    const [x, y] = P(place(m, k))
    if (view && hypot(x - view[0][0], y - view[0][1]) > view[1] + size) continue
    ctx.moveTo(x + size, y)
    ctx.arc(x, y, size, 0, 7)
  }
  ctx.fillStyle = violet + 'cc'
  ctx.fill()
  disc(P(place(m, 0)), 4.5, '#fff', ink, 1.8)
  // The way of the first few hops, one chord for each. A mirror moves a point along a straight line.
  const slow = v.T.slow
  for (let j = 0; j < min(upTo, slow); j++) line(P(place(m, j)), P(place(m, j + 1)), ink + '66', 1.6)
  if (v.J < slow) line(P(place(m, floor(v.J))), P(between(m, v.J, N)), ink, 2)
  disc(P(between(m, v.J, N)), 7, ink, '#fff', 2.5)
}
// A round lens inside the circle, with two thin lines to the place that it magnifies: the start at the bottom (`side` −1) or the
// middle of the wedge at the top (`side` 1). The hops and the mirrors are drawn in it again, `f` times as large about that place.
function lens(m, v, r, { cx, cy, R }, side, f) {
  const a = angle(m),
    lr = lensSize(R),
    turn = side < 0 ? -PI / 2 : PI / 2 - a / 2,
    here = [cx + R * cos(turn), cy - R * sin(turn)],
    d = lr + 12,
    C = [here[0], here[1] + side * d],
    S = R * f,
    P = ([x, y]) => [C[0] - S * cos(turn) + S * x, C[1] + S * sin(turn) - S * y],
    // The thin lines touch the lens where a line from the place would only just miss it
    [cosine, sine] = [lr / d, sqrt(1 - (lr / d) ** 2)]
  fade(side < 0 ? v.lens : v.angle, () => {
    for (const k of [-1, 1]) line(here, [C[0] + lr * k * sine, C[1] - side * lr * cosine], ink + '55', 1.2)
    disc(C, lr, '#fff')
    ctx.save()
    ctx.beginPath()
    ctx.arc(C[0], C[1], lr - 1, 0, 7)
    ctx.clip()
    // The circle is a line there, as straight as a pencil can draw it
    path(
      Array.from({ length: 9 }, (_, i) =>
        P([cos(turn + ((i - 4) * lr) / (3.2 * S)), sin(turn + ((i - 4) * lr) / (3.2 * S))]),
      ),
      teal,
      3,
    )
    hops(m, v, r, P, S, 2, [C, lr])
    // At the top the angle is named beside the wedge, and at the bottom the hop.
    fade(v.angle, () =>
      side > 0
        ? text('α', C[0] + S * a * 0.5 + 12, C[1] + 22, { size: 15, weight: 800, color: words[0] })
        : text('2α', C[0] + S * a, C[1] + 24, { size: 12.5, weight: 800, color: words[0] }),
    )
    ctx.restore()
    disc(C, lr, null, ink, 1.8)
    text(`× ${+f.toPrecision(2)}`, C[0] + lr + 8, C[1], { size: 12, weight: 700, align: 'left' })
  })
}
// What the two directions are: kept in a corner that the circle leaves free, with short words where there is no room
function legend({ legend: [x, y], x: left, w }) {
  const fits = textWidth('across: small block', { size: 12.5, weight: 620 }) <= left + w - x - 24
  ;[
    [fits ? 'across: small block' : 'across: small', sand],
    [fits ? 'up: big block' : 'up: big', slate],
  ].forEach(([label, fill], i) => {
    const at = y + i * 18
    path(box(x + 4, 11, 11, at + 5), ink, 1.4, { fill, close: true })
    text(label, x + 22, at - 1, { size: 12.5, weight: 620, color: gray, align: 'left' })
  })
}
