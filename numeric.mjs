// Slopes and areas with numbers only, the way a calculator finds them. `f` is an ordinary
// function of x. Where it has no value, it returns something that is not a finite number.
const { abs, max, min, sign, log10 } = Math,
  real = Number.isFinite

// ── Strips ──────────────────────────────────────────────────────────────────
// The area under f from `from` to `to`, cut into n strips. The drawing and the total use the same
// list, so they always agree. `tops` are the heights at both sides of a strip, and `spots` are
// the places where f was read. A strip of Simpson has a curved lid through three places.
export function strips(f, from, to, n, rule) {
  if (rule === 'simpson') n = max(1, Math.round(n / 2))
  const wide = (to - from) / n,
    // Whole steps from the start, so that no rounding adds up
    place = (i) => (i === n ? to : origin(from + i * wide, wide))
  return Array.from({ length: n }, (_, i) => strip(f, place(i), place(i + 1), rule))
}
// What rounding leaves of 0 is 0. A cube root would see the difference.
const origin = (x, wide) => (abs(x) < 1e-12 * abs(wide) ? 0 : x)
export function strip(f, a, b, rule) {
  const m = origin((a + b) / 2, b - a),
    spots = { left: [a], right: [b], mid: [m], trap: [a, b], simpson: [a, m, b] }[rule].map((x) => [x, f(x)]),
    ys = spots.map(([, y]) => y),
    tops = rule === 'trap' ? ys : rule === 'simpson' ? [ys[0], ys[2]] : [ys[0], ys[0]],
    height =
      rule === 'simpson' ? (ys[0] + 4 * ys[1] + ys[2]) / 6 : ys.reduce((all, y) => all + y, 0) / ys.length
  return { a, b, spots, tops, area: height * (b - a) }
}
// The lid of a Simpson strip: the parabola through its three places
export function lid({ a, b, spots: [[, p], [, q], [, r]] }) {
  const half = (b - a) / 2
  return (x) => {
    const t = (x - a) / half - 1
    return q + ((r - p) / 2) * t + ((p + r) / 2 - q) * t * t
  }
}
export const total = (list) => list.reduce((all, { area }) => all + area, 0)

// What f does between two places, seen at 401 of them: does it only rise or fall, and does it
// bend only up or down? `flat` is a constant function, and `line` has no bend at all. A single
// place without a value does not count: its neighbor stands for it. `breaks` tells that f jumps.
export function nature(f, from, to) {
  const count = 400,
    aside = (to - from) * 1e-9,
    ys = Array.from({ length: count + 1 }, (_, i) => {
      const x = from + ((to - from) * i) / count,
        y = f(x)
      return real(y) ? y : f(i < count ? x + aside : x - aside)
    }),
    size = max(...ys.map(abs), 1e-9) * 1e-11,
    steps = ys.slice(1).map((y, i) => y - ys[i]),
    bends = steps.slice(1).map((y, i) => y - steps[i]),
    all = (list, way) => list.every((n) => n * way >= -size) && list.some((n) => n * way > size)
  if (!ys.every(real)) return {}
  return {
    rises: all(steps, 1),
    falls: all(steps, -1),
    up: all(bends, 1),
    down: all(bends, -1),
    flat: steps.every((n) => abs(n) <= size),
    line: bends.every((n) => abs(n) <= size),
    breaks: broken(f, from, to, steps),
  }
}
// Is the largest step between two neighbors a jump? Then it stays, however close they come.
function broken(f, from, to, steps) {
  const i = steps.reduce((most, n, i) => (abs(n) > abs(steps[most]) ? i : most), 0),
    place = (i) => from + ((to - from) * i) / steps.length,
    [l, r] = close(place(i), place(i + 1), (l, m, r) => !(abs(f(m) - f(l)) < abs(f(r) - f(m))))
  return [l, r].every((x) => real(f(x))) && abs(f(r) - f(l)) > 0.5 * abs(steps[i]) && steps[i] !== 0
}

