// Sphere, second part. The skin of a ball: every ring of it, cut at the same height, has as much area as the
// ring around it on the can that fits the ball. So the skin is as big as the label of the can: 2πr long and
// 2r high. The film "Peel the ball" is in peel.js, and the flat discs at its end are in flat.js.
import { marks, words, clamp, ease, fade } from './paper.js'
import { $, formulaBox, measures, facts, put, layer } from './lesson.js'
import { begin, bindField, bindLayer, touch, small, field, guessed, guessing } from './calculus.js'
import { skin as skinOf, disc, zone, part, unitsOf, written, balls } from './ball.mjs'
import { spheres, realBalls } from './samples.mjs'
import { skin as answers } from './guesses.mjs'
import * as stage from './stage.js'
import { scene, look, draw, caption, moment, heights, stops, end, says, WALL, brief } from './peel.js'

const { abs, sqrt, sin, cos, PI, max } = Math,
  TAU = 2 * PI

// The planes: their heights as shares of r, so that a zone stays where it is when the ball grows
const zones = { lo: -0.25, hi: 0.5 }
export const start = {
  ...zones,
  // The layers: the glass can around the ball, and the zone
  can: true,
  zone: true,
}
let grips,
  // The formula of the skin is the answer to the first question. It is there (2) after the guess, or when the
  // film has come to it. The film adds up the belts first, and then the box has only the number (1).
  told = 0

// Every ball has the planes where they were at the start, and the Earth has them at the tropics.
const tropics = { lo: -sin((balls.earth.tilt * PI) / 180), hi: sin((balls.earth.tilt * PI) / 180) },
  examples = {
    plain: ['Balls', spheres.map((ball) => ({ ...ball, ...zones }))],
    real: [
      'Real balls',
      realBalls.map((ball) => ({ ...ball, ...(ball.ball === 'earth' ? tropics : zones) })),
    ],
  }

// ── The picture ─────────────────────────────────────────────────────────────
// The first picture is the film at time 0, so that nothing jumps when the film starts.
export function drawSkin(s) {
  // The words that fit are known when the paper has its size.
  put('#state', caption(s))
  if (!stage.paint(s, scene(s), look(s))) return
  const { r } = s,
    [a, b] = heights(s)
  // Straight out from the edges of the zone to the can, but not through the ball
  if (s.zone)
    fade(moment(s).zone, () => {
      for (const y of [a, b]) {
        const inner = sqrt(max(0, r * r - y * y))
        for (let k = 0; k < 12; k++) {
          const [x, z] = [sin((k * TAU) / 12), cos((k * TAU) / 12)]
          stage.trace(
            [
              [inner * x, y, inner * z],
              [WALL * r * x, y, WALL * r * z],
            ],
            (p) => !stage.behind(p, [0, 0, 0], r),
            marks[1],
            1.4,
            { dash: [3, 4] },
          )
        }
      }
    })
  // Handles are for the first picture. They fade away when the film starts, so that nothing is in its way.
  const here = 1 - ease(s.t, 0, 0.35)
  grips.r(here ? r : null, undefined, here)
  grips.lo(s.zone && here ? a : null, [0, 0, 1.4 * r], here)
  grips.hi(s.zone && here ? b : null, [0, 0, 1.4 * r], here)
  draw(s)
}

