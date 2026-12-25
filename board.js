// Limits, third part: step by step. Somebody types a limit, and the page solves it on a blackboard,
// line by line, as a teacher would: plug in first, and when that says nothing, factor, cancel, multiply
// with the conjugate and so on. Every line is a whole formula. A part that stays flies as a copy to its
// new place, and a part that cancels is struck through in the line above. Everything on the paper is a
// pure function of the second `s.t`, so the film can stop anywhere.
import {
  ink,
  purple,
  gray,
  marks,
  words,
  clamp,
  ease,
  ctx,
  narrow,
  W,
  H,
  margins,
  text,
  setView,
  dots,
  gridShown,
} from './paper.js'
import { $, put, formulaBox } from './lesson.js'
import { solve, moves, placeOf } from './steps.mjs'
import { write, python, Mistake } from './functions.mjs'
import { limitAt, farOut } from './limits.mjs'
import {
  set,
  place as setAt,
  spot,
  blend,
  draw,
  shift,
  word,
  row,
  stack,
  gap,
  raise,
  arrow,
  infinity,
} from './formula.js'
import { simpler, familiar, eachSide, farOut as faraway } from './samples.mjs'
import { steps as bank } from './guesses.mjs'
import { lim, written } from './near.js'
import { known, begin, touch, nice, bindField, pythonStart } from './calculus.js'

const { abs, max, min } = Math,
  OLD = 0.6,
  PEACH = '#85450b',
  WAY = { left: -1, both: 0, right: 1 }

// The place that people type. Whatever goes wrong inside, they hear the same friendly sentence.
function readPlace(text) {
  try {
    return placeOf(text)
  } catch (e) {
    throw e instanceof Mistake ? e : new Mistake('The place has to be a number, such as 1, 1/2, π/2 or ∞.')
  }
}
// ── The solution ────────────────────────────────────────────────────────────
// The place as text. A finite place is the place of the other tabs. Only here, x can go to ∞.
export function where(s) {
  try {
    const p = readPlace(s.place)
    if (p.inf ? s.away === s.x0 : abs(p.n - s.x0) < 1e-9 * (1 + abs(p.n))) return p.text
  } catch {}
  return plain(s.x0)
}
// The other tabs keep a plain number. A place that was typed there, such as 1/3 or √2, is found again by
// its name or as a fraction, and else it is a decimal with six digits. The solver has to be able to read it.
const named = { e: Math.E, '√2': Math.SQRT2, '√3': Math.sqrt(3), 'ln(2)': Math.LN2, '1/e': 1 / Math.E }
function plain(n) {
  const text = nice(n, 6),
    sign = n < 0 ? '−' : '',
    name = Object.keys(named).find((k) => abs(abs(n) - named[k]) < 1e-9)
  if (text.includes('π')) return text
  if (name) return sign + name
  for (let bottom = 1; bottom <= 1000; bottom++) {
    const top = Math.round(abs(n) * bottom)
    if (abs(abs(n) - top / bottom) < 1e-9) return top ? sign + top + (bottom > 1 ? '/' + bottom : '') : '0'
  }
  return sign + +abs(n).toFixed(6)
}
// The solution for this function and place. It is made once and kept.
let made = new Map()
export function solution(s, only = s.only) {
  const { tree, used, id, own } = known(s),
    at = where(s),
    side = ['left', 'both', 'right'][only + 1],
    key = [id, at, side].join('|')
  if (!made.has(key)) {
    if (made.size > 40) made = new Map()
    const res = solve(tree, { at, side, values: Object.fromEntries(used.map((name) => [name, s[name]])) })
    res.key = key
    res.way = far(res.at) ? 0 : only
    // If plain numbers say something else than the solver does, there is no answer at all.
    if (!cannot(res) && clashes(heights(own, res), res.limit)) res.limit = { kind: 'cannot', text: '?' }
    // Where no rule fits, the board has the first line, and its test.
    if (cannot(res)) res.lines = res.lines.slice(0, 1)
    res.time = times(res)
    made.set(key, res)
  }
  return made.get(key)
}
// What the numbers next to the place say, from the side that counts
export function heights(own, { at, side }) {
  if (far(at)) return farOut(own, far(at))
  const { left, right, kind, limit, name } = limitAt(own, at.value)
  return { left, right, both: limit === undefined ? { kind } : { kind: 'number', value: limit, name } }[
    side === 'both' ? 'both' : side
  ]
}
export const clashes = (found, { kind, value }) =>
  kind === 'number' &&
  // Waves that get flatter and flatter look like wiggles for a long time, so they are no contradiction.
  (['jump', 'up', 'down', 'split'].includes(found.kind) ||
    (found.kind === 'number' && abs(found.value - value) > 1e-6 * (1 + abs(value))))
const cannot = (res) => res.limit.kind === 'cannot',
  // 1 if x goes to ∞, −1 if it goes to −∞, and 0 for a place that is a number
  far = ({ value }) => (Number.isFinite(value) ? 0 : Math.sign(value))

// ── Time ────────────────────────────────────────────────────────────────────
// About 2.2 seconds for every line, and 6 to 18 seconds for the whole film. The first line takes
// longer if plugging in has to fail first. Without a solution, there is no film.
function times(res) {
  const long = res.lines.map((line, i) => (i ? 2.2 : line.test ? 3.2 : 1.2)),
    all = long.reduce((a, b) => a + b, 0),
    k = cannot(res) ? 0 : all < 6 ? 6 / all : all > 18 ? 18 / all : 1
  // Every line starts exactly where the one before ended. Sums of rounded numbers would leave a gap.
  let end = 0
  return { slots: long.map((n) => ({ start: end, end: (end += n * k) })), end }
}
export const film = (s) => ({ name: 'Solve it', end: solution(s).time.end })
// Where the steps of the film end: after every line
export const stops = (s) => solution(s).time.slots.map(({ end }) => end)
// The line that is on its way, and how far along it is. A line owns the time after its start up to its
// end, so at a stop of "One step" the panel and the board talk about the same line.
function locate({ slots }, t) {
  const i = max(
      0,
      slots.findLastIndex(({ start }) => start < t),
    ),
    { start, end } = slots[i]
  return { i, u: end > start ? clamp(0, (t - start) / (end - start), 1) : 1 }
}
// A move: the strike comes first, and the copies fly after it.
const striking = (line) => (line.gone?.length ? [0.04, 0.34] : [0, 0]),
  flying = (line) => (line.gone?.length ? [0.38, 0.95] : line.join?.length ? [0.45, 0.95] : [0.08, 0.92])

// ── The lines on the board ──────────────────────────────────────────────────
const fonts = () => +!!document.fonts?.check?.('600 16px DM'),
  placeBox = (at, z) =>
    at.endsWith('∞')
      ? row(at[0] === '−' ? word('−', z, 'lim.sign', 'lim.at') : null, infinity(z, 'lim.at'))
      : word(at, z, 'lim.at'),
  eq = () => word('=', 1, 'eq')
