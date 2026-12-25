// Limits, first part. x comes closer and closer to a place, from both sides. What are the heights of
// the curve heading for? What happens at the place itself does not count.
import {
  marks,
  words,
  tints,
  clamp,
  ease,
  cover,
  narrow,
  W,
  H,
  view,
  margins,
  sheet,
  at,
  line,
  arrow,
  path,
  disc,
  dot,
  text,
  handle,
} from './paper.js'
import { $, layer, formulaBox, put } from './lesson.js'
import { limitAt, heightAt, reach } from './limits.mjs'
import { poles, trace } from './numeric.mjs'
import { holes, breaks, tame, glued } from './samples.mjs'
import { near } from './guesses.mjs'
import {
  known,
  now,
  settled,
  wide,
  middle,
  heights,
  span,
  graph,
  drawn,
  dial,
  bindDial,
  bindLayer,
  begin,
  touch,
  nice,
  small,
  settling,
  equals,
  slip,
  fly,
  closer,
  label,
  drawGuess,
  playing,
  pythonStart,
  pythonPlace,
} from './calculus.js'

const { abs, max, min, log10, PI } = Math,
  real = Number.isFinite,
  sides = [-1, 1]
let grips

export const start = {
  // The function, its constants and the place that x comes closer to
  text: '(x² − 1)/(x − 1)',
  a: 1,
  b: 1,
  c: 1,
  k: 1,
  x0: 1,
  // As long as nobody has changed the function, every part shows its own example.
  own: false,
  t: 0,
  // How far the two points are away from the place
  h: 1,
  boxes: true,
  // The visitor can give f another height at the place itself.
  point: false,
  y0: 3,
  // Rules: the second function, what to do with both of them, the n of fⁿ, and the side that x comes
  // from
  g: 'x + 1',
  rule: 'sum',
  power: 2,
  side: -1,
  // Second part: how far x is away from 0, the end that it walks to (−1 for x → −∞), the box beyond
  // x, and what the lower half of the paper shows (nothing, the terms or a race)
  far: 10,
  way: 1,
  beyond: true,
  lane: '',
  // Step by step: the place as somebody typed it, such as π/2 or ∞, and the side (−1 left, 1 right, 0
  // both). A place that is no number is `away` from where x0 was when it was typed.
  place: '',
  away: null,
  only: 0,
}

// ── What is there to know ───────────────────────────────────────────────────
// The limit of a function at a place
let limits = {}
export function limitIn({ id, own }, place) {
  const key = id + '|' + place
  if (Object.keys(limits).length > 40) limits = {}
  return (limits[key] ??= limitAt(own, place))
}
// The limit of f. While one curve turns into the next one, this is already the limit of the next one.
export const limitOf = (s, place = s.x0) => limitIn(known(s), place)
// The height at x. A computer has one for 1/0 as well, but there is none.
const heightOf = (s, x) => (settled() ? heightAt(known(s).own, x) : now(s)(x))
// The height at the place itself, or null
const valueOf = (s) => (s.point ? s.y0 : limitOf(s).value)
export const same = (a, b) => abs(a - b) < 1e-9 * (1 + abs(b))

// Everything that the film moves, at this moment. In three rounds, the two points come closer, and
// then the paper comes closer. At the end, the points arrive and the whole curve is back. `sure` is
// true as soon as people can see what the heights are heading for.
const stops = [0.1, 0.01, 0.001],
  end = 12
function look(s) {
  const { t } = s
  let { h } = s,
    deep = 0
  if (!t) return { h, deep, sure: h <= 0.01 }
  stops.forEach((stop, i) => {
    h *= min(1, stop / h) ** ease(t, 3 * i + 0.2, 3 * i + 1.3)
    deep += ease(t, 3 * i + 1.9, 3 * i + 2.9)
  })
  const there = ease(t, 9, 9.7)
  return {
    h: there === 1 ? 0 : +(h * (1 - there)).toPrecision(3),
    deep: deep - 3 * ease(t, 10.4, 11.7),
    sure: there === 1,
  }
}
const film = (s) => {
  const { left, right } = limitOf(s)
  return { name: 'Close in', end: left.kind === 'none' && right.kind === 'none' ? 0 : end }
}

