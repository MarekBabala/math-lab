// Trigonometry, the tab Slope of sine: why the slope of sin is cos. A point P goes round the unit circle and is pushed a little
// along it. The step is a chord at a right angle to a radius, so the big triangle of that radius, turned and shrunk, is the small
// triangle of the step: the rise is cos θ times the step. The numbers are in sine.mjs, the paper in sinedraw.js. This file has the
// tab: the panel, the hands, the questions, the words and the program.
import { marks, words, clamp, handle } from './paper.js'
import { $, formulaBox, measures, facts, put } from './lesson.js'
import {
  begin,
  dial,
  bindDial,
  bindField,
  touch,
  guessing,
  playing,
  equals,
  small,
  pythonNumber,
} from './calculus.js'
import { exact, degrees, angle, most, snap, specials } from './circle.mjs'
import { bothUnits, written, dec, big as bigNumber } from './circlewords.js'
import { unitK, sinc, slope, goal, chord, writes, guesses, adopt, look } from './sine.mjs'
import { paint, planOf, ofOf, squeezed, honest } from './sinedraw.js'

const { abs, sin, cos, log10, round, atan2, PI } = Math,
  [orange, teal, violet] = words,
  bold = (string, color) => `<b style="color:${color}">${string}</b>`
let grip

// What this tab adds to the state of the lesson: the push h in the unit of the labels (shared with Unit circle: the angle and the
// unit), the film time at which the picture rests (0 is the picture of the question), the film that a question asks for ('' is
// the whole story, 'cos' follows x instead of the height and has no waves, 'wave' is only the waves) and the question that is open.
export const start = { h: 0.1, seen: 0, go: '', q: '' }
const example = { theta: PI / 2, unit: 'rad', h: 0.1, seen: 0, go: '', q: '' },
  // h can be from 0.001 to 0.5 radians, or from 0.05° to 30°
  ranges = { rad: [0.001, 0.5], deg: [0.05, 30] },
  row = `<label for="theta">θ =</label><input id="theta" style="color:#bd4b06" aria-describedby="oops" autocomplete="off" autocapitalize="off" spellcheck="false">`

// ── The tab ─────────────────────────────────────────────────────────────────
export function openSine(s) {
  begin(s, {
    example,
    examples: { special: ['Special angles', specials.map(({ name, theta }) => ({ name, theta }))] },
    plain: true,
    row,
    still: true,
    look: () => ({
      tools: '',
      picture:
        'The unit circle with a point P that is pushed a little along it, from P to Q. A glass and a card follow the step while it gets smaller. At the end, P runs round once, and the wave of sin and the wave of cos are drawn beside it.',
      insight,
    }),
    panel:
      () => `<div id="numbers" class="sine"></div><div class="units" role="group" aria-label="Unit of the angle">
      <button class="tool" id="rad" aria-pressed="${s.unit === 'rad'}">Radians</button><button class="tool" id="deg" aria-pressed="${s.unit === 'deg'}">Degrees</button></div>
      <div class="params moves">${dial('h', 'h · Push', -3, -0.3, 0.05, 0)}</div>`,
    bind,
    film: (s) => ({ name: 'Push P', end: planOf(s).end }),
    stops: (s) => planOf(s).stops,
    update,
    adopt: (s) => adopt(s, planOf(s)),
    leave: (s) => touch(s, { theta: s.theta, own: true }),
    // A guess starts the film from the picture of the question, with its angle, unit and step, also if a hand has moved them.
    reveal: (s, task) => task.start(s),
    tasks,
  })
}
export const drawSine = (s) => paint(s, grip)

const lookAt = (s) => look(s, planOf(s)),
  // the push in the unit of the labels, nice to read after a change of unit: 0.1 radians is about 6°
  convert = (h, from, to) => +(h * (unitK(from) / unitK(to))).toPrecision(1)