// One line as a formula: the sign =, lim with x → 1 below it, and the expression
function build(line, i, at) {
  const note = ['range', 'text'].includes(line.tree.op),
    sub = row(
      word('x', 0.6, 'lim.x'),
      gap(0.1),
      arrow(0.6, 'lim.arrow'),
      gap(0.1),
      placeBox(at.text, 0.6),
      line.side === 'both' ? null : raise(word(line.side === 'left' ? '−' : '+', 0.42, 'lim.way'), 0.3),
    ),
    head = row(
      i ? eq() : gap(eq().w),
      gap(0.3),
      line.lim ? row(stack(word('lim', 1, 'lim'), sub, 0.14), gap(0.22)) : null,
    )
  return {
    line,
    f: line.tree.op === 'text' ? set(line.tree) : row(note ? gap(head.w) : head, set(line.tree)),
  }
}
// Where the lines stand. `g` makes all letters smaller when there are many lines, and a line that is
// too wide gets smaller letters alone. The sides of a split stand in two columns, if they fit.
function arrange(res, g) {
  const list = res.lines.map((line, i) => build(line, i, res.at)),
    phone = narrow(),
    base = (phone ? 26 : clamp(28, W / 17, 40)) * g,
    pad = phone ? 14 : 28,
    right = W - pad - (phone ? 0 : 88),
    card =
      !phone && H - margins.top - margins.bottom > 300
        ? { x: W - 162, y: margins.top + 4, w: 150, h: 105 }
        : null,
    colW = (W - 2 * pad - 20) / 2,
    // Only a solution that looks at both sides has two columns. Otherwise all lines are about one side.
    both = (line) => res.way || line.side === 'both',
    split = list.some(({ line }) => !both(line)),
    columns = split && list.every(({ line, f }) => both(line) || f.w * base <= colW - 6),
    gapY = 0.34 * base,
    top = margins.top + (phone ? 10 : 16),
    ends = { left: null, right: null }
  let y = top,
    seen = false
  const lines = list.map((one, i) => {
    const { line, f } = one,
      kind = both(line) ? (seen ? 'verdict' : 'main') : line.side,
      sideways = kind === 'left' || kind === 'right',
      room = columns && sideways ? colW : right - pad,
      // The bubble with 0/0 or no value stands next to the first line and needs room as well.
      test = i === 0 && line.test ? 37 + 9 * line.test.form.length : 0
    seen ||= sideways
    // Where the line begins: below the last line, or at the top of its column
    let from = y
    if (sideways && columns) from = ends[kind] ??= y + 24
    else if (sideways && list.findIndex((o) => !both(o.line) && o.line.side === kind) === i) y = from = y + 24
    else if (kind === 'verdict' && columns) from = max(ends.left, ends.right)
    // The verdict lies on a slip of paper that reaches a little above and below it: it needs air.
    if (kind === 'verdict') from += 0.3 * base
    const put = (width) => {
      const k = base * clamp(0.3, min(1, width / (f.w * base)), 1),
        [up, down] = [f.up * k, f.down * k]
      return { k, up, down, top: from, y: from + up, bottom: from + up + down }
    }
    let size = put(room - test)
    // The small picture of the curve needs its place.
    if (card && size.bottom > card.y - 4 && size.top < card.y + card.h + 4)
      size = put(card.x - 12 - pad - test)
    const w = f.w * size.k,
      x =
        kind === 'verdict'
          ? (pad + right - w) / 2
          : columns && sideways
            ? kind === 'left'
              ? pad
              : pad + colW + 20
            : pad
    if (sideways && columns) ends[kind] = size.bottom + gapY
    else y = size.bottom + gapY
    return { ...one, ...size, x, w, kind, edge: columns && sideways ? x + colW : right }
  })
  return { lines, columns, colW, card, pad, base, bottom: max(y, ends.left ?? 0, ends.right ?? 0) - gapY }
}
let planned = {}
// The whole plan for one solution on this paper: how big, where, and how the board slides up
export function plan(res) {
  const key = [res.key, W, H, margins.top, margins.bottom, fonts()].join('|')
  if (planned.key === key) return planned
  const low = H - margins.bottom - 8
  let g = 1,
    P = arrange(res, g)
  while (g > 0.75 && P.bottom > low) P = arrange(res, (g = max(0.75, g - 0.05)))
  const family = (t, all = new Set()) =>
      t
        ? (all.add(t.id), family(t.a, all), family(t.b, all), family(t.lo, all), family(t.hi, all), all)
        : all,
    flows = res.lines.map((_, i) => (i ? moves(res, i) : null))
  return (planned = {
    ...P,
    key,
    flows,
    off: P.lines.map(({ bottom }) => max(0, bottom - low)),
    keys: P.lines.map(({ f }) => new Set(f.parts.map((p) => p.key))),
    family: res.lines.map(({ tree }) => family(tree)),
    // The new numbers that are the place, plugged in for an x
    plug: res.lines.map(
      (line, i) =>
        new Set(
          line.rule === 'Plug in' && res.lines[line.after]?.lim ? Object.keys(flows[i]?.from ?? {}) : [],
        ),
    ),
  })
}

