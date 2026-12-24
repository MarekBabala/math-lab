// The graph for one variable. Each side of the equation is a curve, and a side without x² and
// x³ is a straight line. Solving changes the curves, but every crossing stays above its x.
import { whole, write, powers } from './equations.mjs'
import {
  ink,
  marks,
  words,
  clamp,
  ease,
  W,
  H,
  view,
  margins,
  repaint,
  sheet,
  at as spot,
  line,
  curve,
  path,
  disc,
  dot,
  tag,
  tagWidth,
  handle,
  piece,
} from './paper.js'
import { $, put, ask } from './lesson.js'
import { openSolver, current, rewrite, playing, solution, lie } from './solver.js'

// A curve is a list: how many ones, how many x, how many x² and how many x³.
const names = ['', 'x', 'xx', 'xxx'],
  worth = (list, x) => list.reduceRight((all, n) => all * x + n, 0),
  // How steep it is there
  slope = (list, x) => worth([list[1], 2 * list[2], 3 * list[3]], x),
  power = (list) => Math.max(1, list.findLastIndex(Boolean)),
  same = (a, b) => a.every((n, k) => Math.abs(n - b[k]) < 1e-9),
  // Where the curve turns, and where a curve with x³ changes from one bend to the other
  middle = ([, b, c, d]) => (d ? -c / (3 * d) : c ? -b / (2 * c) : 0)
function turns(list) {
  const [, b, c, d] = list
  if (!d) return c ? [middle(list)] : []
  const spread = c * c - 3 * d * b
  return spread < 0 ? [] : [-1, 1].map((end) => (-c + end * Math.sqrt(spread)) / (3 * d))
}
const hex = (share) =>
  Math.round(clamp(0, share, 1) * 255)
    .toString(16)
    .padStart(2, '0')
const mix = (a, b, p) => a.map((v, i) => v + (b[i] - v) * p)

// ── The words ───────────────────────────────────────────────────────────────
const looks = [
  {
    tip: 'Drag a line or its handles',
    picture:
      'A graph with an x-axis and a y-axis. Each side of the equation is a line. They cross where both sides are equal.',
    insight:
      '<h2>Why you may do the same to both sides</h2><p>An equation says that two sides are equal. Draw each side as a line, and the answer is the place where the two lines cross: look straight down from there and read x.</p><p>Take x away from both sides, and both lines tilt. Add 4, and both move up. But wherever the sides were equal, they are <b>still equal</b>, so the crossing never leaves its place above x. In the end one side is x alone, and you can read the answer without a graph.</p>',
    task: 'Make an equation that no x can solve. How do its two lines lie?',
    done: 'Side by side: both are equally steep, so they never meet.',
  },
  {
    tip: 'Drag a curve or its handles',
    picture:
      'A graph with an x-axis and a y-axis. Each side of the equation is a curve or a line. They cross where both sides are equal.',
    insight:
      '<h2>Why there can be two answers</h2><p>A curve with x² goes down, turns and comes up again, or the other way round. A line can cross it twice, touch it once, or miss it. So the equation has two answers, one or none.</p><p>When one side is 0, the other side can often be split into brackets. A product is 0 only when <b>one of its brackets</b> is 0, so the curve falls apart into two straight lines, one for each answer. If no simple brackets fit, build a square and take its root. The root can be positive or negative, and that makes two answers as well.</p>',
    task: 'Move the curve or the line until they only touch. How many answers are left?',
    done: 'Only one: where the two answers meet, the line touches the curve.',
  },
  {
    tip: 'Drag a curve or its handles',
    picture:
      'A graph with an x-axis and a y-axis. Each side of the equation is a curve or a line. They can cross up to three times.',
    insight:
      '<h2>Why one answer always stays</h2><p>A curve with x³ starts far below and ends far above, or the other way round. In between it has to pass <b>every height</b>, so it always crosses 0. It can turn twice, so it can cross 0 three times, but not more often.</p><p>Find one answer, and you can split off its bracket. Only x² is left then, and you know how to solve that. Sometimes no simple number fits. Then a computer closes in on the crossing, digit by digit.</p>',
    task: 'Bend the curve until it crosses the other one only once. Can you lose the last crossing, too?',
    done: 'One crossing always stays: the curve begins on one side of the other one and ends on its other side.',
  },
]

