// How much does every part of a function count when x is very large? A sum is split into its terms,
// a fraction into the terms of its top and of its bottom. Far out, one term takes over, and that is
// why only the leading terms count. Here are also the sizes of the usual runners for a race.
import { number, polynomial, compile, write, hasX, superscript } from './functions.mjs'

const { abs, log10, floor, sign, E, LN2, LN10, PI } = Math,
  real = Number.isFinite,
  X = { op: 'x' }

// The terms of a sum, with their signs: x − 2y is x and −2y.
function flat(t, sign = 1, list = []) {
  if (t.op === '+') return flat(t.b, sign, flat(t.a, sign, list))
  if (t.op === '-') return flat(t.b, -sign, flat(t.a, sign, list))
  if (t.op === 'neg') return flat(t.a, -sign, list)
  list.push(sign < 0 ? { op: 'neg', a: t } : t)
  return list
}
// The numbers before 1, x, x² and so on, as terms. The highest power comes first.
function monomials(numbers) {
  const list = []
  numbers.forEach((c, k) => {
    const value = c.q ? c.p / c.q : c.v
    if (!value) return
    const power = k === 1 ? X : { op: '^', a: X, b: number(k) }
    list.push(
      k === 0
        ? c
        : value === 1
          ? power
          : value === -1
            ? { op: 'neg', a: power }
            : { op: '*', a: c, b: power },
    )
  })
  return list.reverse()
}
const group = (t) => {
  const numbers = polynomial(t),
    list = numbers && numbers.length > 1 ? monomials(numbers) : flat(t)
  return list.map((tree) => ({ label: write(tree), tree, f: compile(tree) }))
}
// The terms of the top and of the bottom. A function without a fraction has only a top.
export function terms(tree) {
  if (tree.op === '/' && hasX(tree.b)) return { top: group(tree.a), bottom: group(tree.b) }
  return { top: group(tree), bottom: null }
}
// Nothing to split: every part is one term
export const whole = ({ top, bottom }) => top.length < 2 && (bottom?.length ?? 0) < 2

// How much each term counts at x: its size divided by the sizes of all terms together. A term that a
// computer cannot hold is measured by its logarithm, so that e^(−x) at x = −1,000 still has its share.
export function shares(list, x) {
  const sizes = list.map(({ f }) => abs(f(x))),
    total = sizes.reduce((all, size) => all + (real(size) ? size : 0), 0),
    big = sizes.filter((size) => size === Infinity).length
  if (big || !total) {
    const logs = list.map(({ tree }) => sizeOf(tree, x)),
      top = Math.max(...logs.map((one) => one?.log ?? -Infinity))
    if (logs.every(Boolean) && top > -Infinity) {
      const parts = logs.map(({ sign, log }) => (sign ? 10 ** (log - top) : 0)),
        all = parts.reduce((sum, part) => sum + part, 0)
      return parts.map((part) => part / all)
    }
  }
  return sizes.map((size) => (big ? +(size === Infinity) / big : real(size) && total ? size / total : NaN))
}
// The term that counts most, far out. Where the largest numbers are too large for a computer, a
// smaller x tells as well. `way` is −1 for x → −∞.
export function leader(list, way = 1, places = [1e4, 1e3, 100, 10]) {
  for (const x of places) {
    const all = shares(list, way * x)
    if (all.every(real)) return all.indexOf(Math.max(...all))
  }
  return 0
}

// ── Sizes that a computer cannot hold ───────────────────────────────────────
// A number as its sign and the logarithm of its size, so that 10⁻⁴³⁵ has a place, too: { sign, log }.
// Only what is easy is done: products, quotients, powers, e^u, roots, logarithms and sums where one
// part is clearly larger. Anything else is null, and then nobody can tell.
const zero = { sign: 0, log: -Infinity },
  size = (v) => (v === 0 ? zero : { sign: sign(v), log: log10(abs(v)) }),
  // The number itself, if a computer can hold it
  plain = ({ sign, log }) => sign * 10 ** log,
  fits = ({ log }) => log > -300 && log < 300
