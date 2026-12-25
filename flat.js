// Sphere, Skin: the end of the film "Peel the ball". The label of the can lies flat as a rectangle, 2πr long and 2r
// high. Cut it along its middle line, and cut each half along a diagonal: four right triangles with the legs
// 2πr and r. Each triangle is a stack of thin strips, and the strip at the distance d from its tip is 2πd long.
// So every strip curls into the ring with the radius d, and the triangle becomes a flat disc with the radius r:
// πr², the same as half of the base times the height, 1/2 · 2πr · r.
// All of this lives in the plane of the label, in units of r (x to the right, y up), and everything here is a pure
// function of the shares of the film, so that it can be drawn at any moment.
import { clamp, mix, ctx } from './paper.js'
import * as S from './solids.mjs'

const { PI, sin, cos, floor } = Math

export const STRIPS = 16
// Where the discs end up: a square of four, the centers this far from the middle (in r)
const G = 1.1
// The four triangles. `tip` is where the strips begin, `up` is +1 if they grow upward and −1 if downward, `lean`
// is +1 if they reach to the right of the tip, and `disc` is the middle of the disc that they become. The two
// at the corners of one diagonal curl first, so that the other two roll out from under them.
export const triangles = [
  { tip: [-PI, 0], up: 1, lean: 1, disc: [-G, G], late: false },
  { tip: [PI, 1], up: -1, lean: -1, disc: [G, G], late: true },
  { tip: [-PI, -1], up: 1, lean: 1, disc: [-G, -G], late: true },
  { tip: [PI, 0], up: -1, lean: -1, disc: [G, -G], late: false },
]
// How far a triangle moves straight up or down, from its place in the rectangle to the place where its tip
// stands at the height of the middle of its disc
export const lift = ({ tip, disc }) => disc[1] - tip[1]

// The colors of the label as the painter shows them. Seen from the inside, which is what the first view has, it is
// 35 % whiter, and lit from the front. Seen from the outside, in a view that was turned around, it is dark, because
// the light does not turn. The belt i of the can is the same belt on the label.
export const paperColor = (i, outside = false) => {
  const color = S.rgb(i % 2 ? S.LIGHT_VIOLET : S.VIOLET)
  return outside
    ? S.lit(color, -S.LIGHT[2], 0)
    : S.lit(
        color.map((c) => c + (255 - c) * 0.35),
        S.LIGHT[2],
        0,
      )
}
// The thin dark line where two belts meet: the painter takes 0.42 · 0.6 of the color away
const BELT_LINE = 'rgba(0, 0, 0, 0.252)'
const css = (c) => `rgb(${c.map(Math.round)})`

// The outline of the strip j of a triangle, as places in the plane. `apart` is how far the triangle has moved
// up or down, `center` how far its strips have slid to stand over each other, and `curl` how far they have
// rolled up (0 flat, 1 a ring). The first half of the list is one edge of the strip, the second half the other.
export function strip(tri, j, { apart = 0, center = 0, curl = 0, n = STRIPS } = {}) {
  const { tip, up, lean, disc } = tri,
    [d0, d1] = [j / n, (j + 1) / n],
    dc = (d0 + d1) / 2,
    wide = (d1 - d0) / 2,
    steps = 36,
    kappa = curl / dc,
    // The middle of the strip. First it slides to the middle line, so that the triangle stands straight, and
    // while it curls, the whole triangle goes to the column of its disc.
    flatX = tip[0] + lean * PI * dc,
    mid = [flatX * (1 - center) + disc[0] * curl, tip[1] + up * dc + lift(tri) * apart],
    place = (v, k) => {
      const length = 2 * PI * (dc + v),
        // How far along the strip this point is from the middle of its edge, going to the right
        along = (k / steps - 0.5) * length * lean,
        // The slanted end of a strip that has not slid yet
        slant = lean * PI * v * (1 - center)
      if (curl < 1e-5) return [mid[0] + slant + along, mid[1] + up * v]
      // The inner edge of the first strip becomes a point, and it needs no angle.
      const stretch = 1 + kappa * v,
        angle = stretch > 1e-9 ? (along * kappa) / stretch : 0,
        round = 1 / kappa + v
      return [mid[0] + slant + round * sin(angle), mid[1] + up * (round * cos(angle) - 1 / kappa)]
    },
    edge = (v) => Array.from({ length: steps + 1 }, (_, k) => place(v, k))
  return [...edge(-wide), ...edge(wide).reverse()]
}
// The belt of the can that a strip comes from, counted from the bottom. The label is 2 high and has 8 belts.
export const beltOf = (tri, j, n = STRIPS, belts = 8) =>
  clamp(0, floor(((tri.tip[1] + tri.up * ((j + 0.5) / n) + 1) * belts) / 2), belts - 1)