// ── Words ───────────────────────────────────────────────────────────────────
export const endless = { up: '∞', down: '−∞' }
// The answer of one side, or of both together, in a few signs
export const brief = ({ kind, value, name }) =>
  kind === 'number'
    ? (equals([value]) === '≈' && name) || small(value)
    : (endless[kind] ?? { none: '—', wiggles: 'no limit' }[kind] ?? '?')
export const both = ({ limit, name }) =>
  limit === undefined ? '' : brief({ kind: 'number', value: limit, name })
// = 2, = 1/4 = 0.25, = 1/6 ≈ 0.1667, ≈ 0.8415
export function written({ value, name }) {
  const is = equals([value])
  return name && (is === '≈' || short(name)) ? `= ${name} ${is} ${small(value)}` : `${is} ${small(value)}`
}
// People write 1/4 for 0.25, but not 21/10 for 2.1.
const short = (name) => /\/[23468]$/.test(name)
export const exactly = ({ value, name }) =>
  name && short(name) ? name : brief({ kind: 'number', value, name })
// lim with x → 1 below it. `way` is there if x can only come from one side.
export const lim = (place, way) => {
  const sign = way ? `<sup>${way > 0 ? '+' : '−'}</sup>` : ''
  return `<span class="lim" role="math" aria-label="Limit for x to ${place}${way ? ` from the ${way > 0 ? 'right' : 'left'}` : ''}"><span>lim</span><span>x → ${place}${sign}</span></span>`
}
// What the two sides mean together
function verdict(s) {
  const found = limitOf(s),
    { kind, left, right, limit, way } = found,
    x = nice(s.x0),
    value = valueOf(s),
    L = both(found)
  if (['smooth', 'hole', 'apart'].includes(kind))
    return value === null
      ? `Both sides head for ${L}, although f(${x}) has no value`
      : same(value, limit)
        ? `The limit is the height that is there: f is continuous at ${x}`
        : `Both sides head for ${L}. It does not matter that f(${x}) is ${small(value)}`
  return {
    jump: `${brief(left)} from the left, but ${brief(right)} from the right: no limit`,
    up: 'The heights grow without end. No number is the limit',
    down: 'The heights fall without end. No number is the limit',
    split: `${brief(left)} from the left, but ${brief(right)} from the right: no limit`,
    wiggles: 'The heights never settle, so there is no limit',
    end: `f ends here. From the ${way > 0 ? 'right' : 'left'}, the heights head for ${L}`,
    none: `f has no heights next to x = ${x}`,
    unsure: 'These heights settle too slowly to say where they are heading',
  }[kind]
}
// The answer of both sides together, for the places where there is one
const isNumber = (s) => ['smooth', 'hole', 'apart', 'end'].includes(limitOf(s).kind)
function caption(s) {
  const { t } = s,
    { kind } = limitOf(s)
  if (t >= 9.7) return verdict(s)
  if (t < 2.9) return `Two points come closer to x = ${nice(s.x0)}. Watch their heights`
  if (isNumber(s)) return 'The closer they come, the less the heights change'
  return kind === 'jump'
    ? 'However close they come, the heights stay apart'
    : kind === 'wiggles'
      ? 'However close they come, the heights go up and down'
      : 'The closer they come, the farther the heights run away'
}

// ── The panel ───────────────────────────────────────────────────────────────
const rows = [1, ...stops],
  // Every example and every question starts far away again.
  fresh = { h: 1, point: false }