// ── Hands ───────────────────────────────────────────────────────────────────
// Every side has two handles. The first one moves it. The second one turns a line, makes a
// curve with x² wider, and bends a curve with x³. `far` is how far from the first handle
// the second one is.
let far, known, grips, strips, touched, kept
export function openCurves(s) {
  const set = current(s)
  far = [2, 2]
  known = ''
  grips = null
  touched = null
  kept = []
  openSolver(set, looks[0], follow)
  const kind = (i) => power(first()[i])
  strips = [0, 1].map((i) => {
    const strip = piece('', (x, y) => moveTo(set, i, x, y), 1)
    strip.button.onpointerenter = () => ((touched = i), repaint())
    strip.button.onpointerleave = () => ((touched = null), repaint())
    return strip
  })
  grips = [0, 1].map((i) => [
    // A line has no place where it turns, so its handle only goes up and down.
    handle('', marks[i], (x, y) => moveTo(set, i, kind(i) < 2 ? 0 : x, y), 1),
    // One key changes the shape by one half.
    handle(
      '',
      marks[i],
      (x, y) => bendTo(set, i, x, y),
      () => [kind(i) < 2 ? Math.abs(far[i]) / 2 : 1, Math.abs(far[i]) ** (kind(i) === 2 ? 2 : 1) / 2],
    ),
  ])
  follow(set)
  repaint()
}
const first = () => solution().first.slice(0, 2),
  // The closest whole number that is still on the paper
  within = (most, value) => clamp(-Math.floor(most), Math.round(value), Math.floor(most))
// The first handle sits where the curve turns, or in the middle of a curve with x³. On a
// line, it sits on the y-axis.
const home = (list) => [middle(list), worth(list, middle(list))]

const exact = (i) => names.map((name) => Object.values(solution().sums[0])[i][name] ?? whole(0))
function writeSide(set, i, list) {
  const both = [exact(0), exact(1)].with(i, list),
    text = both
      .map((side) => write(Object.fromEntries(side.map((n, k) => [names[k], n])), powers))
      .join(' = ')
  // Without any x there is nothing to solve.
  if (both.every((side) => side.slice(1).every((n) => n.zero))) return
  known = text
  rewrite(set, 0, text)
}
// The same shape with its middle at another place. `bend` is the slope there.
function build(shape, bend, x, y) {
  const n = whole,
    [, , c, d] = shape
  if (!d.zero)
    return [
      y.minus(d.times(x).times(x).times(x)).minus(bend.times(x)),
      d.times(x).times(x).times(n(3)).plus(bend),
      d.times(x).times(n(-3)),
      d,
    ]
  return [y.plus(c.times(x).times(x)), c.times(x).times(n(-2)), c, n(0)]
}
const bendOf = ([, b, c, d]) => (d.zero ? whole(0) : b.minus(c.times(c).over(d.times(whole(3)))))
function moveTo(set, i, x, y) {
  const list = exact(i)
  if (power(list.map(Number)) < 2)
    return writeSide(set, i, list.with(0, whole(within(reach.high, y - Number(list[1]) * x))))
  writeSide(
    set,
    i,
    build(
      list,
      bendOf(list),
      whole(within(reach.wide, x)),
      whole(clamp(Math.ceil(reach.low), Math.round(y), Math.floor(reach.top))),
    ),
  )
}
function bendTo(set, i, x, y) {
  const list = exact(i),
    kind = power(list.map(Number)),
    [mx, my] = home(list.map(Number)),
    away = within(reach.wide, x - mx) || Math.sign(far[i]),
    // Halves are the finest steps, so the numbers stay friendly.
    halves = (n) => clamp(-12, Math.round(n * 2), 12)
  far[i] = away
  if (kind < 2) return writeSide(set, i, list.with(1, whole(halves((y - my) / away)).over(whole(2))))
  // The exact place of the first handle
  const px = list[kind - 1].over(list[kind].times(whole(-kind))),
    py = list.reduceRight((all, n) => all.times(px).plus(n), whole(0))
  if (kind === 2) {
    // Without x² it would be no curve any more.
    const width = halves((y - my) / away ** 2) || Math.sign(y - my) || 1
    writeSide(set, i, build(list.with(2, whole(width).over(whole(2))), whole(0), px, py))
  } else {
    const bend = halves((y - my) / away - Number(list[3]) * away ** 2)
    writeSide(set, i, build(list, whole(bend).over(whole(2)), px, py))
  }
}

