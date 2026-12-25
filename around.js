// Circle, second part: 2πr. Enlarge a picture, and everything in it grows by the same factor. So the radius fits
// around every circle equally often, 2π times. The film is in around.mjs: it rolls a wheel, lays its radius along
// the rim, and enlarges the whole picture.
import {
  ink,
  marks,
  words,
  clamp,
  narrow,
  margins,
  sheet,
  at,
  line,
  path,
  dot,
  disc,
  text,
  fade,
  handle,
  ease,
} from './paper.js'
import { $, formulaBox, measures, facts, put } from './lesson.js'
import { begin, touch, small, dial, bindDial, slip, playing } from './calculus.js'
import { around as bank } from './guesses.mjs'
import { rounds } from './rounds.mjs'
import { mark, radiusDial, bindRadius } from './pie.js'
import { TAU, fig, long, when, stops, look, picture, frame } from './around.mjs'
import * as rope from './rope.js'
import { when as ropeWhen, stops as ropeStops, look as ropeLook } from './rope.mjs'

const { PI, SQRT1_2, abs, min, floor, round, hypot } = Math
let grips

// What the films have set: the wheel and its radii, and the rope. `aim` is what the film enlarges to, and `more` is
// the rope that is added. `knows` and `learned` say what a visitor has seen, so that it stays seen.
const fresh = { turns: 0, laid: 0, said: 0, scale: 1, aim: 2, unrolled: 0, joined: 0, rolled: 0 }
export const start = { ...fresh, rope: false, more: 1, knows: false, learned: false, guessed: [] }

// ── Numbers for people ──────────────────────────────────────────────────────
const around = (s) => TAU * s.r,
  // 2 is twice, and the others are times
  times = (n) => (n === 2 ? 'twice' : small(n) + ' times'),
  capital = (text) => text[0].toUpperCase() + text.slice(1),
  // Has the film told the number yet? Then it stays told.
  told = (s) => s.knows || look(s).said > 0.5

const lower = (name) => name.replace(/^(A|The) /, (word) => word.toLowerCase()),
  examples = {
    plain: ['Circles', [1, 2, 3].map((r) => ({ name: `Radius ${r}`, r, round: '', rope: false }))],
    real: [
      'Real circles',
      Object.entries(rounds).map(([round, { name, r }]) => ({ name, r, round, rope: false })),
    ],
    rope: [
      'A rope around',
      ['earth', 'quarter', 'eye'].map((round) => ({
        name: lower(rounds[round].name),
        r: rounds[round].r,
        round,
        rope: true,
      })),
    ],
  }
const title = (s) => `r = ${long(s, s.r)}`

// ── Words ───────────────────────────────────────────────────────────────────
// One short sentence for each step of the film, and for the picture at rest
function caption(s) {
  if (s.rope) return rope.caption(s)
  const { turns, laid, said, scale } = look(s),
    c = TAU * turns,
    m = min(laid, c),
    full = turns > 1 - 1e-6,
    whole = floor(m + 1e-9),
    rest = +(m - whole).toFixed(3)
  // The enlarged picture says "as far" only for a wheel that has rolled its turn, and only when the number is told.
  if (scale > 1.001 && full && told(s))
    return scale < s.aim - 1e-6
      ? `Enlarge everything ${times(s.aim)}. Still ${small(c, 3)} radii fit.`
      : `${capital(times(scale))} as wide, ${times(scale)} as far: C = 2π · r.`
  if (said > 0.5)
    return full
      ? 'A width is 2 radii, and π widths fit around: 2π radii.'
      : `${small(c, 3)} radii fit along this rim.`
  if (m > 0 && m >= c - 1e-6)
    return whole
      ? `It fits ${whole === 1 ? 'once' : whole + ' times'}${rest ? `, and ${rest} of a radius more` : ''}.`
      : 'Less than one radius fits.'
  if (m >= 1) return 'Lay the radius along the rim again and again.'
  if (m > 0) return 'The radius at the start falls flat onto the line.'
  if (turns) return 'One turn lays the rim flat and leaves a radius behind.'
  if (s.round) return `${rounds[s.round].name}: ${title(s)}`
  return s.knows
    ? 'A wheel on a line. Roll it, or play the film.'
    : 'A wheel on a line. Guess first, then watch.'
}

