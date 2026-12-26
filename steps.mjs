// Limits, step by step. Type any limit, and this page solves it line by line, like a teacher at the
// board: plug in, factor and cancel, multiply with the conjugate, use a known limit, divide by the
// highest power, squeeze, or at last L'Hospital's rule. Every line is a whole expression in which
// every part has an id. A part that stays the same keeps its id from one line to the next, so that a
// film can move it to its new place. A part that cancels is marked in the line before.
//
// A wrong limit is the worst thing that can happen here. So every rule is an exact one (fractions,
// π, e and roots are never rounded), and where no rule fits, the page says that it cannot. Plain
// numbers only have the last word against an answer, never for it.
//
//   solveText('(x^2 − 1)/(x − 1)', { at: '1', side: 'both' })
//   solve(tree, { at: 'π/2', side: 'left', values: { a: 2 } })
//
// The result is
//   { text, at: { text, value }, side: 'both' | 'left' | 'right',
//     limit: { kind: 'number' | 'up' | 'down' | 'none' | 'cannot', text, value, reason, why? },
//     check: 'good' | 'unsure',
//     lines }
// `limit.text` is '2', 'π/4', '∞', '−∞', 'none' or '?'. `reason` tells why there is none, or says
// that the page cannot solve it by hand (CANNOT). `why` is for the maker of the page: what stopped
// the solution. `check` says whether plain numbers near the place agree with the answer. They
// never disagree, because then the answer is not given at all. Text that cannot be read, and a
// place that is no number, throw a Mistake with a sentence that helps. A line is
//   { rule, says, after, side, lim, tree, text, gone, test?, join? }
//   rule   'Plug in', 'Factor', 'Cancel', 'Common denominator', 'Conjugate', 'Rewrite', 'Known limit',
//          'Divide by the highest power', 'Squeeze', "L'Hospital's rule" or 'Look at each side'.
//          The first line is the limit as it was asked, and its rule is ''.
//   says   one sentence that says why
//   after  the index of the line that this one grows out of (−1 for the first). It is the line
//          before, except for lines of the left and the right side, which start at the same line,
//          and for a line with an inequality, which is a side note.
//   side   'both', 'left' or 'right': what the line is about
//   lim    true while the expression is still under lim, false for a value and for a squeeze
//   tree   the expression: nodes { id, op, a, b, … } as in functions.mjs, where op is 'num', 'x',
//          'neg', '+', '-', '*', '/', '^' or 'f' (with `name`). A node that grew out of another one
//          has `from`. For lines there are two more: { op: 'range', lo, a, hi } for lo ≤ a ≤ hi,
//          and { op: 'text', text }.
//   text   the same as one line of text
//   gone   ids of nodes in line `after` that cancel here
//   test   { text, form }: what plugging the place in gives, such as 0/0, while a rule is needed
//   join   the indexes of the last lines of the left and the right side, for the verdict
// `moves(result, i)` tells which nodes stay, which are new and which leave in the step to line i.
import { read, derive, settle, hasX, careful, Mistake } from './functions.mjs'
import { gcd } from './equations.mjs'
import {
  Cannot,
  frac,
  int,
  sign,
  opp,
  whole,
  power,
  qOf,
  asNum,
  X,
  EE,
  PP,
  Z,
  ONE,
  TWO,
  num,
  isNum,
  isZero,
  isOne,
  add,
  sub,
  mul,
  div,
  pow,
  fn,
  neg,
  isNeg,
  sum,
  prod,
  words,
  value,
  exact,
  coefs,
  divide,
  shifted,
  primitive,
  polyTree,
  laurent,
  lauTree,
} from './exact.mjs'

const { abs, max, min } = Math,
  real = Number.isFinite

// ── Trees ───────────────────────────────────────────────────────────────────
// The trees are the ones of functions.mjs. Here they have an id on every node as well: an id is
// given once, when a node is made, and stays with it for as long as it lives. `from` tells which
// node a new one grew out of, so that a film can let it fly from there.
let counter = 0
const nid = () => 'n' + ++counter,
  KEYS = ['lo', 'a', 'b', 'hi'],
  kids = (t) => KEYS.filter((k) => t[k]).map((k) => t[k]),
  // The same tree without ids, for the tools that do not know them
  strip = ({ id, from, ...t }) => {
    for (const k of KEYS) if (t[k]) t[k] = strip(t[k])
    return t
  },
  // Two trees are the same when they are built in the same way, whatever their ids are
  key = (t) =>
    t.op === 'num'
      ? (t.name ?? (t.q ? `${t.p}/${t.q}` : String(t.v)))
      : t.op === 'x'
        ? 'x'
        : `${t.name ?? t.op}(${kids(t).map(key)})`,
  // Every node of a tree, the deepest ones first
  nodes = function* (t) {
    for (const k of kids(t)) yield* nodes(k)
    yield t
  },
  first = (t, test) => {
    for (const u of nodes(t)) if (test(u)) return u
  },
  find = (t, id) => first(t, (u) => u.id === id),
  parentOf = (t, id) => first(t, (u) => kids(u).some((k) => k.id === id)),
  // Every parent of a node, with the child that leads to the node
  ancestors = (E, n) => {
    const out = []
    for (let c = n, p = parentOf(E, n.id); p; c = p, p = parentOf(E, p.id)) out.push([p, c])
    return out
  }
// Give an id to every node that has none. A node that shows up twice in one tree is a copy of
// itself in the other place, so it gets a new id and remembers where it came from.
function ided(t, seen = new Set()) {
  const u = { ...t }
  for (const k of KEYS) if (t[k]) u[k] = ided(t[k], seen)
  if (!u.id || seen.has(u.id)) {
    if (u.id) u.from = u.id
    u.id = nid()
  }
  seen.add(u.id)
  return u
}
// Say where the new parts of a tree come from, so that a film can let them fly from there: a new x
// comes from an x of the old tree, and a new number from an old number of the same size.
function link(fresh, old) {
  const olds = [...nodes(old)].filter((u) => u.id),
    xs = olds.filter((u) => u.op === 'x'),
    numbers = olds.filter((u) => u.op === 'num'),
    size = (u) => u.name ?? String(abs(u.v)),
    go = (t) => {
      const u = { ...t }
      for (const k of KEYS) if (t[k]) u[k] = go(t[k])
      if (!u.id && !u.from)
        if (u.op === 'x' && xs.length) u.from = xs[0].id
        else if (u.op === 'num') {
          const i = numbers.findIndex((o) => size(o) === size(u))
          if (i >= 0) u.from = numbers.splice(i, 1)[0].id
        }
      return u
    }
  return go(fresh)
}
// The tree with the node of this id replaced. Its parents stay what they are and keep their ids. A new
// part of the same kind takes the place of the old one, and so it keeps its id: the bar of a fraction
// stays while its top and its bottom change.
function replace(t, id, by) {
  if (t.id === id) return by.id || by.op !== t.op ? by : { ...by, id }
  let out = t
  for (const k of KEYS)
    if (t[k]) {
      const u = replace(t[k], id, by)
      if (u !== t[k]) out = { ...out, [k]: u }
    }
  return out
}
// The same, but the new part gets its ids now, so that the next step can point at it
const rebuild = (old, t) => ided(t.id || t.op !== old.op ? t : { ...t, id: old.id })

// ── Where the heights go ────────────────────────────────────────────────────
// For every part of a function and for one side of the place, this is what the heights do:
//   F  they settle on the number v. `s` says if they stay above it (1), below it (−1) or exactly on
//      it (0), and it is null when nobody knows.
//   I  they run away, up (1) or down (−1)
//   O  they swing between lo and hi for ever, and both ends are reached
//   B  they stay between lo and hi, and nobody knows if they settle
//   W  they swing without end
//   A  there are no heights here: the part has no value on this side
//   X  a form that says nothing, such as 0/0
//   U  nothing that this page knows
// An F can have a `how`: 'known' for a part that runs to a number (1/x → 0), 'squeeze' for a part
// that is 0 times something that stays between two numbers.
const sg = (n) => (n > 0 ? 1 : n < 0 ? -1 : 0),
  // The sign of a product of signs, when one of them can be unknown
  sx = (a, b) => (a === null || b === null ? null : a * b),
  F = (v, s = null, how) => ({ t: 'F', v, s, n: value(v), how }),
  I = (s) => ({ t: 'I', s }),
  O = (lo, hi) => ({ t: 'O', lo, hi }),
  B = (lo, hi) => ({ t: 'B', lo, hi }),
  [W, A, U] = ['W', 'A', 'U'].map((t) => ({ t })),
  Xf = (form) => ({ t: 'X', form }),
  swings = (V) => V.t === 'O' || V.t === 'B',
  // The same with new ends: O stays O, and B stays B
  ends = (V, lo, hi) => ({ ...V, lo: min(lo, hi), hi: max(lo, hi) }),
  // A function of exact trees, and how it looks
  ex = (op, a, b) => exact(b === undefined ? fn(op, a) : { op, a, b }),
  // If a part has no value, or says nothing, so does everything around it.
  inherit = (P, R) => [P, R].find((V) => V.t === 'A') ?? ([P, R].some((V) => 'XU'.includes(V.t)) ? U : null)

const negV = (P) =>
  P.t === 'F'
    ? F(exact(neg(P.v)), P.s && -P.s)
    : P.t === 'I'
      ? I(-P.s)
      : swings(P)
        ? ends(P, -P.hi, -P.lo)
        : P