export function openNear(s) {
  begin(s, {
    example: { text: '(x² − 1)/(x − 1)', x0: 1 },
    examples: {
      holes: ['With a hole', holes],
      breaks: ['Without a limit', breaks],
      tame: ['With a limit', tame],
      glued: ['With sliders', glued],
    },
    look: () => ({
      tools: layer('boxes', 'Heights', marks[1], s.boxes) + layer('point', 'Move f(x₀)', marks[0], s.point),
      tip: '',
      picture:
        'The graph of f with labeled x- and y-axes. Two points on the curve come closer to a place on the x-axis from both sides, and their heights head for the limit.',
      insight:
        '<h2>Where are the heights heading?</h2><p>A <strong>limit</strong> answers one question: which height does the curve head for when x comes closer and closer to a place? It does not ask what happens at the place itself. That is why a hole is no problem. The fraction <span class="math">(x² − 1)/(x − 1)</span> has no value at 1, because 0 ÷ 0 says nothing. But everywhere else it is the same as <span class="math">x + 1</span>, so its heights head for 2.</p><p>Come from the left, and come from the right. Those are the two <strong>one-sided limits</strong>. If they are the same number L, people write <span class="math">lim<sub>x → 1</sub> f(x) = L</span>. If they are different, the curve has a <strong>jump</strong>, and there is no limit. If the heights grow without end, people write <span class="math">lim f(x) = ∞</span>. That only says how it fails, because ∞ is not a number. And <span class="math">sin(1/x)</span> never settles at 0 at all.</p><p>Close is not a feeling. Choose how close the heights have to be, such as 0.1 or 0.001. If there is always an h that makes both boxes that low, the limit is right. In college, this is the definition.</p><p>A function is <strong>continuous</strong> at a place if it has a height there, it has a limit there, and both are the same. Then you can find the limit by putting the number in. That is why limits only get interesting where something is missing.</p><p>This page finds limits by looking at many heights very close to the place, and it knows how far a computer can be off. SymPy, in the Python program, works with the formula instead.</p>',
    }),
    panel: () => `<div id="numbers"></div>
      <table class="limits"><thead><tr><th>h</th><th>From the left</th><th>From the right</th></tr></thead><tbody>${[...rows, '→ 0'].map((h) => `<tr data-h="${h}"${h === '→ 0' ? ' class="goal"' : ''}><td><button>${h}</button></td><td></td><td></td></tr>`).join('')}</tbody></table>
      <div class="params slim">${dial('x0', 'Place x₀', -3, 3, 0.1, 0)}${dial('h', 'Distance h', -6, 0, 0.05, 1)}</div>`,
    bind,
    film,
    update,
    adopt: (s) => ({ h: max(1e-3, +look(s).h.toPrecision(2)) }),
    pick: () => fresh,
    fresh,
    tasks,
  })
}
// Where the hand of a visitor should not miss: holes, jumps and poles on this paper
let special = {}
function places({ id, f }, from, to) {
  const key = [id, from].join('|')
  if (special.key === key) return special.list
  const { holes, jumps } = trace(f, from, to, 0.02, 100)
  return (special = { key, list: [...holes, ...jumps].map(([x]) => x).concat(poles(f, from, to)) }).list
}
export function snap(x, one, text, from, to) {
  const wave = (Math.round((x / PI) * 4) * PI) / 4
  return (
    places(one, from, to).find((place) => abs(place - x) < 0.07) ??
    (/sin|cos|tan|sec|csc|cot/.test(text) && abs(wave - x) < 0.06 ? wave : clamp(-1000, +x.toFixed(1), 1000))
  )
}
// The height for the point at the place. The limit pulls it a bit.
function snapUp(s, y) {
  const { limit } = limitOf(s),
    step = 10 ** Math.floor(log10(20 / view.scale[1]))
  return limit !== undefined && abs(view.sy(y) - view.sy(limit)) < 9
    ? limit
    : +(Math.round(y / step) * step).toPrecision(6)
}
function bind(s) {
  bindDial(
    s,
    'x0',
    () => s.x0,
    (x0) => touch(s, { x0 }),
    { text: nice },
  )
  bindDial(
    s,
    'h',
    () => look(s).h,
    (h) => {
      if (h <= 0) return 'h is a distance. Make it tiny, but not 0.'
      if (h < 1e-6) return 'Closer than 0.000001 is too close to see. Try 0.001.'
      if (h > 1) return 'Keep the distance between 0 and 1.'
      touch(s, { h })
    },
    {
      scale: (h) => log10(max(h, 1e-6)),
      back: (p) => +(10 ** p).toPrecision(2),
      text: (h) => small(h, 6),
    },
  )
  bindLayer(s, 'boxes')
  $('#point').onchange = (e) => {
    const { limit = 0 } = limitOf(s)
    // Somewhere above the limit, so that there is something to do
    touch(s, { point: e.target.checked, y0: snapUp(s, view.iy(view.sy(limit) - 74)) })
  }
  document.querySelectorAll('[data-h] button').forEach((button, i) => {
    const h = rows[i] ?? 0.001
    button.setAttribute('aria-label', i < rows.length ? 'Set the distance to ' + h : h + ', show the limit')
    button.onclick = () => touch(s, { h })
  })
  const step = () => max(s.h / 5, 0.002),
    pull = (x) => touch(s, { h: +clamp(1e-3, abs(x - s.x0), 1).toPrecision(2) })
  grips = {
    place: handle(
      'Place x₀',
      marks[0],
      (x) => touch(s, { x0: snap(x, known(s), s.text, middle(s) - wide, middle(s) + wide) }),
      0.1,
    ),
    '-1': handle('Point on the left', marks[1], pull, step),
    1: handle('Point on the right', marks[1], pull, step),
    value: handle(
      'Height of f at x₀',
      marks[0],
      (_, y) => touch(s, { y0: snapUp(s, y) }),
      () => [0, 26 / view.scale[1]],
    ),
  }
}
function update(s) {
  const { h, sure } = look(s),
    { kind, left, right, limit, name, way } = limitOf(s),
    x = nice(s.x0),
    value = valueOf(s),
    answer = !sure
      ? '= ?'
      : limit !== undefined
        ? written({ value: limit, name })
        : endless[kind]
          ? '= ' + endless[kind]
          : kind === 'unsure'
            ? '= ?'
            : 'does not exist',
    one = kind === 'end' || (way && endless[kind]) ? way : 0
  put(
    '#numbers',
    formulaBox(`${lim(x, one)} f(x) <em style="color:${words[0]}">${answer}</em>`, 11 + answer.length),
  )
  document.querySelectorAll('[data-h]').forEach((row, i) => {
    const size = rows[i] ?? 0,
      there = size ? h <= size * 1.0001 : sure,
      cells = [...row.children].slice(1)
    row.classList.toggle('gone', !there)
    row.classList.toggle('now', size ? abs(h / size - 1) < 1e-6 : sure)
    sides.forEach((way, j) => {
      const goal = [left, right][j]
      cells[j].innerHTML = !there
        ? ''
        : size
          ? settling(heightOf(s, s.x0 + way * size), goal.kind === 'number' ? goal.value : NaN)
          : `<b>${brief(goal)}</b>`
    })
  })
  return {
    state: s.t
      ? caption(s)
      : sure
        ? verdict(s)
        : value === null
          ? `f(${x}) has no value. But what happens next to it?`
          : `f(${x}) ${equals([value])} ${small(value)}. But what happens next to it?`,
    warn: sure && !isNumber(s),
    tip: 'Drag all three points',
    code: nearCode(s),
  }
}

