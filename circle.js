// Trigonometry, second part: the unit circle. An angle is a length. Bend a ruler as long as the radius
// around the circle: that is one radian. Unroll the arc of θ onto the line x = 1, and its length is θ. On
// the same line stand sin θ and tan θ, and for a small θ all three are the same: sin θ ÷ θ → 1.
import { ink, marks, words, clamp, handle } from './paper.js'
import { $, layer, formulaBox, measures, facts, put } from './lesson.js'
import { start as shared, begin, touch, bindField, bindLayer, equals } from './calculus.js'
import {
  exact,
  degrees,
  angle,
  digits,
  most,
  guesses,
  specials,
  insight,
  near,
  snap,
  next,
} from './circle.mjs'
import { program } from './circlecode.js'
import { kind, film, look, stops, adopt } from './circlefilm.js'
import { dec, written, tangent, valueWords, bothUnits, turns, big, caption } from './circlewords.js'
import { paint } from './circledraw.js'

const { abs, sin, cos, tan, max, round, atan2, PI } = Math
let grip

export const start = {
  ...shared,
  // The angle in radians, and what the labels show: radians or degrees
  theta: PI / 3,
  unit: 'rad',
  special: false,
  areas: false,
  // The film that a question asks for: false is the whole story, 'radii' counts rulers, and 'turn' turns
  // the point to `aim`
  ask: false,
  aim: 0,
}
const example = { theta: PI / 3, ask: false, aim: 0 }

// ── The panel ───────────────────────────────────────────────────────────────
const row = `<label for="theta">θ =</label><input id="theta" style="color:#bd4b06" aria-describedby="oops" autocomplete="off" autocapitalize="off" spellcheck="false">`
export function openCircle(s) {
  begin(s, {
    example,
    examples: { special: ['Special angles', specials] },
    plain: true,
    row,
    look: () => ({
      tools:
        layer('special', 'Special angles', marks[0], s.special) + layer('areas', 'Areas', marks[2], s.areas),
      tip: 'Drag the orange point',
      picture:
        'The unit circle with a point P that turns around it. The arc from A to P is unrolled onto the vertical line x = 1, where sin θ, θ and tan θ stand as three heights. For a small angle, a lens shows that the three heights are almost the same.',
      insight,
    }),
    panel: () => `<div id="numbers"></div><div class="units" role="group" aria-label="Unit of the labels">
      <button class="tool" id="rad" aria-pressed="${s.unit === 'rad'}">Radians</button><button class="tool" id="deg" aria-pressed="${s.unit === 'deg'}">Degrees</button></div>`,
    bind,
    film,
    stops,
    update,
    adopt,
    leave: (s) => touch(s, { theta: s.theta, ask: false, own: true }),
    // A guess starts the film that shows why. The point turns to the angle of the question.
    reveal: (s, task) => Object.assign(s, { ask: task.film, ...task.reveal?.(s) }),
    tasks,
  })
}
function bind(s) {
  for (const name of ['steady', 'level']) $('#state').classList.toggle(name, true)
  bindField(
    s,
    'theta',
    () => written(look(s).theta, s.unit),
    (theta) => touch(s, { theta, ask: false, own: true }),
    { read: (text) => angle(text, s.unit), most },
  )
  for (const unit of ['rad', 'deg']) $('#' + unit).onclick = () => touch(s, { unit })
  bindLayer(s, 'areas')
  $('#special').onchange = (e) =>
    touch(s, {
      special: e.target.checked,
      theta: e.target.checked ? near(look(s).theta) : look(s).theta,
      own: true,
    })
  const turnTo = (theta) => touch(s, { theta: clamp(-most, theta, most), ask: false, own: true }),
    // A key turns by a degree, and by 15° with Shift. Counting in degrees keeps the numbers round.
    step = (now, way, e) => ((round((degrees(now) + way * (e.shiftKey ? 15 : 1)) * 1e6) / 1e6) * PI) / 180
  grip = handle(
    'Turn the point around the circle. Arrow keys turn it by 1 degree, and with Shift by 15.',
    marks[0],
    (x, y) => {
      if (abs(x) + abs(y) < 1e-6) return
      const now = look(s).theta,
        // Always by the shorter way from where the point is, so that it can go around again and again.
        to = now + ((((atan2(y, x) - now) % (2 * PI)) + 3 * PI) % (2 * PI)) - PI
      turnTo(s.special ? near(to) : snap(to))
    },
    0.1,
  )
  // Right and up turn the point on, left and down turn it back. With special angles, one key is one place.
  grip.button.onkeydown = (e) => {
    const way = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key]
    if (!way) return
    e.preventDefault()
    const now = look(s).theta
    turnTo(s.special ? next(now, way) : step(now, way, e))
  }
}
function update(s) {
  const { theta } = look(s),
    [c, sn] = [cos(theta), sin(theta)],
    tn = tangent(theta),
    names = exact(theta) ?? {},
    d = digits(theta),
    hue = (color, name) => `<span style="color:${color}">${name}</span>`,
    // What people who listen to the page hear: = for a name, and = or ≈ for a number
    say = (label, v, name) => `${label} ${name ? '=' : equals([v, d])} ${name ?? dec(v, d)}`,
    both = bothUnits(theta, s.unit)
  document.querySelectorAll('.units button').forEach((b) => b.setAttribute('aria-pressed', b.id === s.unit))
  $('#special').checked = s.special
  put(
    '#numbers',
    // People who listen to the page hear the point as well, because the box is the first thing they hear.
    formulaBox(
      `${both}<span class="unseen" style="width:1px;height:1px;overflow:hidden;white-space:normal">, so ${say('cos θ', c, names.cos)} and ${say('sin θ', sn, names.sin)}</span>`,
      5 + both.length,
      'fixed',
    ) +
      // The big numbers get smaller when they have many digits, and the rows below keep their place.
      `<div style="min-height:52px">${measures(big('cos θ', c, names.cos, d, words[1]), big('sin θ', sn, names.sin, d, words[2]))}</div>` +
      facts(
        [hue(ink, 'tan θ'), tn === null ? 'does not exist' : valueWords(names.tan, tn, d)],
        [`sin θ ÷ θ${s.unit === 'deg' ? ' (rad)' : ''}`, theta ? dec(sn / theta, d) : '0 ÷ 0: heads for 1'],
        ['Part of a turn', turns(theta)],
      ),
  )
  const state = caption(s, theta)
  return { state, tip: state.length > 54 ? '' : 'Drag the orange point', code: circleCode(s) }
}

