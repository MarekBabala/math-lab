// Circle, third part, the paper: the circle in pieces, the squares at the end, and the words that stand next to them.
import { marks, words, tints, ink, gray, ease, fade, sheet, at, line, path, tag } from './paper.js'
import { guessed } from './calculus.js'
import { outline } from './slices.mjs'
import { rows, halves, hop, move, ringsAt, squares, base } from './proof.mjs'
import { look } from './insidefilm.js'
import { shades, edge } from './pie.js'

const { PI, sign, min, max } = Math

// ── Words beside the drawing ────────────────────────────────────────────────
// A line with two ticks beside a part of the drawing, `away` pixels from it, and its name on a slip behind it.
// A slip never lies on a line: the name stands at the other side of the line. The line has the bright shade, and the
// letters have the dark one.
const letters = (color) => words[marks.indexOf(color)]
function across(from, to, y, away, name, color, alpha = 1) {
  fade(alpha, () => {
    const [[a, py], [b]] = [at(from, y), at(to, y)],
      down = py - away
    line([a, down], [b, down], color, 1.8)
    for (const x of [a, b]) line([x, down], [x, down + 6 * sign(away)], color, 1.8)
    tag(name, (a + b) / 2, down - 22 * sign(away), letters(color))
  })
}
function along(from, to, x, away, name, color, alpha = 1) {
  fade(alpha, () => {
    const [[px, a], [, b]] = [at(x, from), at(x, to)],
      beside = px + away
    line([beside, a], [beside, b], color, 1.8)
    for (const y of [a, b]) line([beside, y], [beside - 6 * sign(away), y], color, 1.8)
    tag(name, beside + 8 * sign(away), (a + b) / 2, letters(color), away < 0 ? 'right' : 'left')
  })
}
// A color between two others, from 0 to 1
const tone = (a, b, p) =>
  '#' +
  [1, 3, 5]
    .map((i) =>
      Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - p) + parseInt(b.slice(i, i + 2), 16) * p)
        .toString(16)
        .padStart(2, '0'),
    )
    .join('')
const reach = (pieces, pick) => {
  const points = pieces.filter(pick).flatMap((piece) => outline(piece.slice, 1, piece.n))
  return {
    left: min(...points.map(([x]) => x)),
    right: max(...points.map(([x]) => x)),
    top: max(...points.map(([, y]) => y)),
    bottom: min(...points.map(([, y]) => y)),
  }
}

// ── The pieces ──────────────────────────────────────────────────────────────
// All pieces of the slices at this moment
export function slicesAt(v) {
  const pieces = rows(v.n, { sep: v.sep, open: v.open, slide: v.slide, fit: v.fit, cut: v.cut }).pieces
  if (v.p < 0.8 && !v.ghost) return pieces
  // The half slice that travels is drawn last, because it passes over the others.
  return halves(pieces, v.n)
    .map((piece) => move(hop(v.n, v.hop), piece))
    .sort((a, b) => (a.side === -1) - (b.side === -1))
}
function drawSlices(v) {
  const pieces = slicesAt(v)
  const thin = pieces[0].n > 96 ? 0.35 : pieces[0].n > 48 ? 0.6 : 1.4
  // The half slice that a hand carries is orange, because orange is what a hand holds.
  const held = max(v.hop ? v.hop.lift * (1 - v.hop.down) : 0, 0.8 * v.ghost)
  for (const piece of pieces) {
    const points = outline(piece.slice, 1, piece.n).map(([x, y]) => at(x, y)),
      mine = piece.side === -1 ? held : 0,
      shade = shades[piece.row === 'low' ? 0 : 1]
    // With the squares, the lines between the slices fade, so that the numbers do not lie on them.
    path(points, mine ? tone(edge, marks[0], mine) : tone(edge, shade, 0.7 * v.squares), thin + 1.6 * mine, {
      fill: mine ? tone(shade, tints[0], mine) : shade,
    })
    path(points.slice(1), marks[1], 3)
  }
  // Where the half slice will fit: the same piece, at the other end
  if (v.ghost > 0) {
    const [home] = halves(rows(v.n, { sep: v.sep, open: v.open, slide: v.slide, fit: v.fit }).pieces, v.n),
      [dx] = hop(v.n, { lift: 0, over: 1, down: 1 }),
      there = { ...home.slice, tip: [home.slice.tip[0] + dx, home.slice.tip[1]] }
    fade(v.ghost, () =>
      path(
        outline(there, 1, home.n).map(([x, y]) => at(x, y)),
        marks[0],
        2,
        { dash: [6, 5], fill: tints[0] + '66' },
      ),
    )
  }
  // Every slice gets a line before it is cut: all of them, or the first one, which goes to the other end.
  fade(v.lines, () => {
    for (const { slice, n } of pieces)
      line(at(...slice.tip), at(...outline(slice, 1, n, 2)[2]), ink + 'bb', 2, { dash: [5, 6] })
  })
  if (v.p < 0.8 && !v.cut)
    fade(v.dash, () => {
      const { slice, n } = pieces[0]
      line(at(...slice.tip), at(...outline(slice, 1, n, 2)[2]), ink + 'bb', 2, { dash: [5, 6] })
    })
  // The rim of each row, one half of the way around: πr
  const top = reach(pieces, (piece) => piece.row === 'high'),
    low = reach(pieces, (piece) => piece.row === 'low'),
    // The words leave while the rows are apart for a cut, and while the half slice passes over the top.
    rim = v.told * ease(v.p, 0.4, 0.45) * (1 - v.parted) * (1 - ease(v.p, 0.76, 0.8) + ease(v.p, 0.97, 1))
  across(top.left, top.right, top.top, 16, 'πr', marks[1], rim)
  // With the squares, the number of the last piece needs the room below the rectangle.
  across(low.left, low.right, low.bottom, -16 - 30 * v.squares, 'πr', marks[1], rim)
  return pieces
}
function drawRings(v) {
  const pieces = ringsAt(v.k, { open: v.open, flip: v.flip })
  // The half that has turned over shows its back, a little darker, and it throws a shadow while it is up.
  for (const piece of pieces.toSorted((a, b) => a.lift - b.lift)) {
    const points = piece.points.map(([x, y]) => at(x, y))
    if (piece.lift > 0.02)
      path(
        points.map(([x, y]) => [x + 6 * piece.lift, y + 9 * piece.lift]),
        null,
        0,
        { fill: '#211f3c22' },
      )
    path(points, edge, v.k > 32 ? 0.6 : 1.4, { fill: piece.back ? '#b3a5ff' : shades[piece.ring % 2] })
  }
  fade(v.cut * (1 - v.open), () => line(at(0, 0), at(0, 1), ink + 'bb', 2, { dash: [5, 6] }))
  fade(v.axis * (1 - ease(v.p, 0.7, 0.8)), () =>
    line(at(0, 0.5), at(0, -0.5), ink + 'bb', 2, { dash: [5, 6] }),
  )
  // The triangle: how wide and how high
  const triangle = v.told * ease(v.p, 0.48, 0.52) * (1 - ease(v.p, 0.6, 0.66)),
    wide = base(v.k) / 2
  across(-wide, wide, -0.5, -16, '≈ 2πr', marks[1], triangle)
  along(-0.5, 0.5, -wide, -16, 'r', marks[0], triangle)
  return pieces
}