// ── The page ────────────────────────────────────────────────────────────────
export function openAround(s) {
  begin(s, {
    example: { r: 1, round: '', ...fresh },
    examples,
    plain: title(s),
    label: 'Circle',
    still: true,
    title,
    look: () => ({
      tools: '',
      tip: 'Roll the wheel',
      picture:
        'A wheel stands on a line. It rolls one turn along the line and lays its rim on it. Orange radii of the wheel lie in a row along the rim, and then the whole picture is enlarged. For the rope, a ring around a ball unrolls into a line, gets a piece, and closes again a little larger.',
      insight: `<h2>Why every circle is 2πr around</h2>
      <p>Enlarge a picture, and everything in it grows by the same factor. Make a photo of a coin twice as large, and the coin is twice as wide, its edge is twice as long, and its radius is twice as long, too. So the radius fits around the large coin as often as around the small one: the number of radii around a circle does not depend on its size. The film measures it: 6 radii and a bit more, 0.283.</p>
      <p>What is that number? In the first tab, π is how many widths fit around a circle. Two radii make one width d, so 2π radii fit around: <span class="math">C = 2π · r = π · d</span>. It is the same π for a coin, a bicycle wheel and a circle as large as the equator.</p>
      <p>Be careful with the area. A picture that is twice as large has an area that is 4 times as large, because an area has two lengths in it, and both double. A way around is only one length, so it only doubles. That is why r is alone in <span class="math">2πr</span> and squared in <span class="math">πr²</span>.</p>
      <p>The same idea gives the radian. One <strong>radian</strong> is the angle at the center that cuts out an arc as long as the radius. Since 2π radii fit around, a full turn is 2π radians. A circle with r = 1 is 2π around.</p>
      <p>Look at C = 2πr as a function of r: it is a straight line, and its slope is 2π. If the radius grows by 1, the way around grows by 2π ≈ 6.28, whatever the radius is. That is the surprise of the rope. A rope lies tight around the Earth, and it is made 1 m longer. If it floats at the same height everywhere, <span class="math">2π · h = 1 m</span>, so h = 1 ÷ 2π m ≈ 16 cm. The Earth does not matter. Around a coin it is the same 16 cm.</p>`,
    }),
    panel: () =>
      `<div id="numbers" class="stack"></div><div class="params moves">${radiusDial()}${dial('scale', 'Enlarge ×', 1, 4, 0.25)}${dial('more', 'More rope', 0.1, 10, 0.1)}</div>`,
    bind,
    film: (s) => (s.rope ? { name: 'Lift it', end: ropeWhen.end } : { name: 'Roll it', end: when.end }),
    stops: (s) => (s.rope ? ropeStops : stops),
    adopt: (s) => (s.rope ? ropeLook(s) : look(s)),
    // A question starts from a clean sheet, and the film shows the answer. A guess is made only once.
    reveal: (s, { key }) =>
      Object.assign(s, fresh, key && { guessed: [...s.guessed, key === 'way' ? 'way ' + s.round : key] }),
    update,
    tasks,
  })
}
function bind(s) {
  bindRadius(s)
  bindDial(
    s,
    'scale',
    () => look(s).scale,
    (scale) => {
      if (scale < 1 || scale > 4) return 'Choose an enlargement from 1 to 4.'
      touch(s, scale > 1 ? { scale, aim: scale } : { scale })
    },
    { most: Infinity },
  )
  bindDial(
    s,
    'more',
    () => s.more,
    (more) => {
      if (more < 0.1 || more > 10) return 'Choose a length from 0.1 to 10 m.'
      touch(s, { more })
    },
    { most: Infinity },
  )
  // The wheel and a point on its rim. Enlarging moves every point along a ray from the start of the line, so the
  // point on the rim goes out along its ray.
  const arrows = (more) => (e) => {
    const way = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1 }[e.key]
    if (!way) return
    e.preventDefault()
    more(way * (e.shiftKey ? 1 : 0.25))
  }
  grips = {
    roll: handle(
      'Roll the wheel',
      marks[0],
      (x) => touch(s, { turns: clamp(0, x / (TAU * look(s).scale), 1) }),
      0.25,
    ),
    size: handle(
      'Enlarge the picture',
      marks[0],
      (x, y) => {
        const [px, py] = rimPoint(look(s).turns),
          scale = clamp(1, (x * px + y * py) / (px * px + py * py), 4)
        touch(s, { scale, aim: scale })
      },
      0.25,
    ),
  }
  grips.size.button.onkeydown = arrows((by) => {
    const scale = clamp(1, +(look(s).scale + by).toFixed(2), 4)
    touch(s, { scale, aim: scale })
  })
}
// The point on the rim of the wheel that the hand takes, in radii and before it is enlarged
const rimPoint = (turns) => [TAU * turns + SQRT1_2, 1 + SQRT1_2]
function update(s) {
  // The rope has its own dial, and the wheel has its own.
  $('#scale').closest('.param').hidden = s.rope
  $('#more').closest('.param').hidden = !s.rope
  if (s.rope) {
    if (rope.told(s)) s.learned = true
    put('#numbers', rope.numbers(s))
    return { state: rope.caption(s), tip: 'Try More rope', code: aroundCode(s) }
  }
  const C = around(s),
    shown = told(s),
    // The way around a real circle is the answer of its question, so it waits for the answer.
    value = shown && (!s.round || s.guessed.includes('way ' + s.round)) ? long(s, C) : '?'
  if (shown) s.knows = true
  put(
    '#numbers',
    formulaBox(shown ? `C = 2πr <em>≈ ${value}</em>` : 'C = <em>?</em>', 8 + long(s, C).length, 'fixed') +
      measures(
        ['Radius r', long(s, s.r), words[0]],
        ['Around C', value === '?' ? '?' : '≈ ' + value, words[1]],
      ) +
      facts(['C ÷ r', shown ? '2π ≈ 6.2832' : '?'], ['C ÷ d', shown ? 'π ≈ 3.1416' : '?']),
  )
  return { state: caption(s), tip: 'Roll the wheel', code: aroundCode(s) }
}

