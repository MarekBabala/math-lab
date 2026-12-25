// Functions, first part. g(x) = a·f(b(x − c)) + d moves and stretches the graph of f. A point (p, f(p))
// of f lands on (p ÷ b + c, a·f(p) + d): x is divided by b and c is added, y is multiplied by a and d is
// added. That is why x − 3 moves the graph to the right, and why b = 2 makes it narrower.
import {
  ink,
  marks,
  words,
  tints,
  purple,
  clamp,
  ease,
  narrow,
  calm,
  ctx,
  W,
  H,
  view,
  margins,
  sheet,
  at,
  line,
  path,
  disc,
  text,
  handle,
  guard,
  holding,
  repaint,
} from './paper.js'
import { $, show, layer, formulaBox, facts, put } from './lesson.js'
import { moved, tidy as expand, read, write } from './functions.mjs'
import { area, slopeAt, trace, zeros } from './numeric.mjs'
import { move as guesses, plain, bracket } from './guesses.mjs'
import { program } from './movecode.js'
import {
  start as shared,
  known,
  now,
  settled,
  playing,
  graph,
  under,
  fill,
  drawn,
  dial,
  bindDial,
  bindLayer,
  begin,
  touch,
  nice as shown,
  small,
  equals,
  fly,
  label,
  paper,
} from './calculus.js'

const { abs, min, max, sign, round, floor, ceil, PI } = Math,
  real = Number.isFinite,
  keys = ['tb', 'tc', 'ta', 'td'],
  ghost = '#9582ffb8',
  mint = '#00705f'
let grips,
  // The room that the card of the film takes from the paper, and when it was last drawn
  lap = 0,
  lapTime = 0,
  lapFrame

// The four numbers of a·f(b(x − c)) + d. At the start, g is f. `ask` says that the paper waits for a
// guess, and which question that is, so that the film plays the change that the question is about.
const same = { ta: 1, tb: 1, tc: 0, td: 0 },
  fresh = { ...same, ask: 'guess', target: null }
export const start = {
  ...shared,
  ...fresh,
  text: 'x³ − 3x',
  ghost: true,
  dots: true,
  tangent: false,
  region: false,
  // The counter that draws the dotted curve of the game
  seed: 0,
}
// Calculus names π/2 and the like. Here 1/3 and 2/3 have names as well: b = 1/3 is f(x/3), and 0.3333 is not.
export const nice = (n, digits) => {
  for (const q of [3, 6]) {
    const top = round(n * q)
    if (abs(n * q - top) < 1e-9 && [2, 3].every((r) => q % r || top % r))
      return `${top < 0 ? '−' : ''}${abs(top)}/${q}`
  }
  return shown(n, digits)
}
const numbers = (s) => ({ ta: s.ta, tb: s.tb, tc: s.tc, td: s.td }),
  isNumbers = (a, b) => keys.every((k) => abs(a[k] - b[k]) < 1e-9),
  // The function g for four numbers
  gOf = (f, n) => (x) => n.ta * f((x - n.tc) * n.tb) + n.td

// ── The points of f ─────────────────────────────────────────────────────────
// Up to five points of f to follow: where it crosses the x-axis, where it turns, and round places if
// that is not enough. The orange handle `A` follows the one that is closest to x = 0, and `B` follows
// the one nearest to x = 1 that has a height of its own.
let kept = {}
export function marksOf(s) {
  const { id, f, slope } = known(s)
  if (kept.id === id) return kept
  const turning = zeros(slope, -4, 4).filter((x) => slopeAt(f, x).kind === 'smooth'),
    found = [...turning, ...zeros(f, -4, 4)]
      // A zero that is an inch from a round place is that place: a computer cannot tell 0 from 10⁻⁸.
      .map((x) => (abs(x - round(x * 1e4) / 1e4) < 1e-6 ? round(x * 1e4) / 1e4 + 0 : x))
      .sort((a, b) => abs(a) - abs(b)),
    chosen = []
  for (const x of [...found, 0, 1, -1, 2, -2, 3, -3, 4, -4, 0.5, -0.5, 6, -6, 8, 12])
    if (chosen.length < 5 && real(f(x)) && chosen.every((y) => abs(x - y) > 1e-6)) chosen.push(x)
  const list = chosen.sort((a, b) => a - b).map((x) => [x, f(x)]),
    A = list.toSorted((a, b) => abs(a[0]) - abs(b[0]) || b[0] - a[0])[0],
    B = list
      .filter((p) => p !== A && abs(p[1]) > 1e-9 && abs(p[1] - A[1]) > 1e-9)
      .sort((p, q) => abs(p[0] - 1) - abs(q[0] - 1) || q[0] - p[0])[0]
  // At a turning point the slope is 0, however close a computer can come to it.
  return (kept = { id, list, A, B, flat: !!A && turning.some((x) => abs(x - A[0]) < 1e-5) })
}
// Four places for a label next to a point: above on the right, above on the left, and below
const around = ([x, y], far = 24) =>
  [-1, 1].flatMap((down) => [1, -1].map((way) => [x + way * far, y + down * far, way > 0 ? 'left' : 'right']))
