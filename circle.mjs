// Unit circle, without a browser: a ruler that bends, the exact values of the special angles, how people
// write and read an angle, and the questions with answers to choose from.
import { read, compile, hasX, Mistake } from './functions.mjs'

const { PI, abs, sin, cos, sqrt, round, max, floor, log10 } = Math

// ── The bent ruler ──────────────────────────────────────────────────────────
// A ruler as long as the radius lies on the line x = 1 and starts at A = (1, 0). Bent to the curvature
// k, it is a piece of a circle of radius 1 ÷ k that touches the line at A, and it is still exactly as long
// as before. With k = 1 it lies on the unit circle. This is the point at distance s from A, and the angle
// u = k·s that its direction has turned (the way out of the bend is (cos u, sin u)).
export function bend(s, k) {
  const u = k * s
  // For k = 0, the ruler is the straight line, and (1 − cos u) ÷ u is 0.
  return { x: 1 - (u ? (2 * s * sin(u / 2) ** 2) / u : 0), y: u ? (s * sin(u)) / u : s, u }
}
// The same, turned about a pivot
export function turned(p, turn, [px, py] = [0, 0]) {
  const [c, s] = [cos(turn), sin(turn)]
  return [px + (p.x - px) * c - (p.y - py) * s, py + (p.x - px) * s + (p.y - py) * c]
}

// ── Exact values ────────────────────────────────────────────────────────────
// Multiples of 30° and of 45° have names. A value is a sign and one of these.
const sizes = [
    [0, '0'],
    [0.5, '1/2'],
    [sqrt(2) / 2, '√2/2'],
    [sqrt(3) / 2, '√3/2'],
    [1, '1'],
  ],
  slopes = [
    [0, '0'],
    [sqrt(3) / 3, '√3/3'],
    [1, '1'],
    [sqrt(3), '√3'],
  ],
  call = (list, v) => {
    const found = list.find(([size]) => abs(abs(v) - size) < 1e-9)
    return found && (v < -1e-9 ? '−' : '') + found[1]
  }
// Degrees of an angle, if it is a whole number of them
export const degrees = (theta) => (theta * 180) / PI
// The names of cos, sin and tan for a special angle, or null. tan is null where it does not exist.
export function exact(theta) {
  const d = degrees(theta),
    whole = round(d)
  if (abs(d - whole) > 1e-9 * max(1, abs(d)) || (whole % 30 && whole % 45)) return null
  const [c, s] = [cos(theta), sin(theta)],
    flat = abs(c) < 1e-9
  return { cos: call(sizes, c), sin: call(sizes, s), tan: flat ? null : call(slopes, s / c) }
}
// The same point 360° earlier or later, between 0° and 360°
export const once = (theta) => theta - 2 * PI * floor(theta / (2 * PI))
// A name for the quarter: 1 to 4, or 0 for a point on an axis (as near to one as `exact` says)
export const quarter = (theta) => {
  const d = degrees(once(theta))
  return exact(theta) && round(d) % 90 === 0 ? 0 : floor(d / 90) + 1
}

// ── Angles for people ───────────────────────────────────────────────────────
// 60°, π/3, 1.047 and 2π/3 are all angles. Two full turns are enough in each direction.
export const most = 4 * PI,
  ask = (unit) => `Type an angle such as ${unit === 'deg' ? '60° or π/3' : 'π/3, 1.5 or 60°'}.`
// A number with no unit is in the unit of the labels. π and a unit that is written always say what is meant.
export function angle(text, unit = 'rad') {
  const plain = text.trim().replace(/[−–]/g, '-'),
    deg = /\s*(°|deg|degrees?)$/i.test(plain) || (unit === 'deg' && !/π|pi|rad(ians?)?$/i.test(plain)),
    body = plain.replace(/\s*(°|deg|degrees?|rad|radians?)$/i, '').replace(',', '.')
  let n
  if (/^[-+]?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?$/i.test(body)) n = +body
  else {
    // Letters that the reader has no word for are no angle. x is one of them.
    const strange = /[a-z]/i.test(body.replace(/pi|sqrt|exp|arc|sin|cos|tan|ln|log|e/gi, ''))
    if (strange || !/[\dπie]/i.test(body)) throw new Mistake(ask(unit))
    const { tree } = read(body)
    if (hasX(tree)) throw new Mistake(ask(unit))
    n = compile(tree)(0)
  }
  if (!Number.isFinite(n)) throw new Mistake('That is not a number.')
  const theta = deg ? (n * PI) / 180 : n
  if (abs(theta) > most + 1e-9) throw new Mistake('Stay between −720° and 720°, two turns each way.')
  // Next to a special angle, all numbers belong to that angle, so that the names and the numbers agree.
  return exact(theta) ? near(theta) : theta
}