// ── The drawing ─────────────────────────────────────────────────────────────
// One picture of the wheel with its radii. The enlarged one is drawn in full, and the first one stays behind, pale.
function scene(p, ghost = false) {
  const [hub, spot] = [p.wheel, p.mark].map((point) => at(...point)),
    per = at(1, 0)[0] - at(0, 0)[0]
  if (p.c > 1e-6) line(at(0, 0), at(p.c, 0), marks[1], 4.5)
  disc(hub, per * p.wheel[1], ghost ? null : '#ffffffe8', marks[1], 3.5)
  line(hub, spot, marks[0], 4)
  if (ghost) return dot(spot, '#aeadc4')
  for (const { a, b, p: fall, solid } of p.bars) {
    const [from, to] = [a, b].map((point) => at(...point)),
      along = (u) => from.map((v, i) => v + (to[i] - v) * u),
      // Radii that lie in a row have a small gap between them.
      gap = (2.5 * fall) / (hypot(to[0] - from[0], to[1] - from[1]) || 1)
    line(along(gap), along(solid < 1 ? solid : 1 - gap), marks[0], 4)
    if (solid < 1) fade(0.45, () => line(along(solid), along(1 - gap), marks[0], 3, { dash: [3, 6] }))
  }
  mark(spot)
}
// The number of every radius, and the bracket with the sum. The letters keep their size when the paper zooms out, so
// they need room: below 29 pixels for a radius, the number of the last piece (0.283) would touch the number of the
// radius above it. Then they fade out, and they come back when the picture has grown.
function numbers(p, L) {
  const roomy = ease(L.scale * (at(1, 0)[0] - at(0, 0)[0]), 29, 33)
  for (const { a, count, alpha, j, room } of p.bars)
    fade(alpha * roomy, () => {
      const [x, y] = at(...count),
        piece = room < 1 - 1e-9
      // A piece that is only a part of a radius has a small line down to its number.
      if (piece) line([x, at(0, a[1])[1] + 7], [x, y - 12], marks[0], 1.4)
      text(piece ? String(+room.toFixed(3)) : String(j), x, y, { size: 15, color: words[0] })
    })
  const { alpha, from, to, at: place } = p.sum
  if (!alpha || p.c < 0.05) return
  const [[x0, y0], [x1]] = [from, to].map((point) => at(...point)),
    tick = (x) =>
      path(
        [
          [x, y0 - 6],
          [x, y0 + 6],
        ],
        marks[1],
        2.4,
      )
  fade(alpha, () => {
    tick(x0)
    tick(x1)
    line([x0, y0], [x1, y0], marks[1], 2.4)
    fade(roomy, () =>
      text(L.turns === 1 ? '2π ≈ 6.283 radii' : `${small(TAU * L.turns, 3)} radii`, ...at(...place), {
        size: 15,
        color: words[1],
      }),
    )
  })
}
export function drawAround(s) {
  if (s.rope) {
    grips.roll(null)
    grips.size(null)
    return rope.drawRope(s)
  }
  const L = look(s),
    { x, y } = frame(L.cam, L.turns),
    now = picture(L, L.scale)
  sheet(x, y, {
    equal: true,
    axes: false,
    film: true,
    cell: () => (L.cam > 2.5 ? 1 : 0.5),
    room: { side: narrow() ? 10 : 16, top: margins.top + 46, bottom: margins.bottom },
  })
  line(at(x[0] - 4, 0), at(x[1] + 4, 0), '#aeadc4', 1.8)
  if (L.scale > 1.001) fade(0.32, () => scene(picture(L, 1), true))
  scene(now)
  numbers(now, L)
  if (L.said)
    fade(L.said, () =>
      slip(
        [
          ['C', words[1]],
          [' = 2π · ', ink],
          ['r', words[0]],
        ].map(([text, color]) => ({ text, color })),
      ),
    )
  const free = !playing()
  // While the film runs, the handle is a plain dot.
  if (!free) dot(at(...now.wheel), marks[0])
  grips.roll(free ? at(...now.wheel) : null)
  grips.size(free && !narrow() ? at(...rimPoint(L.turns).map((v) => v * L.scale)) : null)
}