function addV(P, R) {
  const r = inherit(P, R)
  if (r) return r
  if (P.t === 'F' && R.t === 'F')
    return F(ex('+', P.v, R.v), P.s === 0 ? R.s : R.s === 0 ? P.s : P.s === R.s ? P.s : null)
  if (P.t === 'I' && R.t === 'I') return P.s === R.s ? I(P.s) : Xf('∞ − ∞')
  if (P.t === 'I' || R.t === 'I') return [P, R].some((V) => V.t === 'W') ? U : I((P.t === 'I' ? P : R).s)
  if (P.t === 'W' || R.t === 'W') return [P, R].some((V) => V.t === 'F') ? W : U
  // A number and something that swings, or two things that swing
  const [f, o] = P.t === 'F' ? [P, R] : [R, P]
  return f.t === 'F' ? { ...o, lo: o.lo + f.n, hi: o.hi + f.n } : B(P.lo + R.lo, P.hi + R.hi)
}
function mulV(P, R) {
  const r = inherit(P, R)
  if (r) return r
  if (P.t === 'F' && R.t === 'F') {
    // The sign of the product comes from the part that goes to 0, or else from the one that is not
    // exactly its number
    const [p, q] = [isZero(P.v), isZero(R.v)],
      [w, o] = p ? [P, R] : q ? [R, P] : P.s === 0 ? [R, P] : R.s === 0 ? [P, R] : []
    return F(ex('*', P.v, R.v), p && q ? sx(P.s, R.s) : w ? sx(w.s, sg(o.n)) : null)
  }
  if (P.t === 'I' && R.t === 'I') return I(P.s * R.s)
  const [a, b] = P.t === 'F' || (P.t === 'I' && R.t !== 'F') ? [P, R] : [R, P]
  if (a.t === 'F' && b.t === 'I') return isZero(a.v) ? (a.s === 0 ? F(Z, 0) : Xf('0 · ∞')) : I(sg(a.n) * b.s)
  if (a.t === 'F' && swings(b)) return isZero(a.v) ? F(a.v, null, 'squeeze') : ends(b, b.lo * a.n, b.hi * a.n)
  if (a.t === 'F' && b.t === 'W') return isZero(a.v) ? U : W
  if (a.t === 'I' && swings(b)) {
    if (b.lo > 0 || b.hi < 0) return I(a.s * (b.lo > 0 ? 1 : -1))
    return b.t === 'O' && b.lo < 0 && b.hi > 0 ? W : U
  }
  if (!swings(a) || !swings(b)) return U
  const all = [a.lo * b.lo, a.lo * b.hi, a.hi * b.lo, a.hi * b.hi]
  return B(min(...all), max(...all))
}
function divV(P, R) {
  const r = inherit(P, R)
  if (r) return r
  if (P.t === 'F' && R.t === 'F') {
    if (!isZero(R.v)) {
      const v = ex('/', P.v, R.v)
      // A top that goes to 0, or a bottom that stays what it is: only the sign of the top matters
      if (isZero(P.v) || R.s === 0) return F(v, sx(P.s, sg(R.n)))
      return F(v, P.s === 0 ? sx(R.s && -R.s, sg(P.n)) : null)
    }
    if (R.s === 0) return A
    // 0/0 does not need to know the sign of the bottom
    if (isZero(P.v)) return P.s === 0 ? F(P.v, 0) : Xf('0/0')
    return R.s === null ? U : I(sg(P.n) * R.s)
  }
  if (P.t === 'F' && R.t === 'I') return F(Z, isZero(P.v) ? P.s : sg(P.n) * R.s, 'known')
  if (P.t === 'I' && R.t === 'F') {
    if (!isZero(R.v)) return I(P.s * sg(R.n))
    return R.s ? I(P.s * R.s) : R.s === 0 ? A : U
  }
  if (P.t === 'I' && R.t === 'I') return Xf('∞/∞')
  if (swings(P) && R.t === 'I') return F(Z, null, 'squeeze')
  if (swings(P) && R.t === 'F') return isZero(R.v) ? U : ends(P, P.lo / R.n, P.hi / R.n)
  if (R.t === 'W' && P.t === 'F' && !isZero(P.v)) return U
  if (P.t === 'W' && R.t === 'F' && !isZero(R.v)) return W
  // Something that stays away from 0 can stand below
  if (swings(R) && (R.lo > 0 || R.hi < 0)) {
    const [lo, hi] = [1 / R.hi, 1 / R.lo].sort((a, b) => a - b)
    if (P.t === 'F') return isZero(P.v) ? F(Z, 0) : ends(R, P.n * lo, P.n * hi)
    if (P.t === 'I') return I(P.s * sg(R.lo))
  }
  return U
}
// Whole powers, then the ones with a fraction, then everything else
function powV(P, R) {
  const r = inherit(P, R)
  if (r) return r
  const n = R.t === 'F' && R.s === 0 ? qOf(R.v) : null
  if (n && whole(n) && abs(Number(n.top)) < 200) {
    const k = Number(n.top),
      even = k % 2 === 0
    if (k === 0) return F(ONE, 0)
    if (k < 0) return divV(F(ONE, 0), powV(P, F(asNum(frac(-k)), 0)))
    if (P.t === 'F')
      return isZero(P.v)
        ? F(Z, P.s && (even ? 1 : P.s))
        : F(ex('^', P.v, R.v), P.s && (P.n > 0 || !even ? P.s : -P.s))
    if (P.t === 'I') return I(even ? 1 : P.s)
    if (swings(P)) {
      if (k === 1) return P
      const e = [P.lo ** k, P.hi ** k],
        [lo, hi] = [even && P.lo < 0 && P.hi > 0 ? 0 : min(...e), max(...e)]
      // A wave that goes through every height between lo and hi, goes through all heights of its image.
      return P.t === 'O' && lo < hi ? O(lo, hi) : B(lo, hi)
    }
    return P.t === 'W' && !even ? W : U
  }
  // A fraction as the power: p/q, with the root of the q
  if (n) {
    const odd = n.bottom % 2n === 1n,
      k = Number(n.top),
      oddTop = n.top % 2n !== 0n
    if (P.t === 'F') {
      if (P.n > 0) return F(ex('^', P.v, R.v), P.s && P.s * sg(k))
      if (isZero(P.v)) {
        if (P.s === null) return U
        if (P.s === 0) return F(Z, 0)
        if (P.s < 0 && !odd) return A
        const s = P.s < 0 && oddTop ? -1 : 1
        return k > 0 ? F(Z, s) : I(s)
      }
      // The real root of a negative number
      return odd ? F(ex('*', num(oddTop ? -1 : 1), ex('^', neg(P.v), R.v)), null) : A
    }
    if (P.t !== 'I') return U
    if (P.s > 0) return k > 0 ? I(1) : F(Z, 1, 'known')
    if (!odd) return A
    return k > 0 ? I(oddTop ? -1 : 1) : F(Z, oddTop ? -1 : 1, 'known')
  }
  // Heights as the power: the base has to be above 0
  if (P.t === 'F' && R.t === 'F') {
    // A fixed number above 1 grows with the power, and one below 1 falls.
    if (P.n > 0)
      return F(
        ex('^', P.v, R.v),
        P.s === 0 && R.s !== null ? (P.n === 1 ? 0 : (P.n > 1 ? 1 : -1) * R.s) : null,
      )
    if (isZero(P.v) && P.s === 1) return R.n > 0 ? F(Z, 1) : R.n < 0 ? I(1) : Xf('0⁰')
    return P.n < 0 || (isZero(P.v) && P.s === -1) ? A : U
  }
  if (P.t === 'F' && R.t === 'I') {
    if (P.n < 0 || (isZero(P.v) && P.s !== 1)) return P.n < 0 || P.s === -1 ? A : U
    if (isOne(P.v)) return Xf('1^∞')
    return isZero(P.v) ? (R.s > 0 ? F(Z, 1, 'known') : I(1)) : P.n > 1 === R.s > 0 ? I(1) : F(Z, 1, 'known')
  }
  if (P.t === 'I' && R.t === 'F')
    return P.s < 0 ? A : isZero(R.v) ? Xf('∞⁰') : R.n > 0 ? I(1) : F(Z, 1, 'known')
  if (P.t === 'I' && R.t === 'I') return P.s < 0 ? A : R.s > 0 ? I(1) : F(Z, 1, 'known')
  return U
}

// The functions. sin and cos are the first ones. tan, sec, csc and cot come from them.
function waveV(name, P) {
  if (P.t === 'I') return O(-1, 1)
  if (swings(P)) return B(-1, 1)
  if (P.t !== 'F') return U
  const v = ex(name, P.v),
    // The slope of sin is cos, and the slope of cos is −sin. Where that is 0, the curve bends.
    d = (name === 'sin' ? 1 : -1) * sg(value(ex(name === 'sin' ? 'cos' : 'sin', P.v)))
  return F(v, P.s === 0 ? 0 : d ? sx(P.s, d) : P.s === null ? null : -sg(value(v)))
}
const funs = {
  sin: (P) => waveV('sin', P),
  cos: (P) => waveV('cos', P),
  exp: (P) => {
    if (P.t === 'F') return F(ex('exp', P.v), P.s)
    if (P.t === 'I') return P.s > 0 ? I(1) : F(Z, 1, 'known')
    return swings(P) ? ends(P, Math.exp(P.lo), Math.exp(P.hi)) : U
  },
  ln: (P, name) => {
    if (P.t === 'F')
      return P.n > 0 ? F(ex(name, P.v), P.s) : isZero(P.v) ? (P.s === 1 ? I(-1) : P.s === null ? U : A) : A
    return P.t === 'I' ? (P.s > 0 ? I(1) : A) : U
  },
  sqrt: (P, name) => {
    const odd = name === 'cbrt'
    if (P.t === 'F') {
      if (P.n > 0) return F(ex(name, P.v), P.s)
      if (!isZero(P.v)) return odd ? F(ex('*', num(-1), ex(name, neg(P.v))), P.s) : A
      return P.s === 0 ? F(Z, 0) : P.s === null ? U : odd ? F(Z, P.s) : P.s > 0 ? F(Z, 1) : A
    }
    return P.t === 'I' ? (P.s > 0 ? I(1) : odd ? I(-1) : A) : U
  },
  abs: (P) => {
    if (P.t === 'F') return isZero(P.v) ? F(Z, P.s && 1) : F(ex('abs', P.v), sx(P.s, sg(P.n)))
    if (P.t === 'I') return I(1)
    if (!swings(P)) return U
    return P.lo > 0 ? P : P.hi < 0 ? negV(P) : ends(P, 0, max(abs(P.lo), abs(P.hi)))
  },
  step: (P) => {
    if (P.t === 'F')
      return !isZero(P.v) ? F(num(P.n > 0 ? 1 : 0), 0) : P.s === null ? U : F(num(P.s === -1 ? 0 : 1), 0)
    return P.t === 'I' ? F(num(P.s > 0 ? 1 : 0), 0, 'known') : swings(P) ? B(0, 1) : U
  },
  atan: (P) => {
    if (P.t === 'F') return F(ex('atan', P.v), P.s)
    if (P.t === 'I') return F(ex('*', num(P.s), div(PP, TWO)), -P.s, 'known')
    return swings(P) ? ends(P, Math.atan(P.lo), Math.atan(P.hi)) : U
  },
  asin: (P, name) => {
    if (P.t !== 'F') return P.t === 'I' ? A : U
    if (abs(P.n) > 1) return A
    // At the end of the domain, the heights must come from inside.
    if (abs(P.n) === 1 && P.s !== 0 && (P.s === null || P.s === sg(P.n))) return P.s === null ? U : A
    return F(ex(name, P.v), sx(P.s, name === 'asin' ? 1 : -1))
  },
}
Object.assign(funs, { log: funs.ln, cbrt: funs.sqrt, acos: funs.asin })
function funV(name, P) {
  if (P.t === 'A') return A
  // tan and cot of a number stay tan and cot, and are not made into sin over cos.
  if (name === 'tan' && P.t === 'F' && !isZero(ex('cos', P.v))) return F(ex('tan', P.v), P.s)
  if (name === 'cot' && P.t === 'F' && !isZero(ex('sin', P.v))) return F(ex('cot', P.v), P.s && -P.s)
  const [top, bottom] =
    { tan: ['sin', 'cos'], cot: ['cos', 'sin'], sec: [0, 'cos'], csc: [0, 'sin'] }[name] ?? []
  if (bottom) return divV(top ? funV(top, P) : F(ONE, 0), funV(bottom, P))
  return 'XU'.includes(P.t) ? U : (funs[name]?.(P, name) ?? U)
}

// ── Places and what is near them ────────────────────────────────────────────
// What a place is: a tree, a fraction if it is one, and the direction x comes from. `inf` is 1 for
// ∞ and −1 for −∞.
export function placeOf(at) {
  const text = String(at).trim().replace(/\s+/g, '').toLowerCase(),
    inf = /^[+−-]?(∞|inf|infinity|oo)$/.test(text) && (/^[−-]/.test(text) ? -1 : 1),
    bad = (words = 'The place has to be a number, such as 1, 1/2, π/2 or ∞.') => new Mistake(words)
  if (inf) return { inf, text: (inf < 0 ? '−' : '') + '∞', tree: null, q: null, n: inf * Infinity }
  let tree, v
  try {
    tree = read(String(at)).tree
  } catch {
    throw bad()
  }
  if (hasX(tree) || tree.op === 'k') throw bad()
  try {
    v = exact(tree)
  } catch {
    throw bad('That place has no value.')
  }
  const n = value(v)
  if (!real(n)) throw bad('That place has no value.')
  return { inf: 0, text: words(v), tree: v, q: qOf(v), n }
}

// ── Products ────────────────────────────────────────────────────────────────
// A product is a sign `sgn`, a fraction `c`, and factors: a base with a whole power, above the line
// when the power is positive and below it when it is negative. `node` is the tree that the factor
// came from, so that it keeps its id when nothing changes, and `moved` says that its power did.
const isWhole = (t) => {
  const f = qOf(t)
  return !!f && whole(f)
}
function addFlat(out, t, m) {
  const flip = () => {
    if (m % 2) out.sgn = -out.sgn
  }
  if (t.op === 'neg') {
    flip()
    return addFlat(out, t.a, m)
  }
  let f = qOf(t)
  if (f) {
    // The sign of a number belongs to the product.
    if (sign(f) < 0) {
      flip()
      f = opp(f)
    }
    out.c = out.c.times(power(f, m))
    return
  }
  if (t.op === '*' || t.op === '/') {
    addFlat(out, t.a, m)
    return addFlat(out, t.b, t.op === '*' ? m : -m)
  }
  const n = t.op === '^' ? qOf(t.b) : null
  if (n && whole(n) && abs(Number(n.top)) <= 60) {
    // (3x)² is 9x² and (x²)³ is x⁶, but (x + 1)² is a factor of its own.
    const k = m * Number(n.top)
    if (['*', '/', 'neg'].includes(t.a.op) || qOf(t.a) || (t.a.op === '^' && isWhole(t.a.b)))
      return addFlat(out, t.a, k)
    return out.fs.push({ base: t.a, pow: k, node: abs(m) === 1 ? t : null })
  }
  out.fs.push({ base: t, pow: m, node: abs(m) === 1 ? t : null })
}
// The factors above the line come first, as they are written
const sorted = (fs) => [...fs.filter((f) => f.pow > 0), ...fs.filter((f) => f.pow < 0)]
function flat(t) {
  const out = { sgn: 1, c: frac(1), fs: [] }
  addFlat(out, t, 1)
  return { ...out, fs: sorted(out.fs) }
}
// A factor as a tree: x² keeps its node, and only its power is new if that changed
const piece = (f) =>
  f.node && !f.moved
    ? f.node
    : abs(f.pow) === 1
      ? f.base
      : f.node?.op === '^' && f.node.a === f.base
        ? { ...f.node, b: num(abs(f.pow)) }
        : pow(f.base, num(abs(f.pow)))
