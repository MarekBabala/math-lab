// The exact side of the limit solver: fractions, constants such as 2√3π/5, trees that are built
// by hand, and polynomials. Nothing here is ever rounded. What is too big or too strange to be exact
// stops the solution with a `Cannot`, and the page then says so.
import { compile, number, polynomial, write } from './functions.mjs'
import { Fraction, gcd } from './equations.mjs'

export class Cannot extends Error {}

// ── Fractions ───────────────────────────────────────────────────────────────
// Whole numbers are BigInt, so a fraction is never off, and the tree of a number needs a safe one.
const { abs, PI, E } = Math,
  big = BigInt(Number.MAX_SAFE_INTEGER)
export const frac = (p, d = 1) => new Fraction(p, d),
  sign = (f) => (f.zero ? 0 : f.negative ? -1 : 1),
  opp = (f) => frac(0).minus(f),
  whole = (f) => f.bottom === 1n,
  power = (f, n) => {
    let all = frac(1)
    for (let i = 0; i < abs(n); i++) all = all.times(f)
    return n < 0 ? frac(1).over(all) : all
  },
  // The fraction in a tree, or null for π, e and numbers that are not exact
  qOf = (t) =>
    t.op === 'num' && !t.name
      ? t.q
        ? frac(t.p, t.q)
        : Number.isInteger(t.v) && abs(t.v) < 2 ** 53
          ? frac(t.v)
          : null
      : null,
  asNum = (f) => {
    if (f.top > big || f.top < -big || f.bottom > big) throw new Cannot('big')
    return number(Number(f.top), Number(f.bottom))
  },
  int = (n) => asNum(frac(n))

// ── Trees ───────────────────────────────────────────────────────────────────
// The same trees as in functions.mjs, built with a few short names.
export const X = { op: 'x' },
  EE = { op: 'num', v: E, name: 'e' },
  PP = { op: 'num', v: PI, name: 'π' },
  [Z, ONE, TWO] = [0, 1, 2].map((n) => number(n)),
  num = (p, d = 1) => number(p, d),
  isNum = (t) => t.op === 'num' && !t.name,
  isZero = (t) => isNum(t) && t.v === 0,
  isOne = (t) => isNum(t) && t.v === 1,
  mk = (op) => (a, b) => ({ op, a, b }),
  [add, sub, mul, div, pow] = ['+', '-', '*', '/', '^'].map(mk),
  fn = (name, a) => ({ op: 'f', name, a }),
  neg = (a) => (isNum(a) ? asNum(opp(qOf(a))) : a.op === 'neg' ? a.a : { op: 'neg', a }),
  isNeg = (t) => t.op === 'neg' || (isNum(t) && t.v < 0),
  // A list of [way, term] with way 1 or −1 is a chain of terms: a − b + c
  sum = (list) =>
    list.reduce((all, [way, t]) => {
      const s = way < 0 ? neg(t) : t
      return !all ? s : isNeg(s) ? sub(all, neg(s)) : add(all, s)
    }, null) ?? Z,
  // A product of a list of factors, a left-leaning chain
  prod = (list) => list.reduce((a, b) => (a ? mul(a, b) : b), null) ?? ONE,
  words = (t) =>
    t.op === 'text'
      ? t.text
      : t.op === 'range'
        ? `${words(t.lo)} ≤ ${words(t.a)} ≤ ${words(t.hi)}`
        : // 1e^1 looks like a number with an exponent of ten. People write ∛, and not cbrt.
          write(t)
            .replace(/(\d)(e(?:\^|\b))/g, '$1 · $2')
            .replaceAll('cbrt(', '∛('),
  value = (t) => compile(t)(0)

