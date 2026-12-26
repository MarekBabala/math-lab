// Calculus, first part. Two points of a curve make a line. When they come closer and closer
// together, its slope settles on one number: the slope of the curve.
import {
  gray,
  marks,
  words,
  clamp,
  ease,
  view,
  sheet,
  at,
  line,
  straight,
  dot,
  text,
  tag,
  handle,
  cover,
} from './paper.js'
import { $, show, layer, formulaBox, put } from './lesson.js'
import { derive, write } from './functions.mjs'
import { oneSide, bothSides, nature, zeros } from './numeric.mjs'
import {
  known,
  now,
  slopeOf,
  wide,
  middle,
  heights,
  graph,
  drawn,
  dial,
  bindDial,
  bindLayer,
  begin,
  touch,
  nice,
  small,
  tiny,
  settling,
  equals,
  inside,
  closer,
  label,
  beside,
  playing,
  pythonStart,
  pythonFloat,
} from './calculus.js'

const { abs, sign, max, min, log10 } = Math,
  real = Number.isFinite
let grips

// Everything that the film moves, at this moment: the second point comes closer, then the
// paper comes closer. With the graph of the slope, the point walks along the curve instead.
function look(s) {
  const { t, h } = s
  if (!t) return { h, x0: s.x0, deep: 0 }
  if (s.trail) {
    const x0 = middle(s) - wide + 0.1 + (2 * wide - 0.2) * walk(t / 9)
    return { h, x0: playing() ? x0 : +x0.toFixed(2), deep: 0 }
  }
  const close = min(abs(h), 0.001),
    p = ease(t, 0.2, 3.6)
  return {
    h: +(sign(h) * abs(h) ** (1 - p) * close ** p).toPrecision(3),
    x0: s.x0,
    deep: 3 * ease(t, 4.2, 8.4),
  }
}
// Slowly at both ends, and evenly between them
const walk = (p) => clamp(0, p < 0.1 ? 5 * p * p : p > 0.9 ? 0.9 - 5 * (1 - p) ** 2 : p - 0.05, 0.9) / 0.9
const film = (s) =>
  s.trail ? { name: 'Draw f′', end: 9 } : { name: 'Zoom in', end: real(now(s)(s.x0)) ? 9 : 0 }

const rows = [1, 0.1, 0.01, 0.001]