// Where a point lands, and where it is after the stage of b, of c and of a. The film moves it from
// stage to stage.
const image = (n, [p, q]) => [p * n.mx + n.tc, n.ta * q + n.td],
  after = (n, [p, q]) => [[p * n.mx, q], [p * n.mx + n.tc, q], [p * n.mx + n.tc, n.ta * q], image(n, [p, q])]

// ── The film ────────────────────────────────────────────────────────────────
// First the points of f show up. Then every number that is not at its start moves, one after the
// other: x ÷ b, x + c, a · y and y + d. A number that does nothing is left out. With Slope or Area
// on, the film ends with how they change.
const intro = 1.2,
  gap = 2.3,
  tail = 2.4,
  questions = {
    guess: (s) =>
      guesses[s.text] ??
      (marksOf(s).A && apart(s, { tc: -2 }, { tc: 2 }, { td: 2 }, { td: -2 }) && plain(marksOf(s).A, say)),
    bracket: (s) =>
      marksOf(s).A?.[0] === 0 &&
      apart(s, { tb: 2, tc: 3 }, { tb: 2, tc: -3 }, { tb: 2, tc: 6 }, { tb: 2, tc: 12 }) &&
      bracket(marksOf(s).A, say),
  },
  // What the film moves toward: the four numbers, or the change that a question asks about
  goal = (s) => ({ ...numbers(s), ...(s.ask && questions[s.ask](s)?.ask) })
function plan(s) {
  const g = goal(s),
    stages = keys.filter((k) => g[k] !== same[k]),
    calc = (s.tangent || s.region) && (g.ta !== 1 || g.tb !== 1),
    end = intro + gap * stages.length + (calc ? tail : 0)
  return { g, stages, calc, end: stages.length || calc ? +end.toFixed(2) : 0 }
}
// The numbers at this moment. A negative b passes through 0 on its way (x ÷ b is 0 there), so the graph
// really turns over. At rest, g is what the dials say, or still f while a guess is open.
export function look(s) {
  const { g, stages } = plan(s),
    first = (k) => intro + gap * stages.indexOf(k),
    back = s.ask ? 0 : 1 - ease(s.t, 0, 0.9),
    phase = (k) => (stages.includes(k) ? max(ease(s.t, first(k), first(k) + 2), back) : 1),
    mx = 1 + (1 / g.tb - 1) * phase('tb')
  return {
    first,
    n: {
      ta: 1 + (g.ta - 1) * phase('ta'),
      mx,
      tb: clamp(-1e3, 1 / mx, 1e3),
      tc: g.tc * phase('tc'),
      td: g.td * phase('td'),
    },
  }
}
const stops = (s) => {
    const { stages, calc, end } = plan(s),
      all = [intro, ...stages.map((_, i) => intro + gap * i + 2.05)]
    // Without a calculation at the end, the last stage ends the film.
    return calc ? [...all, end] : [...all.slice(0, -1), end]
  },
  film = (s) => ({ name: s.ask ? 'Move it' : 'Move and stretch', end: plan(s).end }),
  // A hand takes over what the picture shows at this moment.
  adopt = (s, change) => {
    // Another function while a question shows its film: the question starts again from f, and not from
    // what the film shows halfway.
    if (s.ask && change && 'text' in change) return { ...same, ask: s.ask }
    const { n } = look(s),
      three = (v) => +v.toPrecision(3)
    return { ta: three(n.ta), tb: three(clamp(-4, n.tb, 4)), tc: three(n.tc), td: three(n.td), ask: false }
  },
  rested = (s) => !s.t || s.t >= plan(s).end

// ── Words ───────────────────────────────────────────────────────────────────
// A number in front of something: 1 and −1 need no digit, and π/2 needs brackets.
const coef = (n, d) => (n === 1 ? '' : n === -1 ? '−' : nice(n, d).replace(/^(.*\/.*)$/, '($1)')),
  plus = (n, d) => (n ? ` ${n < 0 ? '−' : '+'} ${nice(abs(n), d)}` : ''),
  pair = ([x, y], d) => `(${nice(x, d)}, ${nice(y, d)})`,
  // For the answers of a guess
  say = { pair, nice, is: (n) => equals([n]) }
