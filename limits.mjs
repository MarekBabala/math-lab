// Where do the heights of a function head to when x comes closer and closer to a place? This page
// finds that with numbers only, for any function that somebody types. When the numbers do not
// tell, it says so.
import { careful, hasX } from './functions.mjs'

const { abs, max, min, sqrt, PI, E } = Math,
  real = Number.isFinite

// ── From one side ───────────────────────────────────────────────────────────
// `g` gives the height at the distance u from the place, for any u above 0, and how far off that
// height can be. Look through windows that are four times closer each time, and see how far apart
// the lowest and the highest height are in each one. The result is one of these:
//   number   the heights settle on `value`, which is right up to `off`
//   up, down they grow or fall without end
//   wiggles  they go up and down between `low` and `high`, however close you come
//   none     there are no heights at all, or only here and there
//   unsure   nothing that this page knows
// `least` is the smallest distance that still means something.
const closer = 4,
  count = 90
export function heading(g, least = 1e-30) {
  let windows = [],
    usual = Infinity
  // Rounding can be all that is left: close to 0, 1 − cos(x) is 0 for a computer.
  const blind = ([y, off]) =>
    real(y) ? off > 1e-5 * (usual + abs(y)) + 1e-11 : off === Infinity && Number.isNaN(y)
  for (let far = 0.5; far > least * closer; far /= closer) {
    const next = look(g, far)
    if (windows.length < 4) usual = min(usual, next.usual)
    const lost = next.all.filter(blind)
    if (!lost.length) windows.push(next)
    // But a pole that x only passes on the way is very high, and soon it is behind x.
    else if (lost.some(([y]) => abs(y) < 1e9 * (1 + usual)) || look(g, far / closer ** 2).all.some(blind))
      break
    else [windows, usual] = [[], Infinity]
  }
  // Only what happens close to the place counts.
  const near = windows.slice(-8)
  if (near.length < 3) return { kind: 'unsure' }
  if (near.every(({ ys }) => !ys.length)) return { kind: 'none' }
  if (near.some(({ ys }) => ys.length < 0.9 * count)) return { kind: 'none', torn: true }
  return away(near) ?? settles(g, windows) ?? restless(near) ?? creeps(near) ?? { kind: 'unsure' }
}
function look(g, far) {
  const all = Array.from({ length: count + 1 }, (_, i) => g(far * closer ** (-i / count))),
    there = all.filter(([y]) => !Number.isNaN(y)),
    ys = there.map(([y]) => y),
    [low, high] = [min(...ys), max(...ys)],
    // Do the heights only rise, or only fall, on the way to the place?
    runs = (way) => there.every(([y, off], i) => !i || y === ys[i - 1] || (y - ys[i - 1]) * way >= -off)
  return {
    all,
    ys,
    far,
    low,
    high,
    size: high - low || 0,
    usual: ys.map(abs).sort((a, b) => a - b)[ys.length >> 1] ?? 0,
    off: max(0, ...there.map(([y, off]) => (real(y) ? off : 0))),
    way: ys[0] === ys.at(-1) ? 0 : ys[0] < ys.at(-1) ? +runs(1) : -runs(-1),
  }
}
// Heights without end go the same way in every window, and they do not slow down. The logarithm
// takes the same step every time. That is slow, but it never ends.
function away(near) {
  const { way, ys } = near.at(-1),
    steps = near.map(({ ys }) => abs(ys.at(-1) - ys[0])),
    lasting = near.every(({ off }, i) => steps[i] > 3 * off && (!i || steps[i] > 0.96 * steps[i - 1])),
    same = near.length > 3 && way && near.every((window) => window.way === way)
  if (abs(ys.at(-1)) === Infinity) return { kind: ys.at(-1) > 0 ? 'up' : 'down' }
  return same && lasting ? { kind: way > 0 ? 'up' : 'down' } : null
}
// 1/ln(x) comes closer to 0 so slowly that it never seems to settle. But 1 over it has no end.
function creeps(near) {
  const over = near.map(({ ys, low, high, off, way }) => ({
    ys: ys.map((y) => 1 / y),
    off: off / min(low ** 2, high ** 2),
    way: low * high > 0 ? -way : 0,
  }))
  return away(over) && { kind: 'number', value: 0, off: 0 }
}
// Heights that settle are closer together in every window, up to the last one.
function settles(g, windows) {
  const shrinks = ({ size, off }, i) => !i || size < 0.78 * windows[i - 1].size || size <= 4 * off,
    from = windows.findLastIndex((window, i) => !shrinks(window, i)) + 1,
    row = windows.slice(max(0, from - 1)),
    { far, low, high, size, off, usual } = row.at(-1)
  if (row.length < 3 || !(size < 0.03 * (usual + row[0].usual) || size <= 4 * off)) return null
  // Two rows of places that lie between each other. If they do not agree, the heights wiggle on
  // their way, and the middle of the last window is the best guess.
  const [a, b] = [1, 0.7].map((part) => ahead(g, row[0].far * part, far / closer)),
    { value, off: wrong } = a.off < b.off ? a : b,
    apart = abs(a.value - b.value) + wrong,
    // The root of the root of x is slow, so its last window is still far from the end.
    room = 6 * size + 4 * off
  return value >= low - room && value <= high + room && apart <= room
    ? { kind: 'number', value, off: apart }
    : { kind: 'number', value: (low + high) / 2, off: room }
}
// The number that a row is heading to, long before it gets there. This is the method of Wynn: it
// takes away one error after another, as long as each one shrinks by a fixed factor.
function ahead(g, from, to) {
  let best = { value: NaN, off: Infinity }
  const list = []
  for (let u = from; u >= to && list.length < 60; u /= 2) list.push(g(u))
  let [before, now] = [list.map(() => 0), list.map(([y]) => y)]
  for (let column = 0; now.length > 1; column++) {
    // Only every second column has values of its own. Its neighbors tell how good a value is.
    if (column % 2 === 0)
      now.forEach((y, i) => {
        if (i < 2) return
        const off =
          abs(y - now[i - 1]) + abs(now[i - 1] - now[i - 2]) + 2 * list[i + column][1] + 4e-16 * abs(y)
        if (off < best.off) best = { value: y, off }
      })
    ;[before, now] = [now, now.slice(1).map((y, i) => before[i + 1] + 1 / (y - now[i]))]
  }
  return best
}
// Heights that go up and down in the same way, however close you come. Slow waves need several
// windows for that.
function restless(near) {
  if (near.length < 6 || near.every(({ way }) => way && way === near[0].way)) return null
  const half = near.length >> 1,
    [a, b] = [near.slice(0, half), near.slice(half)].map((part) => ({
      low: min(...part.map(({ low }) => low)),
      high: max(...part.map(({ high }) => high)),
    }))
  return b.high - b.low > 0.5 * (a.high - a.low)
    ? { kind: 'wiggles', low: min(a.low, b.low), high: max(a.high, b.high) }
    : null
}

