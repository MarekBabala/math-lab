// The graph for two variables when at least one equation is a curve. Solving changes the
// curves, but not the places where they cross. Straight lines have their own graph in lines.js.
import { gap, read, about, Mistake } from './equations.mjs'
import { labels, nameOf, pull, say, shapeOf, spots } from './shapes.mjs'
import { linesOf, toNumbers, trace } from './trace.mjs'
import { inWords } from './pairs.mjs'
import {
  ink,
  marks,
  words,
  clamp,
  ease,
  mix,
  hex,
  W,
  H,
  view,
  margins,
  repaint,
  sheet,
  at as spot,
  line,
  path,
  shape as strokes,
  straight,
  disc,
  dot,
  tag,
  tagWidth,
  handle,
  piece,
} from './paper.js'
import { $, ask, explain } from './lesson.js'
import { current, rewrite, playing, solution, lie, shine } from './solver.js'

// ── The words ───────────────────────────────────────────────────────────────
const picture = (what) =>
    `A graph with an x-axis and a y-axis. It shows ${what}. Every point where they cross makes both equations true.`,
  looks = {
    parabola: {
      tip: 'Drag the line, the curve or a handle',
      picture: picture('a parabola and a line'),
      insight:
        '<h2>Why there are two answers</h2><p>A point is an answer when it makes <b>both</b> equations true. The line tells you y for every x. Write that in the equation of the parabola, and only x is left, with an x² in it. Such an equation has two answers, one, or none.</p><p>Watch the parabola while y disappears: it becomes two upright lines. They go through the same crossings, because a crossing makes both equations true all the time. Now you can read x, and the line tells you the y that belongs to it.</p>',
      task: 'Move the line until it only touches the parabola. How many answers are left?',
      done: 'Only one: the two crossings have come together.',
    },
    circle: {
      tip: 'Drag the circle, the line or a handle',
      picture: picture('a circle and a line'),
      insight:
        '<h2>Where a line cuts a circle</h2><p>x² + y² = 25 says how far a point is from the middle. By the theorem of Pythagoras, that is √25 = 5 for <b>every</b> point of the circle. The line tells you y for every x. Write that in the equation of the circle, and only x is left.</p><p>Two answers: the line cuts the circle. One answer: it only touches it. None: it passes by. And try y = x^2 − 5 instead of the line. How often can a parabola meet a circle?</p>',
      task: 'Move the line until it only touches the circle. How many answers are left?',
      done: 'Only one. A line that touches a circle like this is called a tangent.',
    },
    circles: {
      tip: 'Drag a circle or a handle',
      picture: picture('two circles'),
      insight:
        '<h2>Two circles hide a line</h2><p>Both equations have an x² and a y². Take one equation away from the other, and these parts cancel out. What is left is a <b>straight line</b>, and it goes through both crossings.</p><p>So the hard question becomes an easy one: where does this line cut a circle? You already know how to find out. The same trick finds your place on a map when you know how far away some towers are.</p>',
      task: 'Move one circle until the two circles only touch. How many answers are left?',
      done: 'Only one: the circles share a single point.',
    },
    mix: {
      tip: 'Drag a curve, or type your own equation',
      picture: picture('two curves'),
      insight:
        '<h2>One way for all curves</h2><p>Let one equation tell you what a letter is, and write that in the other equation. One letter is gone, and you can solve what is left. Then go back and find the other letter.</p><p>Sometimes this gets long, or it does not work at all. Then a computer follows both curves and closes in on every crossing, digit by digit. A sign like ≈ tells you that a number is rounded.</p>',
      task: 'Find two curves that cross four times. A circle and a parabola are a good start.',
      done: 'Four crossings, so four pairs of numbers fit both equations.',
    },
  }

// ── Hands ───────────────────────────────────────────────────────────────────
// Every curve has up to two handles, and it can be moved as a whole. `places` are the spots
// where the handles are, and `known` are the texts that they belong to. `sizes` tells how high
// the paper was at that time, and `hand` is the curve that was moved last.
let places = [[], []],
  known = [],
  sizes = [],
  hand,
  grips,
  strips,
  touched,
  reach = { wide: 8, high: 6 }