// ── Constants ───────────────────────────────────────────────────────────────
// A constant is a list of terms c · √r · π^i · e^j · (other things)^k. Like terms are added, so
// 2√2 + √2 is 3√2 and √2 · √2 is 2. What is too strange, such as sin(1), is kept as it is and only
// counted: an `atom`, with a name of its own. So the value of a limit comes out as a short exact text.
const atoms = new Map(),
  atom = (name, tree, more) => {
    atoms.set(name, { tree, ...more })
    return [{ c: frac(1), r: 1n, f: { [name]: 1 } }]
  },
  unit = (c) => (sign(c) ? [{ c, r: 1n, f: {} }] : []),
  root = (n) => [{ c: frac(1), r: BigInt(n), f: {} }],
  names = (f) => Object.keys(f),
  termKey = (t) =>
    t.r +
    '|' +
    names(t.f)
      .sort()
      .map((k) => k + '^' + t.f[k])
      .join('*'),
  // n = g² · r, and r has no square in it
  squareFree = (n) => {
    let [g, r] = [1n, n]
    for (let p = 2n; p * p <= r && p < 100000n; p++) while (r % (p * p) === 0n) [r, g] = [r / (p * p), g * p]
    return [g, r]
  },
  plus = (A, B) => {
    const all = new Map()
    for (const t of [...A, ...B]) {
      const k = termKey(t),
        old = all.get(k)
      all.set(k, old ? { ...old, c: old.c.plus(t.c) } : t)
    }
    return [...all.values()].filter((t) => sign(t.c))
  },
  times = (A, B) =>
    plus(
      A.flatMap((s) =>
        B.map((t) => {
          const f = { ...s.f },
            [g, r] = squareFree(s.r * t.r)
          for (const [k, e] of Object.entries(t.f)) if ((f[k] = (f[k] ?? 0) + e) === 0) delete f[k]
          return { c: s.c.times(t.c).times(frac(g)), r, f }
        }),
      ),
      [],
    ),
  negate = (A) => times(A, unit(frac(-1))),
  // 1 over a constant: easy for one term, and an atom of its own for a sum
  inverse = (A) => {
    if (!A.length) throw new Cannot('zero')
    if (A.length > 1) return atom('1/(' + words(back(A)) + ')', div(ONE, back(A)))
    const { c, r, f } = A[0]
    return [
      {
        c: frac(1).over(c).over(frac(r)),
        r,
        f: Object.fromEntries(Object.entries(f).map(([k, e]) => [k, -e])),
      },
    ]
  },
  raise = (A, n) =>
    n < 0 ? raise(inverse(A), -n) : Array.from({ length: n }).reduce((all) => times(all, A), unit(frac(1)))

// How a term looks: 2√3π/5, and the sums with the positive term first
function back(A) {
  const part = ({ c, r, f }) => {
    const [top, bottom] = [[], []],
      keys = names(f).sort(
        (a, b) => (b === 'π') - (a === 'π') || (b === 'e') - (a === 'e') || (a < b ? -1 : 1),
      )
    for (const k of keys) {
      const base = k === 'π' ? PP : k === 'e' ? EE : atoms.get(k).tree,
        n = abs(f[k])
      ;(f[k] > 0 ? top : bottom).push(n === 1 ? base : pow(base, num(n)))
    }
    if (r !== 1n) top.unshift(fn('sqrt', int(r)))
    if ((c.top !== 1n && c.top !== -1n) || !top.length) top.unshift(int(c.size.top))
    if (c.bottom !== 1n) bottom.unshift(int(c.bottom))
    // 1/2 is one number, and not a quotient of two
    const all =
      !keys.length && r === 1n ? asNum(c.size) : bottom.length ? div(prod(top), prod(bottom)) : prod(top)
    return [sign(c), all]
  }
  const kind = (t) => (names(t.f).length ? 2 : t.r !== 1n ? 1 : 0),
    list = [...A].sort((a, b) => kind(a) - kind(b)),
    first = list.findIndex((t) => sign(t.c) > 0)
  if (first > 0 && sign(list[0].c) < 0) list.unshift(...list.splice(first, 1))
  return sum(list.map(part))
}