// ── How many digits ─────────────────────────────────────────────────────────
// Next to 0, sin θ, θ and tan θ differ in far-away digits (tan θ − sin θ is about θ³ ÷ 2), so a small θ
// needs more of them to be told apart: 4 for ordinary angles, 5 for 0.1 and 8 for 0.01.
export const digits = (theta) => Math.min(10, max(4, Math.ceil(1.7 - 3 * log10(abs(theta) || 1))))

// ── Questions ───────────────────────────────────────────────────────────────
// Guesses with answers to choose from: [answer, why, true if right]. Every wrong answer is a typical
// mistake. The film then shows the right one: `film` is its name, and `aim` the angle where the point
// stops. The numbers in the reasons can be checked.
export const guesses = [
  {
    key: 'radii',
    film: 'radii',
    says: 'How many radii long is the way around a circle?',
    chips: [
      ['4', 'Four radii cover only ≈ 229.2°. A full turn is 360°, so more than four fit.'],
      ['6', 'Six radii cover ≈ 343.8°. The last ≈ 16.2° are ≈ 0.283 of one more radius.'],
      [
        'a bit more than 6',
        'Around the circle is 2π ≈ 6.283 radii: six rulers and ≈ 0.283 of a seventh.',
        true,
      ],
      ['3.14', 'Around is π ≈ 3.14 diameters. A radius is half a diameter, so it is 2π ≈ 6.283 radii.'],
    ],
  },
  {
    key: 'quarter',
    film: 'turn',
    aim: (5 * PI) / 4,
    says: 'In which quarter, or quadrant, are sin θ and cos θ both negative?',
    chips: [
      ['First', 'Both are positive there. At 45°, sin θ and cos θ are both √2/2 ≈ 0.7071.'],
      ['Second', 'Left of the y-axis, cos θ is negative, but P is above the x-axis: sin θ is positive.'],
      ['Third', 'P is left of the y-axis and below the x-axis. At 225°, both are −√2/2 ≈ −0.7071.', true],
      ['Fourth', 'Below the x-axis, sin θ is negative, but P is right of the y-axis: cos θ is positive.'],
    ],
  },
  {
    key: 'sine',
    film: 'turn',
    aim: PI / 6,
    says: 'What is sin 30°?',
    chips: [
      ['√3/2', 'That is cos 30° ≈ 0.866. At 30°, P is low: its height sin 30° is only 0.5.'],
      ['1/2', 'P is half as high as the radius is long: sin 30° = 1/2, and cos 30° = √3/2.', true],
      ['1', 'sin θ is 1 only when P is at the top, at 90°. At 30°, P is lower and sin θ = 0.5.'],
      ['√3/3', '√3/3 ≈ 0.577 is tan 30°, the height on the line x = 1. The height of P is 0.5.'],
    ],
  },
  {
    key: 'longest',
    film: 'turn',
    aim: 0.9,
    says: 'Which is the longest at θ = 0.9 rad: sin θ, θ or tan θ?',
    chips: [
      [
        'sin θ',
        'sin θ ≈ 0.7833 is the height of P itself. The arc θ = 0.9 is longer, and tan θ ≈ 1.2602 is longer still.',
      ],
      ['θ', 'The arc θ = 0.9 is longer than sin θ ≈ 0.7833, but the ray reaches higher: tan θ ≈ 1.2602.'],
      ['tan θ', 'tan θ ≈ 1.2602 is longer than θ = 0.9, and that is longer than sin θ ≈ 0.7833.', true],
      ['all the same', 'That is only so for tiny angles. At θ = 0.9, they are ≈ 0.7833, 0.9 and ≈ 1.2602.'],
    ],
  },
  {
    key: 'tangent',
    film: 'turn',
    aim: PI / 2,
    says: 'What is tan 90°?',
    chips: [
      [
        '0',
        'That is tan 0°. At 90°, the ray from the center goes straight up and never meets the line x = 1.',
      ],
      ['1', 'tan 45° = 1. At 90°, the ray is parallel to the line x = 1, so it never meets it.'],
      [
        'a huge number',
        'At 89.9°, tan θ ≈ 573. But at 90° the ray is parallel to the line: no meeting point.',
      ],
      [
        'it does not exist',
        'The ray is parallel to the line x = 1. And tan θ = sin θ ÷ cos θ = 1 ÷ 0.',
        true,
      ],
    ],
  },
]
// The angles of a drop-down list: every 30° and every 45°, named in degrees and as parts of π
const gcd = (a, b) => (b ? gcd(b, a % b) : a),
  piName = (d) => {
    const [p, q] = [d / gcd(d, 180), 180 / gcd(d, 180)]
    return d ? (p === 1 ? '' : p) + 'π' + (q > 1 ? '/' + q : '') : '0'
  }