// g(x) = a f(b(x − c)) + d with the numbers in it. The letter f stays a letter.
export function formula({ ta, tb, tc, td }, d) {
  const x = `x${plus(-tc, d)}`
  return `${coef(ta, d)}f(${tb === 1 ? x : tc ? `${coef(tb, d)}(${x})` : coef(tb, d) + x})${plus(td, d)}`
}
// With the real f in it, if that is short. And for Calculus, the shortest way to write the same.
const built = (s, n, d) => {
    const all = moved(known(s).tree, ...[n.ta, n.tb, n.tc, n.td].map((v) => read(nice(v, d)).tree))
    return { raw: write(all), short: write(expand(all)) }
  },
  // The form depends on f only, so that it does not change under a hand: the real f is put in when it
  // is short, even with a number in every place.
  symbol = (s, n, d) =>
    built(s, { ta: 2, tb: 2, tc: 2, td: 2 }, 4).raw.length <= 26 ? built(s, n, d).raw : formula(n, d),
  // After ÷, a fraction or a negative number needs brackets: p ÷ (π/2) is not (p ÷ π) ÷ 2.
  wrap = (text) => (/[−/]/.test(text) ? `(${text})` : text),
  // Where a point lands, in words
  lands = ({ ta, tb, tc, td }) =>
    `(${tb === 1 ? 'p' : `p ÷ ${wrap(nice(tb))}`}${plus(tc)}, ${coef(ta)}f(p)${plus(td)})`,
  tall = (n) => (n === 2 ? 'twice as tall' : n === 0.5 ? 'half as tall' : `${nice(n)} times as tall`),
  stageWords = {
    tb: ({ tb }) =>
      `Divide every x by b. Here b = ${nice(tb)}${
        abs(tb) === 1
          ? ', so the graph is flipped over the y-axis'
          : `: ${abs(tb) < 1 ? 'stretched away from' : 'squeezed toward'} the y-axis${tb < 0 ? ', and flipped over it' : ''}`
      }.`,
    tc: ({ tc }) =>
      `Add c to every x. Here c = ${nice(tc)}, so the graph slides ${nice(abs(tc))} to the ${tc < 0 ? 'left' : 'right'}.`,
    ta: ({ ta }) =>
      `Multiply every y by a. Here a = ${nice(ta)}${
        !ta
          ? ', so every height becomes 0'
          : abs(ta) === 1
            ? ', so the graph is flipped over the x-axis'
            : `: ${tall(abs(ta))}${ta < 0 ? ', and flipped over the x-axis' : ''}`
      }.`,
    td: ({ td }) =>
      `Add d to every y. Here d = ${nice(td)}, so the graph moves ${nice(abs(td))} ${td < 0 ? 'down' : 'up'}.`,
  }
// What slopes and areas do: they are multiplied by a·b and by a ÷ |b|.
function times(s, { ta, tb }) {
  const [slope, area] = [ta * tb, ta / abs(tb)].map((n) => nice(n))
  return s.tangent && s.region
    ? `Slopes × a·b = ${slope}. Areas × a ÷ |b| = ${area}.`
    : s.tangent
      ? `Slopes are multiplied by a·b = ${slope}.`
      : `Areas are multiplied by a ÷ |b| = ${area}.`
}
function caption(s) {
  const { t } = s,
    { g, stages, end } = plan(s)
  if (!t || t >= end)
    return s.tangent || s.region
      ? times(s, g)
      : isNumbers(g, same)
        ? 'Nothing has moved yet: g is f.'
        : s.ask && !t
          ? 'Nothing has moved yet. Guess first, then watch.'
          : `Each point (p, f(p)) lands on ${lands(g)}`
  if (t <= intro + 0.05) return 'Points of f. Watch where each one goes.'
  if (t >= intro + gap * stages.length) return times(s, g)
  return stageWords[stages.findLast((k) => t > intro + gap * stages.indexOf(k) + 0.05)](g)
}

// ── The panel ───────────────────────────────────────────────────────────────
export const examples =
  'x² · x³ − 3x · |x| · √x · 1/x · sin(x) · e^x · ln(x) · e^(−x²) · x⁴ − 2x² · √(4 − x²) · cos(x)'
    .split(' · ')
    .map((text) => ({ name: text.replace('e^x', 'eˣ'), text }))
// a, b, c and d are the numbers of the move, so the function can only have x.
const check = (text) =>
  (/d/i.test(text) || read(text).used.length) && 'Here a, b, c and d belong to the move. Type f with x only.'
export function openMove(s) {
  lap = 0
  begin(s, {
    example: { text: start.text, ...fresh },
    examples: { move: ['Functions', examples] },
    look: () => ({
      tools:
        layer('ghost', 'Ghost of f', ghost, s.ghost) +
        layer('dots', 'Points', purple, s.dots) +
        layer('tangent', 'Slope', marks[0], s.tangent) +
        layer('region', 'Area', marks[2], s.region),
      tip: 'Drag the orange points',
      picture:
        'The graph of f as a pale dashed curve, and the graph of g, which is f moved and stretched, as a solid purple curve. Points of f and the places where they land are marked. Two orange points move g.',
      insight,
    }),
    panel: () => `<div id="numbers"></div><button class="tool" id="to-calculus">Open g in Calculus</button>
      <div class="params moves">${dial('ta', 'a · taller', -4, 4, 0.25, 0)}${dial('tb', 'b · narrower', -4, 4, 0.25, 1)}${dial('tc', 'c · right', -6, 6, 0.25, 1)}${dial('td', 'd · up', -6, 6, 0.25, 0)}</div>`,
    bind,
    film,
    stops,
    update,
    adopt,
    check,
    // A guess starts from a clean sheet.
    reveal: (s, task) => Object.assign(s, fresh, { ask: task.key }),
    pick: () => fresh,
    fresh,
    tasks,
  })
}
const take = (s, change) => touch(s, { ...change, ask: false, own: true }),
  snap = (v) => round(v * 4) / 4