export function openCrossings(set) {
  places = [[], []]
  known = []
  touched = null
  const go = (i, which) => (x, y) => {
    const { sums, shapes } = solution(),
      next = shapes && pull(gap(sums[i]), shapes[i], places[i], which, x, y, reach)
    if (!next) return
    // A curve stays on the paper, and its numbers stay short enough for typing them.
    const text = say(next.sum)
    try {
      read(text, ['x', 'y'])
    } catch (e) {
      if (e instanceof Mistake) return
      throw e
    }
    const ends = extent(shapeOf(next.sum), toNumbers(next.sum), next.spots[1])
    if (![...ends, next.spots[0].map(Number)].every(near)) return
    hand = i
    places[i] = next.spots
    known[i] = text
    rewrite(set, i, text)
  }
  strips = [0, 1].map((i) => {
    const strip = piece('', go(i, 2), 1)
    strip.button.onpointerenter = () => ((touched = i), repaint())
    strip.button.onpointerleave = () => ((touched = null), repaint())
    return strip
  })
  grips = [0, 1].map((i) => [0, 1].map((k) => handle('', marks[i], go(i, k), 1)))
}
// Two straight lines do not need any of this.
export function hideCrossings() {
  strips?.forEach((strip) => strip(null))
  grips?.flat().forEach((grip) => grip(null))
}

// The equations have changed: find places for the handles, and say what there is to see.
export function followCrossings(set) {
  const film = solution(),
    { answers, shapes, sums, kind, result } = film,
    touches = answers.filter(({ touch }) => touch).length,
    crosses = answers.length - touches,
    words = looks[kind]
  if (W) look(film)
  // Handles keep away from the crossings, from the middle of a circle and from each other.
  const taken = [
    ...answers.map(({ x, y }) => [x.value, y.value]),
    ...shapes.flatMap(({ h, k }) => (h ? [[Number(h), Number(k)]] : [])),
  ]
  // New texts give all handles new places. A hand keeps the handles where they are, but when
  // the paper gets much larger or smaller, those of the other curve have to follow.
  const typed = known.join() !== set.texts.join(),
    old = sums.map((_, i) => {
      const scale = reach.high / sizes[i]
      return !typed && (i === hand || (scale < 1.3 && scale > 1 / 1.3)) ? places[i] : null
    })
  // The hand has just seen the paper at this size.
  if (!typed && old[hand]) sizes[hand] = reach.high
  known = [...set.texts]
  places = old.map((spots) => spots ?? [])
  sums.forEach((sum, i) => {
    if (old[i]) return
    places[i] = spots(gap(sum), shapes[i], reach, [...taken, ...places.flat()], places.flat())
    sizes[i] = reach.high
  })
  shapes.forEach((shape, i) => {
    const name = `Equation ${i + 1}, ${nameOf(shape)}, `
    strips?.[i].button.setAttribute('aria-label', name + 'the whole of it')
    const away = shape.h && Math.hypot(places[i][0][0] - shape.h, places[i][0][1] - shape.k) > 1e-9
    grips?.[i].forEach(({ button }, k) =>
      button.setAttribute('aria-label', name + (away && !k ? 'place' : labels(shape)[k])),
    )
  })
  explain(words)
  film.chip =
    result === 'many'
      ? film.state
      : !answers.length
        ? 'No crossing'
        : touches && !crosses
          ? touches > 1
            ? 'They touch twice'
            : 'They only touch'
          : `${inWords[crosses][0].toUpperCase() + inWords[crosses].slice(1)} crossing${crosses > 1 ? 's' : ''}` +
            (touches ? ` and ${inWords[touches]} touch${touches > 1 ? 'es' : ''}` : '')
  ask(words.task, (kind === 'mix' ? answers.length === 4 : touches === 1 && !crosses) && words.done)
}

