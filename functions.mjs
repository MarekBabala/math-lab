// Functions of x: read what people type, work it out for any x, and find its slope and its
// area as formulas. A function is a tree. For 2x + 1 that is a sum of a product and a number.
import { Mistake } from './equations.mjs'

export { Mistake }

// ── Trees ───────────────────────────────────────────────────────────────────
// A number can be a fraction, so that the slope of x^(1/3) has x^(−2/3) in it and nothing with
// 0.6667. `dec` remembers that somebody typed it with a point.
const { abs, max } = Math
const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a))
export const number = (top, bottom = 1) => {
  if (!Number.isSafeInteger(top) || !Number.isSafeInteger(bottom) || !bottom)
    return { op: 'num', v: top / bottom }
  const shared = (gcd(top, bottom) || 1) * (bottom < 0 ? -1 : 1),
    [p, q] = [top / shared, bottom / shared]
  return q === 1 ? { op: 'num', v: p } : { op: 'num', v: p / q, p, q }
}
const X = { op: 'x' }
const e = { op: 'num', v: Math.E, name: 'e' },
  pi = { op: 'num', v: Math.PI, name: 'π' },
  zero = number(0),
  one = number(1),
  two = number(2)
// A plain number, but not e and not π, which keep their names
const plain = (t, v) => t.op === 'num' && !t.name && (v === undefined || t.v === v),
  parts = (t) => (t.q ? [t.p, t.q] : Number.isInteger(t.v) ? [t.v, 1] : null),
  same = (a, b) => JSON.stringify(a) === JSON.stringify(b)
export const hasX = (t) => t.op === 'x' || (!!t.a && hasX(t.a)) || (!!t.b && hasX(t.b))

// Two plain numbers, exact as long as both are fractions
export function reckon(a, b, op) {
  const [x, y] = [parts(a), parts(b)]
  if (x && y && (op !== '/' || y[0])) {
    const n =
      op === '+'
        ? number(x[0] * y[1] + y[0] * x[1], x[1] * y[1])
        : op === '*'
          ? number(x[0] * y[0], x[1] * y[1])
          : number(x[0] * y[1], x[1] * y[0])
    return (a.dec || b.dec) && n.q && 1e6 % n.q === 0 ? { ...n, dec: true } : n
  }
  return number(op === '+' ? a.v + b.v : op === '*' ? a.v * b.v : a.v / b.v)
}
// These build a tree and keep it tidy: they add numbers, drop 0 and 1, and sort products.
const neg = (a) => (plain(a) ? reckon(a, number(-1), '*') : a.op === 'neg' ? a.a : { op: 'neg', a })
const minus = (t) => t.op === 'neg' || (plain(t) && t.v < 0)
function add(a, b) {
  if (plain(a, 0)) return b
  if (plain(b, 0)) return a
  if (plain(a) && plain(b)) return reckon(a, b, '+')
  if (minus(b)) return less(a, neg(b))
  // Brackets are not needed here, and 1 − x is nicer than −x + 1.
  if (b.op === '+') return add(add(a, b.a), b.b)
  if (b.op === '-') return less(add(a, b.a), b.b)
  if (minus(a)) return less(b, neg(a))
  return together(a, b, one) ?? { op: '+', a, b }
}
function less(a, b) {
  if (plain(b, 0)) return a
  if (plain(a, 0)) return neg(b)
  if (plain(a) && plain(b)) return reckon(a, neg(b), '+')
  if (minus(b)) return add(a, neg(b))
  if (b.op === '+') return less(less(a, b.a), b.b)
  if (b.op === '-') return add(less(a, b.a), b.b)
  return together(a, b, number(-1)) ?? { op: '-', a, b }
}
function pow(a, b) {
  if (plain(b, 0)) return one
  if (plain(b, 1)) return a
  if (plain(b) && Number.isInteger(b.v)) {
    if (plain(a) && b.v > 0) return number(a.v ** b.v)
    // (−k)² is k², (x²)² is x⁴, and (√x)² is x.
    if (a.op === 'neg') return (b.v % 2 ? neg : (t) => t)(pow(a.a, b))
    if (a.op === '^' && plain(a.b) && Number.isInteger(a.b.v)) return pow(a.a, number(a.b.v * b.v))
    if (a.name === 'sqrt' && b.v % 2 === 0) return pow(a.a, number(b.v / 2))
  }
  return { op: '^', a, b }
}
const call = (name, a) => (name === 'ln' && a.name === 'e' ? one : { op: 'f', name, a })

// A product is a sign, the factors above the line and the factors below it.
function factors(t) {
  if (t.op === 'neg') {
    const { sign, top, bottom } = factors(t.a)
    return { sign: -sign, top, bottom }
  }
  if (t.op !== '*' && t.op !== '/') return { sign: 1, top: [t], bottom: [] }
  const [a, b] = [factors(t.a), factors(t.b)],
    [up, down] = t.op === '*' ? [b.top, b.bottom] : [b.bottom, b.top]
  return {
    sign: a.sign * b.sign,
    top: [...a.top, ...up],
    bottom: [...a.bottom, ...down],
  }
}
// Numbers first, then letters that stand for numbers, then x and its powers
const rank = (t) =>
  plain(t) ? 0 : t.op === 'k' || t.op === 'num' ? 1 : t.op === 'x' || (t.op === '^' && t.a.op === 'x') ? 2 : 3
