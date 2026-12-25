// Limits, second part. x walks away without end, ten times farther each time. Nobody arrives at
// infinity, so what counts is what the curve does beyond x, however far x is. A teal box holds all
// those heights. It gets flatter and flatter, or it stays as high, or it has no top.
import {
  gray,
  purple,
  marks,
  words,
  tints,
  clamp,
  ease,
  cover,
  narrow,
  ctx,
  W,
  H,
  view,
  margins,
  lane,
  sheet,
  at,
  line,
  arrow,
  path,
  dot,
  text,
  tag,
  handle,
} from './paper.js'
import { $, layer, formulaBox, put } from './lesson.js'
import { heightAt } from './limits.mjs'
import { endOf, beyond, reachOf, crossingOf } from './reach.mjs'
import { lies, grows, swings, tuned } from './samples.mjs'
import { far as guesses } from './guesses.mjs'
import { whole, shares, race, power } from './terms.mjs'
import { place, termsOf, percent, drawTerms, drawRace } from './lanes.js'
import { drawCurve } from './swings.js'
import { program } from './farcode.js'
import {
  known,
  now,
  settled,
  heights,
  graph,
  drawn,
  dial,
  bindDial,
  bindLayer,
  begin,
  touch,
  small,
  settling,
  equals,
  slip,
  fly,
  label,
  drawGuess,
  spare,
} from './calculus.js'
import { lim, written, brief, endless, exactly, digits, same } from './near.js'

const { abs, max, min, log10, sign, floor, ceil } = Math,
  real = Number.isFinite,
  stops = [10, 100, 1000, 10000],
  // Every round has this many seconds: read the height, and then walk ten times farther.
  round = 3

// ── What is there to know ───────────────────────────────────────────────────
// What f heads for at one end, and the straight line that it follows if there is no flat one
let ends = {}
export function farOf(s, way = s.way) {
  const { id, own } = known(s)
  if (ends.id !== id) ends = { id }
  return (ends[way] ??= endOf(own, way))
}
// The straight line that f follows: x − 1, −2x or π/2·x + 1/2
const slantName = ({ m, q }) => {
  const word = (n) => (n.name && n.off === 0 ? n.name : small(n.value)),
    top = m.value === 1 ? '' : m.value === -1 ? '−' : word(m) + (/^[−\d.]+$/.test(word(m)) ? '' : '·')
  return `${top}x${q.value ? ` ${q.value < 0 ? '−' : '+'} ${word(q).replace('−', '')}` : ''}`
}
// The height at x. A computer has one for 1/0 as well, but there is none.
const heightOf = (s, x) => {
  if (!settled()) return now(s)(x)
  const y = heightAt(known(s).own, x)
  // Too small for a computer is 0, and that is no secret: x¹⁰/2ˣ at x = 10,000
  return Number.isNaN(y) && known(s).f(x) === 0 ? 0 : y
}
const end = (way) => (way < 0 ? '−∞' : '∞')

// ── The film ────────────────────────────────────────────────────────────────
// The places that the film visits: x itself, and then ten times farther each time. Where the heights
// get too large for a computer, the film ends sooner.
function route(s) {
  const { f } = known(s),
    list = [s.far, ...stops.filter((x) => x > s.far * 1.001)],
    n = list.findIndex((x) => !real(f(s.way * x)))
  return n < 0 ? list : list.slice(0, n)
}
// The moment when the answer is there
const answerAt = (n) => round * (n - 1) + 1.7
// Where is x at this moment? `x` has three digits for people to read, and `exact` moves smoothly. The
// answer is there once x is 1,000, or when the film has shown it.
function look(s) {
  const list = route(s),
    n = list.length,
    end = round * n
  if (!s.t) return { list, x: s.far, exact: s.far, sure: farOf(s).kind === 'none' || s.far >= 1000, end }
  let walk = log10(list[0])
  list
    .slice(1)
    .forEach((x, i) => (walk += (log10(x) - log10(list[i])) * ease(s.t, round * i + 1.4, round * i + 2.8)))
  const exact = 10 ** walk
  return { list, x: +exact.toPrecision(3), exact, sure: s.t >= answerAt(n), end }
}
const film = (s) => ({ name: 'To infinity', end: farOf(s).kind === 'none' ? 0 : look(s).end })

