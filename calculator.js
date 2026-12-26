// Calculus, last part. What a graphing calculator does when somebody asks it for a slope, an area
// or a zero. The guidebook of the TI-84 Plus names the first two methods. The rest is the way of
// this page.
import {
  ink,
  gray,
  marks,
  words,
  tints,
  clamp,
  ease,
  mix,
  W,
  H,
  view,
  margins,
  lane,
  sheet,
  at,
  corners,
  line,
  path,
  curve,
  disc,
  dot,
  text,
  tag,
  number,
  handle,
  cover,
  narrow,
} from './paper.js'
import { $, show, safe, measures, put } from './lesson.js'
import { bothSides, oneSide, gauss, nodes, zeros, crosses } from './numeric.mjs'
import {
  known,
  now,
  stamp,
  areaOf,
  slopeOf,
  problem,
  rescue,
  heights,
  graph,
  drawn,
  fill,
  under,
  field,
  dial,
  bindField,
  bindDial,
  bindEnds,
  endGrips,
  begin,
  touch,
  nice,
  small,
  equals,
  integral,
  closer,
  pythonStart,
  pythonArea,
  pythonNumber,
  pythonFloat,
} from './calculus.js'

const { abs, max, min, log10, sign, floor } = Math,
  real = Number.isFinite
let grips

// ── Numbers and steps ───────────────────────────────────────────────────────
// An answer in an exam has three decimals.
const three = (n) => (real(n) ? (abs(n) < 5e-4 ? 0 : n).toFixed(3).replace('-', '−') : '—')
// A number that has more digits than the page shows
const about = (n) => (real(n) ? (equals([n, 6]) === '=' ? '' : '≈ ') + small(n, 6) : '—')
// Here, even the smallest numbers mean something.
const tiny = (n, digits) => small(n, digits, 0)
const digits = (n, all = 10) => (real(n) ? tiny(+n.toPrecision(all), max(9, all)) : '—')

// The area: look at 15 places. Seven of them make a second answer. If the two differ, cut in half.
let sums = {}
function areaSteps(s) {
  const id = stamp(s)
  if (sums.id === id) return sums
  const f = now(s),
    g = (x) => (real(f(x)) ? f(x) : 0),
    { value, off, panels, history } = gauss(g, s.from, s.to, { good: 1e-8, least: 1, most: 40 }),
    // The first cuts are slow enough to follow, and the later ones hurry.
    times = [0.2]
  history.forEach((_, i) => times.push(times[i] + (i ? (i < 3 ? 1.5 : i < 7 ? 0.7 : 0.25) : 4.2)))
  return (sums = { id, value, off, panels, history, times, end: times.at(-1) + 0.8 })
}
// How often the machine has cut at this moment of the film
const cuts = (s) => {
  const { times, history } = areaSteps(s)
  return clamp(
    0,
    times.findLastIndex((time) => time <= s.t),
    history.length - 1,
  )
}
// The zero: test the middle, and keep the half in which the sign changes.
function zeroSteps(s) {
  const f = now(s),
    list = []
  let [a, b] = [s.from, s.to]
  if (!(f(a) * f(b) <= 0)) return { list, end: 0 }
  while (b - a > 1e-12 * max(1, abs(a), abs(b)) && list.length < 60) {
    const m = (a + b) / 2,
      left = f(a) === 0 || f(a) * f(m) <= 0
    list.push({ a, b, m, y: f(m), left })
    if (left) b = m
    else a = m
  }
  return { list, x: (a + b) / 2, wide: b - a, end: 0.4 + 7 * 1.1 + 2 }
}
const film = (s) => {
  const f = now(s)
  if (s.key === 'slope')
    return { name: 'Press ENTER', end: real(f(s.x0 + s.step) - f(s.x0 - s.step)) ? 8 : 0 }
  if (s.key === 'area') return { name: 'Press ENTER', end: problem(s) ? 0 : areaSteps(s).end }
  return { name: 'Press ENTER', end: zeroSteps(s).end }
}