// ── Questions ───────────────────────────────────────────────────────────────
// How long is the way around a real circle? Every wrong answer is a typical mistake, with the number that it makes.
function wayAround(s) {
  const { r, round: key } = s,
    { unit: u, says } = rounds[key],
    C = TAU * r,
    own = (n, square) => `${fig(n)} ${u}${square ? '²' : ''}`
  return [
    [2 * r, own(2 * r), 'That is the width, 2r. The way around is π times as long.'],
    [PI * r, own(PI * r), 'That is π · r, half of the way around. One turn is 2π · r.'],
    [PI * r * r, own(PI * r * r, true), `That is πr², an area in square ${u}. A way around is a length.`],
    [C, own(C), `${says} So C = 2π · ${own(r)} ≈ ${own(C)}.`, true],
  ]
    .sort(([a], [b]) => a - b)
    .map(([, label, why, right]) => [label, why, right])
}
// How many turns does a bicycle wheel make on 1 km? Its radius is the one of the example, in cm.
function turnsOf({ r }) {
  const turns = (c) => 1e5 / c,
    say = (c) => round(turns(c)).toLocaleString('en-US'),
    C = TAU * r,
    one = `2π · ${fig(r)} cm ≈ ${fig(C)} cm`
  return [
    [2 * TAU * r, `That takes the width, ${fig(2 * r)} cm, as the radius. One turn is ${one}.`],
    [C, `One turn is ${one}, and 1 km is 100,000 cm: about ${say(C)} turns.`, true],
    [PI * r, `That is half a turn: π · ${fig(r)} cm. One turn is ${one}.`],
    [PI * r * r, `That divides by πr², an area. One turn is ${one}: ${say(C)} turns.`],
  ]
    .sort(([a], [b]) => b - a)
    .map(([c, why, right]) => [`about ${say(c)}`, why, right])
}
const knows = (s) => !s.rope && told(s),
  tasks = [
    {
      key: 'twice',
      first: true,
      when: (s) => !s.rope && !s.guessed.includes('twice'),
      says: () => 'How much farther does a wheel twice as wide roll in one turn?',
      chips: () => bank.twice,
    },
    {
      key: 'way',
      first: true,
      when: (s) => !s.rope && !!s.round && !s.guessed.includes('way ' + s.round),
      // The question can still be open when another circle has been chosen.
      says: (s) => `How long is the way around ${lower(rounds[s.round]?.name ?? 'a circle')}?`,
      chips: (s) => (s.round ? wayAround(s) : []),
    },
    {
      first: true,
      when: (s) => !s.rope && s.round === 'bicycle',
      says: (s) => `A bicycle wheel (r = ${fig(s.r)} cm) rolls 1 km. How many turns is that?`,
      chips: turnsOf,
    },
    {
      when: knows,
      says: () => 'Make a wheel that rolls exactly 10 in one turn. How large is its radius?',
      done: (s) =>
        abs(around(s) - 10) < 0.06 &&
        `With r = ${small(s.r)}, one turn is ${small(around(s))}. Exactly: r = 10 ÷ 2π ≈ 1.59.`,
      solve: () => ({ r: 10 / TAU, round: '' }),
    },
    {
      when: knows,
      says: () => 'Which radius makes the way around exactly 3π?',
      done: (s) => abs(s.r - 1.5) < 1e-9 && 'With r = 1.5, C = 2π · 1.5 = 3π ≈ 9.4248.',
      solve: () => ({ r: 1.5, round: '' }),
    },
    {
      when: knows,
      says: () => 'Enlarge the picture so that the large wheel rolls 3 times as far as the small one.',
      done: (s) =>
        abs(look(s).scale - 3) < 0.01 &&
        !s.t &&
        'All lengths are 3 times as long, so the way around is 3 · 2π ≈ 18.85 radii.',
      solve: () => ({ scale: 3, aim: 3, turns: 1, laid: TAU, said: 1 }),
    },
    ...rope.tasks,
  ]

// ── Python ──────────────────────────────────────────────────────────────────
export function aroundCode(s) {
  if (s.rope) return rope.code(s)
  return `import sympy as sp

r = sp.Rational("${+s.r.toFixed(6)}")  # the radius
C = 2 * sp.pi * r  # the way around
print("around:", C, "=", sp.N(C, 8))
print("the radius fits", sp.N(C / r, 8), "times, and the width fits", sp.N(C / (2 * r), 8), "times")

# Enlarge the picture k times: the radius is k·r, and every length grows by the same factor.
k = sp.symbols("k", positive=True)
print("enlarged k times, the way around is", sp.simplify(2 * sp.pi * (k * r) / C), "times as long")`
}
