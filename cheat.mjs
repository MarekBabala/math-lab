// Spot the cheat, the numbers. Picture 1: a square of side n (a Fibonacci number) is cut into two triangles and two
// trapezoids, and the same four pieces make a rectangle that has one small square more or one less. Picture 2: a
// staircase round a circle of diameter 1 is 4 long, however many steps it has. The two films are pure functions of the
// time, so that a picture can be stopped, dragged and drawn again at any moment.
import { clamp, ease } from './paper.js'

const { abs, atan, hypot, sin, cos, tan, PI, round, floor, sqrt, log2 } = Math,
  gcd = (a, b) => (b ? gcd(b, a % b) : a)

// ── Picture 1: the pieces ───────────────────────────────────────────────────
export const sizes = [5, 8, 13, 21, 34, 55]
// The strip with the two triangles is m high, and p is what is left of the side. For a Fibonacci number n, these are
// the two Fibonacci numbers before it: 8 = 3 + 5.
export const split = (n) => {
  const p = round(n / ((1 + sqrt(5)) / 2))
  return [n - p, p]
}
// The four pieces, with their corners in the square (`from`) and in the rectangle (`to`), which is n + p wide and p high.
// The low triangle stays, the high one slides up and to the right, and both trapezoids make a quarter turn clockwise.
export function cut(n) {
  const [m, p] = split(n)
  return [
    {
      name: 'triangle',
      from: [
        [0, 0],
        [n, 0],
        [n, m],
      ],
      to: [
        [0, 0],
        [n, 0],
        [n, m],
      ],
      turn: 0,
    },
    {
      name: 'triangle',
      from: [
        [0, 0],
        [n, m],
        [0, m],
      ],
      to: [
        [p, p - m],
        [n + p, p],
        [p, p],
      ],
      turn: 0,
    },
    {
      name: 'trapezoid',
      from: [
        [0, m],
        [p, m],
        [m, n],
        [0, n],
      ],
      to: [
        [0, p],
        [0, 0],
        [p, p - m],
        [p, p],
      ],
      turn: 1,
    },
    {
      name: 'trapezoid',
      from: [
        [p, m],
        [n, m],
        [n, n],
        [m, n],
      ],
      to: [
        [n, m],
        [n, 0],
        [n + p, 0],
        [n + p, p],
      ],
      turn: 1,
    },
  ]
}
// The area of a polygon, and the place where a piece of cardboard with its shape would balance
export const area = (poly) =>
  abs(
    poly.reduce(
      (sum, [x, y], i) => sum + x * poly[(i + 1) % poly.length][1] - poly[(i + 1) % poly.length][0] * y,
      0,
    ),
  ) / 2
export function balance(poly) {
  let [sum, x, y] = [0, 0, 0]
  poly.forEach(([a, b], i) => {
    const [c, d] = poly[(i + 1) % poly.length],
      part = a * d - c * b
    sum += part
    x += (a + c) * part
    y += (b + d) * part
  })
  return [x / (3 * sum), y / (3 * sum)]
}
// Where a place of a piece is at the share u of its way: the piece turns about its own balance point while that goes
// straight to its new place.
export function mover({ from, to, turn }, u) {
  const [a, b] = [balance(from), balance(to)],
    angle = -turn * (PI / 2) * u,
    [c, s] = [cos(angle), sin(angle)]
  return ([x, y]) => [
    a[0] + (b[0] - a[0]) * u + (x - a[0]) * c - (y - a[1]) * s,
    a[1] + (b[1] - a[1]) * u + (x - a[0]) * s + (y - a[1]) * c,
  ]
}
// The pieces move one after the other, each in its own part of the glide g from 0 (the square) to 1 (the rectangle):
// the right trapezoid, then the high triangle, then the left trapezoid. The low triangle stays where it is.
const windows = [
  [0.65, 1],
  [0.4, 0.65],
  [0.65, 1],
  [0, 0.4],
]
export const progress = (g) => windows.map((w) => ease(g, ...w))