export function openSlope(s) {
  begin(s, {
    example: { text: 'x²', from: 0, to: 2 },
    look: () => ({
      tools:
        layer('both', 'Centered', marks[2], s.both) +
        layer('guess', 'Estimate', gray, s.guess) +
        layer('trail', 'Graph of f′', marks[0], s.trail),
      tip: '',
      picture:
        'The graph of f with labeled x- and y-axes. A line through two points of the curve turns into the tangent line as the second point comes closer.',
      insight:
        '<h2>One point, one slope</h2><p>Two points give a slope: go from one to the other, and divide how far you go up by how far you go across. That is the <strong>difference quotient</strong> <span class="math">(f(x₀ + h) − f(x₀)) ÷ h</span>. It is the slope of a secant line, and the average rate of change between the two points.</p><p>Slide the second point toward the first, and the slopes settle on one number: the <strong>derivative</strong> <span class="math">f′(x₀)</span>. It is the slope of the tangent line, and the rate of change at that one place. The gap h never becomes 0, because 0 ÷ 0 says nothing. The derivative is where the slopes are heading, which is called a limit: <span class="math">f′(x₀) = lim<sub>h → 0</sub> (f(x₀ + h) − f(x₀)) ÷ h</span>.</p><p>Zoom in far enough, and a smooth curve looks like a straight line. That is why the tangent line is a good estimate nearby: too low where the curve bends up (concave up), and too high where it bends down (concave down).</p><p>The guidebook of the TI-84 Plus says that its function nDeriv takes a centered slope, between <span class="math">x₀ − h</span> and <span class="math">x₀ + h</span>, with h = 0.001. Textbooks call it the symmetric difference quotient. For the same h, it is usually much closer than one side alone. But it can be fooled: at a corner or at a jump it still gives a number, although there is no slope.</p><p>Why is the slope of x² equal to 2x? A square that grows by h gains two strips and a corner. In <a href="#proofs/box" data-module="proofs/box">Growing box</a>, you can watch what is left when h goes to 0.</p><p>Why is the slope of sin x equal to cos x? A point that goes round a circle is pushed a little, and a triangle that turns and shrinks answers it. See <a href="#trig/slope" data-module="trig/slope">Slope of sine</a>.</p>',
    }),
    panel: () => `<div id="numbers"></div>
      <table class="limits"><thead><tr><th>h</th><th>One side</th><th>Centered</th></tr></thead><tbody>${rows.map((h) => `<tr data-h="${h}"><td><button>${h}</button></td><td></td><td></td></tr>`).join('')}</tbody></table>
      <div class="params slim">${dial('x0', 'Point x₀', -3, 3, 0.1, 0)}${dial('h', 'Gap h', -6, 0, 0.05, 1)}</div>`,
    bind,
    film,
    update,
    adopt: (s) => {
      const { h, x0 } = look(s)
      return s.trail ? { x0: +x0.toFixed(1) } : { h: +h.toPrecision(2) }
    },
    tasks,
  })
}
function bind(s) {
  bindDial(
    s,
    'x0',
    () => look(s).x0,
    (x0) => touch(s, { x0 }),
    { text: (x0) => nice(x0, playing() ? 2 : 4) },
  )
  bindDial(
    s,
    'h',
    () => look(s).h,
    (h) => {
      if (abs(h) < 1e-6) return 'h can be tiny, but not 0. Try 0.001.'
      if (abs(h) > 1) return 'Keep the gap between −1 and 1.'
      touch(s, { h })
    },
    {
      scale: (h) => log10(abs(h)),
      back: (p) => sign(s.h) * +(10 ** p).toPrecision(2),
      text: (h) => small(h, 6),
    },
  )
  for (const name of ['both', 'guess', 'trail']) bindLayer(s, name)
  document.querySelectorAll('[data-h] button').forEach((button) => {
    const h = +button.textContent
    button.setAttribute('aria-label', 'Set the gap to ' + h)
    button.onclick = () => touch(s, { h: sign(s.h) * h })
  })
  const across = (x) => clamp(-1000, x, 1000)
  grips = [
    handle('Point on the curve', marks[0], (x) => touch(s, { x0: across(+x.toFixed(1)) }), 0.1),
    handle(
      'Second point',
      marks[1],
      (x) => {
        const h = clamp(-1, x - s.x0, 1)
        touch(s, { h: +(abs(h) < 1e-3 ? (sign(h) || sign(s.h)) * 1e-3 : h).toPrecision(2) })
      },
      () => max(abs(s.h) / 5, 0.002),
    ),
  ]
}

const caption = (s) => {
  const { t } = s
  if (s.trail) return 'The height of f′ is the slope of f'
  return t < 3.9
    ? 'The second point comes closer, and the slopes settle'
    : t < 8.4
      ? 'Now zoom in: the curve gets straighter and straighter'
      : 'From close up, the curve is its tangent line'
}
function update(s) {
  const f = now(s),
    { h, x0 } = look(s),
    [y, z] = [f(x0), f(x0 + h)],
    found = slopeOf(s, x0),
    { tree } = known(s)
  // Enough digits to check the division by hand. Close to the point the two heights are too long,
  // and only their difference is left. In the film, both numbers shrink, and the result settles.
  // What rounding leaves of 0 is 0.
  const up = abs(z - y) < 4e-16 * (abs(y) + abs(z)) ? 0 : z - y,
    places = 5 + Math.ceil(-log10(abs(h))),
    across = inside(h, 6, small),
    both = `(${tiny(z, places)} − ${inside(y, places, tiny)}) ÷ ${across}`,
    brief = s.t || both.length > 27,
    working = brief ? `${tiny(up, places)} ÷ ${across}` : both,
    is = equals([up / h], [up, places], ...(brief ? [] : [y, z].map((n) => [n, places]))),
    result = tiny(up / h),
    box = (left, is, right, least) =>
      formulaBox(`${left} ${is} ${right}`, max(least, (left + right.replace(/<.*?>/g, '')).length + 3)),
    name = `f′(${nice(x0, playing() ? 2 : 4)})`
  put(
    '#numbers',
    // The graph of f′ does not need the second point.
    s.trail && real(found.slope)
      ? box(name, equals([found.slope]), `<em style="color:${words[0]}">${small(found.slope)}</em>`, 18)
      : real(up) && !s.trail
        ? box(working, is, `<em>${result}</em>`, s.t ? 30 : 22)
        : formulaBox('—', 22),
  )
  document.querySelectorAll('[data-h]').forEach((row) => {
    const size = +row.dataset.h,
      step = sign(h) * size,
      there = !s.t || s.trail || abs(h) <= size * 1.0001
    row.classList.toggle('gone', !there)
    row.classList.toggle('now', abs(abs(h) / size - 1) < 1e-6)
    const [, one, both] = row.children
    one.innerHTML = there ? settling(oneSide(f, x0, step), found.slope) : ''
    both.innerHTML = there ? settling(bothSides(f, x0, size), found.slope) : ''
  })
  let state = '',
    warn = true
  if (!real(y)) state = `f has no value at x = ${nice(x0)}, so there is no slope`
  else if (found.kind === 'corner')
    state = `A corner: ${show(found.left)} from the left, ${show(found.right)} from the right. No slope`
  else if (found.kind === 'steep')
    state = found.tip
      ? 'A cusp: the curve turns around in a sharp tip. No slope'
      : 'The tangent line is vertical here. No number is that large'
  else if (found.kind === 'end') state = 'The curve ends here, so there is no slope'
  else if (found.kind !== 'smooth') state = 'The curve breaks here, so there is no slope'
  else {
    warn = false
    const slope = write(derive(tree))
    state = s.t ? caption(s) : slope.length < 40 ? `f′(x) = ${slope}` : 'f′ is a long formula'
  }
  return { state, warn, tip: 'Drag both points along the curve', code: slopeCode(s) }
}

