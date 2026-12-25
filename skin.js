// Sphere, second part. The skin of a ball: every ring of it, cut at the same height, has as much area as
// the ring around it on the can that fits the ball. So the skin is as big as the label of the can: 2πr
// long and 2r high.
// This is the first simple version: it shows how a tab uses the stage.
import { marks, words, ease, clamp } from './paper.js'
import { formulaBox, measures, facts, put, layer } from './lesson.js'
import { begin, bindField, bindLayer, touch, small, field } from './calculus.js'
import { skin as skinOf, disc, zone, part, unitsOf, written, balls } from './ball.mjs'
import { spheres, realBalls } from './samples.mjs'
import * as stage from './stage.js'
import * as S from './solids.mjs'

const { abs, sqrt, sin, cos, PI } = Math,
  TAU = 2 * PI,
  DARK = '#5a3dd6'

// The planes: their heights as shares of r, so that a zone stays where it is when the ball grows
const zones = { lo: -0.25, hi: 0.5 }
export const start = {
  ...zones,
  // The layers: the glass can around the ball, and the zone
  can: true,
  zone: true,
}
let grips

// Every ball has the planes where they were at the start, and the Earth has them at the tropics.
const tropics = { lo: -sin((balls.earth.tilt * PI) / 180), hi: sin((balls.earth.tilt * PI) / 180) },
  examples = {
    plain: ['Balls', spheres.map((ball) => ({ ...ball, ...zones }))],
    real: [
      'Real balls',
      realBalls.map((ball) => ({ ...ball, ...(ball.ball === 'earth' ? tropics : zones) })),
    ],
  },
  // Heights of the planes
  heights = ({ r, lo, hi }) => [lo * r, hi * r]

// ── The picture ─────────────────────────────────────────────────────────────
const end = 4
// The zone slides straight out of the ball onto the can: τ = 0 is on the ball and τ = 1 on the can.
const slides = ({ t }) => (t ? ease(t, 0.6, 3) : 0)
export function scene(s) {
  const { r } = s,
    [a, b] = heights(s),
    tau = slides(s),
    ring = (from, to, color, tau = 0, alpha = 1) =>
      S.ring({ radius: r, from, to, tau, axis: 'y', color, alpha })
  return [
    stage.table(r),
    // The ball in three bands, so that the zone has its own color
    ring(-r, a, S.LIGHT_VIOLET),
    ring(b, r, S.LIGHT_VIOLET),
    s.zone ? ring(a, b, DARK, tau) : ring(a, b, S.LIGHT_VIOLET),
    // The same zone on the wall of the can, where the label is
    s.zone && !tau ? ring(a, b, DARK, 1, 0.6) : [],
    s.can ? S.tube({ axis: 'y', from: -r, to: r, radius: r }) : [],
    s.zone ? [a, b].map((value) => S.pane({ plane: 'y', value, size: [1.4 * r, 1.4 * r] })) : [],
  ]
}
export function drawSkin(s) {
  if (!stage.paint(s, scene(s))) return
  const { r } = s,
    [a, b] = heights(s)
  if (s.zone && !slides(s))
    // Straight out from the edges of the zone to the can, but not through the ball
    for (const y of [a, b]) {
      const inner = sqrt(Math.max(0, r * r - y * y))
      for (let k = 0; k < 12; k++) {
        const [x, z] = [sin((k * TAU) / 12), cos((k * TAU) / 12)]
        stage.trace(
          [
            [inner * x, y, inner * z],
            [r * x, y, r * z],
          ],
          (p) => !stage.behind(p, [0, 0, 0], r),
          marks[1],
          1.4,
          { dash: [3, 4] },
        )
      }
    }
  grips.r(r)
  if (s.zone) {
    grips.lo(a, [0, 0, 1.4 * r])
    grips.hi(b, [0, 0, 1.4 * r])
  } else {
    grips.lo(null)
    grips.hi(null)
  }
}

// ── The panel ───────────────────────────────────────────────────────────────
export function openSkin(s) {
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
      insight:
        '<h2>The skin is a label</h2><p>A ball fits a can exactly. Cut both with two planes that are the same distance apart, and the belt of the ball has as much skin as the belt of the can. This is true wherever the planes are, even at the pole.</p><p>The whole skin of the ball is then as big as the label of the can: <span class="math">2πr · 2r = 4πr²</span>.</p>',
    }),
    panel:
      () => `<div class="fields">${field('lo', 'from')}${field('hi', 'to')}</div><div id="numbers" class="stack"></div>
      <div class="params slim">${stage.radiusDial()}</div>`,
    bind,
    film: () => ({ name: 'Peel the ball', end }),
    update,
    tasks,
  })
}
function bind(s) {
  stage.open(s)
  bindLayer(s, 'can')
  bindLayer(s, 'zone')
  stage.bindRadius(s)
  // The planes are typed as heights. The state keeps them as shares of r.
  for (const [id, other, word] of [
    ['lo', 'hi', 'The first plane has to be below the second one.'],
    ['hi', 'lo', 'The second plane has to be above the first one.'],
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
    share = 100 * part(s.r, a, b),
    // Three digits are enough for a share: 37.5 %, 39.8 %
    percent = +share.toPrecision(3),
    zoneText = written(area, stage.tidy)
  put(
    '#numbers',
    formulaBox(
      `S = 4πr² ${all.sign} <em>${all.text}${units ? ' ' + units.area : ''}</em>`,
      11 + all.text.length + (units ? 1 + units.area.length : 0),
    ) +
      measures(
        ['Zone 2πr · h', zoneText.exact ? zoneText.text : '≈ ' + zoneText.rounded, words[1]],
        ['Share', `${abs(percent - share) < 1e-9 ? '' : '≈ '}${percent} %`, '#211f3c'],
      ) +
      facts(
        ['Part of the label', stage.pi(area, units?.area)],
        ['A flat disc: πr²', stage.pi(disc(s.r), units?.area)],
      ),
  )
  stage.describe(
    `A ball of radius ${small(s.r)} in a glass can. Between two planes, a zone of the ball has the area ${zoneText.rounded}, which is ${percent} percent of its skin.`,
  )
  return {
    state: s.t
      ? 'The zone slides straight out onto the can'
      : 'The zone of the ball and its belt on the can have the same area',
    tip: 'Drag to turn',
    code: skinCode(s),
  }
}

// ── Questions ───────────────────────────────────────────────────────────────
const tasks = [
  {
    says: () => 'Put the planes so that the zone is exactly half of the skin.',
    done: (s) =>
      abs(part(s.r, ...heights(s)) - 0.5) < 0.005 &&
      'Half of the skin is as high as the radius: 2πr · r = 2πr², whether the zone is at the pole or at the equator.',
    solve: () => ({ lo: -0.5, hi: 0.5 }),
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
# A thin ring at height x has the area
# 2*pi * f * sqrt(1 + slope**2) per unit
rim = sp.sqrt(sp.simplify(f**2 + (f * slope)**2))
per_x = 2 * sp.pi * rim
print("skin per unit of height:", per_x)

zone = sp.integrate(per_x, (x, a, b))
print("zone:", zone, "=", sp.N(zone, 8))
print("whole skin:", sp.integrate(per_x, (x, -r, r)))
print("share:", sp.N(100 * zone / (4 * sp.pi * r**2), 6), "%")`
}
