// What kind of curve is an equation with x and y? And what does a hand do with it?
// Everything here is exact, so a curve that somebody moved still has friendly numbers.
import { whole, add, multiply, write, through, simplest, curves } from './equations.mjs'
import { over, single, small, most, worth, other } from './meet.mjs'

const zero = whole(0),
  minusOne = whole(-1),
  minus = (n) => n.times(minusOne)

// The result has a `kind` and the numbers that belong to it:
//   line
//   parabola, cubic     u = list, where the list is for the other letter v
//   circle, ellipse     p·(x − h)² + q·(y − k)² = r
//   hyperbola           the same with q below 0, or (x − h)·(y − k) = r
//   lines, point        what is left when a curve falls apart
//   never, all          no point fits, or every point does. `square` can tell why:
//                       x² + 2x + 2 = 0 is the same as (x + 1)² = −1
//   curve               everything else
export function shapeOf(sum) {
  const size = most(sum),
    [a, b, c, d, e, f] = ['xx', 'xy', 'yy', 'x', 'y', ''].map((name) => sum[name] ?? zero)
  if (size < 1) return { kind: size < 0 ? 'all' : 'never' }
  if (size < 2) return { kind: 'line' }
  for (const u of ['y', 'x']) {
    const [plain, by, more] = over(sum, u)
    if (!more && by?.length === 1 && plain.length > 2)
      return {
        kind: plain.length > 3 ? 'cubic' : 'parabola',
        ...{ u, v: other(u), list: plain.map((n) => minus(n).over(by[0])) },
      }
  }
  if (size > 2)
    return most(sum, 'x') && most(sum, 'y') ? { kind: 'curve' } : { kind: 'lines', name: 'set of lines' }
  // For a corner, two lines or nothing at all, this number is 0.
  const n = whole,
    flat = a
      .times(c)
      .times(f)
      .times(n(4))
      .plus(b.times(d).times(e))
      .minus(a.times(e).times(e))
      .minus(c.times(d).times(d))
      .minus(f.times(b).times(b)),
    spread = b.times(b).minus(a.times(c).times(n(4)))
  // The middle of the curve
  const middle = () =>
    [b.times(e).minus(c.times(d).times(n(2))), b.times(d).minus(a.times(e).times(n(2)))].map((m) =>
      m.over(minus(spread)),
    )
  if (flat.zero) {
    if (spread.negative) return { kind: 'point', h: middle()[0], k: middle()[1] }
    if (!spread.zero) return { kind: 'lines' }
    // Side by side. Without a real root, there are no lines.
    const [one, by] = a.zero ? [c, e] : [a, d],
      m = by.over(minus(one.times(n(2)))),
      r = m.times(m).minus(f.over(one))
    if (r.zero) return { kind: 'lines', name: 'line' }
    if (!r.negative) return { kind: 'lines' }
    if (!b.zero) return { kind: 'never' }
    const [p, q] = a.zero ? [zero, n(1)] : [n(1), zero]
    return { kind: 'never', square: { p, q, h: a.zero ? zero : m, k: a.zero ? m : zero, r } }
  }
  if (spread.zero) return { kind: 'parabola' }
  const [h, k] = middle()
  if (a.zero && c.zero) return { kind: 'hyperbola', h, k, r: h.times(k).minus(f.over(b)) }
  // What the sum is worth in the middle
  const rest = minus(f.plus(d.times(h).plus(e.times(k)).over(n(2))))
  const never = spread.negative && rest.negative !== a.negative,
    kind = never ? 'never' : !spread.negative ? 'hyperbola' : b.zero && a.minus(c).zero ? 'circle' : 'ellipse'
  if (!b.zero) return { kind }
  const { x: p, y: q } = simplest({ x: a, y: c, '': zero }, ['x', 'y']),
    numbers = { p, q, h, k, r: rest.times(p.over(a)) }
  return never ? { kind, square: numbers } : { kind, ...numbers }
}
const names = { cubic: 'curve', lines: 'pair of lines', never: 'curve', all: 'equation' }
export const nameOf = ({ kind, name }) => name ?? names[kind] ?? kind
// The kind of a pair, for the buttons above the graph
export function pairKind(shapes) {
  const both = shapes
    .map(({ kind }) => kind)
    .sort()
    .join()
  return (
    {
      'line,line': 'lines',
      'line,parabola': 'parabola',
      'circle,line': 'circle',
      'circle,circle': 'circles',
    }[both] ?? 'mix'
  )
}

