// What the Unit circle says in words: angles and values with their names, and the caption of the paper.
import { show } from './lesson.js'
import { nice, small, equals } from './calculus.js'
import { degrees, once, quarter } from './circle.mjs'
import { kind, film, films, captions } from './circlefilm.js'

const { abs, cos, tan, max, round, PI } = Math
export const dec = (v, d = 4) => small(v, d),
  // 60° and π/3, or 57.3° and 1
  inDegrees = (theta) => `${show(degrees(theta), 2)}°`,
  inRadians = (theta) => nice(theta),
  written = (theta, unit = 'rad') => (unit === 'deg' ? inDegrees(theta) : inRadians(theta)),
  // A value with its name, if it has one: 1/2 = 0.5, √3/2 ≈ 0.866, and 0.9968 for the rest
  valueWords = (name, v, d) => {
    const number = dec(v, d)
    return !name || name === number ? number : `${name} ${equals([v, d])} ${number}`
  },
  // tan θ has no value where cos θ is 0
  tangent = (theta) => (abs(cos(theta)) < 1e-9 ? null : tan(theta)),
  // The angle in both units: 60° = π/3, and 1 rad ≈ 57.3°. The unit that the visitor has chosen comes first.
  bothUnits = (theta, unit) => {
    const [rad, deg] = [nice(theta), inDegrees(theta)],
      named = rad.includes('π') || theta === 0,
      radians = named ? rad : `${rad} rad`,
      sign = named || (equals([theta]) === '=' && equals([degrees(theta), 2]) === '=') ? '=' : '≈'
    return unit === 'deg' ? `${deg} ${sign} ${radians}` : `${radians} ${sign} ${deg}`
  },
  // The part of a full turn: 1/6 for 60°, 0.1592 for 1 radian
  turns = (theta) => {
    const d = degrees(theta),
      whole = round(d)
    if (abs(d - whole) > 1e-9 * max(1, abs(d))) return dec(theta / (2 * PI))
    const g = gcd(abs(whole), 360)
    return whole % 360 === 0
      ? String(whole / 360).replace('-', '−')
      : `${whole < 0 ? '−' : ''}${abs(whole) / g}/${360 / g}`
  },
  gcd = (a, b) => (b ? gcd(b, a % b) : a),
  // One of the two big numbers: the exact name where there is one, and the decimal beside the label
  big = (label, v, name, d, color) => [
    name && name !== dec(v, d) ? `${label} ${equals([v, d])} ${dec(v, d)}` : label,
    name || dec(v, d),
    color,
  ],
  quarters = ['', 'First', 'Second', 'Third', 'Fourth'],
  signs = {
    1: 'sin θ, cos θ are positive.',
    2: 'sin θ is positive, cos θ is negative.',
    3: 'sin θ, cos θ are negative.',
    4: 'sin θ is negative, cos θ is positive.',
  }
// What the picture says when nothing moves. It is one line, so that the paper keeps its size. (The text
// goes into the page as HTML, so a < is written &lt;.)
function rested(s, theta) {
  const q = quarter(theta),
    wrapped = theta < 0 || theta >= 2 * PI,
    same = `Same point as ${written(once(theta), s.unit)}.`
  if (!q)
    return (
      {
        0: 'P is at A: sin θ = 0, cos θ = 1.',
        1: 'P is at the top: tan θ does not exist.',
        2: 'P is at the left: sin θ = 0, cos θ = −1.',
        3: 'P is at the bottom: tan θ does not exist.',
      }[round(once(theta) / (PI / 2)) % 4] + (wrapped ? ' ' + same : '')
    )
  if (wrapped) return `${quarters[q]} quarter. ${same}`
  return `${quarters[q]} quarter: ${signs[q]}${q === 1 && theta < PI / 2 ? ' sin θ &lt; θ &lt; tan θ.' : ''}`
}
export function caption(s, theta) {
  const { t } = s
  if (kind(s) === 'turn' && t > 0 && t < films.turn[1]) return `P turns to ${written(s.aim, s.unit)}.`
  if (!t || (t >= film(s).end && kind(s) === 'turn')) return rested(s, theta)
  // At the end of a film with rulers, what it showed stays until a hand changes something.
  return t >= film(s).end && kind(s) === 'story'
    ? 'The closer θ is to 0, the closer sin θ ÷ θ is to 1.'
    : captions.findLast(([from]) => t >= from)[1]
}
