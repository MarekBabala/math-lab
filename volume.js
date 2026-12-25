// Sphere, first part. A ball is a stack of coins: every strip under the curve y = √(r² − x²) of Sums spins
// around the x-axis and becomes a coin, and the thinner the coins, the less they stick out. The film "Slice it"
// is in slicing.js. This file has the tab: the picture at rest, the knife, the panel, the questions and the program.
import { marks, words, purple, clamp, fade, narrow, arrow, text, tag } from './paper.js'
import { formulaBox, measures, put, layer, $ } from './lesson.js'
import { begin, dial, bindDial, bindField, bindLayer, touch, small, guessed } from './calculus.js'
import { coins, volume, cut, fewest, radiusFor, unitsOf, balls } from './ball.mjs'
import { spheres, realBalls } from './samples.mjs'
import { volume as bank } from './guesses.mjs'
import * as stage from './stage.js'
import * as S from './solids.mjs'
import { moment, solids, look, draw, lasts, caption, reaches } from './slicing.js'

const { abs, sqrt, round, max, PI } = Math,
  rules = { left: 'Left', mid: 'Midpoint', right: 'Right' },
  low = (n) => [...String(n)].map((d) => '₀₁₂₃₄₅₆₇₈₉'[d]).join('')

export const start = {
  // How many coins, and where in a coin the radius is read
  n: 8,
  rule: 'mid',
  // The layers: a quarter of every coin cut away, the glass ball around them, and the knife at a share of r
  cut: true,
  glass: true,
  knife: false,
  cutAt: 0.5,
}
let grip,
  blade,
  // Nobody sees the volume of the ball before a guess or the film has shown it, so that the question has a point.
  // The same goes for the share of the can that the ball fills: it waits until n has been 1 with the Midpoint rule.
  seen = false,
  filled = false

// ── The picture ─────────────────────────────────────────────────────────────
// Everything that is painted, as a pure function of the state. At rest it is the stack of coins, and the film
// (slicing.js) moves it. The volumes of the coins in it are the numbers in the panel: with the layer `cut` off,
// `S.volume` of the scene is the sum of the coins.
const rest = (s) => ({ ...moment(s), stack: { n: s.n, from: s.n, share: 1 } })
const state = (s) => (s.t ? moment(s) : rest(s))
// The knife stands at a share of the radius, so that it goes along when the radius changes.
const knifeAt = (s) => clamp(-1, s.cutAt, 1) * s.r
export function scene(s) {
  const knife = s.knife && !s.t
  return [
    solids(s, state(s)),
    knife ? S.pane({ plane: 'x', value: knifeAt(s), size: [1.15 * s.r, 1.15 * s.r] }) : [],
  ]
}
// The axis and the curve are inside the coins. They show where the eye can look into the missing quarter.
const inside = () => stage.eye()[1] > 0 && stage.eye()[2] > 0
export function drawVolume(s) {
  const mo = state(s)
  if (!stage.paint(s, scene(s), look(s, mo))) return
  const { r } = s,
    x = (a) => [a, 0, 0],
    // The coins that are apart need a longer axis, and the curve is not theirs any more.
    reach = reaches(s, mo),
    show = 1 - clamp(0, mo.pull / 0.9, 1)
  // The axis comes out of the ball at both ends. Inside, it shows where the eye can look into the missing quarter.
  stage.trace([x(-reach - 0.35 * r), x(-reach)], () => true, '#aeadc4', 1.6)
  stage.trace([x(-reach), x(reach)], inside, '#aeadc4', 1.6)
  arrow(stage.spot(x(reach)), stage.spot(x(reach + 0.35 * r)))
  const [lx, ly] = stage.spot(x(reach + 0.35 * r))
  text('x', lx - 3, ly + (narrow() ? -16 : 24), { size: 20, weight: 800 })
  // The curve that spins into the ball: it lies on the edge of the cut face
  const curve = Array.from({ length: 81 }, (_, i) => {
    const a = -r + (2 * r * i) / 80
    return [a, sqrt(Math.max(0, r * r - a * a)), 0]
  })
  fade(show, () => stage.trace(curve, ([a, b]) => stage.eye()[2] > 0 || stage.facing([a, b, 0]), purple, 3.5))
  if (s.t) return (grip(null), blade(null), draw(s, mo))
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
  // The knife has a triangle with r as its long side. The number of r stays on the side that is away from it.
  const away = s.knife && knifeAt(s) >= 0 ? -1 : 1
  if (inside())
    tag('r = ' + small(r), (hx + cx) / 2 + 28 * away, (hy + cy) / 2, words[0], away > 0 ? 'left' : 'right')
  grip(r)
  knifeLines(s)
}
// The knife: a pane of glass across the ball. It cuts a round face of radius √(r² − c²), the short side of the
// right triangle with the long side r and the other short side c, as in the Pythagorean theorem.
function knifeLines(s) {
  if (!s.knife) return blade(null)
  const { r } = s,
    c = knifeAt(s),
    { radius } = cut(r, c)
  // The handle is at the middle of the front edge of the pane. At the top, it would lie on the handle of r.
  blade(c, [0, 0, 1.15 * r])
  // The edge of the round face, where it faces the eye
  const ring = Array.from({ length: 73 }, (_, i) => (i * 2 * PI) / 72).map((a) => [
    c,
    radius * Math.cos(a),
    radius * Math.sin(a),
  ])
  stage.trace(ring, ([, y, z]) => stage.facing([0, y, z]), marks[0], 2.4)
  if (!s.cut) return
  const lines = [
    [
      [
        [0, 0, 0],
        [c, 0, 0],
      ],
      marks[1],
      2.6,
      {},
    ],
    [
      [
        [c, 0, 0],
        [c, radius, 0],
      ],
      marks[0],
      2.6,
      {},
    ],
    [
      [
        [0, 0, 0],
        [c, radius, 0],
      ],
      marks[0],
      1.6,
      { dash: [5, 5] },
    ],
  ]
  for (const [points, color, width, style] of lines)
    stage.trace(points, () => stage.eye()[2] > 0, color, width, style)
  if (stage.eye()[2] > 0 && radius) {
    const [px, py] = stage.spot([c, radius / 2, 0])
    tag(small(radius, 3), px + 10, py, words[0], 'left')
  }
}

