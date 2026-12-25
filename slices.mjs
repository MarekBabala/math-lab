// The circle in slices: how long the way around it is, and where every slice goes when the circle opens.
// Plain geometry without a page, so that the tests can check it.
const { PI, abs, sin, cos, tan, floor, ceil, sqrt } = Math

// ── The number π, without using it ──────────────────────────────────────────
// Take a circle that is 1 wide. A shape with n equal sides fits inside it, and another one fits around
// it. The way around the circle is longer than the first one and shorter than the second one. Archimedes
// knew how to get both for twice as many sides, and all it takes is a square root:
//   outside₂ = 2 · inside · outside ÷ (inside + outside)      inside₂ = √(inside · outside₂)
// So these numbers do not know π. They find it. They have 70 digits, because an ordinary number in
// JavaScript would be full after 25 doublings.
const places = 70,
  unit = 10n ** BigInt(places),
  // The whole part of a square root, by the method of Newton. The first guess has 15 right digits.
  root = (n) => {
    let x = BigInt(floor(sqrt(Number(n))))
    for (;;) {
      const next = (x + n / x) / 2n
      if (next === x || next === x + 1n) return next === x + 1n && next * next <= n ? next : x
      x = next
    }
  },
  first = {
    3: [root(27n * unit * unit) / 2n, root(27n * unit * unit)],
    4: [root(8n * unit * unit), 4n * unit],
  }
// How often 3 or 4 was doubled to get n, or nothing if n is another number
export function doublings(n) {
  let k = 0
  while (n > 4 && n % 2 === 0) [n, k] = [n / 2, k + 1]
  return n === 3 || n === 4 ? { from: n, times: k } : null
}
// The last five digits have small errors from the roots, so a number is rounded before anybody sees it.
const text = (big) => String((big + 50000n) / 100000n).replace(/^(\d)/, '$1.')
// The two ways around, and the digits that both of them share. These digits are certain.
const kept = new Map()
export function bounds(n) {
  if (kept.has(n)) return kept.get(n)
  if (kept.size > 200) kept.clear()
  const how = doublings(n)
  if (!how) {
    const [inside, outside] = [n * sin(PI / n), n * tan(PI / n)]
    return kept.set(n, { n, inside, outside, known: shared(inside.toFixed(14), outside.toFixed(14)) }).get(n)
  }
  let [inside, outside] = first[how.from]
  for (let k = 0; k < how.times; k++) {
    outside = (2n * inside * outside) / (inside + outside)
    inside = root(inside * outside)
  }
  const [low, high] = [inside, outside].map(text)
  return kept.set(n, { n, inside: +low, outside: +high, known: shared(low, high), low, high }).get(n)
}
// Both ways around with a few digits, rounded to the safe side: the inside one down and the outside one up. So
// `3.1410 < π < 3.1428` stays true, whatever the next digits are.
export function certain(n, digits = 4) {
  const { inside, outside, low = inside.toFixed(14), high = outside.toFixed(14) } = bounds(n),
    cut = (long) => BigInt(long.replace('.', '').slice(0, digits + 1)),
    rest = (long) => +long.slice(digits + 2) > 0,
    write = (big) => String(big).replace(/^(\d)/, '$1.')
  return { low: write(cut(low)), high: write(cut(high) + (rest(high) ? 1n : 0n)) }
}
// Where π lies between the two ways around: 0 would be the inside one and 1 the outside one. With many
// slices, it is always one third. `gap` is the distance between the two.
export function between(n) {
  const { inside, outside } = bounds(n)
  if (n > 1e5) return { share: 1 / 3, gap: PI ** 3 / 2 / n ** 2 }
  return { share: (PI - inside) / (outside - inside), gap: outside - inside }
}
// The digits at the start of two numbers that are the same: 3.14 for 3.1410 and 3.1427
export function shared(a, b) {
  let i = 0
  while (i < a.length && a[i] === b[i]) i++
  return a.slice(0, i).replace(/\.$/, '')
}