export function openCalculator(s) {
  begin(s, {
    example: { text: 'x³ − 2', from: 1, to: 2 },
    look: () => ({
      tools: [
        ['slope', 'Slope', 'nDeriv, a slope with numbers only'],
        ['area', 'Area', 'fnInt, an area with numbers only'],
        ['zero', 'Zero', 'A zero with numbers only'],
      ]
        .map(
          ([key, name, title]) => `<button class="tool" data-key="${key}" title="${title}">${name}</button>`,
        )
        .join(''),
      picture:
        'The graph of f with labeled x- and y-axes. Points on the curve show where the calculator looks.',
      insight:
        '<h2>What is inside the calculator?</h2><p>For the AP exam, a graphing calculator has to do four things: plot a function, find its zeros, and work out a slope and an area as numbers. You write down the setup, then the result, usually to three decimals.</p><p>The guidebook of the TI-84 Plus names two of its methods. <strong>nDeriv</strong> looks a small step h to both sides and divides, with <span class="math">h = 0.001</span> if you say nothing else. <strong>fnInt</strong> uses the method of Gauss and Kronrod. It reads the function at a few places, each with its own width, which are chosen so well that they are exact for long polynomials. The number of places and the rule for cutting are the choice of this page. Your calculator may do it differently.</p><p>The search for a zero is the choice of this page, too. A continuous function with different signs at two places has a zero in between. This is the <strong>Intermediate Value Theorem</strong>.</p><p>All these answers are numbers, not proofs. A method that looks only at some places can miss what happens between them. So look at the graph first.</p>',
    }),
    panel: () => `<div class="fields" id="fields"></div>
      <div class="display"><div id="entry"></div><ol id="lines" aria-live="off"></ol><output id="reply"></output></div>
      <div id="numbers"></div><div class="params slim" id="steps">${dial('step', 'Step h', -39, 0, 1, 1)}</div>`,
    bind,
    film,
    update,
    tasks,
  })
}
function bind(s) {
  document.querySelectorAll('[data-key]').forEach((b) => {
    b.onclick = () => {
      touch(s, { key: b.dataset.key })
    }
  })
  bindDial(
    s,
    'step',
    () => s.step,
    (step) => {
      if (!(step >= 1e-13 && step <= 1)) return 'The step has to be between 10⁻¹³ and 1.'
      touch(s, { step })
    },
    {
      // The slider goes from 0.001 to 0.002, 0.005 and 0.01.
      scale: (step) => 3 * log10(step),
      back: (p) => +([1, 2, 5][((p % 3) + 3) % 3] * 10 ** floor(p / 3)).toPrecision(1),
      text: tiny,
    },
  )
  grips = [
    ...endGrips(s),
    handle('The place of the slope', marks[0], (x) => touch(s, { x0: +x.toFixed(1) }), 0.1),
  ]
}
// Each key asks for other numbers.
function writeFields(s) {
  const box = $('#fields')
  if (box.dataset.for === s.key) return
  box.dataset.for = s.key
  box.innerHTML = s.key === 'slope' ? field('place', 'at x =') : field('from', 'from') + field('to', 'to')
  if (s.key === 'slope')
    bindField(
      s,
      'place',
      () => nice(s.x0),
      (x0) => touch(s, { x0 }),
    )
  else bindEnds(s)
  box.querySelectorAll('input').forEach((input) => (input.value = input.show()))
}

// ── The three machines ──────────────────────────────────────────────────────
// A long function would leave no room for the numbers behind it.
const long = (s) => s.text.length > 16,
  called = (s) => (long(s) ? 'f' : safe(s.text)),
  // In an integral, a sum needs brackets.
  product = (s) => (long(s) ? 'f(x)' : '+-'.includes(known(s).tree.op) ? `(${safe(s.text)})` : safe(s.text))
