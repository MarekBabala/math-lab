// The Python program of Functions: the same move in SymPy, with exact numbers.
import { nice, pythonStart, pythonPlace, pythonFloat } from './calculus.js'

const { abs, round } = Math,
  // An exact place for SymPy: π/2 and √3 by name, a decimal for the rest
  exact = (p) =>
    abs(p * p - round(p * p)) < 1e-9 && round(p * p) > 1 && !Number.isInteger(p)
      ? `${p < 0 ? '-' : ''}sp.sqrt(${round(p * p)})`
      : nice(p).includes('π')
        ? pythonPlace(p)
        : pythonFloat(p)
// A number of a dial: thirds and sixths are exact, because 0.333333333333 is not 1/3
const dial = (n) =>
  abs(n * 6 - round(n * 6)) < 1e-9 && abs(n * 2 - round(n * 2)) > 1e-9
    ? `sp.Rational(${round(n * 6)}, 6)`
    : pythonPlace(n)
// `list` are the points of f, `A` is the one of the first handle, `smooth` tells if f has a slope there,
// and `ends` are the two ends of an area, if there is one.
export function program(s, { numbers, list, A, smooth, ends }) {
  if (!A) return `${pythonStart(s)}\n\nprint("f has no heights, so there is nothing to move.")`
  return `${pythonStart(s)}
a, b, c, d = sp.sympify([${numbers.map(dial).join(', ')}])   # the four dials
g = a * f.subs(x, b * (x - c)) + d   # g(x) = a·f(b(x − c)) + d
print("g(x) =", sp.expand(g))

# A point (p, f(p)) of f lands on (p / b + c, a·f(p) + d).
for p in sp.sympify([${list.map(([p]) => exact(p)).join(', ')}]):
    q = f.subs(x, p)
    print((p, q), "->", (p / b + c, a * q + d))

# Slopes are multiplied by a·b.
x0 = ${exact(A[0])}
${
  smooth
    ? `slope = sp.diff(f, x).subs(x, x0)
print("slope of f:", slope, "  slope of g:", sp.diff(g, x).subs(x, x0 / b + c), "  a·b·slope:", a * b * slope)`
    : '# f has no slope at x0, so there is none to multiply.'
}
${
  ends
    ? `
# Areas are multiplied by a / |b|.
area = sp.N(sp.Integral(f, (x, ${ends.map(exact).join(', ')})))
ends = sorted([${ends.map((p) => exact(p) + ' / b + c').join(', ')}])
print("area of f:", area, "  signed area between g and y = d:", sp.N(sp.Integral(g - d, (x, *ends))), "  a / |b| · area:", a / abs(b) * area)`
    : ''
}`
}