// ── The method of Gauss and Kronrod ─────────────────────────────────────────
// Fifteen places between −1 and 1, and how much each one counts. Every second place belongs to
// the smaller rule of Gauss, which has seven. These are the numbers of the QUADPACK library.
const places = [
    0.991455371120812639206854697526329, 0.949107912342758524526189684047851,
    0.864864423359769072789712788640926, 0.741531185599394439863864773280788,
    0.58608723546769113029414483825873, 0.405845151377397166906606412076961,
    0.207784955007898467600689403773245, 0,
  ],
  counts = [
    0.02293532201052922496373200805897, 0.063092092629978553290700663189204,
    0.104790010322250183839876322541518, 0.140653259715525918745189590510238,
    0.16900472663926790282658342659855, 0.190350578064785409913256402421014,
    0.204432940075298892414161999234649, 0.209482141084727828012999174891714,
  ],
  seven = [
    0.129484966168869693270611432679082, 0.27970539148927666790146777142378,
    0.381830050505118944950369775488975, 0.417959183673469387755102040816327,
  ]
export const nodes = Array.from({ length: 15 }, (_, i) => {
  const k = min(i, 14 - i)
  return { x: i < 7 ? -places[k] : places[k], count: counts[k], seven: k % 2 ? seven[(k - 1) / 2] : 0 }
})
// Both rules for one panel. How far they are apart tells how good they are.
export function panel(f, a, b) {
  const middle = (a + b) / 2,
    half = (b - a) / 2,
    spots = nodes.map(({ x }) => [middle + half * x, f(middle + half * x)]),
    sum = (name) =>
      half * nodes.reduce((all, node, i) => (node[name] ? all + node[name] * spots[i][1] : all), 0),
    [value, small] = [sum('count'), sum('seven')]
  return { a, b, spots, value, small, off: abs(value - small) }
}
// Cut the worst panel in half until everything is good enough. `history` has the panels after
// every cut, for the film. With `least`, an error of good · least is always fine, so a small area
// gets fewer right digits.
export function gauss(f, a, b, { first = 1, good = 1e-10, least = 0, most = 200 } = {}) {
  let panels = Array.from({ length: first }, (_, i) =>
    panel(f, a + ((b - a) * i) / first, i === first - 1 ? b : a + ((b - a) * (i + 1)) / first),
  )
  const history = [panels]
  for (;;) {
    const value = panels.reduce((all, p) => all + p.value, 0),
      off = panels.reduce((all, p) => all + p.off, 0)
    if (!real(value)) return { value: NaN, off: Infinity, panels, history }
    if (off <= max(good * max(least, abs(value)), 1e-13) || panels.length >= most)
      return { value, off, panels, history }
    const worst = panels.reduce((worst, p, i) => (p.off > panels[worst].off ? i : worst), 0),
      { a, b } = panels[worst],
      m = (a + b) / 2
    panels = panels.toSpliced(worst, 1, panel(f, a, m), panel(f, m, b))
    history.push(panels)
  }
}