// ── Drawing ─────────────────────────────────────────────────────────────────
// The parts of line j at their place on the paper, `slide` pixels up
function parts(P, j, slide) {
  const { f, x, y, k } = P.lines[j]
  return setAt(f, x, y - slide, k)
}
// What a part means decides its color: the place and the limit are orange, what has just changed is purple
function tone(P, res, j, i, p) {
  const line = res.lines[j]
  if (line.tree.op === 'text') return PEACH
  if (p.id === 'lim.at') return words[0]
  if (j !== i) return ink
  if (p.key.startsWith('lim.')) return gray
  const end =
    j === res.lines.length - 1 &&
    !line.lim &&
    line.tree.op !== 'range' &&
    ['number', 'up', 'down'].includes(res.limit.kind)
  if (p.key === 'eq') return ink
  if (end || P.plug[j].has(p.id)) return words[0]
  return j === 0 || P.keys[line.after]?.has(p.key) ? ink : purple
}
// The strokes that cross out the factors that cancel in line j: one short stroke through each factor,
// the upper one first. A single stroke from one to the other would miss them when they do not stand
// exactly above each other.
export function crossings(P, res, j, slide) {
  const l = P.lines[j],
    out = []
  res.lines.forEach((line, n) => {
    if (line.after !== j) return
    for (let c = 0; c + 1 < (line.gone?.length ?? 0); c += 2) {
      const [a, b] = [line.gone[c], line.gone[c + 1]].map((id) => spot(l.f, id, l.x, l.y - slide, l.k))
      for (const [k, box] of (a[3] <= b[2] ? [a, b] : [b, a]).entries()) {
        const [x, y] = middle(box),
          pad = 0.2 * l.k,
          run = min((box[1] - box[0]) / 2 + pad, 1.1 * l.k),
          rise = (box[3] - box[2]) / 2 + 0.6 * pad
        out.push({ n, k, from: [x - run, y + rise], to: [x + run, y - rise] })
      }
    }
  })
  return out
}
function struck(P, res, j, slide, progress) {
  const l = P.lines[j]
  ctx.save()
  // A line that slides out at the top takes its strokes with it.
  ctx.globalAlpha *= above(l, slide)
  ctx.strokeStyle = purple
  ctx.lineWidth = max(2.4, 0.09 * l.k)
  ctx.lineCap = 'round'
  for (const { n, k, from, to } of crossings(P, res, j, slide)) {
    const p = clamp(0, 2 * progress(n) - k, 1)
    if (!p) continue
    ctx.beginPath()
    ctx.moveTo(...from)
    ctx.lineTo(from[0] + (to[0] - from[0]) * p, from[1] + (to[1] - from[1]) * p)
    ctx.stroke()
  }
  ctx.restore()
}
// A small pill with a short text, such as 0/0 in the color of warnings
function pill(string, x, y, p = 1) {
  if (p <= 0) return
  ctx.save()
  ctx.globalAlpha *= p
  ctx.font = '760 15px DM, Greek, sans-serif'
  const w = ctx.measureText(string).width + 20,
    lift = 7 * (1 - p)
  ctx.beginPath()
  ctx.roundRect(x, y - 14 + lift, w, 28, 9)
  ctx.fillStyle = '#fff1e4'
  ctx.fill()
  ctx.fillStyle = PEACH
  ctx.textAlign = 'left'
  ctx.textBaseline = 'middle'
  ctx.fillText(string, x + 10, y + 1 + lift)
  ctx.restore()
}
// The verdict "no limit" lies on a slip of paper in the color of warnings.
function plate(P, res, j, slide, alpha) {
  const l = P.lines[j]
  if (res.lines[j].tree.op !== 'text' || alpha <= 0) return
  ctx.save()
  ctx.globalAlpha *= alpha
  ctx.beginPath()
  ctx.roundRect(l.x - 16, l.top - slide - 6, l.w + 32, l.bottom - l.top + 12, 14)
  ctx.fillStyle = '#fff1e4'
  ctx.fill()
  ctx.restore()
}
// A number on its way, with two pale copies behind it
function fly(string, from, to, p, color, size) {
  if (p <= 0 || p >= 1) return
  for (const [late, strong] of [
    [0.1, 0.16],
    [0.05, 0.34],
    [0, 1],
  ]) {
    const q = ease(clamp(0, p - late, 1), 0, 1),
      bend = Math.sin(q * Math.PI) * min(60, abs(to[0] - from[0]) / 4 + 16)
    ctx.save()
    ctx.globalAlpha *= strong
    ctx.font = `640 ${size}px DM, Greek, sans-serif`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.lineJoin = 'round'
    ctx.lineWidth = 5
    ctx.strokeStyle = '#ffffffe0'
    const at = [from[0] + (to[0] - from[0]) * q, from[1] + (to[1] - from[1]) * q - bend]
    ctx.strokeText(string, ...at)
    ctx.fillStyle = color
    ctx.fillText(string, ...at)
    ctx.restore()
  }
}
// A color between two colors
const tint = (a, b, p) =>
  '#' +
  [1, 3, 5]
    .map((n) =>
      Math.round(parseInt(a.slice(n, n + 2), 16) * (1 - p) + parseInt(b.slice(n, n + 2), 16) * p)
        .toString(16)
        .padStart(2, '0'),
    )
    .join('')
const middle = (box) => [(box[0] + box[1]) / 2, (box[2] + box[3]) / 2],
  xs = (t) => (t ? (t.op === 'x' ? [t.id] : [...xs(t.a), ...xs(t.b)]) : []),
  // Lines that slid up under the buttons fade away.
  above = (l, slide) => clamp(0, (l.bottom - slide - (margins.top - 8)) / 26, 1)