// ── Words ───────────────────────────────────────────────────────────────────
const asymptote = ({ kind, value, name }) => `y = ${exactly({ kind, value, name })}`
// What the curve does at the end that people look at
function verdict(s) {
  const found = farOf(s),
    { kind, slant } = found
  if (kind === 'number') return `The curve lies down on ${asymptote(found)}, its asymptote`
  if (slant) return `No flat line, but the curve follows y = ${slantName(slant)}`
  return {
    up: 'The heights grow without end. No number is the limit',
    down: 'The heights fall without end. No number is the limit',
    wiggles: 'The heights never settle, so there is no limit',
    none: found.torn ? 'f has heights on pieces only: no limit' : 'f has no heights on this side',
    unsure: 'These heights settle too slowly to say where they go',
  }[kind]
}
function caption(s) {
  const { t } = s,
    { list, x, sure } = look(s),
    n = list.length,
    i = floor(t / round),
    phase = t - round * i,
    box = {
      number: 'However far x goes, the box gets flatter',
      up: 'However far x goes, the box has no top',
      down: 'However far x goes, the box has no bottom',
      wiggles: 'However far x goes, the box stays as high',
      unsure: 'The box changes, but very slowly',
    }[farOf(s).kind]
  if (sure) return verdict(s)
  if (i < n - 1 && phase >= 1.4 && phase < 2.8) return i ? box : 'Ten times farther'
  // From 2.8 on, x is at the next place. After the last reading, the box says it.
  const here = min(n - 1, i + (phase >= 2.8))
  return here && here === n - 1 && t - round * here > 1 ? box : `Read the height at x = ${place(s.way * x)}`
}