// ── Where a function has no value ───────────────────────────────────────────
// Between two neighbors where something happens, find the place more and more closely.
function close(l, r, better) {
  for (let i = 0; i < 60; i++) {
    const m = (l + r) / 2
    if (m <= l || m >= r) break
    if (better(l, m, r)) r = m
    else l = m
  }
  return [l, r]
}
// The places where f shoots up or down without end, such as 0 for 1/x
export function poles(f, from, to) {
  const count = 800,
    step = (to - from) / count,
    // Never at round places, because a pole sits there and has no value itself.
    xs = Array.from({ length: count }, (_, i) => from + step * (i + 0.4873)),
    ys = xs.map((x) => abs(f(x))),
    usual = ys.filter(real).sort((a, b) => a - b)[count >> 1] ?? 0,
    found = []
  for (let i = 0; i < count; i++) {
    const [p, y, q] = [ys[i - 1] ?? -1, ys[i], ys[i + 1] ?? -1]
    if (!real(y) || y <= 5 * usual || y < p || y < q) continue
    // Climb the peak between its neighbors.
    let [l, r] = [max(from, xs[i] - step), min(to, xs[i] + step)],
      top = y
    for (let k = 0; k < 90; k++) {
      const [a, b] = [l + (r - l) * 0.382, l + (r - l) * 0.618],
        [u, v] = [abs(f(a)), abs(f(b))]
      if (!(u <= Infinity && v <= Infinity)) break
      top = max(top, u, v)
      if (u < v) l = a
      else r = b
    }
    const place = (l + r) / 2,
      tidy = Math.round(place * 1e6) / 1e6
    // A very high mountain has a top. A pole gets higher and higher, however close you come.
    const height = (far) =>
      max(...[place - far, place + far].filter((x) => x >= from && x <= to).map((x) => abs(f(x))))
    if (top > 1e5 * (1 + usual) && height(step * 1e-6) > 3 * height(step * 1e-3))
      found.push(abs(place - tidy) < 1e-10 ? tidy : place)
  }
  return found.filter((x, i) => !i || x - found[i - 1] > step / 2)
}
// Next to a pole, f grows like 1 over a power of the distance. This is that power, on one side. If
// it is less than 1, there is an area: 1/√x gets high, but so thin that there is one. 1/x does not.
const powerOf = (f, x, way) =>
  log10((abs(f(x + way * 1e-9)) + 1e-300) / (abs(f(x + way * 1e-6)) + 1e-300)) / 3
// The parts between two places where f has no value at all, such as √x left of 0
export function gaps(f, from, to) {
  const count = 800,
    step = (to - from) / count,
    has = (x) => real(f(x)),
    xs = Array.from({ length: count }, (_, i) => from + step * (i + 0.4873)),
    list = []
  xs.forEach((x, i) => {
    if (has(x)) return
    if (!i || has(xs[i - 1])) list.push([i ? close(xs[i - 1], x, (l, m) => !has(m))[1] : from])
    if (i === count - 1 || has(xs[i + 1]))
      list.at(-1)[1] = i < count - 1 ? close(x, xs[i + 1], (l, m) => has(m))[0] : to
  })
  return list
}

// ── The best number for an area ─────────────────────────────────────────────
// Either a value, or the reason why there is none: the `gaps` or the `poles`.
export function area(f, from, to) {
  if (from === to) return { value: 0, off: 0 }
  if (from > to) {
    const back = area(f, to, from)
    return 'value' in back ? { ...back, value: -back.value } : back
  }
  const empty = gaps(f, from, to)
  if (empty.length) return { gaps: empty }
  const ends = [from, to].filter((x) => !real(f(x))),
    // Both sides of every pole, as far as they belong to the area
    sides = [...new Set([...poles(f, from, to), ...ends])].flatMap((x) =>
      [-1, 1]
        .filter((way) => (way < 0 ? x > from : x < to))
        .map((way) => ({ x, way, power: powerOf(f, x, way) })),
    ),
    endless = sides.filter(({ power }) => !(power < 0.95)).map(({ x }) => x)
  if (endless.length) return { poles: [...new Set(endless)] }
  // Numbers around 1 are too coarse to look closely at a pole. So the last bit beside it is worked
  // out by hand, with the power. Around 0, a computer has all the digits that it needs.
  const near = 1e-6 * (to - from),
    cut = sides.filter(({ x, power }) => power > 0.4 && abs(x) > near),
    last = cut.reduce((all, { x, way, power }) => all + (near * f(x + way * near)) / (1 - power), 0),
    // One missing place has no width, so it does not matter.
    g = (x) => {
      const y = f(x),
        left = cut.some((side) => (x - side.x) * side.way >= 0 && abs(x - side.x) < near)
      return real(y) && !left ? y : 0
    },
    { value, off } = gauss(g, from, to, { first: 32, good: 1e-12, most: 400 })
  return real(value) ? { value: value + last, off } : { gaps: [[from, to]] }
}