// What the functions of a textbook give at the angles that everybody knows. `angle` is in units of π.
const half = (n) => times(unit(frac(1, 2)), n === 1 ? unit(frac(1)) : root(n)),
  sines = {
    6: [unit(frac(0)), half(1), half(3), unit(frac(1)), half(3), half(1), unit(frac(0))],
    4: [unit(frac(0)), half(2), unit(frac(1)), half(2), unit(frac(0))],
  },
  same = (A, B) =>
    A.length === B.length && A.every((t, i) => termKey(t) === termKey(B[i]) && !sign(t.c.minus(B[i].c))),
  // The angle in units of π, if A is a fraction of π
  turns = (A) =>
    !A.length
      ? frac(0)
      : A.length === 1 && A[0].r === 1n && A[0].f['π'] === 1 && names(A[0].f).length === 1
        ? A[0].c
        : null,
  // sin(angle · π), or cos with `shift` 1, for the whole circle. Null when it is no multiple of π/6 or π/4.
  sinOf = (angle, shift = 0) => {
    for (const n of [6, 4]) {
      const m = angle.times(frac(n)).plus(frac((n / 2) * shift))
      if (!whole(m)) continue
      const k = ((Number(m.top) % (2 * n)) + 2 * n) % (2 * n)
      return k <= n ? sines[n][k] : negate(sines[n][k - n])
    }
    return null
  },
  // The angle whose sin, tan or so is A, between −π/2 and π/2 (acos: between 0 and π)
  arc = (name, A) => {
    const hit = (angle) => unit(angle).map((t) => ({ ...t, f: { π: 1 } })),
      right = frac(1, 2)
    for (const angle of [frac(0), frac(1, 6), frac(1, 4), frac(1, 3), right].slice(
      0,
      name === 'atan' ? 4 : 5,
    )) {
      const [s, k] = [sinOf(angle), sinOf(angle, 1)],
        v = name === 'atan' ? times(s, inverse(k)) : s
      if (same(A, v)) return hit(name === 'acos' ? right.minus(angle) : angle)
      if (same(A, negate(v))) return hit(name === 'acos' ? right.plus(angle) : opp(angle))
    }
    return null
  },
  // sin, cos, tan, sec, csc and cot are sin, cos, and a quotient of them
  trig = { sin: ['s', ''], cos: ['k', ''], tan: ['s', 'k'], sec: ['', 'k'], csc: ['', 's'], cot: ['k', 's'] }

// The functions of a constant. Each one gives a constant, or null when it is an atom.
const root3 = (n) => {
    const r = BigInt(Math.round(Math.cbrt(Number(n))))
    return r ** 3n === n ? r : null
  },
  rules = {
    sqrt: (A) => {
      if (!A.length) return []
      const { c, r, f } = A[0]
      if (A.length > 1 || sign(c) < 0 || r !== 1n || Object.values(f).some((e) => e % 2)) return null
      const [g, s] = squareFree(c.top * c.bottom)
      return [
        { c: frac(g, c.bottom), r: s, f: Object.fromEntries(Object.entries(f).map(([k, e]) => [k, e / 2])) },
      ]
    },
    cbrt: (A, c) => {
      const [a, b] = c ? [root3(c.top), root3(c.bottom)] : [null, null]
      return a !== null && b !== null ? unit(frac(a, b)) : null
    },
    abs: (A) => (value(back(A)) < 0 ? negate(A) : A),
    step: (A) => (value(back(A)) < 0 ? [] : unit(frac(1))),
    exp: (A, c, t) => {
      if (!A.length) return unit(frac(1))
      const [k] = names(A[0].f),
        inner = atoms.get(k)?.ln
      if (c && whole(c) && abs(Number(c.top)) < 1000) return [{ c: frac(1), r: 1n, f: { e: Number(c.top) } }]
      // e to the power of 3 ln(2) is 8
      if (
        A.length === 1 &&
        whole(A[0].c) &&
        inner &&
        names(A[0].f).length === 1 &&
        A[0].f[k] === 1 &&
        A[0].r === 1n &&
        abs(Number(A[0].c.top)) < 50
      )
        return unit(power(inner, Number(A[0].c.top)))
      return atom(words(pow(EE, t.a)), pow(EE, t.a))
    },
    ln: (A, c, t) => {
      if (c && sign(c) > 0) {
        if (c.is(1)) return []
        const q = frac(1).over(c),
          ln = (c) => atom(words(fn('ln', asNum(c))), fn('ln', asNum(c)), { ln: c })
        return sign(c.minus(frac(1))) < 0 ? negate(ln(q)) : ln(c)
      }
      const [k, e] = Object.entries(A[0]?.f ?? {})[0] ?? []
      return A.length === 1 && A[0].c.is(1) && A[0].r === 1n && names(A[0].f).length === 1 && k === 'e'
        ? unit(frac(e))
        : null
    },
    // The logarithm to the base 10 of 10^k is k.
    log: (A, c) => {
      if (!c || sign(c) <= 0 || !whole(c)) return null
      const k = String(c.top).length - 1
      return c.top === 10n ** BigInt(k) ? unit(frac(k)) : null
    },
  }