export function drawBoard(s) {
  const res = solution(s),
    P = plan(res),
    { i, u } = locate(res.time, s.t),
    slide = i ? P.off[i - 1] + (P.off[i] - P.off[i - 1]) * ease(u, 0.05, 0.85) : 0,
    // Without a film, the first line and its test are all there is.
    still = !res.time.end,
    line = res.lines[i],
    source = i && (res.lines[i - 1].tree.op === 'range' ? i - 1 : line.after)
  // The dots of the paper, counted in pixels from the bottom left
  setView(
    (x) => x,
    (y) => H - y,
    (x) => x,
    (y) => H - y,
  )
  if (gridShown()) dots(28, 28)
  // The headings of the two columns
  for (const way of ['left', 'right']) {
    const first = P.lines.findIndex((l) => l.kind === way)
    if (first >= 0 && first <= i) {
      ctx.save()
      ctx.globalAlpha *= first < i ? 1 : ease(u, 0, 0.15)
      text(`from the ${way}`, P.lines[first].x, P.lines[first].top - slide - 9, {
        size: 13,
        weight: 720,
        color: words[1],
        align: 'left',
      })
      ctx.restore()
    }
  }
  // Every line before the present one is at rest, and paler. The one that is being copied fades slowly.
  P.lines.forEach((l, j) => {
    if (j >= i && !(still && j === 0)) return
    // The line that the copies come from turns pale as they set off, so that they do not fly across dark
    // letters. If it is further up (the second side starts where the first one did), it first comes back,
    // and the line that the last move made turns pale at once.
    const [a] = flying(line),
      pale = 1 - (1 - OLD) * ease(u, a, a + 0.25),
      fade = !i
        ? 1
        : j === source
          ? (j === i - 1 ? 1 : OLD + (1 - OLD) * ease(u, 0, 0.1)) * pale
          : j === i - 1
            ? 1 - (1 - OLD) * ease(u, 0, 0.1)
            : OLD
    const gone =
      j === source && j === i - 1 && res.lines[j].tree.op === 'range' && line.tree.op === 'num'
        ? squeezed(res, P, j)
        : null
    plate(P, res, j, slide, fade * above(l, slide))
    for (const p of parts(P, j, slide))
      draw(
        p,
        // What has just changed turns to ink when the next move begins. The place stays orange.
        j === i - 1 && p.id !== 'lim.at'
          ? tint(tone(P, res, j, j, p), ink, ease(u, 0, 0.3))
          : tone(P, res, j, i, p),
        fade * above(l, slide) * (gone?.has(p.id) ? 1 - ease(u, 0.04, 0.38) : 1),
      )
    tag(P, res, j, slide, fade * above(l, slide), j === i - 1 ? 1 - ease(u, 0, 0.3) : 0)
    // The test of the first line has failed, and the bubble stays.
    if (j === 0 && res.lines[0].test && !still) {
      ctx.save()
      ctx.globalAlpha *= fade * above(l, slide)
      pill(res.lines[0].test.form, l.x + l.w + 14, l.y - slide - 0.29 * l.k)
      ctx.restore()
    }
  })
  const strokes = (n) => (n < i ? 1 : n === i ? ease(u, ...striking(res.lines[n])) : 0)
  for (let j = 0; j < min(i + 1, P.lines.length); j++) struck(P, res, j, slide, strokes)
  if (still || !i) return opening(s, res, P, still ? 1 : u, slide, still)
  move(res, P, i, u, slide, source)
  card(s, res, P, slide, i, u)
}
// The first line is there from the start. Then plugging in fails: the place flies into every x, the
// bubble says 0/0, and the numbers fly back.
function opening(s, res, P, u, slide, still) {
  const l = P.lines[0],
    { test, tree } = res.lines[0],
    all = parts(P, 0, slide),
    place = all.find((p) => p.key === 'lim.at'),
    spots = xs(tree),
    size = 0.9 * l.k,
    string = res.at.text
  if (still) {
    if (test) pill(test.form, l.x + l.w + 14, l.y - 0.29 * l.k)
    return card(s, res, P, slide, 0, 1)
  }
  const cover = test ? ease(u, 0.1, 0.4) * (1 - ease(u, 0.7, 0.95)) : 0
  for (const p of all) draw(p, tone(P, res, 0, 0, p), spots.includes(p.id) ? 1 - 0.88 * cover : 1)
  if (test) {
    const home = [place.x + place.w / 2, place.y - 0.26 * place.z]
    spots.forEach((id, n) => {
      const there = middle(spot(l.f, id, l.x, l.y - slide, l.k)),
        go = ease(u, 0.1 + 0.05 * n, 0.4 + 0.05 * n),
        back = ease(u, 0.7 + 0.04 * n, 0.95 + 0.04 * n)
      if (go < 1) fly(string, home, there, go, words[0], size)
      else if (back <= 0) text(string, ...there, { size, weight: 640, color: words[0] })
      else fly(string, there, home, back, words[0], size)
    })
    pill(test.form, l.x + l.w + 14, l.y - 0.29 * l.k, ease(u, 0.45, 0.62))
  }
  card(s, res, P, slide, 0, u)
}
// The move into line i: first the strike, then the copies fly to their new places.
function move(res, P, i, u, slide, source) {
  const line = res.lines[i],
    from = P.lines[source],
    old = new Map(parts(P, source, slide).map((p) => [p.key, p])),
    all = parts(P, i, slide),
    [a, b] = flying(line),
    order = [...all].sort((p, q) => p.x - q.x),
    rank = new Map(order.map((p, n) => [p, n / max(1, order.length - 1)])),
    alpha = above(P.lines[i], slide),
    flow = P.flows[i],
    tail = res.lines[source].tree.op === 'range' && line.tree.op === 'num'
  // Both ends of the squeeze turn into 0 first.
  if (tail) ends(res, P, source, slide, u)
  // A new part grows out of the part that it comes from, and the place flies into the x that it replaces.
  const start = (p) => {
    const id = flow?.from?.[p.id],
      lit = P.plug[i].has(p.id) && old.get('lim.at'),
      box = id && spot(from.f, id, from.x, from.y - slide, from.k)
    if (!box) return null
    const [cx, cy] = lit ? [lit.x + lit.w / 2, lit.y - 0.26 * lit.z] : middle(box),
      [bx, by] = [p.x + p.w / 2, 'y' in p ? p.y - 0.26 * p.z : (p.y0 + p.y1) / 2]
    return shift(p, cx - bx, cy - by)
  }
  const wait = tail ? 0.45 : 0
  plate(P, res, i, slide, ease(u, a, b) * alpha)
  for (const p of all) {
    const span = b - a - wait,
      begin = a + wait + 0.22 * span * rank.get(p),
      q = ease(u, begin, begin + 0.78 * span),
      color = tone(P, res, i, i, p),
      before = old.get(p.key),
      origin = !before && start(p)
    if (q <= 0) continue
    if (before) {
      const mix = blend(before, p, q)
      if (before.s !== undefined && before.s !== p.s) {
        draw({ ...mix, s: before.s }, color, (1 - q) * alpha)
        draw(mix, color, q * alpha)
      } else draw(mix, color, alpha)
    } else if (origin) draw(blend(origin, p, q), color, ease(q, 0, 0.45) * alpha)
    else draw(shift(p, 0, 6 * (1 - q)), color, ease(q, 0.15, 1) * alpha)
  }
  tag(P, res, i, slide, ease(u, 0.3, 0.7) * alpha, 1)
  verdict(res, P, i, u, slide)
}
// The parts of the two ends of a squeeze
const squeezed = (res, P, j) => {
  const { lo, hi } = res.lines[j].tree,
    all = new Set()
  for (const t of [lo, hi]) for (const id of ownIds(t)) all.add(id)
  return all
}
const ownIds = (t) => (t ? [t.id, ...ownIds(t.a), ...ownIds(t.b)] : [])
// −|x| ≤ x sin(1/x) ≤ |x|: both ends turn into 0, and the middle has no choice.
function ends(res, P, j, slide, u) {
  const { f, x, y, k } = P.lines[j],
    { lo, hi } = res.lines[j].tree,
    p = ease(u, 0.04, 0.38)
  for (const t of [lo, hi]) {
    const [cx, cy] = middle(spot(f, t.id, x, y - slide, k))
    ctx.save()
    ctx.globalAlpha *= p
    text('0', cx, cy, { size: k * 0.95, weight: 640, color: words[0] })
    ctx.restore()
  }
}
// The two sides come together in the verdict: their results move to the middle and fade away.
function verdict(res, P, i, u, slide) {
  const l = P.lines[i],
    p = ease(u, 0.05, 0.5)
  // The lines of the sides that come together. A verdict without them has nothing to bring.
  for (const j of (res.lines[i].join ?? []).filter(Number.isInteger)) {
    const box = P.lines[j],
      [bx, by] = [box.x + box.w / 2, box.y - 0.29 * box.k],
      [tx, ty] = [l.x + l.w / 2, l.y - 0.29 * l.k]
    for (const part of parts(P, j, slide))
      draw(
        shift(part, (tx - bx) * p, (ty - by) * p),
        tone(P, res, j, j, part),
        0.45 * (1 - ease(u, 0.35, 0.55)) * ease(u, 0, 0.2),
      )
  }
}
// The name of the rule, small, at the right end of the line. The present one is purple, and when the next
// move begins, it turns gray (`present` is 1 for purple and 0 for gray).
function tag(P, res, j, slide, alpha, present) {
  const l = P.lines[j],
    rule = res.lines[j]?.rule
  // The heading of a column already says that, and the verdict has no rule of its own.
  if (
    !rule ||
    alpha < 0.05 ||
    narrow() ||
    l.kind === 'verdict' ||
    (l.kind !== 'main' && rule === 'Look at each side')
  )
    return
  const w = rule.split(' '),
    // A long name breaks where both lines are about as long.
    cut =
      rule.length > 11 && w.length > 1
        ? w
            .map((_, n) => n)
            .slice(1)
            .reduce(
              (best, n) =>
                Math.max(w.slice(0, n).join(' ').length, w.slice(n).join(' ').length) <
                Math.max(w.slice(0, best).join(' ').length, w.slice(best).join(' ').length)
                  ? n
                  : best,
              1,
            )
        : 0,
    lines = cut ? [w.slice(0, cut).join(' '), w.slice(cut).join(' ')] : [rule],
    x = l.kind === 'main' || !P.columns ? l.edge + 76 : l.edge - 4,
    c = P.card
  const y = l.y - slide - 0.29 * l.k
  // The picture of the curve is not covered. The panel has the name of the rule anyway.
  if (c && x > c.x && y > c.y - 16 && y < c.y + c.h + 16) return
  ctx.save()
  ctx.globalAlpha *= alpha
  lines.forEach((string, n) =>
    text(string, x, y + (n - (lines.length - 1) / 2) * 14, {
      size: 11.5,
      weight: 650,
      color: tint(gray, purple, present),
      align: 'right',
    }),
  )
  ctx.restore()
}
// The small picture of the curve: the same in every line, because all lines are the same curve
function card(s, res, P, slide, i, u) {
  const c = P.card
  if (!c) return
  const f = known(s).f,
    inf = far(res.at),
    a = res.at.value,
    [x0, x1] = inf ? (inf > 0 ? [2, 42] : [-42, -2]) : [a - 1.2, a + 1.2],
    ys = Array.from({ length: 81 }, (_, n) => f(x0 + ((x1 - x0) * n) / 80)),
    good = ys.filter(Number.isFinite).sort((p, q) => p - q)
  let hide = 0
  P.lines.slice(0, i + 1).forEach((l) => {
    if (l.x + l.w > c.x - 10)
      hide = max(hide, clamp(0, (min(l.bottom - slide, c.y + c.h) - max(l.top - slide, c.y)) / 16, 1))
  })
  if (!good.length || hide >= 1) return
  const pick = (q) => good[Math.round((good.length - 1) * q)],
    shown = [pick(0.04), pick(0.96)],
    value = res.limit.kind === 'number' ? res.limit.value : null
  if (value !== null) shown.push(value)
  let [lo, hi] = [min(...shown), max(...shown)]
  const air = max((hi - lo) * 0.2, 1e-6 + 0.05 * abs(hi))
  ;[lo, hi] = [lo - air, hi + air]
  const [px, py, pw, ph] = [c.x + 12, c.y + 12, c.w - 24, c.h - 34],
    X = (x) => px + ((x - x0) / (x1 - x0)) * pw,
    Y = (y) => py + (1 - (y - lo) / (hi - lo)) * ph
  ctx.save()
  ctx.globalAlpha *= 1 - hide
  ctx.beginPath()
  ctx.roundRect(c.x, c.y, c.w, c.h, 12)
  ctx.fillStyle = '#ffffffee'
  ctx.fill()
  ctx.strokeStyle = '#e4e4ee'
  ctx.lineWidth = 1
  ctx.stroke()
  ctx.beginPath()
  ctx.rect(px - 4, py - 4, pw + 8, ph + 8)
  ctx.clip()
  // The two sides of the curve change their colors gradually when the next side begins.
  const sideOf = (n) => res.way || WAY[res.lines[n].side],
    color = (way, x) => (way && !inf ? (x < a === way < 0 ? marks[1] : '#d9d1ff') : purple),
    change = ease(u, 0, 0.15),
    paint = (x) => tint(color(sideOf(max(0, i - 1)), x), color(sideOf(i), x), change)
  ctx.lineWidth = 2.4
  ctx.lineCap = ctx.lineJoin = 'round'
  let pen = null
  ys.forEach((y, n) => {
    const x = x0 + ((x1 - x0) * n) / 80
    if (!Number.isFinite(y) || y < lo - 2 * (hi - lo) || y > hi + 2 * (hi - lo)) return void (pen = null)
    if (pen && abs(y - pen.y) > 0.6 * (hi - lo)) pen = null
    if (pen) {
      ctx.beginPath()
      ctx.strokeStyle = paint((x + pen.x) / 2)
      ctx.moveTo(X(pen.x), Y(pen.y))
      ctx.lineTo(X(x), Y(y))
      ctx.stroke()
    }
    pen = { x, y }
  })
  ctx.restore()
  // The axis, with the place on it and the hole of the curve
  ctx.save()
  ctx.globalAlpha *= 1 - hide
  ctx.strokeStyle = '#aeadc4'
  ctx.lineWidth = 1.2
  ctx.beginPath()
  ctx.moveTo(px, c.y + c.h - 18)
  ctx.lineTo(px + pw, c.y + c.h - 18)
  ctx.stroke()
  if (!inf) {
    ctx.strokeStyle = marks[0]
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.moveTo(X(a), c.y + c.h - 23)
    ctx.lineTo(X(a), c.y + c.h - 13)
    ctx.stroke()
    text(res.at.text, X(a), c.y + c.h - 6, { size: 11.5, weight: 700, color: words[0] })
    if (value !== null) {
      const closed = res.lines
          .slice(0, i + 1)
          .some(({ gone }, n) => (n < i ? gone?.length : n === i && gone?.length && u > 0.34)),
        open = !Number.isFinite(f(a)),
        // At the end the dot turns orange and the height line comes, but not in one single picture.
        done = ease(s.t, 0.97 * res.time.end, res.time.end)
      if (done) {
        ctx.save()
        ctx.globalAlpha *= done
        ctx.setLineDash([3, 4])
        ctx.strokeStyle = marks[0]
        ctx.beginPath()
        ctx.moveTo(px, Y(value))
        ctx.lineTo(X(a), Y(value))
        ctx.stroke()
        ctx.restore()
      }
      ctx.beginPath()
      ctx.arc(X(a), Y(value), 4.5, 0, 7)
      ctx.fillStyle = open && !closed ? '#fff' : tint(purple, marks[0], done)
      ctx.fill()
      ctx.strokeStyle = closed ? tint(purple, marks[0], done) : purple
      ctx.lineWidth = 2.2
      ctx.stroke()
      const ring = closed && i && res.lines[i].gone?.length ? ease(u, 0.34, 0.8) : 0
      if (ring > 0 && ring < 1) {
        ctx.globalAlpha *= 1 - ring
        ctx.beginPath()
        ctx.arc(X(a), Y(value), 4.5 + 9 * ring, 0, 7)
        ctx.strokeStyle = purple
        ctx.lineWidth = 1.6
        ctx.stroke()
      }
    }
  } else {
    // x goes to ∞: the end of the curve, with a sign that is drawn
    const end = row(inf > 0 ? arrow(1, 'to') : word('−', 1, 'to'), gap(0.1), infinity(1, 'far'))
    for (const p of setAt(end, c.x + c.w / 2 - 7 * end.w, c.y + c.h - 6, 14)) draw(p, words[0])
  }
  ctx.restore()
}