// ── Slopes ──────────────────────────────────────────────────────────────────
// With a small step to one side, or to both sides like a calculator. Where ln(x) or 1/x has no height, a computer
// says ∞. That gives no slope.
const over = (rise, run) => (real(rise) ? rise / run : NaN)
export const oneSide = (f, x, h) => over(f(x + h) - f(x), h)
export const bothSides = (f, x, h) => over(f(x + h) - f(x - h), 2 * h)
// The slope at x. Without one, `kind` tells why: a corner, a jump, too steep, no value there, or
// a value on one side only, at the end of the curve.
export function slopeAt(f, x) {
  const y = f(x)
  if (!real(y)) return { kind: 'none' }
  const [l, r, left, right] = [-1e-4, 1e-4, -1e-7, 1e-7].map((h) => oneSide(f, x, h))
  if (![l, r, left, right].every(real)) return { kind: real(left) || real(right) ? 'end' : 'none' }
  // After a jump, even the smallest step leads to another height.
  const leap = (way) => {
    const [far, near] = [1e-6, 1e-11].map((h) => abs(f(x + way * h) - y))
    return near > 1e-6 && near > far / 2
  }
  if (leap(1) || leap(-1)) return { kind: 'jump' }
  if (abs(left) > 3 * abs(l) + 10 || abs(right) > 3 * abs(r) + 10)
    return { kind: 'steep', tip: sign(left) !== sign(right), down: right < 0 }
  // A sharp peak looks like a corner, too. But from closer up it gets round, and a corner does not.
  const apart = abs(left - right),
    closer = abs(oneSide(f, x, -1e-9) - oneSide(f, x, 1e-9))
  if (apart > 1e-5 * (1 + abs(left) + abs(y)) && closer > 0.5 * apart)
    return { kind: 'corner', left: l, right: r }
  // Two steps show where the slopes are heading. For x·|x| they shrink as slowly as the step.
  const [far, near] = [1e-5, 1e-6].map((h) => bothSides(f, x, h * max(1, abs(x))))
  return { kind: 'smooth', slope: +((10 * near - far) / 9).toFixed(8) }
}

// ── Zeros ───────────────────────────────────────────────────────────────────
// Does f run through 0 at x, where its sign changes? A jump keeps its height, however close you
// look at it. The cube root of x is steep there, but it gets smaller and smaller.
export const crosses = (f, x) =>
  [-1, 1].every((way) => {
    const [near, far] = [1e-12, 1e-4].map((h) => abs(f(x + way * h * max(1, abs(x)))))
    return near < 0.5 * far || near < 1e-9
  })
// Where f changes its sign, at a zero or with a jump. A place that f only touches is not in the
// list, and neither is a pole.
export function turns(f, from, to) {
  const found = [],
    count = 400
  let [x, y] = [from, f(from)]
  for (let i = 1; i <= count; i++) {
    const next = from + ((to - from) * i) / count,
      high = f(next)
    if (real(y) && real(high) && y * high < 0) {
      const [l, r] = close(x, next, (l, m) => sign(f(m)) !== sign(y))
      if (max(abs(f(l)), abs(f(r))) < 10 * (1 + max(abs(y), abs(high)))) found.push(tidy((l + r) / 2))
    }
    if (high) [x, y] = [next, high]
  }
  return found
}
export const zeros = (f, from, to) => turns(f, from, to).filter((x) => crosses(f, x))
const tidy = (x) => (abs(x - Math.round(x * 1e6) / 1e6) < 1e-9 ? Math.round(x * 1e6) / 1e6 + 0 : x)