// ── The drawing ─────────────────────────────────────────────────────────────
// The part of the graph that the paper shows
function part(s, f) {
  const c = middle(s),
    seen = [f(s.x0), f(s.x0 + s.h)].filter(real)
  let [low, high] = heights(f, c - wide, c + wide, { most: true, floor: false })
  if (s.trail) {
    const steep = heights((x) => (f(x + 1e-4) - f(x - 1e-4)) / 2e-4, c - wide, c + wide, {
      most: true,
      floor: false,
    })
    low = min(low, steep[0])
    high = max(high, steep[1])
  }
  low = min(low, ...seen)
  high = max(high, ...seen)
  const air = (high - low) * 0.14
  return [
    [c - wide, c + wide],
    [low - air, high + air],
  ]
}
export function drawSlope(s) {
  const f = now(s),
    { h, x0, deep } = look(s),
    y = f(x0),
    z = f(x0 + h),
    found = slopeOf(s, x0),
    { slope } = found,
    shrink = 10 ** -deep
  let ranges = part(s, f)
  if (deep && real(y)) {
    // Both axes shrink by the same factor, and the point moves to the middle.
    const moved = ease(deep, 0, 1.2)
    ranges = ranges.map(([low, high], i) => {
      const goal = [x0, y][i],
        half = ((high - low) / 2) * shrink,
        c = goal + ((low + high) / 2 - goal) * shrink * (1 - moved)
      return [c - half, c + half]
    })
  }
  sheet(...ranges, { names: ['x', 'y'], film: deep > 0 })
  const P = at(x0, y),
    Q = at(x0 + h, z),
    there = drawn()
  if (s.trail) drawTrail(s, f, x0)
  graph(f)
  if (!there || !real(y)) {
    grips[0](there ? at(x0, 0) : null)
    grips[1](null)
    return
  }
  const near = abs(Q[0] - P[0]),
    through = (m, x, y) => [-m, 1, y - m * x]
  if (real(z) && !s.trail) {
    const m = (z - y) / h
    straight(through(m, x0, y), marks[1], 2.6)
    if (near > 34) {
      line(P, [Q[0], P[1]], marks[1], 2, { dash: [5, 6] })
      line([Q[0], P[1]], Q, marks[1], 2, { dash: [5, 6] })
      const down = Q[1] > P[1] ? -1 : 1,
        rise = abs(Q[1] - P[1]),
        // Away from the triangle, or inside it, but never on the x-axis
        below = [25, rise > 74 ? -19 : 50, 50, 75].find((far) => abs(P[1] + far * down - view.sy(0)) > 15),
        half = [(P[0] + Q[0]) / 2, P[1] + below * down]
      text('h = ' + small(h, 3), ...half, { size: 15, color: words[1] })
      cover(...half, 34, 14)
      if (rise > 26) {
        const side = [Q[0] + (h > 0 ? 9 : -9), (P[1] + Q[1]) / 2]
        text(show(z - y, 3), ...side, { size: 15, color: words[1], align: h > 0 ? 'left' : 'right' })
        cover(side[0] + (h > 0 ? 16 : -16), side[1], 22, 14)
      }
    }
  }
  const both = s.both || (deep > 0 && found.kind === 'smooth'),
    reach = deep ? 0.001 : abs(h)
  if (both && real(f(x0 + reach) + f(x0 - reach))) {
    const m = bothSides(f, x0, reach)
    straight(through(m, x0 + reach, f(x0 + reach)), marks[2], 2.4)
    for (const x of [x0 - reach, x0 + reach]) dot(at(x, f(x)), marks[2])
  }
  // While the graph of f′ grows, the tangent is only a short ruler that rides along.
  if (real(slope) && s.trail) {
    const turn = Math.atan2(slope * view.scale[1], view.scale[0]),
      [dx, dy] = [64 * Math.cos(turn), 64 * Math.sin(turn)]
    line([P[0] - dx, P[1] + dy], [P[0] + dx, P[1] - dy], marks[0], 4)
  } else if (real(slope)) straight(through(slope, x0, y), marks[0], 3)
  const guess = s.guess && !s.trail && !deep && real(slope) && real(z) && at(x0 + h, y + slope * h)
  if (guess) {
    if (abs(guess[1] - Q[1]) > 3) line(guess, Q, gray, 3, { dash: [2, 5] })
    dot(guess, marks[0])
  }
  grips[1](s.trail || deep || !real(z) ? null : Q)
  grips[0](deep ? null : P)
  if (deep) {
    dot(P, marks[0])
    closer(deep)
  }
  labels(s, { P, Q, h, slope, z, y, x0, both, reach, f, deep, guess })
}
// The slopes stand at the ends of their lines, or beside the points. Each label looks for a place
// that is still free.
function labels(s, { P, Q, h, slope, z, y, x0, both, reach, f, deep, guess }) {
  const way = h > 0 ? 1 : -1,
    side = h > 0 ? 'left' : 'right',
    along = (m, far) => {
      const [kx, ky] = view.scale,
        tilt = Math.atan2(m * ky, kx)
      return [P[0] + far * Math.cos(tilt), P[1] - far * Math.sin(tilt)]
    }
  if (guess) {
    const off = z - y - slope * h,
      [x, py] = guess,
      under = off > 0 ? 1 : -1
    if (abs(off) > 1e-9)
      label(
        `Estimate ${show(z - off, 3)}, ${off > 0 ? 'too low' : 'too high'} by ${small(abs(off), 3)}`,
        gray,
        [24, 52, 80].map((far) => [x + 16 * way, py + far * under, side]),
      )
  }
  if (real(slope) && !s.trail) {
    // On the side where the second point is not
    const under = slope * h > 0 ? 24 : -24,
      other = h > 0 ? 'right' : 'left'
    label(
      `f′(${nice(x0)}) ${equals([slope])} ${small(slope)}`,
      words[0],
      [
        [118, 1],
        [118, -1],
        [180, 1],
        [180, -1],
        [60, -1],
      ].map(([far, turn]) => {
        const [x, py] = along(slope, -way * far)
        return [x - 14 * way, py + under * turn, other]
      }),
    )
  }
  if (real(slope) && s.trail) {
    const [x, py] = at(x0, slope),
      name = `f′(${nice(x0, 2)}) ${equals([slope, 3])} ${show(slope, 3)}`
    beside(name, [x, py + (py > P[1] ? 20 : -20)], words[0])
  }
  if (!s.trail && real(z) && abs(Q[0] - P[0]) > 12 && !deep) {
    const m = (z - y) / h
    tag('slope ' + show(m, 4), Q[0] + 18 * way, Q[1] - (m * h > 0 ? 30 : -30), words[1], side, true)
  }
  if (both && !deep) {
    const m = bothSides(f, x0, reach),
      [x, py] = along(m, 118 * way)
    if (real(m)) tag('centered ' + show(m, 4), x, py + (m > 0 ? 40 : -40), words[2], 'center', true)
  }
}
// Every height of f′ is a slope of f. The curve appears behind the point.
function drawTrail(s, f, x0) {
  const slope = (x) => {
      const h = 1e-5
      const [l, r] = [oneSide(f, x, -h), oneSide(f, x, h)]
      return abs(l - r) < 0.01 * (1 + abs(l)) + 1e-3 ? (l + r) / 2 : NaN
    },
    m = slopeOf(s, x0).slope
  graph(slope, '#ffc79f', 2.4, { from: x0, dash: [3, 7], bare: true })
  graph(slope, marks[0], 3.2, { to: x0, bare: true })
  if (!real(m) || !drawn()) return
  const [x, y] = at(x0, m)
  line([x, view.sy(f(x0))], [x, y], marks[0], 1.6, { dash: [3, 6] })
  dot([x, y], marks[0])
}