// ── The view ────────────────────────────────────────────────────────────────
// The places that show what a curve looks like: how far a circle goes, where a curve turns and
// where a line comes closest to the middle. `f` are its numbers, and `bend` is its second handle.
// There is no such place for curves like x² + xy + y² = 9.
function extent({ kind, u, list, p, q, h, k, r }, f, bend) {
  const [a, b] = [Number(h ?? 0), Number(k ?? 0)],
    size = (n) => Math.sqrt(Math.abs(n))
  if (p) return [[Math.abs(a) + (r > 0 ? size(r / p) : 0), Math.abs(b) + (r > 0 && q < 0 ? 0 : size(r / q))]]
  if (r) return [[Math.abs(a) + size(r), Math.abs(b) + size(r)]]
  if (h) return [[a, b]]
  if (list?.length) {
    const m = list[3] ? -list[2] / (3 * list[3]) : -list[1] / (2 * list[2]),
      high = list.reduceRight((all, n) => all * m + Number(n), 0)
    return [u === 'y' ? [m, high] : [high, m], ...(bend ? [bend.map(Number)] : [])]
  }
  if (!kind.startsWith('line')) return []
  return (linesOf(f) ?? []).map(([a, b, d]) => [a, b].map((n) => (n * d) / (a * a + b * b)))
}
const near = ([x, y]) => Math.abs(x) < 120 && Math.abs(y) < 120
// Everything that matters should be on the paper: crossings, circles, and where a curve turns.
function look(film) {
  const ratio = (W - 2 * margins.side) / (H - margins.top - margins.bottom),
    points = [...film.answers, ...film.also].map(({ x, y }) => [x.value, y.value]),
    // A line is everywhere, so it only counts when there is no crossing.
    extents = film.shapes.map((shape, i) =>
      shape.kind.startsWith('line') && points.length ? [] : extent(shape, film.first[i], places[i][1]),
    ),
    seen = [
      ...points.filter(([x, y]) => Math.abs(x) < 1e3 && Math.abs(y) < 1e4),
      ...extents.flat().filter(near),
    ],
    [xs, ys] = [0, 1].map((k) => Math.max(0, ...seen.map((p) => Math.abs(p[k])))),
    round = film.shapes.some(({ kind }) => ['circle', 'ellipse'].includes(kind))
  // Steep curves get high quickly. Then the two axes have their own scales. Not for a circle,
  // because it has to look round.
  if (ys > 14 && ys > 2 * xs && !round) {
    reach = { wide: Math.max(5, xs * 1.25 + 1), high: ys * 1.18 }
    return [[-reach.wide, reach.wide], [-reach.high, reach.high], {}]
  }
  // Many crossings need a closer look.
  const least = points.length > 4 ? 3.2 : 4.5,
    high = Math.max(least, least / ratio, ys + 1.4, (xs + 1.4) / ratio)
  reach = { wide: high * ratio, high }
  return [[-high * ratio, high * ratio], [-high, high], { equal: true }]
}