// ── Back to an equation ─────────────────────────────────────────────────────
const square = (letter, n) =>
  n.zero ? letter + '²' : `(${write({ [letter]: whole(1), '': minus(n) }, [letter])})²`
export function say(sum, shape = shapeOf(sum)) {
  const { u, list, p, q, h, k, r } = shape
  if (list) return `${u} = ${write(single(list, shape.v), curves)}`
  if (p) {
    const side = [
      [p, square('x', h)],
      [q, square('y', k)],
    ].filter(([n]) => !n.zero)
    // 4x² or − 4(y − 1)²
    const text = side.map(([n, what], i) => {
      const size = n.size.is(1) ? '' : String(n.size)
      return (i ? (n.negative ? ' − ' : ' + ') : n.negative ? '−' : '') + size + what
    })
    return `${text.join('')} = ${r}`
  }
  if (r && !(h.zero && k.zero)) {
    const side = (letter, n) =>
      n.zero ? letter : `(${write({ [letter]: whole(1), '': minus(n) }, [letter])})`
    return `${h.zero || !k.zero ? side('x', h) + side('y', k) : side('y', k) + side('x', h)} = ${r}`
  }
  if (shape.kind === 'line' && sum.y) {
    const [m, n] = ['x', ''].map((name) => minus(sum[name] ?? zero).over(sum.y))
    // y = 1.2x + 0.8 tells more than 6x − 5y = −4, but thirds stay whole numbers.
    if ([m, n].every((v) => /^\D?[\d.]{1,4}$/.test(String(v)))) return `y = ${write({ x: m, '': n }, ['x'])}`
  }
  const { '': n = zero, ...rest } = small(sum)
  return `${write(rest, curves)} = ${minus(n)}`
}
// p·(x − h)² + q·(y − k)² − r
const round = ({ p, q, h, k, r }) =>
  add(
    {
      ...{ xx: p, yy: q, x: minus(p.times(h).times(whole(2))), y: minus(q.times(k).times(whole(2))) },
      '': p.times(h).times(h).plus(q.times(k).times(k)).minus(r),
    },
    {},
  )
const product = ({ h, k, r }) => add({ xy: whole(1), x: minus(k), y: minus(h), '': h.times(k).minus(r) }, {})
const graph = ({ u, v, list }) => add({ [u]: whole(1) }, single(list, v), minusOne)

// ── Hands ───────────────────────────────────────────────────────────────────
// Every curve has up to two handles, and it can be moved as a whole. `reach` is how far the
// paper goes: { wide, high }. A spot is a pair of numbers.
const steps = (most) => Array.from({ length: 2 * Math.floor(most) + 1 }, (_, i) => i - Math.floor(most)),
  inside = (most, n) => Math.max(-Math.floor(most), Math.min(Math.round(n), Math.floor(most))),
  best = (list, cost) => list.reduce((a, b) => (cost(b) < cost(a) ? b : a)),
  halves = (n) => Math.max(-12, Math.min(12, Math.round(n * 2)))
export const labels = ({ kind, list, p, r, h }) =>
  kind === 'line'
    ? ['first handle', 'second handle']
    : list
      ? ['place', kind === 'cubic' ? 'bend' : 'width']
      : p || r
        ? ['middle', kind === 'circle' ? 'radius' : 'size']
        : h
          ? ['place']
          : []

