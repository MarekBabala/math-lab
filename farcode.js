// The Python program of "To Infinity and Beyond": a table of heights, and what SymPy finds far out
import { known, pythonStart } from './calculus.js'
import { hasX } from './functions.mjs'

// A number to the power x, such as 2^x: SymPy can get its limit wrong at −∞.
const growing = (t) =>
  (t.op === '^' && !hasX(t.a) && hasX(t.b) && t.a.name !== 'e') ||
  (!!t.a && growing(t.a)) ||
  (!!t.b && growing(t.b))

export function program(s, { kind, slant }) {
  const minus = s.way < 0 ? '-' : '',
    infinity = `${minus}sp.oo`,
    { own } = known(s),
    // A constant is a number of Python, and a number has no subs.
    constant = !hasX(own),
    exp = s.way < 0 && growing(own),
    g = exp ? 'g' : 'f'
  if (kind === 'none')
    return `${pythonStart(s)}\n\nprint("f has no heights at this end, so there is nothing to find.")`
  return `${pythonStart(s)}${constant ? '\nf = sp.sympify(f)   # a constant is a number, not yet an expression' : ''}

print("x           f(x)")
for n in [1, 2, 3, 4]:
    place = ${minus}10**n
    print(f"{place:<11} {sp.N(f.subs(x, place), 9)}")

# SymPy works with the formula and finds the exact limit.${
    exp
      ? `
# For a number to the power x it needs exp(x log(2)) at -oo, which is the same.
g = f.replace(lambda e: e.is_Pow and e.exp.has(x) and not e.base.has(x), lambda e: sp.exp(e.exp * sp.log(e.base)))`
      : ''
  }
limit = sp.limit(${g}, x, ${infinity})
print("Limit for x -> ${minus}oo:", limit)${
    kind === 'wiggles'
      ? `
if isinstance(limit, sp.AccumBounds):
    print("The heights swing between", limit.min, "and", limit.max, "for ever: no limit.")
elif limit.has(sp.AccumBounds):
    print("The heights keep swinging, and the swings grow: no limit.")`
      : ''
  }${
    slant
      ? `

# No flat line? Then f(x) divided by x heads for the slope m of a line that f follows.
m = sp.limit(${g} / x, x, ${infinity})
q = sp.limit(${g} - m * x, x, ${infinity})
print("f follows the line y =", m * x + q)`
      : ''
  }`
}
