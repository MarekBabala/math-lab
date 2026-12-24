// From an equation to a curve on the paper. A curve is every place where a sum with x and y
// is 0. Here the sum is a list of numbers, one for each of these parts.
import { crossings } from './meet.mjs'

export const terms = ['x', 'y', 'xx', 'xy', 'yy', 'xxx', 'yyy', 'xxxx', 'yyyy', '']
const [X, Y, XX, XY, YY, XXX, YYY, XXXX, YYYY, ONE] = terms.keys()
export const toNumbers = (sum) => terms.map((name) => Number(sum[name] ?? 0))

// What the sum is worth at a place, and how steep it is to the right and up
export function look(f, x, y) {
  return [
    f[ONE] +
      x * (f[X] + f[XY] * y + x * (f[XX] + x * (f[XXX] + x * f[XXXX]))) +
      y * (f[Y] + y * (f[YY] + y * (f[YYY] + y * f[YYYY]))),
    f[X] + f[XY] * y + x * (2 * f[XX] + x * (3 * f[XXX] + x * 4 * f[XXXX])),
    f[Y] + f[XY] * x + y * (2 * f[YY] + y * (3 * f[YYY] + y * 4 * f[YYYY])),
  ]
}

// ── Between two curves ──────────────────────────────────────────────────────
// When every number of one list turns slowly into the number of another one, the curve
// changes. Where both sums are 0, all sums in between are 0 as well, so a crossing stands
// still. The change looks even when both sums are equally steep at the crossings.
export function settle(pairs, answers) {
  const spots = answers.map(({ x, y }) => [x.value, y.value]),
    steep = (f) => spots.map(([x, y]) => look(f, x, y).slice(1)),
    level = (f) => {
      const sizes = steep(f).map((way) => Math.hypot(...way) || 1),
        size = sizes.length
          ? Math.exp(sizes.reduce((all, n) => all + Math.log(n), 0) / sizes.length)
          : Math.max(...f.map(Math.abs)) || 1
      return f.map((n) => n / size)
    },
    // A sum and its negative are the same curve. Take the one that goes up on the same side.
    alike = (f, g) => {
      const [a, b] = [steep(f), steep(g)],
        turn = spots.length
          ? a.reduce((all, [u, v], i) => all + u * b[i][0] + v * b[i][1], 0)
          : f.reduce((all, n, i) => all + n * g[i], 0)
      return turn < 0 ? g.map((n) => -n) : g
    }
  let last
  return pairs.map((pair) => {
    const lists = pair.map((sum) => level(toNumbers(sum)))
    return (last = last ? lists.map((g, i) => alike(last[i], g)) : lists)
  })
}

// ── Straight lines ──────────────────────────────────────────────────────────
// A curve can fall apart into lines, and a double line like (x − 3)² = 0 is hard to find by
// trying places. So lines come first, as [a, b, d] with a·x + b·y = d. The result is null
// for a real curve.
export function linesOf(f) {
  const has = (...list) => list.some((k) => f[k])
  if (has(XXXX, XXX, XX, X) !== has(YYYY, YYY, YY, Y) && !f[XY]) {
    const flat = has(YYYY, YYY, YY, Y),
      list = (flat ? [ONE, Y, YY, YYY, YYYY] : [ONE, X, XX, XXX, XXXX]).map((k) => f[k])
    while (!list.at(-1)) list.pop()
    return crossings(list, 1e-9).map((n) => (flat ? [0, 1, n] : [1, 0, n]))
  }
  if (has(XXXX, XXX, YYYY, YYY)) return null
  if (!has(XX, XY, YY)) return has(X, Y) ? [[f[X], f[Y], -f[ONE]]] : []
  const [a, b, c, d, e, n] = [f[XX], f[XY], f[YY], f[X], f[Y], f[ONE]],
    size = Math.max(...f.map(Math.abs)),
    rest = 4 * a * c * n + b * d * e - a * e * e - c * d * d - n * b * b,
    spread = b * b - 4 * a * c
  if (Math.abs(rest) > 1e-9 * size ** 3 || spread < -1e-9 * size ** 2) return null
  // Solve it for the letter that has the bigger square: y = m·x + n, twice.
  if (Math.abs(a) + Math.abs(c) < 1e-9 * size)
    return [
      [1, 0, -e / b],
      [0, 1, -d / b],
    ]
  const swap = Math.abs(a) > Math.abs(c),
    [p, q, r] = swap ? [a, d, e] : [c, e, d],
    root = Math.sqrt(Math.max(0, spread)),
    // For two parallel lines, the distance comes from the plain numbers.
    apart = root > 1e-6 * size ? (b * q - 2 * p * r) / root : Math.sqrt(Math.max(0, q * q - 4 * p * n))
  return [-1, 1].map((sign) => {
    const m = (-b + sign * root) / (2 * p),
      d = (-q + sign * apart) / (2 * p)
    return swap ? [1, -m, d] : [-m, 1, d]
  })
}