// Two places on a line, on whole numbers if there are any. `taken` are spots to stay away from.
export function lineSpots(sum, reach, taken) {
  const [a, b, d] = [sum.x ?? zero, sum.y ?? zero, minus(sum[''] ?? zero)],
    flat = Math.abs(b) >= Math.abs(a),
    [along, across] = flat ? [a, b] : [b, a],
    [far, most] = flat ? [reach.wide, reach.high] : [reach.high, reach.wide],
    near = ([x, y], list) => list.some((p) => p && Math.hypot(x - p[0], y - p[1]) < reach.high * 0.24),
    places = steps(far - 0.4).map((n) => {
      const v = d.minus(along.times(whole(n))).over(across)
      return [n, v, flat ? [whole(n), v] : [v, whole(n)]]
    }),
    seen = places.filter(([, v]) => Math.abs(v) < most * 0.9),
    [low, top] = [seen[0]?.[0] ?? 0, seen.at(-1)?.[0] ?? 0],
    found = []
  for (const share of [0.2, 0.8])
    found.push(
      best(places, ([n, v, p]) =>
        found.includes(p)
          ? Infinity
          : Math.abs(n - low - (top - low) * share) +
            (Math.abs(v) < most * 0.9 ? 0 : 30 + Math.abs(v)) +
            (near(p, [...taken, ...found]) ? 9 : 0) +
            (v.bottom === 1n ? 0 : 4),
      )[2],
    )
  return found
}
// Where the curve turns. A curve with x³ has its middle between the two bends.
const middle = ([, b, c, d]) => (d ? c.over(d.times(whole(-3))) : b.over(c.times(whole(-2))))
// `others` are the handles of the other curve. Where one of them lies on the middle, this curve
// gets its first handle somewhere else on the curve.
export function spots(sum, shape, reach, taken = [], others = []) {
  const { kind, u, list, p, q, h, k, r } = shape,
    hidden = ([x, y]) => others.some((s) => s && Math.hypot(x - s[0], y - s[1]) < reach.high * 0.1),
    crowded = (x, y) => taken.some((s) => s && Math.hypot(x - s[0], y - s[1]) < reach.high * 0.2),
    out = (x, y) => Math.abs(x) > reach.wide * 0.94 || Math.abs(y) > reach.high * 0.88
  if (kind === 'line') return lineSpots(sum, reach, taken)
  if (list) {
    const m = middle(list),
      at = (n) => (u === 'y' ? [m.plus(n), worth(list, m.plus(n))] : [worth(list, m.plus(n)), m.plus(n)])
    const cost = (n) => {
      const [x, y] = at(whole(n))
      return (
        Math.abs(Math.abs(n) - 2) +
        (out(x, y) ? 40 : 0) +
        (hidden([x, y]) ? 20 : 0) +
        (crowded(x, y) ? 9 : 0) +
        (n < 0 ? 0.5 : 0)
      )
    }
    const ways = steps(6).filter(Boolean),
      second = best(ways, cost),
      first = hidden(at(zero))
        ? best(
            ways.filter((n) => n !== second),
            cost,
          )
        : 0
    return [first, second].map((n) => at(whole(n)))
  }
  if (p || r) {
    // A whole place on the curve, or the end of an axis
    const sizes = steps(20),
      fits = sizes.flatMap((x) =>
        sizes
          .filter((y) => (p ? p.times(whole(x * x)).plus(q.times(whole(y * y))) : whole(x * y)).minus(r).zero)
          .map((y) => [x, y]),
      ),
      [a, b] = p ? [r.over(p), r.over(q)].map(Number) : [],
      ends = p
        ? [
            ...(a > 0
              ? [
                  [Math.sqrt(a), 0],
                  [-Math.sqrt(a), 0],
                ]
              : []),
            ...(b > 0
              ? [
                  [0, Math.sqrt(b)],
                  [0, -Math.sqrt(b)],
                ]
              : []),
          ]
        : [1, -1].map((x) => [x * Math.sqrt(Math.abs(r)), x * Math.sqrt(Math.abs(r)) * Math.sign(r)]),
      onCurve = (fits.length > 1 ? fits : ends).map(([x, y]) => [+h + x, +k + y]),
      cost = ([x, y]) =>
        Math.abs(Math.atan2(y - k, x - h) - 0.6) +
        (hidden([x, y]) ? 20 : 0) +
        (crowded(x, y) ? 5 : 0) +
        (out(x, y) ? 9 : 0),
      second = best(onCurve, cost)
    return [
      hidden([h, k])
        ? best(
            onCurve.filter((place) => place !== second),
            cost,
          )
        : [h, k],
      second,
    ]
  }
  return h ? [[h, k]] : []
}

