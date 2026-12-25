// What "To Infinity and Beyond" knows and says about a function: what it heads for at each end, the height
// at x for people, the film and its words, and the text below the lesson.
import { ease, grouped } from './paper.js'
import { careful } from './functions.mjs'
import { heightAt } from './limits.mjs'
import { endOf } from './reach.mjs'
import { sizeOf, writeSize, digitsOf } from './terms.mjs'
import { place } from './lanes.js'
import { known, now, settled, small, equals } from './calculus.js'
import { exactly, digits } from './near.js'
const { abs, min, log10, sign, floor } = Math,
  real = Number.isFinite
export const stops = [10, 100, 1000, 10000],
  // Every round has this many seconds: read the height, and then walk ten times farther.
  round = 3,
  // After the last round, the film stays a little longer for its last words.
  closing = 1.4

// ── What is there to know ───────────────────────────────────────────────────
// What f heads for at one end, and the straight line that it follows if there is no flat one
let ends = {}
export function farOf(s, way = s.way) {
  const { id, own } = known(s)
  if (ends.id !== id) ends = { id }
  return (ends[way] ??= endOf(own, way))
}
// The straight line that f follows: y = x − 1, y = −2x or y = π/2·x + 1/2. A rounded number has ≈.
export const slantName = ({ m, q }) => {
  const word = (n) => (n.name && n.off === 0 ? n.name : small(n.value)),
    top = m.value === 1 ? '' : m.value === -1 ? '−' : word(m) + (/^[−\d.]+$/.test(word(m)) ? '' : '·'),
    rounded = [m, q].some((n) => !(n.name && n.off === 0) && equals([n.value]) === '≈')
  return `y ${rounded ? '≈' : '='} ${top}x${q.value ? ` ${q.value < 0 ? '−' : '+'} ${word(q).replace('−', '')}` : ''}`
}
// What a computer knows about f at x. `y` is the height, or NaN where there is none. A height that is
// too small or too large for a computer comes out as 0 or ∞, and then `size` has its power of ten, if
// the formula is easy enough to work out in logarithms.
const safe = (y) => real(y) && abs(y) > 1e-290 && abs(y) < 1e290
export function reading(s, x) {
  if (!settled()) return { y: now(s)(x) }
  const { own } = known(s),
    y = heightAt(own, x)
  if (safe(y)) return { y }
  const size = sizeOf(own, x)
  // The logarithm is good to about 14 digits less the digits of its own size.
  if (size?.sign && abs(size.log) < 290)
    return { y: size.sign * 10 ** size.log, rough: 1e-14 * (1 + abs(size.log)) }
  if (size) return { y: size.log < 0 ? 0 : size.sign * Infinity, size }
  // Without a size, a 0 can be rounding: x − ln(eˣ + 1) is never 0, but a computer says it is.
  if (y === 0 && careful(own)(x, 0)[1] === 0) return { y: 0 }
  const [raw, off] = careful(own)(x, Number.isInteger(x * 64) ? 0 : 2.3e-16 * abs(x))
  return { y: NaN, lost: abs(raw) === Infinity || (real(raw) && off > 0 && (y === 0 || Number.isNaN(y))) }
}
export const heightOf = (s, x) => reading(s, x).y
// Is the number on the page all there is to the height? 1,000 and 0.155 are, 22,026 is not: it is 22026.4658.
// These are the digits that said() writes: two for very small and very large numbers, four decimals below
// 100, six digits below 10⁷, and whole numbers between.
const complete = ({ y, rough, size }) =>
  !size &&
  !rough &&
  y ===
    (abs(y) < 1e-4 || abs(y) >= 1e7
      ? +y.toExponential(1)
      : abs(y) < 100
        ? +y.toFixed(4)
        : abs(y) < 1e6
          ? Math.round(y)
          : +y.toPrecision(6))
