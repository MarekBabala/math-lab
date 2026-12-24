// Where two curves meet. Fractions are never rounded. Other numbers are found digit by digit,
// and every pair of x and y is put into both equations before it counts as an answer.
import { Fraction, whole, gcd, add, multiply } from './equations.mjs'

const zero = whole(0),
  one = whole(1),
  minusOne = whole(-1)

// ── One letter ──────────────────────────────────────────────────────────────
// A list of fractions: how many ones, how many x, how many x² and so on.
const clean = (a) => a.slice(0, a.findLastIndex((n) => !n.zero) + 1),
  plus = (a, b, share = one) =>
    clean(
      Array.from({ length: Math.max(a.length, b.length) }, (_, k) =>
        (a[k] ?? zero).plus((b[k] ?? zero).times(share)),
      ),
    ),
  times = (a, b) =>
    clean(
      Array.from({ length: a.length + b.length }, (_, k) =>
        a.reduce((all, n, i) => all.plus(n.times(b[k - i] ?? zero)), zero),
      ),
    ),
  scale = (a, by) => clean(a.map((n) => n.times(by))),
  // How steep it is
  slope = (a) => clean(a.slice(1).map((n, k) => n.times(whole(k + 1))))
const degree = (a) => clean(a).length - 1
// What it is worth for this x, exactly or as a decimal
export const worth = (a, x) => a.reduceRight((all, n) => all.times(x).plus(n), zero),
  number = (a, x) => a.reduceRight((all, n) => all * x + Number(n), 0)

function divide(a, b) {
  const quotient = []
  let rest = clean(a)
  while (rest.length >= b.length) {
    const k = rest.length - b.length,
      n = rest.at(-1).over(b.at(-1))
    quotient[k] = n
    // The highest part is exactly 0 now.
    rest = plus(rest, [...Array(k).fill(zero), ...b], n.times(minusOne))
  }
  return [Array.from(quotient, (n) => n ?? zero), rest]
}
// What both lists can be divided by
function shared(a, b) {
  ;[a, b] = [clean(a), clean(b)]
  while (b.length) [a, b] = [b, divide(a, b)[1]]
  return a.length ? scale(a, one.over(a.at(-1))) : a
}
// The number that turns a list of fractions into the smallest whole numbers. The last one
// becomes positive.
export function toWhole(list) {
  const some = list.filter((n) => !n.zero),
    bottom = some.reduce((all, n) => (all * n.bottom) / gcd(all, n.bottom), 1n),
    most = some.reduce((all, n) => gcd(all, n.times(new Fraction(bottom)).top), 0n)
  return new Fraction(some.at(-1).negative ? -bottom : bottom, most)
}
const smallest = (a) => scale(a, toWhole(a))