// ── The panel ───────────────────────────────────────────────────────────────
// An example starts at x = 10 again, and brings its end with it.
const fresh = { far: 10 }
let grips
export function openFar(s) {
  begin(s, {
    example: { text: '(3x² + 2x + 1)/(x² − 5)', way: 1, far: 10 },
    examples: {
      lies: ['On a line', lies],
      grows: ['Without end', grows],
      swings: ['Waves', swings],
      tuned: ['With sliders', tuned],
    },
    look: () => ({
      tools:
        [1, -1].map((way) => `<button class="tool" data-way="${way}">x → ${end(way)}</button>`).join('') +
        layer('beyond', 'Beyond x', marks[1], s.beyond) +
        layer('terms', 'Terms', purple, s.lane === 'terms') +
        layer('race', 'Race', purple, s.lane === 'race'),
      tip: '',
      picture:
        'The graph of f with labeled x- and y-axes. A point on the curve walks ten times farther each time, and a box beyond it holds all the heights that the curve still has.',
      insight: insight(),
    }),
    panel: () => `<div id="numbers"></div>
      <table class="limits steady"><thead><tr><th>x</th><th>f(x)</th><th id="third"></th></tr></thead><tbody>${[...stops, '→ ∞'].map((x) => `<tr data-h="${x}"${x === '→ ∞' ? ' class="goal"' : ''}><td><button></button></td><td></td><td></td></tr>`).join('')}</tbody></table>
      <div class="params slim">${dial('far', 'Place x', 0, 6, 0.05, 1)}</div>`,
    bind,
    film,
    update,
    adopt: (s) => ({ far: look(s).x }),
    pick: ({ way = 1 }) => ({ ...fresh, way }),
    fresh,
    tasks,
  })
}
function bind(s) {
  // The place of x with its end: −500 is x → −∞, too. The slider is a scale of powers of ten.
  bindDial(
    s,
    'far',
    () => s.way * look(s).x,
    (n) => {
      if (abs(n) < 1) return 'Go farther out: at least 1 away from 0.'
      touch(s, { far: abs(n), way: sign(n) })
    },
    {
      scale: (n) => log10(max(1, abs(n))),
      back: (p) => +(10 ** p).toPrecision(2) * s.way,
      text: (n) => small(n, 6),
      most: 1e15,
    },
  )
  bindLayer(s, 'beyond')
  for (const name of ['terms', 'race'])
    $('#' + name).onchange = (e) => touch(s, { lane: e.target.checked ? name : '' })
  document.querySelectorAll('[data-way]').forEach((button) => {
    button.onclick = () => touch(s, { way: +button.dataset.way })
  })
  document.querySelectorAll('[data-h] button').forEach((button, i) => {
    button.onclick = () => touch(s, { far: stops[i] ?? 10000 })
  })
  const move = (x) => touch(s, { far: clamp(1, +(s.way * x).toPrecision(3), 1e15) })
  // An arrow key moves x by a tenth of its power of ten: 1 between 10 and 100, 10 between 100 and 1000.
  grips = handle('Place x', marks[1], move, () => 10 ** (floor(log10(s.far)) - 1))
}
// The gap is how far a height is from the limit, with three digits however small it is.
const gap = (n) => (n === 0 ? '0' : small(+n.toPrecision(3), n < 1e-4 ? 4 : max(0, ceil(-log10(n)) + 2), 0))
// How many times higher than the row above
const times = (list, i) => (list[i] / list[i - 1] > 0 ? list[i] / list[i - 1] : NaN)
function update(s) {
  const { x, sure } = look(s),
    found = farOf(s),
    { kind, value } = found,
    way = s.way,
    answer = !sure
      ? '= ?'
      : kind === 'number'
        ? written(found)
        : endless[kind]
          ? '= ' + endless[kind]
          : kind === 'unsure'
            ? '= ?'
            : 'does not exist',
    // The third column comes with the answer: how close, or how fast it grows. Waves have none.
    third = !sure ? '' : kind === 'number' ? 'Gap' : endless[kind] ? 'Growth' : '',
    heightsAt = stops.map((size) => heightOf(s, way * size))
  put(
    '#numbers',
    formulaBox(`${lim(end(way))} f(x) <em style="color:${words[0]}">${answer}</em>`, 11 + answer.length),
  )
  // Without an answer, the head of the third column is only for people who listen.
  put('#third', third || '<span class="unseen">More</span>')
  document.querySelectorAll('[data-h]').forEach((row, i) => {
    const size = stops[i] ?? 0,
      there = size ? x >= size * 0.9995 : sure,
      [height, more] = [...row.children].slice(1)
    row.classList.toggle('gone', !there)
    row.classList.toggle('now', size ? abs(x / size - 1) < 1e-3 : sure)
    height.innerHTML = !there
      ? ''
      : size
        ? settling(heightsAt[i], kind === 'number' ? value : NaN)
        : `<b>${brief(found)}</b>`
    more.innerHTML =
      !there || !third
        ? ''
        : !size
          ? kind === 'number'
            ? '<i>0</i>'
            : ''
          : kind === 'number'
            ? `<i>${gap(abs(heightsAt[i] - value))}</i>`
            : i && real(times(heightsAt, i))
              ? `<i>× ${small(+times(heightsAt, i).toPrecision(3))}</i>`
              : ''
  })
  document
    .querySelectorAll('[data-way]')
    .forEach((button) => button.setAttribute('aria-pressed', +button.dataset.way === way))
  document.querySelectorAll('[data-h] button').forEach((button, i) => {
    button.textContent = stops[i] ? place(stops[i] * way) : '→ ' + end(way)
    button.setAttribute('aria-label', stops[i] ? `Set x to ${place(stops[i] * way)}` : 'Show the limit')
  })
  for (const name of ['terms', 'race']) $('#' + name).checked = s.lane === name
  // On a phone, the paper gets higher when there is something to show below the graph.
  $('#content .drawing').classList.toggle('deep', !!s.lane)
  const h = heightOf(s, way * x),
    at = place(way * x)
  return {
    state: s.t
      ? caption(s)
      : sure
        ? verdict(s)
        : real(h)
          ? `f(${at}) = ${small(h)}. But what happens beyond it?`
          : abs(h) === Infinity
            ? `f(${at}) is too large for a computer. But what happens beyond it?`
            : `f(${at}) has no value. But what happens beyond it?`,
    warn: sure && kind !== 'number',
    tip: 'Drag the point, or type x',
    code: farCode(s),
  }
}

