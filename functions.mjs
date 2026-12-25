// Functions of x: read what people type, work it out for any x, and find its slope and its
// area as formulas. A function is a tree. For 2x + 1 that is a sum of a product and a number.
import { Mistake } from './equations.mjs'

export { Mistake }

// ── Trees ───────────────────────────────────────────────────────────────────
// A number can be a fraction, so that the slope of x^(1/3) has x^(−2/3) in it and nothing with
// 0.6667. `dec` remembers that somebody typed it with a point.
const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a))
export const number = (top, bottom = 1) => {
  if (!Number.isSafeInteger(top) || !Number.isSafeInteger(bottom) || !bottom)
    return { op: 'num', v: top / bottom }
  const shared = (gcd(top, bottom) || 1) * (bottom < 0 ? -1 : 1),
    [p, q] = [top / shared, bottom / shared]
  return q === 1 ? { op: 'num', v: p } : { op: 'num', v: p / q, p, q }
}
export const X = { op: 'x' }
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
function reckon(a, b, op) {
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
const neg = (a) => (plain(a) ? reckon(a, number(-1), '*') : a.op === 'neg' ? a.a : { op: 'neg', a }),
  add = (a, b) =>
    plain(a, 0)
      ? b
      : plain(b, 0)
        ? a
        : plain(a) && plain(b)
          ? reckon(a, b, '+')
          : b.op === 'neg'
            ? less(a, b.a)
            : { op: '+', a, b },
  less = (a, b) =>
    plain(b, 0)
      ? a
      : plain(a, 0)
        ? neg(b)
        : plain(a) && plain(b)
          ? reckon(a, neg(b), '+')
          : b.op === 'neg'
            ? add(a, b.a)
            : { op: '-', a, b },
  pow = (a, b) =>
    plain(b, 0)
      ? one
      : plain(b, 1)
        ? a
        : plain(a) && plain(b) && Number.isInteger(b.v) && b.v > 0
          ? number(a.v ** b.v)
          : // (x²)² is x⁴.
            a.op === '^' && [a.b, b].every((n) => plain(n) && Number.isInteger(n.v))
            ? pow(a.a, number(a.b.v * b.v))
            : { op: '^', a, b },
  call = (name, a) => (name === 'ln' && a.name === 'e' ? one : { op: 'f', name, a })

// A product is a sign, the factors above the line and the factors below it.
function factors(t) {
  if (t.op === 'neg') {
    const { sign, top, bottom } = factors(t.a)
    return { sign: -sign, top, bottom }
  }
  if (t.op !== '*' && t.op !== '/') return { sign: 1, top: [t], bottom: [] }
  const [a, b] = [factors(t.a), factors(t.b)],
    [up, down] = t.op === '*' ? [b.top, b.bottom] : [b.bottom, b.top]
  return { sign: a.sign * b.sign, top: [...a.top, ...up], bottom: [...a.bottom, ...down] }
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
      let [base, n] = t.op === '^' && plain(t.b) ? [t.a, t.b] : [t, one]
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
    if (!whole) (n.v > 0 ? above : below).push({ op: '^', a: base, b: n.v > 0 ? n : neg(n) })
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
// The highest power goes first.
const ordered = (list) => list.reduceRight((all, n, i) => add(all, times(n, pow(X, number(i)))), zero)
const tidy = (t) => {
  const list = polynomial(t)
  return list ? ordered(list) : t
}
// A number as somebody writes it: 0.5 stays a half, exactly
export const exactly = (n) => {
  const text = String(n),
    tail = /^-?\d+\.(\d{1,6})$/.exec(text)?.[1].length ?? 0
  return tail ? { ...number(Math.round(n * 10 ** tail), 10 ** tail), dec: true } : number(n)
}
// The same function with numbers in the place of a, b, c and k
export function settle(t, values) {
  const go = (t) => {
    if (t.op === 'k') return exactly(values[t.name] ?? 1)
    if (!t.a) return t
    const [a, b] = [go(t.a), t.b && go(t.b)]
    if (t.op === '+') return add(a, b)
    if (t.op === '-') return less(a, b)
    if (t.op === '*' && (plain(a, 0) || plain(b, 0))) return zero
    if (t.op === '*' && (plain(a, 1) || plain(b, 1))) return plain(a, 1) ? b : a
    return b ? { ...t, a, b } : { ...t, a }
  }
  return tidy(go(t))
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
    '²': '^2',
    '³': '^3',
    '⁴': '^4',
    '⁵': '^5',
    '⁶': '^6',
    '⁷': '^7',
    '⁸': '^8',
    '⁹': '^9',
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
  digit = (part) => /^[\d.]/.test(part ?? ''),
  nice = (part) => ({ '-': '−', '*': '·' })[part] ?? part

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
  let line = [...String(text).toLowerCase().replaceAll('**', '^')]
    .map((c) => signs[c] ?? c)
    .join('')
    .replace(/^\s*(?:[a-z]\s*\(\s*[a-z]\s*\)|y)\s*=/, '')
    .replace(/[\s.;,]+$/, '')
  if (!line.trim()) throw new Mistake('Type a function, such as x^2 or sin(x).')
  if (line.length > 80) throw new Mistake('That is too long. Up to 80 signs fit here.')
  if (line.includes('=')) throw new Mistake('Type only what stands behind f(x) =, for example x^2 − 3.')
  // In physics, functions often have a t.
  if (/(^|[^a-z])t($|[^a-z])/.test(line) && !/(^|[^a-z])x($|[^a-z])/.test(line))
    line = line.replace(/(^|[^a-z])t(?![a-z])/g, '$1x')
  const list = []
  for (const [part] of line.matchAll(/\d+(?:[.,]\d+)?|[.,]\d+|[a-z]+|\S/g))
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
            ? `For ${'x' + small[list[at]]}, type x^${list[at]}.`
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
          `For the inverse of ${name}, type a${name}(x). For 1 over ${name}, type 1/${name}(x).`,
        )
      if (!/^[1-9]$/.test(n ?? '')) throw new Mistake(`Write the power after the brackets: ${name}(x)^2.`)
      at++
    }
    let a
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
    const t = { op: 'f', name, a }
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
  if (op === '/') return hasX(b) ? over(less(times(u, b), times(a, slope(b))), pow(b, two)) : over(u, b)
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
// A small table like the one in a textbook. Many functions have no such formula, and for others
// this page does not know it. Then the result is null, and only the number is left.
export function integrate(t) {
  const list = polynomial(t)
  if (list) return ordered([zero, ...list.map((n, i) => reckon(n, number(i + 1), '/'))])
  if (!hasX(t)) return times(t, X)
  const { op, a, b } = t,
    log = (u) => call('ln', call('abs', u))
  if (op === 'x') return over(pow(X, two), two)
  if (op === 'neg') {
    const A = integrate(a)
    return A && neg(A)
  }
  if (op === '+' || op === '-') {
    const [A, B] = [integrate(a), integrate(b)]
    return A && B && (op === '+' ? add : less)(A, B)
  }
  if (op === '*') {
    const [n, u] = hasX(a) ? [b, a] : [a, b],
      A = !hasX(n) && integrate(u)
    return A ? times(n, A) : null
  }
  if (op === '/') {
    if (!hasX(b)) {
      const A = integrate(a)
      return A && over(A, b)
    }
    if (hasX(a)) return null
    if (b.op === '^' && !hasX(b.b)) {
      const A = integrate(pow(b.a, neg(b.b)))
      return A && times(a, A)
    }
    if (b.op === 'f' && b.name === 'sqrt') {
      const A = integrate(pow(b.a, number(-1, 2)))
      return A && times(a, A)
    }
    const line = straight(b)
    if (line) return times(a, over(log(b), line[0]))
    // 1/(1 + x²)
    const [n, q] = plain(b.a, 1) ? [b.a, b.b] : [b.b, b.a]
    return b.op === '+' && plain(n, 1) && q.op === '^' && plain(q.b, 2) && q.a.op === 'x'
      ? times(a, call('atan', X))
      : null
  }
  if (op === '^') {
    const line = straight(a),
      up = straight(b)
    if (!hasX(b) && line)
      return plain(b, -1) ? over(log(a), line[0]) : over(pow(a, add(b, one)), times(add(b, one), line[0]))
    if (!hasX(a) && up && !plain(a, 1)) return over(t, times(up[0], call('ln', a)))
    if (a.op !== 'f' || !plain(b, 2)) return null
    // sin², cos² and sec²
    const inside = straight(a.a)
    if (!inside) return null
    if (a.name === 'sec') return over(call('tan', a.a), inside[0])
    if (a.name !== 'sin' && a.name !== 'cos') return null
    const wave = over(times(call('sin', a.a), call('cos', a.a)), times(two, inside[0]))
    return (a.name === 'sin' ? less : add)(over(X, two), wave)
  }
  const line = straight(a)
  if (!line) return null
  const A = {
    sin: () => neg(call('cos', a)),
    cos: () => call('sin', a),
    tan: () => neg(log(call('cos', a))),
    exp: () => t,
    ln: () => less(times(a, t), a),
    abs: () => over(times(a, t), two),
    step: () => times(a, t),
    sqrt: () => times(number(2, 3), pow(a, number(3, 2))),
    cbrt: () => times(number(3, 4), pow(a, number(4, 3))),
    atan: () => less(times(a, t), over(call('ln', add(one, pow(a, two))), two)),
  }[t.name]?.()
  return A ? over(A, line[0]) : null
}

// ── Writing ─────────────────────────────────────────────────────────────────
const small = { 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' },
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
    // 2x and 3 sin(x), but 2 · 3 and x/2 · x and √x · x
    if (/^\d/.test(b) || /√(?:\d+|[a-zπ])$/.test(a) || /\/[^()]*$/.test(a)) return a + ' · ' + b
    return (
      a + (word || (/[a-z)|]$/.test(a) && /^[|√]/.test(b)) || /[a-z]{2,}[²-⁹]?\(.*\)$/.test(a) ? ' ' : '') + b
    )
  }
  if (t.op === '^') {
    const n = plain(t.b) && small[t.b.v]
    if (n && t.a.op === 'f' && !['sqrt', 'abs', 'cbrt'].includes(t.a.name))
      return `${t.a.name}${n}(${write(t.a.a)})`
    // The root of x³ is not the same as the root of x, three times.
    const low = t.a.name === 'sqrt' ? `(${write(t.a)})` : part(t.a, 5)
    if (n) return low + n
    const top = write(t.b)
    return low + '^' + (/^(?:\d+|[a-zπ])$/.test(top) ? top : `(${top})`)
  }
  const inside = write(t.a)
  if (t.name === 'ln' && /^\|[^|]*\|$/.test(inside)) return 'ln' + inside
  if (t.name === 'sqrt') return '√' + (/^(?:\d+|[a-zπ])$/.test(inside) ? inside : `(${inside})`)
  if (t.name === 'abs' && !inside.includes('|')) return `|${inside}|`
  return `${t.name}(${inside})`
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
