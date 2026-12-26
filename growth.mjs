// Growth without a browser: money that earns interest, the time that a balance needs to double, the number e, and
// the squeezed axis of the second picture. Every number that this tab says about them comes from here.
const { exp, log, expm1, abs } = Math,
  real = Number.isFinite

// ── Money ───────────────────────────────────────────────────────────────────
// How often a bank can pay in a year, from rarely to all the time. With n = ∞ the interest is paid every moment.
export const ways = [1, 2, 4, 12, 365, Infinity]
// The balance after t years of P at the rate r, with the interest paid n times a year. Between two payments, this is
// the curve through the balance at every payment.
export const balance = (P, r, n, t) => (n === Infinity ? P * exp(r * t) : P * (1 + r / n) ** (n * t))
// Simple interest never earns interest itself: the balance is a straight line.
export const simple = (P, r, t) => P * (1 + r * t)
// How many years a balance needs to double (growth) or to halve (loss), as a number of steps of any size. A factor of 1
// per step never does either.
export const doubling = (factor) => (factor > 0 && factor !== 1 ? log(2) / abs(log(factor)) : NaN)

// ── The squeezed axis ───────────────────────────────────────────────────────
// A height y is drawn at 1 + (y^p − 1) ÷ p. With p = 1 nothing changes. When p comes down to 0, the tall heights are
// squeezed more and more, and 1 + ln y is what is left: a log axis. The height 1 stays where it is, and so does the
// slope of the axis there. The height 0 is the floor, which falls away to −∞. A height below 0 has no place on a
// squeezed axis at all.
export function squeeze(y, p) {
  if (y < 0) return p === 1 ? y : NaN
  if (y === 0) return p === 1 ? 0 : p > 0 ? 1 - 1 / p : -Infinity
  return p < 1e-9 ? 1 + log(y) : 1 + expm1(p * log(y)) / p
}
// The height that stands at the place Y of a squeezed axis (0 for a place below the floor)
export function unsqueeze(Y, p) {
  if (p === 1) return Y
  if (p < 1e-9) return exp(Y - 1)
  const base = 1 + p * (Y - 1)
  return base > 0 ? base ** (1 / p) : 0
}

// ── Functions ───────────────────────────────────────────────────────────────
// Does f grow by one number at every step? Then a·b^x is the function: the first height and the ratio of every
// neighbors. Heights that are 0 or less never grow by a ratio.
export function geometric(f) {
  const heights = Array.from({ length: 8 }, (_, k) => f(k)),
    [a, next] = heights,
    b = next / a
  if (!(a > 0 && b > 0 && real(b))) return null
  return heights.every((h, k) => abs(h - a * b ** k) <= 1e-9 * abs(h)) ? { a, b } : null
}

// The slope of f at x = 0, measured, or NaN where the course says that it does not exist: no height at 0, a corner, a
// pole, a vertical tangent. A slope that is only noise (10⁻¹² for x³) is 0.
export function slopeAt(f) {
  const h = 1e-8,
    middle = (k) => (f(k) - f(-k)) / (2 * k),
    [right, left, m, far] = [(f(h) - f(0)) / h, (f(0) - f(-h)) / h, middle(1e-6), middle(1e-5)],
    near = (a, b) => abs(a - b) <= 1e-3 * (1 + abs(m))
  if (![right, left, m, far].every(real) || !near(right, left) || !near(m, far)) return NaN
  return abs(m) < 1e-8 ? 0 : m
}