// ── Words ───────────────────────────────────────────────────────────────────
const rules = {
  'Plug in': 'Nothing breaks here, so put the place in',
  Factor: 'Both parts are 0 at the place: factor them',
  Cancel: 'The same factor on top and bottom cancels',
  'Common denominator': 'Give both fractions the same bottom',
  Conjugate: 'The conjugate gets rid of the root',
  Rewrite: 'Say the same thing in a way that helps',
  'Known limit': 'Use a limit that people know',
  'Divide by the highest power': 'Far out, only the highest power counts',
  Squeeze: 'Trapped between two heights that meet',
  "L'Hospital's rule": 'Differentiate the top and the bottom',
  'Look at each side': 'Look at x from one side, then the other',
}
const endings = { up: 'The heights grow without end: ∞', down: 'The heights fall without end: −∞' }
function caption(s, res) {
  const { i } = locate(res.time, s.t),
    end = s.t >= res.time.end,
    { limit, at } = res,
    here = at.text
  if (cannot(res)) return 'No rule here solves this one'
  if (end)
    return limit.kind === 'number'
      ? `The limit is ${limit.text}`
      : (endings[limit.kind] ?? 'The two sides disagree: no limit')
  if (!s.t) return `x comes close to ${here}. Where do the heights head?`
  const line = res.lines[i]
  if (!i)
    return line.test ? `Put ${here} in for x: ${line.test.form}. No answer` : `Put ${here} in for x and see`
  return rules[line.rule] ?? line.rule
}
// tan and its family shoot up at every pole, and so does anything with a wave in the bottom. Between
// the poles, the heights do not head for a number.
const poles = (t) =>
  !!t &&
  ((t.op === 'f' && ['tan', 'sec', 'csc', 'cot'].includes(t.name)) ||
    (t.op === '/' && !!features(t.b).wave) ||
    poles(t.a) ||
    poles(t.b))
