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
// many places close to x, and a computer has no end, so the largest number is the end.
export function beyond(f, x, way, { kind, value }) {
  let [low, high] = [Infinity, -Infinity]
  const see = (r) => {
    const y = f(way * r)
    if (y === y) [low, high] = [min(low, y), max(high, y)]
  }
  see(x)
  for (let i = 1; i <= 1500; i++) see(x * (1 + 9 * ((i * 0.6180339887) % 1)))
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

// Where f crosses its own flat line, between 3 and 1000 away from 0. `foundAt(way)` says what f heads
// for at each end. Only one crossing counts, because then there is one place to look for.
export function crossingOf(f, foundAt) {
  const hits = []
  for (const way of [1, -1]) {
    const { kind, value } = foundAt(way)
    if (kind !== 'number') continue
    const g = (x) => f(way * x) - value,
      at = (i) => 3 * (1000 / 3) ** (i / 300)
    let before = g(3)
    for (let i = 1; i <= 300; i++) {
      const y = g(at(i))
      // A pole between two places is not a crossing.
      if (real(before) && real(y) && before * y < 0 && max(abs(before), abs(y)) < 100 * (1 + abs(value))) {
        let [a, b] = [at(i - 1), at(i)]
        for (let k = 0; k < 60; k++) {
          const m = (a + b) / 2
          if (g(m) * before < 0) b = m
          else a = m
        }
        hits.push((way * (a + b)) / 2)
      }
      before = y
    }
  }
  return hits.length === 1 ? hits[0] : null
}
