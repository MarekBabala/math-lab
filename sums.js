// Calculus, second part. Thin strips add up to an area. One film shows how far the left and the
// right sum can be apart, and another one where the rule of Simpson comes from.
import {
  ink,
  gray,
  marks,
  words,
  tints,
  clamp,
  ease,
  mix,
  ctx,
  view,
  sheet,
  at,
  corners,
  line,
  path,
  dot,
  text,
  tag,
  narrow,
} from './paper.js'
import { show, formulaBox, measures, facts, put } from './lesson.js'
import { polynomial } from './functions.mjs'
import { strips, lid, total, nature, gauss } from './numeric.mjs'
import {
  known,
  now,
  areaOf,
  areaName,
  areaText,
  problem,
  rescue,
  slopeOf,
  heights,
  graph,
  drawn,
  fill,
  under,
  slip,
  fly,
  field,
  dial,
  bindDial,
  bindEnds,
  endGrips,
  begin,
  touch,
  nice,
  small,
  equals,
  inside,
  integral,
  rugged,
  pythonStart,
  pythonArea,
  pythonNumber,
} from './calculus.js'
import { openTable, drawTable, tableCode, pickTable } from './table.js'

const { abs, max, min, round, sign } = Math,
  real = Number.isFinite,
  names = { left: 'Left', right: 'Right', mid: 'Midpoint', trap: 'Trapezoid', simpson: 'Simpson' },
  letters = { left: 'L', right: 'R', mid: 'M', trap: 'T', simpson: 'S' },
  low = (n) => [...String(n)].map((d) => '₀₁₂₃₄₅₆₇₈₉'[d]).join('')
let grips

// Simpson takes two strips at a time.
const count = (s) => (s.rule === 'simpson' ? max(2, 2 * Math.ceil(s.n / 2)) : s.n),
  // Two films: one for the staircases, and one for the lids
  stairs = (s) => s.rule === 'left' || s.rule === 'right',
  // Few strips are easier to follow in a film.
  few = (s) => clamp(2, s.n, 6)

export function openSums(s) {
  if (s.table) return openTable(s)
  begin(s, {
    example: { text: 'x²', from: 0, to: 2 },
    tables: true,
    table: pickTable,
    look: () => ({
      tools: Object.entries(names)
        .map(
          ([rule, name]) =>
            `<button class="tool" data-rule="${rule}" ${rule === 'simpson' ? 'title="Not in the AP course, but far too good to leave out"' : ''}>${name}</button>`,
        )
        .join(''),
      picture:
        'The graph of f with labeled x- and y-axes. Strips between the two ends of the area stand for the area under the curve.',
      insight: `<h2>Add up thin strips</h2><p>Cut the area into strips, read one height for each of them, and add up height times width. That is a <strong>Riemann sum</strong>. The rule says where to read: at the left end, at the right end or in the middle. The trapezoid takes the average of both ends. What lies below the x-axis counts as negative, so the sums give the net area.</p><p>For a curve that only climbs, the left sum is too low and the right sum is too high, so the area is trapped between them. How far can they be apart? Slide the boxes between the two staircases into one column. It is as wide as one strip, and as tall as the curve climbs. For an area from a to b, that is <span class="math">R − L = Δx · (f(b) − f(a))</span>. Cut the strips in half, and the column is half as wide. So both sums close in on one number. It is called the <strong>definite integral</strong>, ${integral('a', 'b', 'f(x) dx')}.</p><p>Simpson’s rule puts a parabola on top of every two strips. Its sum is ⅔ of a midpoint sum and ⅓ of a trapezoid sum, both with strips twice as wide. It is not part of the AP course.</p>`,
    }),
    panel:
      () => `<div class="fields">${field('from', 'from')}${field('to', 'to')}</div><div id="numbers"></div>
      <div class="params">${dial('n', 'Number of strips n', 1, 100, 1, 1)}</div>`,
    bind,
    film,
    update,
    tasks,
  })
}
function film(s) {
  const f = now(s),
    works = problem(s)
      ? false
      : stairs(s)
        ? real(total(strips(f, s.from, s.to, few(s) * 32, 'trap')))
        : [s.from, (s.from + s.to) / 2, s.to].every((x) => real(f(x)))
  return stairs(s)
    ? { name: 'Squeeze', end: works ? 16 : 0 }
    : { name: s.rule === 'simpson' ? 'Build Simpson' : 'Tilt the lid', end: works ? 13.5 : 0 }
}
function bind(s) {
  document.querySelectorAll('[data-rule]').forEach((b) => {
    b.onclick = () => touch(s, { rule: b.dataset.rule })
  })
  bindEnds(s)
  bindDial(
    s,
    'n',
    () => (s.t ? (stairs(s) ? halves(s).many : 2) : count(s)),
    (n) => {
      if (n < 1 || n !== round(n)) return 'Type a whole number, such as 10.'
      touch(s, { n })
    },
  )
  grips = endGrips(s)
}