// Each machine tells what its film shows at every moment: `lines` for the screen of the
// calculator, and the answer at the end. `setup` is what people write down in an exam.
function machine(s) {
  const f = now(s),
    { t, key } = s,
    end = film(s).end,
    over = !t || t === end
  if (key === 'slope') {
    const [r, l] = [f(s.x0 + s.step), f(s.x0 - s.step)],
      h = tiny(s.step),
      result = bothSides(f, s.x0, s.step),
      found = slopeOf(s, s.x0),
      // A tiny step changes only the last digits of the heights.
      long = clamp(10, Math.ceil(3 - log10(s.step)), 15)
    return {
      entry: `nDeriv(${called(s)}, x, ${nice(s.x0)})`,
      lines: [
        [2.6, `f(${nice(s.x0)} + ${h}) = ${digits(r, long)}`],
        [3.6, `f(${nice(s.x0)} − ${h}) = ${digits(l, long)}`],
        [5, `${digits(r - l, 7)} ÷ (2 · ${h})`],
      ],
      ready: 6,
      result,
      exact: found.slope,
      none: { corner: 'a corner', steep: 'none', jump: 'a jump', end: 'none' }[found.kind],
      setup: `f′(${nice(s.x0)}) ≈ ${three(result)}`,
      careful:
        found.kind !== 'smooth'
          ? 'Careful: there is no slope here, but the calculator cannot see that'
          : rough(result, found.slope) && 'Careful: with this step, the answer is only rough',
      over,
    }
  }
  if (key === 'area') {
    const issue = problem(s),
      { value, history, times } = areaSteps(s),
      i = t ? cuts(s) : history.length - 1,
      panels = history[i],
      sum = (name) => panels.reduce((all, p) => all + p[name], 0),
      off = abs(sum('value') - sum('small')),
      good = i === history.length - 1,
      [a, b] = [i ? 0.35 : 2.6, i ? 0.7 : 3.5].map((n) => times[i] + (i > 2 ? n / 3 : n))
    return {
      entry: `fnInt(${called(s)}, x, ${nice(s.from)}, ${nice(s.to)})`,
      lines: issue
        ? []
        : [
            [i ? 0 : 1.6, `7 places: ${digits(sum('small'), 8)}`],
            [i ? 0 : 2.4, `15 places: ${digits(sum('value'), 8)}`],
            [
              i ? 0 : b,
              good
                ? panels.length > 39
                  ? 'That is close enough'
                  : 'They agree'
                : `${tiny(off, 2)} apart. Cut in half`,
            ],
          ],
      ready: end - 0.8,
      result: issue ? NaN : value,
      exact: areaOf(s).value,
      parts: panels.length,
      a,
      setup: `${integral(nice(s.from), nice(s.to), product(s) + ' dx')} ≈ ${three(value)}`,
      careful:
        rough(value, areaOf(s).value) && 'Careful: look at the graph. The calculator has missed something',
      over,
    }
  }
  const { list, x, wide } = zeroSteps(s),
    i = t ? min(floor((t - 0.4) / 1.1), 6) : -1,
    late = t > 0.4 + 7 * 1.1 || !t,
    // The sign can also change at a jump or a pole, and f is never 0 there.
    jumps = list.length > 0 && !crosses(f, x)
  return {
    entry: `Zero(${called(s)}, x, ${nice(s.from)}, ${nice(s.to)})`,
    lines: !list.length
      ? []
      : late
        ? [
            [0, `${list.length} times cut in half`],
            [0, `Only ${tiny(wide)} is left`],
          ]
        : list
            .slice(max(0, i - 2), i + 1)
            .map(({ m, y, left }, k, all) => [
              k < all.length - 1 ? 0 : 0.4 + i * 1.1 + 0.4,
              `f(${show(m, 4)}) ${equals([m], [y, 3])} ${show(y, 3)}: keep the ${left ? 'left' : 'right'}`,
            ]),
    ready: end - 1,
    result: list.length ? x : NaN,
    exact: list.length && !jumps ? closest(s, x) : NaN,
    none: jumps ? 'no zero' : undefined,
    setup: `${long(s) ? 'f(x)' : safe(s.text)} = 0 at x ≈ ${three(x)}`,
    careful: jumps && 'Careful: the sign changes here, but f jumps over 0. This is no zero',
    over,
  }
}
// The same zero from the careful search of the page
const closest = (s, x) => zeros(now(s), s.from, s.to).find((zero) => abs(zero - x) < 1e-6) ?? x
// Not even three decimals are right.
const rough = (n, exact) => abs(n - exact) > 5e-4 * max(1, abs(exact))

