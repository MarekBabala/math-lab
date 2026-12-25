// Sphere, first part. A ball is a stack of coins: every strip under the curve y = √(r² − x²) of Sums spins
// around the x-axis and becomes a coin, and the thinner the coins, the less they stick out.
// This is the first simple version: it shows how a tab uses the stage.
import { marks, words, purple, ease, arrow, tag, text } from './paper.js'
import { formulaBox, measures, facts, put, layer } from './lesson.js'
import { begin, dial, bindDial, bindLayer, touch, small, slip, fly } from './calculus.js'
import { coins, volume, fewest, unitsOf } from './ball.mjs'
import { spheres, realBalls } from './samples.mjs'
import * as stage from './stage.js'
import * as S from './solids.mjs'

const { abs, sqrt, round, PI } = Math,
  rules = { left: 'Left', mid: 'Midpoint', right: 'Right' },
  low = (n) => [...String(n)].map((d) => '₀₁₂₃₄₅₆₇₈₉'[d]).join('')

export const start = {
  // How many coins, and where in a coin the radius is read
  n: 8,
  rule: 'mid',
  // The layers: a quarter of every coin cut away, and the glass ball around them
  cut: true,
  glass: true,
}
let grip

// ── The picture ─────────────────────────────────────────────────────────────
// Everything that is painted, as a pure function of the state. The volumes of the coins in it are the
// numbers in the panel: with the layer `cut` off, `S.volume` of the scene is the sum of the coins.
const end = 4
// The coins slide apart and come together again.
const pull = ({ t }) => 0.4 * (ease(t, 0.3, 1.5) - ease(t, 2.5, 3.7))
const wedge = [PI / 2, 2 * PI]
export function scene(s) {
  const { r, n, rule } = s,
    f = (x) => sqrt(Math.max(0, r * r - x * x))
  return [
    stage.table(r),
    S.slices(f, -r, r, n, {
      rule: rule === 'mid' ? 'middle' : rule,
      pull: pull(s),
      keep: s.cut ? wedge : [0, 2 * PI],
      // From 17 coins on, one color is enough: two would look like a barcode.
      colors: n > 16 ? [S.VIOLET] : [S.VIOLET, S.LIGHT_VIOLET],
      cut: '#e4deff',
    }),
    s.glass ? S.ball({ radius: r }) : [],
  ]
}
// The film moves the camera a little: a slow turn to the side while the coins are apart, and room at the top for the
// slip of paper, so that it does not lie on the ball.
const look = ({ t }) => {
  const room = ease(t, 1, 1.6) - ease(t, 3.5, 3.9)
  return { yaw: 18 * (ease(t, 0, 1.8) - ease(t, 2.2, 4)), scale: 1 - 0.12 * room, down: 48 * room }
}
// The axis and the curve are inside the coins. They show where the eye can look into the missing quarter.
const inside = () => stage.eye()[1] > 0 && stage.eye()[2] > 0
export function drawVolume(s) {
  if (!stage.paint(s, scene(s), look(s))) return
  const { r } = s,
    x = (a) => [a, 0, 0]
  // The axis comes out of the ball at both ends. Inside, it shows where the eye can look into the missing quarter.
  stage.trace([x(-1.35 * r), x(-r)], () => true, '#aeadc4', 1.6)
  stage.trace([x(-r), x(r)], inside, '#aeadc4', 1.6)
  arrow(stage.spot(x(r)), stage.spot(x(1.35 * r)))
  const [lx, ly] = stage.spot(x(1.35 * r))
  text('x', lx - 3, ly + 24, { size: 20, weight: 800 })
  // The curve that spins into the ball: it lies on the edge of the cut face
  const curve = Array.from({ length: 81 }, (_, i) => {
    const a = -r + (2 * r * i) / 80
    return [a, sqrt(Math.max(0, r * r - a * a)), 0]
  })
  stage.trace(curve, ([a, b]) => stage.eye()[2] > 0 || stage.facing([a, b, 0]), purple, 3.5)
  // The spoke of the radius, and the handle at its end
  stage.trace(
    [
      [0, 0, 0],
      [0, r, 0],
    ],
    inside,
    marks[0],
    2.4,
  )
  const [hx, hy] = stage.spot([0, r, 0]),
    [cx, cy] = stage.spot([0, 0, 0])
  if (inside()) tag('r = ' + small(r), (hx + cx) / 2 + 28, (hy + cy) / 2, words[0], 'left')
  grip(r)
  if (s.t) weigh(s)
}
// The film weighs the first coin: its volume flies from the coin to the slip at the top.
function weigh(s) {
  const [coin] = coins(s.r, s.n, s.rule).list,
    flight = (s.t - 1.6) / 0.75,
    number = stage.tidy(coin.of) + 'π',
    [, place] = slip([
      { text: 'V ≈ ', color: words[2] },
      { text: number, color: words[2], on: +(flight >= 1) },
      { text: ' + …' },
    ]),
    // The coin has slid along with the others.
    middle = (coin.a + coin.b) / 2 - ((s.n - 1) / 2) * pull(s) * (coin.b - coin.a)
  fly(number, stage.spot([middle, coin.radius, 0]), place, flight, words[2])
}