// Draw the label. In the rectangle it is eight belts, exactly as the painter shows them, so that nothing changes
// when the painter lets go of it. Once the triangles move, it is strips. `place` turns a place of the plane (in r)
// into a place on the paper. `seams` is how strongly the thin white lines between the strips show, and the thin
// dark lines of the belts fade as they come. `curl` is the share of the curl of the first two triangles and of the
// other two.
export function flat(place, { apart, center, curl: [first, second], seams, outside = false, n = STRIPS }) {
  ctx.lineWidth = 1
  ctx.lineJoin = 'round'
  if (!apart) return belts(place, outside)
  for (const tri of [...triangles.filter((t) => t.late), ...triangles.filter((t) => !t.late)]) {
    const curl = tri.late ? second : first
    for (let j = 0; j < n; j++) {
      const color = paperColor(beltOf(tri, j, n), outside),
        points = strip(tri, j, { apart, center, curl, n }).map(place),
        half = points.length / 2,
        // A ring that has closed has no end: its two edges are two loops, and no line crosses it.
        loops = curl >= 1 ? [points.slice(0, half), points.slice(half).reverse()] : [points]
      ctx.beginPath()
      for (const loop of loops) {
        loop.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)))
        ctx.closePath()
      }
      ctx.fillStyle = css(color)
      // A line of the same color as the paper hides the hair that the screen leaves between two neighbors.
      ctx.strokeStyle = css(mix(color, [255, 255, 255], 0.85 * seams))
      ctx.fill(curl >= 1 ? 'evenodd' : 'nonzero')
      ctx.stroke()
      // Where one belt ends and the next begins
      if (j && beltOf(tri, j, n) !== beltOf(tri, j - 1, n) && seams < 1) {
        ctx.beginPath()
        points.slice(0, half).forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)))
        ctx.strokeStyle = BELT_LINE
        ctx.globalAlpha *= 1 - seams
        ctx.stroke()
        ctx.globalAlpha /= 1 - seams
      }
    }
  }
}
// The rectangle: eight belts, with a thin dark line wherever two belts meet or the label ends
function belts(place, outside) {
  const corners = (y0, y1) =>
      [
        [-PI, y0],
        [PI, y0],
        [PI, y1],
        [-PI, y1],
      ].map(place),
    h = 2 / 8
  for (let i = 0; i < 8; i++) {
    ctx.beginPath()
    corners(-1 + i * h, -1 + (i + 1) * h).forEach(([x, y], k) => (k ? ctx.lineTo(x, y) : ctx.moveTo(x, y)))
    ctx.closePath()
    ctx.fillStyle = css(paperColor(i, outside))
    ctx.fill()
  }
  // The lines lie inside the label, and the ends of the label have half a line
  ctx.save()
  ctx.beginPath()
  corners(-1, 1).forEach(([x, y], k) => (k ? ctx.lineTo(x, y) : ctx.moveTo(x, y)))
  ctx.closePath()
  ctx.clip()
  ctx.strokeStyle = BELT_LINE
  for (let i = 0; i <= 8; i++) {
    ctx.beginPath()
    ;[place([-PI, -1 + i * h]), place([PI, -1 + i * h])].forEach(([x, y], k) =>
      k ? ctx.lineTo(x, y) : ctx.moveTo(x, y),
    )
    ctx.stroke()
  }
  ctx.restore()
}
// The outline of a triangle, for the cuts
export function outline(tri, apart) {
  const { tip, up, lean } = tri,
    y = lift(tri) * apart
  return [tip, [tip[0], tip[1] + up], [tip[0] + lean * 2 * PI, tip[1] + up]].map(([x, h]) => [x, h + y])
}