export const specials = [0, 30, 45, 60, 90, 120, 135, 150, 180, 210, 225, 240, 270, 300, 315, 330].map(
  (d) => ({
    name: d ? `${d}° · ${piName(d)}` : '0°',
    theta: (d * PI) / 180,
    ask: false,
    own: true,
  }),
)

// ── Special angles ──────────────────────────────────────────────────────────
// The special angles: every 30° and every 45°
export const marksOf = specials.map(({ theta }) => theta)
// The special angle that is nearest, in any turn
export const near = (theta) => {
    const base = 2 * PI * floor(theta / (2 * PI))
    return [base - 2 * PI, base, base + 2 * PI]
      .flatMap((b) => marksOf.map((a) => b + a))
      .reduce((best, a) => (abs(a - theta) < abs(best - theta) ? a : best))
  },
  // A special angle is only a little way away, and a hand that comes close is drawn to it.
  snap = (theta) => (abs(near(theta) - theta) < 0.026 ? near(theta) : theta),
  next = (theta, way) => {
    const all = [-2, -1, 0, 1, 2].flatMap((k) => marksOf.map((a) => a + k * 2 * PI)).toSorted((a, b) => a - b)
    return (way > 0 ? all.find((a) => a > theta + 1e-9) : all.findLast((a) => a < theta - 1e-9)) ?? theta
  }

// ── The text below the lesson ────────────────────────────────────────────────
export const insight = `<h2>An angle is a length</h2><p>A <strong>radian</strong> is the angle whose arc is as long as the radius. Bend a ruler as long as the radius around the circle, and it covers 1 radian, about 57.3°. Six rulers fit around the circle, and ≈ 0.283 of a seventh, because a whole turn is <span class="math">2π ≈ 6.283</span> radii. So half a turn is π radians: 180° = π. To change degrees into radians, multiply by π ÷ 180: 60° is 60 · π ÷ 180 = π/3.</p><p>That makes an angle a length. The arc of an angle θ is θ rulers long. Unroll it onto the line x = 1, and its end stands at the height θ. A degree has no such meaning. It is only a number that people chose, so that a turn has 360 of them.</p><p>The point P at the angle θ has the coordinates <span class="math">(cos θ, sin θ)</span>. It is on the circle, so <span class="math">cos²θ + sin²θ = 1</span>: that is the circle x² + y² = 1. In the triangle with the sides cos θ and sin θ the long side is 1, so cos θ is adjacent ÷ hypotenuse and sin θ is opposite ÷ hypotenuse, as in SOH-CAH-TOA. The ray from the center through P meets the line x = 1 at the height <span class="math">tan θ = sin θ ÷ cos θ</span>, because the triangle with the sides cos θ and sin θ and the triangle with the sides 1 and tan θ have the same shape. The line x = 1 touches the circle at A, and a line that touches is a <strong>tangent</strong>. So tan θ is a length on the tangent line, and that is where its name comes from. At 90°, the ray is parallel to the line and never meets it, so tan 90° does not exist.</p><p>For an angle between 0 and a quarter turn, three areas lie inside each other: the small triangle with the base 1 and the height sin θ has the area <span class="math">½ sin θ</span>, the sector has the area <span class="math">½ θ</span> (it is the part θ ÷ 2π of a circle with the area π), and the big triangle with the base 1 and the height tan θ has the area <span class="math">½ tan θ</span>. So <span class="math">sin θ &lt; θ &lt; tan θ</span>. Divide by sin θ: <span class="math">1 &lt; θ ÷ sin θ &lt; 1 ÷ cos θ</span>. Turn the fractions over, and <span class="math">cos θ &lt; sin θ ÷ θ &lt; 1</span>. When θ heads for 0, cos θ heads for 1, so sin θ ÷ θ is squeezed to 1. The lens shows it: close to A, the three lengths look the same.</p><p>That is why calculus uses radians. Count θ in degrees instead (call it x), and <span class="math">sin(x°) ÷ x</span> heads for <span class="math">π ÷ 180 ≈ 0.017453</span>. This number would be in every derivative: the slope of sin(x°) is (π ÷ 180) cos(x°). With radians, the slope of sin x is simply cos x. See why in <a href="#trig/slope" data-module="trig/slope">Slope of sine</a>.</p><p>Every 30° and every 45° have exact names: the coordinates of P are made from 0, 1/2, √2/2, √3/2 and 1. Turn on Special angles, and the point stops there. The two axes cut the circle into four quarters, or quadrants. An angle can also be negative or larger than a full turn. P is then at the same point as for the angle that is one or two turns smaller or larger, and the two angles are called coterminal.</p>`