// ── The panel ───────────────────────────────────────────────────────────────
export function openSkin(s) {
  Object.assign(seen, { asked: false, cap: false, belt: false })
  before = null
  told = 0
  begin(s, {
    example: { r: 2, ball: '' },
    examples,
    plain: stage.title(s),
    label: 'Ball',
    still: true,
    title: stage.title,
    look: () => ({
      tools: layer('can', 'Can', '#9a99b3', s.can) + layer('zone', 'Zone', marks[1], s.zone),
      tip: 'Drag to turn',
      picture:
        'A ball in a glass can on a glass table, with two teal planes that cut a zone out of the ball.',
      insight: `<h2>The skin is a label</h2>
<p>A ball fits a can exactly. Cut both with the same two parallel planes, a distance h apart. The belt of the ball and the belt of the can have the same area, <span class="math">2πr · h</span>, wherever the planes are, even at the pole.</p>
<p>Why? Take a very thin belt. It is slanted: along the ball it is wider than h by a factor, and around the ball it is shorter than on the can by the same factor. Wider and shorter cancel, and only the height counts. A thick belt is a stack of thin ones, so it has <span class="math">2πr · h</span> too.</p>
<p>So the whole skin is as big as the whole label of the can: 2πr long and 2r high. That is <span class="math">S = 2πr · 2r = 4πr²</span>, or four flat discs with the area πr². Archimedes found this more than 2,200 years ago.</p>
<p>A map of the Earth that keeps areas does what the film does. Lambert's map of 1772 pushes every belt straight out onto a cylinder. Every country keeps its area, but near the poles its shape is stretched. No flat map can keep both, because a skin cannot be laid flat without stretching.</p>
<p>Real balls are not perfect: the rules allow a tennis ball to be 6.54 to 6.86 cm across, and the Earth is a little flatter than a ball. Here every ball in the menu is perfectly round, with the radius that the menu says.</p>
<p>The AP Calculus course does not ask for the area of a sphere. The idea is the one of Volume: cut it into thin pieces, find each piece, add them up. The program here does that with an integral.</p>`,
    }),
    panel:
      () => `<div class="fields">${field('lo', 'from')}${field('hi', 'to')}</div><div id="numbers" class="stack"></div>
      <div class="params slim">${stage.radiusDial()}</div>`,
    bind,
    film: () => ({ name: 'Peel the ball', end }),
    stops: () => stops,
    update,
    tasks,
  })
}
function bind(s) {
  stage.open(s)
  bindLayer(s, 'can')
  bindLayer(s, 'zone')
  stage.bindRadius(s)
  // The fields say only "from" and "to", so the names for people who listen say what they are.
  $('#lo').setAttribute('aria-label', 'Height of the lower plane (from)')
  $('#hi').setAttribute('aria-label', 'Height of the upper plane (to)')
  // The planes are typed as heights. The state keeps them as shares of r.
  for (const [id, word] of [
    ['lo', 'The first plane has to be below the second one.'],
    ['hi', 'The second plane has to be above the first one.'],
  ])
    bindField(
      s,
      id,
      () => stage.tidy(s[id] * s.r),
      (n) => {
        if (abs(n) > s.r) return `The plane has to cut the ball: between −${small(s.r)} and ${small(s.r)}.`
        const share = n / s.r
        if (id === 'lo' ? share >= s.hi : share <= s.lo) return word
        touch(s, { [id]: share, own: true })
      },
    )
  grips = {
    r: stage.radiusHandle(s),
    ...Object.fromEntries(
      ['lo', 'hi'].map((id) => [
        id,
        stage.slide(id === 'lo' ? 'Lower plane' : 'Upper plane', marks[0], {
          axis: [0, 1, 0],
          set: (height) => {
            const share = clamp(-1, +(height / s.r).toFixed(2), 1),
              [low, high] = id === 'lo' ? [-1, s.hi - 0.05] : [s.lo + 0.05, 1]
            touch(s, { [id]: clamp(low, share, high), own: true })
          },
          step: () => 0.05 * s.r,
        }),
      ]),
    ),
  }
}
function update(s) {
  const [a, b] = heights(s),
    units = unitsOf(s.ball),
    all = written(skinOf(s.r), stage.tidy),
    { area } = zone(s.r, a, b),
    ratio = 100 * part(s.r, a, b),
    // Three digits are enough for a share: 37.5 %, 39.8 %
    percent = +ratio.toPrecision(3),
    exact = abs(percent - ratio) < 1e-9,
    zoneText = brief(written(area, stage.tidy)),
    unit = units ? ' ' + units.area : ''
  see(s)
  told = max(told, guessed(s) || !guessing(s) ? 2 : says(s.t))
  put(
    '#numbers',
    formulaBox(
      told ? `S ${told > 1 ? '= 4πr² ' : ''}${all.sign} <em>${all.text}${unit}</em>` : 'S = <em>?</em>',
      11 + all.text.length + unit.length,
    ) +
      measures(
        ['Zone 2πr · h', (zoneText.exact ? zoneText.text : '≈ ' + zoneText.rounded) + unit, words[1]],
        // Between the tropics, the share is the answer to the question about the Earth, so it waits for the guess.
        [
          'Share of the skin',
          guessing(s) && s.ball === 'earth' ? '?' : `${exact ? '' : '≈ '}${percent} %`,
          '#211f3c',
        ],
      ) +
      facts(
        [
          'Its belt on the can',
          zoneText.exact ? stage.pi(area, units?.area) : '≈ ' + zoneText.rounded + unit,
        ],
        ['One flat disc: πr²', stage.pi(disc(s.r), units?.area)],
      ),
  )
  // A caption that ends with a question mark needs no full stop.
  const said = caption(s),
    length = units ? ' ' + units.length : ''
  stage.describe(
    s.t
      ? `The film Peel the ball. ${said}${/[.?!]$/.test(said) ? '' : '.'}`
      : `A ball of radius ${small(s.r)}${length} in a glass can. Between two planes, a zone of the ball has the area ${
          zoneText.exact ? zoneText.text + ', about ' : 'about '
        }${zoneText.rounded}${unit}, which is ${exact ? '' : 'about '}${percent} percent of its skin.`,
  )
  return {
    state: caption(s),
    tip: 'Drag to turn',
    code: skinCode(s),
  }
}