// ── The drawing ─────────────────────────────────────────────────────────────
// How far the heights are away from the limit at most, for h = 1, 0.1, 0.01 and 0.001, and between
// them. The root of x needs higher paper than x.
let far = {}
function farAway(s, deep) {
  const { limit } = limitOf(s),
    key = [known(s).id, s.x0].join('|')
  if (far.key !== key) {
    const { f } = known(s),
      most = (h) =>
        max(
          1e-300,
          ...sides.flatMap((way) => reach(f, s.x0, way, h) ?? []).map((y) => min(1e9, abs(y - limit))),
        )
    far = { key, list: rows.map((h) => log10(most(h))) }
  }
  const i = min(2, Math.floor(deep)),
    [a, b] = [far.list[i], far.list[i + 1]]
  return 10 ** (a + (b - a) * (deep - i))
}
// The part of the graph that the paper shows. Both axes come closer to a limit together. Without one,
// only the x-axis comes closer, and heights without end need higher and higher paper.
function part(s, f, deep) {
  const { left, right, limit } = limitOf(s),
    { x0 } = s,
    shrink = 10 ** -deep,
    pull = ease(deep, 0, 1.2),
    zoom = (low, high, goal, least = 0) => {
      const half = max(((high - low) / 2) * shrink, least),
        c = goal + ((low + high) / 2 - goal) * shrink * (1 - pull)
      return [c - half, c + half]
    },
    c = middle(s),
    across = zoom(c - wide, c + wide, x0),
    ends = [left, right].map(({ kind }) => kind),
    high = ends.includes('up') || ends.includes('down')
  const seen = [left, right].filter(({ kind }) => kind === 'number').map(({ value }) => value)
  if (s.point && !deep) seen.push(s.y0)
  const [low, top] = span(
      seen,
      heights(f, ...(high ? across : [c - wide, c + wide]), { most: true, floor: false }),
    ),
    air = (top - low) * 0.14,
    up = [low - air, top + air],
    // In the film, the slip of paper at the top must not lie on the limit.
    share = 66 / (H - margins.top - margins.bottom),
    room = (max(...seen) - share * up[0]) / (1 - share)
  if (seen.length && room > up[1]) up[1] += (room - up[1]) * ease(s.t, 0, 0.6)
  return [across, limit !== undefined ? zoom(...up, limit, deep && 1.3 * farAway(s, deep) * pull) : up]
}
export function drawNear(s) {
  const f = now(s),
    { h, deep, sure } = look(s),
    { x0 } = s,
    there = drawn()
  sheet(...part(s, f, deep), { names: ['x', 'y'], film: deep > 0 })
  // The slip of paper at the top needs its place.
  if (s.t) cover(W / 2, margins.top + 30, W / 2, 26)
  const X = view.sx(x0),
    // The place stays in sight, even when the x-axis does not.
    ground = clamp(margins.top + 8, view.sy(0), H - margins.bottom - 4),
    spots = sides.map((way) => spot(s, way, h))
  if (there && h) {
    if (s.boxes) drawBoxes(f, x0, h, X)
    for (const spot of spots)
      if (spot) line([spot.x, ground], [spot.x, spot.y], marks[1], 1.6, { dash: [3, 6] })
    const [l, r] = spots.map((spot) => spot?.x ?? X)
    line([l, ground], [r, ground], marks[1], 6)
  }
  graph(s.point ? (x) => (x === x0 ? NaN : f(x)) : f)
  if (there && sure && settled()) drawGoals(s, f, X)
  const free = there && !deep
  grips.place(free ? [X, ground] : null)
  sides.forEach((way, i) => grips[way](free && h && spots[i] ? [spots[i].x, spots[i].y] : null))
  grips.value(free && s.point ? at(x0, s.y0) : null)
  if (!there) return
  if (deep) dot([X, ground], marks[0])
  if (h) labels(s, spots, h, deep, ground)
  drawGuess(s)
  if (deep) closer(deep, 46)
  if (s.t) drawSlip(s)
}
// One of the two points. If its height is not on the paper, it waits at the edge.
function spot(s, way, h) {
  const height = heightOf(s, s.x0 + way * h)
  if (Number.isNaN(height)) return null
  const [x, y] = at(s.x0 + way * h, height),
    [top, low] = [margins.top + (s.t ? 58 : -6), H - margins.bottom + 6],
    inside = clamp(top, y, low)
  return { way, height, x, y: inside, out: Math.sign(y - inside) }
}
// Each box has all the heights between x₀ and one of the two points.
function drawBoxes(f, x0, h, X) {
  for (const way of sides) {
    const range = reach(f, x0, way, h)
    if (!range) continue
    const far = view.sx(x0 + way * h),
      [low, high] = range.map((y) => clamp(-30, view.sy(y), H + 30)),
      // A flat curve needs a box that people can see.
      more = max(0, 5 - (low - high)) / 2
    path(
      [
        [X, high - more],
        [far, high - more],
        [far, low + more],
        [X, low + more],
      ],
      marks[1],
      1.6,
      { fill: tints[1] + 'b0' },
    )
  }
}
// What the sides are heading for, with a line to the y-axis
function drawGoals(s, f, X) {
  const { left, right, limit, name, kind } = limitOf(s),
    axis = clamp(margins.side, view.sx(0), W - margins.side),
    goals =
      limit !== undefined
        ? [[limit, name, 0]]
        : [
            [left, -1],
            [right, 1],
          ]
            .filter(([{ kind }]) => kind === 'number')
            .map(([{ value, name }, way]) => [value, name, way])
  for (const [value, name, way] of goals) {
    const y = view.sy(value),
      word = brief({ kind: 'number', value, name })
    if (abs(axis - X) > 30) line([X, y], [axis, y], marks[0], 1.8, { dash: [3, 6] })
    if (s.point && way === 0) disc([X, y], 5, '#fff', marks[0], 2.5)
    label(
      way ? `${word} from the ${way > 0 ? 'right' : 'left'}` : `Limit ${word}`,
      words[0],
      (way
        ? [
            [X + 20 * way, y - 26],
            [X + 20 * way, y + 26],
          ]
        : [
            [X - 18, y - 28],
            [X + 18, y + 28],
            [X + 18, y - 28],
            [X - 18, y + 28],
          ]
      ).map(([x, y]) => [x, y, x < X ? 'right' : 'left']),
    )
  }
  if (kind in endless || kind === 'split')
    for (const [side, way] of [
      [left, -1],
      [right, 1],
    ])
      if (side.kind in endless) {
        const up = side.kind === 'up',
          y = up ? margins.top + (s.t ? 74 : 12) : H - margins.bottom - 12,
          edge = view.iy(y)
        // The sign stands next to the curve, where it leaves the paper.
        let x = X + way
        while (x > 0 && x < W && (up ? f(view.ix(x)) > edge : f(view.ix(x)) < edge)) x += 2 * way
        text(endless[side.kind], clamp(18, x + way * 24, W - 18), y, {
          size: 24,
          weight: 800,
          color: words[0],
        })
      }
}
function labels(s, spots, h, deep, ground) {
  const { left, right, limit } = limitOf(s)
  for (const spot of spots) {
    if (!spot) continue
    const { x, y, way, height, out } = spot,
      goal = limit ?? [left, right][way > 0 ? 1 : 0].value
    if (out) arrow([x, y - 24 * out], [x, y], marks[1], 2.6)
    else if (deep) dot([x, y], marks[1])
    label(
      digits(height, goal),
      words[1],
      [
        [16, 0],
        [16, -28],
        [16, 28],
        [16, -54],
      ].map(([far, down]) => [x + way * far, y + down, way > 0 ? 'left' : 'right']),
    )
  }
  const [l, r] = [view.sx(s.x0 - h), view.sx(s.x0 + h)],
    down = ground > H - margins.bottom - 40 ? -1 : 1
  label('h = ' + small(h, 6), words[1], [
    [r + 12, ground + 26 * down, 'left'],
    [l - 12, ground + 26 * down, 'right'],
    [r + 12, ground - 26 * down, 'left'],
  ])
}
// As many digits as it takes to see how far a height is from the limit
export function digits(n, goal) {
  if (abs(n) === Infinity) return n > 0 ? 'over 10³⁰⁸' : 'below −10³⁰⁸'
  const off = abs(n - goal),
    few = abs(n) < 10 ? 2 : abs(n) < 100 ? 1 : 0
  return small(n, off > 1e-12 ? clamp(few, Math.ceil(-log10(off)) + 1, 8) : few && 4, 0)
}
// The heights of both points, round after round, on their way to the limit in the middle
function drawSlip(s) {
  const { t, x0 } = s,
    { kind, left, right, limit, name } = limitOf(s),
    // A phone has less room.
    from = narrow() ? 1 : 0,
    result =
      limit !== undefined
        ? both({ limit, name })
        : (endless[kind] ??
          (kind === 'jump' || kind === 'split' ? `${brief(left)} ≠ ${brief(right)}` : 'no limit')),
    numbers = sides.map((way, j) => {
      const goal = [left, right][j]
      return goal.kind === 'none'
        ? []
        : stops.slice(from).map((h, j) => ({
            way,
            i: j + from,
            text: digits(heightOf(s, x0 + way * h), limit ?? goal.value),
            color: words[1],
            on: +(t >= 3 * (j + from) + 1.95),
          }))
    }),
    gap = { text: '   ' },
    [first, last] = [numbers[0], numbers[1].toReversed()],
    done = t >= 10.3,
    parts = [
      ...first.flatMap((n) => [n, gap]),
      ...(first.length ? [{ text: '→   ', color: words[1] }] : []),
      { text: result, color: words[0], on: +done, middle: true },
      ...(last.length ? [{ text: '   ←', color: words[1] }] : []),
      ...last.flatMap((n) => [gap, n]),
    ],
    spotsAt = slip(parts)
  parts.forEach((part, i) => {
    const [x, y] = spotsAt[i]
    if (part.middle) {
      if (!done) text('?', x, y + 1, { color: words[0] })
      const from = limit !== undefined ? at(x0, limit) : [view.sx(x0), H / 2]
      fly(result, from, [x, y], (t - 9.7) / 0.6, words[0])
    } else if (part.way) {
      const from = spot(s, part.way, look(s).h || stops[2])
      if (from) fly(part.text, [from.x, from.y], [x, y], (t - 3 * part.i - 1.35) / 0.6, words[1])
    }
  })
}