// ── Curves ──────────────────────────────────────────────────────────────────
// Lay a grid of small squares on the paper. Where the sum is above 0 at one corner and below 0
// at the next one, the curve runs through between them. `ix` and `iy` turn pixels into numbers.
// The result is a list of { points, closed }, in pixels.
const step = 8
export function trace(f, { W, H, ix, iy }) {
  if (!f.every(Number.isFinite)) return []
  const wide = Math.ceil(W / step) + 3,
    high = Math.ceil(H / step) + 3,
    place = (i) => (i - 1) * step,
    [kx, ky] = [ix(1) - ix(0), iy(1) - iy(0)],
    // The value in a pixel, and the way to the curve
    see = (px, py) => {
      const [n, u, v] = look(f, ix(px), iy(py))
      return [n, u * kx, v * ky]
    }
  const values = new Float64Array(wide * high),
    xs = Array.from({ length: wide }, (_, i) => ix(place(i)))
  for (let k = 0; k < high; k++) {
    const y = iy(place(k)),
      up = f[ONE] + y * (f[Y] + y * (f[YY] + y * (f[YYY] + y * f[YYYY]))),
      side = f[X] + f[XY] * y
    for (let i = 0; i < wide; i++) {
      const x = xs[i]
      values[k * wide + i] = up + x * (side + x * (f[XX] + x * (f[XXX] + x * f[XXXX])))
    }
  }
  // Every edge between two corners has a number, and so has the point where the curve cuts it.
  const points = new Map(),
    next = new Map(),
    cut = (edge) => {
      if (points.has(edge)) return
      const down = edge % 2,
        a = (edge - down) / 2,
        b = a + (down ? wide : 1),
        share = values[a] / (values[a] - values[b]),
        [i, k] = [a % wide, Math.floor(a / wide)]
      points.set(edge, [place(i + (down ? 0 : share)), place(k + (down ? share : 0))])
      next.set(edge, [])
    },
    join = (a, b) => {
      cut(a)
      cut(b)
      next.get(a).push(b)
      next.get(b).push(a)
    }
  for (let k = 0; k < high - 1; k++)
    for (let i = 0; i < wide - 1; i++) {
      const a = k * wide + i,
        [p, q, r, s] = [values[a] >= 0, values[a + 1] >= 0, values[a + wide + 1] >= 0, values[a + wide] >= 0]
      if (p === q && q === r && r === s) continue
      const [top, right, bottom, left] = [2 * a, 2 * (a + 1) + 1, 2 * (a + wide), 2 * a + 1],
        cuts = [p !== q && top, q !== r && right, r !== s && bottom, s !== p && left].filter(
          (n) => n !== false,
        )
      if (cuts.length < 4) join(...cuts)
      // Two parts of the curve run through this square. Its middle tells how.
      else if (see(place(i + 0.5), place(k + 0.5))[0] >= 0 === p) {
        join(top, right)
        join(bottom, left)
      } else {
        join(top, left)
        join(bottom, right)
      }
    }
  // Slide a point down to the curve. It must not run away to another part.
  const slide = ([x, y], most = step) => {
    let [px, py] = [x, y]
    for (let i = 0; i < 4; i++) {
      const [n, u, v] = see(px, py),
        far = u * u + v * v
      if (far < 1e-24) break
      px -= (n * u) / far
      py -= (n * v) / far
      if (Math.hypot(px - x, py - y) > most) return [x, y]
      if (Math.abs(n) / Math.sqrt(far) < 1e-4) break
    }
    return [px, py]
  }
  // Between two points there are more of them where the curve bends.
  const fill = (a, b, list, depth = 3) => {
    const middle = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2],
      long = Math.hypot(b[0] - a[0], b[1] - a[1]),
      [n, u, v] = see(...middle),
      off = Math.abs(n) / (Math.hypot(u, v) || 1)
    if (depth && long > 1.5 && off > 0.08) {
      const m = slide(middle, long * 0.6)
      if (m[0] !== middle[0] || m[1] !== middle[1]) {
        fill(a, m, list, depth - 1)
        fill(m, b, list, depth - 1)
        return
      }
    }
    list.push(b)
  }
  const chains = [],
    seen = new Set()
  function walk(start, closed) {
    const edges = [start]
    seen.add(start)
    for (let edge = start; ;) {
      edge = next.get(edge).find((e) => !seen.has(e))
      if (edge === undefined) break
      seen.add(edge)
      edges.push(edge)
    }
    const rough = edges.map((edge) => slide(points.get(edge)))
    if (closed) rough.push(rough[0])
    const smooth = [rough[0]]
    for (let i = 1; i < rough.length; i++) fill(rough[i - 1], rough[i], smooth)
    if (smooth.length > 2) chains.push({ points: smooth, closed })
  }
  // First the parts that leave the paper, then the closed ones
  for (const [edge, list] of next) if (list.length < 2 && !seen.has(edge)) walk(edge, false)
  for (const edge of next.keys()) if (!seen.has(edge)) walk(edge, true)
  return chains
}