// ── The panel ───────────────────────────────────────────────────────────────
// Smaller than this, an error is only what rounding leaves.
const noise = (size) => 1e-12 * (1 + abs(size))
// Too low or too high, and why. The reason counts only if it fits the error.
function verdict(s, f, list, off, exact) {
  const { rule, from, to } = s,
    { rises, falls, up, down, line, breaks } = nature(f, from, to)
  if (abs(off) < noise(exact)) return 'Exactly right' + exactly(s, f, list)
  const word = off < 0 ? 'Too low' : 'Too high',
    [way, why] =
      {
        left:
          (rises && [-1, 'f climbs, so every left end is a low end']) ||
          (falls && [1, 'f falls, so every left end is a high end']),
        right:
          (rises && [1, 'f climbs, so every right end is a high end']) ||
          (falls && [-1, 'f falls, so every right end is a low end']),
        mid:
          (up && [-1, 'f bends up, so it lies above its tangent lines']) ||
          (down && [1, 'f bends down, so it lies below its tangent lines']),
        trap:
          (up && [1, 'f bends up, so it sags below the slanted lids']) ||
          (down && [-1, 'f bends down, so it bulges above the slanted lids']),
      }[rule] || []
  if (way === sign(off)) return `${word}: ${why}`
  if (breaks) return `${word}: no lid can follow the jump of f`
  if (rule === 'simpson') {
    // Compared with everything that f encloses, above and below the axis
    const all = total(strips((x) => abs(f(x)), from, to, 200, 'mid'))
    return abs(off) < 0.01 * all
      ? `${word}, but only a little: parabolas follow the curve well`
      : `${word}: the parabolas cannot follow this curve yet`
  }
  // Without a value everywhere, nobody knows what f does.
  if (line === undefined) return word
  return /left|right/.test(rule)
    ? `${word}, by luck: f climbs and falls here`
    : `${word}, by luck: f bends both ways here`
}
// Is every single strip right, or do their errors cancel each other?
function exactly(s, f, list) {
  const powers = polynomial(known(s).own)
  if (powers?.length < 3 && /mid|trap|simpson/.test(s.rule)) return ': the curve is a straight line'
  if (powers?.length < 5 && s.rule === 'simpson') return ', as for every polynomial up to x³'
  const each = list.every(({ a, b, area }) => {
    const { value } = gauss(f, a, b)
    return abs(area - value) < noise(value)
  })
  return each ? ', in every single strip' : ', because the errors of the strips cancel each other'
}
const stairCaptions = [
    [0, () => 'Left sum: every strip is as high as its left end'],
    [3, () => 'Right sum: every strip is as high as its right end'],
    [5.2, () => 'The boxes between them are the difference'],
    [6, () => 'Slide them together'],
    [
      8,
      (rise) =>
        abs(rise) < 1e-9
          ? 'R − L is 0 here. But both sums can still be off'
          : `One column, one strip wide and as tall as f ${rise > 0 ? 'climbs' : 'falls'}`,
    ],
    [9.8, () => 'Strips half as wide make a column half as wide'],
    [14.7, (rise, name) => `Both sums close in on one number: the ${name}`],
  ],
  lidCaptions = [
    [0, () => 'One strip with a flat lid, as high as the middle'],
    [2.2, () => 'Turn the lid around its middle: the area stays the same'],
    [4.8, () => 'The trapezoid has a slanted lid from one end to the other'],
    [7, () => 'Lift the first lid one third of the way to the other'],
    [9.6, () => 'Bend it through the three points: the area stays the same'],
    [11.3, () => '⅔ of M and ⅓ of T: the middle counts four times, each end once'],
  ]