function bind(s) {
  for (const name of ['steady', 'level']) $('#state').classList.toggle(name, true)
  bindField(
    s,
    'theta',
    () => written(lookAt(s).theta, s.unit),
    (theta) => touch(s, { theta, own: true }),
    { read: (text) => angle(text, s.unit), most },
  )
  const setUnit = (unit) => {
    const [low, high] = ranges[unit]
    Object.assign($('#h'), { min: log10(low), max: log10(high) })
    touch(s, { unit, h: clamp(low, convert(lookAt(s).h, s.unit, unit), high) })
  }
  for (const unit of ['rad', 'deg']) $('#' + unit).onclick = () => setUnit(unit)
  Object.assign($('#h'), { min: log10(ranges[s.unit][0]), max: log10(ranges[s.unit][1]) })
  bindDial(
    s,
    'h',
    () => lookAt(s).h,
    (h) => {
      const [low, high] = ranges[s.unit],
        sign = s.unit === 'deg' ? '°' : ''
      if (h < low || h > high) return `Keep h between ${low}${sign} and ${high}${sign}.`
      touch(s, { h: +h.toPrecision(3), own: true })
    },
    { scale: log10, back: (p) => +(10 ** p).toPrecision(2), text: (h) => small(h, 6) },
  )
  // A hand takes the film over where it is, and the picture rests there while the bar says 0. The way back to the start has to
  // take the picture back as well.
  const back = $('#rewind').onclick,
    scrub = $('#progress').oninput
  $('#rewind').onclick = () => {
    s.seen = 0
    back()
  }
  $('#progress').oninput = (e) => {
    if (+e.target.value === 0) s.seen = 0
    scrub(e)
  }
  const turnTo = (theta) => touch(s, { theta: clamp(-most, theta, most), own: true }),
    // A key turns by a degree, and by 15° with Shift. Counting in degrees keeps the numbers round.
    step = (now, way, e) => ((round((degrees(now) + way * (e.shiftKey ? 15 : 1)) * 1e6) / 1e6) * PI) / 180
  grip = handle(
    'Turn the point around the circle. Arrow keys turn it by 1 degree, and with Shift by 15.',
    marks[0],
    (x, y) => {
      if (abs(x) + abs(y) < 1e-6) return
      const now = lookAt(s).theta,
        // Always by the shorter way from where the point is, so that it can go around again and again.
        to = now + ((((atan2(y, x) - now) % (2 * PI)) + 3 * PI) % (2 * PI)) - PI
      turnTo(snap(to))
    },
    0.1,
  )
  grip.button.onkeydown = (e) => {
    const way = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key]
    if (!way) return
    e.preventDefault()
    turnTo(step(lookAt(s).theta, way, e))
  }
}

// ── Numbers and words ───────────────────────────────────────────────────────
function update(s) {
  const v = lookAt(s),
    of = ofOf(s),
    k = unitK(s.unit),
    theta = v.theta,
    names = exact(theta) ?? {},
    d = s.unit === 'deg' ? 6 : 4,
    q = slope(theta, v.h, k, of),
    m = theta + (k * v.h) / 2,
    first = k * (of === 'cos' ? -sin(m) : cos(m)),
    // the step is h in radians, and a in degrees, where the arc is a = π/180 · h
    h = s.unit === 'deg' ? 'a' : 'h',
    [mine, other] = of === 'cos' ? [teal, violet] : [violet, teal],
    slopeName = of === 'cos' ? 'Δx ÷ h' : 'rise ÷ h',
    goalName = writes(of, s.unit),
    // The name of the goal: √3/2 for a special angle, and then the number beside its label. A sine of 0 has no minus sign.
    aim = goal(theta, k, of),
    named =
      of === 'cos'
        ? names.sin &&
          (names.sin.startsWith('−') ? names.sin.slice(1) : names.sin === '0' ? '0' : '−' + names.sin)
        : names.cos,
    [aimLabel, aimValue] =
      s.unit === 'deg' ? [goalName, dec(aim, d)] : bigNumber(goalName, aim, named || null, d, other),
    // A question that waits for a guess keeps back every number that would answer it, also the ones in the labels.
    // (a film that somebody plays before any guess shows the numbers as it comes to them)
    waiting = guessing(s) && !s.t && !s.seen,
    hold = (text) => (waiting ? '?' : text),
    both = bothUnits(theta, s.unit),
    // What people hear who listen to the page: the numbers, with = for a name or an exact number and ≈ for a rounded one
    say = named && s.unit !== 'deg' ? `= ${named}` : `${equals([aim, d])} ${dec(aim, d)}`,
    heard = waiting ? '' : `, so ${slopeName} ${equals([q, d])} ${dec(q, d)} and ${goalName} ${say}`
  put(
    '#numbers',
    formulaBox(
      `${both}<span class="unseen" style="width:1px;height:1px;overflow:hidden;white-space:normal">${heard}</span>`,
      5 + both.length,
      'fixed',
    ) +
      `<div style="min-height:52px">${measures(
        [slopeName, hold(honest(q, dec(q, d))), mine],
        [waiting ? 'heads for' : aimLabel, hold(aimValue), other],
      )}</div>` +
      facts(
        [waiting ? 'factor 1' : writes(of, s.unit, `θ + ${h}/2`), hold(honest(first, dec(first, d)))],
        [waiting ? 'factor 2' : `sin(${h}/2) ÷ (${h}/2)`, hold(squeezed(sinc((k * v.h) / 2)))],
      ),
  )
  document.querySelectorAll('.units button').forEach((b) => b.setAttribute('aria-pressed', b.id === s.unit))
  return { state: caption(s, v, of), tip: '', code: sineCode(s) }
}
// What the film says in each scene. Every sentence is true in both units and for height and for sideways place.
const lines = (of, unit, step) => {
  const [slopeName, mine, other] = of === 'cos' ? ['Δx ÷ h', teal, violet] : ['rise ÷ h', violet, teal],
    h = unit === 'deg' ? 'a' : 'h',
    goalName = writes(of, unit),
    // the sides of the small triangle: a side that points down or to the right has a minus sign, and the name of the other way
    rise = `${step.rise < 0 ? 'fall = −' : 'rise = '}step · cos(θ + ${h}/2)`,
    left = `${step.left < 0 ? 'right = −' : 'left = '}step · sin(θ + ${h}/2)`
  return {
    '': `The slope of a wave is how fast its ${bold(of === 'cos' ? 'sideways place' : 'height', mine)} changes when the ${bold('angle', orange)} grows.`,
    push: `Push P along the circle by ${bold('h', orange)}. ${of === 'cos' ? 'Its place x changes' : 'Its height changes'} by ${bold(of === 'cos' ? 'Δx' : 'the rise', mine)}.`,
    straight: 'P and Q are on the circle, so the radius to the middle of PQ meets PQ at a right angle.',
    turn: `The big triangle of the radius at θ + ${h}/2 turns a quarter turn and shrinks to the step.`,
    landed: `It lies on the small one: ${of === 'cos' ? `${left}, so Δx = −step · sin(θ + ${h}/2)` : `${rise}, ${left}`}.`,
    shrink: `Make ${bold('h', orange)} smaller. The step is tiny, but ${bold(slopeName, mine)} settles near ${bold(goalName, other)}.`,
    exact: `Exactly, ${slopeName} = ${writes(of, unit, `θ + ${h}/2`)} · sin(${h}/2) ÷ (${h}/2)${unit === 'deg' ? ', where a = π/180 · h.' : '.'}`,
    limit: `The factors head for ${goalName} (${of === 'cos' ? 'sin' : 'cos'} has no jumps) and 1 (the squeeze).`,
    wave: 'P goes round once. The slope of the tangent on the sin wave draws the cos wave.',
  }
}
function caption(s, v, of) {
  const text = lines(of, s.unit, chord(v.theta, unitK(s.unit) * v.h)),
    // the sentence changes when the picture does: the small triangle has landed, the second factor has come
    scene =
      v.scene === 'turn' && v.turn > 0.99 ? 'landed' : v.scene === 'exact' && v.second > 0 ? 'limit' : v.scene
  return `<span>${text[scene]}</span>`
}

