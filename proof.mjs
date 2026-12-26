// Circle, third part, without a page: where every piece of the two proofs of A = πr² is, when the circle is
// opened as far as `open` says. The radius is 1, so the picture has no unit. The words carry the real numbers.
import { chain, split, shifted, upsideDown, chord, height, half, bend } from './slices.mjs'

const { PI, sin, cos, tan } = Math
const lerp = (a, b, p) => a + (b - a) * p

// ── Slices ──────────────────────────────────────────────────────────────────
// Half of the gap between the two halves of the circle, when they lie apart. While a half opens like a fan, its
// outer slices come up by 0.3 at the most, and the other half comes down by the same. With 0.42, nothing touches.
export const gap = 0.42
// The whole shape is as wide as half of the straight edges: n ÷ 2 of them, and each has the length 2 sin(π ÷ n).
export const width = (n) => (n / 2) * chord(1, n)
// How often a circle with n slices is cut in two, until it has 96 slices or more, and nobody sees a wave. Archimedes
// stopped at 96, and so do we.
export const doublings = (n) => Math.max(0, Math.ceil(Math.log2(96 / n - 1e-9)))

// The two rows of n ÷ 2 slices each. Everything is a number from 0 to 1:
//   sep    the halves of the circle move apart             open  both halves open like fans
//   slide  the lower row moves half a slice to the left    fit   the rows move toward each other
//   cut    every slice falls apart into two halves, which open up (the rows have to be open)
// The pieces have a `row` ('low' is the lower half of the circle), the number `n` of pieces that a whole circle
// would have, and the place of their tip and their turn, as in slices.mjs.
export function rows(n, { sep = 0, open = 0, slide = 0, fit = 0, cut = 0 } = {}) {
  const m = n / 2,
    [c, h, c2, h2] = [chord(1, n), height(1, n), chord(1, 2 * n), height(1, 2 * n)],
    // While a cut goes on, the shape of the rows changes from the first one to the second one.
    [edge, tall] = [lerp(c, c2, cut), lerp(h, h2, cut)],
    // Where the rows meet, the lower tips are at `up` and the upper tips are `tall` below them. Then the whole
    // shape, which is 1 + (1 − tall) high, is as far above the middle as it is below.
    up = tall / 2,
    low = cut > 0 ? split(m, n, 1, cut) : chain(m, n, 1, open),
    count = cut > 0 ? 2 * n : n,
    lower = shifted(low, -(edge / 2) * slide, -gap * sep * (1 - fit) + up * fit),
    upper = shifted(upsideDown(low), 0, gap * sep * (1 - fit) + (up - tall) * fit),
    piece = (row) => (slice, j) => ({ slice, n: count, row, j })
  return { pieces: [...lower.map(piece('low')), ...upper.map(piece('high'))] }
}
// The first slice of the lower row, cut in two. The left half is the one that travels to the other end.
export function halves(pieces, n) {
  const [first, ...rest] = pieces,
    turn = half(2 * n)
  return [-1, 1]
    .map((side) => ({
      ...first,
      n: 2 * n,
      side,
      slice: { ...first.slice, turn: first.slice.turn + side * turn },
    }))
    .concat(rest)
}
// The way of the half slice, from its place at the left end to its place at the right end, which is m · c to the
// right. It lifts straight up until nothing is in its way, travels over the top, and slides into its place along the
// edge that it shares with the last tooth of the upper row. If it came straight down, it would sit on that tooth.
// The three numbers from 0 to 1 are the parts of the way: up, over, and down along the edge.
export function hop(n, { lift = 0, over = 0, down = 0 } = {}) {
  const c = chord(1, n),
    top = 1 + (1 - height(1, n)) + 0.1,
    end = (n / 2) * c,
    far = end + top * tan(PI / n)
  return [(1 - down) * over * far + down * end, (1 - down) * lift * top]
}
// Everything that moves is the half slice, and the left end of the row.
export const move = ([dx, dy], piece) =>
  piece.side === -1
    ? { ...piece, slice: { ...piece.slice, tip: [piece.slice.tip[0] + dx, piece.slice.tip[1] + dy] } }
    : piece

// ── Rings ───────────────────────────────────────────────────────────────────
// Rings of a disc with the radius 1, `count` of them, all as wide as the next one. A thin ring is almost a strip
// that is as wide as the ring and as long as its middle line, and every piece here has the area of that strip:
// 2π · middle radius · width.
//   open  the rings are cut at the top and open together, until they lie flat. At 1, they are a triangle of steps.
//   flip  the left half turns over like a page and slides to the right, until it fits onto the other half.
// Every piece is a whole ring (0), or the outline of half a ring, left (−1) or right (1) of the middle, once the page
// turns. `back` says that the piece has
// turned over and shows its other side. The whole picture moves up and to the side, so that it stays in the middle.
export function ringsAt(count, { open = 0, flip = 0 } = {}, steps = 36) {
  const turn = PI * flip,
    [dx, dy] = [(-PI / 2) * flip, 0.5 * open],
    // The page turns around the line that goes through the middle of the triangle.
    axis = -0.5 + dy,
    pieces = []
  for (let i = 0; i < count; i++) {
    const [mid, wide] = [(i + 0.5) / count, 1 / count],
      bent = (1 - open) / mid,
      side = (from, to, left, more = 1) => {
        const outer = [],
          inner = []
        for (let j = 0; j <= steps * more; j++) {
          const u = from + ((to - from) * j) / (steps * more),
            [x, y] = bend(u, bent),
            [nx, ny] = [-sin(bent * u), cos(bent * u)]
          outer.push([x - (nx * wide) / 2, y - (ny * wide) / 2 - mid + dy])
          inner.push([x + (nx * wide) / 2, y + (ny * wide) / 2 - mid + dy])
        }
        const points = [...outer, ...inner.reverse()].map(([x, y]) =>
          left ? [x + PI * flip + dx, axis + (y - axis) * cos(turn)] : [x + dx, y],
        )
        return {
          points,
          ring: i,
          side: more === 2 ? 0 : left ? -1 : 1,
          back: left && cos(turn) < 0,
          lift: left ? sin(turn) : 0,
        }
      }
    // Until the page turns, a ring is one piece, so that nobody sees a seam where there is none.
    if (flip) pieces.push(side(-PI * mid, 0, true), side(0, PI * mid, false))
    else pieces.push(side(-PI * mid, PI * mid, false, 2))
  }
  return pieces
}
// The width of the lowest strip when the rings lie flat: it is the middle line of the outer ring.
export const base = (count) => 2 * PI * (1 - 0.5 / count)

// ── Squares ─────────────────────────────────────────────────────────────────
// The rectangle that both proofs end with is π wide and 1 high. Cut it into squares with the side 1: there are
// three of them and a bit more. Every piece is [from, to].
export function squares(left = -PI / 2, wide = PI) {
  const list = []
  for (let x = 0; x < wide - 1e-9; x++) list.push([left + x, left + Math.min(wide, x + 1)])
  return list
}