// ── Questions ───────────────────────────────────────────────────────────────
const sureOf = (s) => look(s).sure
// Are all heights next to the place closer to the limit than this?
const within = (s, h, far) => {
  const { limit } = limitOf(s),
    { f } = known(s)
  return sides
    .map((way) => reach(f, s.x0, way, h))
    .every((range) => !range || range.every((y) => abs(y - limit) < far))
}
const reads = (s, text) => s.text.replace(/\s|·/g, '') === text.replace(/\s|·/g, '')
// The answers to choose from: those of an example, or some for a function that somebody has typed
function answers(s) {
  const example = [...holes, ...breaks, ...tame, ...glued].find(
    ({ text, x0, a = s.a, b = s.b }) => reads(s, text) && x0 === s.x0 && a === s.a && b === s.b,
  )
  return near[example?.text] ?? plain(known(s), s.x0)
}
// `calls` is the name of the function.
export function plain(one, place, calls = 'f') {
  const { kind, left, right, limit, name, value, way } = limitIn(one, place),
    x = nice(place),
    itself = calls === 'f' ? `f(${x}) has no value` : `${calls} has no value at ${x}`,
    [a, b] = sides.map((way) => digits(heightAt(one.own, place + way * 0.01), limit)),
    seen = way ? `the height is ${way > 0 ? b : a}` : `the heights are ${a} and ${b}`,
    look = `At a distance of 0.01, ${seen}.`,
    grows = `At a distance of 0.01, ${seen}, and closer to ${x} it goes on like that.`
  if (limit !== undefined) {
    // A question needs an answer that people can find.
    if ((!name && equals([limit]) === '≈') || abs(limit) > 1000) return null
    const there = value !== null && !same(value, limit),
      others = there ? [value] : [abs(limit) < 1e-9 ? 1 : 0]
    return [
      ...[
        [
          limit,
          [exactly({ value: limit, name }), `${look} The closer x comes, the less that changes.`, true],
        ],
        ...others.map((n) => [
          n,
          [
            small(n),
            there
              ? `That is the height at ${x} itself. But a limit only asks about the ones next to it.`
              : look,
          ],
        ]),
      ]
        .sort(([a], [b]) => a - b)
        .map(([, answer]) => answer),
      ['∞', look],
      [
        'no limit',
        value === null
          ? `${itself}. But a limit only asks about the heights next to ${x}.`
          : `The heights do settle. ${look}`,
      ],
    ]
  }
  if (kind === 'up' || kind === 'down')
    return [
      ['0', look],
      ['∞', kind === 'up' ? grows : look, kind === 'up'],
      ['−∞', kind === 'down' ? grows : look, kind === 'down'],
    ]
  const [l, r] = [left, right].map(brief),
    only = [
      [l, `Only from the left. From the right, it is ${r}, and both sides have to agree.`],
      [r, `Only from the right. From the left, it is ${l}, and both sides have to agree.`],
    ],
    neither = [
      'no limit',
      `${l} from the left and ${r} from the right. A limit has to be one number for both sides.`,
      true,
    ]
  if (kind === 'split') return [...(l === '0' || r === '0' ? [] : [['0', look]]), ...only, neither]
  if (kind === 'jump' && [left, right].every(({ value, name }) => name || equals([value]) === '='))
    return [...(left.value < right.value ? only : only.toReversed()), neither]
  return kind === 'wiggles'
    ? [
        ['0', 'The heights may come past 0, but they never stay there.'],
        ['no limit', `However close x comes to ${x}, the heights go up and down.`, true],
      ]
    : null
}
const tasks = [
  {
    first: true,
    when: (s) => reads(s, 'x² + (k·x − x²)·step(x − 2)') && s.x0 === 2,
    says: () => 'Up to 2, f is x². After that, it is k·x. Which k joins the two pieces?',
    done: (s) =>
      abs(s.k - 2) < 1e-9 && 'k = 2: then both pieces have the height 4 at x = 2, and f is continuous.',
    solve: () => ({ k: 2 }),
  },
  {
    first: true,
    when: (s) => !!answers(s),
    says: (s) => {
      const { way } = limitOf(s)
      return `As x → ${nice(s.x0)}${way ? ` from the ${way > 0 ? 'right' : 'left'}` : ''}, what does f(x) head for?`
    },
    chips: answers,
  },
  {
    when: (s) => limitOf(s).kind === 'hole' && !s.t,
    says: () => 'Turn on Move f(x₀) and drag the new point. Where does it close the hole?',
    done: (s) => {
      return (
        s.point &&
        same(s.y0, limitOf(s).limit) &&
        `At ${both(limitOf(s))}, the limit. Now f has a height there that fits, so it is continuous.`
      )
    },
    solve: (s) => ({ point: true, y0: limitOf(s).limit }),
  },
  {
    when: (s) => isNumber(s) && !within(s, 0.8, 0.1) && within(s, 0.001, 0.1),
    says: () => 'How small must h be, so that both boxes stay less than 0.1 away from the limit?',
    done: (s) =>
      !s.t &&
      within(s, s.h, 0.1) &&
      `With h = ${small(s.h, 6)}, every height is that close. For 0.01 or 0.001 you would find an h as well, and that is what a limit means.`,
    solve: (s) => ({
      h: [0.5, 0.2, 0.1, 0.05, 0.02, 0.01, 0.005, 0.002].find((h) => within(s, h, 0.1)) ?? 0.001,
    }),
  },
  {
    when: (s) => isNumber(s) && !answers(s),
    says: (s) => `Make h smaller and smaller. Which height is f heading for at x = ${nice(s.x0)}?`,
    done: (s) =>
      sureOf(s) && `For about ${both(limitOf(s))}. Close to the place, all heights are almost the same.`,
    solve: () => ({ h: 0.001 }),
  },
  {
    says: () => 'Find a place where the limit is simply the height that is there.',
    done: (s) =>
      !s.point &&
      sureOf(s) &&
      limitOf(s).kind === 'smooth' &&
      `At x = ${nice(s.x0)} the limit is f(${nice(s.x0)}). f is continuous there, so you find the limit by putting the number in.`,
    solve: (s) => {
      const x0 = [0, 1, 2, -1, 0.5, 3, -2, 5, -5, 10, -10]
        .flatMap((x) => [x + s.x0, x])
        .find((x) => limitOf(s, x).kind === 'smooth')
      return { ...(x0 === undefined ? { text: 'x²', x0: 1, own: true } : { x0 }), h: 0.001, point: false }
    },
  },
]