// What the rectangle has more than the square: +1 is a gap along the slanted line, −1 is an overlap, and the area
// of the hidden sliver is always this many squares.
export const excess = (n) => {
  const [m, p] = split(n)
  return (n + p) * p - n * n
}
// The sliver between the two slanted edges: the corners A, B, C and D of a parallelogram that runs from corner to
// corner of the rectangle. Its area is |excess|. The pencil line goes from A to C.
export function sliver(n) {
  const [m, p] = split(n)
  return [
    [0, 0],
    [n, m],
    [n + p, p],
    [p, p - m],
  ]
}
// How thin it is across the line from corner to corner, in units of the paper
export const thin = (n) => (2 * abs(excess(n))) / hypot(n + split(n)[1], split(n)[1])
// How wide the sliver is across the line from corner to corner, at the share f of the way from A to C. It grows from
// nothing at A, stays the same for a long stretch in the middle, and ends in nothing at C.
export function across(n, f) {
  const [A, B, C, D] = sliver(n),
    long = hypot(C[0], C[1]),
    d = abs(excess(n)) / long,
    along = ([x, y]) => (x * C[0] + y * C[1]) / long,
    ramp = (top, s) => d * (s < top ? s / top : (long - s) / (long - top)),
    s = f * long
  return ramp(along(B), s) + ramp(along(D), s)
}
// How thick the pencil line from corner to corner has to be, in pixels, to cover the sliver on a paper with this many
// pixels to a unit: the corners of the sliver are `thin` apart, and a bit more is needed for the edges themselves. A bigger
// sliver needs a fatter pencil, up to a point.
export const pencil = (n, scale) => clamp(3, thin(n) * scale * 1.1 + 2, 16)
// The slopes of the two kinds of slanted edges, as fractions that are not reduced further: the triangles' 3/8, the
// trapezoids' 2/5. Their angles differ by `bend` degrees, which is negative where the pieces overlap.
export function slopes(n) {
  const [m, p] = split(n),
    frac = (top, bottom) => [top / gcd(top, bottom), bottom / gcd(top, bottom)]
  return {
    triangle: frac(m, n),
    trapezoid: frac(p - m, p),
    bend: ((atan((p - m) / p) - atan(m / n)) * 180) / PI,
  }
}

// ── The film of the pieces ──────────────────────────────────────────────────
// Scenes: cut the square, slide the pieces, check an answer, look closely with a lens, say why. A film begins where
// the picture rests: pieces that were moved go back to the square first.
export const pieceStops = [2, 9.6, 12.9, 21, 24.2]
export const pieceEnd = 24.2
// The film moves g in three runs, [from, to, g before, g after], with a pause after each.
const runs = [
  [2.3, 4.5, 0, 0.4],
  [4.8, 6.4, 0.4, 0.65],
  [6.7, 8.9, 0.65, 1],
]
// Before a piece moves, the pieces are a little apart, in these directions (in eighths of the side). The low triangle
// stays where it is, so that the others know where to land.
export const apart = [
  [0, 0],
  [-0.9, 0.2],
  [-0.6, 0.75],
  [0.6, 0.75],
]
export function pieceLook(s, open = true, t = s.t) {
  const { glide: rest, honest: thick, spot: place } = s
  if (!t)
    return {
      film: false,
      scene: -1,
      g: rest,
      apart: 0,
      honest: +thick * open,
      spot: place,
      lens: +open * (rest === 1),
      weigh: 0,
      check: 0,
      straight: 0,
      tell: +thick * open * (rest === 1),
    }
  const scene = pieceStops.findIndex((stop) => t < stop),
    g =
      t < runs[0][0]
        ? rest * (1 - ease(t, 0, 1.4))
        : runs.reduce(
            (g, [t0, t1, g0, g1]) => (t >= t0 ? g0 + (g1 - g0) * clamp(0, (t - t0) / (t1 - t0), 1) : g),
            0,
          ),
    honest = Math.max(+thick * (1 - ease(t, 0, 1.4)), ease(t, 13.2, 14.8)),
    // The lens that people had before the film fades out, and the film brings its own.
    lens = Math.max(+open * (rest === 1) * (1 - ease(t, 0, 0.8)), ease(t, 14.4, 15.4))
  return {
    film: true,
    t,
    scene: scene < 0 ? pieceStops.length - 1 : scene,
    g,
    apart: ease(t, 0.5, 1.6),
    honest,
    // The lens comes in near the first corner, walks to the last one, and rests in the middle.
    spot:
      t < 14 ? place : t < 15.4 ? 0.06 : 0.06 + 0.88 * ease(t, 15.4, 19) + (0.5 - 0.94) * ease(t, 19, 20.4),
    lens,
    // The areas of the pieces show while they are cut and moved. Then an answer is checked, if somebody has chosen one.
    weigh: ease(t, 0.6, 1.4) * (1 - ease(t, 9, 9.8)),
    check: ease(t, 9.8, 10.4) * (1 - ease(t, 12.2, 12.9)),
    // The guess that the line is straight stays, to be compared with the true edges.
    straight: ease(t, 9.8, 10.4),
    // The slopes and the gap are named at the end.
    tell: Math.max(+thick * open * (rest === 1) * (1 - ease(t, 0, 0.8)), ease(t, 21.2, 22.2)),
  }
}