function build({ sgn, c, fs }) {
  // A known limit stands in front as a part of its own: sin(3x)/(3x) · 3/(x + 1)
  const [leads, above, below] = [
    fs.filter((f) => f.lead),
    fs.filter((f) => f.pow > 0 && !f.lead),
    fs.filter((f) => f.pow < 0),
  ].map((l) => l.map(piece))
  if (c.top !== 1n) above.unshift(int(c.top))
  if (c.bottom !== 1n) below.unshift(int(c.bottom))
  const rest = below.length
      ? div(above.length ? prod(above) : ONE, prod(below))
      : above.length
        ? prod(above)
        : null,
    all = leads.length ? (rest ? mul(prod(leads), rest) : prod(leads)) : (rest ?? ONE)
  return sgn < 0 ? neg(all) : all
}
// Two polynomials that differ only by a number, such as x − 1/2 and 2x − 1 or 1 − x and x − 1, are
// the same factor up to that number. Its table of numbers, with a 1 in the end, tells which.
const likeness = (base) => {
  const c = hasX(base) ? coefs(base) : null
  return c && c.length > 1
    ? {
        key: 'p' + c.map((n) => ((r) => `${r.top}/${r.bottom}`)(n.over(c.at(-1)))).join(','),
        lead: c.at(-1),
        c,
      }
    : null
}
// Equal bases above and below the line cancel. `gone` are the nodes that vanish.
function cancel({ sgn, c, fs }) {
  const groups = new Map(),
    out = { sgn, c, fs: [] },
    [gone, names, notes] = [[], [], []]
  for (const f of fs) {
    const same = likeness(f.base),
      k = same?.key ?? key(f.base)
    groups.set(k, [...(groups.get(k) ?? []), [f, same]])
  }
  for (const list of groups.values()) {
    const [up, down] = [1, -1].map((way) => list.filter(([f]) => f.pow * way > 0)),
      net = list.reduce((all, [f]) => all + f.pow, 0)
    if (up.length && down.length) {
      gone.push(...(net > 0 ? down : net < 0 ? up : list).map(([f]) => f.node?.id ?? f.base.id))
      names.push(up[0][0].base)
    }
    // Different numbers in front: they are taken out, and what is left is the plain polynomial.
    if (
      up.length &&
      down.length &&
      new Set(list.map(([f]) => key(f.base))).size > 1 &&
      list.every(([, s]) => s)
    ) {
      const ratio = list.reduce((all, [f, s]) => all.times(power(s.lead, f.pow)), frac(1)),
        [, s] = list[0],
        plain = polyTree(s.c.map((n) => n.over(s.lead)))
      if (sign(ratio) < 0) out.sgn = -out.sgn
      out.c = out.c.times(ratio.size)
      // The part that cancels is the polynomial without the number in front: x − 4, and not 2x − 8
      names[names.length - 1] = plain
      for (const [f, { lead }] of list)
        if (key(f.base) !== key(plain))
          notes.push(
            `${words(f.base)} = ${words(build({ sgn: sign(lead), c: lead.size, fs: [{ base: plain, pow: 1 }] }))}`,
          )
      if (net) out.fs.push({ base: plain, pow: net })
    } else if (net) {
      const win = net > 0 ? up : down,
        [f] = win[0]
      out.fs.push(win.length === 1 && f.pow === net ? f : { ...f, pow: net, moved: true })
    }
  }
  return { list: out, gone, names, notes: [...new Set(notes)] }
}

// The heights of the part t, from one side of the place. Everything that needs a rule of its own is
// noted in `c.entries`, the deepest parts first.
function ev(t, c) {
  const { place } = c,
    put = (v) => {
      // A number that stands for a limit (the replaced part) is not exactly that number everywhere.
      if (t.inexact && v.t === 'F') v = { ...v, s: null }
      c.memo.set(t.id, v)
      if (v.t === 'X' || (v.t === 'F' && v.how)) c.entries.push({ node: t, val: v })
      // A part that is 0 for every x, such as x − x
      else if (v.t === 'F' && v.s === 0 && isZero(v.v) && t.a && hasX(t))
        c.entries.push({ node: t, val: v, zero: true })
      return v
    }
  if (t.op === 'num') return put(F(exact(t), 0))
  if (t.op === 'x') return put(place.inf ? I(place.inf) : F(place.tree, c.side))
  // A polynomial is looked at as a whole, so that the signs near its zeros are right. Far out, the
  // highest power of a polynomial wins.
  const p = '+-*^'.includes(t.op) && hasX(t) && (place.inf || place.q) ? coefs(t) : null
  if (p && !place.inf) {
    const d = shifted(p, place.q),
      i = d.findIndex((n, k) => k && sign(n))
    return put(F(asNum(d[0]), i < 0 ? 0 : sign(d[i]) * c.side ** i))
  }
  if (p?.length > 1) {
    const d = p.length - 1,
      lead = sign(p[d]) * (place.inf < 0 && d % 2 ? -1 : 1)
    return put(
      p.filter(sign).length > 1
        ? { ...I(lead), why: `The highest power ${words(d > 1 ? pow(X, num(d)) : X)} wins` }
        : I(lead),
    )
  }
  const a = ev(t.a, c)
  if (t.op === 'neg') return put(negV(a))
  if (t.op === 'f') return put(funV(t.name, a))
  const b = ev(t.b, c)
  if (t.op === '-' && key(t.a) === key(t.b) && ![...nodes(t)].some((u) => u.inexact)) return put(F(Z, 0))
  if (t.op === '+' || t.op === '-') {
    let v = addV(a, t.op === '+' ? b : negV(b))
    if ((v.t === 'X' && v.form === '∞ − ∞') || (v.t === 'F' && isZero(v.v) && v.s === null && place.inf))
      v = dominant(t, place, c.side) ?? v
    return put(v)
  }
  if (t.op === '*' || t.op === '/') {
    let v = t.op === '*' ? mulV(a, b) : divV(a, b)
    if (v.t === 'X' && (v.form === '∞/∞' || v.form === '0 · ∞')) v = growth(t, place, c.side) ?? v
    // A known limit that stands there as it is, such as sin(x)/x, has its number.
    if (v.t === 'X' && (v.form === '0/0' || v.form === '0 · ∞')) {
      const plan = knownPlan(t, place, [c.side])
      if (plan && !plan.reshape && !hasX(plan.T2))
        v = { ...F(exact(plan.T2), null, 'known'), because: plan.us.join(' and ') }
    }
    return put(v)
  }
  return put(powV(a, b))
}
// The heights from the sides that are asked for. `sides` has −1 for the left, 1 for the right.
// For ∞ and −∞ there is only one way to come.
function look(tree, place, sides) {
  const out = { vals: [], memos: [], entries: [] },
    seen = new Set()
  for (const side of place.inf ? [place.inf] : sides) {
    const c = { place, side, memo: new Map(), entries: [] }
    out.vals.push(ev(tree, c))
    out.memos.push(c.memo)
    for (const e of c.entries)
      if (!seen.has(e.node.id)) {
        seen.add(e.node.id)
        out.entries.push(e)
      }
  }
  return out
}
// Do all the sides of a part head to 0?
const toZero = (t, place, sides) => look(t, place, sides).vals.every((V) => V.t === 'F' && isZero(V.v))

// ── Safe changes ────────────────────────────────────────────────────────────
// e to a power is smooth in the power, so a limit of the power can be taken along.
const smooth = (p, c) => p.op === '^' && p.b.id === c.id && !hasX(p.a) && value(exact(p.a)) > 0,
  // Is it all right to put a number that is not 0 in the place of n? The parts above must not mind.
  safeAbove = (E, n) =>
    ancestors(E, n).every(
      ([p, c]) =>
        '+-*/'.includes(p.op) ||
        p.op === 'neg' ||
        smooth(p, c) ||
        (p.op === 'f' && ['sin', 'cos', 'exp', 'atan', 'abs'].includes(p.name)),
    ),
  // The same for L'Hospital's rule and for e^(w · v): all parts above are kept by the limit
  linearAbove = (E, n) =>
    ancestors(E, n).every(([p, c]) => {
      const other = p.a.id === c.id ? p.b : p.a
      return (
        smooth(p, c) ||
        p.op === 'neg' ||
        (!!other && !hasX(other) && ('+-*'.includes(p.op) || (p.op === '/' && p.a.id === c.id)))
      )
    })
// A limit may take the place of a part only if the parts above stay clear about it. No new 0/0 or
// ∞ − ∞ may show up, and what is added to the part must be clear as well, because 2x − x and
// (2 + o(1))x − x are not the same thing. `ns` are the old parts, `subs` the new ones, and E2 is
// the tree with them. The new parts count as numbers that are only close, not exactly equal.
function stays({ seen, place, sides }, E, ns, E2, subs) {
  let probe = E2
  for (const s of subs) probe = replace(probe, s.id, { ...s, inexact: true })
  const now = look(probe, place, sides),
    ids = new Set(ns.map((n) => n.id)),
    // The part with this id in the new tree
    at = (id) => subs[ns.findIndex((n) => n.id === id)]?.id ?? id,
    inside = (t) => [...nodes(t)].some((u) => ids.has(u.id)),
    clear = (o) =>
      // A part that does not change must be clear, and one that does is clear when it has a limit.
      (inside(o) ? now : seen).memos.every((m) => 'FI'.includes(m.get(inside(o) ? at(o.id) : o.id)?.t))
  return ns.every((n) =>
    ancestors(E, n).every(
      ([p, c]) =>
        !now.memos.some((m) => 'XU'.includes(m.get(p.id)?.t)) &&
        (!'+-'.includes(p.op) || clear(p.a.id === c.id ? p.b : p.a)) &&
        (p.op !== 'f' || now.memos.every((m) => m.get(at(c.id))?.t === 'F')),
    ),
  )
}

// ── The rules ───────────────────────────────────────────────────────────────
const step = (rule, says, tree, more) => ({ rule, says, tree, ...more }),
  // A sum or a quotient between other parts needs brackets in a sentence, as in the formula.
  held = (t) => ('+-/'.includes(t.op) ? `(${words(t)})` : words(t))
// A rule gets everything about the problem and returns the lines that it makes, or null. Each line
// is the whole expression after one step. The rules are tried in the order of the list at the end.
const list = (names) => names.map(words).join(names.length > 2 ? ', ' : ' and '),
  // "x − 1 is on the top and on the bottom, so it cancels."
  // A number in front is said first, because the line shows 1 − x and not x − 1: "1 − x = −(x − 1)."
  cancels = ({ names, notes }) =>
    (notes.length ? notes.join(' and ') + '. ' : '') +
    (names.length > 1
      ? `${list(names)} are on the top and on the bottom, so they cancel.`
      : `${list(names)} is on the top and on the bottom, so it cancels.`),
  simple = (t) => build(cancel(flat(t)).list)

// Cancel what is on the top and on the bottom of a product
function cancelRule({ E, entry }) {
  const n = entry.node,
    done = '*/'.includes(n.op) ? cancel(flat(n)) : null
  if (!done?.gone.length) return null
  return [step('Cancel', cancels(done), replace(E, n.id, build(done.list)), { gone: done.gone })]
}

// Powers. (1 + w)^(1/w) → e when w → 0. The other odd forms go through e^(b · ln a).
// base − 1, as short as it can be
function gapOf(b) {
  const rest = laurent(sub(b, ONE))
  if (rest) return lauTree(rest)
  const [P, Q] = b.op === '/' ? [coefs(b.a), coefs(b.b)] : []
  if (!P || !Q) return sub(b, ONE)
  const d = Array.from({ length: max(P.length, Q.length) }, (_, i) =>
    (P[i] ?? frac(0)).minus(Q[i] ?? frac(0)),
  )
  return div(polyTree(d), b.b)
}
function powerRule({ E, entry, seen, place, sides }) {
  let n = entry.node,
    form = entry.val.form
  // A base such as x/(x + 1) is not settled yet, but it is clear that it goes to 1.
  if (form === '∞/∞' && n.op === '/' && place.inf) {
    const par = parentOf(E, n.id),
      [P, Q] = [coefs(n.a), coefs(n.b)]
    if (
      par?.op !== '^' ||
      par.a.id !== n.id ||
      !P ||
      !Q ||
      P.length !== Q.length ||
      sign(P.at(-1).minus(Q.at(-1)))
    )
      return null
    if (!look(par.b, place, sides).vals.every((V) => V.t === 'I')) return null
    ;[n, form] = [par, '1^∞']
  }
  if (n.op !== '^' || !['1^∞', '0⁰', '∞⁰'].includes(form)) return null
  if (form !== '1^∞')
    return [
      step(
        'Rewrite',
        `${form} says nothing, so write the power with e: a^b = e^(b · ln a). Now only the exponent needs a limit.`,
        replace(E, n.id, ided(pow(EE, mul(n.b, fn('ln', n.a))))),
      ),
    ]
  if (!linearAbove(E, n)) return null
  const [base, V] = [n.a, n.b],
    plus = base.op === '+' && (isOne(base.a) || isOne(base.b)),
    w = plus
      ? isOne(base.a)
        ? base.b
        : base.a
      : base.op === '-' && isOne(base.a)
        ? neg(base.b)
        : gapOf(base)
  if (!toZero(ided(w), place, sides)) return null
  const wv = simple(mul(w, V)),
    R = { id: nid(), op: '^', a: plus || base.op === '-' ? base : add(ONE, w), b: simple(div(ONE, w)) },
    T1 = isOne(wv) ? R : pow(R, wv),
    steps = []
  let [E1, target] = [E, n.id]
  if (key(T1) !== key(n)) {
    const sub1 = rebuild(n, T1)
    E1 = replace(E, n.id, sub1)
    target = sub1.id
    steps.push(
      step(
        'Known limit',
        `(1 + w)^(1/w) → e when w → 0, so write the power in that shape, with w = ${words(w)}.`,
        E1,
      ),
    )
  }
  const T2 = ided(isOne(wv) ? { ...EE, from: R.id } : pow({ ...EE, from: R.id }, wv)),
    last = replace(E1, target, T2)
  if (!stays({ seen, place, sides }, E1, [find(E1, target)], last, [T2])) return null
  return [...steps, step('Known limit', `(1 + w)^(1/w) → e, because w = ${words(w)} → 0.`, last)]
}

