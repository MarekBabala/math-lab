// Calculus, third part. The area from the start up to x is a new function g. The two graphs show
// why the slope of g is the height of f, and why F(to) − F(from) gives a whole area at once.
import {
  marks,
  words,
  clamp,
  ease,
  H,
  view,
  margins,
  lane,
  sheet,
  at,
  line,
  disc,
  dot,
  text,
  tagWidth,
  free,
  handle,
} from './paper.js'
import { show, layer, formulaBox, facts, put } from './lesson.js'
import { write } from './functions.mjs'
import { area as between, gauss, turns } from './numeric.mjs'
import {
  known,
  now,
  settled,
  stamp,
  areaOf,
  areaName,
  slopeOf,
  formula,
  problem,
  rescue,
  heights,
  graph,
  drawn,
  fill,
  under,
  field,
  dial,
  bindDial,
  bindLayer,
  bindEnds,
  endGrips,
  begin,
  touch,
  nice,
  small,
  equals,
  inside,
  integral,
  beside,
  playing,
  pythonStart,
  pythonArea,
  pythonF,
  pythonNumber,
  pythonFloat,
} from './calculus.js'

const { abs, max, min, PI } = Math,
  real = Number.isFinite
let grips

// Where x starts, for new ends: a bit to the right of the start
const pick = ({ from, to }) => ({ x: +(from + 0.19 * (to - from)).toFixed(2) })
// How far x may go to the left of the start
const room = (s) => 0.22 * (s.to - s.from)
// Between x and the start there can be a gap or a pole that f has on its left, such as 1/x at 0. Then g(x) does not
// exist, whatever number the adding up makes of it. The reason, or nothing.
const stuck = (s, x) => (x < s.from ? problem(s, between(now(s), x, s.from)) : '')
// The area so far as a function. It is added up once in small pieces, to both sides of the start.
let saved = {}
function soFar(s) {
  const id = stamp(s)
  if (saved.id === id) return saved.g
  const f = now(s),
    parts = 160,
    step = (s.to - s.from) / parts,
    // Between the two ends there is an area, so one missing place does not matter.
    heightAt = (x) => {
      const y = f(x)
      return real(y) || x < s.from ? y : 0
    },
    piece = (a, b) => gauss(heightAt, a, b, { good: 1e-10, least: 1, most: 60 }).value,
    collect = (way, count) => {
      const list = [0]
      for (let i = 0; i < count; i++) {
        const a = s.from + way * i * step
        list.push(list[i] + piece(a, a + way * step))
      }
      return list
    },
    right = collect(1, parts),
    left = collect(-1, Math.ceil((room(s) * 1.8) / step)),
    g = (x) => {
      const way = x < s.from ? -1 : 1,
        list = way < 0 ? left : right,
        i = Math.floor((way * (x - s.from)) / step + 1e-9),
        a = s.from + way * i * step
      if (i >= list.length) return NaN
      return abs(x - a) < 1e-12 ? list[i] : list[i] + piece(a, x)
    }
  saved = { id, g }
  return g
}

// The film goes from the start to the end, and it stops for a moment wherever g turns.
function plan(s) {
  const f = now(s),
    stops = turns(f, s.from, s.to).filter((x) => x > s.from + 1e-6 && x < s.to - 1e-6),
    list = [...(stops.length < 5 ? stops : []), s.to],
    legs = []
  let [x, t] = [s.from, 0.3]
  for (const goal of list) {
    const long = max(1, (8 * (goal - x)) / (s.to - s.from))
    legs.push({ x, goal, t, end: t + long })
    t += long + 0.9
    x = goal
  }
  return { legs, end: t }
}
function look(s) {
  if (!s.t) return { x: s.x, waits: null }
  const { legs } = plan(s),
    leg = legs.findLast(({ t }) => t <= s.t) ?? legs[0],
    p = ease(s.t, leg.t, leg.end),
    x = p < 1 ? leg.x + (leg.goal - leg.x) * p : leg.goal
  return {
    x: playing() || p === 0 || p === 1 ? x : +x.toFixed(2),
    waits: s.t >= leg.end && leg !== legs.at(-1) ? leg.goal : null,
    over: s.t >= legs.at(-1).end,
  }
}