function bind(s) {
  for (const [id, most] of Object.entries({ ta: 4, tb: 4, tc: 6, td: 6 }))
    bindDial(
      s,
      id,
      () => look(s).n[id],
      (v) => {
        if (id === 'tb' && abs(v) < 0.05)
          return 'b must be at least 0.05 away from 0: b = 0 would squash the graph onto one height.'
        take(s, { [id]: v })
      },
      // The slider has a 0 on its way, and b cannot be there.
      {
        text: (v) => nice(v, playing() ? 2 : 4),
        most,
        back: (v) => (id === 'tb' && !v ? 0.25 * (s.tb < 0 ? -1 : 1) : v),
      },
    )
  for (const id of ['ghost', 'dots', 'tangent', 'region']) bindLayer(s, id)
  // Calculus starts at x = 1, where g can have no slope, or no value. So it starts where a point of f
  // lands, if g has a slope there.
  $('#to-calculus').onclick = () => {
    const { n } = look(s),
      { list, A } = marksOf(s),
      g = gOf(known(s).f, n),
      x0 = [A, ...list]
        .map((p) => p && image(n, p)[0])
        .find((x) => abs(x) <= 3 && slopeAt(g, x).kind === 'smooth')
    document.dispatchEvent(
      new CustomEvent('open-with', {
        detail: {
          to: 'calculus',
          change: { text: built(s, n, 4).short, own: true, ...(x0 !== undefined && { x0 }) },
        },
      }),
    )
  }
  // The point of c and d, and the point of b and a. Both keep their steps of a quarter, and 1 with Shift.
  const shift = (x, y) => {
      const { n } = look(s)
      take(s, {
        tc: clamp(-6, snap(x - marksOf(s).A[0] * n.mx), 6),
        td: clamp(-6, snap(y - n.ta * marksOf(s).A[1]), 6),
      })
    },
    stretch = (x, y) => {
      const { n } = look(s),
        [p, q] = marksOf(s).B,
        b = p / (x - n.tc || 1e-9)
      take(s, {
        tb: clamp(-4, abs(snap(b)) < 0.25 ? 0.25 * (sign(b) || 1) : snap(b), 4),
        ta: clamp(-4, snap((y - n.td) / q), 4),
      })
    },
    // An arrow key changes one number by a step, and the point goes the way that the arrow points.
    arrows = (i) => (e) => {
      const way = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key]
      if (!way) return
      e.preventDefault()
      const k = e.shiftKey ? 1 : 0.25,
        { n } = look(s),
        [p, q] = marksOf(s).B ?? [],
        // Making b smaller moves a point on the right farther to the right. Across 0, b jumps over it.
        b = n.tb - way[0] * sign(p) * k
      if (!i)
        take(s, { tc: clamp(-6, snap(n.tc + way[0] * k), 6), td: clamp(-6, snap(n.td + way[1] * k), 6) })
      else
        take(s, {
          tb: clamp(-4, abs(b) < 0.2 ? (way[0] * sign(p) > 0 ? -0.25 : 0.25) : snap(b), 4),
          ta: clamp(-4, snap(n.ta + way[1] * sign(q) * k), 4),
        })
    }
  grips = [
    handle('Point that moves c and d', marks[0], shift, 0.25),
    handle('Point that moves b and a', marks[0], stretch, 0.25),
  ]
  grips.forEach((grip, i) => (grip.button.onkeydown = arrows(i)))
}
function update(s) {
  const { n } = look(s),
    { list, A, B } = marksOf(s),
    d = playing() ? 2 : 4,
    head = symbol(s, n, d),
    state = list.length ? caption(s) : 'f has no heights to move. Type another function.'
  put(
    '#numbers',
    formulaBox(`g(x) = ${head}`, head.length + 7) +
      (A
        ? facts(...[A, B].filter(Boolean).map((p) => [`${pair(p, d)} lands on`, pair(image(n, p), d)]))
        : ''),
  )
  return {
    state,
    warn: !list.length,
    tip: state.length > 54 ? '' : 'Drag the orange points',
    code: moveCode(s),
  }
}