// ── Python ──────────────────────────────────────────────────────────────────
export function nearCode(s) {
  const { f } = known(s),
    { left, right } = limitOf(s),
    from = sides.filter((_, i) => [left, right][i].kind !== 'none'),
    steps = rows.filter((h) => from.every((way) => real(f(s.x0 + way * h)))),
    side = (way) => (way < 0 ? 'left' : 'right'),
    begin = `${pythonStart(s)}
x0 = ${pythonPlace(s.x0)}   # the place
`
  if (!from.length) return begin + `\nprint("f has no heights next to x0, so there is nothing to find.")`
  return `${begin}
print("h       ", ${from.map((way) => `"from the ${side(way).padEnd(8)}"`).join(', ')})
for h in [${steps.join(', ')}]:
    print(f"{h:<8}", ${from.map((way) => `f"{height(float(x0) ${way < 0 ? '-' : '+'} h):<17.9g}"`).join(', ')})

# SymPy works with the formula and finds the exact limits.
${from.map((way) => `${side(way)} = sp.limit(f, x, x0, "${way < 0 ? '-' : '+'}")`).join('\n')}
${from.map((way) => `print("Limit from the ${side(way)}:", ${side(way)})`).join('\n')}${
    from.length === 2
      ? `
print("They agree." if left == right else "They do not agree, so there is no limit.")`
      : ''
  }`
}