function update(s) {
  writeFields(s)
  document
    .querySelectorAll('[data-key]')
    .forEach((b) => b.setAttribute('aria-pressed', b.dataset.key === s.key))
  $('#steps').hidden = s.key !== 'slope'
  const { t, key } = s,
    { entry, lines, ready, result, exact, none, setup, careful } = machine(s),
    issue =
      key === 'area'
        ? problem(s)
        : key === 'zero' && !real(result)
          ? [s.from, s.to].some((x) => Number.isNaN(now(s)(x)))
            ? 'f has no value at one of the ends'
            : 'f has the same sign at both ends, so nothing is trapped between them'
          : !real(result) && 'f has no value here',
    answer = !!t && t >= ready
  put('#entry', entry)
  put(
    '#lines',
    t
      ? lines
          .filter(([from]) => t >= from)
          .map(([, line]) => `<li>${line}</li>`)
          .join('')
      : `<li>${{ slope: `Look a step of ${tiny(s.step)} to both sides`, area: 'Look at 15 places', zero: 'Cut in half, again and again' }[key]}</li>`,
  )
  put('#reply', answer ? digits(result) : t ? '…' : '')
  const off = result - exact
  put(
    '#numbers',
    measures(
      ['Exact', none ?? (key === 'area' && areaOf(s).text ? areaOf(s).text : about(exact)), ink],
      ['Error', !answer || !real(off) ? '—' : tiny(abs(off) < 1e-15 ? 0 : abs(off)), gray],
    ),
  )
  let state = issue
  if (!state)
    state = !t
      ? {
          slope: 'nDeriv takes the slope between two close points',
          area: 'fnInt adds up strips of different widths',
          zero: 'One way to find a zero: keep it trapped',
        }[key]
      : answer
        ? careful || `On the exam, write: ${setup}`
        : {
            slope:
              s.step < 1e-5
                ? 'This step is too small to see, even from here'
                : 'Zoom in, and the step becomes visible',
            area: areaCaption(s),
            zero: 'The sign changes in one half, so the zero is there',
          }[key]
  return {
    state,
    warn: !!issue || (answer && !!careful),
    tip: s.key === 'slope' ? 'Drag the point' : 'Drag both ends',
    code: calculatorCode(s),
  }
}
function areaCaption(s) {
  const { history } = areaSteps(s),
    i = cuts(s)
  return i || s.t > 3.4
    ? i === history.length - 1
      ? 'Two answers that agree are good enough'
      : 'The answers differ, so it looks more closely'
    : 'Every place has a strip of its own width'
}

// ── The drawing ─────────────────────────────────────────────────────────────
export function drawCalculator(s) {
  if (s.key === 'slope') drawSlope(s)
  else if (s.key === 'area') drawArea(s)
  else drawZero(s)
}
const windowOf = (s, f) => {
  const room = 0.2 * (s.to - s.from),
    [low, high] = heights(f, s.from, s.to),
    air = 0.18 * (high - low)
  return [
    [s.from - room, s.to + room],
    [low - air, high + air],
  ]
}
function showEnds(s) {
  const there = drawn()
  grips.forEach((grip, i) => grip(there && i < 2 ? at([s.from, s.to][i], 0) : null))
  if (there) for (const x of [s.from, s.to]) tag(nice(x), view.sx(x), view.sy(0) + 34, words[0])
}