function join({ sign, top, bottom }) {
  // Equal bases come together: x · x² is x³, and x² / x is x.
  const powers = []
  for (const [list, way] of [
    [top, 1],
    [bottom, -1],
  ])
    for (const t of list) {
      let [base, n] =
        t.op === '^' && plain(t.b) ? [t.a, t.b] : t.name === 'sqrt' ? [t.a, number(1, 2)] : [t, one]
      // (x²)³ is x⁶.
      while (base.op === '^' && [base.b, n].every((n) => plain(n) && Number.isInteger(n.v)))
        [base, n] = [base.a, number(base.b.v * n.v)]
      const up = way > 0 ? n : neg(n),
        twin = !plain(base) && powers.find((p) => same(p.base, base))
      if (twin) twin.n = reckon(twin.n, up, '+')
      else powers.push({ base, n: up })
    }
  const loose = powers.filter(({ base }) => plain(base)),
    letters = powers.filter(({ base, n }) => !plain(base) && n.v),
    above = letters.filter(({ n }) => n.v > 0).map(({ base, n }) => pow(base, n)),
    below = letters.filter(({ n }) => n.v < 0).map(({ base, n }) => pow(base, neg(n)))
  let c = one
  for (const { base, n } of loose) {
    const whole = Number.isInteger(n.v) && Math.abs(n.v) < 20
    if (!whole)
      (n.v > 0 ? above : below).push({
        op: '^',
        a: base,
        b: n.v > 0 ? n : neg(n),
      })
    else for (let i = 0; i < Math.abs(n.v); i++) c = reckon(c, base, n.v > 0 ? '*' : '/')
  }
  if (plain(c, 0)) return zero
  if (c.v < 0) {
    c = neg(c)
    sign = -sign
  }
  // x/3 is nicer than (1/3)x, but 0.25x stays as it was typed.
  const [p, q] = c.dec ? [c, one] : (parts(c) ?? [c.v, 1]).map((n) => (n.op ? n : number(n))),
    row = (list) =>
      list
        .map((t, i) => [t, i])
        .sort(([a, i], [b, j]) => rank(a) - rank(b) || i - j)
        .map(([t]) => t)
        .reduce((a, b) => (a ? { op: '*', a, b } : b), null),
    over = row([...(plain(p, 1) ? [] : [p]), ...above]) ?? one,
    under = row([...(plain(q, 1) ? [] : [q]), ...below]),
    all = under
      ? plain(over) && plain(under)
        ? reckon(over, under, '/')
        : { op: '/', a: over, b: under }
      : over
  return sign < 0 ? neg(all) : all
}
const times = (a, b) => join(factors({ op: '*', a, b })),
  over = (a, b) => join(factors({ op: '/', a, b }))
// 2x·e^x and x·e^x are alike: together they are 3x·e^x. `way` is −1 to take b away.
function together(a, b, way) {
  const [p, q] = [a, b].map((t) => {
    const { sign, top, bottom } = factors(t),
      only = (which) => [top, bottom].map((list) => list.filter((u) => plain(u) === which)),
      [[up, down], [above, below]] = [true, false].map(only)
    return { c: join({ sign, top: up, bottom: down }), rest: join({ sign: 1, top: above, bottom: below }) }
  })
  return same(p.rest, q.rest) ? times(reckon(p.c, reckon(q.c, way, '*'), '+'), p.rest) : null
}

// ── Polynomials ─────────────────────────────────────────────────────────────
// The numbers before 1, x, x² and so on, when there is nothing else in the function
const highest = 9
export function polynomial(t) {
  const { op } = t
  if (plain(t)) return parts(t) && [t]
  if (op === 'x') return [zero, one]
  if (op === 'num' || op === 'k' || op === 'f') return null
  const a = polynomial(t.a)
  if (!a) return null
  if (op === 'neg') return a.map(neg)
  if (op === '^') {
    if (!plain(t.b) || !Number.isInteger(t.b.v) || t.b.v < 0 || t.b.v * (a.length - 1) > highest) return null
    return Array.from({ length: t.b.v }).reduce((all) => product(all, a), [one])
  }
  const b = polynomial(t.b)
  if (!b) return null
  if (op === '*') return a.length + b.length - 2 > highest ? null : product(a, b)
  if (op === '/') return b.length > 1 ? null : a.map((n) => reckon(n, b[0], '/'))
  return Array.from({ length: Math.max(a.length, b.length) }, (_, i) =>
    reckon(a[i] ?? zero, op === '+' ? (b[i] ?? zero) : neg(b[i] ?? zero), '+'),
  )
}
function product(a, b) {
  const all = Array.from({ length: a.length + b.length - 1 }, () => zero)
  a.forEach((n, i) => b.forEach((m, j) => (all[i + j] = reckon(all[i + j], reckon(n, m, '*'), '+'))))
  return all
}
// The highest power goes first, but 1 − x² is nicer than −x² + 1.
const ordered = (list) => {
  const all = list.map((n, i) => times(n, pow(X, number(i)))).filter((t) => !plain(t, 0)),
    turned = all.length === 2 && minus(all[1]) && !minus(all[0])
  if (!all.length) return zero
  return (turned ? all : all.reverse()).reduce((sum, t) =>
    minus(t) ? { op: '-', a: sum, b: neg(t) } : { op: '+', a: sum, b: t },
  )
}
// Without its brackets, a function can be shorter: 2x − 2 instead of 2(x − 1). But 10(2x + 1)⁴ stays.
const shorter = (a, b) => (b && write(b).length < write(a).length ? b : a)
export const tidy = (t) => {
  const list = polynomial(t)
  return list ? shorter(ordered(list), t) : t
}
// The same with whole numbers inside the bracket: (2x − 1)/4 and not x/2 − 1/4
const whole = (t, by = one) => {
  const list = polynomial(t)
  if (!list) return times(t, by)
  const bottom = list.map((n) => n.q ?? 1).reduce((a, b) => (a * b) / gcd(a, b)),
    c = number(list.findLast(({ v }) => v)?.v < 0 ? -1 : 1, bottom)
  return times(c, times(ordered(list.map((n) => reckon(n, c, '/'))), by))
}
// A number as somebody writes it: 0.5 stays a half, exactly
export const exactly = (n) => {
  const text = String(n),
    tail = /^-?\d+\.(\d{1,6})$/.exec(text)?.[1].length ?? 0
  return tail ? { ...number(Math.round(n * 10 ** tail), 10 ** tail), dec: true } : number(n)
}
// Has this part a height for every x? Only a part like that can be dropped when it cancels: 1/x − 1/x
// has no height at 0, and neither has x/x + 1.
const everywhere = ['sin', 'cos', 'exp', 'atan', 'abs', 'cbrt', 'step']
export const total = (t) =>
  ['num', 'x', 'k'].includes(t.op) ||
  (t.op === 'f'
    ? everywhere.includes(t.name) && total(t.a)
    : t.op === '/'
      ? plain(t.b) && t.b.v !== 0 && total(t.a)
      : t.op === '^'
        ? total(t.a) &&
          total(t.b) &&
          ((plain(t.b) && t.b.v > 0 && Number.isInteger(t.b.v)) || (t.a.op === 'num' && t.a.v > 0))
        : total(t.a) && (!t.b || total(t.b)))