// The same curve, further to the right and up
export function shift(sum, right, up) {
  const x = { x: whole(1), '': whole(-right) },
    y = { y: whole(1), '': whole(-up) }
  return Object.entries(sum).reduce(
    (all, [name, n]) =>
      add(
        all,
        [...name].reduce((part, c) => multiply(part, c === 'x' ? x : y), { '': n }),
      ),
    {},
  )
}
// Hand number `which` goes to a new place: 0 and 1 are the handles, and 2 is the whole curve,
// which hangs on its first handle. The result is the new sum with its new spots, or null.
export function pull(sum, shape, old, which, x, y, reach) {
  const { kind, u, list, p, q, h, k, r } = shape,
    to = [inside(reach.wide, x), inside(reach.high, y)]
  if (kind === 'line') {
    const [[a, b]] = old,
      by = [Math.round(x - a), Math.round(y - b)],
      next =
        which < 2
          ? old.with(which, to.map(whole))
          : old.map((spot) => spot.map((n, i) => n.plus(whole(by[i])))),
      [[m, n], [v, w]] = next
    if (m.minus(v).zero && n.minus(w).zero) return null
    if (which > 1 && next.some(([a, b]) => Math.abs(a) > reach.wide || Math.abs(b) > reach.high)) return null
    const { '': plain, ...rest } = through(...next)
    return { sum: add(rest, { '': plain }, minusOne), spots: next }
  }
  // Some curves have only one handle.
  const done = (sum, ...spots) => ({ sum, spots: spots.filter(Boolean) }),
    moved = (spot, by) => spot?.map((n, i) => +n + by[i]),
    from = old[0] ?? [0, 0],
    center = list ? [middle(list), worth(list, middle(list))] : p || r ? [h, k] : [NaN, NaN]
  if (list && u === 'x') center.reverse()
  // A handle on the middle puts the middle on a whole place. All others take whole steps.
  if (which !== 1 && !(Math.hypot(from[0] - center[0], from[1] - center[1]) < 1e-9)) {
    const by = to.map((n, i) => Math.round(n - from[i]))
    return done(shift(sum, ...by), moved(from, by), moved(old[1], by))
  }
  if (list) {
    const flip = (a) => (u === 'y' ? a : a.toReversed()),
      m = middle(list),
      [, , c, d] = list,
      n = whole,
      // How steep it is in the middle
      bend = d ? list[1].minus(c.times(c).over(d.times(n(3)))) : zero,
      build = (c, bend, x, y) =>
        d
          ? [
              y.minus(d.times(x).times(x).times(x)).minus(bend.times(x)),
              d.times(x).times(x).times(n(3)).plus(bend),
              d.times(x).times(n(-3)),
              d,
            ]
          : [y.plus(c.times(x).times(x)), c.times(x).times(n(-2)), c],
      write = (list) => graph({ ...shape, list })
    if (which !== 1) {
      const [x, y] = flip(to).map(n),
        by = to.map((n, i) => n - old[0][i])
      return done(write(build(c, bend, x, y)), to, moved(old[1], by))
    }
    const high = worth(list, m),
      [along, across] = flip([x, y]),
      away = inside(flip([reach.wide, reach.high])[0], along - m) || Math.sign(flip(old[1])[0] - m) || 1
    // Halves are the finest steps, and without x² it would be no curve any more.
    const next = d
        ? build(c, n(halves((across - high) / away - d * away ** 2)).over(n(2)), m, high)
        : build(
            n(halves((across - high) / away ** 2) || Math.sign(across - high) || 1).over(n(2)),
            zero,
            m,
            high,
          ),
      // At its limit the curve stops, and the handle must not run on along the curve. It stays
      // so far inside that the paper does not have to grow for it.
      room = flip([reach.wide, reach.high]).map((n) => Math.min(n - 1.4, n / 1.18)),
      top = Math.max(room[1], Math.abs(flip(old[1])[1])),
      place = (n) => m.plus(whole(n)),
      ways = Array.from({ length: Math.abs(away) }, (_, i) => away - i * Math.sign(away)),
      far = ways.find((n) => Math.abs(worth(next, place(n))) <= top) ?? ways.at(-1)
    return done(write(next), old[0], flip([place(far), worth(next, place(far))]))
  }
  if (p || r) {
    const make = (change) => (p ? round : product)({ ...shape, ...change })
    if (which !== 1) {
      const by = to.map((n, i) => n - old[0][i])
      return done(make({ h: whole(to[0]), k: whole(to[1]) }), to, moved(old[1], by))
    }
    const [a, b] = [h, k].map((n, i) => whole(to[i]).minus(n)),
      next = p ? p.times(a).times(a).plus(q.times(b).times(b)) : a.times(b)
    if (next.zero || (kind !== 'hyperbola' && next.negative)) return null
    return done(make({ r: next }), old[0], to)
  }
  return null
}