// Two points, close together, and below them the error for every step
let errors = {}
function errorLines(s) {
  const id = stamp(s) + '|' + s.x0
  if (errors.id === id) return errors
  const f = known(s).f,
    { slope } = slopeOf(s, s.x0),
    line = (way) =>
      Array.from({ length: 131 }, (_, i) => {
        const p = -13 + i / 10,
          off = abs(way(f, s.x0, 10 ** p) - slope)
        return [p, clamp(-15, log10(off), 2)]
      }).filter(([, y]) => real(y))
  return (errors = { id, slope, both: line(bothSides), one: line(oneSide) })
}
// A power of ten at the axis of the errors, with an exponent that is easy to read
function ten(p, x, y, align) {
  if (!p) return number('1', x, y, align)
  const [wide, high] = [13, 5],
    left = align === 'right' ? x - wide - 14 : x - wide
  text('10', left, y + 1, { size: 12.5, weight: 560, color: gray, align: 'left' })
  text(String(p).replace('-', '−'), left + wide, y - high, {
    size: 10.5,
    weight: 640,
    color: gray,
    align: 'left',
  })
}
function drawSlope(s) {
  const f = now(s),
    { t, x0, step } = s,
    y = f(x0),
    m = bothSides(f, x0, step),
    { top, bottom, side } = margins,
    split = top + (H - top - bottom) * 0.56,
    c = sign(x0) * max(0, abs(x0) - 2.2),
    seen = heights(f, c - 3.2, c + 3.2, { most: true, floor: false }),
    [low, high] = [min(seen[0], real(y) ? y : 0), max(seen[1], real(y) ? y : 0)],
    air = (high - low) * 0.16,
    // In the end, the step fills a good part of the paper, as far as numbers can show it.
    close = clamp(0, -log10(max(step, 1e-5) * 1.1), 5),
    zoom = ease(t, 0.4, 2.4),
    deep = close * zoom,
    shrink = 10 ** -deep
  let across = [c - 3.2, c + 3.2],
    up = [low - air, high + air]
  if (deep && real(y)) {
    const slim = ease(deep, 0, 1),
      move = ([low, high], goal, half) => {
        const middle = goal + ((low + high) / 2 - goal) * shrink * (1 - slim)
        return [middle - half, middle + half]
      },
      wide = 3.2 * shrink,
      // The line ends up neither flat nor steep, so that both steps are easy to see.
      tall = ((high - low) / 2 + air) * shrink,
      best = (abs(m) * wide * (split - 14 - top)) / (0.55 * (W - 2 * side))
    across = move(across, x0, wide)
    up = move(up, y, real(best) && best > 1e-9 * shrink ? tall ** (1 - zoom) * best ** zoom : tall)
  }
  lane('error', split + 30, bottom + (narrow() ? 10 : 0), () => drawErrors(s))
  lane('curve', top, H - split + 14, () => {
    sheet(across, up, { names: ['x', 'y'], film: deep > 0 })
    graph(f)
    if (!drawn() || !real(y)) return
    const [l, r] = [x0 - step, x0 + step],
      far = view.sx(r) - view.sx(x0) > 40
    if (real(m)) curve((x) => f(r) + m * (x - r), view.ix(0), view.ix(W), marks[2], 2.6)
    for (const [x, name, way] of far
      ? [
          [l, 'f(x − h)', -1],
          [r, 'f(x + h)', 1],
        ]
      : []) {
      const [px, py] = at(x, f(x)),
        level = view.sy(y)
      if (!real(py)) continue
      path([at(x0, y), [px, level], [px, py]], marks[1], 2, { dash: [4, 5] })
      dot([px, py], marks[1])
      const letter = [(px + view.sx(x0)) / 2, level + (py < level ? 14 : -13)]
      text('h', ...letter, { size: 15, color: words[1] })
      cover(...letter, 34, 14)
      tag(name, px + way * 12, py + (py < level ? -22 : 22), words[1], way < 0 ? 'right' : 'left', true)
    }
    if (deep) dot(at(x0, y), marks[0])
  })
  grips[0](null)
  grips[1](null)
  grips[2](drawn() && !deep ? at(x0, real(y) ? y : 0) : null)
  if (deep) closer(deep)
}
function drawErrors(s) {
  const { slope, both, one } = errorLines(s)
  // The numbers on the left and below need room, on a phone as well.
  sheet([narrow() ? -14.2 : -13.6, 0.5], [-16.5, 2.5], { axes: false, cell: () => 1 })
  const { top, side } = margins,
    base = view.sy(-15.5),
    left = max(view.sx(-13.3), 44)
  line([left, base], [W - side + 16, base], '#aeadc4', 1.5)
  line([left, base], [left, top], '#aeadc4', 1.5)
  if (!drawn()) return
  text('error: lower is better', left + 10, top + 4, { size: 14, weight: 700, align: 'left' })
  text('h', W - side + 8, base - 14, { size: 17, weight: 800 })
  for (const p of [-12, -9, -6, -3, 0]) ten(p, view.sx(p), base + 15)
  for (const p of [-12, -6, 0]) ten(p, left - 8, view.sy(p), 'right')
  if (!real(slope)) {
    text('There is no slope to compare with', W / 2, (top + base) / 2, { size: 16, color: gray })
    return
  }
  path(
    one.map(([p, y]) => at(p, y)),
    '#a9a6c4',
    2.4,
  )
  path(
    both.map(([p, y]) => at(p, y)),
    marks[2],
    3,
  )
  const p = log10(s.step),
    off = clamp(-15, log10(abs(bothSides(now(s), s.x0, s.step) - slope)), 2)
  line(at(p, -15.5), at(p, off), marks[1], 2, { dash: [4, 5] })
  // Around h = 0.0001 the two lines are far apart.
  const level = (list, p) => list.findLast(([q]) => q < p + 0.01)?.[1] ?? -8,
    [far, near] = [level(one, -4), level(both, -1.5)]
  text('one side', view.sx(-4) + (narrow() ? 30 : 0), view.sy(far) - 15, {
    size: 14,
    color: gray,
    align: 'right',
  })
  text('centered', min(view.sx(-1.4), W - 76), view.sy(near) + (near > -11 ? 20 : -15), {
    size: 14,
    color: words[2],
    align: near > -11 ? 'left' : 'center',
  })
  dot(at(p, off), marks[1])
}

