// Board coordinates have y pointing down. Lengths in the lesson use 40 pixels per unit.
export const U = 40
export const add = ([x, y], [a, b]) => [x + a, y + b]
export const sub = ([x, y], [a, b]) => [x - a, y - b]
export const mul = ([x, y], k) => [x * k, y * k]
export const lerp = (a, b, t) => add(a, mul(sub(b, a), t))
export const dot = ([x, y], [a, b]) => x * a + y * b
export const cross = ([x, y], [a, b]) => x * b - y * a
export const length = (v) => Math.hypot(...v)
export const unit = (v) => mul(v, 1 / length(v))
export const mid = (a, b) => lerp(a, b, 0.5)
export const polar = (angle, r) => [Math.cos(angle) * r, Math.sin(angle) * r]
export const direction = ([x, y]) => Math.atan2(y, x)
export const rotate = (p, origin, angle) =>
  add(origin, polar(direction(sub(p, origin)) + angle, length(sub(p, origin))))
export const centroid = ([a, b, c]) => mul(add(add(a, b), c), 1 / 3)
export const next = (p, i) => p[(i + 1) % 3]
export const medians = (p) => p.map((_, i) => mid(next(p, i), next(p, i + 1)))
export const signedDoubleArea = ([a, b, c]) => cross(sub(b, a), sub(c, a))
export function corners(p) {
  return p.map((point, i) => {
    const a = sub(next(p, i), point),
      b = sub(next(p, i + 1), point)
    const signed = cross(a, b)
    const angle = Math.atan2(Math.abs(signed), dot(a, b))
    const start = direction(signed > 0 ? a : b)
    return { angle, start, point, bisector: start + angle / 2, limit: Math.min(length(a), length(b)) }
  })
}
// Side i and the next side are equal, for each of the three sides. The kind of the triangle and the
// numbers of its angles both ask, so that they always agree.
export function equalSides(p) {
  const sides = p.map((a, i) => length(sub(next(p, i), a)))
  return sides.map((a, i) => Math.abs(a - sides[(i + 1) % 3]) < 0.005)
}
// Whole degrees that add up to 180. Equal sides face equal angles, and those get one number, so the third
// takes what is left. Otherwise the largest remainders get the missing degrees.
export function degrees(p) {
  const raw = corners(p).map((c) => (c.angle * 180) / Math.PI),
    twin = equalSides(p).indexOf(true)
  if (twin >= 0) {
    // The two equal sides meet at corner k, and the equal angles are at their other ends.
    const [i, k, j] = [twin, twin + 1, twin + 2].map((n) => n % 3),
      d = []
    d[i] = d[j] = Math.round(raw[i])
    d[k] = 180 - 2 * d[i]
    return d
  }
  const d = raw.map(Math.floor)
  const order = [0, 1, 2].sort((i, j) => raw[j] - d[j] - (raw[i] - d[i]))
  const missing = 180 - d[0] - d[1] - d[2]
  for (let i = 0; i < missing; i++) d[order[i]]++
  return d
}
// The longest side faces the largest angle. The other two angles are acute,
// so the perpendicular from the apex always lands between the endpoints.
export function base(p) {
  const lengths = p.map((a, i) => length(sub(next(p, i), a)))
  const b = Math.max(...lengths)
  const i = lengths.indexOf(b),
    j = (i + 1) % 3,
    k = (i + 2) % 3
  const [left, right] = signedDoubleArea(p) < 0 ? [i, j] : [j, i]
  const a = p[left],
    z = p[right],
    c = p[k]
  const axis = unit(sub(z, a)),
    d = dot(sub(c, a), axis)
  const foot = add(a, mul(axis, d)),
    h = length(sub(c, foot))
  return { a, z, c, b, h, d, foot, left, right, k, axis }
}
export function cut(a, b, c, foot) {
  const l = mid(a, c),
    r = mid(b, c),
    f = mid(c, foot)
  return { body: [a, b, r, l], left: [l, c, f], right: [r, c, f] }
}
export const swing = (piece, angle) => piece.map((v) => rotate(v, piece[0], angle))
export function drawable(p) {
  return p.every((v, i) => length(sub(v, next(p, i))) >= 42) && base(p).h >= 29
}