// ── Questions ───────────────────────────────────────────────────────────────
// A question starts from a clean sheet: the picture of the question, with the angle, the unit and the step that it is about.
const asks = (change) => (s) => touch(s, { seen: 0, go: '', q: '', unit: 'rad', h: 0.1, ...change }),
  hands = (s) => !s.t,
  tasks = [
    ...guesses.map((g) => ({
      key: g.key,
      says: () => g.says,
      chips: () => g.chips.map(([label, why, right]) => [label, why, right]),
      start: asks({
        go: g.go,
        q: g.key,
        theta: g.theta,
        unit: g.unit ?? 'rad',
        h: g.unit === 'deg' ? 5 : 0.1,
      }),
    })),
    {
      says: () => 'Drag P to a place where the height does not change at all. Where is P?',
      start: asks({ theta: 1 }),
      done: (s) =>
        hands(s) &&
        abs(cos(s.theta)) < 0.02 &&
        'At the top and at the bottom the step is almost level, so the slope is cos θ = 0.',
      solve: () => ({ theta: PI / 2, own: true }),
    },
    {
      says: () => 'At θ = π/3, slide h down until rise ÷ h is within 0.001 of cos θ.',
      start: asks({ theta: PI / 3, h: 0.5 }),
      done: (s) => {
        const k = unitK(s.unit),
          [q, aim] = [slope(s.theta, s.h, k), goal(s.theta, k)],
          deg = s.unit === 'deg'
        return (
          hands(s) &&
          abs(s.theta - PI / 3) < 1e-9 &&
          abs(q - aim) < 0.001 * k &&
          `At h = ${s.h}${deg ? '°' : ''}, rise ÷ h ${equals([q, 5])} ${dec(q, 5)}. That is within 0.001${deg ? ' · π/180' : ''} of ${writes('sin', s.unit)} ${equals([aim, 5])} ${dec(aim, 5)}.`
        )
      },
      solve: (s) => ({ theta: PI / 3, h: s.unit === 'deg' ? 0.1 : 0.002, own: true }),
    },
    {
      says: () => 'With radians, drag P to a place where the slope of sin is −1/2. Where is it?',
      start: asks({ theta: 1 }),
      done: (s) =>
        hands(s) &&
        abs(cos(s.theta) + 0.5) < 0.02 &&
        'At 120° and at 240°, cos θ = −1/2: there the height falls half as fast as it rises at the right.',
      solve: () => ({ theta: (2 * PI) / 3, own: true }),
    },
  ]