// The strips of Gauss and Kronrod: each place has its own width.
const bars = (() => {
  let edge = -1
  return nodes.map(({ x, count, seven }) => {
    const from = edge
    return { x, seven, from, to: (edge += count) }
  })
})()
function drawArea(s) {
  const f = now(s),
    { t, from, to } = s
  sheet(...windowOf(s, f), { names: ['x', 'y'] })
  if (problem(s) || !t || !drawn()) {
    if (drawn()) fill(under(f, from, to), { edge: marks[2], strong: problem(s) ? 0.5 : 1 })
    graph(f)
    return showEnds(s)
  }
  const { history, times } = areaSteps(s),
    i = cuts(s),
    here = t - times[i],
    panels = history[i],
    // The two halves that are new in this round
    fresh = i ? panels.filter((p) => !history[i - 1].includes(p)) : panels,
    list = []
  for (const p of panels) {
    const news = fresh.includes(p),
      middle = (p.a + p.b) / 2,
      half = (p.b - p.a) / 2
    bars.forEach((bar, k) => {
      const [x, y] = p.spots[k],
        up = !news ? 1 : i ? ease(here, 0, 0.4) : ease(here, 0.3 + k * 0.14, 0.9 + k * 0.14)
      list.push({ x, y, up, news, seven: bar.seven, a: middle + half * bar.from, b: middle + half * bar.to })
    })
  }
  const slim = (to - from) * view.scale[0] < panels.length * 90
  fill(
    list.filter(({ up }) => up).map(({ a, b, y, up }) => corners(a, 0, a, y * up, b, y * up, b, 0)),
    { edge: slim ? null : marks[2], width: 1.2 },
  )
  graph(f)
  for (const p of panels.slice(1))
    line([view.sx(p.a), margins.top], [view.sx(p.a), view.sy(0)], ink, 1.4, { dash: [5, 6] })
  for (const { x, y, up, news, seven } of list) {
    if (!up || (slim && !news)) continue
    const place = at(x, y * up)
    disc(place, news ? 5 : 3.5, seven ? marks[0] : marks[1], '#fff', news ? 2 : 1.2)
  }
  if (!i && here > 1.4) {
    const y = view.sy(0) + 60
    if (y < H - margins.bottom + 10) {
      tag('7 places', W / 2 - 8, y, words[0], 'right')
      tag('8 more', W / 2 + 8, y, words[1], 'left')
    }
  }
  showEnds(s)
}