// Every place where it is 0, as decimals. Between two turns it can cross 0 only once.
// `near` finds the places that only touch 0, when the numbers are rounded.
export function crossings(a, near = 0) {
  const top = a.length - 1
  if (top < 1) return []
  const steep = a.slice(1).map((n, k) => n * (k + 1)),
    far = 1 + Math.max(...a.slice(0, -1).map((n) => Math.abs(n / a[top]))),
    turns = crossings(steep, near).filter((x) => Math.abs(x) < far),
    stops = [-far, ...turns, far],
    found = []
  for (let i = 1; i < stops.length; i++) {
    let [low, high] = [stops[i - 1], stops[i]]
    const [from, to] = [number(a, low), number(a, high)]
    if (from * to > 0) continue
    for (let k = 0; k < 200 && low !== high; k++) {
      const middle = (low + high) / 2
      if (middle === low || middle === high) break
      if (number(a, middle) > 0 === to > from) high = middle
      else low = middle
    }
    // Halving never quite gets to 0.
    const middle = (low + high) / 2
    found.push(Math.abs(middle) < 1e-30 ? 0 : middle)
  }
  for (const x of near ? turns : [])
    if (Math.abs(number(a, x)) <= near * a.reduce((all, n, k) => all + Math.abs(n * x ** k), 0)) found.push(x)
  found.sort((x, y) => x - y)
  return found.filter((x, i) => !i || x - found[i - 1] > 1e-7 * (1 + Math.abs(x)))
}
const divisors = (n) => {
  const list = []
  for (let k = 1n; k * k <= n && k < 3000n; k++) if (n % k === 0n) list.push(k, n / k)
  return [...new Set(list)].sort((a, b) => Number(a - b))
}
// Split it into brackets: (x − 2) for a fraction that makes it 0, a bracket with x² for two
// roots that belong together, and what is left. `times` is how often a bracket is there.
export function brackets(list) {
  const found = [],
    // Every root only once, and those that are there at least twice
    single = (a) => (degree(a) < 1 ? [one] : divide(a, shared(a, slope(a)))[0])
  let all = clean(list)
  for (let count = 1; degree(all) > 0; count++) {
    const more = shared(all, slope(all))
    let rest = smallest(divide(single(all), single(more))[0])
    const put = (bracket) => {
      found.push({ list: bracket, times: count })
      rest = smallest(divide(rest, bracket)[0])
    }
    if (degree(rest) > 0) {
      const lead = divisors(rest.at(-1).top),
        fits = (a) => !divide(rest, a)[1].length
      let roots = crossings(rest.map(Number))
      roots = roots.filter((x) => {
        const bottom = lead.find((d) => {
          const root = new Fraction(BigInt(Math.round(x * Number(d))), d)
          return Math.abs(root - x) < 1e-6 * (1 + Math.abs(x)) && worth(rest, root).zero
        })
        if (!bottom) return true
        const root = new Fraction(BigInt(Math.round(x * Number(bottom))), bottom)
        put([new Fraction(-root.top), new Fraction(root.bottom)])
        return false
      })
      for (let i = 0; i < roots.length && degree(rest) > 2; i++)
        for (let k = i + 1; k < roots.length; k++) {
          const [x, y] = [roots[i], roots[k]],
            d = lead.find((d) =>
              [x + y, x * y].every((n) => {
                const m = n * Number(d)
                return Math.abs(m - Math.round(m)) < 1e-6 * (1 + Math.abs(m))
              }),
            )
          if (!d) continue
          const [sum, product] = [x + y, x * y].map((n) => new Fraction(BigInt(Math.round(n * Number(d))))),
            bracket = [product, sum.times(minusOne), new Fraction(d)]
          if (!fits(bracket)) continue
          put(bracket)
          roots = roots.filter((_, j) => j !== i && j !== k)
          i = -1
          break
        }
      if (degree(rest) > 0) put(rest)
    }
    all = more
  }
  return found
}
// All numbers that make it 0, the smallest first. `exact` is null when it is no fraction.
export const roots = (list) =>
  brackets(list)
    .flatMap(({ list }, from) =>
      list.length === 2
        ? [
            {
              value: Number(list[0].over(list[1])) * -1 || 0,
              exact: list[0].times(minusOne).over(list[1]),
              from,
            },
          ]
        : crossings(list.map(Number)).map((value) => ({ value, exact: null, from })),
    )
    .sort((a, b) => a.value - b.value)

// ── Two letters ─────────────────────────────────────────────────────────────
export const other = (u) => (u === 'x' ? 'y' : 'x')
const count = (name, u) => name.split(u).length - 1,
  // [2, 1, 5] is 5x²y.
  parts = (sum) => Object.entries(sum).map(([name, n]) => [count(name, 'x'), count(name, 'y'), Number(n)])
export const most = (sum, u) =>
  Math.max(-1, ...Object.keys(sum).map((name) => (u ? count(name, u) : name.length)))
// A sum as a list over the powers of u. Each entry is a list for the other letter.
export function over(sum, u) {
  const lists = Array.from({ length: most(sum, u) + 1 }, () => [])
  for (const [name, n] of Object.entries(sum)) lists[count(name, u)][name.length - count(name, u)] = n
  return lists.map((list) => clean(Array.from(list, (n) => n ?? zero)))
}
// And back again
const together = (lists, u) =>
  lists
    .flatMap((list, i) =>
      list.map((n, k) => (n.zero ? {} : { [[...(u.repeat(i) + other(u).repeat(k))].sort().join('')]: n })),
    )
    .reduce((all, one) => add(all, one), {})
export const single = (list, v) => together([list], other(v))
// u becomes something with the other letter only.
export const replace = (sum, u, list) =>
  over(sum, u).reduceRight((all, next) => plus(times(all, list), next), [])