// The present move, as a heading and a sentence
function step(s, res) {
  const { i } = locate(res.time, s.t),
    first = res.lines[0],
    here = res.at.text
  if (cannot(res)) {
    const near = heights(known(s).own, res),
      about =
        near.kind === 'number' && !poles(known(s).tree)
          ? ` The heights head for about ${written({ value: near.value }).replace(/^[=≈] /, '')}, but that is only numbers, no proof.`
          : ''
    return ['No rule fits', `This limit is out of reach of the rules on this page.${about}`]
  }
  if (!s.t || !i)
    return [
      'Plug in first',
      first.test
        ? `Plugging in ${here} gives ${first.test.text}. That ${first.test.form === 'no value' ? 'has no value' : `is ${first.test.form}`}, and it says nothing.`
        : res.lines[1]?.rule === 'Plug in'
          ? `Put ${here} in for x. Nothing breaks, so that is all it takes.`
          : far(res.at)
            ? '∞ is no number that can be put in for x. So another move comes first.'
            : `Put ${here} in for x. That alone does not give the limit here${res.lines[1]?.rule === 'Look at each side' ? ', because the two sides need a look of their own' : ''}.`,
    ]
  return [res.lines[i].rule, res.lines[i].says]
}
function update(s) {
  const res = solution(s),
    { i } = locate(res.time, s.t),
    [title, says] = step(s, res),
    end = s.t >= res.time.end && !cannot(res),
    { kind, text: name, value } = res.limit,
    answer = !end
      ? '= ?'
      : kind === 'number'
        ? written({ value, name: /^−?\d+$/.test(name) ? undefined : name })
        : kind === 'none'
          ? 'does not exist'
          : `= ${name}`,
    one = res.way
  put(
    '#numbers',
    formulaBox(
      `${lim(res.at.text, one)} f(x) <em style="color:${words[0]}">${answer}</em>`,
      11 + answer.length,
    ),
  )
  put('#step-title', title)
  put('#step-text', says)
  put(
    '#moves',
    res.lines
      .slice(0, cannot(res) ? 1 : i + 1)
      .map((line) => `<li>${line.rule ? line.rule + ': ' : ''}${line.text}</li>`)
      .join(''),
  )
  for (const [name, way] of Object.entries(WAY)) {
    const button = $('#side-' + name)
    button.setAttribute('aria-pressed', way === s.only)
    button.disabled = !!far(res.at)
  }
  return { state: caption(s, res), warn: cannot(res), tip: '', code: boardCode(s) }
}
export function openBoard(s) {
  begin(s, {
    example: { text: '(x² − 1)/(x − 1)', x0: 1, place: '1', only: 0 },
    examples: {
      simpler: ['Make it simpler', simpler],
      familiar: ['Known limits', familiar],
      sides: ['Each side', eachSide],
      far: ['Far out', faraway],
    },
    look: () => ({
      tools: '',
      picture:
        'A blackboard. The limit is worked out line by line, and every line is the same function written in another way. A small picture of the curve shows the hole that the lines close.',
      insight: insight,
    }),
    panel:
      () => `<div class="where"><label class="field"><span>x →</span><input id="place" aria-label="The place that x comes close to" autocomplete="off" autocapitalize="off" spellcheck="false" aria-describedby="oops"></label>
      <div class="sides" role="group" aria-label="Side">${[
        ['left', '←', 'From the left'],
        ['both', '↔', 'From both sides'],
        ['right', '→', 'From the right'],
      ]
        .map(
          ([id, sign, label]) =>
            `<button class="tool" id="side-${id}" aria-label="${label}" title="${label}">${sign}</button>`,
        )
        .join('')}</div></div>
      <div id="numbers"></div>
      <div class="step"><div aria-live="polite"><h2 id="step-title"></h2><p class="explanation" id="step-text"></p></div></div>
      <ol class="unseen" id="moves" aria-label="All lines so far"></ol>`,
    bind,
    film,
    stops,
    update,
    pick: () => ({ ...fresh, away: s.x0 }),
    fresh,
    tasks,
  })
}
const fresh = { only: 0 }
function bind(s) {
  bindField(
    s,
    'place',
    () => where(s),
    (p) => {
      if (!p.inf && abs(p.n) > 1000) return 'That is too far out. Type ∞ for that.'
      touch(s, p.inf ? { place: p.text, away: s.x0 } : { place: p.text, x0: p.n, own: true })
    },
    { read: readPlace },
  )
  for (const [name, way] of Object.entries(WAY)) $('#side-' + name).onclick = () => touch(s, { only: way })
}
const insight = `<h2>How to take a limit when plugging in fails</h2><p>Try the easy thing first: put the place in for x. If the function is continuous there, you are done, and the board shows that in two short lines. Often it is not. <strong>0/0</strong> says nothing, because the top and the bottom both shrink, and what counts is how fast. A number over 0 says something else: the heights run away, and the signs decide. A limit can come from the left or from the right, and if the two sides disagree, the limit does not exist.</p><p>The big idea is that a limit looks <strong>next to</strong> the place and never at it. So every change that keeps the function the same for x next to the place is allowed, even if it fills in the hole at the place itself. You can factor x − 1 out of x² − 1 and cancel it, or multiply by the conjugate to get rid of a root. The curve is the same, only the hole is gone. Then plugging in works.</p><p>The known limits are a small dictionary. When u heads for 0, sin(u)/u, tan(u)/u, arcsin(u)/u, arctan(u)/u, ln(1 + u)/u and (eᵘ − 1)/u all head for 1, (1 − cos u)/u² heads for 1/2, (aᵘ − 1)/u for ln(a), and (1 + u)^(1/u) heads for e. The u can be any part, such as 3x, so the trick is to write the function in that shape.</p><p><strong>Far out</strong>, only the highest power counts. And a part that stays between two heights, times a part that heads for 0, is <strong>squeezed</strong> to 0.</p><p>L'Hospital's rule comes last. When plugging in gives 0/0 or ∞/∞, differentiate the top and the bottom, each on its own, and if the new quotient has a limit, that is the limit of the old one. It can be long. This page never guesses: it writes a limit only when every step is exact, and when no rule fits, it says so.</p>`