function func(name, A, t) {
  const c = A.length === 1 && A[0].r === 1n && !names(A[0].f).length ? A[0].c : A.length ? null : frac(0)
  let found
  if (trig[name]) {
    const turn = turns(A),
      [s, k] = turn ? [sinOf(turn), sinOf(turn, 1)] : [],
      [top, bottom] = trig[name].map((w) => (w === 's' ? s : w === 'k' ? k : unit(frac(1))))
    if (s && !bottom.length) throw new Cannot('pole')
    found = top && bottom ? times(top, inverse(bottom)) : null
  } else if (['asin', 'acos', 'atan'].includes(name)) found = arc(name, A)
  else found = rules[name]?.(A, c, t)
  return found ?? atom(words(t), t)
}
// A constant tree, simplified. It can have numbers, π, e, + − · / ^ and the functions in it.
function terms(t) {
  if (t.op === 'num')
    return t.name
      ? [{ c: frac(1), r: 1n, f: { [t.name === 'π' ? 'π' : 'e']: 1 } }]
      : qOf(t)
        ? unit(qOf(t))
        : atom(String(t.v), { op: 'num', v: t.v })
  if (t.op === 'neg') return negate(terms(t.a))
  if (t.op === 'f') {
    const A = terms(t.a)
    return func(t.name, A, fn(t.name, back(A)))
  }
  const [A, B] = [terms(t.a), terms(t.b)]
  if (t.op === '+') return plus(A, B)
  if (t.op === '-') return plus(A, negate(B))
  if (t.op === '*') return times(A, B)
  // A sum at the bottom keeps the quotient together: (π² − 1)/(π − 1), and not π²/(π − 1) − 1/(π − 1)
  if (t.op === '/') {
    if (B.length < 2) return times(A, inverse(B))
    return same(A, B) ? unit(frac(1)) : atom(words(div(back(A), back(B))), div(back(A), back(B)))
  }
  // A power
  const n = B.length === 1 && B[0].r === 1n && !names(B[0].f).length ? B[0].c : B.length ? null : frac(0)
  if (n && whole(n) && abs(Number(n.top)) < 200) return raise(A, Number(n.top))
  // 0 to any power above 0 is 0, also for a root: 2√0 is 0.
  if (n && !A.length && sign(n) > 0) return []
  if (n && A.length === 1 && sign(A[0].c) > 0) {
    // 8^(1/3) and 4^(1/2) are whole numbers
    const d = Number(n.bottom),
      rootOf = (m) => {
        const r = BigInt(Math.round(Number(m) ** (1 / d)))
        return r ** BigInt(d) === m ? r : null
      },
      [a, b] = [rootOf(A[0].c.top), rootOf(A[0].c.bottom)]
    if (!names(A[0].f).length && A[0].r === 1n && a !== null && b !== null && n.size.top < 200n)
      return raise(unit(frac(a, b)), Number(n.top))
    if (d === 2 && n.top === 1n) return func('sqrt', A, fn('sqrt', back(A)))
  }
  if (A.length === 1 && A[0].c.is(1) && A[0].r === 1n && A[0].f.e === 1 && names(A[0].f).length === 1)
    return func('exp', B, fn('exp', back(B)))
  return atom(words(pow(back(A), back(B))), pow(back(A), back(B)))
}
// Simplify a constant tree
export const exact = (t) => back(terms(t))