export function openSoFar(s) {
  if (!s.own) s.x = 1.2
  s.x = clamp(s.from - room(s), s.x, s.to)
  begin(s, {
    example: { text: 'sin(x)', from: 0, to: 2 * PI },
    pick,
    look: () => ({
      tools: layer('family', 'Other starts: + C', marks[2], s.family),
      picture:
        'Two graphs with the same x-axis. The upper one is f, with the area from the start up to x. The lower one is g, which shows how large that area is.',
      insight: `<h2>How fast the area grows</h2><p>Let g(x) be the area under f from the start a up to x. In a book, that is ${integral('a', 'x', 'f(t) dt')}. Move x a tiny step dx to the right, and g gets one more thin strip: f(x) tall and dx wide. So g grows as fast as f is high. The slope of g is the height of f, <span class="math">g′(x) = f(x)</span>, wherever f is continuous. This is the <strong>Fundamental Theorem of Calculus</strong>.</p><p>It lets you read g from f. Where f is above the axis, g climbs. Where f crosses the axis on its way down, g has a peak. What lies below the axis counts as negative. To the left of the start, g counts backwards.</p><p>And it gives a whole net area at once. Find any function F whose slope is f, an <strong>antiderivative</strong>. Then the area from a to b is <span class="math">F(b) − F(a)</span>, without a single strip. Two antiderivatives of f differ only by a constant C, and it cancels in the subtraction. Not every function has an F that the usual functions can write. The area under <span class="math">e^(−x²)</span> is a number, but nobody can write its F with them.</p>`,
    }),
    panel:
      () => `<div class="fields">${field('from', 'from')}${field('to', 'to')}</div><div id="numbers"></div>
      <div class="params">${dial('x', 'Area up to x', 0, 1, 0.001, 0)}</div>`,
    bind,
    film: (s) => ({ name: 'Sweep', end: problem(s) ? 0 : plan(s).end }),
    update,
    adopt: (s) => ({ x: +look(s).x.toFixed(2) }),
    tasks,
  })
}
function bind(s) {
  const span = () => [s.from - room(s), s.to],
    keep = (x) => clamp(span()[0], x, s.to)
  bindEnds(s)
  bindDial(
    s,
    'x',
    () => look(s).x,
    (x) => {
      if (keep(x) !== x) return `Stay between ${nice(span()[0], 2)} and ${nice(s.to, 2)}.`
      touch(s, { x })
    },
    {
      scale: (x) => (x - span()[0]) / (span()[1] - span()[0]),
      back: (p) => keep(+(span()[0] + p * (span()[1] - span()[0])).toFixed(2)),
      text: (x) => nice(x, playing() ? 2 : 4),
    },
  )
  bindLayer(s, 'family')
  grips = [
    ...endGrips(s),
    handle('Area up to here', marks[0], (x) => touch(s, { x: keep(+x.toFixed(2)) }), 0.05),
  ]
}

function update(s) {
  const issue = problem(s)
  s.x = clamp(s.from - room(s), s.x, s.to)
  const { x, waits, over } = look(s),
    f = now(s),
    y = f(x),
    // On the axis, the film tells what comes next.
    next = abs(y) < 1e-9 ? f(x + 1e-3 * (s.to - s.from)) : y,
    stop = issue ? '' : stuck(s, x),
    area = issue || stop ? NaN : soFar(s)(x),
    F = !issue && settled() && formula(s),
    digits = playing() ? 2 : 4,
    name = `g(${nice(x, digits)})`,
    value = small(area)
  put(
    '#numbers',
    formulaBox(`${name} ${equals([area])} <em>${value}</em>`, max(15, name.length + value.length + 3)) +
      facts(
        ['Height of f, slope of g', `<span style="color:${words[0]}">${show(y, 4)}</span>`],
        ['Antiderivative F', F ? write(F.tree) : issue || !settled() ? '—' : 'none found'],
        ...(F && !stop
          ? [[`F(${nice(x, digits)}) − F(${nice(s.from)})`, `${show(F.F(x), 4)} − ${inside(F.F(s.from), 4)}`]]
          : []),
      ),
  )
  const state =
    issue ||
    stop ||
    (!s.t
      ? s.family
        ? 'Another start moves g up or down, but its slope stays'
        : slopeOf(s, x).kind === 'jump'
          ? 'f jumps here, so g has a corner and no slope'
          : 'The height of f is the slope of g'
      : over
        ? `At the end, g is the whole ${areaName(s)}${F ? `: F(${nice(s.to, 2)}) − F(${nice(s.from, 2)})` : ''}`
        : waits !== null
          ? 'f crosses the axis here, so g turns around'
          : next > 0
            ? 'f is above the axis: the area grows, and g climbs'
            : 'f is below the axis: it takes area away, and g falls')
  return { state, warn: !!(issue || stop), tip: issue ? '' : 'Drag x', code: soFarCode(s) }
}