// ── The drawing ─────────────────────────────────────────────────────────────
// The parts of a curve on the paper, as lists of pixels
function chains(f) {
  const lines = linesOf(f)
  if (!lines) return trace(f, { W, H, ix: view.ix, iy: view.iy })
  return lines.map((row) => straight(row)).flatMap((ends) => (ends ? [{ points: ends, closed: false }] : []))
}
// x² + y² = 0 is only one point, so it is drawn as a small ring.
const speck = ({ h, k }) => {
  const [x, y] = spot(Number(h), Number(k))
  return {
    points: Array.from({ length: 24 }, (_, i) => [
      x + 9 * Math.cos((i * Math.PI) / 12),
      y + 9 * Math.sin((i * Math.PI) / 12),
    ]),
    closed: true,
  }
}
const answerText = (letter, { exact, value }) => `${letter} ${exact ? '=' : '≈'} ${exact ?? about(value)}`
export function drawCrossings(s) {
  const set = current(s),
    { at } = set,
    film = solution(),
    { answers, found, shots, first, end, shapes } = film,
    [xs, ys, how] = look(film)
  // Coming back to this lesson, the handles have no places yet.
  if (known.join() !== set.texts.join()) followCrossings(set)
  sheet(xs, ys, { ...how, names: ['x', 'y'] })
  const lies = at ? lie(at) : first,
    start = first.map((f, i) => (shapes[i].kind === 'point' ? [speck(shapes[i])] : chains(f))),
    // A curve that has not moved, or has come back
    now = lies.map((f, i) => (f.every((n, k) => Math.abs(n - first[i][k]) < 1e-9) ? start[i] : chains(f))),
    crosses = answers.map(({ x, y }) => spot(x.value, y.value)),
    lost = shapes.findIndex((shape, i) => {
      if (start[i].length || ['never', 'all'].includes(shape.kind)) return false
      const ends = extent(shape, first[i], places[i][1])
      return !ends.length || !ends.every(near)
    })
  $('#state').textContent = film.chip + (lost < 0 ? '' : `. Equation ${lost + 1} is off the paper`)

  // The first curves stay, pale, where they were.
  if (at) start.forEach((all, i) => strokes(all, marks[i] + '4d', 3))
  strips?.forEach((strip, i) => {
    const focused = strip.button.matches(':focus-visible')
    if (focused || touched === i) strokes(start[i], marks[i] + (focused ? '55' : '2e'), 15)
  })
  closeIn(film, at, crosses)

  // From every crossing to both axes. `feet` are the places where the numbers stand.
  const feet = answers.flatMap(({ x, y }, k) =>
    [
      ['x', x, spot(x.value, 0)],
      ['y', y, spot(0, y.value)],
    ].map(([letter, n, foot]) => ({ letter, n, foot, from: crosses[k], ...found[k][letter] })),
  )
  for (const { from, foot, start, row } of feet)
    line(from, foot, at > start ? (marks[row] ?? ink) : '#8a8aa0', 2, { dash: [2, 7] })
  now.forEach((all, i) => {
    strokes(all, marks[i], 4)
  })
  glow(now, at)
  // Next to a curve that both equations share, there can be more crossings.
  for (const cross of [...crosses, ...film.also.map(({ x, y }) => spot(x.value, y.value))]) dot(cross, ink)
  for (const { from, foot, start, time, row } of feet) {
    if (at <= start) continue
    const after = clamp(0, (at - time) / 0.6, 1),
      color = marks[row] ?? ink
    // A drop runs to the axis, and the axis tells the number.
    disc(mix(from, foot, ease(at, start, time)), 6, color, '#fff', 2)
    if (after && after < 1) disc(foot, 6 + 22 * after, null, color + hex(1 - after), 2.5)
  }
  const ring = clamp(0, (at - shots.at(-1).end + 1) / 0.8, 1)
  if (ring && ring < 1)
    for (const cross of crosses) disc(cross, 7 + 34 * ring, null, ink + hex(1 - ring), 2.5)
  const slips = placeFeet(film, feet, start)
  writeLabels(film, at, { start, now, crosses, slips })
  for (const { string, place, time, row } of slips) if (at > time) tag(string, ...place, words[row] ?? ink)

  // Hands can move the curves while the film stands at one of its ends.
  const free = !playing() && (!at || at === end)
  grips?.forEach((pair, i) =>
    pair.forEach((grip, k) => {
      const place = places[i][k] && spot(...places[i][k].map(Number)),
        inside = place && place[0] > 0 && place[0] < W && place[1] > 0 && place[1] < H
      // The one in use stays, even while the paper is still changing its size.
      grip(free && (inside || grip.button === document.activeElement) && labels(shapes[i])[k] ? place : null)
    }),
  )
  strips?.forEach((strip, i) => {
    const home = places[i][0]?.map(Number) ?? [0, 0]
    strip(free && start[i].length ? spot(...home) : null, start[i].length ? band(start[i]) : [], 1)
  })
}
// A strip around a curve, for the hand. A ring is a strip as well: it goes around once on the
// outer side and back on the inner side. The way from one part to the next has no width.
function band(all) {
  const outline = [],
    starts = []
  for (const { points } of all) {
    const step = points.length > 90 ? 2 : 1,
      some = points.filter((_, i) => i % step === 0 || i === points.length - 1),
      side = (turn) =>
        some.map(([x, y], i) => {
          const [a, b] = [some[Math.max(0, i - 1)], some[Math.min(some.length - 1, i + 1)]],
            size = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1
          return [
            clamp(0, x + (turn * 14 * (a[1] - b[1])) / size, W),
            clamp(0, y + (turn * 14 * (b[0] - a[0])) / size, H),
          ]
        }),
      ring = [...side(1), ...side(-1).reverse()]
    outline.push(...ring, ring[0])
    starts.push(ring[0])
  }
  // Back the same way, from part to part
  return [...outline, ...starts.reverse()]
}
// A line of the calculation can change without moving its curve. Then a light runs along it.
function glow(now, at) {
  const lit = shine(at)
  if (!lit) return
  for (let { points } of now[lit.row]) {
    if (points.length < 3)
      points = Array.from({ length: 60 }, (_, i) => mix(points[0], points.at(-1), i / 59))
    for (const [length, width] of [
      [0.16, 9],
      [0.09, 13],
    ]) {
      const [from, to] = [-1, 1].map((end) =>
        Math.round(clamp(0, lit.way * 1.2 - 0.1 + (end * length) / 2, 1) * points.length),
      )
      if (to - from > 1) path(points.slice(from, to), marks[lit.row] + '59', width)
    }
  }
}
// While the computer closes in on a crossing, a ring around it gets smaller with every digit.
function closeIn(film, at, crosses) {
  const shot = film.shots.find(({ close }) => close)
  if (!shot || at < shot.start || at > shot.end) return
  crosses.forEach((cross, answer) => {
    const steps = shot.close.filter((step) => step.answer === answer),
      now = steps.findLastIndex((step) => step.at <= at)
    if (now < 0) return
    const size = (k) => Math.max(11, 70 / 2.1 ** k),
      p = ease(at, steps[now].at, steps[now].at + 0.4),
      fade = 1 - ease(at, shot.end - 0.5, shot.end)
    disc(
      cross,
      now ? size(now - 1) + (size(now) - size(now - 1)) * p : size(0) * (1.5 - 0.5 * p),
      marks[2] + hex(0.14 * fade * (now ? 1 : p)),
      marks[2] + hex(0.7 * fade * (now ? 1 : p)),
      2,
    )
  })
}