// ── Questions ───────────────────────────────────────────────────────────────
// The name of a move on a button
export const short = (rule) =>
  ({
    'Divide by the highest power': 'Highest power',
    "L'Hospital's rule": "L'Hospital",
    'Look at each side': 'Each side',
  })[rule] ?? rule
const reads = (s, text) => s.text.replace(/\s|·/g, '') === text.replace(/\s|·/g, ''),
  examples = [...simpler, ...familiar, ...eachSide, ...faraway],
  // The first sentence is short enough for a button.
  brief = (says) => (says.length < 100 ? says : says.split('. ')[0].replace(/\.$/, '') + '.'),
  plugOnly = (res) =>
    !cannot(res) && res.limit.kind === 'number' && res.lines.slice(1).every(({ rule }) => rule === 'Plug in'),
  kinds = ['number', 'up', 'down']
// What a function is made of, so that a move that cannot help can say why
function features(tree) {
  const names = new Set(),
    walk = (t) => {
      if (!t) return
      if (t.op === 'f') names.add(t.name)
      if (t.op === '^' && (t.b.q > 1 || !Number.isInteger(t.b.v))) names.add('sqrt')
      if (t.op === '^' && t.b.op !== 'num') names.add('exp')
      walk(t.a)
      walk(t.b)
    }
  walk(tree)
  const has = (list) => list.find((name) => names.has(name))
  return {
    root: has(['sqrt', 'cbrt']),
    wave: has(['sin', 'cos', 'tan', 'sec', 'csc', 'cot', 'asin', 'acos', 'atan']),
    grows: has(['exp', 'ln', 'log']),
  }
}
// Which move helps first? The answers to choose from: that of an example, or some for a typed function.
// A move is only a wrong answer if it cannot help here, never if it would work as well.
function moveChips(s) {
  const res = solution(s)
  if (cannot(res) || res.lines.length < 2) return null
  const example = examples.find(({ text, place }) => reads(s, text) && place === where(s))
  if (example && bank[example.name])
    return bank[example.name].map(([label, ...rest]) => [short(label), ...rest])
  const right = res.lines[1].rule,
    { test } = res.lines[0],
    here = res.at.text,
    out = far(res.at),
    { root, wave, grows } = features(known(s).tree),
    wrong = [
      right !== 'Plug in' &&
        (test || out) && [
          'Plug in',
          test
            ? `Plugging in ${here} gives ${test.form}. That says nothing.`
            : '∞ is no number that you can put in for x.',
        ],
      right !== 'Conjugate' && !root && ['Conjugate', 'There is no root here, so there is no conjugate.'],
      right !== 'Known limit' &&
        !wave &&
        !grows && ['Known limit', 'The known limits are about sin, eˣ and ln. There are none here.'],
      right !== 'Divide by the highest power' &&
        !out && ['Divide by the highest power', `That helps far out. Here, x stays close to ${here}.`],
      right !== 'Factor' &&
        (wave || grows) && [
          'Factor',
          `There is nothing to factor: ${grows === 'exp' && !wave ? 'a power with x in the exponent' : (wave ?? grows)} is no polynomial.`,
        ],
      right === 'Plug in' && ["L'Hospital's rule", 'It is for 0/0 or ∞/∞. Here, plugging in gives a number.'],
    ]
      .filter(Boolean)
      .slice(0, 3)
  if (!wrong.length) return null
  const list = [...wrong, [right, brief(res.lines[1].says), true]].map(([label, ...rest]) => [
      short(label),
      ...rest,
    ]),
    turn = (s.text.length + here.length) % list.length
  return [...list.slice(turn), ...list.slice(0, turn)]
}
const sayMove = (s) => {
  const res = solution(s),
    { test } = res.lines[0]
  return test
    ? `Plugging in ${res.at.text} gives ${test.form}. What helps here?`
    : res.lines[1]?.rule === 'Plug in'
      ? `What is the first move at x = ${res.at.text}?`
      : `Plugging in is not enough at x = ${res.at.text}. What helps?`
}
// What cancels next? The factors of the line before the Cancel line
const nodes = (t, id) => (t ? (t.id === id ? t : (nodes(t.a, id) ?? nodes(t.b, id))) : null),
  factors = (t) => (t.op === '*' ? [...factors(t.a), ...factors(t.b)] : [t]),
  contains = (t, id) => !!nodes(t, id)