// What the answers of the questions of picture 2 stand for, in the order of their buttons: a length of the circle, an area
// inside the stairs (none for "nowhere"), and how many times longer a stair is than the way between its ends
export const guessed = {
  circle: [3, PI, 3.5, 4],
  area: [1, PI / 4, 0.9, null],
  step: [1, Math.SQRT2, 2, 4 / PI],
}

// ── Picture 2: the staircase ────────────────────────────────────────────────
// The inner corners of a staircase with N steps in every quarter lie on the circle, at equal angles. The steps go right and
// down, so every quarter is 1/2 across and 1/2 down: 1 in all, and 4 in the four quarters, for every N.
const radius = 0.5,
  spot = (a) => [radius * sin(a), radius * cos(a)]
// The corners of one quarter, from the top of the circle to its right end. `fold` = 2 ^ N: the staircase with N steps
// is folded into one with 2N steps while the number goes from N to N + 1. The corner of every step slides in towards
// the circle, and the two sides that it leaves are replaced by two others of the same lengths. All lengths stay.
export function quarter(fold) {
  const j = floor(fold),
    u = fold - j,
    N = 2 ** j,
    corner = (k) => spot((PI / 2) * (k / N)),
    points = [corner(0)]
  for (let k = 0; k < N; k++) {
    const [x0, y0] = corner(k),
      [x1] = corner(k + 1),
      [xm, ym] = spot((PI / 2) * ((k + 0.5) / N)),
      [a, b] = [x1 - xm, y0 - ym],
      [, y1] = corner(k + 1)
    // Across and down the old corner (x1, y0), or down and across the new one, or something between the two, such as a
    // staircase with two small steps.
    points.push(
      ...(u
        ? [
            [xm, y0],
            [xm, y0 - b * u],
            [xm + a * (1 - u), y0 - b * u],
            [xm + a * (1 - u), ym],
            [x1, ym],
          ]
        : [[x1, y0]]),
      [x1, y1],
    )
  }
  return points
}
// The whole staircase, as a closed path: the quarter, turned three times clockwise
export const staircase = (fold) => {
  const q = quarter(fold)
  return [0, 1, 2, 3].flatMap((i) =>
    (i ? q.slice(1) : q).map(
      ([x, y]) =>
        [
          [x, y],
          [y, -x],
          [-x, -y],
          [-y, x],
        ][i],
    ),
  )
}
// How far the corners that are not on the circle are from it, at most
export const farthest = (steps) => {
  const q = quarter(log2(steps))
  return Math.max(...q.map(([x, y]) => hypot(x, y) - radius))
}
// The area inside the staircase, and the length of the polygon round the circle (touching it at the inner corners of
// the stairs), for the same number of steps
export const inside = (steps) => {
  const q = quarter(log2(steps))
  return 4 * q.reduce((sum, [x, y], i) => (i % 2 ? sum + x * (y - q[i + 1][1]) : sum), 0)
}
export const around = (steps) => 4 * steps * tan(PI / (4 * steps))

// The film: fold the corners in four times (1, 2, 4, 8, 16 steps), look closer, and then a polygon with sides that turn.
export const stairStops = [1.4, 9.4, 14.6, 19.4, 21.4]
export const stairEnd = 21.4
export function stairLook(s, open = true, t = s.t) {
  const { fold: rest } = s
  if (!t) return { film: false, scene: -1, fold: rest, zoom: +open, polygon: +open * s.polygon, tell: 0 }
  const scene = stairStops.findIndex((stop) => t < stop)
  return {
    film: true,
    t,
    scene: scene < 0 ? stairStops.length - 1 : scene,
    // The staircase that was there unfolds first, and then four folds come one after the other.
    fold:
      t < 1.4
        ? rest * (1 - ease(t, 0, 1.2))
        : [0, 1, 2, 3].reduce((f, j) => f + ease(t, 1.4 + 2 * j, 2.8 + 2 * j), 0),
    // How much of the lens is there, from 0 to 1: its zoom grows from 1 to its full strength. People who had it before
    // the film lose it with the first fold.
    zoom: Math.max(+open * (1 - ease(t, 0, 0.8)), ease(t, 9.6, 12.4)),
    polygon: Math.max(+open * s.polygon * (1 - ease(t, 0, 0.8)), ease(t, 14.8, 16)),
    tell: ease(t, 19.4, 20.4),
  }
}