// ── Polynomials ─────────────────────────────────────────────────────────────
// The numbers before 1, x, x², … as fractions. Or null, if the tree is no polynomial.
export function coefs(t) {
  const all = polynomial(t)?.map(qOf)
  if (!all || all.includes(null)) return null
  while (all.length > 1 && !sign(all.at(-1))) all.pop()
  return all
}
// Divide by x − a. The result is the quotient and what is left.
export function divide(c, a) {
  const n = c.length - 1
  if (n < 1) return [[], c[0] ?? frac(0)]
  const b = Array(n)
  b[n - 1] = c[n]
  for (let i = n - 1; i > 0; i--) b[i - 1] = c[i].plus(a.times(b[i]))
  return [b, c[0].plus(a.times(b[0]))]
}
// p(a + t) as a polynomial in t: p(a) first, and then what each power of the distance to a brings
export function shifted(c, a) {
  const d = [...c]
  for (let i = 0; i < d.length; i++)
    for (let j = d.length - 2; j >= i; j--) d[j] = d[j].plus(a.times(d[j + 1]))
  return d
}
// p = k · P, where P has whole numbers with nothing in common, and a positive number first
export function primitive(c) {
  const den = c.reduce((d, x) => (d * x.bottom) / gcd(d, x.bottom), 1n),
    ints = c.map((x) => x.top * (den / x.bottom)),
    g = ints.reduce(gcd, 0n) * BigInt(sign(c.at(-1)))
  return { k: frac(g, den), P: ints.map((n) => frac(n / g)) }
}
// c · x^k, written the way people do: 2x, x/3, 1/x², −5
function monomial(c, k) {
  const [top, bottom] = [[], []],
    x = abs(k) === 1 ? X : pow(X, num(abs(k)))
  if (c.size.top !== 1n || k === 0) top.push(int(c.size.top))
  if (c.bottom !== 1n) bottom.push(asNum(frac(c.bottom)))
  if (k > 0) top.push(x)
  if (k < 0) bottom.push(x)
  if (k < 0 && top.length === 0) top.push(ONE)
  return bottom.length ? div(prod(top), prod(bottom)) : prod(top)
}
// A table from k to c as the sum of the c·x^k, the highest power first. But 1 − x² is nicer than −x² + 1.
export function lauTree(all) {
  const list = [...all].sort(([k], [j]) => j - k)
  if (list.length === 2 && sign(list[0][1]) < 0 && sign(list[1][1]) > 0) list.reverse()
  return sum(list.map(([k, c]) => [sign(c), monomial(c, k)]))
}
export const polyTree = (c) => lauTree(new Map(c.map((n, i) => [i, n]).filter(([, n]) => sign(n))))
// Sums of c·x^k with whole k, also below 0: x(1 + 1/x) − x is 1. As a table from k to c, or null.
export function laurent(t, deep = 0) {
  const one = (c, k) => new Map(sign(c) ? [[k, c]] : []),
    join = (x, y, way) => {
      const all = new Map(x)
      for (const [k, c] of y) {
        const s = (all.get(k) ?? frac(0)).plus(way > 0 ? c : opp(c))
        sign(s) ? all.set(k, s) : all.delete(k)
      }
      return all
    },
    product = (x, y) =>
      [...x].reduce(
        (all, [k, c]) => [...y].reduce((all, [j, d]) => join(all, one(c.times(d), k + j), 1), all),
        new Map(),
      )
  if (deep > 12) return null
  if (isNum(t)) return qOf(t) ? one(qOf(t), 0) : null
  if (t.op === 'x') return one(frac(1), 1)
  const [a, b] = [t.a && laurent(t.a, deep + 1), t.b && laurent(t.b, deep + 1)]
  if (!a || (t.b && !b)) return null
  if (t.op === 'neg') return new Map([...a].map(([k, c]) => [k, opp(c)]))
  if (t.op === '+' || t.op === '-') return join(a, b, t.op === '+' ? 1 : -1)
  if (t.op === '*') return product(a, b)
  if (t.op === '/') {
    if (b.size !== 1) return null
    const [[j, d]] = [...b]
    return new Map([...a].map(([k, c]) => [k - j, c.over(d)]))
  }
  const n = t.op === '^' && qOf(t.b)
  if (!n || !whole(n) || abs(Number(n.top)) > 12) return null
  const m = Number(n.top)
  if (m >= 0) return Array.from({ length: m }).reduce((all) => product(all, a), one(frac(1), 0))
  if (a.size !== 1) return null
  const [[k, c]] = [...a]
  return one(power(c, m), k * m)
}