// How much every part of the area counts, where there is most room for it. The line at x and its
// label need their place, too.
function writeParts(f, g, from, to, x) {
  const cuts = [from, ...turns(f, from, to), to]
  cuts.slice(1).forEach((end, i) => {
    const start = cuts[i],
      size = show(x === from ? g(start) - g(end) : g(end) - g(start), 2),
      half = tagWidth(size) / 2 - 4,
      spots = Array.from({ length: 25 }, (_, k) => start + ((end - start) * (k + 3)) / 30)
        .filter((v) => abs(f(v)) * view.scale[1] > 40)
        .map((v) => [view.sx(v), view.sy(f(v) * 0.42), abs(f(v))])
        .filter(
          ([px, py]) =>
            abs(px - view.sx(x)) > half + 6 &&
            min(px - view.sx(start), view.sx(end) - px) > half &&
            free(px, py, half, 8),
        )
    if (!spots.length) return
    const [px, py] = spots.reduce((a, b) => (b[2] > a[2] ? b : a))
    text(size, px, py, { size: 16, color: words[2] })
  })
}
export function drawSoFar(s) {
  const f = now(s),
    issue = problem(s),
    { x, waits } = look(s),
    stop = !issue && stuck(s, x),
    { top, bottom } = margins,
    middle = top + (H - top - bottom) * 0.5,
    across = [s.from - room(s) * 1.2, s.to + room(s) * 0.75],
    g = issue ? null : soFar(s),
    y = abs(f(x)) < 1e-9 ? 0 : f(x),
    // Within the drawing, x to the left of the start as well
    range = (h, from, to) => {
      const [low, high] = heights(h, from, to, { tame: h === g })
      return [low - (high - low) * 0.2, high + (high - low) * 0.2]
    }
  let below = 0
  if (g)
    lane('g', middle + 22, bottom, () => {
      sheet(across, range(g, s.from, s.to), { names: ['x', 'g'] })
      if (!drawn()) return
      if (s.family) {
        const [low, high] = heights(g, s.from, s.to, { tame: true })
        for (const c of [-2, -1, 1, 2])
          graph((v) => g(v) + (c * (high - low)) / 5, '#c9bfff', 2, { to: s.to, bare: true, behind: true })
      }
      graph(g, '#c9bfff', 2.4, { from: max(x, s.from), to: s.to, dash: [3, 7], bare: true })
      // Where the area does not exist, there is no number of it to draw.
      if (stop) return
      graph(g, marks[2], 3.6, { from: min(x, s.from), to: max(x, s.from), bare: true })
      const place = at(x, g(x))
      below = place[1]
      // A short piece of the line that touches g. Its slope is the height of f.
      const tilt = Math.atan2(y * view.scale[1], view.scale[0]),
        [dx, dy] = [46 * Math.cos(tilt), 46 * Math.sin(tilt)]
      const smooth = real(tilt) && (s.t > 0 || slopeOf(s, x).kind !== 'jump')
      if (smooth) line([place[0] - dx, place[1] + dy], [place[0] + dx, place[1] - dy], marks[0], 3)
      dot(place, marks[0])
      if (waits !== null) disc(place, 13, null, marks[2], 2.5)
      if (smooth) beside('slope ' + show(y, 3), [place[0], place[1] + (y > 0 ? 26 : -26)], words[0], 20)
    })
  lane('f', top, g ? H - middle + 16 : bottom, () => {
    sheet(across, range(f, s.from, s.to), { names: ['x', 'f'] })
    if (g && !stop && drawn()) {
      const [a, b] = x < s.from ? [x, s.from] : [s.from, x]
      fill(under(f, a, b), { edge: marks[2], flip: x < s.from })
    }
    graph(f)
    if (!drawn()) return
    if (g && real(y)) {
      line(at(x, 0), at(x, y), marks[0], 3)
      dot(at(x, y), marks[0])
      if (waits !== null) disc(at(x, y), 13, null, marks[2], 2.5)
      beside('height ' + show(y, 3), [view.sx(x), view.sy(y) + (y < 0 ? 18 : -18)], words[0])
    }
    if (g && !stop && drawn()) writeParts(f, g, min(x, s.from), max(x, s.from), x)
  })
  if (g && drawn()) {
    const [px, py] = at(x, 0)
    if (below) line([px, py + 24], [px, below - 10], '#c9c6dc', 1.4, { dash: [3, 6] })
  }
  const axis = view.sy(0)
  grips.forEach((grip, i) =>
    grip(drawn() && (i < 2 || g) ? at([s.from, s.to, x][i], 0) : null, i === 2 ? 48 : 52),
  )
  if (!drawn()) return
  // The two ends have their numbers on the axis.
  for (const end of [s.from, s.to])
    if (abs(view.sx(end) - view.sx(x)) > 40)
      text(nice(end, 2), view.sx(end), axis + 25, { size: 14, color: words[0] })
}