// What the page says about f at x before the answer, with = only where the number says all of it
export function atX(s, x) {
  const here = reading(s, x),
    at = place(x)
  if (here.size || real(here.y)) return `f(${at}) ${complete(here) ? '=' : '≈'} ${said(s, x)}`
  return here.lost ? `A computer cannot work out f(${at})` : `f(${at}) has no value`
}
// A height as people read it: a number with the digits that matter, a power of ten, or a dash where
// nobody can tell
export function said(s, x, goal = NaN) {
  const { y, size } = reading(s, x)
  // Four digits and more get their commas, as x does: 9,765,625
  return size
    ? writeSize(size)
    : real(y)
      ? digits(y, goal).replace(/^(−?)(\d{4,})(?!\d*[·⁰-⁹])/, (_, minus, whole) => minus + grouped(+whole))
      : '—'
}
// Four digits and more before the point get commas, as they do on the paper: 9,999. A tag can cut the
// digits in two, as in <b>99</b><i>99.5</i>, so the places come from the text without tags.
export function commas(html) {
  const plain = html.replace(/<.*?>/g, ''),
    before = new Set()
  for (const { index, 0: run } of plain.matchAll(/(?<![.\d])\d{4,}/g))
    for (let i = 3; i < run.length; i += 3) before.add(index + run.length - i)
  let at = 0
  return html.replace(/<.*?>|./gs, (part) => (part.length > 1 ? part : (before.has(at++) ? ',' : '') + part))
}
// How many digits the height has, for the race
export function digitsAt(s, x) {
  const { y, size } = reading(s, x)
  return size ? digitsOf(size) : real(y) ? (y ? log10(abs(y)) : -Infinity) : null
}
export const end = (way) => (way < 0 ? '−∞' : '∞')

// ── The film ────────────────────────────────────────────────────────────────
// The places that the film visits: x itself, and then ten times farther each time. Where the heights
// get too large for a computer, the film ends sooner.
function route(s) {
  const { f } = known(s),
    list = [s.far, ...stops.filter((x) => x > s.far * 1.001)],
    n = list.findIndex((x) => !real(f(s.way * x)))
  return n < 0 ? list : list.slice(0, n)
}
// The moment when the answer is there
export const answerAt = (n) => round * (n - 1) + 1.7
// Where is x at this moment? `x` has three digits for people to read, and `exact` moves smoothly. The
// answer is there once x is 1,000, or when the film has shown it.
export function look(s) {
  const list = route(s),
    n = list.length,
    end = round * n + closing
  if (!s.t) return { list, x: s.far, exact: s.far, sure: farOf(s).kind === 'none' || s.far >= 1000, end }
  let walk = log10(list[0])
  list
    .slice(1)
    .forEach((x, i) => (walk += (log10(x) - log10(list[i])) * ease(s.t, round * i + 1.4, round * i + 2.8)))
  const exact = 10 ** walk
  return { list, x: +exact.toPrecision(3), exact, sure: s.t >= answerAt(n), end }
}
export const film = (s) => ({ name: 'To infinity', end: farOf(s).kind === 'none' ? 0 : look(s).end })

// ── Words ───────────────────────────────────────────────────────────────────
// y = 3 for an exact limit, and y ≈ 0.1414 for one that is rounded
export const asymptote = ({ kind, value, name }) =>
  `y ${equals([value]) === '≈' && !name ? '≈' : '='} ${commas(exactly({ kind, value, name }))}`
// Waves that swing wider and wider have no top, or no bottom, or neither: x·sin(x)² is never below 0
export const wide = ({ kind, low, high }) => kind === 'wiggles' && !(real(low) && real(high))
const without = ({ low, high }) => (real(high) ? 'no bottom' : real(low) ? 'no top' : 'no top and no bottom')
// What the curve does at the end that people look at
export function verdict(s) {
  const found = farOf(s),
    { kind, slant } = found
  if (kind === 'number') return `The curve lies down on ${asymptote(found)}, its asymptote`
  if (slant) return `No flat line, but the curve follows ${slantName(slant)}`
  return {
    up: 'The heights grow without end. No number is the limit',
    down: 'The heights fall without end. No number is the limit',
    wiggles: wide(found)
      ? 'The swings grow wider and wider, so there is no limit'
      : 'The heights never settle, so there is no limit',
    none: found.torn ? 'f has heights on pieces only: no limit' : 'f has no heights on this side',
    unsure: 'The numbers do not tell where these heights are heading',
  }[kind]
}
// The last words of the film: nobody arrives at ∞, and that is why the page looks beyond x. Where they
// would be too long for the caption, the film ends with what it said before.
function ending(s) {
  const found = farOf(s),
    { kind, slant } = found,
    start = `Nobody gets to ${end(s.way)}, `,
    last =
      kind === 'number'
        ? `but beyond x the curve stays near ${asymptote(found)}`
        : slant
          ? `but beyond x it follows ${slantName(slant)}`
          : {
              up: 'and beyond x the box has no top',
              down: 'and beyond x the box has no bottom',
              wiggles: wide(found)
                ? `and beyond x the box has ${without(found).replace(' and no', ' or')}`
                : 'and beyond x the box stays as high',
            }[kind]
  return last && (start + last).length <= 60 ? start + last : verdict(s)
}
// A formula in a caption stays in one piece, also on a phone: y = x − 1 does not break after the minus.
// The caption is a row with a gap between its parts, so the whole text is one part.
export const tie = (text) =>
  `<span>${text.replace(
    /(?<!\w)(?:[xy]|f\([^)]*\)) [=≈] [^\s,]+(?: [−+·/] [^\s,]+)*/g,
    (formula) => `<span class="whole">${formula}</span>`,
  )}</span>`