// ── Questions ───────────────────────────────────────────────────────────────
// A cap at the top and a belt around the equator that are both r/2 high have the same area. That question is
// solved when somebody has seen both, so `seen` remembers what the planes have been since it was asked. The
// question about doubling the radius needs the radius from the moment it was asked. Until then neither is
// solved, whatever the planes and the radius are.
const seen = { asked: false, cap: false, belt: false },
  half = (s) => abs(s.hi - s.lo - 0.5) < 0.03,
  cap = (s) => half(s) && (abs(s.hi - 1) < 0.03 || abs(s.lo + 1) < 0.03),
  belt = (s) => half(s) && abs(s.lo + s.hi) < 0.03
function see(s) {
  seen.cap ||= cap(s)
  seen.belt ||= belt(s)
}
let before = null
const plain = (s) => !s.ball,
  // A length with its unit, to four digits
  long = (s, n) => small(+n.toPrecision(4)) + (unitsOf(s.ball) ? ' ' + unitsOf(s.ball).length : '')
const tasks = [
  {
    first: true,
    when: (s) => s.ball !== 'earth',
    says: () => 'How many flat discs, as wide as the ball, together have as much area as its skin?',
    chips: () => answers.discs,
  },
  {
    first: true,
    when: (s) => s.ball === 'earth',
    says: () => 'How much of the Earth lies between the tropics, 23.44° north and south?',
    chips: () => answers.tropics,
  },
  {
    says: () => 'Put the planes so that the zone is exactly half of the skin.',
    done: (s) =>
      abs(part(s.r, ...heights(s)) - 0.5) < 0.005 &&
      'Half of the skin is as high as the radius: 2πr · r = 2πr², whether the zone is at the pole or at the equator.',
    solve: () => ({ lo: -0.5, hi: 0.5 }),
  },
  {
    // 10π needs a ball with at least that much skin: 4πr² ≥ 10π
    when: (s) => plain(s) && s.r >= 1.6,
    says: () => 'Make a zone with the area 10π.',
    done: (s) => {
      const h = (s.hi - s.lo) * s.r,
        [r, shown] = [stage.tidy(s.r), stage.tidy(h)],
        // A zone that is near enough is accepted, and the numbers on the page are rounded. Only an equation that
        // is true for the numbers as they are written, and for the zone itself, has a "=".
        sign = abs(2 * s.r * h - 10) < 1e-9 && abs(2 * +r * +shown - 10) < 1e-9 ? '=' : '≈'
      return (
        abs(zone(s.r, ...heights(s)).area.of - 10) < 0.05 &&
        `${shown} high: 2π · ${r} · ${shown} ${sign} 10π. For any radius, h = 5 ÷ r.`
      )
    },
    solve: (s) => ({ lo: -2.5 / (s.r * s.r), hi: 2.5 / (s.r * s.r) }),
  },
  {
    start: (s) => Object.assign(seen, { asked: true, cap: cap(s), belt: belt(s) }),
    says: (s) =>
      `A cap at the top and a belt at the equator are both ${long(s, s.r / 2)} high. Which one has more skin? Move the planes to see both.`,
    done: (s) =>
      seen.asked &&
      seen.cap &&
      seen.belt &&
      `The same: ${stage.pi(zone(s.r, 0, s.r / 2).area, unitsOf(s.ball)?.area)}. A zone has 2πr · h wherever it is, even as a cap at the pole.`,
    solve: () => ((seen.cap = true), { lo: -0.25, hi: 0.25, own: true }),
  },
  {
    when: (s) => s.r <= 3500,
    start: (s) => (before = s.r),
    says: () => 'Double the radius. How many times larger is the skin?',
    done: (s) =>
      before !== null &&
      abs(s.r - 2 * before) < 0.01 * before &&
      `${stage.pi(skinOf(before), unitsOf(s.ball)?.area)} grows to ${stage.pi(skinOf(s.r), unitsOf(s.ball)?.area)}: 4 times as large, because r is squared. The volume would be 8 times as large.`,
    solve: () => ({ r: 2 * before, own: true }),
  },
  {
    when: plain,
    says: () => 'Type a radius so that the skin is 100 square units.',
    done: (s) =>
      abs(skinOf(s.r).value - 100) < 1 &&
      `4πr² = 100 when r = √(100 ÷ 4π) ≈ ${stage.tidy(sqrt(100 / (4 * PI)))}.`,
    solve: () => ({ r: +sqrt(100 / (4 * PI)).toFixed(2), own: true }),
  },
]