// A polynomial that is 0 at a: (x − a)^m times what is left
function pull(base, a) {
  const c = coefs(base)
  if (!c || c.length < 2) return null
  let [rest, m] = [c, 0],
    [quo, r] = divide(c, a)
  for (; !sign(r); [quo, r] = divide(rest, a)) [rest, m] = [quo, m + 1]
  // (x − p/q)^m = (qx − p)^m / q^m
  const { k, P } = m ? primitive(rest.map((n) => n.over(power(frac(a.bottom), m)))) : {}
  return m ? { m, lin: [frac(-a.top), frac(a.bottom)], k, P } : null
}
// A factor that is 0 at a, as (x − a)^m times what is left. Null if there is nothing to do.
function pulled(fac, a) {
  const p = pull(fac.base, a)
  if (!p) return null
  const lin = link(polyTree(p.lin), fac.base)
  // Already a factor of its own
  if (key(lin) === key(fac.base) && p.k.is(1) && p.P.length === 1) return null
  const out = [{ base: lin, pow: p.m * fac.pow }]
  if (p.P.length > 1) out.push({ base: link(polyTree(p.P), fac.base), pow: fac.pow })
  const shown = build({ sgn: 1, c: p.k, fs: out.map((o) => ({ ...o, pow: o.pow / fac.pow })) })
  return { out, k: p.k, lin, text: `${words(fac.base)} = ${words(shown)}` }
}
// Factor: every part that is 0 at the place gets the factor x − a
function factorRule({ E, entry, place }) {
  const n = entry.node,
    a = place.q
  if (!a || n.op !== '/' || entry.val.form !== '0/0') return null
  const f = flat(n),
    [names, bases, changes] = [[], [], []],
    // Is there a polynomial that is 0 at the place above the line, and one below it?
    zero = (way) => f.fs.some((fac) => fac.pow * way > 0 && pull(fac.base, a)),
    many = (list, one, more) => (list.length > 1 ? more : one)
  let c = f.c
  const fs = f.fs.flatMap((fac) => {
    const r = pulled(fac, a)
    if (!r) return [fac]
    c = c.times(power(r.k, fac.pow))
    names.push(r.lin)
    bases.push(words(fac.base))
    changes.push(r.text)
    return r.out
  })
  if (!changes.length) return null
  // A part such as ln(x) or √x is no polynomial, so then the factor is only in the part that has one.
  const says =
      zero(1) && zero(-1)
        ? `Both are 0 at x = ${place.text}, so ${words(names[0])} is a factor of both.`
        : `${bases.join(' and ')} ${many(bases, 'is', 'are')} 0 at x = ${place.text}, so ${words(names[0])} is a factor of ${many(bases, 'it', 'them')}.`,
    // The new parts get their ids now, so that the next step can point at them.
    after = rebuild(n, build({ ...f, c, fs })),
    steps = [step('Factor', `${says} ${changes.join(' and ')}.`, replace(E, n.id, after))],
    done = cancel(flat(after))
  if (done.gone.length)
    steps.push(
      step('Cancel', cancels(done), replace(steps[0].tree, after.id, build(done.list)), {
        gone: done.gone,
      }),
    )
  return steps
}

// Conjugate: (a − b)(a + b) = a² − b², and a root is gone
const sqrtOf = (t) =>
    t.op === 'f' && t.name === 'sqrt' ? t.a : t.op === '^' && t.b.p === 1 && t.b.q === 2 ? t.a : null,
  hasRoot = (t) => flat(t).fs.some((f) => f.pow === 1 && sqrtOf(f.base))

// The square of a part, without the root: (3√u)² is 9u
function squareOf(t) {
  const f = flat(t)
  return build({
    sgn: 1,
    c: f.c.times(f.c),
    fs: f.fs.map((fac) =>
      abs(fac.pow) === 1 && sqrtOf(fac.base)
        ? { base: sqrtOf(fac.base), pow: fac.pow }
        : { base: fac.base, pow: 2 * fac.pow },
    ),
  })
}
// The same, but tidy: x + 4 − 4 is x
const tidy = (t) => {
  const all = laurent(t)
  return all ? lauTree(all) : settle(strip(t), {})
}
function conjugateRule({ E, entry, place, sides }) {
  const n = entry.node,
    form = entry.val.form,
    gap = form === '∞ − ∞' && '+-'.includes(n.op),
    down = form === '0/0' && '*/'.includes(n.op)
  if (!gap && !down) return null
  const f = flat(n),
    vanish = (T) => look(T, place, sides).vals.every((V) => (V.t === 'F' && isZero(V.v)) || V.t === 'X'),
    pick = gap
      ? hasRoot(n.a) || hasRoot(n.b)
        ? { base: n, pow: 1 }
        : null
      : f.fs.find(
          ({ base, pow }) =>
            abs(pow) === 1 && '+-'.includes(base.op) && (hasRoot(base.a) || hasRoot(base.b)) && vanish(base),
        )
  if (!pick) return null
  const T = pick.base,
    conj = (T.op === '+' ? sub : add)(T.a, T.b),
    raw = sub(squareOf(T.a), squareOf(T.b)),
    D2 = ided(link(tidy(raw), raw)),
    // Multiply the top and the bottom by the conjugate
    first = gap ? { sgn: 1, c: frac(1), fs: [{ base: T, pow: 1, node: T }] } : f,
    sub1 = rebuild(
      n,
      build({ ...first, fs: [...first.fs, { base: conj, pow: 1 }, { base: conj, pow: -1 }] }),
    ),
    steps = [
      step(
        'Conjugate',
        gap
          ? `Multiply and divide by ${words(conj)}, the conjugate of ${words(T)}.`
          : `Multiply the top and the bottom by ${words(conj)}, the conjugate of ${words(T)}.`,
        replace(E, n.id, sub1),
      ),
    ],
    // (a − b)(a + b) is a² − b². The parts are the ones of the line before, with their ids.
    shown = words(raw) === words(D2) ? words(D2) : `${words(raw)} = ${words(D2)}`,
    g = flat(sub1),
    out = { sgn: g.sgn, c: g.c, fs: [] }
  let dropped = false
  for (const fac of g.fs)
    if (fac.base.id === T.id) {
      const dir = sign(frac(fac.pow)),
        mid = { sgn: 1, c: frac(1), fs: [] }
      addFlat(mid, D2, dir)
      out.c = out.c.times(mid.c)
      out.fs.push(...mid.fs)
    } else if (fac.pow * pick.pow > 0 && !dropped && key(fac.base) === key(conj)) dropped = true
    else out.fs.push(fac)
  steps.push(
    step(
      'Conjugate',
      `(a − b)(a + b) = a² − b², so ${held(T)}${held(conj)} is ${shown}.`,
      replace(steps[0].tree, sub1.id, build(out)),
    ),
  )
  return steps
}

// Known limit: write each part that has one as (the known limit) times (what is left).
// Parts that come close to a number when u → 0: sin(u)/u → 1, (1 − cos u)/u² → 1/2. `top` is the part
// as it looks in the known limit, and `sigma` is −1 when it is turned around.
const expOf = (t) => (t.op === 'f' && t.name === 'exp' ? t.a : t.op === '^' && t.a.name === 'e' ? t.b : null),
  arcs = { asin: 'arcsin', atan: 'arctan' },
  // e^u − 1, 1 − cos(u) or a^u − 1: the part before the 1, its known limit, and `down` if it stands behind the 1
  around = (X) => {
    if (expOf(X)) return { u: expOf(X), k: 1, L: ONE, text: '(e^u − 1)/u → 1', down: false }
    if (X.op === 'f' && X.name === 'cos')
      return { u: X.a, k: 2, L: num(1, 2), text: '(1 − cos u)/u² → 1/2', down: true }
    if (
      X.op !== '^' ||
      hasX(X.a) ||
      !hasX(X.b) ||
      X.a.name === 'e' ||
      !(value(exact(X.a)) > 0) ||
      value(exact(X.a)) === 1
    )
      return null
    return {
      u: X.b,
      k: 1,
      L: exact(fn('ln', X.a)),
      text: `(${words(X.a)}^u − 1)/u → ln(${words(X.a)})`,
      down: false,
    }
  }
function standard(t) {
  const is = (u, k, L, text, sigma = 1, top = t, uv = u) => ({ u, k, L, text, sigma, top, uv })
  if (t.op === 'f' && ['sin', 'tan', 'asin', 'atan'].includes(t.name))
    return is(t.a, 1, ONE, `${arcs[t.name] ?? t.name}(u)/u → 1`)
  const ln = 'ln(1 + u)/u → 1',
    { a } = t
  if (t.op === 'f' && t.name === 'ln' && a.op === '+' && (isOne(a.a) || isOne(a.b)))
    return is(isOne(a.a) ? a.b : a.a, 1, ONE, ln)
  if (t.op === 'f' && t.name === 'ln' && a.op === '-' && isOne(a.a))
    return is(neg(a.b), 1, ONE, ln, 1, t, a.b)
  if (t.op !== '-') return null
  for (const [X, other] of [
    [t.a, t.b],
    [t.b, t.a],
  ]) {
    const r = isOne(other) && around(X)
    if (r) {
      const turned = (X === t.a) === r.down
      return is(r.u, r.k, r.L, r.text, turned ? -1 : 1, turned ? (r.down ? sub(ONE, X) : sub(X, ONE)) : t)
    }
  }
  return null
}
// csc, sec and cot are made of sin and cos
const parts = {
  csc: (u) => [[fn('sin', u), false]],
  sec: (u) => [[fn('cos', u), false]],
  cot: (u) => [
    [fn('cos', u), true],
    [fn('sin', u), false],
  ],
}
function knownPlan(n, place, sides) {
  const vanishes = (u) => toZero(u, place, sides),
    good = (p) => standard(p) && vanishes(standard(p).uv),
    made = (fac) => (fac.base.op === 'f' ? parts[fac.base.name]?.(fac.base.a) : null),
    turn = (fac) => made(fac)?.some(([p]) => good(p))
  let f = flat(n),
    turned = false
  // csc(u) is 1/sin(u) and cot(u) is cos(u)/sin(u). Then a part may have a known limit.
  if (f.fs.some(turn)) {
    const out = { sgn: f.sgn, c: f.c, fs: [] }
    for (const fac of f.fs)
      if (turn(fac)) for (const [p, same] of made(fac)) addFlat(out, p, same ? fac.pow : -fac.pow)
      else out.fs.push(fac)
    f = { ...out, fs: sorted(out.fs) }
    turned = true
  }
  const out = { sgn: f.sgn, c: f.c, fs: [] },
    Rs = []
  for (const fac of f.fs) {
    const s = standard(fac.base)
    if (!s || !vanishes(s.uv)) {
      out.fs.push(fac)
      continue
    }
    const up = fac.pow > 0,
      uk = build(flat(s.k === 1 ? s.u : pow(s.u, num(s.k)))),
      // Below the line it is turned around: 3x/sin(3x) is the known limit upside down.
      R = up ? { id: nid(), op: '/', a: s.top, b: uk } : { id: nid(), op: '/', a: uk, b: s.top },
      L = up ? s.L : exact(div(ONE, s.L))
    out.fs.push({ base: R, pow: abs(fac.pow), node: abs(fac.pow) === 1 ? R : null, lead: true })
    addFlat(out, s.u, s.k * fac.pow)
    if (s.sigma < 0 && fac.pow % 2) out.sgn = -out.sgn
    Rs.push({ R, s, L })
  }
  if (!Rs.length) return null
  const done = cancel(out),
    T1 = build(done.list),
    // Put each known limit in the place of its part. A number joins the other numbers of the product,
    // and a 1 that stands among other parts is not written.
    has = done.list.fs.filter(({ base }) => Rs.every(({ R }) => R.id !== base.id)),
    joined = { ...done.list },
    swapped = done.list.fs.flatMap((fac) => {
      const r = Rs.find(({ R }) => R.id === fac.base.id),
        g = r && qOf(r.L)
      if (!r) return [fac]
      if (g && isOne(r.L) && !has.some(({ base }) => hasX(base)))
        return [{ base: { ...r.L, from: r.R.id }, pow: 1 }]
      if (g) {
        joined.c = joined.c.times(power(g, fac.pow))
        return []
      }
      return [{ base: { ...r.L, from: r.R.id }, pow: fac.pow }]
    })
  let T2 = build({ ...joined, fs: swapped })
  // A fraction among the numbers is added up at once: 1/2/3 would be hard to read.
  if (!hasX(T2) && Rs.some(({ L }) => !(isNum(L) && Number.isInteger(L.v)))) T2 = exact(T2)
  return {
    n,
    T1,
    T2,
    reshape: turned || key(T1) !== key(n),
    names: [...new Set(Rs.map(({ s }) => s.text))],
    us: [...new Set(Rs.map(({ s }) => words(s.u)))],
    facts: Rs.map(({ R, L }) => `${words(R)} → ${words(L)}`),
  }
}
// All the parts together, so that parts that need each other are changed at the same time
function useKnown(E, plans, ctx) {
  const names = [...new Set(plans.flatMap((p) => p.names))],
    us = [...new Set(plans.flatMap((p) => p.us))],
    steps = []
  let E1 = E
  const targets = plans.map((p) => {
    if (!p.reshape) return p.n.id
    const sub1 = rebuild(p.n, p.T1)
    E1 = replace(E1, p.n.id, sub1)
    return sub1.id
  })
  if (plans.some((p) => p.reshape))
    steps.push(
      step(
        'Known limit',
        `${names.join(' and ')} when u → 0, so make it look like that, with u = ${us.join(' and u = ')}.`,
        E1,
      ),
    )
  const subs = plans.map((p) => ided(p.T2)),
    last = subs.reduce((all, sub1, i) => replace(all, targets[i], sub1), E1)
  // A known limit that leaves a 0/0 behind has not got anywhere: sin(x)/(sin(x) + x) is for L'Hospital's rule.
  if (look(last, ctx.place, ctx.sides).entries.some((e) => e.val.t === 'X')) return null
  if (
    !stays(
      ctx,
      E1,
      targets.map((id) => find(E1, id)),
      last,
      subs,
    )
  )
    return null
  steps.push(
    step(
      'Known limit',
      `${plans.flatMap((p) => p.facts).join(' and ')}, because ${us.join(' and ')} → 0.`,
      last,
    ),
  )
  return steps
}
function knownRule({ E, entry, seen, place, sides }) {
  const n = entry.node,
    ok = (e) => ['0/0', '0 · ∞'].includes(e.val.form) && '*/'.includes(e.node.op) && safeAbove(E, e.node),
    plan = ok(entry) && knownPlan(n, place, sides)
  if (!plan) return null
  // Often it is the same for several parts of a sum: sin(x)/x − (1 − cos(x))/x², all at once.
  const others = seen.entries
    .filter((e) => e.val.t === 'X' && e !== entry && ok(e))
    .map((e) => knownPlan(e.node, place, sides))
    .filter(Boolean)
  const ctx = { seen, place, sides }
  return useKnown(E, [plan], ctx) ?? (others.length ? useKnown(E, [plan, ...others], ctx) : null)
}

