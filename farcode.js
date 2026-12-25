// The Python program of "Infinity and beyond": a table of heights, and what SymPy finds far out
import { pythonStart } from './calculus.js'

export function program(s, { kind, slant }) {
  const minus = s.way < 0 ? '-' : '',
    infinity = `${minus}sp.oo`
  if (kind === 'none')
    return `${pythonStart(s)}\n\nprint("f has no heights at this end, so there is nothing to find.")`
  return `${pythonStart(s)}

print("x           f(x)")
for n in [1, 2, 3, 4]:
    place = ${minus}10**n
    print(f"{place:<11} {sp.N(f.subs(x, place), 9)}")

# SymPy works with the formula and finds the exact limit.
limit = sp.limit(f, x, ${infinity})
print("Limit for x -> ${minus}oo:", limit)${
    kind === 'wiggles'
      ? `
if isinstance(limit, sp.AccumBounds):
    print("The heights swing between", limit.min, "and", limit.max, "for ever: no limit.")`
      : ''
  }${
    slant
      ? `

# No flat line? Then f(x) divided by x heads for the slope m of a line that f follows.
m = sp.limit(f / x, x, ${infinity})
q = sp.limit(f - m * x, x, ${infinity})
print("f follows the line y =", m * x + q)`
      : ''
  }`
}