function update(s) {
  const { t, rule, from, to } = s,
    f = now(s),
    n = count(s),
    best = areaOf(s),
    issue = problem(s, best),
    list = strips(f, from, to, n, rule),
    sum = issue ? NaN : total(list),
    off = sum - best.value,
    half = total(strips(f, from, to, 2 * n, rule)) - best.value,
    name = areaName(s),
    exact = ['Exact ' + name, areaText(best), ink],
    error = (off) => (real(off) ? small(abs(off) < noise(best.value) ? 0 : off) : '—')
  let numbers
  if (t && stairs(s)) {
    const { name, value, L, R } = stairNumbers(s, f)
    numbers =
      big(name, value) +
      measures(['Left', real(L) ? small(L) : '…', words[2]], ['Right', real(R) ? small(R) : '…', words[2]]) +
      facts(exact)
  } else if (t) {
    const { name, value } = lidNumbers(s, f)
    // An empty row keeps everything below it in its place.
    numbers =
      big(name, value) +
      measures(exact, ['Error', error(value - best.value), gray]) +
      facts(['&nbsp;', '&nbsp;'])
  } else
    numbers =
      big(letters[rule] + low(n), sum) +
      measures(exact, ['Error', error(off), gray]) +
      facts([
        'Twice as many strips',
        !real(half / off) || abs(off) < 10 * noise(best.value)
          ? '—'
          : abs(half) < noise(best.value)
            ? 'no error'
            : `error ÷ ${show(abs(off / half), 1)}`,
      ])
  put('#numbers', numbers)
  document
    .querySelectorAll('[data-rule]')
    .forEach((b) => b.setAttribute('aria-pressed', b.dataset.rule === rule))
  let state = issue
  if (!state && !real(sum)) {
    const [x] = list.flatMap(({ spots }) => spots).find(([, y]) => !real(y))
    state = `f has no value at x = ${nice(x)}. Try another rule or another number of strips`
  }
  const warn = !!state
  if (!state && t) {
    const [, say] = (stairs(s) ? stairCaptions : lidCaptions).findLast(([start]) => start <= t)
    state = say(f(to) - f(from), name)
  }
  return {
    state: state || verdict(s, f, list, off, best.value),
    warn,
    tip: warn ? '' : 'Drag both ends',
    code: sumsCode(s),
  }
}
// Without a value, the number is still on its way.
const big = (name, value) => {
  const text = value === null ? '…' : small(value)
  return formulaBox(
    `${name} ${equals([value ?? 0])} <em>${text}</em>`,
    max(13, name.length + text.length + 3),
  )
}