// ── The drawing ─────────────────────────────────────────────────────────────
// The paper shows the points of f and where they land, under g and under the dotted curve, with room
// around them. Its edges are round numbers, so that the paper stays calm while a number changes.
function frame(s, g, target) {
  const { list } = marksOf(s),
    moves = [g, target].filter(Boolean).map((m) => ({ ...m, mx: 1 / m.tb })),
    // The origin is always on the paper, so that people see how far g has gone.
    spread = (i, least) => {
      const v = list.flatMap((p) => moves.flatMap((n) => [p, ...after(n, p)]).map((q) => q[i])),
        [low, high] = [min(0, ...v), max(0, ...v)],
        size = max(high - low, least),
        unit = [0.25, 0.5, 1, 2, 5, 10, 20, 50, 100].find((u) => u >= size / 8) ?? 1000,
        [from, to] = [(low + high - size) / 2 - 0.22 * size, (low + high + size) / 2 + 0.22 * size]
      return [floor(from / unit) * unit, ceil(to / unit) * unit]
    }
  return [spread(0, 4), spread(1, 3)]
}
// Where x ÷ b is almost 0, the curve is a thin sliver that turns over, and only its points can show it.
function curve(f, n, color = purple, width = 3.5) {
  if (abs(n.mx) >= 0.12) return graph(gOf(f, n), color, width)
  const chains = [[]]
  for (let p = -60; p <= 60; p += 0.2) {
    const y = f(p)
    if (real(y)) chains.at(-1).push(at(p * n.mx + n.tc, n.ta * y + n.td))
    else chains.push([])
  }
  for (const points of chains) if (points.length > 1) path(points, color, width)
}
// The card of the film takes room from the paper. A hand that holds a handle must not feel the paper
// move under it, so the room stays while the handle is held, and goes away smoothly afterwards.
function rooming(t) {
  const goal = t && !calm.matches ? ease(t, 0, 0.5) : +!!t,
    now = performance.now()
  if (!holding()) lap = calm.matches || goal >= lap ? goal : max(goal, lap - min(now - lapTime, 32) / 400)
  lapTime = now
  cancelAnimationFrame(lapFrame)
  if (lap > goal && !holding()) lapFrame = requestAnimationFrame(repaint)
  return lap
}
export function drawMove(s) {
  const f = now(s),
    { n, first } = look(s),
    { g, end, calc, stages } = plan(s),
    { t } = s,
    { list, A, B } = marksOf(s),
    room = rooming(t),
    won = !!s.target && covers(s, s.target)
  sheet(...frame(s, s.ask && !t ? same : g, s.target), {
    names: ['x', 'y'],
    end: W - (narrow() ? 0 : 190 * room),
    room: { ...margins, top: margins.top + (narrow() ? 100 * room : 0) },
  })
  // Numbers on the axes step aside for the dashes and circles that follow.
  guard()
  const there = drawn() && settled()
  // The moved axes: g sits on them as f sits on the real ones.
  if (s.dots && there) {
    if (n.tc) line([view.sx(n.tc), 0], [view.sx(n.tc), H], marks[1], 1.4, { dash: [2, 7] })
    if (n.td) line([0, view.sy(n.td)], [W, view.sy(n.td)], marks[0], 1.4, { dash: [2, 7] })
  }
  if (s.target) graph(gOf(f, s.target), won ? mint : ink, 4.5, { dash: [0.01, 9], bare: true })
  if (s.ghost) graph(f, ghost, 2.4, { dash: [7, 6], bare: true })
  // A hit makes g glow.
  if (won) curve(f, n, mint + '40', 14)
  const strong = !t || !calc ? 1 : ease(t, end - tail, end - tail + 1),
    notes = s.tangent || s.region ? slopes(s, f, n, strong) : []
  curve(f, n)
  if (!there) return grips.forEach((grip) => grip(null))
  if (s.dots)
    list.forEach((p, i) => {
      // At the start of the film, the points show up one after the other.
      const pop = t ? ease(t, 0.15 * i, 0.15 * i + 0.4) : 1
      if (!pop) return
      // The way that a point goes: first across, then up or down
      if (t || p === A || p === B) {
        const [, across, , up] = after(n, p).map((q) => at(...q)),
          from = at(...p)
        line(from, [across[0], from[1]], marks[1], 1.6, { dash: [3, 5] })
        line([across[0], from[1]], up, marks[0], 1.6, { dash: [3, 5] })
      }
      disc(at(...p), 5 * pop, '#fff', ghost, 2.2)
      disc(at(...image(n, p)), 6 * pop, purple, '#fff', 2.5)
    })
  // Both handles take their places first, so that no label lies under one of them.
  const spots = [A, B].map((p, i) => {
    const q = p && !playing() && at(...image(n, p))
    grips[i](q || null)
    return q && [q, p]
  })
  for (const [q, p] of spots.filter(Boolean)) label(pair(image(n, p), 2), words[0], around(q))
  ctx.save()
  ctx.globalAlpha *= strong
  for (const [word, color, point] of notes) label(word, color, around(point, 20))
  ctx.restore()
  if (t) ledger(s, n, first, { g, stages, list })
}
// The numbers of every point, in a card that stays while the film runs. On a phone it lies above the
// drawing instead of beside it.
function ledger(s, n, first, { g, stages, list }) {
  const { t } = s,
    wide = !narrow(),
    // The calculation of x and the calculation of y, with only the numbers that move
    has = (...ks) => ks.filter((k) => stages.includes(k)).map((k) => ({ k })),
    [across, up] = [
      [{ text: 'x' }, ...has('tb', 'tc')],
      [...has('ta'), { text: 'y' }, ...has('td')],
    ],
    sums = [across, up].filter((sum) => sum.length > 1),
    rows = wide ? sums : [sums.flatMap((sum, i) => (i ? [{ text: '  ' }, ...sum] : sum))],
    [left, top, size] = wide ? [W - 192, margins.top + 8, 180] : [8, margins.top + 2, W - 16],
    head = 12 + 24 * rows.length,
    high = wide ? head + 12 + list.length * 26 : head + 50,
    // A number flies in from its dial when its stage begins.
    from = wide ? [W + 24, H * 0.62] : [W / 2, H + 24],
    operator = { tb: ' ÷ ', tc: g.tc < 0 ? ' − ' : ' + ', td: g.td < 0 ? ' − ' : ' + ', ta: '' },
    // What stands for a number: its letter, or the number that has taken its place
    number = (k) => {
      const value = nice(k === 'tc' || k === 'td' ? abs(g[k]) : g[k], 2)
      return k === 'tb' ? wrap(value) : value
    }
  ctx.save()
  ctx.globalAlpha *= ease(t, 0, 0.4)
  paper(left + 14, top + high / 2, size - 28, high)
  ctx.font = '720 16px DM, Greek, sans-serif'
  rows.forEach((row, r) => {
    const parts = row.map(({ k, text: word }) => {
        const landed = t >= first(k) + 0.7
        return word
          ? { label: word, color: ink }
          : {
              k,
              label: operator[k] + (landed ? number(k) : k[1]) + (k === 'ta' ? ' · ' : ''),
              color: landed ? words['tb tc'.includes(k) ? 1 : 0] : '#8a8aa0',
            }
      }),
      total = parts.reduce((all, { label: word }) => all + ctx.measureText(word).width, 0),
      y = top + 18 + 24 * r
    let x = left + (size - total) / 2
    for (const { k, label: word, color } of parts) {
      const across = ctx.measureText(word).width
      text(word, x, y, { size: 16, color, align: 'left' })
      if (k) fly(nice(abs(g[k]), 2), from, [x + across / 2, y], (t - first(k)) / 0.75, color)
      x += across
    }
  })
  // One row for every point: x on the left in teal, y in orange
  list.forEach((p, i) =>
    image(n, p).forEach((value, which) => {
      const [bx, by, w] = wide
        ? [left + 14 + which * 84, top + head + 14 + i * 26, 74]
        : [left + ((i + 0.5) * size) / list.length - 31, top + head + 8 + which * 24, 62]
      ctx.beginPath()
      ctx.roundRect(bx, by - 10, w, 21, 6)
      ctx.fillStyle = tints[which ? 0 : 1]
      ctx.fill()
      text(show(value, 2), bx + w - 8, by + 1, { size: 14, color: words[which ? 0 : 1], align: 'right' })
    }),
  )
  ctx.restore()
}
// The area is from the orange point to the next point of f on its right, or else on its left.
const reach = (s) => {
  const { A, list } = marksOf(s),
    end = A && (list.find(([x]) => x > A[0] + 1e-6) ?? list.findLast(([x]) => x < A[0] - 1e-6))
  return end && [A[0], end[0]].sort((a, b) => a - b)
}
// The slope of f at the orange point and the area to the next point, and what they become. The slope
// is multiplied by a·b, and the area by a ÷ |b|. The result is the notes that belong on the paper, which
// come last, above everything else.
function slopes(s, f, n, strong) {
  const notes = [],
    { A, flat } = marksOf(s),
    m = A && slopeAt(f, A[0]),
    run = flat ? 0 : m?.slope,
    g = gOf(f, n)
  if (!strong) return notes
  ctx.save()
  ctx.globalAlpha *= strong
  if (s.tangent && m?.kind === 'smooth')
    // A short ruler on the tangent, at both points, that is long enough to see where it is going
    for (const [slope, point, color, dash] of [
      [run, A, marks[0] + '88', [8, 6]],
      [(n.ta / n.mx) * run, image(n, A), marks[0], []],
    ]) {
      const [x, y] = at(...point),
        turn = Math.atan2(slope * view.scale[1], view.scale[0]),
        [dx, dy] = [95 * Math.cos(turn), 95 * Math.sin(turn)]
      line([x - dx, y + dy], [x + dx, y - dy], color, 3, { dash })
      notes.push([`slope ${nice(slope, 3)}`, words[0], [x + dx, y - dy]])
    }
  const [lo, hi] = (s.region && reach(s)) || [],
    size = lo !== undefined && area(f, lo, hi)
  if (size && 'value' in size) {
    const ends = [lo, hi].map((x) => x * n.mx + n.tc).sort((a, b) => a - b),
      pieces = trace(g, ...ends, 2 / view.scale[0], H / view.scale[1]).chains.map((points) => [
        at(points[0][0], n.td),
        ...points.map(([x, y]) => at(x, y)),
        at(points.at(-1)[0], n.td),
      ]),
      [mid, MID] = [(lo + hi) / 2, (ends[0] + ends[1]) / 2]
    fill(under(f, lo, hi), { edge: '#d9d1ff', strong: 0.55 })
    fill(pieces, { edge: marks[2], base: n.td })
    notes.push([small(size.value, 3), words[2], at(mid, f(mid) / 2)])
    notes.push([small(size.value * n.ta * abs(n.mx), 3), words[2], at(MID, (g(MID) + n.td) / 2)])
  }
  ctx.restore()
  return notes
}