// ── Slices ──────────────────────────────────────────────────────────────────
// A slice is its tip and the way that it points, from the tip to the middle of its rim: 0 is straight down,
// and more turns it to the right. Every slice of n has the angle 2π ÷ n.
export const half = (n) => PI / n
// A place on the rim of a slice. `by` goes from −half to half.
export const onRim = ({ tip: [x, y], turn }, r, by = 0) => [x + r * sin(turn + by), y - r * cos(turn + by)]
// The outline of a slice: its tip, and then its rim from the left to the right
export function outline(slice, r, n, steps = Math.max(2, ceil(48 / n))) {
  const rim = []
  for (let i = 0; i <= steps; i++) rim.push(onRim(slice, r, half(n) * ((2 * i) / steps - 1)))
  return [slice.tip, ...rim]
}
// The straight edge between the two outer corners of a slice, and the distance from it to the tip
export const chord = (r, n) => 2 * r * sin(half(n)),
  height = (r, n) => r * cos(half(n))

// The circle rolls along the line y = 0 and has come to x. Its rim stays on the line behind it, 2πr long in
// the end. A slice turns with the wheel until it stands upright. Then it stays where it is.
export function roll(n, r, x) {
  const part = (2 * PI * r) / n
  return Array.from({ length: n }, (_, k) => {
    const place = (k + 0.5) * part
    return place <= x
      ? { tip: [place, r], turn: 0, stands: true }
      : { tip: [x, r], turn: (place - x) / r, stands: false }
  })
}

// Slices that hang together at their outer corners, like a chain. `turns` says how each of them stands, and the
// result is around (0, 0): the tips in the middle of the chain are there.
export function linked(turns, n, r) {
  const c = chord(r, n),
    h = height(r, n),
    slices = []
  let [x, y] = [0, 0]
  for (const turn of turns) {
    const [dx, dy] = [c * cos(turn), c * sin(turn)]
    slices.push({ tip: [x + dx / 2 - h * sin(turn), y + dy / 2 + h * cos(turn)], turn })
    ;[x, y] = [x + dx, y + dy]
  }
  const last = turns.length - 1,
    [a, b] = [slices[floor(last / 2)], slices[ceil(last / 2)]].map((s) => s.tip)
  return shifted(slices, -(a[0] + b[0]) / 2, -(a[1] + b[1]) / 2)
}
// `count` neighbors of the circle open like a fan. `open` 0 is how they lie in the circle, with all tips at (0, 0),
// and at 1 they stand side by side in a straight row, with the tips up. No slice ever covers another one.
export const chain = (count, n, r, open) =>
  linked(
    Array.from({ length: count }, (_, j) => (j - (count - 1) / 2) * 2 * half(n) * (1 - open)),
    n,
    r,
  )
// A straight row of `count` slices, tips up, in which every slice gets cut in two. At `open` 0 both halves still
// lie next to each other, and at 1 they stand side by side: a row of twice as many slices, each half as wide.
export const split = (count, n, r, open) =>
  linked(
    Array.from({ length: 2 * count }, (_, j) => ((j % 2 ? 1 : -1) * half(n) * (1 - open)) / 2),
    2 * n,
    r,
  )
// The same slices somewhere else, or upside down
export const shifted = (slices, dx, dy) => slices.map((s) => ({ ...s, tip: [s.tip[0] + dx, s.tip[1] + dy] })),
  upsideDown = (slices) => slices.map((s) => ({ ...s, tip: s.tip.map((v) => -v), turn: s.turn + PI }))

// ── Rings ───────────────────────────────────────────────────────────────────
// A line that is bent: the place at the length u along it, when its curvature is k. It starts at (0, 0) and
// goes to the right. The line keeps its length. With k = 1 ÷ r and a length of 2πr, it is a circle.
export const bend = (u, k) => (abs(k) < 1e-12 ? [u, 0] : [sin(k * u) / k, (2 * sin((k * u) / 2) ** 2) / k])
// A ring with radius r around (0, 0), cut at the top. `open` 0 is the whole ring, and at 1 it lies flat at the
// height −r, 2πr long. All rings of a disc together end as a triangle: 2πr wide at the bottom, and r high.
export function ring(r, open, steps = 60) {
  const points = []
  for (let i = 0; i <= steps; i++) {
    const [x, y] = bend(PI * r * ((2 * i) / steps - 1), (1 - open) / r)
    points.push([x, y - r])
  }
  return points
}
// Rings with a width become strips. A strip is as wide as its ring, and as long as the middle line of the ring.
// Then both have exactly the same area. The result has the middle radius of every ring and its width.
export const rings = (count, r) =>
  Array.from({ length: count }, (_, i) => ({ radius: ((i + 0.5) * r) / count, width: r / count }))