// ── The view ────────────────────────────────────────────────────────────────
// How far the graph reaches from the middle to the sides, and the heights that it shows
let reach = { wide: 8, high: 6, low: -6, top: 6 }
const seen = (film) => [film.first, ...film.shots.flatMap(({ after }) => (after ? [after] : []))]
function look(film) {
  const ratio = (W - 2 * margins.side) / (H - margins.top - margins.bottom),
    [left, right] = film.first,
    gap = left.map((n, k) => n - right[k]),
    // Every crossing in every picture, and the places where the first curves turn
    spots = seen(film).flatMap((rows) => film.answers.map(({ x }, k) => [x, worth(rows[2 * k], x)]))
  for (const list of [left, right])
    if (power(list) > 1) spots.push(...[middle(list), ...turns(list)].map((x) => [x, worth(list, x)]))
    // Without a crossing, show the part of a line that is closest to the middle.
    else if (!film.answers.length) {
      const x = (-list[0] * list[1]) / (1 + list[1] ** 2)
      spots.push([x, worth(list, x)])
    }
  // Without an answer, the sides are closest where their distance turns.
  if (!film.answers.length) for (const x of turns(gap)) spots.push([x, worth(left, x)], [x, worth(right, x)])
  // Lines that are almost equally steep can cross miles away. That would make the rest tiny.
  const most = film.degree > 1 ? [1e4, 1e9] : [100, 400],
    near = spots.filter((p) => p.every((n, k) => Math.abs(n) < most[k])),
    [xs, ys] = [0, 1].map((k) => Math.max(0, ...near.map((p) => Math.abs(p[k])))),
    // The answers of x³ often lie close together.
    least = film.degree > 2 ? 4.5 : 6,
    high = Math.max(least, least / ratio, ys + 1.4, (xs + 1.4) / ratio)
  if (ys > 12) {
    // Steep lines and curves get high quickly. Then the two axes have their own scales.
    const wide = Math.max(film.degree > 1 ? 4 : 6, xs + 2),
      heights = [0, ...near.map((p) => p[1]), ...(film.degree > 1 ? [] : film.first.map((list) => list[0]))],
      [low, top] = [Math.min(...heights), Math.max(...heights)],
      room = (top - low) * 0.14
    reach = { wide, high: Math.max(top, -low) + room, low: low - room, top: top + room }
    return [[-wide, wide], [low - room, top + room], {}]
  }
  reach = { wide: high * ratio, high, low: -high, top: high }
  return [[-high * ratio, high * ratio], [-high, high], { equal: true }]
}