// ── The drawing ─────────────────────────────────────────────────────────────
// The paper shows x from a bit behind 0 to a bit beyond x, so the point is near the right edge.
const across = (way, x) => (way > 0 ? [-0.2 * x, 1.22 * x] : [-1.22 * x, 0.2 * x])
// In y, the paper never comes closer. It holds the heights that the earlier places showed as well, so a
// curve that settles lies flat on its line, and one that grows stays on the paper.
let hulls = {}
function sheetY(s, x) {
  const f = now(s),
    { kind, value } = farOf(s),
    keep = settled(),
    seen = (m) => {
      const key = [known(s).id, s.way, m].join('|')
      if (keep && hulls[key]) return hulls[key]
      // The paper shows a bit of the other side of 0, but a wild curve there must not set the height.
      const [from, to] = across(s.way, m),
        range = heights(f, s.way > 0 ? from / 2 : from, s.way > 0 ? to : to / 2, { most: true, floor: false })
      if (keep) {
        if (Object.keys(hulls).length > 80) hulls = {}
        hulls[key] = range
      }
      return range
    }
  let [low, high] = seen(x)
  for (let m = 10; m < x * 0.9999; m *= 10) {
    const [l, h] = seen(m)
    low = min(low, l)
    high = max(high, h)
  }
  // The line at the other end is there, too, if it is not too far away.
  const other = farOf(s, -s.way),
    near = (y) => abs(y - (low + high) / 2) < 3 * (high - low)
  for (const goal of [kind === 'number' && value, other.kind === 'number' && other.value])
    if (goal !== false && near(goal)) [low, high] = [min(low, goal), max(high, goal)]
  const air = (high - low) * 0.14,
    // In the film, the slip of paper at the top needs room.
    room = (66 / max(1, H - margins.top - margins.bottom - 66)) * (high - low + 2 * air) * ease(s.t, 0, 0.6)
  return [low - air, high + air + room]
}
export function drawFar(s) {
  const { top, bottom } = margins,
    split = top + (H - top - bottom) * (narrow() ? 0.5 : 0.4),
    st = look(s)
  // The lower half comes first, so that the view of the upper one is the one that the hands use.
  if (s.lane)
    lane('below', split + 22, bottom, () =>
      s.lane === 'terms' ? drawTerms(s, st) : drawRace(s, st, heightOf(s, s.way * st.exact)),
    )
  lane('far', top, s.lane ? H - split + 16 : bottom, () => drawMain(s, st))
}
function drawMain(s, st) {
  const f = now(s),
    found = farOf(s),
    { kind, value } = found,
    { exact, sure } = st,
    way = s.way,
    there = drawn(),
    here = way * exact
  sheet(across(way, exact), sheetY(s, exact), { names: ['x', 'y'], film: s.t > 0 })
  // The slip of paper at the top needs its place.
  if (s.t) cover(W / 2, margins.top + 30, W / 2, 26)
  const px = view.sx(here),
    ground = clamp(margins.top + 8, view.sy(0), H - margins.bottom - 4),
    height = f(here),
    py = clamp(margins.top + (s.t ? 58 : -6), view.sy(height), H - margins.bottom + 6),
    out = real(height) ? sign(view.sy(height) - py) : 0,
    // The paper ends here, in the direction that x walks.
    edge = way > 0 ? W : 0
  const range = there && s.beyond && kind !== 'none' && beyond(f, exact, way, found)
  if (range) drawBox(range, px, way)
  if (there && real(height)) {
    line([px, ground], [px, py], marks[1], 1.6, { dash: [3, 6] })
    const tip = edge - way * 20
    line([px, ground], [tip, ground], marks[1], 6)
    path(
      [
        [tip - way * 11, ground - 9],
        [tip + way * 2, ground],
        [tip - way * 11, ground + 9],
      ],
      marks[1],
      4,
    )
  }
  drawCurve(f, there)
  // In the film, the line starts to draw itself a little before the answer is there.
  if (there && (sure || (s.t && s.t > answerAt(st.list.length) - 0.9))) drawGoals(s, found, st)
  const free = there && (!s.t || s.t === st.end)
  grips(free && real(height) ? [px, py] : null)
  if (!there) return
  if (!free && real(height)) dot([px, py], marks[1])
  if (real(height)) walkerLabels(s, st, px, py, out, ground)
  drawGuess(s, spare(view.sx(here)))
  if (s.t) drawSlip(s, st, px, py)
}
// The teal box: all heights beyond x. Where it goes on without end, it fades out.
function drawBox([low, high], px, way) {
  const [top, bottom] = [margins.top, H - margins.bottom],
    [yh, yl] = [high, low].map((y) => clamp(-1e4, view.sy(y), 1e4)),
    [up, down] = [yh < top, yl > bottom],
    // A flat curve needs a box that people can see.
    more = max(0, 5 - (yl - yh)) / 2,
    k = min(0.45, 70 / (bottom - top)),
    fade = (color, alpha) => {
      const g = ctx.createLinearGradient(0, top, 0, bottom)
      ;[
        [0, up],
        [k, 0],
        [1 - k, 0],
        [1, down],
      ].forEach(([at, open]) => g.addColorStop(at, color + (open ? '00' : alpha)))
      return g
    },
    edge = way > 0 ? W + 20 : -20,
    [from, to] = [up ? top - 40 : yh - more, down ? bottom + 40 : yl + more]
  path(
    [
      [edge, from],
      [px, from],
      [px, to],
      [edge, to],
    ],
    fade(marks[1], 'ff'),
    1.6,
    { fill: fade(tints[1], 'b0') },
  )
  // The arrow is at the far end of the box, away from the labels.
  const sideways = way > 0 ? W - 26 : 26
  if (up) arrow([sideways, top + 70], [sideways, top + 40], marks[1], 2.6)
  if (down) arrow([sideways, bottom - 70], [sideways, bottom - 40], marks[1], 2.6)
}
// Labels stay inside the paper, because a place at its edge would be cut off.
const inside = (places) => {
  const fits = places.filter(([, y]) => y > margins.top + 16 && y < H - margins.bottom - 14)
  return fits.length ? fits : places
}
// A label that has to be there, or one that is left out where there is no room
const mark = (string, color, places, alpha = 1, spare = false) => {
  ctx.save()
  ctx.globalAlpha *= alpha
  if (spare) inside(places).some(([x, y, align]) => tag(string, x, y, color, align, true))
  else label(string, color, inside(places))
  ctx.restore()
}
// The line that the heights head for, drawn from the y-axis out to where x is walking. If the other end
// has another flat line, it is there in pale gray, on the other side of the y-axis.
function drawGoals(s, found, st) {
  const { kind, value, slant } = found,
    way = s.way,
    over = answerAt(st.list.length),
    grow = s.t ? ease(s.t, over - 0.9, over) : 1,
    // The labels come after the lines.
    fade = s.t ? ease(s.t, over - 0.2, over + 0.5) : 1,
    axis = view.sx(0),
    [edge, back] = way > 0 ? [W, 0] : [0, W],
    out = (to) => [axis, axis + (to - axis) * grow],
    y = slant ? (x) => slant.m.value * x + slant.q.value : () => value
  if (kind === 'number' || slant) {
    const [from, to] = out(edge)
    line([from, view.sy(y(view.ix(from)))], [to, view.sy(y(view.ix(to)))], marks[0], 2, { dash: [7, 6] })
    // The label sits where the curve is not: on the side where x started
    if (fade)
      mark(
        slant ? `y = ${slantName(slant)}` : asymptote(found),
        words[0],
        [0.28, 0.5, 0.2].flatMap((share) => {
          const px = axis + share * (edge - axis)
          return [-26, 26].map((dy) => [px, view.sy(y(view.ix(px))) + dy, 'center'])
        }),
        fade,
      )
  }
  const other = farOf(s, -way)
  if (kind !== 'none' && other.kind === 'number' && !(kind === 'number' && same(other.value, value))) {
    const level = view.sy(other.value),
      [from, to] = out(back)
    line([from, level], [to, level], gray + '66', 1.6, { dash: [4, 6] })
    if (fade)
      mark(
        `${asymptote(other)} at the other end`,
        gray,
        [0.5, 0.3].flatMap((share) =>
          [-26, 26].map((dy) => [axis + share * (back - axis), level + dy, 'center']),
        ),
        fade,
      )
  }
}
// The values at the point: its x on the axis, and its height
function walkerLabels(s, st, px, py, out, ground) {
  const way = s.way,
    { kind, value } = farOf(s),
    shown = way * st.x,
    low = ground > H - margins.bottom - 40 ? -1 : 1
  if (out) arrow([px, py - 24 * out], [px, py], marks[1], 2.6)
  // The place of x is below the axis, or above it. The height stands beside the point, first on the
  // side of the box, and then on the other side.
  mark(
    `x = ${place(shown)}`,
    words[1],
    [0, 70, 140].flatMap((aside) =>
      [40, 66, 92].flatMap((dy) =>
        [dy * low, -dy * low].map((down) => [px - way * aside, ground + down, 'center']),
      ),
    ),
    1,
    // In a film, the caption says where x is, so a crowded picture can do without.
    s.t > 0,
  )
  mark(
    digits(heightOf(s, shown), kind === 'number' ? value : NaN),
    words[1],
    [1, -1].flatMap((side) =>
      [-30, 30, 0, -58, 58, -86, 86].map((dy) => [
        px + side * way * 16,
        py + dy,
        side * way > 0 ? 'left' : 'right',
      ]),
    ),
    1,
    true,
  )
}
// The heights that were read, round after round, on their way to the limit in the middle
function drawSlip(s, st, px, py) {
  const { t } = s,
    { list } = st,
    { kind, value, name } = farOf(s),
    way = s.way,
    result =
      kind === 'number'
        ? brief({ kind, value, name })
        : (endless[kind] ?? (kind === 'wiggles' ? 'no limit' : '?')),
    // A phone has less room.
    from = narrow() && list.length > 2 ? 1 : 0,
    done = t >= answerAt(list.length),
    numbers = list.slice(from).map((x, k) => ({
      i: k + from,
      text: digits(heightOf(s, way * x), kind === 'number' ? value : NaN),
      color: words[1],
      on: +(t >= round * (k + from) + 0.95),
    })),
    parts = [
      ...numbers.flatMap((n) => [n, { text: '   ' }]),
      { text: '→   ', color: words[1] },
      { text: result, color: words[0], on: +done, middle: true },
    ],
    spots = slip(parts)
  parts.forEach((part, k) => {
    const [x, y] = spots[k]
    if (part.middle) {
      if (!done) text('?', x, y + 1, { color: words[0] })
      const start = kind === 'number' ? at(way * list.at(-1), value) : [px, py]
      fly(result, start, [x, y], (t - answerAt(list.length) + 0.6) / 0.6, words[0])
    } else if (part.i !== undefined)
      fly(part.text, [px, py], [x, y], (t - round * part.i - 0.35) / 0.6, words[1])
  })
}

