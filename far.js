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
  disc,
  text,
  tag,
  tagWidth,
  free,
  handle,
} from './paper.js'
import { $, layer, formulaBox, put } from './lesson.js'
import { careful, hasX, superscript } from './functions.mjs'
import { beyond } from './reach.mjs'
import { lies, grows, swings, tuned } from './samples.mjs'
import { writeSize } from './terms.mjs'
import { place, drawTerms, drawRace } from './lanes.js'
import { drawCurve, ribbonShare, wavesAt, swingOf } from './swings.js'
import { program } from './farcode.js'
import {
  known,
  now,
  settled,
  heights,
  drawn,
  dial,
  bindDial,
  bindLayer,
  begin,
  touch,
  small,
  settling,
  slip,
  fly,
  label,
  drawGuess,
  spare,
} from './calculus.js'
import { lim, written, brief, endless, same } from './near.js'
import {
  farOf,
  stops,
  round,
  look,
  film,
  reading,
  said,
  atX,
  tie,
  commas,
  digitsAt,
  answerAt,
  caption,
  verdict,
  asymptote,
  slantName,
  insight,
  end,
} from './farinfo.js'
import { tasks } from './asks.js'

export { farOf }

const { abs, max, min, log10, sign, floor, ceil } = Math,
  real = Number.isFinite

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
        'The graph of f with labeled x- and y-axes. A point on the curve walks ten times farther each time, and a box beyond it holds all the heights that the curve still has. When the box is too flat to see, a lens shows it larger.',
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
// The gap is how far a height is from the limit, with three digits however small it is. Where the gap
// is lost in the rounding of a computer, only a power of ten says how small it is.
const gap = (n) =>
  n === 0 ? '0' : small(+n.toPrecision(n >= 1000 ? 7 : 3), n < 1e-6 ? 4 : max(0, ceil(-log10(n)) + 2), 0)