// ── Far out ─────────────────────────────────────────────────────────────────
// How fast a part grows with x: the highest power. A root halves it. Or null, if that is not known.
const waves = ['sin', 'cos', 'atan'],
  isWave = (t) => t.op === 'f' && waves.includes(t.name),
  xTo = (k) => (k.is(0) ? ONE : k.is(1) ? X : pow(X, asNum(k)))
function degree(t) {
  if (!hasX(t)) return frac(0)
  if (t.op === 'x') return frac(1)
  if (t.op === 'neg') return degree(t.a)
  if (t.op === 'f') {
    if (isWave(t)) return frac(0)
    const d = { abs: frac(1), sqrt: frac(1, 2), cbrt: frac(1, 3) }[t.name],
      e = d && degree(t.a)
    return e && e.times(d)
  }
  const [a, b] = [degree(t.a), degree(t.b)]
  if (!a || !b) return null
  if (t.op === '+' || t.op === '-') return sign(a.minus(b)) >= 0 ? a : b
  if (t.op === '*') return a.plus(b)
  if (t.op === '/') return a.minus(b)
  const p = qOf(t.b)
  return p && !hasX(t.b) ? a.times(p) : null
}
// A part divided by x^d: every term of a sum on its own, and every root with its sign. `flips` gets the
// power k of every root of x^(2k) that is −x^k, because x is negative.
function over(t, d, way, flips) {
  if (t.op === 'neg') {
    const u = over(t.a, d, way, flips)
    return u && neg(u)
  }
  if (t.op === '+' || t.op === '-') {
    const [a, b] = [over(t.a, d, way, flips), over(t.b, d, way, flips)]
    return (
      a &&
      b &&
      sum([
        [1, a],
        [t.op === '+' ? 1 : -1, b],
      ])
    )
  }
  const f = flat(t),
    out = { sgn: f.sgn, c: f.c, fs: [] }
  let e = frac(0)
  for (const fac of f.fs) {
    const { base, pow: m } = fac,
      mq = frac(m)
    if (!hasX(base) || isWave(base)) out.fs.push(fac)
    else if (base.op === 'x') e = e.plus(mq)
    else {
      // A sum, a root or a power of a sum: divided by its own highest power
      const [inner, r] = sqrtOf(base)
        ? [sqrtOf(base), frac(1, 2)]
        : base.op === 'f' && base.name === 'cbrt'
          ? [base.a, frac(1, 3)]
          : base.op === '^' && qOf(base.b) && !hasX(base.b)
            ? [base.a, qOf(base.b)]
            : '+-'.includes(base.op)
              ? [base, frac(1)]
              : []
      const g = inner && degree(inner)
      if (!g || !'+-'.includes(inner.op)) return null
      const shift = g.times(r),
        small = over(inner, g, way, flips)
      if (!small) return null
      // On the left side x is negative, and a root of x^(2k) is then −x^k.
      const even = r.bottom % 2n === 0n
      if (way < 0 && !whole(shift) && even) return null
      if (way < 0 && even && whole(shift) && shift.top % 2n !== 0n && mq.top % 2n !== 0n) {
        out.sgn = -out.sgn
        flips.push(shift)
      }
      e = e.plus(shift.times(mq))
      const root = r.is(1)
        ? small
        : r.top === 1n && [2n, 3n].includes(r.bottom)
          ? fn(r.bottom === 2n ? 'sqrt' : 'cbrt', small)
          : pow(small, asNum(r))
      out.fs.push({ base: root, pow: m })
    }
  }
  const rest = e.minus(d)
  if (way < 0 && !whole(rest)) return null
  if (sign(rest)) addFlat(out, xTo(rest.size), sign(rest))
  return build(out)
}
// Divide by the highest power: the top and the bottom by the highest power in the bottom
function divideRule({ E, entry, place }) {
  const n = entry.node
  if (!place.inf || n.op !== '/' || entry.val.form !== '∞/∞') return null
  const d = degree(n.b)
  if (!d || !sign(d) || !degree(n.a)) return null
  const flips = [],
    [a, b] = [over(n.a, d, place.inf, flips), over(n.b, d, place.inf, flips)]
  if (!a || !b) return null
  const sub1 = rebuild(n, link(build(flat(div(a, b))), n)),
    big = words(xTo(d)),
    // Nobody sees a minus sign that comes from nowhere.
    minus = flips.length
      ? ` x is negative here, so √(${words(xTo(flips[0].times(frac(2))))}) = −${words(xTo(flips[0]))}, and a minus sign comes out of the root.`
      : ''
  return [
    step(
      'Divide by the highest power',
      `The highest power in the bottom is ${big}, so divide every term of the top and of the bottom by ${big}.${minus}`,
      replace(E, n.id, sub1),
    ),
  ]
}

// Who wins when parts grow? Exponentials beat powers, and powers beat logarithms. This works for a
// product or a quotient of parts like x^p, ln(x)^l and e^(c·x). `rate` is how fast e^(rate·x) grows.
const rateOf = (t) => {
  const g = expOf(t) ?? (t.op === '^' && !hasX(t.a) && value(exact(t.a)) > 0 ? t.b : null),
    c = g && coefs(g)
  if (!c || c.length !== 2) return null
  return t.op === '^' && t.a.name !== 'e' ? value(exact(fn('ln', t.a))) * Number(c[1]) : Number(c[1])
}
// The size of a product: the rate, the power of x and of ln(x), and its sign. Null if a part is of
// another kind. `exps` are the parts with an exponential, and `first` is the first of them, for the words.
function sizeOf(f, zero) {
  let [rate, p, l, sgn, first] = [0, frac(0), 0, f.sgn, '']
  const exps = []
  for (const { base, pow } of f.fs) {
    const r = zero || !hasX(base) ? null : rateOf(base)
    if (!hasX(base)) {
      const c = value(exact(base))
      if (!real(c) || c === 0) return null
      if (c < 0 && pow % 2) sgn = -sgn
    } else if (base.op === 'x') p = p.plus(frac(pow))
    else if (base.op === '^' && base.a.op === 'x' && qOf(base.b)) p = p.plus(qOf(base.b).times(frac(pow)))
    else if (sqrtOf(base)?.op === 'x') p = p.plus(frac(pow, 2))
    else if (base.op === 'f' && base.name === 'ln' && base.a.op === 'x') l += pow
    else if (r !== null) {
      ;[rate, first] = [rate + pow * r, first || words(base)]
      exps.push({ base, k: pow })
    } else return null
  }
  return { rate, p, l, sgn, first, exps }
}
// With several exponentials, no single one wins. Their product is a number times B^x, and B tells: below 1,
// it shrinks, above 1, it grows, and either way it beats every power of x. Far out to the left, the same
// number is (1/B)^(−x), and it is x that is the large one.
function byBases({ exps, p, l }, far) {
  const step = (i) =>
      exact(
        prod(
          exps.map(({ base, k }) => {
            const g = expOf(base) ?? base.b
            return pow(pow(expOf(base) ? EE : base.a, asNum(coefs(g)[i])), num(k))
          }),
        ),
      ),
    [first, B] = [step(0), step(1)],
    [at, x] = far > 0 ? [B, X] : [exact(div(ONE, B)), neg(X)],
    side = (way) =>
      prod(
        exps
          .filter(({ k }) => k * way > 0)
          .map(({ base, k }) => (abs(k) === 1 ? base : pow(base, num(abs(k))))),
      ),
    both = exps.some(({ k }) => k < 0) ? div(side(1), side(-1)) : side(1),
    times = isOne(first) ? '' : `${words(first)} · `
  return `${words(both)} = ${times}${words(pow(at, x))}, and ${words(at)} ${value(at) > 1 ? '>' : '<'} 1${p.is(0) && !l ? '' : '. It beats every power of x'}`
}

// The heights of a product of such parts, far out or right of 0
function growth(t, place, side) {
  const zero = !place.inf && place.q?.is(0) && side > 0,
    far = place.inf || 1,
    z = (place.inf || zero) && sizeOf(flat(t), zero)
  if (!z) return null
  const { rate, p, l } = z,
    wins = abs(rate) > 1e-12 ? 'exp' : sign(p) ? 'pow' : l ? 'log' : null
  let sgn = z.sgn
  if (!wins || (far < 0 && !whole(p))) return null
  // The sign of x^p on the left side, and of ln(x) just right of 0
  if (far < 0 && p.top % 2n) sgn = -sgn
  if (zero && l % 2) sgn = -sgn
  // e^(c·x) is big for c > 0 far out to the right, and tiny far out to the left.
  const grows = wins === 'exp' ? rate * far > 0 : wins === 'pow' ? sign(p) * (zero ? -1 : 1) > 0 : l > 0,
    // Only a product with ln(x) in it has to do with logarithms. Between powers, the higher one wins.
    why =
      wins === 'exp' && z.exps.length > 1
        ? byBases(z, far)
        : {
            exp: `${z.first} beats every power of x`,
            pow: l
              ? zero
                ? 'x runs to 0 faster than ln(x) runs off'
                : 'Powers of x beat logarithms'
              : zero
                ? 'Near 0, the lower power of x wins'
                : 'Far out, the higher power of x wins',
            log: 'ln(x) grows without end, but very slowly',
          }[wins]
  return { ...(grows ? I(sgn) : F(Z, sgn, 'known')), why }
}

// The terms of a sum, each with its sign
const sumTerms = (S) => {
  const all = [],
    go = (t, w) =>
      t.op === '+' || t.op === '-' ? (go(t.a, w), go(t.b, t.op === '+' ? w : -w)) : all.push({ w, t })
  go(S, 1)
  return all
}
// The parts of a sum, each with how big it gets far out. The biggest part decides. Null if a part is
// not of this kind, or if two parts are equally big.
function growParts(S, side) {
  const terms = sumTerms(S).map(({ w, t: u }) => ({ u, z: sizeOf(flat(u), false), w })),
    key3 = ({ z }) => [z.rate * side, +z.p, z.l],
    bigger = (a, b) => {
      const [x, y] = [key3(a), key3(b)],
        i = x.findIndex((v, k) => abs(v - y[k]) > 1e-12)
      return i < 0 ? null : x[i] > y[i]
    }
  if (terms.length < 2 || terms.some(({ z }) => !z)) return null
  let lead = terms[0]
  for (const x of terms.slice(1)) {
    const g = bigger(x, lead)
    if (g === null) return null
    if (g) lead = x
  }
  if (terms.some((x) => x !== lead && bigger(lead, x) === null)) return null
  return { terms, lead: { ...lead, w: lead.w * lead.z.sgn } }
}
// In a sum of growing or fading parts, the biggest one decides: e^x − x² runs off with e^x
function dominant(t, place, side) {
  const found = place.inf && growParts(t, side)
  if (!found) return null
  const { lead } = found,
    V = ev(lead.u, { place, side, memo: new Map(), entries: [] }),
    why = `${words(lead.u)} is the biggest part and decides`
  if (V.t === 'I') return { ...I(V.s * lead.w), why }
  if (V.t === 'F' && isZero(V.v) && V.s) return { ...F(Z, V.s * lead.w), why }
  return null
}