// ── From both sides ─────────────────────────────────────────────────────────
// Most places are rounded a bit, but whole numbers and halves are not.
const blur = (place) => (Number.isInteger(place * 64) ? 0 : 2.3e-16 * abs(place))
// The height at a place, NaN if there is none, or ±∞ if it is too large for a computer. For a
// computer, 1/0 is ∞, and arctan(1/0) is π/2. But where a part of f has no value, f has none either.
// The same is true for 0⁰ in xˣ, and for tan(x) at π/2.
export function heightAt(tree, place) {
  const [a, b] = [tree.a, tree.b].map((part) => part && heightAt(part, place)),
    [y, off] = careful(tree)(place, blur(place)),
    endless = abs(y) === Infinity,
    missing = {
      '/': b === 0,
      '^': a === 0 && (hasX(tree.b ?? tree) ? b <= 0 : b < 0),
      // ln(0), but not e¹⁰⁰⁰
      f: endless && real(a) && tree.name !== 'exp',
    }
  if (Number.isNaN(a) || Number.isNaN(b) || missing[tree.op]) return NaN
  return endless || off < 1e-6 + 0.01 * abs(y) ? y : NaN
}
// x/(x − x) has no height anywhere, but a computer makes ∞ of it.
const empty = (tree, places) => places.every((x) => Number.isNaN(heightAt(tree, x)))
// What the function of a tree heads to at a place. `way` is −1 for the left and 1 for the right.
export function side(tree, place, way) {
  const f = careful(tree),
    height = heightAt(tree, place),
    g = (u) => f(place + way * u, blur(place)),
    steps = [0.1, 1e-2, 1e-3, 1e-5, 1e-7, 1e-9].map((u) => place + way * u * max(1, abs(place)))
  if (empty(tree, steps)) return { kind: 'none' }
  // Where the heights run into the one that is there, nothing has to be found.
  if (real(height)) {
    const [far, near, close] = [1e-5, 1e-7, 1e-9].map((u) => abs(g(u * max(1, abs(place)))[0] - height)),
      small = 1e-13 * (1 + abs(height))
    if (close < 1e-3 * (1 + abs(height)) && near <= 0.7 * far + small && close <= 0.7 * near + small)
      return named({ kind: 'number', value: height, off: 0, there: true })
  }
  return named(heading(g, place ? 1e-14 * abs(place) : undefined))
}
// The same far out, where x grows without end (1) or falls without end (−1)
export const farOut = (tree, way) => {
  const f = careful(tree)
  if (
    empty(
      tree,
      [1, 2, 3, 5, 8, 11, 15].map((n) => way * 10 ** n),
    )
  )
    return { kind: 'none' }
  return named(heading((u) => f(way / u, 2.3e-16 / u)))
}
// Both sides, the height at the place itself, and what they mean together: `limit` is the limit if
// there is one, and `kind` tells what happens:
//   smooth   the heights head to the one that is there: f is continuous
//   hole     they head to one number, but the place has no height
//   apart    the place has a height of its own, somewhere else
//   jump     every side heads to another number
//   up, down, split   they have no end: on both sides, or in different ways
//   wiggles, end, none, unsure
// At the end of a curve, x can only come from one side. That is the `way`.
export function limitAt(tree, place) {
  const [left, right] = [-1, 1].map((way) => side(tree, place, way)),
    height = heightAt(tree, place),
    value = real(height) ? height : null
  return { left, right, value, ...together(left, right, value) }
}
function together(left, right, value) {
  const [a, b] = [left.kind, right.kind]
  if (a === 'unsure' || b === 'unsure') return { kind: 'unsure' }
  if (a === 'none' && b === 'none') return { kind: 'none' }
  if (a === 'none' || b === 'none') {
    const only = a === 'none' ? right : left
    return {
      kind: only.kind === 'number' ? 'end' : only.kind,
      way: a === 'none' ? 1 : -1,
      limit: only.value,
      name: only.name,
    }
  }
  if (a === 'number' && b === 'number') {
    if (abs(left.value - right.value) > 1e-7 * (1 + abs(left.value)) + left.off + right.off)
      return { kind: 'jump' }
    const { value: limit, name } = left.off <= right.off ? left : right
    return { kind: value === null ? 'hole' : left.there && right.there ? 'smooth' : 'apart', limit, name }
  }
  if (a === b) return { kind: a }
  return { kind: a === 'wiggles' || b === 'wiggles' ? 'wiggles' : 'split' }
}