// ── The drawing ─────────────────────────────────────────────────────────────
const box = (a, b, y0, y1) => corners(a, y0, b, y0, b, y1, a, y1)
// The outline of a strip, with its straight or curved lid
function outline(strip) {
  const { a, b, tops } = strip
  if (strip.spots.length < 3) return corners(a, 0, a, tops[0], b, tops[1], b, 0)
  const top = lid(strip)
  return [
    at(a, 0),
    ...Array.from({ length: 25 }, (_, i) => a + ((b - a) * i) / 24).map((x) => at(x, top(x))),
    at(b, 0),
  ]
}
const fade = (share, draw) => {
  if (share <= 0) return
  ctx.save()
  ctx.globalAlpha *= min(1, share)
  draw()
  ctx.restore()
}
export function drawSums(s) {
  if (s.table) return drawTable(s)
  const { from, to, t } = s,
    f = now(s),
    room = max(0.22 * (to - from), 0.2),
    [bottom, top] = heights(f, from, to),
    tall = top - bottom,
    // The film needs room for its column and for its calculation.
    right = t && stairs(s) ? (to - from) / few(s) + room * 0.7 : 0,
    [below, above] = [narrow() ? 0.2 : 0.16, t ? 0.34 : 0.16]
  sheet([from - room, to + max(room, right)], [bottom - tall * below, top + tall * above], {
    names: ['x', 'y'],
  })
  if (!drawn()) {
    graph(f)
    return grips.forEach((grip) => grip(null))
  }
  if (problem(s)) {
    fill(under(f, from, to), { strong: 0.5 })
    graph(f)
  } else if (!t) drawStrips(s, f)
  else {
    fade(1 - ease(t, 0, 0.5), () => drawStrips(s, f, true))
    if (stairs(s)) squeeze(s, f)
    else tilt(s, f)
  }
  grips.forEach((grip, i) => grip(at([from, to][i], 0)))
  for (const x of [from, to]) tag(nice(x), view.sx(x), view.sy(0) + 34, words[0])
}
function drawStrips(s, f, bare) {
  const list = strips(f, s.from, s.to, count(s), s.rule).filter(({ area }) => real(area)),
    wide = list.length && view.sx(list[0].b) - view.sx(list[0].a)
  fill(list.map(outline), { edge: wide > 5 ? marks[2] : null, width: wide > 14 ? 1.8 : 1 })
  // The gray parts are the error: too much, or missing.
  ctx.beginPath()
  for (const strip of list) {
    const { a, b } = strip,
      steps = clamp(2, Math.ceil(wide / 3), 60)
    outline(strip)
      .slice(1, -1)
      .forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)))
    for (let i = steps; i >= 0; i--) {
      const x = a + ((b - a) * i) / steps,
        y = f(x)
      if (real(y)) ctx.lineTo(...at(x, y))
    }
    ctx.closePath()
  }
  ctx.fillStyle = '#68697f40'
  ctx.fill()
  graph(f)
  if (bare) return
  const spots = list.flatMap(({ spots }) => spots)
  if (wide > 13) for (const [x, y] of spots) dot(at(x, y), marks[0])
  if (wide > 46 && list[0].spots.length < 2)
    for (const [x, y] of spots) {
      const [px, py] = at(x, y)
      // Below the axis, a 0 would be in the row of the numbers.
      text(show(y, 2), px, py + (y < -0.005 ? 19 : -19), { size: 14, color: words[0] })
    }
  // Below a strip that stands on the axis there is room. Under a lid of Simpson there are two strips.
  const { a, b } = list.slice(list.length >> 1).find(({ area }) => area > 0) ?? list[list.length >> 1] ?? {},
    end = s.rule === 'simpson' ? (a + b) / 2 : b
  if (view.sx(end) - view.sx(a) > 40) bracket(a, end, width(end - a))
}
const width = (n) => `Δx ${equals([n, 3])} ${small(n, 3)}`
// How wide a strip is, below the x-axis
function bracket(a, b, label, y = view.sy(0)) {
  const [l, r] = [view.sx(a), view.sx(b)],
    under = y + 30
  path(
    [
      [l + 2, under - 8],
      [l + 2, under],
      [r - 2, under],
      [r - 2, under - 8],
    ],
    marks[1],
    2,
  )
  tag(label, (l + r) / 2, under + 18, words[1])
}

