// What the three tabs of the lesson Circle share: how a slice, a wheel and a ruler look, the circles to
// choose from, and the radius that a hand can change.
import { marks, tints, ink, clamp, path, line, disc, dot, text, number, at, view } from './paper.js'
import { dial, bindDial, small, touch } from './calculus.js'
import { outline } from './slices.mjs'

const { PI, abs, round, floor, ceil } = Math

// Orange is the radius and everything that a hand holds. Teal is the way around, also when it lies flat on the
// line. Violet is the area: the slices, in two shades, so that people see them one by one.
export const shades = ['#cdc2ff', '#e9e4ff'],
  edge = '#8f7cf0'

// One slice. `r` is its radius in the numbers of the paper.
export function drawSlice(slice, r, n, { fill = shades[0], width = n > 48 ? 0.6 : 1.4, rim = 0 } = {}) {
  const points = outline(slice, r, n).map(([x, y]) => at(x, y))
  path(points, edge, width, { fill })
  if (rim) path(points.slice(1), marks[1], rim)
}
// The number line on the ground, in steps of one. `low` is how far below the line its numbers are.
export function ground(from, to, y = 0, { step = 1, unit = '', low = 20 } = {}) {
  const [, floorY] = at(0, y)
  line(at(from, y), at(to, y), '#aeadc4', 1.8)
  for (let x = ceil(from / step - 1e-9) * step; x <= to + 1e-9; x += step) {
    const [px] = at(x, y)
    line([px, floorY], [px, floorY + 7], '#aeadc4', 1.8)
    number(small(x) + unit, px, floorY + low)
  }
}
// A place on the rim that people can follow with their eyes
export const mark = (point) => dot(point, marks[0])

// ── The radius ──────────────────────────────────────────────────────────────
export const radiusDial = () => dial('r', 'Radius r', 0.5, 5, 0.1, 0)
export function bindRadius(s) {
  bindDial(
    s,
    'r',
    () => s.r,
    (r) => {
      if (r < 0.1 || r > 10000) return 'Choose a radius between 0.1 and 10,000.'
      touch(s, { r, round: '', own: true })
    },
    { most: Infinity, text: (r) => small(r), scale: (r) => clamp(0.5, r, 5) },
  )
}
// The number of slices, on a slider that doubles
export const counts = [3, 4, 6, 8, 12, 16, 24, 32, 48, 64, 96, 192, 384, 768, 1536, 3072]
export const countDial = (id, list = counts) => dial(id, 'Slices n', 0, list.length - 1, 1, 2)
export function bindCount(
  s,
  id,
  { list = counts, least = 3, most = 1e6, even = false, value = () => s[id], text } = {},
) {
  bindDial(
    s,
    id,
    value,
    (n) => {
      if (n !== round(n) || n < least || n > most || (even && n % 2))
        return `Choose ${even ? 'an even' : 'a whole'} number of slices from ${least} to ${most.toLocaleString('en-US')}.`
      touch(s, { [id]: n, own: true })
    },
    {
      // The sentence above says what is possible.
      most: Infinity,
      // A number above 2⁵³ is exact only as a BigInt.
      text: text ?? ((n) => (n < 2 ** 53 ? n : BigInt(n)).toLocaleString('en-US')),
      scale: (n) =>
        list.reduce((best, m, i) => (abs(Math.log(m / n)) < abs(Math.log(list[best] / n)) ? i : best), 0),
      back: (i) => list[i],
    },
  )
}
// What all three tabs start with. `round` is the name of a real circle, or nothing.
export const start = { part: 0, t: 0, own: false, r: 1, round: '', sides: 12, n: 12 }