// ── Numbers with a name ─────────────────────────────────────────────────────
// 0.1666666666 is 1/6 and 2.7182818284 is e. Only a number that is known well enough gets a name.
// Each one has its top and its bottom.
const famous = [
  ...[1, 2, 3, 4, 6].map((q) => [PI / q, 'π', q]),
  [1 / PI, '', 'π'],
  [E, 'e'],
  [E ** 2, 'e²'],
  [1 / E, '', 'e'],
  [sqrt(E), '√e'],
  [1 / sqrt(E), '', '√e'],
  ...[2, 3, 5, 6, 7].flatMap((n) => [1, 2, 3, 4, 6].map((q) => [sqrt(n) / q, '√' + n, q])),
  ...[2, 3, 5, 10, 1.5].map((n) => [Math.log(n), `ln(${n})`]),
].flatMap(([n, top, bottom = 1]) =>
  [1, -1, 2, -2, 3, -3].map((k) => ({
    value: k * n,
    name: (k < 0 ? '−' : '') + (abs(k) > 1 || !top ? abs(k) : '') + top + (bottom === 1 ? '' : '/' + bottom),
  })),
)
export function named(found) {
  const { kind, value, off } = found
  if (kind !== 'number' || off > 1e-5 * (1 + abs(value))) return found
  const good = (n) => abs(n - value) <= max(3 * off, 1e-12 * (1 + abs(value))),
    // A number that is only roughly known is close to many fractions.
    q = Array.from({ length: 24 }, (_, i) => i + 1).find(
      (q) => off * q * q < 1e-4 && good(Math.round(value * q) / q),
    )
  if (q) {
    const top = Math.round(value * q)
    return { ...found, value: top / q + 0, off: 0, name: q > 1 ? `${top}/${q}`.replace('-', '−') : '' }
  }
  const known = off < 1e-7 && famous.find(({ value }) => good(value))
  return known ? { ...found, ...known, off: 0 } : found
}

// ── Heights inside a window ─────────────────────────────────────────────────
// The lowest and the highest height between the distances 0 and h on one side
export function reach(f, place, way, h) {
  let [low, high] = [Infinity, -Infinity]
  const add = (y) => {
    if (Number.isNaN(y)) return
    low = min(low, y)
    high = max(high, y)
  }
  // Evenly for waves far from the place, and closer and closer for everything that happens there
  for (let i = 1; i <= 200; i++) add(f(place + (way * h * i) / 200))
  for (let i = 1; i <= 100; i++) add(f(place + way * h * 10 ** (-i / 25)))
  return low <= high ? [low, high] : null
}