// ── The question ────────────────────────────────────────────────────────────
// A square with the side r, made of two radii. And the shape that somebody has chosen, in gray: it is real, and
// the circle is larger than the first two and smaller than the last.
function drawQuestion(v, s) {
  if (v.guess <= 0) return
  fade(v.guess, () => {
    path([at(0, 0), at(1, 0), at(1, 1), at(0, 1)], marks[0], 2.4, { fill: tints[0] + 'cc' })
    line(at(0, 0), at(1, 0), marks[0], 4)
    line(at(0, 0), at(0, 1), marks[0], 4)
    tag('r', ...at(1.17, 0.5), words[0])
    const pick = s.ask === 'guess' ? guessed(s) : -1,
      twelve = Array.from({ length: 12 }, (_, i) => [
        Math.cos((i * PI) / 6 + PI / 12),
        Math.sin((i * PI) / 6 + PI / 12),
      ]),
      shape = [
        [
          [1, 0],
          [0, 1],
          [-1, 0],
          [0, -1],
        ],
        twelve,
        null,
        [
          [1, 1],
          [-1, 1],
          [-1, -1],
          [1, -1],
        ],
      ][pick]
    if (!shape) return
    path(
      shape.map(([x, y]) => at(x, y)),
      gray,
      2,
      { dash: [7, 6] },
    )
    tag(['2 r²', '3 r²', '', '4 r²'][pick], ...at(-1.36, 0), gray)
  })
}
// What the two proofs end with: a rectangle that is πr wide and r high, in squares with the side r
function drawEnd(v) {
  const [left, right] = [-PI / 2, PI / 2],
    arrived = v.told * ease(v.p, 0.96, 1)
  if (v.how === 'rings')
    (across(left, right, -0.5, -16 - 30 * v.squares, 'πr', marks[1], arrived),
      across(left, right, 0.5, 16, 'πr', marks[1], arrived))
  along(-0.5, 0.5, left, -16, 'r', marks[0], arrived)
  fade(v.squares, () => {
    const list = squares()
    for (const [a, b] of list) {
      line(at(a, -0.5), at(a, 0.5), marks[0], 2, { dash: [5, 5] })
      if (b - a > 0.99) tag(String(Math.round(b - left)), ...at((a + b) / 2, 0), words[0])
    }
    line(at(right, -0.5), at(right, 0.5), marks[0], 2, { dash: [5, 5] })
    // The last piece is too narrow for a number, so its number stands below it, where the words have made room.
    const [x, y] = at(right - 0.07, -0.5)
    tag('≈ 0.14', x, y + 21, words[0])
  })
}

export function drawInside(s) {
  const v = look(s)
  sheet([-v.wide, v.wide], [-v.tall, v.tall], { equal: true, axes: false, film: true })
  if (v.how === 'rings') drawRings(v)
  else drawSlices(v)
  drawQuestion(v, s)
  drawEnd(v)
}