export function caption(s) {
  const { t } = s,
    { list, x, sure } = look(s),
    n = list.length,
    i = floor(t / round),
    phase = t - round * i,
    box = {
      number: 'However far x goes, the box gets flatter',
      up: 'However far x goes, the box has no top',
      down: 'However far x goes, the box has no bottom',
      wiggles: wide(farOf(s))
        ? `However far x goes, the box has ${without(farOf(s))}`
        : 'However far x goes, the box stays as high',
      unsure: 'The numbers do not tell where the box ends',
    }[farOf(s).kind]
  if (sure) return t >= look(s).end - closing ? ending(s) : verdict(s)
  if (i < n - 1 && phase >= 1.4 && phase < 2.8) return i ? box : 'Ten times farther'
  // From 2.8 on, x is at the next place. After the last reading, the box says it.
  const here = min(n - 1, i + (phase >= 2.8))
  return here && here === n - 1 && t - round * here > 1 ? box : `Read the height at x = ${place(s.way * x)}`
}

// ── The text below the lesson ───────────────────────────────────────────────
export const insight = () =>
  `<h2>Where is the curve heading when x gets huge?</h2><p>Nobody arrives at infinity. <strong>∞</strong> is no place on the number line, it is a direction: farther and farther. So <span class="math">x → ∞</span> asks what the curve does <em>beyond</em> x, however far x is. Take x = 10, then 100, then 1,000, and read the height each time. The teal box holds all the heights that the curve still has beyond x. In the first picture it is 0.38 high at x = 10, and only 0.002 high at x = 1,000. It gets flatter and flatter, until the paper cannot show it any more. Then a lens takes over, and every ten times farther needs a lens about ten times stronger. The curve lies down on the line y = 3. That line is a <strong>horizontal asymptote</strong>, and 3 is the limit.</p><p>Three things can happen beyond x. The box gets flatter and flatter: the heights settle, and there is a limit. Or the box does not get flatter, like for <span class="math">sin(x)</span>: the heights never settle, and there is no limit. Or the box has no top, or no bottom, or neither: <span class="math">x²</span> and even <span class="math">ln(x)</span> grow without end, <span class="math">−x²</span> falls without end, and <span class="math">x·sin(x)</span> swings wider and wider. People write <span class="math">lim f(x) = ∞</span> or <span class="math">−∞</span>, but ∞ is not a number. It only says how the limit fails. A curve may cross its asymptote, even again and again. The first example does it once, at x = −8. Only the far end counts.</p><p>Why do only the leading terms count? In <span class="math">(3x² + 2x + 1)/(x² − 5)</span>, the term 3x² is 93.5 % of the top at x = 10, and 99.93 % at x = 1,000. The rest turns to dust, so f behaves like 3x²/x² = 3. That is the rule "divide by the highest power", and a fraction of polynomials has three cases: a higher power on the bottom gives 0, the same power gives the ratio of the leading numbers, and a higher power on the top gives ∞ or −∞. With exactly one more power, the curve follows a slanted line. At the left end, look at the real x: for <span class="math">e^(−x)</span> the leading term is the one that was tiny on the right. The rule fails when the big terms cancel: <span class="math">√(x² + x) − x</span> has two terms of 50 % each on the right, and its limit 1/2 hides in their small difference.</p><p>Some functions win the race. Every power of x beats ln(x), and eˣ beats every power. At x = 10, x¹⁰ is in front. At x = 35.8, eˣ passes it for good. That is why <span class="math">x²/eˣ → 0</span>. At the left end, the giants are e⁻ˣ and 2⁻ˣ. In the AP course (Topic 1.15), limits at infinity describe end behavior, and limits compare how fast functions grow.</p><p>A computer keeps about 16 digits and cannot write numbers above 10³⁰⁸ or below 10⁻³⁰⁸. So eˣ is out of numbers at x = 710. For a quotient of powers and exponentials, this page works with logarithms and still gives the size, such as 10⁻⁴³⁵. Where it cannot, it says so and leaves a dash. At x = 10¹⁶ the computer even says that √(x² + x) − x is 2, although the limit is 1/2. This page checks how many digits are still good.</p>`