// ── Questions ───────────────────────────────────────────────────────────────
const at0 = (s, x, y) => abs(known(s).f(x) - y) < 1e-9,
  // The first answer must draw another graph than every other answer. For a line of slope 1, a constant or a
  // wave that comes round again, two answers can be the same graph, and then there is no right one.
  apart = (s, right, ...wrong) => {
    const [yes, ...others] = [right, ...wrong].map((n) => gOf(known(s).f, { ...same, ...n })),
      differ = (p, q) => real(p) !== real(q) || abs(p - q) > 1e-9 * (1 + abs(p))
    return others.every((g) => [-2.7, -1.4, -0.6, 0.3, 1.2, 2.2, 3.1].some((x) => differ(yes(x), g(x))))
  },
  // The function is x², sin(x) or cos(x), however it is typed
  isSquare = (s) => [2, -1, 0.5].every((x) => at0(s, x, x * x)),
  isWave = (s) => [Math.sin, Math.cos].some((w) => [0.3, 1, 2.5].every((x) => at0(s, x, w(x)))),
  gtext = (s) => `g(x) = ${symbol(s, look(s).n, 4)}`
// g covers a curve when the biggest gap between them, at 41 places of the paper, is less than a hundredth
// of the height of the paper. A curve with no height at all is nothing to cover.
function covers(s, aim) {
  const { f } = known(s),
    [[left, right], [low, high]] = frame(s, aim),
    [u, v] = [look(s).n, aim].map((m) => gOf(f, m))
  let worst = -1
  for (let i = 0; i <= 40; i++) {
    const x = left + ((right - left) * i) / 40,
      [p, q] = [u(x), v(x)]
    if (real(p) !== real(q)) return false
    if (real(p)) worst = max(worst, abs(p - q))
  }
  return worst >= 0 && worst < 0.01 * (high - low)
}
// A dotted curve that is not covered yet. It comes from a counter, so the same counter gives the same
// curve.
function aim(s) {
  const some = [-2, -1, -0.5, 0.5, 1, 2],
    whole = [-3, -2, -1, 0, 1, 2, 3]
  for (let seed = s.seed + 1; ; seed++) {
    const luck = (i) => Math.sin(seed * 127.1 + i * 311.7) * 43758.5453,
      pick = (list, i) => list[floor((luck(i) - floor(luck(i))) * list.length)],
      target = { ta: pick(some, 1), tb: pick(some, 2), tc: pick(whole, 3), td: pick(whole, 4) }
    if (seed > s.seed + 40 || (!isNumbers(target, same) && !covers(s, target))) return { seed, target }
  }
}
// The slope of f at the orange point, and whether there is an area to the next point
const slopeOf = (s) => {
    const m = marksOf(s).A && slopeAt(known(s).f, marksOf(s).A[0])
    return m?.kind === 'smooth' && abs(m.slope) > 0.01 && abs(m.slope) < 100 ? m.slope : null
  },
  areaOf = (s) => {
    const size = reach(s) && area(known(s).f, ...reach(s))
    return size && 'value' in size && abs(size.value) > 1e-6
  },
  // A point stays on one line: (−1, 2).
  tied = (chips) =>
    chips.map(([label, why, right]) => [
      label,
      why.replace(/\(([^(),]+), ([^(),]+)\)/g, '($1,\u00a0$2)'),
      right,
    ]),
  // The words and the answers of a question. A new function can take the question away while it is
  // open, and then the page asks the next one.
  answers = (key) => ({
    says: (s) => questions[key](s)?.says ?? '',
    chips: (s) => tied(questions[key](s)?.chips ?? []),
  }),
  // What a question does with the paper when it begins: a guess waits on f, the others on the dials.
  begins = (change) => (s) => Object.assign(s, { ask: false, target: null }, change?.(s)),
  // The dotted curve of the game. Every one is a new one.
  game = () => ({
    says: () => 'Cover the dotted curve with g. Drag the two orange points, or type the numbers.',
    start: begins(aim),
    done: (s) => !!s.target && rested(s) && covers(s, s.target) && `You covered it: ${gtext(s)}.`,
    solve: (s) => s.target,
  }),
  tasks = [
    {
      key: 'guess',
      first: true,
      when: (s) => !!questions.guess(s),
      ...answers('guess'),
      // Numbers that somebody has set stay on the paper until the guess.
      start: (s) => Object.assign(s, { ask: isNumbers(numbers(s), same) && 'guess', target: null }),
    },
    game(),
    {
      key: 'bracket',
      when: (s) => !!questions.bracket(s),
      ...answers('bracket'),
      start: (s) => Object.assign(s, { ask: 'bracket', target: null }),
    },
    game(),
    {
      when: isSquare,
      says: () => 'The dotted curve is 4x². Draw the same curve with b ≠ 1, and c and d at 0.',
      start: begins(() => ({ target: { ...same, ta: 4 } })),
      done: (s) =>
        rested(s) &&
        covers(s, { ...same, ta: 4 }) &&
        abs(look(s).n.tb - 1) > 0.2 &&
        '(2x)² = 4x². For x², squeezing by 2 looks the same as stretching by 4. Try the same with sin(x): it does not work.',
      solve: () => ({ ...same, tb: 2 }),
    },
    {
      when: isWave,
      says: () => 'Make a wave with amplitude 3, period 4 and midline y = −1. Which a, b and d?',
      start: begins(),
      done: (s) => {
        const { n } = look(s)
        return (
          rested(s) &&
          abs(abs(n.ta) - 3) < 0.05 &&
          abs((2 * PI) / abs(n.tb) - 4) < 0.05 &&
          abs(n.td + 1) < 0.05 &&
          `The amplitude is |a| = 3, the period is 2π ÷ |b| = 4 and the midline is y = d = −1: ${gtext(s)}.`
        )
      },
      solve: () => ({ ...same, ta: 3, tb: PI / 2, td: -1 }),
    },
    game(),
    {
      when: (s) => !!slopeOf(s),
      says: (s) =>
        `Turn on Slope. f has the slope ${nice(slopeOf(s), 3)} at ${pair(marksOf(s).A)}. Make g have ${nice(-slopeOf(s), 3)} where that point lands, using a and b.`,
      start: begins(),
      done: (s) => {
        const { n } = look(s),
          m = slopeOf(s)
        return (
          rested(s) &&
          abs(n.ta * n.tb * m + m) < 0.03 * abs(m) &&
          `Slopes are multiplied by a·b. Here a·b = ${nice(n.ta * n.tb, 3)}, so ${nice(m, 3)} became ${nice(n.ta * n.tb * m, 3)}.`
        )
      },
      solve: () => ({ ...same, ta: -1, tangent: true }),
    },
    {
      when: areaOf,
      says: () => 'Turn on Area. Make the area of g 3 times as large as the area of f, using a and b.',
      start: begins(),
      done: (s) => {
        const { n } = look(s)
        return (
          rested(s) &&
          abs(n.ta / abs(n.tb) - 3) < 0.05 &&
          `Areas are multiplied by a ÷ |b|. Here ${nice(n.ta, 3)} ÷ ${nice(abs(n.tb), 3)} = ${nice(n.ta / abs(n.tb), 3)}.`
        )
      },
      solve: () => ({ ...same, ta: 3, region: true }),
    },
  ]

