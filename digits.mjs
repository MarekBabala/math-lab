// Points on the number line, as exact whole numbers. An ordinary number is full
// after about 16 digits. Here a place counts steps of 1/10^120, which leaves room
// to zoom in a hundred times.
const places = 120
const power = (n) => 10n ** BigInt(n)
const one = power(places)

// The whole part of a square root, by Newton's method.
function root(n) {
  let guess = 1n << BigInt((n.toString(2).length >> 1) + 1)
  for (;;) {
    const better = (guess + n / guess) >> 1n
    if (better >= guess) return guess
    guess = better
  }
}
// arctan(1/n) = 1/n − 1/(3n³) + 1/(5n⁵) − …
function arctan(n, unit) {
  let sum = 0n
  for (let term = unit / n, k = 1n; term; term /= -n * n, k += 2n) sum += term / k
  return sum
}
// John Machin's formula from 1706: π = 16 arctan(1/5) − 4 arctan(1/239). Ten more
// digits than needed take up the rounding.
const spare = power(10)
const pi = (16n * arctan(5n, one * spare) - 4n * arctan(239n, one * spare)) / spare

export const points = { half: one / 2n, third: one / 3n, root: root(2n * one * one), pi }

// Ruler 0 goes from 0 to 10. Ruler k is one tenth of the ruler before it, and has
// ten steps of 1/10^k. This is where a point lies on it, from 0 to 10.
export function onRuler(point, k) {
  const step = power(places - k)
  return Number(((point % (10n * step)) * power(12)) / step) / 1e12
}
// The place `tenths` of a step along ruler k, as a whole number of 1/10^(k + 1).
const count = (point, k, tenths) => (point / power(places - k + 1)) * 100n + BigInt(tenths)
export function write(n, digits) {
  if (n < 0n) return '−' + write(-n, digits)
  const all = String(n).padStart(digits + 1, '0')
  return digits ? all.slice(0, -digits) + '.' + all.slice(-digits) : all
}
// The last mark of ruler k before a place, as a whole number of steps, and how far
// behind it the place lies, from 0 to 1.
export function lastMark(place, k) {
  const step = power(places - k),
    n = place / step
  return [n, Number(((place - n * step) * power(12)) / step) / 1e12]
}
// How far it is from one place to another, and a place on the way there.
export const distance = (from, to) => Number(((to - from) * power(15)) / one) / 1e15
export const onTheWay = (from, to, share) =>
  from + ((to - from) * BigInt(Math.round(share * 1e12))) / power(12)
export const address = (point, k, tenths) => write(count(point, k, tenths), k + 1)
// The ends of ruler k.
export const ends = (point, k) => {
  const from = point / power(places - k + 1)
  return k ? [from, from + 1n].map((n) => write(n, k - 1)) : ['0', '10']
}
// How far a place on the ruler is from the point, with three telling digits.
export function offBy(point, k, tenths) {
  const far = count(point, k, tenths) * power(places - k - 1) - point,
    size = far < 0n ? -far : far
  if (!size) return null
  const zeros = places - String(size).length,
    cut = power(places - zeros - 3),
    digits = String((size + cut / 2n) / cut)
  // 0.0999… becomes 0.100, which has one zero less.
  return digits.length > 3 ? { zeros: zeros - 1, digits: '100' } : { zeros, digits }
}