// The zero is trapped between two ends with different signs.
function drawZero(s) {
  const f = now(s),
    { t } = s,
    { list, x } = zeroSteps(s)
  let ranges = windowOf(s, f)
  const late = t - 0.4 - 7 * 1.1,
    i = clamp(0, floor((t - 0.4) / 1.1), 6)
  sheet(...ranges, { names: ['x', 'y'] })
  const y = view.sy(0)
  if (t && list.length && drawn()) {
    const step = list[min(i, list.length - 1)],
      p = late > 0 ? 1 : ease(t, 0.4 + i * 1.1 + 0.55, 0.4 + i * 1.1 + 1),
      [a, b] =
        late > 0
          ? [x, x]
          : step.left
            ? [step.a, step.b + (step.m - step.b) * p]
            : [step.a + (step.m - step.a) * p, step.b]
    path(
      corners(
        a,
        view.iy(margins.top),
        b,
        view.iy(margins.top),
        b,
        view.iy(H - margins.bottom),
        a,
        view.iy(H - margins.bottom),
      ),
      null,
      0,
      { fill: tints[0] + '99' },
    )
    for (const x of [a, b])
      line([view.sx(x), margins.top], [view.sx(x), H - margins.bottom], marks[0], 1.8, { dash: [5, 6] })
    graph(f)
    if (late <= 0 && t > 0.4 && real(step.y)) {
      const [px, py] = at(step.m, step.y),
        drop = ease(t, 0.4 + i * 1.1, 0.4 + i * 1.1 + 0.35)
      line([px, y], mix([px, y], [px, py], drop), marks[1], 2.4)
      dot(mix([px, y], [px, py], drop), marks[1])
      if (drop === 1)
        tag(
          `f ${equals([step.y, 3])} ${show(step.y, 3)}`,
          px + 14,
          py + (step.y > 0 ? -18 : 18),
          words[1],
          'left',
        )
    }
    if (late > 0) {
      disc([view.sx(x), y], 7 * ease(late, 0, 0.4), marks[2], '#fff', 2.5)
      if (late > 0.3) tag(`x ${equals([x, 6])} ${show(x, 6)}`, view.sx(x) + 14, y - 26, words[2], 'left')
    }
  } else graph(f)
  showEnds(s)
}

// ── Questions ───────────────────────────────────────────────────────────────
const over = (s) => s.t > 0 && s.t === film(s).end,
  // How far the slope of the calculator is off with this step
  errorAt = (s, x, step) => {
    const off = abs(bothSides(known(s).f, x, step) - slopeOf(s, x).slope)
    return off < 1e-15 ? 0 : off
  },
  // A place where a tiny step is worse than the usual one. Next to a thin spike there is none.
  worse = (s) => [s.x0, 0.7, 1.3, 0.3, 2.1].find((x) => errorAt(s, x, 1e-12) > errorAt(s, x, 0.001))
const tasks = [
  { ...rescue, when: (s) => s.key === 'area' && rescue.when(s) },
  {
    first: true,
    when: (s) => s.key === 'slope' && slopeOf(s, 0).kind === 'corner',
    says: () => 'Ask for the slope of this corner at x = 0. Can you trust the answer?',
    done: (s) =>
      over(s) &&
      abs(s.x0) < 1e-9 &&
      `No. It says ${show(bothSides(known(s).f, 0, s.step))}. But the slope is ${show(slopeOf(s, 0).left)} on the left and ${show(slopeOf(s, 0).right)} on the right, so a corner has no slope.`,
    solve: () => ({ x0: 0, t: 1 }),
  },
  {
    when: (s) => s.key === 'slope' && slopeOf(s, s.x0).kind === 'smooth' && worse(s) !== undefined,
    says: (s) =>
      s.step <= 1e-10
        ? 'By luck, this small step is as good as 0.001 here. What happens at another x?'
        : 'Does a smaller step h always give a better slope? Type 10^-12 in Step h.',
    done: (s) =>
      s.step <= 1e-10 &&
      errorAt(s, s.x0, s.step) > errorAt(s, s.x0, 0.001) &&
      `No. The error is ${tiny(errorAt(s, s.x0, s.step))} now, and with h = 0.001 it is ${tiny(errorAt(s, s.x0, 0.001))}. The two heights are almost equal, and a computer keeps only about 16 digits of them.`,
    solve: (s) => ({ step: 1e-12, x0: worse(s) }),
  },
  {
    when: (s) => s.key === 'area' && !problem(s),
    says: (s) =>
      /10000/.test(s.text)
        ? 'Ask for this area. Can you trust the answer?'
        : 'Pick Narrow spike in the examples and ask for its area. Can you trust the answer?',
    done: (s) =>
      over(s) &&
      s.key === 'area' &&
      !problem(s) &&
      abs(areaSteps(s).value - areaOf(s).value) > 0.05 * abs(areaOf(s).value) &&
      `No. The spike fits between the places, so both answers saw almost nothing and agreed. The area is ${small(areaOf(s).value)}.`,
    solve: () => ({ text: 'e^(−10000(x − 0.25)²)', from: 0, to: 1, x0: 0.25, own: true, t: 1 }),
  },
  {
    when: (s) => s.key === 'area' && !problem(s),
    says: (s) =>
      `${/√/.test(s.text) ? 'Ask for this area' : 'Pick √x in the examples and ask for its area'}. Why does the calculator cut near 0, and not in the middle?`,
    done: (s) =>
      over(s) &&
      s.key === 'area' &&
      /√/.test(s.text) &&
      'The curve goes straight up at 0. The two answers differ there the longest, so it looks there again and again.',
    solve: () => ({ text: '√x', from: 0, to: 1, own: true, t: 1 }),
  },
  {
    when: (s) => s.key === 'zero' && zeroSteps(s).list.length > 0,
    says: () => 'How often does it have to cut in half to be sure of 12 digits? Press ENTER.',
    done: (s) =>
      over(s) &&
      s.key === 'zero' &&
      `${zeroSteps(s).list.length} times. Ten cuts make the piece about 1,000 times smaller, because 2¹⁰ is 1,024.`,
    solve: () => ({ t: 1 }),
  },
  {
    says: () => 'Try the three keys. Which one needs a change of sign?',
    done: (s) =>
      over(s) &&
      s.key === 'zero' &&
      'Zero. Between a place below the axis and one above it, a continuous curve has to cross it.',
    solve: () => ({ key: 'zero', text: 'x² − 2', from: 0, to: 2, own: true, t: 1 }),
  },
]