// ── The first film: from two staircases to one column ───────────────────────
// The strips are cut in half five times, faster and faster. `many` strips are there or on their
// way, and `p` tells how far their new heights are.
const cuts = [9.8, 11.2, 12.4, 13.3, 14, 14.6]
function halves(s) {
  const k = cuts.findLastIndex((from) => s.t >= from)
  if (k < 0) return { many: few(s), p: 1, split: false }
  const last = min(k, cuts.length - 2)
  return {
    many: few(s) * 2 ** (last + 1),
    p: k > last ? 1 : ease(s.t, cuts[k], cuts[k + 1] - 0.15),
    split: true,
  }
}
function stairNumbers(s, f) {
  const { t, from, to } = s,
    { many, p } = halves(s),
    [L, R] = ['left', 'right'].map((rule) => {
      const [new_, old] = [many, many / 2].map((n) =>
        n === many || p < 1 ? total(strips(f, from, to, n, rule)) : 0,
      )
      return p < 1 ? old + (new_ - old) * p : new_
    })
  if (t < 3) return { name: 'L' + low(many), value: t < 2.7 ? null : L, L: t < 2.7 ? NaN : L, R: NaN }
  if (t < 5.2) return { name: 'R' + low(many), value: t < 4.9 ? null : R, L, R: t < 4.9 ? NaN : R }
  return { name: 'R − L', value: R - L, L, R }
}
// Every strip has its moment.
const turn = (t, i, n, from, long) => ease(t, from + (i * long) / n, from + (i * long) / n + 0.55)
function squeeze(s, f) {
  const { t, from, to } = s,
    { many, p, split } = halves(s),
    thin = (to - from) / many,
    rises = f(to) - f(from),
    slim = thin * view.scale[0] < 6,
    // The heights of one staircase. New ones grow out of the old ones.
    stair = (side) =>
      Array.from({ length: many }, (_, i) => {
        const y = f(from + (i + side) * thin)
        if (p === 1) return y
        const old = f(from + (Math.floor(i / 2) + side) * 2 * thin)
        return old + (y - old) * p
      }),
    [L, R] = [stair(0), stair(1)],
    place = (i) => [from + i * thin, from + (i + 1) * thin]
  if (t < 5.2) {
    fill(
      L.map((y, i) => box(...place(i), 0, y * turn(t, i, many, 0.5, 1.5))),
      { edge: marks[2], strong: 1 - 0.55 * ease(t, 2.9, 3.4) },
    )
    R.forEach((y, i) => {
      const up = turn(t, i, many, 3, 1.3)
      if (up) path(box(...place(i), 0, y * up), words[2], 2, { dash: [5, 6], close: true })
    })
    graph(f)
    return addUp(s, f)
  }
  const end = ease(t, 14.7, 15.4)
  fill(
    L.map((y, i) => box(...place(i), 0, y)),
    { edge: slim ? null : marks[2], strong: (split ? 0.8 : 0.55) * (1 - end) },
  )
  fill(under(f, from, to), { strong: end })
  // The boxes between the staircases, on their way to the column. White ones go down.
  const there = ease(t, 5.2, 5.7),
    merged = ease(t, 7.6, 8)
  L.forEach((y, i) => {
    if (y === R[i]) return
    const [a, b] = place(i),
      slide = split ? 0 : turn(t, many - 1 - i, many, 6.1, 1.2),
      x = a + (to - a) * slide,
      style = R[i] > y ? { fill: '#68697f59' } : { fill: '#ffffffb8', dash: [4, 4] }
    fade((split ? 1 : there * (1 - merged)) * (1 - end), () =>
      path(box(x, x + b - a, y, R[i]), slim ? null : ink, 1.6, style),
    )
    // They stay behind as a shadow.
    if (!split) fade(0.45 * merged, () => path(box(a, b, y, R[i]), null, 0, { fill: '#68697f59' }))
  })
  if (merged) {
    const wide = split ? thin * (2 - p) : thin
    fade(merged, () => path(box(to, to + wide, f(from), f(to)), ink, 2, { fill: '#68697f73' }))
    if (t > 8 && abs(rises) > 1e-9) {
      const x = view.sx(to + wide) + 9,
        [top, bottom] = [view.sy(f(to)), view.sy(f(from))]
      line([x, top], [x, bottom], marks[0], 2.4)
      tag(show(rises, 3), x + 8, (top + bottom) / 2, words[0], 'left')
    }
  }
  graph(f)
  if (t > 8 && !split) {
    // On a phone, there is no room for the name next to the end of the area.
    const label = narrow() ? small(thin, 3) : width(thin)
    bracket(to, to + thin, label, max(view.sy(0), view.sy(f(from)), view.sy(f(to))))
  }
  if (t > 8) {
    const wide = thin * (2 - p),
      all = abs(rises) < 1e-12 ? 0 : wide * rises
    slip([
      { text: 'R − L = ', color: words[2] },
      { text: small(wide, 4), color: words[1] },
      { text: ' · (' },
      { text: show(f(to), 3), color: words[0] },
      { text: ' − ' },
      { text: inside(f(from), 3), color: words[0] },
      { text: ')' },
      { text: result(all, [wide], [f(to), 3], [f(from), 3]), color: words[2] },
    ])
  }
  if (end) {
    // The area itself, where there is most room for it
    const spot = Array.from({ length: 29 }, (_, i) => from + ((to - from) * (i + 6)) / 40).reduce((a, b) =>
      abs(f(b)) > abs(f(a)) ? b : a,
    )
    fade(end, () =>
      text(areaText(areaOf(s)), ...at(spot, f(spot) * 0.42), { size: 30, weight: 800, color: words[2] }),
    )
  }
}
// The end of a calculation. The other numbers in it decide if it is exact. Nothing times
// something is always 0.
const result = (n, ...others) => ` ${n ? equals([n], ...others) : '='} ${small(n)}`
// The calculation on its slip. Every height flies there from its strip.
function addUp(s, f) {
  const { t, from, to } = s,
    first = t < 3,
    n = few(s),
    wide = (to - from) / n,
    [start, long, sum] = first
      ? [0.7, 1.5, total(strips(f, from, to, n, 'left'))]
      : [3.2, 1.3, total(strips(f, from, to, n, 'right'))],
    spots = Array.from({ length: n }, (_, i) => from + (i + !first) * wide).map((x) => [x, f(x)]),
    landed = spots.map((_, i) => (t - start - (i * long) / n) / 0.75),
    parts = [
      { text: first ? 'L = ' : 'R = ', color: words[2] },
      { text: small(wide, 3), color: words[1] },
      { text: ' · (' },
    ]
  spots.forEach(([, y], i) => {
    if (i) parts.push({ text: ' + ' })
    parts.push({ text: inside(y, 2), color: words[0], on: +(landed[i] >= 1) })
  })
  parts.push(
    { text: ')' },
    {
      text: result(sum, [wide, 3], ...spots.map(([, y]) => [y, 2])),
      color: words[2],
      on: ease(t, start + 1.9, start + 2.1),
    },
  )
  const places = slip(parts)
  spots.forEach(([x, y], i) => {
    if (landed[i] > 0) dot(at(x, y), marks[0])
    fly(show(y, 2), at(x, y), places[3 + 2 * i], landed[i], words[0])
  })
}