// Squeeze: a part that stays between two numbers, times a part that goes to 0
const niceQ = (x) => {
    for (let d = 1; d <= 12; d++) if (abs(x * d - Math.round(x * d)) < 1e-9) return frac(Math.round(x * d), d)
    return null
  },
  // Do two sides give the same?
  agree = (a, b) =>
    a.t === b.t &&
    (a.t === 'I'
      ? a.s === b.s
      : a.t === 'F' && (key(a.v) === key(b.v) || abs(a.n - b.n) <= 1e-12 * (1 + abs(a.n))))
function squeezeRule({ E, entry, seen, place, sides }) {
  const n = entry.node
  if (entry.val.how !== 'squeeze') return null
  const f = flat(n),
    out = { sgn: 1, c: frac(1), fs: [] },
    bounds = []
  for (const fac of f.fs) {
    const V = fac.pow > 0 ? seen.memos.map((m) => m.get(fac.base.id)).filter((v) => v && swings(v)) : []
    if (V.length === seen.memos.length)
      bounds.push({ fac, M: max(...V.map((v) => max(abs(v.lo), abs(v.hi)))) })
    else out.fs.push(fac)
  }
  const Mg = bounds
    .map(({ fac, M }) => niceQ(M ** fac.pow))
    .reduce((all, m) => all && m && all.times(m), frac(1))
  if (!bounds.length || !Mg || sign(Mg.minus(frac(1e6))) > 0) return null
  const M = Mg.times(f.c),
    h = ided(build(out)),
    low = look(h, place, sides).vals.every((V) => V.t === 'F' && V.s === 1),
    big = low ? h : fn('abs', h),
    hi = M.is(1) ? big : simple(mul(asNum(M), big)),
    range = { id: nid(), op: 'range', lo: neg(hi), a: n, hi },
    zero = ided({ ...Z, from: n.id }),
    after = replace(E, n.id, zero),
    // The parts above must not mind that this part is only close to 0.
    again = look(replace(after, zero.id, { ...zero, inexact: true }), place, sides)
  if (again.entries.some((e) => e.val.t === 'X')) return null
  if (!seen.vals.every((V, i) => V.t === again.vals[i].t && (!'FI'.includes(V.t) || agree(V, again.vals[i]))))
    return null
  const [lo, up] = [words(range.lo), words(range.hi)],
    names = bounds.map(({ fac }) => words(fac.base)).join(' and ')
  return [
    step(
      'Squeeze',
      `${names} always stays between −${words(asNum(Mg))} and ${words(asNum(Mg))}, so ${words(n)} is trapped between ${lo} and ${up}.`,
      range,
      { aside: true },
    ),
    step(
      'Squeeze',
      `Both ${lo} and ${up} go to 0 as x → ${place.text}, so ${words(n)} is squeezed to 0 as well.`,
      after,
    ),
  ]
}

// Common denominator: 1/x − 1/(x + 1) is one fraction
const hasFraction = (t) => flat(t).fs.some(({ base, pow }) => pow < 0 && hasX(base))
function commonRule({ E, entry, place, sides }) {
  const n = entry.node,
    form = entry.val.form
  let S = null
  if (form === '∞ − ∞' && '+-'.includes(n.op)) S = n
  else if ((form === '0/0' && n.op === '/') || (form === '0 · ∞' && n.op === '*'))
    S = flat(n)
      .fs.map(({ base }) => base)
      .find(
        (b) => '+-'.includes(b.op) && sumTerms(b).some(({ t }) => hasFraction(t)) && toZero(b, place, sides),
      )
  if (!S) return null
  let terms = sumTerms(S)
  if (terms.length < 2 || !terms.some(({ t }) => hasFraction(t))) return null
  const steps = [],
    a = place.q
  let tree = E
  // First the bottoms: x² − 1 is (x − 1)(x + 1), so that equal parts show
  if (a) {
    const names = []
    for (const { t } of terms) {
      const f = flat(t),
        got = f.fs.map((fac) => (fac.pow < 0 ? pulled(fac, a) : null))
      if (got.some(Boolean)) {
        const c = got.reduce((all, r, i) => (r ? all.times(power(r.k, f.fs[i].pow)) : all), f.c)
        names.push(...got.filter(Boolean).map((r) => r.text))
        tree = replace(
          tree,
          t.id,
          ided(build({ ...f, c, fs: f.fs.flatMap((fac, i) => got[i]?.out ?? [fac]) })),
        )
      }
    }
    if (names.length) {
      steps.push({
        rule: 'Factor',
        says: `Factor the bottoms first, so that the common parts show: ${names.join(' and ')}.`,
        tree,
      })
      S = find(tree, S.id)
      terms = sumTerms(S)
    }
  }
  // The same bottom for every term: each bottom factor with the highest power that any term has
  const fs = terms.map(({ w, t }) => ({ w, f: flat(t) })),
    per = fs.map(({ f }) => {
      const m = new Map()
      for (const { base, pow } of f.fs)
        if (pow < 0) m.set(key(base), { base, pow: (m.get(key(base))?.pow ?? 0) - pow })
      return m
    }),
    lcd = new Map()
  for (const m of per) for (const [k, v] of m) if (!lcd.has(k) || lcd.get(k).pow < v.pow) lcd.set(k, v)
  const lc = fs.reduce((all, { f }) => (all * f.c.bottom) / gcd(all, f.c.bottom), 1n),
    top = fs.map(({ w, f }, i) => {
      const missing = [...lcd]
        .map(([k, v]) => ({ base: v.base, pow: v.pow - (per[i].get(k)?.pow ?? 0) }))
        .filter((m) => m.pow > 0)
      return [
        w * f.sgn,
        build({ sgn: 1, c: f.c.times(frac(lc)), fs: [...f.fs.filter((fac) => fac.pow > 0), ...missing] }),
      ]
    }),
    numSum = ided(sum(top)),
    bottom = build({ sgn: 1, c: frac(lc), fs: [...lcd.values()].map(({ base, pow }) => ({ base, pow })) }),
    all = ided(div(numSum, bottom)),
    // In a product, the fraction joins the other factors: (1/x − 1/(x + 1))x² is one fraction.
    whole = n === S ? all : ided(build(flat(replace(find(tree, n.id), S.id, all))))
  tree = replace(tree, n === S ? S.id : n.id, whole)
  steps.push({
    rule: 'Common denominator',
    says: `Give every term the same bottom, ${words(bottom)}, and put the tops together.`,
    tree,
  })
  // Work out the top. In a product, a 1 is not written: x + 1 − x times x² is just x².
  const done = ided(link(tidy(numSum), numSum))
  if (words(done) !== words(numSum))
    steps.push(
      step(
        'Common denominator',
        `Work out the top: ${words(numSum)} = ${words(done)}.`,
        n === S
          ? ided(replace(tree, numSum.id, done))
          : replace(tree, whole.id, ided(build(flat(replace(whole, numSum.id, done))))),
      ),
    )
  return steps
}

// A product with a fraction in it is one fraction: x · 1/(x + 1) is x/(x + 1)
function oneFractionRule({ E, entry }) {
  const n = entry.node
  if (entry.val.form !== '0 · ∞' || n.op !== '*' || ![n.a, n.b].some((t) => t.op === '/')) return null
  const one = rebuild(n, build(flat(n)))
  if (key(one) === key(n)) return null
  return [
    step(
      'Common denominator',
      `Put it over one bottom: ${held(n.a)} · ${held(n.b)} = ${words(one)}.`,
      replace(E, n.id, one),
    ),
  ]
}

// Logarithms: ln(a) − ln(b) is ln(a/b)
function logRule({ E, entry }) {
  const n = entry.node,
    terms = entry.val.form === '∞ − ∞' && '+-'.includes(n.op) && sumTerms(n)
  if (!terms || terms.length < 2 || !terms.every(({ t }) => t.op === 'f' && t.name === 'ln')) return null
  const f = { sgn: 1, c: frac(1), fs: [] }
  for (const { w, t } of terms) addFlat(f, t.a, w)
  const sub1 = ided(fn('ln', build({ ...f, fs: sorted(f.fs) })))
  return [
    step(
      'Rewrite',
      `A ${terms.some(({ w }) => w < 0) ? 'difference of logarithms is the logarithm of a quotient' : 'sum of logarithms is the logarithm of a product'}: ${words(n)} = ${words(sub1)}.`,
      replace(E, n.id, sub1),
    ),
  ]
}

// Far out, sums of exponentials: divide by the one that wins. (2^x + 3^x)/4^x has 3^x/4^x in it.
function expTerm(t, w) {
  const f = flat(t)
  let [b, m] = [null, frac(0)]
  for (const { base, pow } of f.fs) {
    const g = expOf(base) ?? (base.op === '^' && !hasX(base.a) && value(exact(base.a)) > 0 ? base.b : null),
      lin = g && hasX(g) && coefs(g)
    if (!lin || lin.length !== 2 || sign(lin[0]) || b) return null
    ;[b, m] = [expOf(base) ? EE : base.a, lin[1].times(frac(pow))]
  }
  return { w: w * f.sgn, c: f.c, b, m, rate: b ? Number(m) * Math.log(value(exact(b))) : 0 }
}
function expRule({ E, entry, place }) {
  const n = entry.node,
    says = (u) =>
      `${words(u)} is the biggest in the bottom, so divide every term of the top and of the bottom by it.`,
    line = (u, a, b) => [
      step('Divide by the highest power', says(u), replace(E, n.id, rebuild(n, isOne(b) ? a : div(a, b)))),
    ]
  if (!place.inf || n.op !== '/' || !['∞/∞', '0/0'].includes(entry.val.form)) return null
  const parts = [n.a, n.b].map((S) => sumTerms(S).map(({ w, t }) => expTerm(t, w))),
    [N, D] = parts,
    lead =
      !parts.flat().includes(null) &&
      D.reduce((best, t) => (t.rate * place.inf > best.rate * place.inf ? t : best))
  if (
    lead?.b &&
    parts.flat().some((t) => t.b) &&
    !D.some((t) => t !== lead && abs(t.rate - lead.rate) < 1e-9)
  ) {
    const e = (m) => pow(EE, lauTree(new Map([[1, m]]))),
      // The part, over the biggest one, as a number times what is left of the exponential
      growthOf = (b, m) => {
        if (!b && lead.b === EE) return e(opp(lead.m))
        if ((b ?? EE) === EE && lead.b === EE) return sign(m.minus(lead.m)) ? e(m.minus(lead.m)) : null
        const base = exact(div(b ? pow(b, asNum(m)) : ONE, pow(lead.b, asNum(lead.m))))
        return isOne(base) ? null : pow(base, X)
      },
      part = ({ w, c, b, m }) => {
        const [k, growth] = [c.over(lead.c), growthOf(b, m)],
          top = [...(k.is(1) && growth ? [] : [asNum(k)]), ...(growth ? [growth] : [])]
        return [w, prod(top.length ? top : [ONE])]
      },
      [a, b] = [N, D].map((S) => ided(sum(S.map(part))))
    return line(pow(lead.b, lauTree(new Map([[1, lead.m]]))), a, b)
  }
  // Other growing parts: every term over the biggest one at the bottom. A logarithm on the top is
  // better left to L'Hospital's rule: ln(x + 1)/(x + 2) is a plain quotient, and 1/(x + 1) is what it needs.
  const found = growParts(n.b, place.inf)
  if (!found || [...nodes(n.a)].some((u) => u.op === 'f' && ['ln', 'log'].includes(u.name))) return null
  const part = (S) => sum(sumTerms(S).map(({ w, t }) => [w, simple(div(t, found.lead.u))]))
  return line(found.lead.u, ...[n.a, n.b].map((S) => ided(part(S))))
}

// L'Hospital's rule: a quotient of 0/0 or ∞/∞ keeps its limit when top and bottom are differentiated.
// tan, cot, sec and csc are written with sin and cos first.
const splits = {
    tan: (a) => div(fn('sin', a), fn('cos', a)),
    cot: (a) => div(fn('cos', a), fn('sin', a)),
    sec: (a) => div(ONE, fn('cos', a)),
    csc: (a) => div(ONE, fn('sin', a)),
  },
  trigSplit = (t) => {
    if (!t.a) return t
    const u = { ...t, a: trigSplit(t.a), ...(t.b && { b: trigSplit(t.b) }) }
    return t.op === 'f' && splits[t.name] ? splits[t.name](u.a) : u
  }