// ── The labels ──────────────────────────────────────────────────────────────
const handSpots = () => places.flatMap((pair) => pair.map((p) => spot(...p.map(Number))))
// Points along every part of a curve, close together
const walk = (parts) =>
  parts.map(({ points }) => {
    const list = [points[0]]
    for (const [x, y] of points.slice(1)) {
      const [u, v] = list.at(-1),
        count = Math.max(1, Math.round(Math.hypot(x - u, y - v) / 9))
      for (let n = 1; n <= count; n++) list.push([u + ((x - u) * n) / count, v + ((y - v) * n) / count])
    }
    return list
  })
// Places stay the same as long as the paper does.
function memory(film) {
  const key = [W, H, view.sx(0), view.sy(0), ...view.scale].map((n) => n.toFixed(1)).join()
  return film.labels?.key === key ? film.labels : (film.labels = { key })
}
// The numbers at the axes. Equal numbers share one place, and a number that finds no room is
// left out, because the panel has it as well.
function placeFeet(film, feet, start) {
  const kept = memory(film)
  if (kept.slips) return kept.slips
  const slips = (kept.slips = []),
    holds = handSpots(),
    curves = start.flatMap(walk),
    free = ([x, y], half) =>
      !curves.some((points) => points.some(([a, b]) => Math.abs(a - x) < half + 3 && Math.abs(b - y) < 17)),
    dots = feet.flatMap(({ foot, from }) => [foot, from]),
    clear = ([x, y], half) => !dots.some(([a, b]) => Math.abs(a - x) < half + 7 && Math.abs(b - y) < 20)
  for (const { letter, n, foot, from, time, row } of feet) {
    const string = answerText(letter, n),
      twin = slips.find((slip) => slip.string === string)
    if (twin) {
      if (time < twin.time) Object.assign(twin, { time, row })
      continue
    }
    const half = tagWidth(string) / 2,
      // On the other side of the axis than the crossing
      away = letter === 'x' ? (from[1] > foot[1] ? -1 : 1) : from[0] < foot[0] ? 1 : -1,
      // Next to the foot or a little to the side. The others are further away.
      tries = (sides) =>
        letter === 'x'
          ? sides.flatMap((d) =>
              [0, half, -half, half + 14, -half - 14].map((side) => [
                foot[0] + side,
                foot[1] + 28 * d * away,
              ]),
            )
          : sides.flatMap((d) =>
              [0, -20, 20, -30, 30].map((side) => [foot[0] + (half + 14) * d * away, foot[1] + side]),
            ),
      open = ([x, y]) =>
        x > half + 8 &&
        x < W - half - 8 &&
        y > margins.top - 12 &&
        y < H - margins.bottom + 14 &&
        !holds.some(([a, b]) => Math.abs(a - x) < half + 18 && Math.abs(b - y) < 32) &&
        !slips.some(
          (slip) => Math.abs(slip.place[0] - x) < slip.half + half + 4 && Math.abs(slip.place[1] - y) < 31,
        ),
      close = tries([1, -1]).filter(open),
      far = tries([1.25, -1.25, 1.6, -1.6, 2.2, -2.2]).filter(open),
      uncovered = (place) => clear(place, half),
      // Best is a place without a curve, then one that covers no dot. With many crossings, there is no other.
      place =
        close.find((place) => free(place, half)) ??
        (film.answers.length > 4
          ? null
          : (close.find(uncovered) ?? far.find(uncovered) ?? close[0] ?? far[0]))
    if (place) slips.push({ string, half, place, time, row })
  }
  return slips
}
// A label lies next to its curve. For the picture before and the picture after a step there is
// a good place, and the label glides from one to the other.
function writeLabels(film, at, { start, now, crosses, slips }) {
  const index = film.shots.findLastIndex(({ move, shine }) => (move ?? shine)?.[0] <= at),
    shot = at ? film.shots[index] : undefined,
    said = film.shots.slice(0, Math.max(0, index)).findLast(({ says }) => says)?.says ?? film.says,
    kept = memory(film),
    // The handles are there before the film starts and when it is over.
    last = 'after' + film.shots.findLastIndex(({ move, shine }) => move ?? shine),
    home = (name, all, texts) =>
      (kept[name] ??= placeLabels(all(), texts, { crosses, slips, rest: name === 'rest' || name === last }))
  const write = (places, texts) =>
    texts.forEach((text, i) => {
      // As soon as x = 3 stands at the axis, the label is not needed any more.
      const told = slips.some(({ string, time }) => at > time && string === text.replaceAll('\u00a0', ' '))
      if (text && places[i] && !told) tag(text, ...places[i], words[i])
    })
  if (!shot)
    return write(
      home('rest', () => start, film.says),
      film.says,
    )
  const p = ease(at, ...(shot.move ?? shot.shine)),
    before = home(
      'before' + index,
      () => (shot.before === film.first ? start : shot.before.map(chains)),
      said,
    ),
    after = home('after' + index, () => (p === 1 ? now : shot.after.map(chains)), shot.says ?? said),
    way = before.map((place, i) => (place && after[i] ? mix(place, after[i], p) : p < 0.5 ? place : after[i]))
  // Halfway, the words change.
  write(way, p < 0.5 ? said : (shot.says ?? said))
}
function placeLabels(all, texts, { crosses, slips, rest }) {
  const edge = { left: 26, right: W - 26, top: margins.top + 4, bottom: H - margins.bottom - 4 },
    dots = rest ? handSpots() : [],
    corners = [
      [W - 20, view.sy(0) - 19],
      [view.sx(0) + 19, margins.top - 13],
    ],
    walks = all.map(walk),
    placed = []
  return texts.map((text, i) => {
    const half = text && tagWidth(text) / 2
    let best = null
    for (const list of text ? walks[i] : [])
      for (let k = 2; k < list.length - 2; k += 4) {
        const [x, y] = list[k]
        if (x < edge.left || x > edge.right || y < edge.top || y > edge.bottom) continue
        const [dx, dy] = [list[k + 2][0] - list[k - 2][0], list[k + 2][1] - list[k - 2][1]],
          size = Math.hypot(dx, dy) || 1
        for (const turn of [1, -1]) {
          const [u, v] = [(-dy * turn) / size, (dx * turn) / size],
            off = half * Math.abs(u) + 14 * Math.abs(v) + 9,
            [px, py] = [
              clamp(edge.left + half, x + u * off, edge.right - half),
              clamp(edge.top + 14, y + v * off, edge.bottom - 14),
            ],
            near = (points, wide, high) =>
              points.filter(([a, b, c = 0]) => Math.abs(a - px) < half + c + wide && Math.abs(b - py) < high)
                .length,
            // How many curves run through the label
            under = walks
              .flat()
              .filter((points) =>
                points.some(([a, b]) => Math.abs(a - px) < half + 4 && Math.abs(b - py) < 17),
              ).length,
            // Far away from the crossings there is more room.
            far = Math.min(200, ...crosses.map(([a, b]) => Math.hypot(a - px, b - py))),
            cost =
              5 * under +
              10 * near(dots, 20, 34) +
              6 * near(crosses, 12, 26) +
              8 *
                near(
                  slips.map(({ place, half }) => [...place, half]),
                  4,
                  31,
                ) +
              10 * near(corners, 14, 26) +
              20 * near(placed, 6, 34) +
              2 * near([[view.sx(0), py]], 4, 1) +
              2 * near([[px, view.sy(0)]], 1, 18) -
              far / 60
          if (!best || cost < best.cost) best = { cost, place: [px, py] }
        }
      }
    if (best) placed.push([...best.place, half])
    return best?.place ?? null
  })
}