// ── Questions ───────────────────────────────────────────────────────────────
// Is this the same function as the text of an example?
const reads = (s, example) => s.text.replace(/\s|·/g, '') === example.replace(/\s|·/g, '')
// The answers to choose from: those of an example, or some for a function that somebody has typed
function answers(s) {
  const example = [...lies, ...grows, ...swings, ...tuned].find(
    ({ text, way = 1, a = s.a, b = s.b, k = s.k }) =>
      reads(s, text) && way === s.way && a === s.a && b === s.b && k === s.k,
  )
  return (example && guesses[example.text + (s.way < 0 ? ' −∞' : '')]) || plain(s)
}
function plain(s) {
  const found = farOf(s),
    { kind, value, name } = found,
    spot = s.way * 1000,
    look = `At x = ${place(spot)} the height is ${digits(heightOf(s, spot), kind === 'number' ? value : NaN)}.`
  if (kind === 'number') {
    // A question needs an answer that people can find.
    if (!name && equals([value]) === '≈') return null
    const other = abs(value) < 1e-9 ? 1 : 0
    return [
      [exactly(found), `${look} The heights stay close to that.`, true],
      [String(other), `${look} That is not close to ${other}.`],
    ]
      .sort(([a], [b]) => (a === String(other) ? other : value) - (b === String(other) ? other : value))
      .concat([
        ['∞', `${look} The heights do not grow without end.`],
        ['no limit', `${look} The heights settle, so there is a limit.`],
      ])
  }
  if (kind === 'up' || kind === 'down')
    return [
      ['0', `${look} That is far from 0.`],
      ['∞', look + (kind === 'up' ? ' It goes on like that.' : ' It is going down.'), kind === 'up'],
      ['−∞', look + (kind === 'down' ? ' It goes on like that.' : ' It is going up.'), kind === 'down'],
    ]
  return kind === 'wiggles'
    ? [
        ['0', 'The heights may come past 0, but they never stay there.'],
        ['no limit', 'However far x goes, the heights go up and down.', true],
      ]
    : null
}
// How far out x must be, and where the curve crosses its flat line: both depend only on the function.
let reaches = {}
const reached = (s) => {
  const key = [known(s).id, s.way].join('|')
  if (!(key in reaches)) {
    if (Object.keys(reaches).length > 40) reaches = {}
    reaches[key] = reachOf(known(s).f, s.way, farOf(s))
  }
  return reaches[key]
}
// Up to three digits, but never less than the number itself
const upTo = (n) => {
  const q = 10 ** (floor(log10(n)) - 2)
  return +(ceil(n / q - 1e-6) * q).toPrecision(3)
}
// Where f crosses its own flat line, if that happens once and people can reach the place
let crossings = {}
function crossing(s) {
  const { id } = known(s)
  if (crossings.id !== id) crossings = { id, hit: crossingOf(known(s).f, (way) => farOf(s, way)) }
  return crossings.hit
}
// The top and the bottom, as far as they have more than one term
const splits = (s) => {
  const { top, bottom } = termsOf(s)
  return (
    bottom
      ? [
          ['the top', top],
          ['the bottom', bottom],
        ]
      : [['f(x)', top]]
  ).filter(([, list]) => list.length > 1)
}
// Where the visitor was when somebody asked about the other end
let first = {}
const tasks = [
  {
    first: true,
    when: (s) => !!answers(s),
    says: (s) => `As x → ${end(s.way)}, what does f(x) head for?`,
    chips: answers,
  },
  {
    when: (s) => reached(s) > 20 && reached(s) <= 1e5,
    says: () => 'How far out must x be, so that the curve stays within 0.01 of its limit from there on?',
    done: (s) =>
      look(s).x >= reached(s) * (1 - 1e-6) &&
      `From x = ${place(upTo(reached(s)))} on, every height is within 0.01 of ${small(farOf(s).value)}. A smaller gap needs a larger x, but there always is one.`,
    solve: (s) => ({ far: upTo(reached(s)) }),
  },
  {
    when: (s) => [1, -1].some((way) => farOf(s, way).kind === 'number'),
    says: (s) => `Switch to x → ${end(-s.way)}. Does the curve lie down on the same line?`,
    start: (s) => (first = { id: known(s).id, way: s.way }),
    done: (s) => {
      if (first.id !== known(s).id || s.way === first.way) return false
      const [a, b] = [1, -1].map((way) => farOf(s, way))
      return a.kind === 'number' && b.kind === 'number'
        ? abs(a.value - b.value) < 1e-9 * (1 + abs(a.value))
          ? `Yes: ${asymptote(a)} at both ends.`
          : `No: ${asymptote(a)} on the right, but ${asymptote(b)} on the left. Two asymptotes.`
        : `No. ${a.kind === 'number' ? `On the right it lies down on ${asymptote(a)}` : `On the left it lies down on ${asymptote(b)}`}, but the other end has no flat line.`
    },
    solve: (s) => ({ way: -s.way }),
  },
  {
    when: (s) => {
      const t = termsOf(s)
      return !whole(t) && [t.top, t.bottom].every((list) => !list || max(...shares(list, 1000)) > 0.9)
    },
    says: (s) =>
      `Turn on Terms and go to x = ${place(s.way * 1000)}. Which term is almost all of ${splits(s)[0][0]}?`,
    done: (s) =>
      s.lane === 'terms' &&
      look(s).x >= 1000 &&
      splits(s)
        .map(([name, list]) => {
          const p = shares(list, 1000)
          return `${list[p.indexOf(max(...p))].label} makes up ${percent(max(...p))} of ${name}`
        })
        .join(', and ') + '. The other terms turn to dust, so only the leading terms count.',
    solve: () => ({ lane: 'terms', far: 1000 }),
  },
  {
    says: (s) => `Turn on Race and go to x = ${place(s.way * 100)}. Who is in front?`,
    done: (s) => {
      if (s.lane !== 'race' || look(s).x < 100) return false
      const list = race(look(s).x, heightOf(s, s.way * look(s).x)).toSorted((a, b) => b.digits - a.digits),
        [one, two, three] = list.map(
          ({ name, digits }) => `${name === 'f' ? 'Your f' : name} has ${power(digits)}`,
        )
      return `${one}, then ${two}, and ${three}. At x = 10, x¹⁰ was in front. A power of x never keeps up with eˣ.`
    },
    solve: () => ({ lane: 'race', far: 100 }),
  },
  {
    when: (s) => crossing(s) !== null,
    says: (s) => {
      const way = sign(crossing(s)),
        { value } = farOf(s, way)
      return `This curve crosses its own line y = ${small(value)} once. At which x?`
    },
    done: (s) => {
      const x = crossing(s)
      return (
        s.way === sign(x) &&
        abs(look(s).x - abs(x)) <= max(0.3, 0.03 * abs(x)) &&
        `At x = ${small(x)} the curve crosses its asymptote. That is fine: only the far end counts.`
      )
    },
    solve: (s) => ({ way: sign(crossing(s)), far: +abs(crossing(s)).toPrecision(3) }),
  },
  {
    says: () => 'Type a function whose curve lies down on y = 5.',
    done: (s) => {
      const { kind, value } = farOf(s)
      return (
        kind === 'number' &&
        abs(value - 5) < 1e-9 &&
        `Yes: its heights come as close to 5 as you like, so y = 5 is its asymptote.`
      )
    },
    solve: () => ({ text: '5x/(x + 1)', own: true }),
  },
]

