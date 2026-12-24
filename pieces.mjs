// Henry Perigal's puzzle. The hypotenuse of a right triangle lies on the x-axis,
// from 0 to c, with its square below it. The square on the longer leg is cut twice
// through its middle, along the hypotenuse and at a right angle to it. Both cuts are
// as long as the hypotenuse. Without turning, the four pieces go into the corners of
// the big square, and the square on the shorter leg fills the hole they leave.
import { add, sub, mul, lerp, dot, cross, mid } from './geometry.mjs'

const rounds = [
  [1, 0],
  [0, 1],
  [-1, 0],
  [0, -1],
]
export function perigal(a, b) {
  const c = Math.hypot(a, b),
    [short, long] = a < b ? [a, b] : [b, a],
    corner = [(short * short) / c, (short * long) / c],
    // Along the longer leg, and out of the triangle.
    along = [long / c, -short / c],
    out = [short / c, long / c],
    middle = add(corner, mul(add(along, out), long / 2)),
    goal = [c / 2, -c / 2],
    left = [-out[1] * short, out[0] * short]
  const square = [[0, 0], corner, add(corner, left), left]
  const pieces = [
    {
      points: square,
      by: sub(goal, mid(square[0], square[2])),
      grid: [[0, 0], mul(corner, 1 / short), mul(left, 1 / short)],
    },
    ...rounds.map((cut, i) => {
      const next = rounds[(i + 1) % 4],
        tip = [add(along, out), sub(out, along), mul(add(along, out), -1), sub(along, out)][i]
      return {
        points: [
          middle,
          add(middle, mul(cut, c / 2)),
          add(middle, mul(tip, long / 2)),
          add(middle, mul(next, c / 2)),
        ],
        // The corner in the middle of the square becomes a corner of the big one.
        by: sub(sub(goal, mul(add(cut, next), c / 2)), middle),
        grid: [corner, along, out],
      }
    }),
  ]
  // This was the picture with the shorter leg on the left. Otherwise it is mirrored.
  const turn = ([x, y]) => [c - x, y]
  if (a < b) return { c, corner, pieces }
  return {
    c,
    corner: turn(corner),
    pieces: pieces.map(({ points, by, grid: [from, ...ways] }) => ({
      points: points.map(turn),
      by: [-by[0], by[1]],
      grid: [turn(from), ...ways.map(([x, y]) => [-x, y])],
    })),
  }
}

// The lines between the unit squares that are printed on a piece. Each is cut off at
// the edges.
export function printed({ points, grid: [from, ...ways] }, unit = 1) {
  const lines = []
  for (const way of ways) {
    const far = points.map((p) => dot(sub(p, from), way) / unit),
      last = Math.max(...far) - 1e-6
    for (let at = Math.ceil(Math.min(...far) + 1e-6); at < last; at++) {
      const ends = points.flatMap((p, i) => {
        const j = (i + 1) % points.length
        return far[i] < at !== far[j] < at ? [lerp(p, points[j], (at - far[i]) / (far[j] - far[i]))] : []
      })
      if (ends.length === 2) lines.push(ends)
    }
  }
  return lines
}

// The place where a piece of cardboard with this shape would balance.
export function balance(points) {
  let sum = 0,
    x = 0,
    y = 0
  points.forEach((p, i) => {
    const q = points[(i + 1) % points.length],
      part = cross(p, q)
    sum += part
    x += (p[0] + q[0]) * part
    y += (p[1] + q[1]) * part
  })
  return [x / (3 * sum), y / (3 * sum)]
}
