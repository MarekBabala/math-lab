// What a function does far out, without any picture: what it heads for and which straight line it
// follows, all the heights beyond x, how far out x must be to be close enough, and where the curve
// crosses its own flat line.
import { farOut } from './limits.mjs'

const { abs, max, min } = Math,
  real = Number.isFinite,
  X = { op: 'x' }

// What f heads for at one end. A curve without a flat line can follow a slanted one: m is what f(x)/x
// heads for, and q is what is left of f(x) − m·x.
export function endOf(own, way) {
  const found = farOut(own, way)
  if (found.kind !== 'up' && found.kind !== 'down') return found
  const m = farOut({ op: '/', a: own, b: X }, way)
  if (m.kind !== 'number' || !m.value) return found
  const q = farOut({ op: '-', a: own, b: { op: '*', a: { op: 'num', v: m.value }, b: X } }, way)
  return q.kind === 'number' ? { ...found, slant: { m, q } } : found
}

// Everything beyond x: the lowest and the highest height, searched out to 10⁸ times x. Waves need
// many places close to x, where they are highest, and a computer has no end, so the largest number is
// the end. Without `found`, only the heights that were seen count, so the box does not know what the
// curve heads for. `keep(place, y)` says whether a height can be trusted: far out, the rounding of a
// computer can be larger than the box itself.
export function beyond(f, x, way, found, keep = () => true) {
  const { kind, value } = found ?? {}
  let [low, high] = [Infinity, -Infinity]
  // A height that is inside the box already costs nothing, so the test is only made for the others.
  const see = (r) => {
    const y = f(way * r)
    if (y === y && (y < low || y > high) && keep(way * r, y)) [low, high] = [min(low, y), max(high, y)]
  }
  see(x)
  for (let i = 1; i <= 1500; i++) see(x * (1 + 9 * ((i * 0.6180339887) % 1) ** 3))
  for (let i = 0; i <= 1000; i++) see(x * 10 ** (1 + (7 * i) / 1000))
  if (kind === 'number') [low, high] = [min(low, value), max(high, value)]
  if (kind === 'up') high = Infinity
  if (kind === 'down') low = -Infinity
  return low <= high ? [low, high] : null
}

// How far out must x be, so that no height beyond it is farther than `eps` from the limit? Heights
// beyond x come closer and closer, so the smallest such x is found by halving. Infinity if even
// x = 10⁶ is not far enough.
export function reachOf(f, way, found, eps = 0.01) {
  const near = (x) => {
    const [low, high] = beyond(f, x, way, found)
    return max(found.value - low, high - found.value) <= eps
  }
  let [a, b] = [0, 6]
  if (found.kind !== 'number' || !near(10 ** b)) return Infinity
  for (let i = 0; i < 40; i++) {
    const m = (a + b) / 2
    if (near(10 ** m)) b = m
    else a = m
  }
  return 10 ** b
}

// Where f crosses a flat line of its own, if it does so once on the whole line, and between 3 and 1000
// away from 0 on the side of that line. `foundAt(way)` says what f heads for at each end. A pole is no
// crossing: there the curve is far away from the line, and only a root has the line's height.
export function crossingOf(f, foundAt) {
  const places = [
    ...Array.from({ length: 601 }, (_, i) => -3 + i / 100),
    ...[1, -1].flatMap((way) => Array.from({ length: 1801 }, (_, i) => way * 10 ** (-3 + (9 * i) / 1800))),
  ].sort((a, b) => a - b)
  for (const way of [1, -1]) {
    const { kind, value } = foundAt(way)
    if (kind !== 'number') continue
    const g = (x) => f(x) - value,
      roots = []
    let before = g(places[0])
    places.forEach((x, i) => {
      const y = g(x)
      if (i && real(before) && real(y) && before * y < 0) {
        let [a, b] = [places[i - 1], x]
        for (let k = 0; k < 80; k++) {
          const m = (a + b) / 2
          if (g(m) * before < 0) b = m
          else a = m
        }
        const root = (a + b) / 2
        if (abs(g(root)) <= 1e-6 * (1 + abs(value))) roots.push(root)
      }
      before = y
    })
    if (roots.length === 1 && abs(roots[0]) >= 3 && abs(roots[0]) <= 1000 && roots[0] * way > 0)
      return roots[0]
  }
  return null
}