// ── The curve ───────────────────────────────────────────────────────────────
// The parts of the graph as lists of places. It breaks where f has no value and where it jumps,
// so that no line runs through a pole. `step` is how far two places are apart, and `high` is the
// height of the paper. A hole is one missing place, and a jump has two ends.
export function trace(f, from, to, step, high) {
  const chains = [],
    holes = [],
    jumps = []
  let chain = []
  const stop = () => {
      if (chain.length > 1) chains.push(chain.flatMap(sharp))
      chain = []
    },
    // The top of a thin peak can lie between two places. Then it gets a place of its own.
    sharp = ([x, y], i, list) => {
      const [before, after] = [list[i - 1], list[i + 1]]
      if (!before || !after) return [[x, y]]
      const [up, down] = [y - before[1], y - after[1]]
      if (!up || !(up * down >= 0) || max(abs(up), abs(down)) < 0.01 * high) return [[x, y]]
      let [l, r] = [before[0], after[0]]
      for (let k = 0; k < 40; k++) {
        const [a, b] = [l + (r - l) * 0.382, l + (r - l) * 0.618]
        if ((f(b) - f(a)) * up > 0) l = a
        else r = b
      }
      const top = [l, limited(f(l))]
      return !((top[1] - y) * up > 0) ? [[x, y]] : l < x ? [top, [x, y]] : [[x, y], top]
    },
    limited = (y) => max(-1e4 * high, min(1e4 * high, y)),
    // What both sides run to, where the place itself has no value
    limit = (x) => {
      const [l, r, ...far] = [-1e-6, 1e-6, -1e-5, 1e-5, -1e-4, 1e-4, -1e-3, 1e-3].map((h) => f(x + h)),
        calm = far.every((y) => abs(y - r) < 0.1 * (1 + abs(r)))
      return abs(l - r) < 1e-4 * (1 + abs(l)) && calm ? (l + r) / 2 : NaN
    },
    add = (x, y) => chain.push([x, limited(y)])
  // Holes are at round places. The other samples miss them. On very wide paper, a hole is much
  // smaller than a pixel, so every few round places will do.
  const hop = 0.5 * max(1, Math.round((to - from) / 2000))
  for (let x = Math.ceil(from * 2) / 2; x <= to; x += hop)
    if (!real(f(x)) && real(limit(x))) holes.push([x, limit(x)])
  let before = null,
    usual = Infinity
  const count = Math.ceil((to - from) / step),
    // One side of a jump has an end. sin(1/x) has none at 0, because it swings faster and faster.
    ends = (x, y, way) =>
      [1e-8, 1e-7, 1e-6, 1e-5].every((far) => abs(f(x + way * far * step) - y) < 0.01 * high),
    // Both sides of a break, a jump or a pole
    split = (a, b) => {
      const [p, q] = [f(a), f(b)]
      if (real(p)) add(a, p)
      stop()
      if (real(q)) add(b, q)
      if (max(abs(p), abs(q)) < 20 * high && ends(a, p, -1) && ends(b, q, 1))
        jumps.push([tidy((a + b) / 2), p, q])
    }
  for (let i = 0; i <= count; i++) {
    const x = i === count ? to : from + i * step
    let y = f(x)
    if (!real(y)) y = limit(x)
    if (!real(y)) {
      const next = before && f(x + step * 1e-9)
      // Only this one place has no value, and the curve goes on at another height.
      if (before && real(next) && real(f(x - step * 1e-9))) {
        split(x - step * 1e-9, x + step * 1e-9)
        before = [x + step * 1e-9, next]
        usual = Infinity
        continue
      }
      // Go right up to the end of the curve.
      if (before) {
        const [l] = close(before[0], x, (l, m) => !real(f(m)))
        if (l > before[0]) add(l, f(l))
        stop()
      }
      before = null
      usual = Infinity
      continue
    }
    const far = before && abs(y - before[1])
    if (!before && i) {
      const [, r] = close(x - step, x, (l, m) => real(f(m)))
      if (r < x) add(r, f(r))
    } else if (before && (far > 0.4 * high || (far > 0.004 * high && far > 3 * usual))) {
      // Something may break here. The half with the larger step is the one with the break.
      const [l, r] = close(before[0], x, (l, m, r) => !(abs(f(m) - f(l)) < abs(f(r) - f(m)))),
        [a, b] = [real(f(l)) ? l : l - step * 1e-9, real(f(r)) ? r : r + step * 1e-9]
      // On a steep curve, the last step would be tiny. At a break it stays.
      if (!(abs(f(b) - f(a)) < 0.3 * far)) split(a, b)
    }
    add(x, y)
    if (before) usual = far
    before = [x, y]
  }
  stop()
  return { chains, holes, jumps }
}