// ── Python ──────────────────────────────────────────────────────────────────
export const farCode = (s) => program(s, farOf(s))

// ── The text below the lesson ───────────────────────────────────────────────
const insight = () =>
  `<h2>Where is the curve heading when x gets huge?</h2><p>Nobody arrives at infinity. <strong>∞</strong> is no place on the number line, it is a direction: farther and farther. So <span class="math">x → ∞</span> asks what the curve does <em>beyond</em> x, however far x is. Take x = 10, then 100, then 1,000, and read the height each time. The teal box holds all the heights that the curve still has beyond x. In the first picture it is 0.38 high at x = 10, and only 0.002 high at x = 1,000. It gets flatter and flatter, and the curve lies down on the line y = 3. That line is a <strong>horizontal asymptote</strong>, and 3 is the limit.</p><p>Three things can happen beyond x. The box gets flatter and flatter: the heights settle, and there is a limit. Or the box stays as high, like for <span class="math">sin(x)</span>: the heights never settle, and there is no limit. Or the box has no top, like for <span class="math">x²</span> and even <span class="math">ln(x)</span>. People write <span class="math">lim f(x) = ∞</span>, but ∞ is not a number. It only says how the limit fails. A curve may cross its asymptote, even again and again. The first example does it once, at x = −8. Only the far end counts.</p><p>Why do only the leading terms count? In <span class="math">(3x² + 2x + 1)/(x² − 5)</span>, the term 3x² is 93.5 % of the top at x = 10, and 99.9 % at x = 1,000. The rest turns to dust, so f behaves like 3x²/x² = 3. That is the rule "divide by the highest power", and a fraction of polynomials has three cases: a higher power on the bottom gives 0, the same power gives the ratio of the leading numbers, and a higher power on the top gives ∞. With exactly one more power, the curve follows a slanted line. The rule fails when the big terms cancel: <span class="math">√(x² + x) − x</span> has two terms of 50 % each, and its limit 1/2 hides in their small difference.</p><p>Some functions win the race. Every power of x beats ln(x), and eˣ beats every power. At x = 10, x¹⁰ is in front. At x = 35.8, eˣ passes it for good. That is why <span class="math">x²/eˣ → 0</span>. In the AP course (Topic 1.15), limits at infinity describe end behavior, and limits compare how fast functions grow.</p><p>A computer keeps about 16 digits and cannot write numbers above 10³⁰⁸. So eˣ is out of numbers at x = 710. At x = 10¹⁶ it even says that √(x² + x) − x is 2, although the limit is 1/2. This page checks how many digits are still good, and it says so when it cannot tell.</p>`