function deriveStep(E, n, top, bottom, intro, easier) {
  let d
  try {
    d = [top, bottom].map((t) => derive(strip(t)))
  } catch {
    return null
  }
  const raw = div(...d),
    next = simple(raw)
  if (easier && easier(next)) return null
  // The quotient of the slopes comes first. What cancels in it is a line of its own: that is often
  // the very reason why the limit exists.
  const after = rebuild(n, link(raw, n)),
    done = cancel(flat(after)),
    steps = [
      step(
        "L'Hospital's rule",
        `${intro}: (${words(top)})′ = ${words(d[0])} and (${words(bottom)})′ = ${words(d[1])}.`,
        replace(E, n.id, done.gone.length ? after : rebuild(n, link(next, n))),
        { lh: true },
      ),
    ]
  if (done.gone.length)
    steps.push(
      step('Cancel', cancels(done), replace(steps[0].tree, after.id, build(done.list)), { gone: done.gone }),
    )
  return steps
}
function lhRule({ E, entry, lh, place, sides }) {
  const n = entry.node,
    form = entry.val.form
  if (lh >= 3 || !linearAbove(E, n)) return null
  if ([...nodes(n)].some((u) => u.op === 'f' && (u.name === 'abs' || u.name === 'step'))) return null
  if (n.op === '/' && ['0/0', '∞/∞'].includes(form))
    return deriveStep(
      E,
      n,
      n.a,
      n.b,
      `${form} says nothing, so differentiate the top and the bottom, each on its own`,
    )
  if (n.op !== '*' || form !== '0 · ∞') return null
  // A product 0 · ∞ is a quotient if one part goes below the line, as its reciprocal. It has to be
  // easier after the step.
  const hard = (next) => look(ided(next), place, sides).entries.some((e) => e.val.t === 'X')
  for (const [top, down] of [
    [n.b, n.a],
    [n.a, n.b],
  ]) {
    const [p, q] = [trigSplit(top), simple(div(ONE, trigSplit(down)))]
    for (const made of [div(p, q), simple(div(p, q))]) {
      const cand = ided(made)
      if (
        cand.op !== '/' ||
        !look(cand, place, sides).entries.some(
          (e) => e.node.id === cand.id && ['0/0', '∞/∞'].includes(e.val.form),
        )
      )
        continue
      const says = `${form} says nothing, so write it as the quotient ${words(cand)} and differentiate the top and the bottom, each on its own`,
        steps = deriveStep(E, n, cand.a, cand.b, says, hard)
      if (steps) return steps
    }
  }
  return null
}

const RULES = [
  cancelRule,
  powerRule,
  conjugateRule,
  factorRule,
  logRule,
  commonRule,
  oneFractionRule,
  knownRule,
  divideRule,
  expRule,
  squeezeRule,
  lhRule,
]

// ── A check with numbers ────────────────────────────────────────────────────
// Numbers prove nothing, but they can show that something is wrong. So they have the last word
// against an answer, never for it. A number is only believed when it hardly changes if x is
// moved a tiny bit, because otherwise it is mostly rounding. `careful` tells how far off one is.
function heights(tree, place, s) {
  const f = careful(tree),
    out = []
  for (let k = 1; k <= 8; k++) {
    const x = place.inf ? place.inf * 10 ** k : place.n + (s * max(1, abs(place.n))) / 10 ** k,
      off = place.inf || Number.isInteger(place.n * 64) ? 0 : 2.3e-16 * abs(place.n),
      [y, wrong] = f(x, max(off, 1.2e-16 * abs(x)))
    if (abs(y) === Infinity) out.push({ k, y, big: true })
    else if (!real(y)) out.push({ k, y: NaN })
    else if (wrong <= 1e-6 * abs(y) && (y !== 0 || wrong === 0)) out.push({ k, y, off: wrong })
  }
  return out
}
// What the heights seem to do: settle, run away, swing, or nothing at all. Null when it is not clear.
function seems(tree, place, s) {
  const all = heights(tree, place, s),
    ok = all.filter(({ y }) => real(y)),
    ys = ok.map(({ y }) => y),
    over = all.find(({ big }) => big)
  // Too big for a computer: it must have been growing already
  if (over && ys.length > 1 && ys.at(-1) * over.y > 0 && abs(ys.at(-1)) > 2 * abs(ys.at(-2)))
    return { kind: over.y > 0 ? 'up' : 'down' }
  if (all.length && !ok.length)
    return all.length > 4 && all.every(({ y }) => Number.isNaN(y)) ? { kind: 'void' } : null
  // Heights without a value in between, or too few of them: not clear
  if (ys.length < 3 || all.some(({ y, k }) => Number.isNaN(y) && k > ok[0].k)) return null
  // Settling: the steps get smaller, and again smaller. With only three heights, that is enough.
  const [z, a, b, c] = ys.length < 5 ? [NaN, ...ys.slice(-3)] : ys.slice(-4),
    [e0, d1, d2] = [abs(a - z), abs(b - a), abs(c - b)],
    size = 1 + abs(c),
    spread = max(...ys.slice(-5)) - min(...ys.slice(-5))
  if (ys.length < 5)
    return abs(c) < 1e12 && d2 <= 0.3 * d1 + 1e-11 * size
      ? { kind: 'settles', y: c, off: d2 * 3 + 1e-9 * size }
      : null
  if (abs(c) < 1e12 && d2 <= 0.55 * d1 + 1e-11 * size && d1 <= 0.8 * e0 + 1e-11 * size)
    return { kind: 'settles', y: c, off: d2 * 2 + 1e-9 * size }
  const rising = (c - b) * (b - a) > 0 && (b - a) * (a - z) > 0 && abs(c) > abs(b) && abs(b) > abs(a)
  if (rising && abs(c) >= 5 && d2 >= 0.9 * d1) return { kind: c > 0 ? 'up' : 'down' }
  return spread > 0.2 * size && d2 > 0.3 * size ? { kind: 'wild' } : null
}
// 'bad' when the numbers clearly say something else than the answer
export function check(tree, place, sides, limit) {
  const seen = sides.map((s) => seems(tree, place, s)),
    near = (y, off) => abs(y - limit.value) <= max(0.02 * (1 + abs(limit.value)), 3 * off),
    bad = seen.some((c) => {
      if (!c) return false
      if (limit.kind === 'number')
        return (
          (c.kind === 'settles' && !near(c.y, c.off)) ||
          ['up', 'down', 'void'].includes(c.kind) ||
          (c.kind === 'wild' && abs(limit.value) < 1e6)
        )
      if (limit.kind === 'up' || limit.kind === 'down')
        return (
          (c.kind === 'settles' && abs(c.y) < 1e3) ||
          c.kind === (limit.kind === 'up' ? 'down' : 'up') ||
          c.kind === 'void'
        )
      return false
    })
  if (!bad && limit.kind === 'none' && seen.every(Boolean)) {
    // Both sides found the same number, or ran off the same way: then there was a limit.
    const [l, r] = seen
    if (
      l.kind === 'settles' &&
      (!r || (r.kind === 'settles' && abs(l.y - r.y) <= 3 * (l.off + r.off) + 1e-7 * (1 + abs(l.y))))
    )
      return 'bad'
    if ((l.kind === 'up' || l.kind === 'down') && seen.every((c) => c.kind === l.kind)) return 'bad'
  }
  return bad ? 'bad' : seen.every(Boolean) ? 'good' : 'unsure'
}

// ── The solution ────────────────────────────────────────────────────────────
// A solution is a list of lines. Every line has the whole expression after one step, the name of the
// rule, and a sentence that says why. `after` is the line that it grows out of: mostly the one
// before, but not for the lines of the left side and of the right side, which both start at the
// same place. `gone` are the ids of parts in that line which cancel here.
export const CANNOT = 'The page cannot solve this one by hand.'
const INF = { op: 'num', v: Infinity, name: '∞' },
  inf = (s) => (s < 0 ? neg(INF) : INF),
  way = (s) => (s < 0 ? 'left' : 'right'),
  rises = (s) => (s > 0 ? 'rises' : 'falls'),
  tiny = (s) => (s < 0 ? 'a tiny negative number' : s > 0 ? 'a tiny positive number' : 'tiny'),
  huge = (s) => (s < 0 ? 'hugely negative' : 'hugely positive'),
  none = (text) => ({ op: 'text', text }),
  // x with the number in its place. The number remembers which x it replaces.
  subst = (t, place) => {
    if (t.op === 'x') return { ...place.tree, from: t.id }
    const u = { ...t }
    for (const k of KEYS) if (t[k]) u[k] = subst(t[k], place)
    // −0 is 0
    return u.op === 'neg' && isZero(u.a) ? { ...u.a, id: t.id } : u
  },
  // What a part of the solution found: number, up, down or none, and for none the reasons.
  NONE = (reason, phrase = 'never settles') => ({ kind: 'none', reason, phrase }),
  said = (r) =>
    r.kind === 'number'
      ? `heads to ${words(r.v)}`
      : r.kind === 'up'
        ? 'grows without end'
        : r.kind === 'down'
          ? 'falls without end'
          : r.phrase,
  near = (a, b) => key(a) === key(b) || abs(value(a) - value(b)) <= 1e-12 * (1 + abs(value(a))),
  sameFound = (l, r) => l.kind === r.kind && (l.kind !== 'number' || near(l.v, r.v)),
  // The words for two sides that do not agree
  split = (l, r) => `From the left it ${said(l)}, from the right it ${said(r)}`,
  nothing = (l, r) =>
    `${split(l, r)}: ${[l, r].some((x) => x.phrase === 'has no values') ? 'both sides need values' : 'one number cannot be both'}, so there is no limit.`

// Plugging in gives 1/0 or tan(π/2): there is no number at all.
const noValue = (t) => {
  try {
    exact(t)
  } catch (e) {
    return e instanceof Cannot && ['zero', 'pole'].includes(e.message) && 'no value'
  }
}