// ── The panel ───────────────────────────────────────────────────────────────
// A real ball is only about as big as the menu says, and its name says so.
const named = (s) =>
  balls[s.ball]?.r === s.r ? `${stage.title(s)} r ≈ ${small(s.r)} ${balls[s.ball].unit}` : stage.title(s)
// The number of coins and the rule are the same in the film and in the panel: while the film plays, the panel
// counts the coins that the film has counted so far.
const sums = (s, n) => ({ one: coins(s.r, n, s.rule), two: coins(s.r, 2 * n, s.rule) })
const counted = (s) => (s.t ? moment(s).sum : s.n)
export function openVolume(s) {
  seen = filled = false
  begin(s, {
    example: { r: 2, ball: '' },
    examples: { plain: ['Balls', spheres], real: ['Real balls', realBalls] },
    plain: named(s),
    label: 'Ball',
    still: true,
    title: named,
    look: () => ({
      tools:
        Object.entries(rules)
          .map(([rule, name]) => `<button class="tool" data-rule="${rule}">${name}</button>`)
          .join('') +
        layer('cut', 'Cut open', marks[2], s.cut) +
        layer('glass', 'Glass', '#9a99b3', s.glass) +
        layer('knife', 'Knife', marks[1], s.knife),
      tip: 'Drag to turn',
      picture: 'A glass ball on a glass table, filled with coins that lie along the x-axis.',
      insight: `<h2>A ball is a stack of coins</h2>
<p>Cut a ball into thin round slices. A slice is almost a coin, and the volume of a coin is easy: <span class="math">π · R² · thickness</span>. The thinner the coins, the less they stick out of the ball or leave empty. Every coin comes from one strip under the curve <span class="math">y = √(r² − x²)</span> in Sums, spun around the x-axis.</p>
<p>Add up the coins and let them get thinner, and the sum becomes an integral. By the Pythagorean theorem, the round cut at x has the radius <span class="math">√(r² − x²)</span>: the legs are x and the radius, and the hypotenuse is r. The Knife shows this triangle. So the area of the cut is <span class="math">π(r² − x²)</span>, and the integral of that from <span class="math">−r</span> to <span class="math">r</span> is <span class="math">π(2r³ − 2r³/3) = 4/3 πr³</span>. The third comes from <span class="math">x²</span>: its integral is <span class="math">x³/3</span>.</p>
<p>That is the disc method of AP Calculus (topic 8.9). Any curve that spins around the x-axis gives a solid with the volume <span class="math">π ∫ f(x)² dx</span>. The ball is only the curve <span class="math">√(r² − x²)</span>.</p>
<p>The ball fits into a can that is as wide and as high as the ball. The can is one coin of the biggest radius, <span class="math">πr² · 2r = 2πr³</span>, and the ball fills exactly <strong>2/3</strong> of it. Archimedes is said to have been so proud of this that he asked for a sphere in a cylinder on his grave.</p>
<p>The error of the sums falls fast. Let <span class="math">V</span> be the exact volume of the ball. With the Left or the Right rule the sum of n coins is <span class="math">V · (1 − 1/n²)</span>, and with the Midpoint rule it is <span class="math">V · (1 + 1/(2n²))</span>. Twice as many coins make the error four times smaller.</p>
<p>A real ball is not exactly round, and not exactly as big as the menu says. ${Object.values(balls)
        .flatMap(({ source }) => source ?? [])
        .join(' ')} The numbers here are those of an exact ball with the radius from the menu.</p>`,
    }),
    panel: () => `<div id="numbers" class="stack"><div id="box"></div><div id="measures"></div>
      <dl class="facts"><div><dt>Twice as many coins</dt><dd id="twice"></dd></div>
      <div class="aside"><dt id="aside"></dt><dd id="aside-value"></dd></div></dl></div>
      <div class="params slim">${stage.radiusDial()}${dial('n', 'Number of coins n', 1, 100, 1, 1)}</div>`,
    bind,
    film: (s) => ({ name: 'Slice it', end: lasts(s) }),
    update,
    tasks,
  })
}
function bind(s) {
  stage.open(s)
  // The caption keeps its height, so that the paper does not change its size when the words do.
  $('#state').classList.toggle('steady', true)
  document
    .querySelectorAll('[data-rule]')
    .forEach((b) => (b.onclick = () => touch(s, { rule: b.dataset.rule })))
  for (const id of ['cut', 'glass', 'knife']) bindLayer(s, id)
  stage.bindRadius(s)
  bindDial(
    s,
    'n',
    () => counted(s),
    (n) => {
      if (n < 1 || n !== round(n)) return 'Type a whole number, such as 10.'
      if (n > 200) return 'Up to 200 coins fit on the table.'
      touch(s, { n })
    },
  )
  grip = stage.radiusHandle(s)
  // A hand on the knife turns it on. It stops at the steps of the radius.
  blade = stage.slide('Knife', marks[0], {
    axis: [1, 0, 0],
    set: (x) => {
      const step = stage.radiusStep(s.r)
      touch(s, { knife: true, cutAt: clamp(-1, (round(x / step) * step) / s.r, 1), own: true })
    },
    step: () => stage.radiusStep(s.r),
  })
}
// A number with π in it, or only its rounded value when the whole thing is too long for a cell of the panel:
// 32π/3 ≈ 33.51, but ≈ 5575.28 cm³ instead of 5324π/3 ≈ 5575.28 cm³.
function brief(q, unit) {
  const full = stage.pi(q, unit)
  return full.length > 14 ? `≈ ${stage.tidy(q.value)}${unit ? ' ' + unit : ''}` : full
}
function update(s) {
  const mo = state(s),
    n = counted(s),
    { one, two } = sums(s, n),
    units = unitsOf(s.ball),
    name = 'V' + low(n),
    // While the film counts, the sum is not known before the numbers have flown in.
    known = !s.t || s.t >= mo.p.total,
    value = known ? stage.tidy(one.sum.value) : '?',
    ball = volume(s.r)
  // The exact volume stays secret until somebody has made a guess or the film has shown it.
  if (guessed(s) || (s.t && s.t >= mo.p.more[0] - 0.2)) seen = true
  // One coin with the Midpoint rule is the can around the ball. That is the answer to the question about the can.
  if (!s.t && s.n === 1 && s.rule === 'mid') filled = true
  const open = seen && known,
    // How much too large (+) or too small (−) the sum is, with the sign even for a plus
    error = (x) => (abs(x) < 1e-9 * ball.value ? '0' : (x > 0 ? '+' : '') + stage.tidy(x)),
    knife = s.knife && !s.t,
    { area } = cut(s.r, knifeAt(s))
  put(
    '#box',
    formulaBox(
      `${name} ${known ? stage.same(one.sum.value) : '≈'} <em>${value}${units && known ? ' ' + units.volume : ''}</em>`,
      name.length + value.length + 3 + (units && known ? 1 + units.volume.length : 0),
    ),
  )
  put(
    '#measures',
    measures(
      ['Exact', open ? brief(ball, units?.volume) : '?', '#211f3c'],
      ['Error', open ? error(one.error) + (units ? ' ' + units.volume : '') : '?', '#68697f'],
    ),
  )
  $('#twice').textContent =
    abs(two.error) < 1e-9 * ball.value ? '—' : `error ÷ ${small(abs(one.error / two.error), 1)}`
  // The knife: the area of the round cut. Otherwise the can around the ball.
  if ($('#aside').dataset.of !== (knife ? 'knife' : 'can')) {
    $('#aside').dataset.of = knife ? 'knife' : 'can'
    $('#aside').innerHTML = knife
      ? `<label class="field" for="cutx"><span>Cut at x =</span><input id="cutx" aria-describedby="oops" autocomplete="off" spellcheck="false"></label>`
      : 'The can around the ball'
    if (knife)
      bindField(
        s,
        'cutx',
        () => small(knifeAt(s), 3),
        (x) => {
          if (abs(x) > s.r) return `The knife has to be between −${small(s.r)} and ${small(s.r)}.`
          touch(s, { cutAt: x / s.r, own: true })
        },
      )
  }
  if (knife && document.activeElement !== $('#cutx')) $('#cutx').value = small(knifeAt(s), 3)
  // The area of the cut, in full if it is short, and rounded if it is not
  $('#aside-value').textContent = knife
    ? `area ${brief(area, units?.area)}`
    : `ball ÷ can = ${filled ? '2/3' : '?'}`
  document
    .querySelectorAll('[data-rule]')
    .forEach((b) => b.setAttribute('aria-pressed', b.dataset.rule === s.rule))
  // The picture in words says what the panel says: the exact volume only when the panel shows it.
  const about = (x) => (stage.same(x) === '=' ? '' : 'about ') + stage.tidy(x),
    unit = (what) => (units ? ' ' + units[what] : '')
  stage.describe(
    `A ball of radius ${small(s.r)}${unit('length')} made of ${n === 1 ? '1 coin' : n + ' coins'}.` +
      (known
        ? ` The coins add up to ${about(one.sum.value)}${unit('volume')}.`
        : ' The film is counting the coins.') +
      (open ? ` The exact volume is ${about(ball.value)}${unit('volume')}.` : ''),
  )
  return {
    // Only the Midpoint sum has a reason that fits every ball. The others are too low, and that is all.
    state: s.t
      ? caption(s, mo)
      : `${rules[s.rule]} sum is too ${s.rule === 'mid' ? 'high: the area of a cut bends down' : 'low'}`,
    tip: 'Drag to turn',
    code: volumeCode(s),
  }
}