// ── The second film: from a flat lid to a parabola ──────────────────────────
function lids(s, f) {
  const { t, from, to } = s,
    m = (from + to) / 2,
    slope = slopeOf(s, m).slope ?? 0,
    [p, q, r] = [from, m, to].map(f),
    tilt = ease(t, 2.4, 4.4),
    lift = ease(t, 7.2, 9.2) / 3,
    bend = ease(t, 9.8, 11.2),
    first = (x) => q + slope * tilt * (x - m),
    chord = (x) => p + ((r - p) * (x - from)) / (to - from),
    curve = lid({
      a: from,
      b: to,
      spots: [
        [from, p],
        [m, q],
        [to, r],
      ],
    }),
    straight = (x) => first(x) + (chord(x) - first(x)) * lift
  return {
    spots: [
      [from, p],
      [m, q],
      [to, r],
    ],
    chord,
    top: (x) => straight(x) + (curve(x) - straight(x)) * bend,
    M: (to - from) * q,
    T: ((to - from) * (p + r)) / 2,
    lift,
  }
}
function lidNumbers(s, f) {
  const { M, T, lift } = lids(s, f)
  if (s.t < 4.8) return { name: 'M', value: M }
  if (s.t < 7) return { name: 'T', value: T }
  return { name: s.t < 9.4 ? 'Area' : 'S', value: M + (T - M) * lift }
}
function tilt(s, f) {
  const { t, from, to } = s,
    { spots, chord, top, M, T } = lids(s, f),
    [[, p], [m, q], [, r]] = spots,
    up = ease(t, 0.5, 1.4),
    [a, b] = [at(from, p), at(to, r)],
    other = ease(t, 4.9, 5.7)
  if (!up) return graph(f)
  if (other)
    fade(other * (1 - ease(t, 7, 7.8)), () =>
      path([at(from, 0), a, b, at(to, 0)], null, 0, { fill: tints[1] }),
    )
  fill(
    [
      [
        at(from, 0),
        ...Array.from({ length: 41 }, (_, i) => from + ((to - from) * i) / 40).map((x) => at(x, top(x) * up)),
        at(to, 0),
      ],
    ],
    { edge: marks[2], width: 2.6 },
  )
  if (other)
    fade(1 - 0.6 * ease(t, 9.8, 11), () => line(a, mix(a, b, other), marks[1], 2.8, { dash: [7, 7] }))
  graph(f)
  const [x, y] = at(m, q),
    goal = view.sy(chord(m)),
    big = abs(goal - y) > 34
  // One third of the way from one lid to the other
  if (t > 6.6 && t < 9.8 && big) {
    line([x, y], [x, goal], gray, 1.6, { dash: [3, 5] })
    for (const part of [1 / 3, 2 / 3]) {
      const h = y + (goal - y) * part
      line([x - 7, h], [x + 7, h], gray, 2)
    }
    text('⅓', x + 18, y + (goal - y) / 6, { size: 17, color: gray })
  }
  for (const [x, y] of t < 4.8 ? [spots[1]] : spots) dot(at(x, y), marks[0])
  const wide = small(to - from, 3),
    span = [to - from, 3]
  if (t < 4.8)
    slip([
      { text: 'Midpoint = ', color: words[2] },
      { text: wide, color: words[1] },
      { text: ' · ' },
      { text: inside(q, 3), color: words[0] },
      { text: result(M, span, [q, 3]), color: words[2] },
    ])
  else if (t < 7)
    slip([
      { text: 'Trapezoid = ', color: words[1] },
      { text: wide, color: words[1] },
      { text: ' · (' },
      { text: show(p, 3), color: words[0] },
      { text: ' + ' },
      { text: inside(r, 3), color: words[0] },
      { text: ') ÷ 2' },
      { text: result(T, span, [p, 3], [r, 3]), color: words[1] },
    ])
  else if (t < 9.8)
    slip([
      { text: small(M), color: words[2] },
      { text: ' + ⅓ · (' },
      { text: small(T), color: words[1] },
      { text: ' − ' },
      { text: inside(M, 4), color: words[2] },
      { text: ')' },
      { text: result(M + (T - M) / 3, [M], [T]), color: words[2], on: ease(t, 8.8, 9.2) },
    ])
  else weigh(s, spots, (2 * M + T) / 3)
}
// The three heights fly to their weights: 1, 4 and 1.
function weigh({ t, from, to }, spots, sum) {
  const landed = spots.map((_, i) => (t - 11.2 - i * 0.35) / 0.8),
    parts = [
      { text: 'S = ', color: words[2] },
      { text: nice(to - from, 3) + '/6', color: words[1] },
      { text: ' · (' },
    ]
  spots.forEach(([, y], i) => {
    parts.push({ text: ['1 · ', ' + 4 · ', ' + 1 · '][i] })
    parts.push({ text: inside(y, 3), color: words[0], on: +(landed[i] >= 1) })
  })
  parts.push(
    { text: ')' },
    { text: result(sum, ...spots.map(([, y]) => [y, 3])), color: words[2], on: ease(t, 12.8, 13.2) },
  )
  const places = slip(parts)
  spots.forEach(([x, y], i) => fly(show(y, 3), at(x, y), places[4 + 2 * i], landed[i], words[0]))
}