// The equation has changed: find places for the handles, and say what there is to see.
function follow(set) {
  const film = solution(),
    { degree, answers, result } = film,
    [left, right] = first(),
    gap = left.map((n, k) => n - right[k]),
    // Where a curve only touches the other side, it is as steep as that side.
    touches = answers.filter(
      ({ x }) => Math.abs(slope(gap, x)) < 1e-6 && Math.abs(2 * gap[2] + 6 * gap[3] * x) > 1e-6,
    ).length,
    crosses = answers.length - touches,
    words = looks[degree - 1]
  if (W) look(film)
  if (known !== set.texts[0]) {
    known = set.texts[0]
    kept = []
    const taken = [...answers.map(({ x }) => [x, worth(left, x)]), ...[left, right].map(home)]
    ;[left, right].forEach((list, i) => {
      const [mx] = home(list),
        kind = power(list),
        best = kind > 1 ? 2 : reach.wide / 2,
        cost = (t) => {
          const [x, y] = [mx + t, worth(list, mx + t)]
          return (
            Math.abs(Math.abs(t) - best) +
            (Math.abs(x) > reach.wide * 0.94 ? 60 : 0) +
            (y > reach.top - reach.high * 0.12 || y < reach.low + reach.high * 0.12 ? 40 + Math.abs(y) : 0) +
            (taken.some(([u, v]) => Math.hypot((x - u) / reach.wide, (y - v) / reach.high) < 0.2) ? 9 : 0) +
            (Number.isInteger(y) ? 0 : 1)
          )
        }
      far[i] = Array.from({ length: 2 * Math.floor(reach.wide) + 1 }, (_, k) => k - Math.floor(reach.wide))
        .filter(Boolean)
        .reduce((a, b) => (cost(b) < cost(a) ? b : a))
      taken.push([mx + far[i], worth(list, mx + far[i])])
    })
  }
  ;[left, right].forEach((list, i) => {
    const kind = power(list) - 1,
      side = i ? 'Right side, ' : 'Left side, '
    strips?.[i].button.setAttribute('aria-label', side + (kind ? 'whole curve' : 'whole line'))
    grips?.[i].forEach(({ button }, k) =>
      button.setAttribute(
        'aria-label',
        side +
          [
            ['up and down', 'slope'],
            ['place', 'width'],
            ['place', 'bend'],
          ][kind][k],
      ),
    )
  })
  put('#insight', words.insight)
  if ($('#tip').textContent !== words.tip) $('#tip').textContent = words.tip
  $('#graph').setAttribute('aria-label', words.picture)
  $('#state').textContent =
    result === 'many'
      ? degree > 1
        ? 'The same curve twice'
        : 'The same line twice'
      : !answers.length
        ? degree > 1
          ? 'No crossing'
          : 'Side by side, no crossing'
        : touches
          ? crosses
            ? 'One crossing and one touch'
            : 'They only touch'
          : ['One crossing', 'Two crossings', 'Three crossings'][crosses - 1]
  ask(
    words.task,
    (degree < 2
      ? result === 'none'
      : degree < 3
        ? touches && !crosses
        : gap[3] && crosses === 1 && !touches) && words.done,
  )
}

// ── The drawing ─────────────────────────────────────────────────────────────
export function drawCurves(s) {
  const set = current(s),
    { at } = set,
    film = solution(),
    { answers, found, shots, end } = film,
    [xs, ys, how] = look(film)
  sheet(xs, ys, { ...how, names: ['x', 'y'] })
  const rows = lie(at),
    // Far outside of the paper, the height does not matter any more.
    [lowest, highest] = [view.iy(H + 300), view.iy(-300)],
    [start, stop] = [view.ix(-6), view.ix(W + 6)],
    plot = (list, ...style) => curve((x) => clamp(lowest, worth(list, x), highest), start, stop, ...style),
    [left, right] = film.first

  // The first sides stay, pale, where they were.
  if (at) [left, right].forEach((list, i) => plot(list, marks[i] + '4d', 3))
  strips?.forEach((strip, i) => {
    const focused = strip.button.matches(':focus-visible')
    if (focused || touched === i) plot(film.first[i], marks[i] + (focused ? '55' : '2e'), 15)
  })
  closeIn(film, at)

  // From the crossings down to the axis
  const crosses = answers.map(({ x }, k) => [x, worth(rows[2 * k], x)])
  crosses.forEach(([x, y], k) =>
    line(spot(x, y), spot(x, 0), at < found[k].start ? '#8a8aa0' : ink, 2, { dash: [2, 7] }),
  )
  rows.forEach((list, i) => {
    if (!twin(rows, i)) plot(list, marks[i % 2], 4)
  })
  const tags = []
  crosses.forEach(([x, y], k) => {
    dot(spot(x, y), ink)
    // A drop runs down to the axis, and the axis tells the number.
    const { start, time } = found[k],
      foot = spot(x, 0),
      after = clamp(0, (at - time) / 0.6, 1)
    if (at <= start) return
    disc(mix(spot(x, y), foot, ease(at, start, time)), 6, ink, '#fff', 2)
    if (after && after < 1) disc(foot, 6 + 22 * after, null, ink + hex(1 - after), 2.5)
    if (at <= time) return
    const string = answerText(answers[k]),
      half = tagWidth(string) / 2,
      free = (dy) => !tags.some(([u, v, wide]) => Math.abs(u - foot[0]) < wide + half + 4 && v === dy),
      down = y < 0 ? -1 : 1,
      dy = [28, -28, 60, -60].map((n) => n * down).find(free) ?? 28
    tags.push([foot[0], dy, half])
    tag(string, foot[0], foot[1] + dy, ink)
  })
  const ring = clamp(0, (at - shots.at(-1).end + 1) / 0.8, 1)
  if (ring && ring < 1)
    for (const cross of crosses) disc(spot(...cross), 7 + 34 * ring, null, ink + hex(1 - ring), 2.5)
  writeLabels(film, at)

  // Hands can move the sides while the film stands at one of its ends.
  const free = !playing() && (!at || at === end)
  grips?.forEach((pair, i) => {
    places(i).forEach((place, k) => {
      const [x, y] = spot(...place)
      pair[k](free && x > 0 && x < W && y > 0 && y < H ? [x, y] : null)
    })
    if (!free) return strips[i](null)
    const list = film.first[i],
      points = Array.from({ length: Math.ceil(W / 8) + 1 }, (_, k) => {
        const x = view.ix(k * 8),
          tilt = (-slope(list, x) * view.scale[1]) / view.scale[0],
          size = Math.hypot(1, tilt)
        return [k * 8, view.sy(clamp(lowest, worth(list, x), highest)), (-tilt / size) * 11, 11 / size]
      }),
      edge = (turn) => points.map(([x, y, u, v]) => [x + turn * u, clamp(0, y + turn * v, H)])
    strips[i](spot(...places(i)[0]), [...edge(1), ...edge(-1).reverse()], 1)
  })
}
// The places of both handles of a side
function places(i) {
  const list = first()[i],
    [x, y] = home(list)
  return [
    [x, y],
    [x + far[i], worth(list, x + far[i])],
  ]
}
const answerText = ({ exact, text }) => `x ${exact ? '=' : '≈'} ${text}`
// Is the same curve in the list already?
const twin = (rows, i) => rows.some((other, k) => k < i && k % 2 === i % 2 && same(other, rows[i]))