// ── Questions ───────────────────────────────────────────────────────────────
// The unit of a length, at the end of a sentence that has some
const long = (s) => (unitsOf(s.ball) ? ' ' + unitsOf(s.ball).length : '')
const tasks = [
  {
    first: true,
    says: () => 'What is the volume of a ball with radius r?',
    chips: () => bank.first,
  },
  {
    says: () =>
      'Use Midpoint and set n to 1. The only coin is the can around the ball. How much of the can does the ball fill?',
    done: (s) =>
      s.n === 1 &&
      s.rule === 'mid' &&
      'Exactly 2/3. Archimedes is said to have asked for a ball in a can on his grave, and Cicero found it there in 75 BC: https://math.nyu.edu/Archimedes/Tomb/Cicero.html',
    solve: () => ({ rule: 'mid', n: 1 }),
  },
  {
    says: () => 'Make the Left sum less than 1 % wrong. How many coins does it need?',
    done: (s) =>
      s.rule === 'left' &&
      abs(coins(s.r, s.n, 'left').error) < 0.01 * volume(s.r).value &&
      `${s.n} coins will do, and ${fewest('left', 0.01)} are the fewest. With the Left rule the sum of n coins is V · (1 − 1/n²), where V is the volume of the ball: with n = 10 it is off by exactly 1 %.`,
    solve: () => ({ rule: 'left', n: fewest('left', 0.01) }),
  },
  {
    // The Midpoint rule is the one that is open at the start, so this question needs another rule first.
    when: (s) => s.rule !== 'mid',
    says: () => 'One rule gives a sum that is too high. Which one, and why?',
    done: (s) =>
      s.rule === 'mid' &&
      'Midpoint. The area of a cut, π(r² − x²), bends down, so a flat coin sticks out more than it leaves empty.',
    solve: () => ({ rule: 'mid' }),
  },
  {
    says: (s) =>
      `Turn on the knife and move it to where the round cut has the radius ${small(0.8 * s.r, 3)}${long(s)}.`,
    done: (s) => {
      const { radius, area } = cut(s.r, knifeAt(s))
      return (
        s.knife &&
        !s.t &&
        // The handle goes in steps, and the best step can be half a step away: that is near enough.
        abs(radius - 0.8 * s.r) < max(0.01 * s.r, 0.4 * stage.radiusStep(s.r)) &&
        `x = ${small(abs(knifeAt(s)), 3)}: a right triangle with the sides ${small(abs(knifeAt(s)), 3)}, ${small(radius, 3)} and ${small(s.r)}${long(s)}. The round cut has the area ${stage.pi(area, unitsOf(s.ball)?.area)}.`
      )
    },
    solve: (s) => ({ knife: true, cutAt: 0.6 }),
  },
  {
    when: (s) => !s.ball,
    says: () => 'Type a radius so that the ball holds 100 cubic units.',
    done: (s) =>
      !s.ball &&
      abs(volume(s.r).value - 100) < 1 &&
      `r = ${small(s.r)}: the volume is ${stage.pi(volume(s.r))}. For exactly 100, r ≈ ${small(radiusFor(100), 4)}.`,
    solve: () => ({ r: 2.88, own: true }),
  },
  {
    when: (s) => s.ball === 'soccer',
    says: () => 'How many liters of air are in a soccer ball?',
    chips: () => bank.liters,
  },
]