// The same function with numbers in the place of a, b, c and k
export function settle(t, values) {
  const go = (t) => {
    if (t.op === 'k') return exactly(values[t.name] ?? 1)
    if (!t.a) return t
    const [a, b] = [go(t.a), t.b && go(t.b)],
      safe = !b || (total(a) && total(b)) || (plain(a) && plain(b))
    if (['+', '-'].includes(t.op) && safe) return (t.op === '+' ? add : less)(a, b)
    if (t.op === '*' && (plain(a, 0) || plain(b, 0)) && safe) return zero
    if (t.op === '*' && (plain(a, 1) || plain(b, 1))) return plain(a, 1) ? b : a
    return b ? { ...t, a, b } : { ...t, a }
  }
  return tidy(go(t))
}

// The function outer with every x replaced by the tree inner: outer(inner(x)). Nothing else changes, so
// the result is as tidy as the two trees were.
export const compose = (outer, inner) => {
  const go = (t) => (t.op === 'x' ? inner : t.a ? { ...t, a: go(t.a), ...(t.b && { b: go(t.b) }) } : t)
  return go(outer)
}
// g(x) = a·f(b(x − c)) + d, where a, b, c and d are trees. A point (p, f(p)) of f lands on
// (p ÷ b + c, a·f(p) + d).
export const moved = (f, a, b, c, d) => {
  const above = times(a, compose(f, times(b, less(X, c))))
  // The shift stays at the end, as in the lesson: −2 f(x) + 1, not 1 − 2 f(x).
  return plain(d, 0) ? above : { op: '+', a: above, b: d }
}

// ── Reading ─────────────────────────────────────────────────────────────────
// Letters that can stand for a number of your choice. Each one gets a slider.
export const constants = ['a', 'b', 'c', 'k'],
  most = 3
const work = {
    sin: Math.sin,
    cos: Math.cos,
    tan: Math.tan,
    sec: (x) => 1 / Math.cos(x),
    csc: (x) => 1 / Math.sin(x),
    cot: (x) => 1 / Math.tan(x),
    asin: Math.asin,
    acos: Math.acos,
    atan: Math.atan,
    exp: Math.exp,
    ln: Math.log,
    log: Math.log10,
    sqrt: Math.sqrt,
    cbrt: Math.cbrt,
    abs: Math.abs,
    // 0 up to here, and then 1
    step: (x) => (x < 0 ? 0 : x >= 0 ? 1 : NaN),
  },
  other = { arcsin: 'asin', arccos: 'acos', arctan: 'atan', root: 'sqrt' },
  names = [...Object.keys(other), ...Object.keys(work)].sort((a, b) => b.length - a.length),
  signs = {
    '−': '-',
    '–': '-',
    '×': '*',
    '·': '*',
    '÷': '/',
    ':': '/',
    '½': '(1/2)',
    '⅓': '(1/3)',
    '⅔': '(2/3)',
    '¼': '(1/4)',
    '¾': '(3/4)',
    '[': '(',
    ']': ')',
    π: ' pi ',
    '√': ' sqrt ',
  },
  // Small raised signs are a power: x² and 10⁻¹²
  small = '⁻⁰¹²³⁴⁵⁶⁷⁸⁹',
  lowered = (power) => '^' + [...power].map((c) => '-0123456789'[small.indexOf(c)]).join(''),
  digit = (part) => /^[\d.]/.test(part ?? ''),
  nice = (part) => ({ '-': '−', '*': '·' })[part] ?? part

export const superscript = (n) => [...String(n)].map((c) => small['-0123456789'.indexOf(c)]).join('')

// One letter more, less or different, or two that changed places
function alike(a, b) {
  if (Math.abs(a.length - b.length) > 1) return false
  let i = 0
  while (i < a.length && a[i] === b[i]) i++
  const swap = a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2)
  return (
    [
      [1, 1],
      [1, 0],
      [0, 1],
    ].some(([m, n]) => a.slice(i + m) === b.slice(i + n)) || swap
  )
}
// 'xsin' is x and sin, and 'ab' is a and b.
function letters(word) {
  const list = []
  for (let at = 0; at < word.length;) {
    const name = [...names, 'pi'].find((name) => word.startsWith(name, at)) ?? word[at]
    list.push(other[name] ?? name)
    at += name.length
  }
  const strange = list.find((name) => name.length < 2 && !'xe'.includes(name) && !constants.includes(name))
  if (!strange) return list
  const close = word.length > 1 && names.find((name) => alike(word, name))
  if (close) throw new Mistake(`What is ${word}? Did you mean ${close}(x)?`)
  if (word.length > 2) throw new Mistake(`What is ${word}? Use x, numbers and functions such as sin(x).`)
  throw new Mistake(
    strange === 'y'
      ? 'Use only x here. A function gives one y for every x.'
      : `What is ${strange}? For a number that you can change, use ${constants.slice(0, -1).join(', ')} or ${constants.at(-1)}.`,
  )
}