// ── Questions ───────────────────────────────────────────────────────────────
const errorOf = (s, rule = s.rule, n = count(s)) =>
    total(strips(known(s).f, s.from, s.to, n, rule)) - (areaOf(s).value ?? NaN),
  size = (s) => 1e-3 * (1 + abs(areaOf(s).value)),
  // "Less than 0.1 off" means less. A Left sum that is exactly 0.1 off, such as 45 strips for the Jump, may come
  // out a hair below it, and that does not count.
  enough = (s, n = count(s)) => abs(errorOf(s, 'left', n)) < 0.1 - 1e-9,
  // The slider goes up to 100 strips.
  fewest = (s) => {
    let n = 1
    while (n < 101 && !enough(s, n)) n++
    return n
  },
  // The rule with the smallest error for four strips
  closest = (s) =>
    Object.keys(names).reduce((a, b) => (abs(errorOf(s, b, 4)) < abs(errorOf(s, a, 4)) ? b : a))
const tasks = [
  rescue,
  {
    when: (s) => !enough(s, 4) && fewest(s) < 101,
    says: () => 'How many strips does the Left sum need to be less than 0.1 off?',
    done: (s) => {
      if (s.rule !== 'left' || !enough(s) || enough(s, 4)) return false
      const { f } = known(s),
        { rises, falls } = nature(f, s.from, s.to),
        sure = Math.ceil(((s.to - s.from) * abs(f(s.to) - f(s.from))) / 0.1 - 1e-9)
      return `${s.n} strip${s.n === 1 ? '' : 's'} will do: ${small(abs(errorOf(s)))} off.${(rises || falls) && real(sure) ? ` You could know it before: with ${sure} strips, the whole column is only 0.1.` : ''}`
    },
    solve: (s) => ({ rule: 'left', n: fewest(s) }),
  },
  {
    when: (s) => !problem(s),
    says: () => 'Can you make the Left sum too high? Change the ends or the function.',
    done: (s) =>
      s.rule === 'left' &&
      errorOf(s) > size(s) &&
      'Too high. Where the curve falls, the left end of a strip is its high end.',
    solve: () => ({ text: 'x²', from: -2, to: 0, rule: 'left', n: 4, own: true }),
  },
  {
    when: (s) => abs(errorOf(s, 'trap', 4)) > size(s),
    says: () => 'Which rule gets closest to the exact area with only 4 strips?',
    done: (s) => {
      const best = closest(s),
        off = (rule) => small(abs(errorOf(s, rule, 4)))
      if (s.rule !== best || count(s) !== 4) return false
      return `${names[best]}: ${off(best) === '0' ? 'not off at all' : off(best) + ' off'}. ${
        best === 'simpson'
          ? `The trapezoids are ${off('trap')} off.`
          : `For most smooth curves it is Simpson, but here that one is ${off('simpson')} off.`
      }`
    },
    solve: (s) => ({ rule: closest(s), n: 4 }),
  },
  {
    when: (s) => !problem(s),
    says: () => 'Find a curve and a number of strips where Left and Right are both too low.',
    done: (s) =>
      errorOf(s, 'left', s.n) < -size(s) &&
      errorOf(s, 'right', s.n) < -size(s) &&
      'Both too low. Left and Right are sure to trap the area when the curve just climbs or just falls, and this curve does neither.',
    solve: () => ({ text: 'sin(x)', from: 0, to: Math.PI, rule: 'left', n: 4, own: true }),
  },
]