function add(a, b) {
  if (!a.sign) return b
  if (!b.sign) return a
  const [big, low] = a.log >= b.log ? [a, b] : [b, a],
    gap = big.log - low.log
  // Below the digits of a computer, the smaller part is nothing.
  if (gap > 17) return big
  const r = big.sign + low.sign * 10 ** -gap
  // Where two parts nearly cancel, the digits are gone.
  return abs(r) > 1e4 * 4e-16 * (1 + abs(big.log)) ? { sign: sign(r), log: big.log + log10(abs(r)) } : null
}
function raise(a, b) {
  const e = plain(b)
  if (!real(e)) return null
  if (!a.sign) return e > 0 ? zero : null
  if (a.sign > 0) return { sign: 1, log: e * a.log }
  // A negative number has real powers only for whole exponents.
  return Number.isInteger(e) ? { sign: e % 2 ? -1 : 1, log: e * a.log } : null
}
function call(name, a) {
  const u = plain(a)
  if (name === 'exp') return real(u) ? { sign: 1, log: u / LN10 } : null
  if (name === 'abs') return a.sign ? { sign: 1, log: a.log } : zero
  if (name === 'sqrt') return a.sign < 0 ? null : a.sign ? { sign: 1, log: a.log / 2 } : zero
  if (name === 'cbrt') return a.sign ? { sign: a.sign, log: a.log / 3 } : zero
  if (name === 'ln') return a.sign > 0 ? size(a.log * LN10) : null
  if (name === 'log') return a.sign > 0 ? size(a.log) : null
  // The arc tangent is flat at both ends. Everything else needs a number that fits.
  if (name === 'atan' && a.log >= 300) return size((a.sign * PI) / 2)
  if (name === 'atan' && a.log <= -300) return a
  return fits(a) || !a.sign ? size(compile({ op: 'f', name, a: { op: 'num', v: u || 0 } })(0)) : null
}
export function sizeOf(tree, x) {
  const go = (t) => {
    if (t.op === 'num') return real(t.v) ? size(t.v) : null
    if (t.op === 'x') return real(x) ? size(x) : null
    const a = go(t.a)
    if (!a) return null
    if (t.op === 'neg') return { sign: -a.sign, log: a.log }
    if (t.op === 'f') {
      const found = call(t.name, a)
      return found && (found.sign && !real(found.log) ? null : found)
    }
    const b = go(t.b)
    if (!b) return null
    if (t.op === '+') return add(a, b)
    if (t.op === '-') return add(a, { sign: -b.sign, log: b.log })
    if (t.op === '*') return a.sign && b.sign ? { sign: a.sign * b.sign, log: a.log + b.log } : zero
    if (t.op === '/') return !b.sign ? null : a.sign ? { sign: a.sign * b.sign, log: a.log - b.log } : zero
    return raise(a, b)
  }
  const found = go(tree)
  return found && (found.sign && !real(found.log) ? null : found)
}
// The size that people read: 6.77·10⁻⁴³⁵. Far out, the digits of the logarithm are not exact any more,
// so the number has fewer digits there, and at last only its power of ten.
export function writeSize({ sign: s, log }, digits = 2) {
  if (!s) return '0'
  const room = floor(-log10(1e-15 * (1 + abs(log)))),
    d = Math.min(digits, room),
    ten = floor(log + 1e-12),
    head = d < 1 ? 1 : +(10 ** (log - ten)).toPrecision(d),
    [mantissa, power] = head >= 10 ? [1, ten + 1] : [head, ten],
    minus = s < 0 ? '−' : ''
  // 0.5 and 250 are not for powers of ten.
  if (abs(power) < 3 && d >= 1) return minus + +(10 ** log).toPrecision(d)
  return minus + (mantissa === 1 ? '' : mantissa + '·') + '10' + superscript(power)
}
// How many digits a size has, for the race: log10 of its size, or −∞ for 0
export const digitsOf = ({ sign: s, log }) => (s ? log : -Infinity)

// ── The race ────────────────────────────────────────────────────────────────
// log10 of the height of each runner at x. They come from formulas, so that eˣ at 10,000 is no
// problem. At the left end the same sizes have the names e⁻ˣ, 2⁻ˣ and |x|. `mine` is log10 of the height
// of the visitor's function, or null where nobody can tell.
export function race(x, mine, way = 1) {
  x = abs(x)
  const left = way < 0,
    runners = [
      [left ? 'e⁻ˣ' : 'eˣ', x * log10(E)],
      [left ? '2⁻ˣ' : '2ˣ', x * LN2 * log10(E)],
      ['x¹⁰', 10 * log10(x)],
      ['x²', 2 * log10(x)],
      [left ? '|x|' : 'x', log10(x)],
      [left ? '√|x|' : '√x', 0.5 * log10(x)],
      [left ? 'ln|x|' : 'ln x', log10(Math.log(x))],
    ].map(([name, digits]) => ({ name, digits }))
  if (mine !== null) runners.push({ name: 'f', digits: mine, mine: true })
  return runners
}
// 10⁴³: the power of ten that a height has. Between 0.1 and 10, it is just small.
export const power = (digits) =>
  digits >= 1e6
    ? '> 10¹⁰⁰⁰⁰⁰⁰'
    : digits <= -1e6
      ? '< 10⁻¹⁰⁰⁰⁰⁰⁰'
      : digits < -1
        ? '10' + superscript(floor(digits + 1e-9))
        : digits < 1
          ? '< 10'
          : '10' + superscript(floor(digits + 1e-9))