// The same curve with small whole numbers. The first one is positive.
const order = (a, b) => b.length - a.length || (a < b ? -1 : 1)
export function small(sum) {
  const names = Object.keys(sum).sort(order).reverse()
  return names.length ? multiply(sum, { '': toWhole(names.map((name) => sum[name])) }) : sum
}
// What is left of a sum when a curve that is a part of it is taken out. It goes like long
// division: the part with the most y, and then with the most x, comes first.
function split(sum, curve) {
  const rank = (name) => count(name, 'y') * 9 + count(name, 'x'),
    first = (sum) => Object.keys(sum).reduce((a, b) => (rank(b) > rank(a) ? b : a)),
    top = first(curve)
  let rest = sum,
    left = {}
  while (Object.keys(rest).length) {
    const name = first(rest),
      [right, up] = ['x', 'y'].map((u) => count(name, u) - count(top, u))
    // The curve is no part of this sum.
    if (right < 0 || up < 0) return {}
    // xxy without xy is x.
    const share = { ['x'.repeat(right) + 'y'.repeat(up)]: rest[name].over(curve[top]) }
    left = add(left, share)
    rest = add(rest, multiply(curve, share), minusOne)
  }
  return left
}
// Without the factor that has only the other letter
function bare(sum, u) {
  const lists = over(sum, u),
    common = lists.reduce((all, list) => shared(all, list), [])
  return degree(common) > 0
    ? together(
        lists.map((list) => divide(list, common)[0]),
        u,
      )
    : sum
}

// Take u away from two equations until one of them has only the other letter. Either one
// equation says what u is, and that goes into the other one. Or both are multiplied until
// their highest powers of u agree, and one is taken away from the other.
function without(u, pair) {
  for (;;) {
    const tops = pair.map((sum) => most(sum, u)),
      free = tops.indexOf(0)
    if (free >= 0) return { list: over(pair[free], u)[0], rest: pair[1 - free] }
    const lists = pair.map((sum) => over(sum, u)),
      says = [0, 1].find((k) => tops[k] === 1 && degree(lists[k][1]) === 0)
    if (says !== undefined) {
      const [plain, by] = lists[says],
        list = replace(pair[1 - says], u, scale(plain, minusOne.over(by[0])))
      return list.length ? { list, rest: pair[says] } : { same: small(pair[says]) }
    }
    const high = tops[0] > tops[1] ? 0 : 1,
      low = 1 - high,
      [a, b] = [high, low].map((k) => lists[k].at(-1)),
      // u once, twice, three times
      lift = Array(tops[high] - tops[low]).fill([]),
      next = add(
        multiply(pair[high], single(b, other(u))),
        multiply(pair[low], together([...lift, a], u)),
        minusOne,
      )
    if (!Object.keys(next).length) return { same: small(bare(pair[low], u)) }
    pair = pair.with(high, small(next))
  }
}
// Which u fit when the other letter is `at`? Null means that every u fits.
function partners(sum, u, at) {
  const lists = over(sum, u)
  if (at.exact) {
    const list = clean(lists.map((list) => worth(list, at.exact)))
    return list.length ? roots(list) : null
  }
  const list = lists.map((list) => {
    const n = number(list, at.value),
      size = list.reduce((all, n, k) => all + Math.abs(n * at.value ** k), 0)
    // A tiny rest of rounding is 0.
    return Math.abs(n) <= 1e-9 * size ? 0 : n
  })
  while (list.at(-1) === 0) list.pop()
  return list.length ? crossings(list, 1e-9).map((value) => ({ value, exact: null })) : null
}
const at = (list, x, y) => list.reduce((all, [i, k, n]) => all + n * x ** i * y ** k, 0),
  size = (list, x, y) => list.reduce((all, [i, k, n]) => all + Math.abs(n * x ** i * y ** k), 0),
  steep = (list, x, y) => [
    list.reduce((all, [i, k, n]) => all + (i && n * i * x ** (i - 1) * y ** k), 0),
    list.reduce((all, [i, k, n]) => all + (k && n * k * x ** i * y ** (k - 1)), 0),
  ]