function cancelChips(s) {
  const res = solution(s),
    line = res.lines.find(({ gone }) => gone?.length >= 2),
    before = line && res.lines[line.after]
  if (!before || before.tree.op !== '/') return null
  const [top, bottom] = [before.tree.a, before.tree.b].map(factors),
    right = nodes(before.tree, line.gone[0]),
    named = new Set(line.gone.map((id) => write(nodes(before.tree, id)))),
    text = write(right),
    wrong = [...top.map((t) => [t, 'top']), ...bottom.map((t) => [t, 'bottom'])].filter(
      ([t]) => !line.gone.some((id) => contains(t, id)) && !named.has(write(t)),
    )
  if (!wrong.length) return null
  const itself = Number.isFinite(res.at.value) ? ` A limit never looks at x = ${res.at.text} itself.` : ''
  return [
    ...wrong
      .slice(0, 2)
      .map(([t, side]) => [
        write(t),
        `${write(t)} is only on the ${side}. There is nothing to cancel it with.`,
      ]),
    [text, `${text} is on the top and on the bottom, so it cancels.${itself}`, true],
  ].sort(([a], [b]) => a.length - b.length || a.localeCompare(b))
}
// The side that gives a limit, when both together give none
const oneSide = (s) => {
  const [l, r] = [-1, 1].map((way) => solution(s, way).limit)
  return kinds.includes(r.kind) ? 1 : kinds.includes(l.kind) ? -1 : 0
}
const places = [0, 1, 2, -1, 3, -2, 0.5, 4, -3, 5, 10]
// A place next to the open one where plugging in works
const easy = (s) =>
  [s.x0, ...places].find((x0) => plugOnly(solution({ ...s, place: '', x0, away: null })))
const five = (s) => {
  const at = where(s)
  return far(solution(s).at)
    ? '5x/x'
    : at === '0'
      ? '5x/x'
      : `5(x ${at[0] === '−' ? '+ ' + at.slice(1) : '− ' + at})/(x ${at[0] === '−' ? '+ ' + at.slice(1) : '− ' + at})`
}
const fiveDone = (s) => {
  const res = solution(s),
    { test } = res.lines[0]
  return (
    !cannot(res) &&
    res.limit.kind === 'number' &&
    res.limit.value === 5 &&
    (far(res.at) ? known(s).tree.op === '/' : test?.form === '0/0')
  )
}
const tasks = [
  {
    first: true,
    when: (s) => !!moveChips(s),
    says: sayMove,
    chips: moveChips,
  },
  {
    when: (s) => !!cancelChips(s),
    says: () => 'What cancels next?',
    chips: cancelChips,
  },
  {
    when: (s) => s.only === 0 && !far(solution(s).at) && solution(s).limit.kind === 'none' && !!oneSide(s),
    says: () => 'Choose one side so that the limit exists.',
    done: (s) => {
      const res = solution(s)
      if (!s.only || !kinds.includes(res.limit.kind)) return false
      const other = solution(s, -s.only).limit
      return `From the ${s.only < 0 ? 'left' : 'right'}, the heights head for ${res.limit.text}. ${other.kind === 'none' ? 'The other side has no heights' : `The other side goes to ${other.text}`}, so both sides together have no limit.`
    },
    solve: (s) => ({ only: oneSide(s) }),
  },
  {
    when: (s) => !far(solution(s).at) && !plugOnly(solution(s)) && easy(s) !== undefined,
    says: () => 'Find a place where plugging in simply works.',
    done: (s) =>
      plugOnly(solution(s)) &&
      `At x = ${where(s)}, nothing breaks. Plugging in gives the limit, and f is continuous there.`,
    solve: (s) => ({ x0: easy(s), place: '', own: true }),
  },
  {
    // If no other question fits, this one does.
    when: (s) => !fiveDone(s),
    says: (s) =>
      far(solution(s).at)
        ? 'Type a quotient that gives ∞/∞ far out, but heads for 5.'
        : `Type a function that gives 0/0 at ${where(s)}, but heads for 5.`,
    done: (s) => fiveDone(s) && `${far(solution(s).at) ? '∞/∞' : '0/0'} can be any number. Here it is 5.`,
    solve: (s) => ({ text: five(s), own: true }),
  },
  {
    when: (s) => !solution(s).lines.some(({ rule }) => rule === 'Conjugate'),
    says: () => 'Type a limit that needs the conjugate.',
    done: (s) =>
      solution(s).lines.some(({ rule }) => rule === 'Conjugate') &&
      'The conjugate turns √a − b into a plain part: (a − b)(a + b) = a² − b².',
    solve: () => ({ text: '(√(x + 4) − 2)/x', x0: 0, place: '0', only: 0, own: true }),
  },
]

// ── Python ──────────────────────────────────────────────────────────────────
// Plug in, factor, cancel, and then the limits of SymPy, which say the same as the board
export function boardCode(s) {
  const res = solution(s),
    out = far(res.at),
    // The place as the page has it, such as 1/3 or √2, and not as a number that is nearly the same
    at = out ? (out > 0 ? 'sp.oo' : '-sp.oo') : python(placeOf(res.at.text).tree),
    way = res.way
  return `${pythonStart(s)}
x0 = ${at}   # the place
${
  out
    ? `
# Far out, the numbers show where the heights are heading.
for n in (10, 100, 1000, 10000):
    print("x =", ${out < 0 ? '-n' : 'n'}, " f(x) =", sp.N(f.subs(x, ${out < 0 ? '-n' : 'n'})))`
    : `
# 1. Plug in first. If the top and the bottom are both 0, that says nothing.
top, bottom = sp.fraction(sp.together(f))
print("Plug in:", top.subs(x, x0), "/", bottom.subs(x, x0))

# 2. Factor, and cancel what stands on the top and on the bottom.
try:
    simpler = sp.cancel(sp.factor(f))
    print("Simpler:", simpler)
    print("Plug in again:", simpler.subs(x, x0))
except Exception as problem:
    print("There is nothing to cancel:", problem)`
}

# ${out ? '' : '3. '}SymPy finds the exact limit.
def limit(side=None):
    try:
        # A root or a logarithm has no values on the other side of 0.
        if side and sp.sympify(x0).is_finite and f.subs(x, x0 + (1 if side == "+" else -1) * sp.Rational(1, 10**6)).is_real is False:
            return "does not exist"
        found = sp.limit(f, x, x0, side) if side else sp.limit(f, x, x0)
    except Exception:
        return "SymPy cannot say"
    # A wave between two heights has no limit, and a Limit(...) that is still there is no answer.
    return "does not exist" if found.has(sp.AccumBounds) else "SymPy cannot say" if found.has(sp.Limit) else found
${
  out || way
    ? `print("Limit:", limit(${out ? '' : way < 0 ? '"-"' : '"+"'}))`
    : `left, right = limit("-"), limit("+")
print("From the left:", left, " from the right:", right)
print("Limit:", left if left == right else "does not exist")`
}`
}