// ── Python ──────────────────────────────────────────────────────────────────
export const moveCode = (s) =>
  program(s, {
    numbers: Object.values(numbers(s)),
    ...marksOf(s),
    smooth: marksOf(s).A && slopeAt(known(s).f, marksOf(s).A[0]).kind === 'smooth',
    ends: areaOf(s) && reach(s),
  })

const insight = `<h2>To move a graph, move its points</h2><p>A graph is a set of points, so to move it or stretch it, change its points. The function <span class="math">g(x) = a · f(b(x − c)) + d</span> does exactly that to every point of f. A point <span class="math">(p, f(p))</span> lands on <span class="math">(p ÷ b + c, a · f(p) + d)</span>. First x is divided by b, and c is added. Then y is multiplied by a, and d is added.</p><p>That is why <span class="math">f(x − 3)</span> moves the graph to the <strong>right</strong>. The new function g needs an input that is 3 larger to see the height that f sees. And it is why <span class="math">f(2x)</span> is <strong>narrower</strong>: g reaches every height of f at half the x. Only the numbers inside the brackets work backwards. The ones outside, a and d, do what they say.</p><p>The order matters. <span class="math">f(2x − 6)</span> is not the same as <span class="math">f(2x) − 6</span>, and <span class="math">2x − 6</span> is <span class="math">2(x − 3)</span>, so the graph moves 3, not 6. In the course, these changes have names: a and b are dilations, a negative a or b is a reflection, and c and d are translations.</p><p>With a minus sign, a point is flipped: a negative a turns the graph over the x-axis, and a negative b over the y-axis. For sin(x), |a| is the amplitude, 2π ÷ |b| is the period and d is the midline. Different numbers can draw the same curve: for x², a = 4 looks like b = 2.</p><p>If you know calculus: slopes are multiplied by a·b, because of the chain rule, and shifting changes nothing. Areas between the graph and its baseline are multiplied by a ÷ |b|. That is the idea behind u-substitution: with u = b(x − c), dx = du ÷ b.</p>`