// ── Questions ───────────────────────────────────────────────────────────────
const steps = Array.from({ length: 61 }, (_, i) => +(i / 10 - 3).toFixed(1)),
  // Where f′ crosses 0 on this part of the paper, and where it only touches it, such as at 0 for x³
  tops = (s) =>
    zeros(known(s).slope, middle(s) - 3, middle(s) + 3).filter((x) => slopeOf(s, x).kind === 'smooth'),
  touches = (s) => steps.filter((x) => abs(known(s).slope(x)) < 1e-9),
  flat = (s) => [...tops(s), ...touches(s)],
  // All slopes that there are, one step after the other
  slopes = (s) => steps.map((x) => known(s).slope(middle(s) + x)).filter(real)
const tasks = [
  {
    first: true,
    when: (s) => slopeOf(s, 0).kind === 'corner',
    says: () => 'Go to x₀ = 0 and turn on Centered. What does a calculator say? Is it right?',
    done: (s) => {
      const { left, right } = slopeOf(s, 0)
      return (
        s.both &&
        abs(s.x0) < 0.05 &&
        `It says ${show(bothSides(known(s).f, 0, 0.001))}. But the slope is ${show(left)} on the left and ${show(right)} on the right. So this corner has no slope at all.`
      )
    },
    solve: () => ({ x0: 0, both: true, h: 0.5 }),
  },
  {
    when: (s) => slopeOf(s, 0).kind === 'corner',
    says: () => 'Turn on Graph of f′ and play the film. What does f′ do at the corner?',
    done: (s) => {
      const { left, right } = slopeOf(s, 0)
      return (
        s.trail &&
        s.t === 9 &&
        `It jumps from ${show(left)} to ${show(right)}, and at x = 0 it has no value. Where f has a corner, f′ has a jump.`
      )
    },
    solve: () => ({ trail: true, t: 9 }),
  },
  {
    when: (s) => slopeOf(s, s.x0).kind === 'smooth',
    says: () => 'Make the gap h smaller and smaller. Which number do the slopes settle on?',
    done: (s) => {
      const { slope } = slopeOf(s, s.x0)
      return (
        abs(s.h) <= 0.01 &&
        real(slope) &&
        `On ${equals([slope]) === '=' ? '' : 'about '}${small(slope)}. That is the slope of the curve at x₀ = ${nice(s.x0)}, the derivative.`
      )
    },
    solve: () => ({ h: 0.001 }),
  },
  {
    // A curve that is flat almost everywhere would be too easy.
    when: (s) => flat(s).length > 0 && touches(s).length < 9,
    says: () => 'Can you find a place where the tangent line is flat?',
    done: (s) => {
      const { slope } = slopeOf(s, s.x0),
        there = flat(s).find((x) => abs(x - s.x0) < 0.06)
      if (there === undefined || !real(slope)) return false
      const place = `At x₀ = ${nice(s.x0)} the slope is ${abs(slope) < 1e-7 ? 0 : `close to 0 (${small(slope)})`}.`
      return tops(s).includes(there)
        ? place + ' The tops and bottoms of a smooth curve are places like this.'
        : place + ' But it is no top and no bottom, because the curve goes on in the same direction.'
    },
    solve: (s) => ({ x0: flat(s).reduce((a, b) => (abs(b - s.x0) < abs(a - s.x0) ? b : a)) }),
  },
  {
    when: (s) => slopeOf(s, s.x0).kind === 'smooth' && [0.8, -0.8].some((h) => real(known(s).f(s.x0 + h))),
    says: () => 'Turn on Estimate and use the tangent line as a guess. Is it too low or too high?',
    done: (s) => {
      const { f } = known(s),
        x = s.x0 + s.h,
        off = f(x) - f(s.x0) - slopeOf(s, s.x0).slope * s.h
      if (!s.guess || abs(s.h) < 0.3 || !real(off)) return false
      const { up, down, line } = nature(f, min(s.x0, x), max(s.x0, x))
      if (abs(off) < 1e-9 * (1 + abs(f(x))))
        return line
          ? 'It is right: a straight line is its own tangent.'
          : 'It is right, but only by luck: here the curve meets its tangent line again.'
      const why =
        off > 0 && up
          ? ' The curve bends up here, so it lies above its tangent line.'
          : off < 0 && down
            ? ' The curve bends down here, so it lies below its tangent line.'
            : up === undefined
              ? ''
              : ' On the way there, the curve bends in both directions.'
      return (off > 0 ? 'Too low.' : 'Too high.') + why
    },
    solve: (s) => ({ guess: true, trail: false, h: [0.8, -0.8].find((h) => real(known(s).f(s.x0 + h))) }),
  },
  {
    when: (s) => tops(s).length > 0,
    says: () => 'Turn on Graph of f′ and play the film. Where does f′ cross the x-axis?',
    done: (s) =>
      s.trail &&
      s.t === 9 &&
      `At x = ${tops(s)
        .slice(0, 3)
        .map((x) => nice(x))
        .join(
          ', ',
        )}: exactly where f is flat. Where f climbs, f′ is above the axis, and where f falls, it is below.`,
    solve: () => ({ trail: true, t: 9 }),
  },
  {
    when: (s) => [1, -1].some((way) => slopes(s).length > 9 && slopes(s).every((m) => m * way > 0)),
    says: () => 'Turn on Graph of f′ and play the film. Why does f′ never cross the x-axis?',
    done: (s) =>
      s.trail &&
      s.t === 9 &&
      (slopes(s)[0] > 0
        ? 'Because f climbs everywhere on this paper, so every slope is positive.'
        : 'Because f falls everywhere on this paper, so every slope is negative.'),
    solve: () => ({ trail: true, t: 9 }),
  },
  {
    // Every place that has a slope has a question above. So together, they never run out.
    when: (s) => slopeOf(s, s.x0).kind !== 'smooth',
    says: () => 'There is no slope at this place. Can you find a place that has one?',
    done: (s) =>
      slopeOf(s, s.x0).kind === 'smooth' &&
      `At x₀ = ${nice(s.x0)} the curve goes smoothly in one direction, so it has a slope.`,
    solve: (s) => {
      const places = [...steps, ...steps.map((x) => 10 * x)]
        .filter((x) => slopeOf(s, x).kind === 'smooth')
        .sort((a, b) => abs(a - s.x0) - abs(b - s.x0))
      return places.length ? { x0: places[0] } : { text: 'x²', own: true }
    },
  },
]

export function slopeCode(s) {
  const { f } = known(s),
    { kind } = slopeOf(s, s.x0),
    steps = rows.filter((h) => real(f(s.x0 + h) - f(s.x0 - h))).map((h) => sign(s.h) * h),
    begin = `${pythonStart(s)}
x0 = ${pythonFloat(s.x0)}   # the point
`
  if (!real(f(s.x0))) return begin + `\nprint("f has no value at x0, so there is no slope.")`
  return (
    begin +
    `
print("h        one side      centered")
for h in [${steps.join(', ')}]:
    one = (height(x0 + h) - height(x0)) / h
    centered = (height(x0 + h) - height(x0 - h)) / (2 * h)
    print(f"{h:<8} {float(one):<13.7g} {float(centered):.7g}")

` +
    (kind === 'smooth'
      ? `slope = sp.diff(f, x)
print("f'(x) =", slope)
print("f'(x0) =", sp.N(slope.subs(x, x0)))`
      : `# The curve has no slope here. Look at each side by itself.
for h in [-0.000001, 0.000001]:
    print("left " if h < 0 else "right", float((height(x0 + h) - height(x0)) / h))`)
  )
}