// ── Questions ───────────────────────────────────────────────────────────────
const places = (s) => Array.from({ length: 401 }, (_, i) => s.from + ((s.to - s.from) * i) / 400)
const best = (s, value) => places(s).reduce((a, b) => (value(b) > value(a) ? b : a))
const near = (s, x) => abs(s.x - x) < 0.03 * (s.to - s.from)
// Where the start was when somebody asked about it
let first = {}
const tasks = [
  // New ends can leave x on the far side of the pole, so x moves with them.
  {
    ...rescue,
    solve: (s) => {
      const ends = rescue.solve(s)
      return { ...ends, ...pick(ends) }
    },
  },
  {
    when: (s) => {
      if (problem(s)) return false
      const g = soFar(s),
        x = best(s, g)
      return x > s.from + 0.05 * (s.to - s.from) && x < s.to - 0.05 * (s.to - s.from)
    },
    says: () => 'Drag x to the place where g is highest. What does f do there?',
    done: (s) =>
      near(s, best(s, soFar(s))) && 'f crosses the axis on its way down. From there on, it takes area away.',
    solve: (s) => ({ x: +best(s, soFar(s)).toFixed(2) }),
  },
  {
    when: (s) => !problem(s) && !near({ ...s, x: s.from + 0.19 * (s.to - s.from) }, best(s, known(s).f)),
    says: () => 'Where does g climb the fastest? Look at both graphs.',
    done: (s) =>
      near(s, best(s, known(s).f)) &&
      'Where f is highest. The height of f is the slope of g, and that is the Fundamental Theorem.',
    solve: (s) => ({ x: +best(s, known(s).f).toFixed(2) }),
  },
  {
    when: (s) => !problem(s),
    says: () =>
      'Turn on Other starts and move the start of the area. What changes, the shape of g or its height?',
    start: () => (first = {}),
    done: (s) => {
      if (first.text !== s.text) first = { text: s.text, from: s.from }
      return (
        s.family &&
        s.from !== first.from &&
        'Only its height. That is the + C: every one of these curves has the slope f.'
      )
    },
    solve: (s) => ({ family: true, from: +(s.from + 0.2 * (s.to - s.from)).toFixed(1), own: true }),
  },
  {
    when: (s) => !problem(s) && !stuck(s, s.from - room(s) * 0.9),
    says: () => 'What happens to the area when x is to the left of the start?',
    done: (s) =>
      s.x < s.from - 0.3 * room(s) &&
      !stuck(s, s.x) &&
      'It counts with the opposite sign. If you swap the two ends of an integral, you swap its sign.',
    solve: (s) => ({ x: +(s.from - 0.8 * room(s)).toFixed(2) }),
  },
  {
    first: true,
    when: (s) => !problem(s) && !formula(s),
    says: () => 'Play the film. This page finds no formula F. Is there an area anyway?',
    done: (s) =>
      s.t === plan(s).end &&
      `Yes: ${small(areaOf(s).value)}. Adding up works wherever the area exists, even without a formula F. A formula for F is a lucky case.`,
    solve: (s) => ({ t: plan(s).end }),
  },
]

export function soFarCode(s) {
  const issue = problem(s),
    // To the left of the start, there may be no area.
    at = issue || (!stuck(s, s.x) && real(soFar(s)(s.x))) ? s.x : s.to,
    whole = 'print("F(end) - F(start) =", sp.N(F.subs(x, end) - F.subs(x, start)))'
  return `${pythonStart(s, !issue)}
start, end = ${pythonNumber(s.from)}, ${pythonNumber(s.to)}

${
  issue
    ? `print("${issue}")`
    : `${pythonArea(s)}

# g is the area from the start up to "at".
at = ${pythonFloat(at)}
print("g(at) =", area(start, at))

# One more thin strip there is as tall as f. So the slope of g is the height of f.
tiny = 0.0001
print("Slope of g:  ", area(at - tiny, at + tiny) / (2 * tiny))
print("Height of f: ", float(height(at)))

# A function whose slope is f gives the whole area at once.
F = ${pythonF(s)}
print("F(x) =", F)
${formula(s) ? whole : `if F.has(sp.Integral):\n    print("SymPy knows no formula for F either.")\nelse:\n    ${whole}`}
print("Added up:          ", area(start, end))`
}`
}