// Two curves touch where they go the same way, and the second one stays on one side of the
// first. So walk a little along the first curve, once in each direction.
function touching(one, two, x, y) {
  const [a, b] = [steep(one, x, y), steep(two, x, y)],
    [p, q] = [Math.hypot(...a), Math.hypot(...b)]
  if (p < 1e-9 || q < 1e-9 || Math.abs(a[0] * b[1] - a[1] * b[0]) > 1e-7 * p * q) return false
  // Where the curves are nearly straight, they are still too close to tell. So go further there.
  for (let far = 1e-3; far < 1; far *= 4) {
    const [here, there] = [far, -far].map((way) => {
      let [u, v] = [x - (way * a[1]) / p, y + (way * a[0]) / p]
      for (let i = 0; i < 6; i++) {
        const n = at(one, u, v),
          [c, d] = steep(one, u, v),
          size = c * c + d * d
        u -= (n * c) / size
        v -= (n * d) / size
      }
      return at(two, u, v) / q
    })
    if (Math.min(Math.abs(here), Math.abs(there)) > 1e-12 * (1 + Math.abs(x) + Math.abs(y)))
      return here > 0 === there > 0
  }
  return false
}

// Rounding can leave a place a little next to steep curves. This goes back to the crossing: it
// takes both curves as straight lines there, and sees where these lines cross.
function polish([one, two], x, y) {
  for (let i = 0; i < 4; i++) {
    const [m, n] = [at(one, x, y), at(two, x, y)],
      [a, b] = steep(one, x, y),
      [c, d] = steep(two, x, y),
      by = a * d - b * c,
      [right, up] = [(n * b - m * d) / by, (m * c - n * a) / by]
    if (!(Math.abs(right) < 1e-3 * (1 + Math.abs(x)) && Math.abs(up) < 1e-3 * (1 + Math.abs(y)))) break
    x += right
    y += up
  }
  return [x, y]
}

// All places where both sums are 0. `same` is a curve that they share.
export function meet(first, second) {
  if (most(first) < 1 || most(second) < 1) return { answers: [] }
  const found = cross(first, second)
  if (!found.same) return found
  // Take the shared curve out of both. What is left can cross somewhere else.
  const { answers, same } = meet(...[first, second].map((sum) => split(sum, found.same))),
    curve = parts(found.same)
  return {
    answers: answers.filter(({ x: { value: x }, y: { value: y } }) => !on(curve, x, y)),
    same: same ? multiply(found.same, same) : found.same,
  }
}
const on = (list, x, y) => Math.abs(at(list, x, y)) <= 1e-7 * (1 + size(list, x, y))
function cross(first, second) {
  const pair = [first, second],
    numbers = pair.map(parts),
    // The letter that is easier to lose
    u = ['y', 'x'].reduce((a, b) => {
      const hard = (u) => {
        const tops = pair.map((sum) => most(sum, u))
        return tops.includes(0) ? 0 : tops[0] * tops[1]
      }
      return hard(b) < hard(a) ? b : a
    }),
    { list, rest, same } = without(u, pair)
  if (same) return { same }
  const found = []
  for (const v of degree(list) > 0 ? roots(list) : []) {
    const fits = partners(rest, u, v) ?? partners(first, u, v) ?? partners(second, u, v)
    // Both curves contain the whole line x = 3, for example.
    if (!fits) return { same: single(brackets(list)[v.from].list, other(u)) }
    for (const w of fits) {
      const near = () => numbers.every((list) => on(list, x.value, y.value))
      let [x, y] = u === 'x' ? [w, v] : [v, w]
      if (!near()) {
        const better = polish(numbers, x.value, y.value)
        ;[x, y] = [x, y].map((n, i) => (n.exact ? n : { ...n, value: better[i] }))
      }
      const twin = ({ x: a, y: b }) =>
        [
          [a, x],
          [b, y],
        ].every(([m, n]) => Math.abs(m.value - n.value) < 1e-6 * (1 + Math.abs(n.value)))
      if (near() && !found.some(twin)) found.push({ x, y, touch: touching(...numbers, x.value, y.value) })
    }
  }
  // Where x is √3, y can still be exactly 1.
  if (found.some((answer) => !answer[u].exact)) {
    const exact = roots(without(other(u), pair).list ?? []).filter((n) => n.exact)
    for (const answer of found)
      answer[u] =
        exact.find(
          // Where curves only touch, rounding does more.
          ({ value: n }) => Math.abs(n - answer[u].value) < (answer.touch ? 1e-6 : 1e-9) * (1 + Math.abs(n)),
        ) ?? answer[u]
  }
  return { answers: found.sort((a, b) => a.x.value - b.x.value || a.y.value - b.y.value) }
}