export function solve(tree, { at = '0', side = 'both', values = {}, text } = {}) {
  counter = 0
  const place = placeOf(at),
    sides = place.inf ? [place.inf] : side === 'left' ? [-1] : side === 'right' ? [1] : [-1, 1],
    lines = [],
    E0 = ided(settle(tree, values)),
    result = {
      text: text ?? words(E0),
      at: { text: place.text, value: place.n },
      side: place.inf ? 'both' : side,
      limit: null,
      lines,
    }

  // Add a line. What comes back is the tree that the next line grows out of.
  const emit = (E, rule, says, base, more = {}) => {
    const t = ided(E),
      line = {
        rule,
        says,
        after: base.after,
        side: base.side,
        lim: hasX(t) && t.op !== 'range',
        tree: t,
        text: words(t),
        gone: more.gone ?? [],
      }
    if (more.join) line.join = more.join
    // What plugging the place in gives, while that says nothing: 0/0 and the like, or no value at all
    const form =
      line.lim &&
      !place.inf &&
      (look(t, place, base.sides).entries.find((e) => e.val.t === 'X')?.val.form ??
        (!lines.length && noValue(subst(t, place))))
    if (form) line.test = { text: words(ided(subst(t, place))), form }
    lines.push(line)
    base.after = lines.length - 1
    return t
  }
  const far = (s) => (place.inf ? `As x ${place.inf > 0 ? 'grows' : 'falls'}, ` : `From the ${way(s)}, `)

  // ── Why something runs away ──
  // The part where it starts, with the words that a teacher would use
  function blame(E, memo, s) {
    const root = memo.get(E.id),
      end = (t, V) => (t.id === E.id ? '' : ` So ${words(E)} ${rises((root ?? V).s)} without end.`),
      why = [...nodes(E)].find((t) => memo.get(t.id)?.why && memo.get(t.id).t === 'I')
    if (why) return `${memo.get(why.id).why}, so ${words(why)} ${rises(memo.get(why.id).s)} without end.`
    if (place.inf) {
      const [a, b] = [E.a && memo.get(E.a.id), E.b && memo.get(E.b.id)]
      if (E.op === '/' && a?.t === 'I' && b?.t === 'F')
        return `${far(s)}the top ${rises(a.s)} without end and the bottom settles on ${words(b.v)}, so ${words(E)} ${rises(root.s)} without end.`
      return `${far(s)}${words(E)} ${rises(root.s)} without end.`
    }
    for (const t of nodes(E)) {
      const V = memo.get(t.id)
      if (V?.t !== 'I' || kids(t).some((k) => memo.get(k.id)?.t === 'I')) continue
      const sign = (u, fallback) => memo.get(u.id)?.s ?? fallback
      if (t.op === '/') {
        // The sign of the whole depends on the top as well, so it is named, unless it is 1.
        const top = memo.get(t.a.id),
          said =
            top?.t === 'F' && !isOne(t.a) ? `the top is ${hasX(t.a) ? 'near ' : ''}${words(top.v)} and ` : ''
        return `${far(s)}${said}${words(t.b)} is ${tiny(sign(t.b, 0))}, so ${words(t)} is ${huge(V.s)}.${end(t, V)}`
      }
      if (t.op === '^') return `${far(s)}${words(t.a)} is tiny, so ${words(t)} is ${huge(V.s)}.${end(t, V)}`
      if (t.op === 'f' && t.name === 'ln')
        return `${far(s)}${words(t.a)} is ${tiny(sign(t.a, 1))}, so its log is ${huge(V.s)}.${end(t, V)}`
      if (t.op === 'f') return `${far(s)}${words(t)} shoots ${V.s > 0 ? 'up' : 'down'}.${end(t, V)}`
      return `${far(s)}${words(t)} ${rises(V.s)} without end.${end(t, V)}`
    }
    return `${far(s)}the heights ${rises(root.s)} without end.`
  }

  // ── The lines that end a solution ──
  // What each side does: a number, ∞, −∞, or nothing that settles
  const found = (E, V, s) => {
    if (V.t === 'F') return { kind: 'number', v: V.v }
    if (V.t === 'I') return { kind: V.s > 0 ? 'up' : 'down' }
    if (V.t === 'A')
      return NONE(
        `${words(E)} has no values ${place.inf ? 'out there' : `on the ${way(s)} of ${place.text}`}`,
        'has no values',
      )
    return NONE(`${words(E)} keeps swinging, and never settles`, 'keeps swinging')
  }
  function conclude(E, seen, sides, base, lh) {
    const vals = seen.vals,
      one = vals.length === 1,
      res = vals.map((V, i) => found(E, V, sides[i])),
      after = base.after
    if (vals.some((V) => 'UXB'.includes(V.t))) throw new Cannot('unknown')
    // L'Hospital's rule only says something when the new quotient has a limit.
    if (lh && res.some((r) => r.kind === 'none')) throw new Cannot("L'Hospital's rule does not decide it")
    // The same on both sides: a number, or ∞ or −∞
    if (one || agree(vals[0], vals[1])) {
      const [r] = res,
        s = vals[0].s
      if (r.kind === 'number') {
        // The steps have to give the number that the heights gave.
        const v = plug(E, seen, base)
        if (!near(v, r.v)) throw new Cannot('the steps and the heights give different numbers')
        return { ...r, v }
      }
      if (r.kind === 'up' || r.kind === 'down') {
        if (place.inf) emit(inf(s), 'Known limit', blame(E, seen.memos[0], sides[0]), base)
        else if (one) emit(inf(s), 'Look at each side', blame(E, seen.memos[0], sides[0]), base)
        else {
          const ends = sides.map((s2, i) => {
              emit(inf(s), 'Look at each side', blame(E, seen.memos[i], s2), { after, side: way(s2) })
              return lines.length - 1
            }),
            [go, to] = s > 0 ? ['rise', '∞'] : ['fall', '−∞']
          emit(
            inf(s),
            'Look at each side',
            `Both sides ${go} without end, so the limit is ${to}.`,
            { after, side: 'both' },
            { join: ends },
          )
        }
        return r
      }
    }
    // One side, or two sides that say the same thing about why there is no limit
    if (one || res.every((r) => r.kind === 'none' && r.reason === res[0].reason)) {
      const [r] = res,
        says = r.kind === 'none' ? `${r.reason}. So there is no limit.` : 'No limit.'
      emit(none(r.phrase === 'has no values' ? 'no values' : 'no limit'), 'Look at each side', says, base)
      return r.kind === 'none' ? NONE(r.reason, r.phrase) : r
    }
    // Two sides that say something else: one line for each, and then the verdict
    for (const [i, s] of sides.entries()) {
      const r = res[i]
      emit(
        r.kind === 'number' ? r.v : r.kind === 'none' ? none('no values') : inf(r.kind === 'up' ? 1 : -1),
        'Look at each side',
        r.kind === 'number'
          ? `From the ${way(s)}, ${words(E)} heads to ${words(r.v)}.`
          : r.kind === 'none'
            ? `${r.reason}.`
            : blame(E, seen.memos[i], s),
        { after, side: way(s) },
      )
    }
    emit(none('no limit'), 'Look at each side', nothing(...res), { after, side: 'both' })
    return NONE(split(...res))
  }

  // Plug in the place, and work out the number
  function plug(E, seen, base) {
    let t = E
    // Parts that run to a number: 1/x → 0, e^(−x) → 0, arctan(x) → π/2. All sides must agree on it.
    const known = seen.entries.filter(
        (e) =>
          e.val.t === 'F' &&
          e.val.how === 'known' &&
          seen.memos.every((m) => m.get(e.node.id)?.t === 'F' && key(m.get(e.node.id).v) === key(e.val.v)),
      ),
      top = known.filter((e) => !known.some((o) => o !== e && find(o.node, e.node.id)))
    if (top.length) {
      for (const { node, val } of top) t = replace(t, node.id, { ...val.v, from: node.id })
      const uniq = (key) => [...new Set(top.map(({ val }) => val[key]).filter(Boolean))].join(' and '),
        facts = [...new Set(top.map(({ node, val }) => `${words(node)} → ${words(val.v)}`))].join(' and '),
        [why, because] = [uniq('why'), uniq('because')],
        when = place.inf > 0 ? 'grows' : place.inf < 0 ? 'falls' : 'comes closer'
      emit(
        t,
        'Known limit',
        why ? `${why}: ${facts}.` : because ? `${facts}, because ${because} → 0.` : `As x ${when}, ${facts}.`,
        base,
      )
      t = ided(t)
    }
    if (!place.inf && hasX(t))
      t = emit(
        subst(t, place),
        'Plug in',
        `Nothing breaks at x = ${place.text}, so just put ${place.text} in for x.`,
        base,
      )
    // Far out, an x that is left means that a part ran to a number without a known limit for it
    if (place.inf && hasX(t)) throw new Cannot('x is left')
    const v = exact(t)
    if (words(v) !== words(t))
      emit(
        v,
        'Plug in',
        hasX(E) || top.length
          ? 'Now only a calculation is left.'
          : 'No x is left, so this is just a calculation.',
        base,
      )
    // A number that does not change with x
    else if (lines.length === 1) emit(v, 'Plug in', `There is no x in it, so it is always ${words(v)}.`, base)
    return v
  }

  // ── Absolute value and step: each side by itself ──
  // Where g is 0 at the place, |g| and step(g) are not the same on the two sides.
  const switches = (E, seen, sides) =>
    [...nodes(E)].filter((t) => {
      const vs = seen.memos.map((m) => m.get(t.a?.id))
      return (
        t.op === 'f' &&
        (t.name === 'abs' || t.name === 'step') &&
        vs.every((V) => V?.t === 'F' && isZero(V.v) && V.s) &&
        (sides.length === 1 || vs[0].s !== vs[1].s)
      )
    })
  // E as it is on one side: |g| is g or −g, and step(g) is 1 or 0
  function resolve(E, list, memo, s) {
    const told = []
    let t = E
    for (const node of list) {
      const below = memo.get(node.a.id).s < 0,
        by = node.name === 'abs' ? (below ? neg(node.a) : node.a) : { ...num(below ? 0 : 1), from: node.id }
      t = replace(t, node.id, by)
      told.push(
        `${words(node.a)} is ${below ? 'below' : 'above'} 0, so ${node.name === 'abs' ? `${words(node)} = ${words(by)}` : `${words(node)} is ${below ? 0 : 1}`}`,
      )
    }
    return [t, `From the ${way(s)}, ${[...new Set(told)].join(', and ')}.`]
  }
  // Every side as a solution of its own, from the line where they part. `split` says how: the
  // sides get their own expression, or only one side is looked at because the other has no values.
  function branch(E, list, seen, base) {
    const { after, sides } = base,
      [ends, res] = [[], []]
    for (const [i, s] of sides.entries()) {
      const b = { after, side: sides.length === 1 ? base.side : way(s), sides: [s] },
        [t, says] = list ? resolve(E, list, seen.memos[i], s) : [E]
      res.push(run(list ? emit(t, 'Look at each side', says, b) : t, [s], b))
      ends.push(b.after)
    }
    return sides.length === 1 ? res[0] : verdict(res, base, after, ends)
  }
  // Two sides, one answer or none
  function verdict(res, base, after, ends) {
    const [l, r] = res,
      b = { after, side: 'both' }
    if (sameFound(l, r) && l.kind !== 'none') {
      const what = l.kind === 'number' ? words(l.v) : l.kind === 'up' ? '∞' : '−∞'
      emit(
        l.kind === 'number' ? l.v : inf(l.kind === 'up' ? 1 : -1),
        'Look at each side',
        `Both sides agree: ${what}. That is the limit.`,
        b,
        { join: ends },
      )
      return l
    }
    emit(none('no limit'), 'Look at each side', nothing(l, r), b, { join: ends })
    return NONE(split(l, r))
  }

  // ── The main loop ──
  // Look at the expression, and do the first thing that has to be done.
  function run(E, sides, base) {
    let lh = 0
    const tried = new Set([key(E)])
    base.sides = sides
    for (let round = 0; round < 16; round++) {
      const seen = look(E, place, sides),
        zeroes = (id) =>
          seen.memos.every((m) => m.get(id)?.t === 'F' && m.get(id).s === 0 && isZero(m.get(id).v)),
        needs = seen.entries.filter((e) => e.val.t === 'X'),
        list = place.inf ? [] : switches(E, seen, sides),
        // The parts that are 0 for every x go first
        gone = seen.entries.find((e) => e.zero && zeroes(e.node.id) && !zeroes(parentOf(E, e.node.id)?.id))
      if (gone) {
        E = emit(
          replace(E, gone.node.id, { ...Z, from: gone.node.id }),
          'Rewrite',
          `${words(gone.node)} is 0 for every x ${place.inf ? 'far out' : 'close to ' + place.text}.`,
          base,
        )
        continue
      }
      if (list.length && (needs.length || (sides.length === 2 && !agree(seen.vals[0], seen.vals[1]))))
        return branch(E, list, seen, base)
      const todo = [...needs, ...seen.entries.filter((e) => e.val.how === 'squeeze')]
      if (
        sides.length === 2 &&
        seen.vals.some((V) => V.t === 'A') &&
        seen.vals.some((V) => V.t !== 'A') &&
        todo.length
      )
        return branch(E, null, seen, base)
      if (!todo.length) return conclude(E, seen, sides, base, lh)
      // The first thing that a rule can do
      let steps = null
      for (const entry of todo)
        if ((steps = RULES.reduce((got, rule) => got ?? rule({ E, entry, seen, place, sides, lh }), null)))
          break
      if (!steps) throw new Cannot(`no rule: ${todo[0].val.form} at ${words(todo[0].node)}`)
      for (const st of steps) {
        const keep = base.after,
          t = emit(st.tree, st.rule, st.says, base, st)
        if (st.lh) lh++
        // A line on the side (an inequality) does not lead on: the next line grows out of the same one.
        if (st.aside) base.after = keep
        else E = t
      }
      // Going round in circles is no solution.
      if (tried.has(key(E))) throw new Cannot('loop')
      tried.add(key(E))
    }
    throw new Cannot('too long')
  }

  // ── Solve, and check with numbers ──
  try {
    const base = { after: -1, side: result.side, sides },
      when = place.inf
        ? place.inf > 0
          ? 'grows without end'
          : 'falls without end'
        : `comes close to ${place.text}`,
      from = place.inf || sides.length > 1 ? '' : ` from the ${way(sides[0])}`,
      E = emit(E0, '', `What does ${words(E0)} get close to when x ${when}${from}?`, base),
      res = run(E, sides, base)
    result.limit = limitOf(res)
    // Numbers have the last word against an answer.
    result.check = check(E0, place, sides, result.limit)
    if (result.check === 'bad') throw new Cannot('the numbers do not agree')
  } catch (e) {
    lines.splice(1)
    lines.push({
      rule: '',
      says: CANNOT,
      after: 0,
      side: result.side,
      lim: false,
      tree: { ...none('?'), id: 'n0' },
      text: '?',
      gone: [],
    })
    // A mistake in this page also ends here, and never in a wrong answer.
    result.limit = {
      kind: 'cannot',
      text: '?',
      value: NaN,
      reason: CANNOT,
      why: e instanceof Cannot ? e.message : `bug: ${e.message}`,
    }
  }
  return result
}
function limitOf(res) {
  if (res.kind === 'number') return { kind: 'number', text: words(res.v), value: value(res.v), tree: res.v }
  if (res.kind === 'up') return { kind: 'up', text: '∞', value: Infinity }
  if (res.kind === 'down') return { kind: 'down', text: '−∞', value: -Infinity }
  return { kind: 'none', text: 'none', value: NaN, reason: res.reason }
}
// The same for a text that somebody typed
export const solveText = (text, opts = {}) => solve(read(text).tree, { ...opts, text })

// What a film needs for the step into line i: the nodes that stay (they move to their new place),
// the new ones, those that leave, and where each new node came from
export function moves({ lines }, i) {
  const [line, before] = [lines[i], lines[lines[i].after]],
    ids = (t) => (t ? [...nodes(t)].map((u) => u.id) : []),
    [now, then] = [ids(line.tree), ids(before?.tree)]
  return {
    stay: now.filter((id) => then.includes(id)),
    fresh: now.filter((id) => !then.includes(id)),
    leave: then.filter((id) => !now.includes(id)),
    gone: line.gone,
    from: Object.fromEntries(
      [...nodes(line.tree)].filter((u) => u.from && !then.includes(u.id)).map((u) => [u.id, u.from]),
    ),
  }
}