// ── Python ──────────────────────────────────────────────────────────────────
export function volumeCode(s) {
  const c = knifeAt(s)
  return `import sympy as sp

x = sp.symbols("x", real=True)
r = sp.Rational("${s.r}")   # the radius
n = ${s.n}   # the number of coins
# Where a coin has its radius: 0 at its left end,
# 1/2 in its middle, 1 at its right end
shift = ${{ left: 0, mid: 'sp.Rational(1, 2)', right: 1 }[s.rule]}

# The area of the round cut at x
area = sp.pi * (r**2 - x**2)

def coins(n):
    dx = 2 * r / n   # the thickness of a coin
    places = [-r + (k + shift) * dx for k in range(n)]
    # A coin is pi * R**2 * thickness
    return [area.subs(x, p) * dx for p in places]

volume = coins(n)
print("coins:", [sp.N(c, 4) for c in volume])
print("sum:", sp.simplify(sum(volume)), "=", sp.N(sum(volume), 8))

# With coins that are infinitely thin, the sum is an integral
exact = sp.integrate(area, (x, -r, r))
print("exact:", exact, "=", sp.N(exact, 8))
print("error:", sp.N(sum(volume) - exact, 4))

# Twice as many coins: the error is four times smaller
print("error with", 2 * n, "coins:", sp.N(sum(coins(2 * n)) - exact, 4))${
    s.knife
      ? `

# The knife: a right triangle with the sides c and the radius of the cut, and the long side r
c = sp.Rational("${small(c, 6)}")
print("round cut at x =", c, ": radius", sp.sqrt(r**2 - c**2), ", area", sp.simplify(area.subs(x, c)))`
      : ''
  }`
}