export const drawCircle = (s) => paint(s, grip)

// ── Questions ───────────────────────────────────────────────────────────────
// Guesses come first. A film then shows why, and for most of them the point starts at A and turns to the
// angle of the question, so that nothing on the paper gives the answer away.
const over = (s) => !s.t || s.t >= film(s).end,
  // A question starts from a clean sheet: the film of the last one is over, and the point is where it says.
  begins = (change) => (s) => touch(s, { ask: false, ...change }),
  tasks = [
    ...guesses.map((g) => ({
      key: g.key,
      says: () => g.says,
      // A sign stays with its number at the end of a line.
      chips: () => g.chips.map(([label, why, right]) => [label, why.replaceAll('≈ ', '≈\u00a0'), right]),
      start: begins(g.film === 'turn' ? { theta: 0, aim: g.aim } : {}),
      reveal: () => (g.film === 'turn' ? { theta: 0, aim: g.aim } : {}),
      film: g.film,
    })),
    {
      says: () => 'Drag P in the first quarter until sin θ and cos θ are the same. What is θ?',
      start: begins({ theta: 1.2 }),
      done: (s) => over(s) && abs(s.theta - PI / 4) < 0.02 && 'θ = π/4 = 45°: sin θ = cos θ = √2/2 ≈ 0.7071.',
      solve: () => ({ theta: PI / 4 }),
    },
    {
      says: () => 'How small must θ be before sin θ, θ and tan θ agree to 1 % of θ? Slide θ down.',
      start: begins({ theta: 1 }),
      done: (s) => {
        const [a, b, c] = [sin(s.theta), s.theta, tan(s.theta)]
        return (
          over(s) &&
          b !== 0 &&
          max(abs(a - b), abs(b - c), abs(a - c)) < 0.01 * abs(b) &&
          'Closer to 0 than 0.141 (8.1°), the three differ by less than 1 % of θ. That is why sin θ ÷ θ heads for 1.'
        )
      },
      solve: () => ({ theta: 0.1 }),
    },
    {
      says: () => 'Find an angle between 0° and 360° with sin θ = −1/2 and cos θ > 0.',
      start: begins({ theta: 2 }),
      done: (s) =>
        over(s) &&
        s.theta >= 0 &&
        s.theta <= 2 * PI &&
        abs(sin(s.theta) + 0.5) < 0.02 &&
        cos(s.theta) > 0 &&
        '11π/6 = 330° is the exact answer: (cos θ, sin θ) = (√3/2, −1/2). It is the same point as −30°.',
      solve: () => ({ theta: (11 * PI) / 6 }),
    },
    {
      says: () => 'Make tan θ larger than 10. Where is P?',
      start: begins({ theta: 0.5 }),
      done: (s) =>
        over(s) &&
        tangent(s.theta) > 10 &&
        'P is just short of the top or the bottom (less than ≈ 5.7°). The line through the center and P is almost parallel to x = 1, so it meets it very high up.',
      solve: () => ({ theta: (87 * PI) / 180 }),
    },
    {
      says: () => 'Make the arc of the angle exactly as long as the radius. How many degrees is that?',
      start: begins({ theta: 2 }),
      done: (s) =>
        over(s) &&
        abs(s.theta - 1) < 0.02 &&
        '1 radian = 180 ÷ π ≈ 57.30°. Six of them fit around the circle, with ≈ 0.283 left over.',
      solve: () => ({ theta: 1 }),
    },
  ]

export const circleCode = (s) => program(look(s).theta)
