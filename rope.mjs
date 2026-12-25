// The rope around a ball, without a page. A rope lies tight around a circle. It is made `more` longer and lifted by
// the same height all the way round. C = 2πr says how high: 2π(r + h) = C + more, so h = more ÷ 2π, for every r.
// The picture is true for a ball that is 1 wide in the units of `more`, and the page says that it is not to scale
// for the others. The film unrolls the rope into a line, adds the piece, and rolls it up again, a bit larger.
import { ease } from './paper.js'
import { bend } from './slices.mjs'
import { TAU } from './around.mjs'

const { PI, sin, cos } = Math
// The height of the rope, for a rope that is `more` longer. The ball has the radius 1.
export const gapOf = (more) => more / TAU

export const when = {
  blend: 0.5,
  unroll: [0.8, 3.2],
  join: [3.8, 5.0],
  roll: [5.8, 9.4],
  end: 11,
}
export const stops = [3.4, 5.2, 9.6, when.end]
const film = (t) => ({
  unrolled: ease(t, ...when.unroll),
  joined: ease(t, ...when.join),
  rolled: ease(t, ...when.roll),
})
// The three numbers of the picture at this moment: what a visitor has left, or the film
export function look(s) {
  const own = { unrolled: s.unrolled, joined: s.joined, rolled: s.rolled }
  if (!s.t) return own
  const now = film(s.t),
    b = ease(s.t, 0, when.blend)
  return Object.fromEntries(Object.keys(own).map((key) => [key, own[key] + (now[key] - own[key]) * b]))
}

// The rope as two lists of points: the old rope, and the piece that was added. Before the piece is joined, the
// rope is a ring that opens to a line below the ball. After that, the line closes to a larger ring around the ball.
// A rope is a line that is bent: `spot` is the place at the length u along it.
const spot =
    (r, open, [dx, dy]) =>
    (u) => {
      const [x, y] = bend(u, (1 - open) / r)
      return [x + dx, y - r + dy]
    },
  along = (from, to, place, n = 60) =>
    Array.from({ length: n + 1 }, (_, i) => place(from + ((to - from) * i) / n))
export function rope({ more }, { unrolled, joined, rolled }) {
  const g = gapOf(more),
    R = 1 + g
  if (!joined) return { old: along(-PI, PI, spot(1, unrolled, [0, -g * unrolled])), added: [] }
  // The line lies a bit to the right until it closes. The new piece is its last part, `more` long.
  const place = spot(R, 1 - rolled, [PI * g * (1 - rolled), 0]),
    cut = PI * R - more
  return { old: along(-PI * R, cut, place), added: along(cut, cut + more * joined, place, 40) }
}
// The marks for "all the way round": short lines between the ball and the rope, at the height of the rope
export const spokes = (more, count = 16) =>
  Array.from({ length: count }, (_, i) => {
    const turn = (2 * PI * (i + 0.5)) / count
    return [
      [cos(turn), sin(turn)],
      [(1 + gapOf(more)) * cos(turn), (1 + gapOf(more)) * sin(turn)],
    ]
  })
// What the paper shows, in radii of the ball. The line is wide, and the ring is not: the paper comes closer while the
// rope is a ring, and goes back while it is a line.
export function frame(more, { unrolled, rolled }) {
  const R = 1 + gapOf(more),
    flat = [
      [-PI - 0.9, PI + more + 0.9],
      [-R - 1.2, R + 0.5],
    ],
    ring = [
      [-R - 0.7, R + 2],
      [-R - 0.6, R + 0.6],
    ],
    w = unrolled * (1 - rolled)
  return flat.map(([low, high], i) => [low * w + ring[i][0] * (1 - w), high * w + ring[i][1] * (1 - w)])
}