// Without a fraction as the answer, a strip around the crossing gets ten times narrower with
// every digit.
function closeIn(film, at) {
  const shot = film.shots.find(({ close }) => close)
  if (!shot || at < shot.start || at > shot.end) return
  film.answers.forEach(({ x }, answer) => {
    const steps = shot.close.filter((step) => step.answer === answer),
      now = steps.findLastIndex((step) => step.at <= at),
      // The strip holds all numbers that are rounded to the same digits.
      strip = (k) => (k < 0 ? [x, 0] : [Number(x.toFixed(steps[k].digits)), 0.5 / 10 ** steps[k].digits])
    if (now < 0) return
    const p = ease(at, steps[now].at, steps[now].at + 0.4),
      [middle, half] = now ? mix(strip(now - 1), strip(now), p) : [strip(0)[0], strip(0)[1] * p],
      [a, b] = [view.sx(middle - half), view.sx(middle + half)],
      fade = 1 - ease(at, shot.end - 0.5, shot.end)
    path(
      [
        [a, 0],
        [Math.max(b, a + 2), 0],
        [Math.max(b, a + 2), H],
        [a, H],
      ],
      null,
      0,
      { fill: marks[2] + hex(0.2 * fade) },
    )
  })
}

// ── The labels ──────────────────────────────────────────────────────────────
// A label lies next to its curve, close to the edge of the paper. For the picture before and
// the picture after a step there is a good place, and the label glides from one to the other.
function writeLabels(film, at) {
  const index = film.shots.findLastIndex(({ move }) => move && move[0] <= at),
    shot = film.shots[index],
    said = film.shots.slice(0, Math.max(0, index)).findLast(({ says }) => says)?.says ?? film.says
  if (!shot || !at) {
    kept = settle(film, film.first, film.says, kept)
    return writeAll(film.first, film.says, kept)
  }
  const p = ease(at, ...shot.move),
    [from, to] = [settle(film, shot.before, said, []), settle(film, shot.after, shot.says, [])],
    way = from.map((place, i) => (place && to[i] ? mix(place, to[i], p) : p < 0.5 ? place : to[i]))
  // Halfway, the words change. A curve that splits gets its second label then.
  if (p < 0.5) writeAll(shot.before, said, way)
  else writeAll(shot.after, shot.says, way)
}
const writeAll = (rows, texts, places) =>
  rows.forEach((_, i) => {
    if (places[i] && !twin(rows, i)) tag(texts[i], places[i][0], places[i][1], words[i % 2])
  })