// ── Python ──────────────────────────────────────────────────────────────────
export const sineCode = (s) => `import sympy as sp

x, h = sp.symbols("x h", positive=True)
quotient = (sp.sin(x + h) - sp.sin(x)) / h             # rise ÷ h
exact = sp.cos(x + h/2) * sp.sin(h/2) / (h/2)           # the same, cut in two factors
print("the same:", sp.simplify(sp.expand_trig(quotient - exact)) == 0)
print("slope of sin:", sp.limit(quotient, h, 0), " slope of cos:", sp.limit((sp.cos(x + h) - sp.cos(x)) / h, h, 0))

theta = ${pythonNumber(s.theta)}
for step in [0.5, 0.1, 0.01, 0.001]:
    print(step, sp.N(quotient.subs({x: theta, h: step}), 6), "cos(theta) =", sp.N(sp.cos(theta), 6))

# In degrees, a push by d degrees is an arc of only pi * d / 180
d = sp.symbols("d", positive=True)
print("slope of sin(x°) at 0:", sp.limit(sp.sin(sp.pi * d / 180) / d, d, 0))`

// ── Reading ─────────────────────────────────────────────────────────────────
const insight = `<h2>The slope of a wave</h2>
<p>The height of P is sin θ. The <strong>slope</strong> of the sine wave says how fast this height changes when the angle grows. Push P along the circle by a small angle h. Its height grows by a <em>rise</em>, and the slope is rise ÷ h. For θ = π/3 and h = 0.001, the rise is about 0.0004996, and rise ÷ h is about 0.4996. That is almost 1/2, which is cos(π/3). This page shows why: <strong>the slope of sin θ is cos θ</strong>, and the slope of cos θ is −sin θ.</p>
<h2>Why: a triangle that turns</h2>
<p>The step from P to Q is a chord. The triangle OPQ is isosceles, because OP and OQ are radii. So the radius through the middle of PQ halves the angle h and stands at a right angle to PQ, and half of PQ is sin(h/2): the chord is 2 sin(h/2) long. That radius ends at the middle M of the arc, at the angle m = θ + h/2. So the small triangle that the step makes with the up direction and the left direction has the same shape as the big triangle of the radius OM, whose sides are 1, cos m and sin m. It is the big triangle turned by a quarter turn and shrunk to the length of the chord. Its side that stands up is the rise, 2 sin(h/2) · cos(θ + h/2). Its side to the left is how far x falls, 2 sin(h/2) · sin(θ + h/2). A side with a minus sign points the other way: where cos is negative, the rise is a fall, and where sin is negative, P goes to the right.</p>
<p>Divide the rise by h: <span class="math">(sin(θ + h) − sin θ) ÷ h</span> = <span class="math">cos(θ + h/2) · sin(h/2) ÷ (h/2)</span>. This is exact for every h, and the Python program checks it with SymPy. Now let h go to 0. The first factor heads for cos θ, because cos has no jumps. The second is sin t ÷ t with t = h/2, which is chord ÷ arc, and it heads for 1: that is the squeeze of <a href="#trig/circle" data-module="trig/circle">Unit circle</a>. This works for a push backwards, h &lt; 0, as well, so the limit is the same from both sides. So the slope of sin at θ is cos θ. The same triangle gives the slope of cos: x falls by 2 sin(h/2) · sin(θ + h/2), so (cos(θ + h) − cos θ) ÷ h heads for −sin θ.</p>
<h2>Why radians</h2>
<p>All of this counts h in radians, because only then the arc of a push is h long. In degrees, a push by h° is an arc of only πh/180, so rise ÷ h is π/180 times as large: the slope of sin(θ°) is (π/180) · cos(θ°), about 0.01745 · cos(θ°). That factor would be in every derivative. This is why calculus counts angles in radians.</p>
<h2>Where could this picture lie?</h2>
<p>The triangle is exact for every h, but a picture can only show a step that is big enough to see. What makes it a proof is the limit: cos has no jumps, and sin t ÷ t heads for 1. If h is not small, rise ÷ h is not cos θ: for θ = π/3 and h = 0.5 it is about 0.2674, not 0.5. The same can be said in letters. From sin(θ + h) = sin θ cos h + cos θ sin h it follows that rise ÷ h = sin θ · (cos h − 1) ÷ h + cos θ · sin h ÷ h. The first part heads for 0, because (cos h − 1) ÷ h = −sin(h/2) · sin(h/2) ÷ (h/2), which heads for 0 · 1. The second part heads for cos θ. See also <a href="#calculus" data-module="calculus/">Slope in Calculus</a>, which draws the slope of any function you type.</p>`