// ── Python ──────────────────────────────────────────────────────────────────
const quad = (list) => list.map((n) => n.toFixed(15)).join(', '),
  first = nodes.slice(0, 8),
  says = (words) => `print("${words}")`
const programs = {
  slope(s) {
    const at = `at = ${pythonFloat(s.x0)}\n`
    if (!real(bothSides(known(s).f, s.x0, s.step))) return at + says('f has no value here.')
    return `${at}
def nderiv(at, h=0.001):
    return float((height(at + h) - height(at - h)) / (2 * h))

print("nDeriv:", nderiv(at, ${s.step}))
${slopeOf(s, s.x0).kind === 'smooth' ? 'print("Exact: ", sp.N(sp.diff(f, x).subs(x, at)))' : says('But there is no slope here.')}
for k in range(1, 14):
    h = 10.0**-k
    print(f"h = {h:.0e}   {nderiv(at, h)}")`
  },
  area(s) {
    const issue = problem(s)
    if (issue) return says(issue)
    return `
# Gauss and Kronrod: 15 places between -1 and 1, and how much each one counts
places = [${quad(first.map(({ x }) => abs(x)))}]
counts = [${quad(first.map(({ count }) => count))}]
seven = [${quad(first.map(({ seven }) => seven))}]

def look(a, b):
    middle, half = (a + b) / 2, (b - a) / 2
    many = few = 0
    for p, c, s in zip(places, counts, seven):
        for place in {-p, p}:
            y = float(height(middle + half * place))
            many += c * y * half
            few += s * y * half
    return many, abs(many - few), a, b

parts = [look(${pythonFloat(s.from)}, ${pythonFloat(s.to)})]
while sum(p[1] for p in parts) > 1e-8 * max(1, abs(sum(p[0] for p in parts))) and len(parts) < 40:
    worst = max(parts, key=lambda p: p[1])
    parts.remove(worst)
    _, _, a, b = worst
    parts += [look(a, (a + b) / 2), look((a + b) / 2, b)]
print("fnInt:", sum(p[0] for p in parts), "from", len(parts), "part(s)")

${pythonArea(s)}

print("Exact:", area(${pythonNumber(s.from)}, ${pythonNumber(s.to)}))`
  },
  zero(s) {
    const { list } = zeroSteps(s)
    if (!list.length) return says('f has the same sign at both ends, so nothing is trapped.')
    if (!list.every(({ y }) => real(y))) return says('f has no value at one of the places.')
    return `
a, b = ${pythonFloat(s.from)}, ${pythonFloat(s.to)}
left = float(height(a))
cuts = 0
while b - a > 1e-12 * max(1, abs(a), abs(b)):
    middle = (a + b) / 2
    # The sign changes in one of the two halves.
    if left * float(height(middle)) <= 0:
        b = middle
    else:
        a = middle
    cuts += 1
print("Zero:", b, "after", cuts, "cuts")
print("f is", float(height(b)), "there")`
  },
}
export const calculatorCode = (s) =>
  pythonStart(s, s.key === 'area' && !problem(s)) + '\n' + programs[s.key](s)