function settle(film, rows, texts, old) {
  const edge = { left: 26, right: W - 26, top: margins.top + 4, bottom: H - margins.bottom - 4 },
    step = 2,
    heights = rows.map((list, i) =>
      twin(rows, i)
        ? null
        : Array.from({ length: Math.ceil((edge.right - edge.left) / step) }, (_, k) =>
            view.sy(worth(list, view.ix(edge.left + k * step))),
          ),
    ),
    // Handles are there in the first picture only.
    dots = rows === film.first && grips ? [0, 1].flatMap((i) => places(i).map((p) => spot(...p))) : [],
    crosses = film.answers.map(({ x }, k) => spot(x, worth(rows[2 * k], x))),
    // The answers get their own labels at the axis.
    feet = film.answers.map((answer) => [...spot(answer.x, 0), tagWidth(answerText(answer)) / 2]),
    corners = [
      [W - 20, view.sy(0) - 19],
      [view.sx(0) + 19, margins.top - 13],
    ],
    placed = []
  // How many curves run through a label
  const covered = (x, y, half) =>
    heights.filter((line) => {
      if (!line) return false
      const [from, to] = [x - half - 4, x + half + 4].map((px) => Math.round((px - edge.left) / step))
      for (let k = Math.max(1, from); k <= Math.min(to, line.length - 1); k++)
        if (Math.min(line[k], line[k - 1]) < y + 17 && Math.max(line[k], line[k - 1]) > y - 17) return true
    }).length
  rows.forEach((list, i) => {
    const line = heights[i]
    if (!line) return placed.push(placed[rows.findIndex((other, k) => k % 2 === i % 2 && same(other, list))])
    const half = tagWidth(texts[i]) / 2,
      inside = (k) => line[k] > edge.top && line[k] < edge.bottom
    let best = null
    const attempt = (k, far) => {
      const tilt = ((line[k + 1] ?? line[k]) - (line[k - 1] ?? line[k])) / (2 * step),
        size = Math.hypot(1, tilt),
        off = (half * Math.abs(tilt)) / size + 14 / size + 8
      for (const turn of [1, -1]) {
        const want = [edge.left + k * step + (turn * tilt * off) / size, line[k] - (turn * off) / size],
          [x, y] = [
            clamp(edge.left + half, want[0], edge.right - half),
            clamp(edge.top + 14, want[1], edge.bottom - 14),
          ],
          near = (list, wide, high) =>
            list.filter(
              (p) => p && Math.abs(p[0] - x) < half + (p[2] ?? 0) + wide && Math.abs(p[1] - y) < high,
            ).length,
          cost =
            far * 1.2 +
            5 * covered(x, y, half) +
            10 * near(dots, 20, 34) +
            6 * near(crosses, 12, 26) +
            8 * near(feet, 4, 46) +
            10 * near(corners, 14, 26) +
            20 * near(placed, 6, 34) -
            (old[i] && Math.hypot(old[i][0] - x, old[i][1] - y) < 60 ? 3 : 0)
        if (!best || cost < best.cost) best = { cost, place: [x, y, half] }
      }
    }
    // Every part of the curve on the paper has two ends. Walk from there to its middle.
    for (let from = 0; from < line.length; from++) {
      if (!inside(from) || (from && inside(from - 1))) continue
      let to = from
      while (to + 1 < line.length && inside(to + 1)) to++
      for (const [begin, end, way] of [
        [from, to, 1],
        [to, from, -1],
      ]) {
        const stops = [30, 80, 140, 210, 290]
        let gone = 0
        for (let k = begin, n = 0; n < stops.length && k !== end + way; k += way) {
          if (gone >= stops[n] || k === end) attempt(k, n++)
          if (k !== end) gone += Math.hypot(step, line[k + way] - line[k])
        }
      }
    }
    placed.push(best?.place ?? null)
  })
  return placed
}
