// How much does every part of a function count when x is very large? A sum is split into its terms,
// a fraction into the terms of its top and of its bottom. Far out, one term takes over, and that is
// why only the leading terms count. Here are also the sizes of the usual runners for a race.
import { number, polynomial, compile, write, hasX } from './functions.mjs'

const { abs, log10, floor, E, LN2 } = Math,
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
  return list.map((tree) => ({ label: write(tree), f: compile(tree) }))
}
// The terms of the top and of the bottom. A function without a fraction has only a top.
export function terms(tree) {
  if (tree.op === '/' && hasX(tree.b)) return { top: group(tree.a), bottom: group(tree.b) }
  return { top: group(tree), bottom: null }
}
// Nothing to split: every part is one term
export const whole = ({ top, bottom }) => top.length < 2 && (bottom?.length ?? 0) < 2

// How much each term counts at x: its size divided by the sizes of all terms together. A term that is
// too large for a computer takes everything.
export function shares(list, x) {
  const sizes = list.map(({ f }) => abs(f(x))),
    big = sizes.filter((size) => size === Infinity).length,
    total = sizes.reduce((all, size) => all + (real(size) ? size : 0), 0)
  return sizes.map((size) => (big ? +(size === Infinity) / big : real(size) && total ? size / total : NaN))
}
// The term that counts most, far out. Where the largest numbers are too large for a computer, a
// smaller x tells as well.
export function leader(list, places = [1e4, 1e3, 100, 10]) {
  for (const x of places) {
    const all = shares(list, x)
    if (all.every(real)) return all.indexOf(Math.max(...all))
  }
  return 0
}

// ── The race ────────────────────────────────────────────────────────────────
// log10 of the height of each runner at x. They come from formulas, so that eˣ at 10,000 is no
// problem. `mine` is the function of the visitor, or null where it has no height.
export function race(x, mine) {
  x = abs(x)
  const runners = [
    ['eˣ', x * log10(E)],
    ['2ˣ', x * LN2 * log10(E)],
    ['x¹⁰', 10 * log10(x)],
    ['x²', 2 * log10(x)],
    ['x', log10(x)],
    ['√x', 0.5 * log10(x)],
    ['ln x', log10(Math.log(x))],
  ].map(([name, digits]) => ({ name, digits }))
  if (mine !== null)
    runners.push({ name: 'f', digits: abs(mine) === Infinity ? Infinity : log10(abs(mine)), mine: true })
  return runners
}
// 10⁴³: the power of ten that a height has. Below 10, it is just small.
export const power = (digits) =>
  digits < 1
    ? '< 10'
    : digits >= 1e6
      ? '> 10¹⁰⁰⁰⁰⁰⁰'
      : '10' + (floor(digits + 1e-9) + '').replace(/\d/g, (c) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[c])