export function sumsCode(s) {
  if (s.table) return tableCode(s)
  const issue = problem(s)
  return `${pythonStart(s, !issue)}
start, end = ${pythonNumber(s.from)}, ${pythonNumber(s.to)}
n = ${count(s)}

${
  issue
    ? `print("${issue}")`
    : `dx = float(end - start) / n
xs = [float(start) + i * dx for i in range(n + 1)]
ys = [float(height(v)) for v in xs]
middles = [float(height(v + dx / 2)) for v in xs[:-1]]

print("Left:      ", sum(ys[:-1]) * dx)
print("Right:     ", sum(ys[1:]) * dx)
print("Midpoint:  ", sum(middles) * dx)
print("Trapezoid: ", (sum(ys[:-1]) + sum(ys[1:])) * dx / 2)
if n % 2 == 0:
    # 1, 4, 2, 4, ..., 4, 1
    print("Simpson:   ", (ys[0] + 4 * sum(ys[1::2]) + 2 * sum(ys[2:-1:2]) + ys[-1]) * dx / 3)

${pythonArea(s)}

print("${rugged(known(s).tree) ? 'A million strips:' : 'Exact:     '}", area(start, end))
print("Right - Left =", dx, "* (", ys[-1], "-", ys[0], ") =", dx * (ys[-1] - ys[0]))`
}`
}