function gapOf(s, x, goal, { y, size, rough }) {
  if (size) return !goal || size.log > 0 ? writeSize({ sign: size.sign && 1, log: size.log }) : gap(abs(goal))
  if (!real(y)) return '—'
  const { own } = known(s),
    off = rough ? rough * abs(y) : careful(own)(x, Number.isInteger(x * 64) ? 0 : 2.3e-16 * abs(x))[1],
    far = abs(y - goal)
  if (!real(off)) return '—'
  return far > 10 * off || !hasX(own) ? gap(far) : `&lt; 10${superscript(ceil(log10(10 * off)))}`
}
// How many times higher than the row above, as a number or a power of ten
function times(above, row) {
  const [a, b] = [above, row].map(({ y, size }) =>
    size ? size : real(y) && y ? { sign: sign(y), log: log10(abs(y)) } : null,
  )
  if (!a || !b || a.sign * b.sign < 0) return ''
  const by = b.log - a.log
  return abs(by) < 7 ? small(+(10 ** by).toPrecision(3)) : writeSize({ sign: 1, log: by })
}
// A cell of the table: a number, the digits that are right in bold
const cellOf = ({ y, size }, goal) => (size ? `<i>${writeSize(size)}</i>` : settling(y, goal))
function update(s) {
  const { x, sure } = look(s),
    found = farOf(s),
    { kind, value } = found,
    way = s.way,
    answer = !sure
      ? '= ?'
      : kind === 'number'
        ? commas(written(found))
        : endless[kind]
          ? '= ' + endless[kind]
          : kind === 'unsure'
            ? '= ?'
            : 'does not exist',
    // The third column comes with the answer: how close, or how fast it grows. Waves have none.
    third = !sure ? '' : kind === 'number' ? 'Gap' : endless[kind] ? 'Growth' : '',
    seen = stops.map((size) => reading(s, way * size))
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
        ? commas(cellOf(seen[i], kind === 'number' ? value : NaN))
        : `<b>${commas(brief(found))}</b>`
    more.innerHTML =
      !there || !third
        ? ''
        : !size
          ? kind === 'number'
            ? '<i>0</i>'
            : ''
          : kind === 'number'
            ? `<i>${commas(gapOf(s, way * size, value, seen[i]))}</i>`
            : i && times(seen[i - 1], seen[i])
              ? `<i>× ${commas(times(seen[i - 1], seen[i]))}</i>`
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
  return {
    state: tie(s.t ? caption(s) : sure ? verdict(s) : `${atX(s, way * x)}. But what happens beyond it?`),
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
function sheetY(s, x, box) {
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
    total = high - low + 2 * air,
    paper = H - margins.top - margins.bottom,
    // Under a lane, the paper is too low for a lens.
    roomy = paper > 260,
    // The lens comes in when the box is flatter than 10 pixels, and it is there at 4 pixels. A box that is
    // only as high as the rounding of a computer needs none.
    lens =
      roomy && box && real(box[1] - box[0]) && box[1] - box[0] > 1e-12 * (1 + max(abs(box[0]), abs(box[1])))
        ? 1 - ease(((box[1] - box[0]) / total) * paper, 4, 10)
        : 0,
    // In the film, the slip of paper at the top needs room, and the lens of a box that gets flat.
    film = ease(s.t, 0, 0.6),
    reserve = slipRoom * film + lensRoom() * max(lens, roomy && kind === 'number' && s.beyond ? film : 0)
  return [[low - air, high + air + (reserve / max(1, paper - reserve)) * total], lens]
}
// The room that the slip of paper at the top and the lens need
const slipRoom = 66,
  lensRoom = () => (narrow() ? 96 : 112)
export function drawFar(s) {
  const { top, bottom } = margins,
    // The race has eight rows, and they need more room than the terms.
    split = top + (H - top - bottom) * (narrow() ? 0.5 : s.lane === 'race' ? 0.33 : 0.38),
    st = look(s)
  // The lower half comes first, so that the view of the upper one is the one that the hands use.
  if (s.lane)
    lane('below', split + 12, bottom, () =>
      s.lane === 'terms' ? drawTerms(s, st) : drawRace(s, st, digitsAt(s, s.way * st.exact)),
    )
  lane('far', top, s.lane ? H - split + 12 : bottom, () => drawMain(s, st))
}
// Far out, a computer can be off by more than the box is high: (1 + 1/x)ˣ is rounded by 10⁻⁴ at x = 10¹². A
// height that is nearer to the limit than ten times its own rounding says nothing, and it is left out.
function trusted(s, { kind, value }) {
  if (kind !== 'number' || !settled()) return undefined
  const off = careful(known(s).own)
  return (place, y) => abs(y - value) >= 10 * off(place, 0)[1]
}
function drawMain(s, st) {
  const f = now(s),
    found = farOf(s),
    { kind } = found,
    { exact, sure } = st,
    way = s.way,
    there = drawn(),
    here = way * exact,
    // Before the answer, the box knows only the heights that it has seen, and not what they head for.
    box = s.beyond && kind !== 'none' ? beyond(f, exact, way, sure ? found : null, trusted(s, found)) : null,
    [yRange, lens] = sheetY(s, exact, box)
  sheet(across(way, exact), yRange, { names: ['x', 'y'], film: s.t > 0, big: true, edges: true })
  // The slip of paper at the top needs its place.
  if (s.t) cover(W / 2, margins.top + 30, W / 2, 26)
  const px = view.sx(here),
    ground = clamp(margins.top + 8, view.sy(0), H - margins.bottom - 4),
    // A height that a computer cannot hold is far above or below the paper, but it is a height.
    size = settled() && !real(f(here)) ? reading(s, here).size : null,
    height = size ? size.sign * 1e300 : f(here),
    high = margins.top + (s.t ? 58 : -6),
    low = H - margins.bottom + 6,
    py = clamp(high, view.sy(height), low),
    out = real(height) ? sign(view.sy(height) - py) : 0,
    // The paper ends here, in the direction that x walks.
    edge = way > 0 ? W : 0,
    waves = wavesAt(f, settled() ? `${known(s).id}|${way}` : '', exact, (x) => across(way, x)),
    share = ribbonShare(waves)
  if (there && box) drawBox(box, px, way, sure)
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
  const wave = drawCurve(f, there, share, waves)
  // In the film, the line starts to draw itself a little before the answer is there.
  const goals =
    there && (sure || (s.t && s.t > answerAt(st.list.length) - 0.9)) ? drawGoals(s, found, st) : null
  // With a ribbon, the point is a bar from the lowest to the highest height of the waves. A ribbon that
  // is thinner than a few pixels is no bar: the point is a point, and it has its height.
  const [lowest, highest] = wave ? swingOf(f, here, (1.42 * exact) / waves) : [],
    swing =
      wave && real(lowest) ? { values: [highest, lowest], ends: [view.sy(highest), view.sy(lowest)] } : null,
    bars = swing ? share * ease(swing.ends[1] - swing.ends[0], 6, 16) : 0,
    bar = swing ? swing.ends.map((y) => clamp(high, py + (y - py) * bars, low)) : [py, py],
    anchor = [px, (bar[0] + bar[1]) / 2],
    free = there && (!s.t || s.t === st.end)
  grips(free && real(height) ? anchor : null)
  if (!there) return
  if (real(height)) {
    if (bars > 0.02) line([px, bar[0]], [px, bar[1]], marks[1], 6)
    if (!free) dot(anchor, marks[1])
    if (out) arrow([px, py - 24 * out], [px, py], marks[1], 2.6)
  }
  const spot = real(height)
    ? walkerLabels(s, st, anchor, py, ground, bars, swing && { ...swing, bar }, lens)
    : anchor
  // The labels of the lines come after the labels of the point and after the lens, so that they make room.
  if (box && lens > 0.01) drawLens(s, st, box, [px, py], lens, waves)
  goals?.()
  drawGuess(s, spare(view.sx(here)))
  if (s.t) drawSlip(s, st, spot)
}
// The teal box: all heights beyond x. Where it goes on without end, it fades out. Its arrows are there
// when the answer is.
function drawBox([low, high], px, way, sure) {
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
  if (sure && up) arrow([sideways, top + 70], [sideways, top + 40], marks[1], 2.6)
  if (sure && down) arrow([sideways, bottom - 70], [sideways, bottom - 40], marks[1], 2.6)
}
// A magnifier for the box, when it has become too flat to see: the same heights, many times higher. The
// box is always about as high here, so what changes is how strong the magnifier has to be: ten times
// flatter needs ten times more. The numbers stand still while x walks.
function drawLens(s, st, [low, high], [px, py], alpha, waves) {
  const way = s.way,
    f = now(s),
    found = farOf(s),
    phone = narrow(),
    [wide, tall] = phone ? [206, 84] : [216, 94],
    left = way > 0 ? W - 10 - wide : 10,
    top = margins.top + slipRoom * ease(s.t, 0, 0.6) + 6,
    [x0, x1, y0, y1] = [left + 12, left + wide - 12, top + 31, top + tall - 10],
    pad = (high - low) * 0.35,
    // How many pixels one unit of height has here, and what it is on the paper
    scale = (y1 - y0) / (high - low + 2 * pad),
    toY = (v) => y1 - (v - (low - pad)) * scale,
    here = way * st.exact,
    edge = way > 0 ? view.ix(W) : view.ix(0),
    toX = (x) => x0 + ((x - here) / (edge - here)) * (x1 - x0),
    magnify = scale / view.scale[1],
    // The numbers wait until x has come to rest, and the lens is as see-through as the box is high.
    nearest = stops.reduce((best, stop) => min(best, abs(log10(st.exact / stop))), 1),
    still = s.t ? 1 - ease(nearest, 0.02, 0.12) : 1,
    sure = st.sure
  ctx.save()
  ctx.globalAlpha *= ease(alpha, 0.15, 0.7)
  // The two lines from the lens down to the box say which one it magnifies.
  const down = [view.sx(here), py]
  for (const [corner, end] of [
    [left, down],
    [left + wide, [way > 0 ? W : 0, py]],
  ])
    line([corner, top + tall], end, marks[1] + '70', 1.2, { dash: [3, 4] })
  ctx.beginPath()
  ctx.roundRect(left, top, wide, tall, 10)
  ctx.fillStyle = '#fffffff5'
  ctx.fill()
  ctx.strokeStyle = tints[2].slice(0, 7)
  ctx.lineWidth = 1.4
  ctx.stroke()
  cover(left + wide / 2, top + tall / 2, wide / 2 + 6, tall / 2 + 6)
  ctx.save()
  ctx.beginPath()
  ctx.rect(x0, y0 - 3, x1 - x0, y1 - y0 + 6)
  ctx.clip()
  const [a, b] = [toX(here), toX(edge)].sort((m, n) => m - n)
  path(
    [
      [a, toY(high)],
      [b, toY(high)],
      [b, toY(low)],
      [a, toY(low)],
    ],
    marks[1],
    1.6,
    { fill: tints[1] + 'b0' },
  )
  if (sure && found.kind === 'number')
    line([a, toY(found.value)], [b, toY(found.value)], marks[0], 2, { dash: [6, 5] })
  // The curve inside the box, unless it swings too fast to follow
  if (waves < 12) {
    const points = Array.from({ length: 60 }, (_, i) => here + ((edge - here) * i) / 59)
      .map((x) => [toX(x), toY(f(x))])
      .filter(([, y]) => real(y))
    if (points.length > 1) path(points, purple, 2.6)
  }
  ctx.restore()
  ctx.save()
  ctx.globalAlpha *= still
  text('× ' + place(+magnify.toPrecision(2)), left + 14, top + 16, {
    size: 16,
    weight: 800,
    color: purple,
    align: 'left',
  })
  // Two digits at least, so 0.0000018 is 1.8·10⁻⁶ and not "0.000002".
  text(
    `box ${small(+(high - low).toPrecision(3), high - low < 1e-5 ? 4 : 6, 0)} high`,
    left + wide - 12,
    top + 16,
    {
      size: 13,
      weight: 640,
      color: words[1],
      align: 'right',
    },
  )
  ctx.restore()
  ctx.restore()
}

// A label with a place of its own, a little see-through if need be. It never looks for a free place, so
// it never jumps from one to another.
function note(string, x, y, color, align = 'center', alpha = 1) {
  if (alpha <= 0.01) return
  ctx.save()
  ctx.globalAlpha *= alpha
  tag(string, x, y, color, align)
  ctx.restore()
}
// Where the middle of a label is, after the paper has pushed it back inside
const middle = (string, x, y, align) => {
  const wide = tagWidth(string),
    left = clamp(8, x - wide * { left: 0, center: 0.5, right: 1 }[align], W - wide - 8)
  return [left + wide / 2, y]
}
// 3 and −1,000 and 0.0005 for the ends of a ribbon
const plainly = (y) => (y && abs(y) < 1e-3 ? small(+y.toPrecision(2), 4, 0) : place(+y.toPrecision(2)))
// The line that the heights head for, drawn from the y-axis out to where x is walking. If the other end
// has another flat line, it is there in pale gray, on the other side of the y-axis. The result writes
// the labels of the lines, because they have to find room next to everything else.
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
    y = slant ? (x) => slant.m.value * x + slant.q.value : () => value,
    other = farOf(s, -way),
    pale = kind !== 'none' && other.kind === 'number' && !(kind === 'number' && same(other.value, value))
  if (kind === 'number' || slant) {
    const [from, to] = out(edge)
    line([from, view.sy(y(view.ix(from)))], [to, view.sy(y(view.ix(to)))], marks[0], 2, { dash: [7, 6] })
    // While the line draws itself, its tip is a small orange dot, like a pen.
    if (s.t && grow > 0 && grow < 1) disc([to, view.sy(y(view.ix(to)))], 5, marks[0], '#fff', 2)
  }
  if (pale) {
    const level = view.sy(other.value),
      [from, to] = out(back)
    line([from, level], [to, level], gray + '66', 1.6, { dash: [4, 6] })
  }
  // The places for the label of a line: 26 pixels above or below it, and if they are taken, 56.
  const around = (spots, level) =>
    [
      [-26, 26],
      [-56, 56],
    ].flatMap((dys) => spots.flatMap(([x, align = 'center']) => dys.map((dy) => [x, level(x) + dy, align])))
  return () => {
    if (!fade) return
    // The label sits where the curve is not: on the side where x started
    if (kind === 'number' || slant)
      mark(
        slant ? slantName(slant) : asymptote(found),
        words[0],
        around(
          [0.28, 0.5, 0.2].map((share) => [axis + share * (edge - axis)]),
          (x) => view.sy(y(view.ix(x))),
        ),
        fade,
      )
    // Where its line runs along the axis, the letter x is in the way of the first places. Then the label
    // stands higher, or it ends before the letter.
    if (pale)
      mark(
        `${asymptote(other)} at the other end`,
        gray,
        around(
          [
            ...[0.5, 0.3].map((share) => [axis + share * (back - axis)]),
            [way > 0 ? 8 : W - 44, way > 0 ? 'left' : 'right'],
          ],
          () => view.sy(other.value),
        ),
        fade,
      )
  }
}
// Labels stay inside the paper, because a place at its edge would be cut off.
const inside = (places) => {
  const fits = places.filter(([, y]) => y > margins.top + 16 && y < H - margins.bottom - 14)
  return fits.length ? fits : places
}
// A label that has to be there. It takes a place that is clear of the other labels by their margin, and
// only where there is none, one that is as clear as `label` finds.
const mark = (string, color, places, alpha = 1) => {
  const fits = inside(places),
    clear = fits.filter(([x, y, align]) => free(...middle(string, x, y, align), tagWidth(string) / 2, 14))
  ctx.save()
  ctx.globalAlpha *= alpha
  label(string, color, clear.length ? clear : fits)
  ctx.restore()
}
// The values at the point: its x next to the axis, and its height next to the point, or the lowest and the
// highest height next to a ribbon. Every one has its place for the whole film. Only where the place
// would cover the slip at the top or the bottom of the paper, it slides to the other side, in a smooth way.
// The result is the middle of the label of the height, where its number starts to fly.
function walkerLabels(s, st, [px, ay], py, ground, share, ribbon, lens) {
  const way = s.way,
    { kind, value } = farOf(s),
    shown = way * st.x,
    bottom = H - margins.bottom,
    below = margins.top + (s.t ? 58 : -6),
    // A lens at the top is as good as the slip: the labels stay below it.
    top =
      below +
      max(0, margins.top + slipRoom * ease(s.t, 0, 0.6) + (narrow() ? 70 : 80) - below) *
        ease(lens, 0.15, 0.7),
    // The labels with heights stand on the side of the point where x walks, as long as there is room for
    // them. On a phone there is none, and they stand on the other side.
    toward = (way > 0 ? W - px : px) >= 96 ? way : -way,
    side = toward > 0 ? 'left' : 'right',
    where = spots({ py, ground, top, bottom, apart: toward === way }),
    text = said(s, shown, kind === 'number' ? value : NaN),
    name = `x = ${place(shown)}`
  // Next to the dashed line, when x is above the axis and the point is below it. In a film, the caption
  // says where x is, so a phone can do without.
  if (!(narrow() && s.t))
    note(name, px - way * (tagWidth(name) / 2 + 14) * where.other, where.under, words[1])
  // The height of the point is there until the ribbon has half come in, and then the two ends take over.
  note(text, px + toward * 12, where.above, words[1], side, 1 - ease(share, 0.1, 0.5))
  if (ribbon) {
    const { values, bar } = ribbon,
      late = ease(share, 0.5, 0.9)
    note(plainly(values[0]), px + toward * 12, max(bar[0] - 22, top + 12), words[1], side, late)
    note(plainly(values[1]), px + toward * 12, min(bar[1] + 22, bottom - 4), words[1], side, late)
  }
  return share > 0.3 ? [px, ay] : middle(text, px + toward * 12, where.above, side)
}
// Where the labels of the point stand: `under` is the middle of the label with x, `other` how far it has
// moved next to the dashed line, and `above` is the middle of the label with the height. They depend on
// the place of the point in a smooth way, so that no label jumps from one place to another. A point below
// the axis has x on the other side, and so has an axis with no room below it. The height is above the
// point, but below it where the point is at the top of the paper or below the axis, as long as there is
// room under it. A label is never lower than 2 pixels under the paper: the paper is cut 16 pixels under,
// and a label is 28 high.
export function spots({ py, ground, top, bottom, apart = false }) {
  const limit = bottom + 2,
    down = ease(py - ground, 8, 34),
    // A label needs 30 pixels under the point, or 30 above it, and the paper has its ends. Where there is no
    // room under the point, the height stays above it, unless the top of the paper is in the way, too.
    roomUnder = ease(limit - py, 21, 31),
    roomOver = ease(py - top - 44, -22, -10),
    crowded = 1 - ease(limit - (ground + 26), 0, 14),
    // The point is at the top of the paper, and so the height goes below it: x makes room, too.
    high = 1 - ease(py, top + 60, top + 90),
    up = max(down, crowded),
    other = max(up, high * ease(py - ground, -52, -20)),
    low = min(ground + 40, limit),
    // Above the axis, x stays above a curve that runs along the axis, and not on it, as far as the top
    // of the paper allows.
    lift = (ground - py + 9) * ease(ground - py, -2, 6) * (1 - ease(ground - py, 40, 64)),
    over = min(ground - 22, max(top + 14, ground - 22 - lift)),
    // Where x is above the axis, the height stays above that, unless the point is far below the axis, or
    // the two labels stand on two sides of the point (`apart`).
    lifted = py - 30 + (min(py - 30, over - 42) - (py - 30)) * crowded * (1 - down) * (1 - apart),
    // Far below the axis, the height is above the point again: there is nothing to keep clear of.
    below = max(down * (1 - ease(py - ground, 70, 110)), high) * (1 - (1 - roomUnder) * roomOver)
  return {
    other,
    under: low + (over - low) * up,
    above: lifted + (min(py + 30, limit) - lifted) * below,
  }
}
// The heights that were read, round after round, on their way to the limit in the middle
function drawSlip(s, st, spot) {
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
      text: said(s, way * x, kind === 'number' ? value : NaN),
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
      const start = kind === 'number' ? at(way * list.at(-1), value) : spot
      fly(result, start, [x, y], (t - answerAt(list.length) + 0.6) / 0.6, words[0])
    } else if (part.i !== undefined) fly(part.text, spot, [x, y], (t - round * part.i - 0.35) / 0.6, words[1])
  })
}

// ── Python ──────────────────────────────────────────────────────────────────
export const farCode = (s) => program(s, farOf(s))