// Turn text into a tree. `used` are the letters that need a slider.
export function read(text) {
  // Word and some books have letters of their own for math, such as 𝑥.
  const usual = String(text).replace(/[\u{1D400}-\u{1D7FF}]/gu, (c) => c.normalize('NFKC'))
  let line = [
    ...usual
      .toLowerCase()
      .replaceAll('**', '^')
      .replace(/[⁻⁰¹²³⁴-⁹]+/g, lowered),
  ]
    .map((c) => signs[c] ?? c)
    .join('')
    .replace(/^\s*(?:[a-z]\s*\(\s*[a-z]\s*\)|y)\s*=/, '')
    .replace(/[\s.;,]+$/, '')
    // log_2 x and log_2(x) are log2(x).
    .replace(
      /log_\s*(\d+)\s*(?:([a-z])(?![a-z(])|(?=\())/g,
      (_, base, x) => 'log' + base + (x ? `(${x})` : ''),
    )
  if (!line.trim()) throw new Mistake('Type a function, such as x^2 or sin(x).')
  if (line.length > 80) throw new Mistake('That is too long. Up to 80 signs fit here.')
  if (line.includes('=')) throw new Mistake('Type only what stands behind f(x) =, for example x^2 − 3.')
  // In physics, functions often have a t, and the second function of a chain has a u.
  if (/(^|[^a-z])[tu]($|[^a-z])/.test(line) && !/(^|[^a-z])x($|[^a-z])/.test(line))
    line = line.replace(/(^|[^a-z])[tu](?![a-z])/g, '$1x')
  const list = []
  for (const [part] of line.matchAll(/\d+(?:[.,]\d+)?|[.,]\d+|[a-z]+|\S/gu))
    if (/^[a-z]/.test(part)) list.push(...letters(part))
    else if (/^[\d.,]/.test(part)) list.push(part.replace(',', '.'))
    else if ('+-*/^()|'.includes(part)) list.push(part)
    else throw new Mistake(`What does ${part} mean here?`)

  let at = 0,
    bars = 0
  const used = new Set(),
    is = (part) => list[at] === part,
    open = (part) =>
      part !== undefined && !'+-*/^)'.includes(part) && !(part === '|' && bars) && !/^[\d.]/.test(part)
  const missing = () =>
    new Mistake(
      list[at - 2] === undefined
        ? `Something is missing before ${nice(list[at - 1])}`
        : `Something is missing after ${nice(list[at - 2])}`,
    )
  function sum() {
    let all = term()
    while (is('+') || is('-')) {
      const op = list[at++]
      all = { op, a: all, b: term() }
    }
    return all
  }
  function term() {
    // −k·x is −(k·x).
    if (is('-')) {
      at++
      const a = term()
      return plain(a) ? neg(a) : { op: 'neg', a }
    }
    let all = signed()
    for (;;) {
      if (is('*') || is('/')) {
        const op = list[at++],
          b = signed()
        if (op === '/' && plain(b, 0)) throw new Mistake('Nothing can be divided by 0.')
        all = op === '/' && plain(all) && plain(b) ? reckon(all, b, '/') : { op, a: all, b }
      } else if (open(list[at])) all = { op: '*', a: all, b: raised() }
      else if (digit(list[at]))
        throw new Mistake(
          list[at - 1] === 'x' && /^[2-9]$/.test(list[at])
            ? `For x${superscript(list[at])}, type x^${list[at]}.`
            : `Put a sign before ${list[at]}. A number goes before its letter.`,
        )
      else return all
    }
  }
  function signed() {
    if (is('+')) {
      at++
      return signed()
    }
    if (!is('-')) return raised()
    at++
    const a = signed()
    return plain(a) ? neg(a) : { op: 'neg', a }
  }
  // 2^3^2 is 2^(3^2), and x^−2 needs no brackets.
  function raised() {
    const a = atom()
    if (!is('^')) return a
    at++
    const b = is('-') || is('+') ? signed() : raised(),
      small = b.op === '^' && plain(b.a) && plain(b.b) && Math.abs(b.a.v ** b.b.v) < 1e6
    return { op: '^', a, b: small ? pow(b.a, b.b) : b }
  }
  function closed(end, words) {
    const inside = sum()
    if (list[at++] !== end) throw new Mistake(words)
    return inside
  }
  function atom() {
    const part = list[at++]
    if (part === undefined) throw missing()
    if (digit(part)) {
      const [units, tail = ''] = part.split('.')
      if (units.length > 6 || tail.length > 6)
        throw new Mistake('That number is too long. Use up to six digits.')
      return tail ? { ...number(+(units + tail), 10 ** tail.length), dec: true } : number(+units)
    }
    if (part === '(') return closed(')', 'A bracket is still open.')
    if (part === '|') {
      bars++
      const a = closed('|', 'One | is still open.')
      bars--
      return { op: 'f', name: 'abs', a }
    }
    if (part === ')') throw new Mistake('One bracket is closed too early.')
    if (part === 'x') return X
    if (part === 'e') return e
    if (part === 'pi') return pi
    if (work[part]) return named(part)
    if (constants.includes(part)) {
      used.add(part)
      if (used.size > most)
        throw new Mistake(`Up to three letters fit here. You used ${[...used].join(', ')}.`)
      return { op: 'k', name: part }
    }
    throw missing()
  }
  function named(name) {
    // sin^2(x) means (sin x)².
    let n
    if (is('^') && name !== 'sqrt') {
      n = list[++at]
      if (n === '-')
        throw new Mistake(
          `For the inverse of ${name}, type arc${name}(x). For 1 over ${name}, type 1/${name}(x).`,
        )
      if (!/^[1-9]$/.test(n ?? '')) throw new Mistake(`Write the power after the brackets: ${name}(x)^2.`)
      at++
    }
    // log2(x) has the base 2. But sin2(x) could mean two things, and √2(x + 1) is a product.
    let a, base
    if (digit(list[at]) && list[at + 1] === '(' && !/^(sqrt|cbrt)$/.test(name)) {
      base = list[at++]
      if (name !== 'log' || !(base > 1) || !Number.isInteger(+base))
        throw new Mistake(`Do you mean ${name}(${base}x) or ${name}(x)^${base}?`)
    }
    if (is('(')) {
      at++
      const again = bars
      bars = 0
      a = closed(')', 'A bracket is still open.')
      bars = again
    } else if (is('|')) a = atom()
    else {
      // Without brackets, everything up to the next sign or function belongs to it: sin 2x.
      const simple = () => digit(list[at]) || ['x', 'e', 'pi', ...constants].includes(list[at])
      if (!simple()) throw new Mistake(`${name} needs something in brackets: ${name}(x).`)
      a = raised()
      while (simple() && !digit(list[at])) a = { op: '*', a, b: raised() }
    }
    const t = base && +base !== 10 ? over(call('ln', a), call('ln', number(+base))) : { op: 'f', name, a }
    return n ? { op: '^', a: t, b: number(+n) } : t
  }
  const tree = sum()
  if (at < list.length)
    throw new Mistake(is(')') ? 'One bracket is closed too early.' : `What does ${nice(list[at])} mean here?`)
  return { tree, used: constants.filter((name) => used.has(name)) }
}

// ── Working it out ──────────────────────────────────────────────────────────
// With an odd root, a negative number works as well: the cube root of −8 is −2. In x^x the power
// changes all the time, so that would leave nothing but single dots.
function raise(a, b) {
  if (a >= 0 || Number.isInteger(b)) return a ** b
  for (let q = 3; q < 100; q += 2) {
    const p = Math.round(b * q)
    if (Math.abs(b * q - p) < 1e-9 * q) return (p % 2 ? -1 : 1) * (-a) ** b
  }
  return NaN
}
// The result is an ordinary function of x. `values` tells what a, b, c and k are.
export function compile(tree, values = {}) {
  const go = (t) => {
    if (t.op === 'num') return () => t.v
    if (t.op === 'x') return (x) => x
    if (t.op === 'k') return () => values[t.name] ?? 1
    const a = go(t.a)
    if (t.op === 'neg') return (x) => -a(x)
    if (t.op === 'f') {
      const f = work[t.name]
      return (x) => f(a(x))
    }
    const b = go(t.b)
    if (t.op === '+') return (x) => a(x) + b(x)
    if (t.op === '-') return (x) => a(x) - b(x)
    if (t.op === '*') return (x) => a(x) * b(x)
    if (t.op === '/') return (x) => a(x) / b(x)
    return hasX(t.b) ? (x) => a(x) ** b(x) : (x) => raise(a(x), b(x))
  }
  return go(tree)
}
// The same, and how far off the result can be. A computer keeps about 16 digits: near 0, it takes
// 1 − cos(x) for 0. `off` is how far off x itself can be, and the result is [f(x), off]. Where the
// numbers get too large to say anything, such as for ∞ − ∞, `off` is Infinity.
export function careful(tree) {
  const digits = 2.3e-16,
    // What comes out when something a bit different goes in
    around = (f, y, a, off) => {
      const step = off && max(off, digits * abs(a))
      return max(abs(f(a + step) - y) || 0, abs(f(a - step) - y) || 0) + digits * abs(y)
    },
    // Nothing comes out of ∞ − ∞, and nothing of what came out of that.
    lost = (y, ...from) => Number.isNaN(y) && from.some((n) => abs(n) === Infinity),
    // The height of a wave, when nobody knows any more which part of it this is
    anywhere = { sin: 2, cos: 2, tan: Infinity, sec: Infinity, csc: Infinity, cot: Infinity }
  const go = (t) => {
    if (t.op === 'num') return () => [t.v, Number.isInteger(t.v) ? 0 : digits * abs(t.v)]
    if (t.op === 'x') return (x, off) => [x, off]
    const a = go(t.a)
    if (t.op === 'neg')
      return (x, off) => {
        const [u, p] = a(x, off)
        return [-u, p]
      }
    if (t.op === 'f') {
      const f = work[t.name]
      return (x, off) => {
        const [u, p] = a(x, off),
          y = f(u)
        return [y, lost(y, u, p) ? Infinity : (p > 1 && anywhere[t.name]) || around(f, y, u, p)]
      }
    }
    const b = go(t.b),
      both = {
        '+': (u, p, v, q) => [u + v, p + q],
        '-': (u, p, v, q) => [u - v, p + q],
        '*': (u, p, v, q) => [u * v, abs(u) * q + abs(v) * p + p * q],
        '/': (u, p, v, q) => [u / v, q >= abs(v) ? Infinity : (p + abs(u / v) * q) / (abs(v) - q)],
        '^': (u, p, v, q) => {
          // From 2⁵² on, every number of a computer is whole, so (−2)^v only looks like a function there.
          const f = hasX(t.b) ? (u, v) => (u < 0 && abs(v) >= 2 ** 52 ? NaN : u ** v) : raise,
            y = f(u, v)
          return [y, around((u) => f(u, v), y, u, p) + around((v) => f(u, v), y, v, q)]
        },
      }[t.op]
    // The same formula twice: wherever it has a height, the difference is exactly 0, however large.
    const twin = t.op === '-' && same(t.a, t.b)
    return (x, off) => {
      const [u, p] = a(x, off),
        [v, q] = b(x, off),
        [y, wrong] = both(u, p, v, q)
      if (twin && Number.isFinite(u)) return [0, 0]
      // 0 times ∞ is nothing to be sure about, either.
      const unknown = wrong + digits * abs(y)
      return [
        y,
        lost(y, u, v, p, q) || (u === 0 && v === 0 && t.op === '/') || (Number.isNaN(unknown) && y === y)
          ? Infinity
          : unknown,
      ]
    }
  }
  return go(tree)
}

// ── The slope ───────────────────────────────────────────────────────────────
export const derive = (t) => tidy(slope(t))
function slope(t) {
  if (!hasX(t)) return zero
  const { op, a, b } = t
  if (op === 'x') return one
  const u = slope(a)
  if (op === 'neg') return neg(u)
  if (op === '+') return add(u, slope(b))
  if (op === '-') return less(u, slope(b))
  if (op === '*') return add(times(u, b), times(a, slope(b)))
  if (op === '/') {
    if (!hasX(b)) return over(u, b)
    // The quotient rule for a / vⁿ
    const [v, n] =
        b.op === '^' && plain(b.b) ? [b.a, b.b] : b.name === 'sqrt' ? [b.a, number(1, 2)] : [b, one],
      top = less(times(u, v), times(times(n, a), slope(v)))
    return over(whole(top), pow(v, add(n, one)))
  }
  if (op === '^') {
    // The power rule and the chain rule
    if (!hasX(b)) return times(times(b, pow(a, less(b, one))), u)
    if (!hasX(a)) return times(times(t, call('ln', a)), slope(b))
    return times(t, add(times(slope(b), call('ln', a)), over(times(b, u), a)))
  }
  const f = (name) => call(name, a),
    square = pow(a, two)
  return {
    sin: () => times(f('cos'), u),
    cos: () => neg(times(f('sin'), u)),
    tan: () => times(pow(f('sec'), two), u),
    sec: () => times(times(f('sec'), f('tan')), u),
    csc: () => neg(times(times(f('csc'), f('cot')), u)),
    cot: () => neg(times(pow(f('csc'), two), u)),
    asin: () => over(u, call('sqrt', less(one, square))),
    acos: () => neg(over(u, call('sqrt', less(one, square)))),
    atan: () => over(u, add(one, square)),
    exp: () => times(t, u),
    ln: () => (a.name === 'abs' ? over(slope(a.a), a.a) : over(u, a)),
    log: () => over(u, times(a, call('ln', number(10)))),
    sqrt: () => over(u, times(two, t)),
    cbrt: () => over(u, times(number(3), pow(t, two))),
    abs: () => times(u, over(a, t)),
    step: () => zero,
  }[t.name]()
}

// ── The area as a formula ───────────────────────────────────────────────────
// m·x + n as [m, n], or null when u is no straight line
function straight(u) {
  if (!hasX(u)) return [zero, u]
  if (u.op === 'x') return [one, zero]
  if (u.op === 'f' || u.op === '^') return null
  const a = straight(u.a),
    b = u.b && straight(u.b)
  if (!a || b === null) return null
  if (u.op === 'neg') return a.map(neg)
  if (u.op === '+') return a.map((n, i) => add(n, b[i]))
  if (u.op === '-') return a.map((n, i) => less(n, b[i]))
  if (u.op === '*')
    return !hasX(u.a) ? b.map((n) => times(u.a, n)) : !hasX(u.b) ? a.map((n) => times(u.b, n)) : null
  return hasX(u.b) ? null : a.map((n) => over(n, u.b))
}
// The table of a textbook: functions of u whose slope is sin(u), cos(u) and so on
const lnAbs = (u) => call('ln', call('abs', u)),
  root = (u) => call('sqrt', u),
  book = {
    sin: (u) => neg(call('cos', u)),
    cos: (u) => call('sin', u),
    tan: (u) => neg(lnAbs(call('cos', u))),
    cot: (u) => lnAbs(call('sin', u)),
    sec: (u) => lnAbs(add(call('sec', u), call('tan', u))),
    csc: (u) => neg(lnAbs(add(call('csc', u), call('cot', u)))),
    exp: (u) => call('exp', u),
    ln: (u) => less(times(u, call('ln', u)), u),
    log: (u) => less(times(u, call('log', u)), over(u, call('ln', number(10)))),
    abs: (u) => over(times(u, call('abs', u)), two),
    step: (u) => times(u, call('step', u)),
    sqrt: (u) => times(number(2, 3), pow(u, number(3, 2))),
    cbrt: (u) => times(number(3, 4), pow(u, number(4, 3))),
    asin: (u) => add(times(u, call('asin', u)), root(less(one, pow(u, two)))),
    acos: (u) => less(times(u, call('acos', u)), root(less(one, pow(u, two)))),
    atan: (u) => less(times(u, call('atan', u)), over(call('ln', add(one, pow(u, two))), two)),
  },
  // The squares have a table of their own.
  squares = {
    sin: (u) => less(over(u, two), over(times(call('sin', u), call('cos', u)), two)),
    cos: (u) => add(over(u, two), over(times(call('sin', u), call('cos', u)), two)),
    tan: (u) => less(call('tan', u), u),
    sec: (u) => call('tan', u),
    csc: (u) => neg(call('cot', u)),
  },
  // u to a fixed power
  power = (u, n) => (plain(n, -1) ? lnAbs(u) : over(pow(u, add(n, one)), add(n, one)))

// A function whose slope is t. Many functions have no such formula, and for others this page does
// not find it. Then the result is null, and only the number is left. A step can lead to another
// area, but not to more than a few.
export function integrate(t, steps = 4) {
  const list = polynomial(t)
  if (list) return shorter(grown(list), chain(t))
  if (!hasX(t)) return times(t, X)
  const { op, a, b } = t
  if (op === '+' || op === '-') {
    const [A, B] = [integrate(a, steps), integrate(b, steps)]
    return A && B && (op === '+' ? add : less)(A, B)
  }
  // Numbers and letters wait outside.
  const { sign, top, bottom } = factors(t),
    [still, moving] = [(u) => !hasX(u), hasX].map((which) => [top.filter(which), bottom.filter(which)]),
    c = join({ sign, top: still[0], bottom: still[1] })
  if (!plain(c, 1)) {
    const A = integrate(join({ sign: 1, top: moving[0], bottom: moving[1] }), steps)
    return A && scaled(c, A)
  }
  return chain(t) ?? fraction(t) ?? arc(t) ?? waves(t) ?? (steps ? byParts(t, steps - 1) : null)
}
// c times a sum, one part after the other
const scaled = (c, t) =>
  t.op === '+' || t.op === '-' ? (t.op === '+' ? add : less)(scaled(c, t.a), scaled(c, t.b)) : times(c, t)
const grown = (list) => ordered([zero, ...list.map((n, i) => reckon(n, number(i + 1), '/'))])

// The chain rule backwards. If t is c · h(u) · u′, and the slope of H is h, then it is c · H(u).
function chain(t) {
  // Equal factors come together first, also the ones from inside a bracket.
  const merged = (t) => join(factors(t)),
    { sign, top, bottom } = factors(merged(merged(t))),
    list = [...top.map((part) => [part, 1]), ...bottom.map((part) => [part, -1])]
  for (const [part, way] of list) {
    const others = (all) => all.filter((other) => other !== part),
      rest = join({ sign, top: others(top), bottom: others(bottom) })
    for (const [u, H] of insides(part, way)) {
      const c = hasX(u) && ratio(rest, derive(u))
      if (c) return scaled(c, H)
    }
    // sec(x) tan(x) is the slope of sec(x).
    const c = hasX(part) && ratio(t, derive(part))
    if (c) return times(c, part)
  }
  return null
}
// All ways to see one factor as h(u), each with its u and its H
function insides(t, way) {
  const { op, name, a, b } = t,
    list = [[t, power(t, number(way))]],
    up = (u) => (way > 0 ? u : neg(u))
  if (op === '^' && !hasX(b)) list.unshift([a, power(a, up(b))])
  if (op === '^' && !hasX(a)) list.unshift([b, over(pow(a, up(b)), times(number(way), call('ln', a)))])
  if (name === 'sqrt') list.unshift([a, power(a, number(way, 2))])
  if (name === 'exp') list.unshift([a, times(number(way), call('exp', up(a)))])
  else if (way > 0 && book[name]) list.unshift([a, book[name](a)])
  if (way > 0 && op === '^' && plain(b, 2) && squares[a.name]) list.unshift([a.a, squares[a.name](a.a)])
  return list
}
// a over b, but only if there is no x left in it
function ratio(a, b) {
  if (plain(b, 0)) return null
  const c = over(a, b)
  if (!hasX(c)) return c
  // 4x + 2 is twice 2x + 1, even if it does not look like that.
  const [p, q] = [a, b].map((t) => trim(polynomial(t) ?? []))
  if (!p.length || p.length !== q.length) return null
  const n = reckon(p.at(-1), q.at(-1), '/')
  return p.every((m, i) => m.v === reckon(q[i], n, '*').v) ? n : null
}
const trim = (list) => list.slice(0, list.findLastIndex(({ v }) => v) + 1)

// One polynomial over another one: a long division, and then the table for what is left
function fraction(t) {
  const { sign, top, bottom } = factors(t),
    [P, Q] = [top, bottom].map((list) => trim(polynomial(list.reduce(times, one)) ?? []))
  if (!P.length || Q.length < 2 || Q.length > 3) return null
  const divided = [zero]
  let rest = P
  while (rest.length >= Q.length) {
    const n = reckon(rest.at(-1), Q.at(-1), '/'),
      up = rest.length - Q.length
    divided[up] = n
    rest = trim(rest.slice(0, -1).map((m, i) => reckon(m, neg(reckon(Q[i - up] ?? zero, n, '*')), '+')))
  }
  const left = leftOver(rest, Q),
    all = grown(Array.from(divided, (n) => n ?? zero))
  return left && (sign < 0 ? neg(add(all, left)) : add(all, left))
}
// (m·x + n) over p·x² + q·x + r, or over q·x + r
function leftOver([n = zero, m = zero], [r, q, p]) {
  if (!p) return times(over(n, q), lnAbs(ordered([r, q])))
  const plus = (a, b) => reckon(a, b, '+'),
    by = (a, b) => reckon(a, b, '*'),
    // m·x + n is c times the slope of the lower part, and `more` is left.
    c = reckon(m, by(two, p), '/'),
    more = plus(n, neg(by(c, q))),
    logs = times(c, lnAbs(ordered([r, q, p]))),
    [place, d] = square([r, q, p])
  // The lower part is p · place².
  if (!d.v) return less(times(times(two, c), lnAbs(place)), over(more, times(p, place)))
  if (d.v > 0) return add(logs, times(over(more, times(p, side(d))), call('atan', over(place, side(d)))))
  const wide = side(neg(d))
  if (!plain(wide)) return null
  // It is 0 at two places, and each one has its own logarithm.
  return [wide, neg(wide)].reduce((all, way) => {
    const x = plus(way, neg(reckon(q, by(two, p), '/')))
    return add(all, times(reckon(plus(by(m, x), n), by(by(two, p), way), '/'), lnAbs(less(X, x))))
  }, zero)
}
// p·x² + q·x + r is p · ((x + h)² + d). The result has x + h and d.
function square([r, q, p]) {
  const h = reckon(q, reckon(two, p, '*'), '/')
  return [ordered([h, one]), reckon(reckon(r, p, '/'), neg(reckon(h, h, '*')), '+')]
}
// The square root of a number, as a fraction if there is one
function side(n) {
  const [top, bottom] = (parts(n) ?? [n.v, 1]).map(Math.sqrt)
  return Number.isInteger(top) && Number.isInteger(bottom) ? number(top, bottom) : root(n)
}
// 1 over the root of p·x² + q·x + r, when the parabola opens down
function arc(t) {
  const { sign, top, bottom } = factors(t),
    [u] = bottom,
    list = bottom.length === 1 && (u.name === 'sqrt' || (u.op === '^' && plain(u.b, 0.5))) && polynomial(u.a)
  if (!list || list.length !== 3 || !(list[2].v < 0) || top.some(hasX)) return null
  const [place, d] = square(list),
    A = over(call('asin', over(place, side(neg(d)))), side(neg(list[2])))
  return d.v < 0 ? times(number(sign), A) : null
}

// e^u and 2^u with a straight line u grow by a fixed share all the time. This is the share.
function growth(t) {
  const [u, by] = t.name === 'exp' ? [t.a, one] : t.op === '^' && !hasX(t.a) ? [t.b, call('ln', t.a)] : [],
    line = u && straight(u)
  return line ? times(line[0], by) : null
}
// A polynomial times e^u, sin(u) or cos(u), and e^u times sin(v) or cos(v). Here, u and v are
// straight lines. This is the product rule backwards, as often as it takes.
function waves(t) {
  const { sign, top, bottom } = factors(t),
    hard = top.filter((u) => !polynomial(u)),
    P = polynomial(top.filter((u) => polynomial(u)).reduce(times, number(sign))),
    [g, other] = hard.toSorted((a, b) => !!growth(b) - !!growth(a))
  if (bottom.length || !g || hard.length > 2) return null
  const share = growth(g),
    wave = (t) => (/^(sin|cos)$/.test(t.name) ? straight(t.a)?.[0] : null)
  if (other) {
    const m = P.length < 2 && wave(other)
    if (!share || !m) return null
    const [s, k] = ['sin', 'cos'].map((name) => call(name, other.a)),
      both = other.name === 'sin' ? less(times(share, s), times(m, k)) : add(times(share, k), times(m, s))
    return times(P[0], over(times(g, both), add(pow(share, two), pow(m, two))))
  }
  const m = share ?? wave(g)
  if (!m) return null
  // P, its slope, the slope of that one, and so on, each one divided by m once more
  const list = []
  for (let row = P; row.length; row = row.slice(1).map((n, i) => reckon(n, number(i + 1), '*')))
    list.push(over(ordered(row), pow(m, number(list.length + 1))))
  // The sum of them with these signs, times a function
  const part = (signs, t) =>
    whole(
      list.reduce((all, u, i) => add(all, times(number(signs[i % 4]), u)), zero),
      t,
    )
  if (share) return part([1, -1, 1, -1], g)
  const [s, k] = ['sin', 'cos'].map((name) => call(name, g.a))
  return g.name === 'sin'
    ? add(part([0, 1, 0, -1], s), part([-1, 0, 1, 0], k))
    : add(part([1, 0, -1, 0], s), part([0, 1, 0, -1], k))
}
// The product rule backwards, once: a logarithm or an arcus function goes, and its slope comes. A
// product with a sum in it becomes two areas.
function byParts(t, steps) {
  const { sign, top, bottom } = factors(t),
    without = (i) => join({ sign, top: top.toSpliced(i, 1), bottom }),
    i = top.findIndex(({ name }) => /^(ln|log|asin|acos|atan)$/.test(name)),
    j = top.findIndex(({ op }) => op === '+' || op === '-')
  if (i >= 0) {
    const A = integrate(without(i), steps),
      B = A && integrate(times(A, derive(top[i])), steps)
    return B && less(times(A, top[i]), B)
  }
  if (j < 0) return null
  const { op, a, b } = top[j],
    [A, B] = [a, b].map((u) => integrate(times(u, without(j)), steps))
  return A && B && (op === '+' ? add : less)(A, B)
}

// ── Writing ─────────────────────────────────────────────────────────────────
const titles = { asin: 'arcsin', acos: 'arccos', atan: 'arctan' },
  // How tightly the parts hold together. A looser part needs brackets inside a tighter one.
  holds = (t) =>
    t.op === 'num'
      ? t.v < 0 || (t.q && !t.dec)
        ? 2
        : 5
      : ({ '+': 1, '-': 1, neg: 1.5, '*': 2, '/': 2, '^': 4 }[t.op] ?? 5),
  figure = (t) => {
    if (t.name) return t.name
    const size = t.q && !t.dec ? `${Math.abs(t.p)}/${t.q}` : String(+Math.abs(t.v).toPrecision(10))
    return (t.v < 0 ? '−' : '') + size
  }
export function write(t) {
  const part = (u, least) => (holds(u) < least ? `(${write(u)})` : write(u))
  if (t.op === 'num') return figure(t)
  if (t.op === 'x') return 'x'
  if (t.op === 'k') return t.name
  if (t.op === 'neg') return '−' + part(t.a, 2)
  if (t.op === '+' || t.op === '-') {
    const b = part(t.b, 1.1)
    // x² + −2x is x² − 2x.
    if (b[0] === '−') return write(t.a) + (t.op === '+' ? ' − ' + b.slice(1) : ` − (${b})`)
    return write(t.a) + (t.op === '+' ? ' + ' : ' − ') + b
  }
  if (t.op === '/') return part(t.a, 2) + '/' + part(t.b, 2.1)
  if (t.op === '*') {
    const [a, b] = [part(t.a, 2), part(t.b, 2.1)],
      word = /^[a-z]{2}/.test(b)
    // Two letters are no word: a·b and x·e^x, but 2ax.
    if (/[abcekx]$/.test(a) && /^[abcek](?![a-z])/.test(b)) return a + '·' + b
    // 2x and 3 sin(x), but 2 · 3 and x/2 · x and √x · x
    if (/^\d/.test(b) || /√(?:\d+|[a-zπ])$/.test(a) || /\/[^()]*$/.test(a)) return a + ' · ' + b
    return (
      a + (word || (/[a-z)|]$/.test(a) && /^[|√]/.test(b)) || /[a-z]{2,}[²-⁹]?\(.*\)$/.test(a) ? ' ' : '') + b
    )
  }
  if (t.op === '^') {
    const { v } = t.b,
      n = plain(t.b) && Number.isInteger(v) && v > 1 && v < 100 && superscript(v)
    if (n && t.a.op === 'f' && !['sqrt', 'abs', 'cbrt'].includes(t.a.name))
      return `${titles[t.a.name] ?? t.a.name}${n}(${write(t.a.a)})`
    // The root of x³ is not the same as the root of x, three times.
    const low = t.a.name === 'sqrt' ? `(${write(t.a)})` : part(t.a, 5)
    if (n) return low + n
    if (t.b.p === 1 && t.b.q === 2 && !t.b.dec) return write(call('sqrt', t.a))
    const top = write(t.b)
    return low + '^' + (/^(?:\d+|[a-zπ])$/.test(top) ? top : `(${top})`)
  }
  const inside = write(t.a)
  if (t.name === 'ln' && /^\|[^|]*\|$/.test(inside)) return 'ln' + inside
  if (t.name === 'sqrt') return '√' + (/^(?:\d+|[a-zπ])$/.test(inside) ? inside : `(${inside})`)
  if (t.name === 'abs' && !inside.includes('|')) return `|${inside}|`
  return `${titles[t.name] ?? t.name}(${inside})`
}
// The same function for SymPy
export function python(t) {
  const part = (u, least) => (holds(u) < least ? `(${python(u)})` : python(u))
  if (t.op === 'num')
    return t.name
      ? { e: 'sp.E', π: 'sp.pi' }[t.name]
      : t.q && !t.dec
        ? `sp.Rational(${t.p}, ${t.q})`
        : String(t.v)
  if (t.op === 'x') return 'x'
  if (t.op === 'k') return t.name
  if (t.op === 'neg') return '-' + part(t.a, 2)
  if (t.op === '^') {
    if (t.a.name === 'e') return `sp.exp(${python(t.b)})`
    // SymPy has complex numbers. The real root of a negative number needs its own name.
    const { p, q } = t.b
    if (q % 2 && hasX(t.a))
      return `sp.real_root(${python(t.a)}, ${q})` + (p === 1 ? '' : `**${p < 0 ? `(${p})` : p}`)
    return part(t.a, 5) + '**' + part(t.b, 5)
  }
  if (t.op !== 'f') {
    const sign = { '+': ' + ', '-': ' - ', '*': '*', '/': '/' }[t.op],
      least = { '+': 1, '-': 1.1, '*': 2, '/': 2 }[t.op]
    return part(t.a, Math.floor(least)) + sign + part(t.b, least < 2 ? 1.1 : 2.1)
  }
  const inside = python(t.a)
  if (t.name === 'cbrt') return `sp.real_root(${inside}, 3)`
  if (t.name === 'log') return `sp.log(${inside}, 10)`
  if (t.name === 'step') return `sp.Heaviside(${inside}, 1)`
  return `sp.${{ abs: 'Abs', ln: 'log' }[t.name] ?? t.name}(${inside})`
}