// ── Python ──────────────────────────────────────────────────────────────────
export function skinCode(s) {
  const [a, b] = heights(s)
  return `import sympy as sp

x = sp.symbols("x", real=True)
r = sp.Rational("${s.r}")   # the radius
# The heights of the two planes
a = sp.Rational("${+a.toFixed(6)}")
b = sp.Rational("${+b.toFixed(6)}")

# The curve that spins into the ball
f = sp.sqrt(r**2 - x**2)
slope = sp.diff(f, x)
# A thin belt at the height x is dx high. Along the ball
# it is sqrt(1 + slope**2) times as wide, and around the
# ball it is 2*pi*f long. So per unit of height it has
# the area 2*pi*f*sqrt(1 + slope**2).
inside = sp.simplify(f**2 * (1 + slope**2))
per_x = 2 * sp.pi * sp.sqrt(inside)
print("skin per unit of height:", per_x)   # 2*pi*r, no x in it
# So a belt has the same skin wherever it is.

zone = sp.integrate(per_x, (x, a, b))
print("zone:", zone, "=", sp.N(zone, 8))
print("whole skin:", sp.integrate(per_x, (x, -r, r)))
share = sp.N(100 * zone / (4 * sp.pi * r**2), 6)
print("share:", share, "%")
# The label of the can: 2*pi*r long and 2*r high
print("label:", 2 * sp.pi * r * 2 * r)`
}