// ── The panel ───────────────────────────────────────────────────────────────
// The number of coins and the rule are the same in the film and in the panel.
const sums = (s) => ({ one: coins(s.r, s.n, s.rule), two: coins(s.r, 2 * s.n, s.rule) })
export function openVolume(s) {
  begin(s, {
    example: { r: 2, ball: '' },
    examples: { plain: ['Balls', spheres], real: ['Real balls', realBalls] },
    plain: stage.title(s),
    label: 'Ball',
    still: true,
    title: stage.title,
    look: () => ({
      tools:
        Object.entries(rules)
          .map(([rule, name]) => `<button class="tool" data-rule="${rule}">${name}</button>`)
          .join('') +
        layer('cut', 'Cut open', marks[2], s.cut) +
        layer('glass', 'Glass ball', '#9a99b3', s.glass),
      tip: 'Drag to turn',
      picture: 'A glass ball on a glass table, filled with coins that lie along the x-axis.',
      insight:
        '<h2>A ball is a stack of coins</h2><p>Cut a ball into thin round slices. A slice is almost a coin, and the volume of a coin is easy: <span class="math">π · R² · thickness</span>. The thinner the coins, the less they stick out of the ball or leave empty.</p><p>Every coin comes from one strip under the curve <span class="math">y = √(r² − x²)</span> in Sums, spun around the x-axis. Twice as many coins make the error four times smaller.</p>',
    }),
    panel: () => `<div id="numbers" class="stack"></div>
      <div class="params slim">${stage.radiusDial()}${dial('n', 'Number of coins n', 1, 100, 1, 1)}</div>`,
    bind,
    film: () => ({ name: 'Slice it', end }),
    update,
    tasks,
  })
}
function bind(s) {
  stage.open(s)
  document
    .querySelectorAll('[data-rule]')
    .forEach((b) => (b.onclick = () => touch(s, { rule: b.dataset.rule })))
  bindLayer(s, 'cut')
  bindLayer(s, 'glass')
  stage.bindRadius(s)
  bindDial(
    s,
    'n',
    () => s.n,
    (n) => {
      if (n < 1 || n !== round(n)) return 'Type a whole number, such as 10.'
      if (n > 200) return 'Up to 200 coins fit on the table.'
      touch(s, { n })
    },
  )
  grip = stage.radiusHandle(s)
}
function update(s) {
  const { one, two } = sums(s),
    units = unitsOf(s.ball),
    name = 'V' + low(s.n),
    value = stage.tidy(one.sum.value),
    // How much too large (+) or too small (−) the sum is, with the sign even for a plus
    error = (n) => (abs(n) < 1e-9 * one.volume.value ? '0' : (n > 0 ? '+' : '') + stage.tidy(n))
  put(
    '#numbers',
    formulaBox(
      `${name} ${stage.same(one.sum.value)} <em>${value}${units ? ' ' + units.volume : ''}</em>`,
      name.length + value.length + 3 + (units ? 1 + units.volume.length : 0),
    ) +
      measures(
        ['Exact', stage.pi(one.volume, units?.volume), '#211f3c'],
        ['Error', error(one.error) + (units ? ' ' + units.volume : ''), '#68697f'],
      ) +
      facts(
        [
          'Twice as many coins',
          abs(two.error) < 1e-9 * one.volume.value ? '—' : `error ÷ ${small(abs(one.error / two.error), 1)}`,
        ],
        ['The can around the ball', 'ball ÷ can = 2/3'],
      ),
  )
  document
    .querySelectorAll('[data-rule]')
    .forEach((b) => b.setAttribute('aria-pressed', b.dataset.rule === s.rule))
  stage.describe(
    `A ball of radius ${small(s.r)} made of ${s.n} coins. The coins add up to ${value}, and the exact volume is ${stage.tidy(one.volume.value)}.`,
  )
  return {
    state: s.t
      ? 'A coin is π · R² · thickness'
      : `${s.rule === 'mid' ? 'Too high' : 'Too low'}: the area of a cut bends down`,
    tip: 'Drag to turn',
    code: volumeCode(s),
  }
}

// ── Questions ───────────────────────────────────────────────────────────────
const tasks = [
  {
    says: () => 'Make the Left sum less than 1 % wrong. How many coins does it need?',
    done: (s) =>
      s.rule === 'left' &&
      abs(coins(s.r, s.n, 'left').error) < 0.01 * volume(s.r).value &&
      `${s.n} coins will do, and ${fewest('left', 0.01)} are the fewest. The Left sum is V · (1 − 1/n²): with n = 10 it is off by exactly 1 %.`,
    solve: () => ({ rule: 'left', n: fewest('left', 0.01) }),
  },
]

// ── Python ──────────────────────────────────────────────────────────────────
export function volumeCode(s) {
  return `import sympy as sp

x = sp.symbols("x", real=True)
r = sp.Rational("${s.r}")   # the radius
n = ${s.n}   # the number of coins
# Where a coin has its radius: 0 at its left end,
# 1/2 in its middle, 1 at its right end
shift = ${{ left: 0, mid: 'sp.Rational(1, 2)', right: 1 }[s.rule]}

# The area of the round cut at x, and the thickness of a coin
area = sp.pi * (r**2 - x**2)
dx = 2 * r / n
# A coin is pi * R**2 * thickness
places = [-r + (k + shift) * dx for k in range(n)]
coins = [area.subs(x, p) * dx for p in places]
print("coins:", [sp.N(c, 4) for c in coins])
print("sum:", sp.simplify(sum(coins)), "=", sp.N(sum(coins), 8))

# With coins that are infinitely thin, the sum is an integral
exact = sp.integrate(area, (x, -r, r))
print("exact:", exact, "=", sp.N(exact, 8))
print("error:", sp.N(sum(coins) - exact, 4))`
}
