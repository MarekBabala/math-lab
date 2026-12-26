// Proofs, the tab Spot the cheat: a picture that looks exact can be wrong, and a proof is what finds the cheat. Picture 1
// cuts a square of 64 into four pieces that make a rectangle of 65. Picture 2 folds a staircase round a circle, and its
// length stays 4. The numbers and the films are in cheat.mjs and the paper in cheatdraw.js.
import { marks, words, clamp, handle, move, ease, calm } from './paper.js'
import { $, layer, formulaBox, measures, facts, put, reopen } from './lesson.js'
import { Mistake } from './functions.mjs'
import { cheat as bank } from './guesses.mjs'
import {
  sizes,
  cut,
  split,
  area,
  excess,
  across,
  slopes,
  sliver,
  stairEnd,
  stairStops,
  pieceEnd,
  pieceStops,
  farthest,
  inside,
  around,
} from './cheat.mjs'
import {
  drawPieces,
  drawStairs,
  useGrips,
  locked,
  secret,
  gapWidth,
  pieceFilm,
  stairFilm,
  marked,
} from './cheatdraw.js'
import { dial, bindDial, begin, touch, small, update, playing } from './calculus.js'

const { abs, round, log2, atan2, PI } = Math

export const drawCheat = (s) => (s.how === 'stairs' ? drawStairs(s) : drawPieces(s))

// `how` is the picture: the pieces or the staircase. The pieces have the side of the square, how far they have glided from
// the square (0) to the rectangle (1), how much of the line is drawn true (0 to 1), and the place of the lens on the line
// from corner to corner. The staircase has the number of folds, so that 2 ^ fold is the number of steps in a quarter, the
// angle of the lens on the circle, and two layers. `ask` names the question that stands, so that the paper can answer it,
// and `shown` says that the film has already shown the answer, so that a hand which takes the film over does not hide it.
export const start = {
  t: 0,
  own: false,
  how: 'pieces',
  side: 8,
  glide: 0,
  honest: 0,
  spot: 0.5,
  fold: 0,
  angle: 45,
  polygon: 0,
  area: false,
  ask: '',
  shown: false,
}

const [orange, teal, violet] = words,
  bold = (text, color) => `<b style="color:${color}">${text}</b>`,
  paper = '#211f3c',
  // A share that has not landed yet never reads 100%.
  percent = (g) => `${+Math.min(g < 1 ? 99.9 : 100, g * 100).toFixed(1)}%`,
  sum = (n) => cut(n).map((q) => area(q.from)),
  ratio = ([top, bottom]) => `${top}/${bottom}`,
  an = (kind, word = kind) => (kind === 'gap' ? 'a ' : 'an ') + word,
  // Numbers with fewer digits while things move
  digits = (x, most) => small(+x.toPrecision(playing() ? 2 : most), 8),
  many = (n) => `${n} step${n === 1 ? '' : 's'}`

// ── The tab ─────────────────────────────────────────────────────────────────
const pictures = (s) =>
  `<span class="pictures" role="group" aria-label="Picture">${[
    ['pieces', 'Cut the square'],
    ['stairs', 'Fold the corners'],
  ]
    .map(
      ([id, name]) =>
        `<button class="tool" data-rule="${id}" aria-pressed="${s.how === id}">${name}</button>`,
    )
    .join('')}</span>`
export function openCheat(s) {
  begin(s, s.how === 'stairs' ? stairs(s) : pieces(s))
}
// The two buttons above the drawing. A new picture is a new tab layout, so the lesson opens it again.
function choosePicture(s) {
  document.querySelectorAll('[data-rule]').forEach((button) => {
    button.onclick = () => {
      if (button.dataset.rule === s.how) return
      touch(s, { how: button.dataset.rule })
      reopen()
      $(`[data-rule="${s.how}"]`).focus()
    }
  })
}
const readPercent = (text) => {
  const plain = text.trim().replace('−', '-').replace(/%$/, '')
  if (!/^-?(\d+\.?\d*|\.\d+)$/.test(plain)) throw new Mistake('Type a share here, such as 0, 50 or 100%.')
  return plain / 100
}
// A row of buttons in the panel, one for each number
const row = (id, label, list, name) =>
  `<div class="ways" id="${id}" role="group" aria-label="${label}"><span>${label}</span>${list
    .map((n) => `<button class="tool" data-n="${n}" aria-label="${name(n)}">${n}</button>`)
    .join('')}</div>`
const bindRow = (id, use) =>
  ($('#' + id).onclick = (e) => {
    const button = e.target.closest('button')
    if (button && !button.disabled) use(+button.dataset.n)
  })
const pressed = (id, on) =>
  document.querySelectorAll(`#${id} button`).forEach((b) => b.setAttribute('aria-pressed', on(+b.dataset.n)))

// ── Picture 1: the pieces ───────────────────────────────────────────────────
const squares = {
  sides: [
    'Fibonacci squares',
    sizes.map((side) => ({
      name: `${side} × ${side}: ${excess(side) > 0 ? 'a gap' : 'the pieces overlap'}`,
      side,
    })),
  ],
}
function pieces(s) {
  return {
    examples: squares,
    plain: 'Four pieces',
    label: 'Square',
    title: (s) => `${s.side} × ${s.side}`,
    stops: () => pieceStops,
    look: () => ({
      tools: pictures(s) + layer('honest', 'True edges', marks[0], s.honest > 0.5),
      tip: 'Slide the pieces',
      picture:
        'A square cut into two triangles and two trapezoids. A slider glides the four pieces into a shape that looks like a rectangle. A thick pencil line runs along the slanted line from corner to corner. A round glass can be dragged along that line and shows it larger.',
      insight,
    }),
    panel: () =>
      `<div id="numbers"></div>
      <div class="params moves">${dial('glide', 'Pieces', 0, 1, 0.01, 0)}</div>
      ${row('sizes', 'Side', sizes, (n) => `${n} by ${n}`)}`,
    bind: bindPieces,
    film: () => ({ name: 'Move the pieces', end: pieceEnd }),
    update: updatePieces,
    adopt: (s) => {
      const v = pieceFilm(s)
      return {
        glide: +v.g.toFixed(4),
        honest: +v.honest.toFixed(3),
        spot: +v.spot.toFixed(3),
        shown: !locked(s),
      }
    },
    reveal: (s) => Object.assign(s, { glide: 0, honest: 0, spot: 0.5 }),
    // Another answer is checked in the picture as well. A film that is past the middle of the check goes back to its
    // start, and one that was taken back to the beginning plays from there, with whole pieces.
    again(s) {
      if (marked(s) < 0) return null
      if (!s.t) return (this.reveal(s), 0)
      return s.t > (pieceStops[1] + pieceStops[2]) / 2 ? pieceStops[1] : null
    },
    tasks: pieceTasks,
  }
}
function bindPieces(s) {
  choosePicture(s)
  bindDial(
    s,
    'glide',
    () => pieceFilm(s).g,
    (g) => {
      if (g < 0 || g > 1) return 'Stay between 0 and 100%.'
      touch(s, { glide: g })
    },
    { text: percent, read: readPercent },
  )
  $('#honest').onchange = (e) => touch(s, { honest: +e.target.checked })
  bindRow('sizes', (side) => touch(s, { side }))
  // The lens is a point on the line from corner to corner. A hand puts it at the nearest place on that line.
  const line = () => sliver(s.side)[2]
  useGrips([
    handle(
      'Lens on the line',
      marks[0],
      (x, y) => {
        const [cx, cy] = line()
        touch(s, { spot: clamp(0.03, +((x * cx + y * cy) / (cx * cx + cy * cy)).toFixed(3), 0.97) })
      },
      () => (0.03 * (line()[0] ** 2 + line()[1] ** 2)) / line()[0],
    ),
  ])
}
function updatePieces(s) {
  const v = pieceFilm(s),
    lock = locked(s),
    n = s.side,
    [, p] = split(n),
    rect = (n + p) * p,
    kind = excess(n) > 0 ? 'gap' : 'overlap',
    sl = slopes(n)
  put(
    '#numbers',
    formulaBox(`<div>${sum(n).join(' + ')} = ${n * n}</div>`, sum(n).join(' + ').length + 7) +
      measures(
        ['Square', `${n} × ${n} = ${n * n}`, paper],
        ['Rectangle', `${n + p} × ${p} = ${rect}`, paper],
      ) +
      facts(
        ['Slopes', lock ? '?' : `${bold(ratio(sl.triangle), teal)} and ${bold(ratio(sl.trapezoid), violet)}`],
        ['The edges differ by', lock ? '?' : `${small(abs(sl.bend), 4)}°`],
        ['Hidden', lock ? '?' : bold(`${an(kind)} of 1 square`, orange)],
      ),
  )
  $('#honest').checked = v.honest > 0.5
  $('#honest').disabled = lock
  pressed('sizes', (side) => side === n)
  const heard =
    v.film || lock
      ? ''
      : `<span class="unseen"> The slopes are ${ratio(sl.triangle)} and ${ratio(sl.trapezoid)}. Along the line lies ${an(kind)} of exactly 1 square.${
          v.lens > 0.5
            ? ` At ${round(100 * v.spot)} percent along the line, the ${kind} is ${gapWidth(n, v.spot)} wide.`
            : ''
        }</span>`
  return {
    state: `<span>${pieceCaption(s, v)}</span>` + heard,
    tip: lock ? 'Guess first' : v.lens > 0.5 ? 'Drag the orange point' : 'Slide the pieces',
    warn: false,
    code: pieceCode(s),
  }
}
function pieceCaption(s, v) {
  const n = s.side,
    [, p] = split(n),
    kind = excess(n) > 0 ? 'gap' : 'overlap',
    sl = slopes(n),
    rect = (n + p) * p,
    what = bold(kind, orange)
  if (!v.film) {
    if (!v.g) return `A square of ${n} × ${n} = ${n * n} small squares, cut in four.`
    if (v.g < 1) return `The four pieces add up to ${n * n} squares, all the way.`
    return !locked(s) && v.honest > 0.5
      ? `True edges: ${an(kind, what)} of exactly 1 square on the line.`
      : `The same pieces seem to make ${n + p} × ${p} = ${rect} small squares.`
  }
  const picked = marked(s),
    checked = [
      `Weigh the pieces again: ${sum(n).join(', ')}. Nothing grew.`,
      `Count the squares: ${n} × ${n} = ${n * n}, but ${n + p} × ${p} = ${rect}.`,
      'The line looks straight. Is it? Look closer.',
      `The pieces still add up to ${n * n}. The rectangle has ${rect}.`,
    ]
  return [
    `Cut the square into four pieces: ${n * n} small squares.`,
    `Slide the pieces into what looks like a rectangle: ${n + p} × ${p} = ${rect}.`,
    checked[picked < 0 ? 3 : picked],
    'A thick line hid something. Look closely along it.',
    `The slopes ${bold(ratio(sl.triangle), teal)} and ${bold(ratio(sl.trapezoid), violet)} differ: ${an(kind, what)} of 1 square hides there.`,
  ][v.scene]
}

// ── Questions of the pieces ─────────────────────────────────────────────────
// For a size that is not 8, the answers are made from its numbers. One of two is right: the rectangle has one more
// square (a gap) or one less (an overlap).
function sizeChips(s) {
  const n = s.side,
    [, p] = split(n),
    rect = (n + p) * p,
    gap = excess(n) > 0,
    far = `${n + p} × ${p} = ${rect}`
  return [
    [
      'a gap of 1',
      gap
        ? `The rectangle holds ${rect}, which is 1 more than ${n * n}. So a gap of exactly 1 square lies along the line.`
        : `The rectangle holds ${rect}, which is 1 less than ${n * n}. With a gap, it would hold more than ${n * n}, not less.`,
      gap,
    ],
    [
      'an overlap of 1',
      gap
        ? `The rectangle holds ${rect}, which is more than ${n * n}. With an overlap, it would hold less than ${n * n}, not more.`
        : `The rectangle holds ${rect}, which is 1 less than ${n * n}. So the pieces overlap by exactly 1 square.`,
      !gap,
    ],
    ['it fits', `${far} is not ${n * n}. The pieces cannot fit exactly: the numbers of squares differ by 1.`],
    [
      'a gap of 2',
      `1 is the difference, not 2${gap ? '' : ', and an overlap makes the rectangle hold less'}. It is exactly 1 square.`,
    ],
  ]
}
// A new question starts with nothing shown yet, so that no hand can give its answer away.
const asks = (ask, more) => (s) => Object.assign(s, { ask, shown: false }, more?.(s)),
  eights = (s) => s.side === 8,
  pieceTasks = [
    {
      first: true,
      when: eights,
      says: () => 'The same four pieces make 64 and 65. Where is the cheat?',
      chips: () => bank.where,
      start: asks('where'),
    },
    {
      first: true,
      when: (s) => !eights(s),
      says: (s) =>
        `A square of ${s.side} × ${s.side} = ${s.side ** 2} is cut the same way. What lies along the slanted line?`,
      chips: sizeChips,
      start: asks('size'),
    },
    {
      when: eights,
      says: () => 'Which fact about the slanted edges shows that they are not one straight line?',
      chips: () => bank.proof,
      start: asks('proof'),
    },
    {
      says: () => 'Choose 21 and drag the orange point to the middle of the line. How wide is the gap there?',
      start: (s) => Object.assign(s, { ask: '', t: 0, side: 8, glide: 1, honest: 1, spot: 0.15 }),
      done: (s) =>
        s.side === 21 &&
        s.glide === 1 &&
        !s.t &&
        abs(s.spot - 0.5) < 0.12 &&
        `${gapWidth(21, s.spot)} squares wide, against about 0.117 at 8. The gap is still exactly 1 square, and it is longer.`,
      solve: () => ({ side: 21, glide: 1, honest: 1, spot: 0.5 }),
    },
  ]

// ── Picture 2: the staircase ────────────────────────────────────────────────
const steps = [1, 2, 4, 8, 16, 32, 64, 128],
  stairExamples = {
    folds: [
      'Round a circle',
      [
        ['The square round it: 1 step in every quarter', 0],
        ['4 steps in every quarter', 2],
        ['16 steps in every quarter', 4],
        ['128 steps: it looks like the circle', 7],
      ].map(([name, fold]) => ({ name, fold })),
    ],
  },
  // The staircase has the steps of the nearest whole fold, and the numbers belong to those.
  stepsOf = (v) => 2 ** round(v.fold)
function stairs(s) {
  return {
    examples: stairExamples,
    plain: 'A staircase',
    label: 'Circle',
    title: () => 'diameter 1',
    stops: () => stairStops,
    look: () => ({
      tools:
        pictures(s) +
        layer('polygon', 'Polygon', paper, s.polygon > 0.5) +
        layer('area', 'Area', marks[1], s.area),
      tip: 'Fold the corners',
      picture:
        'A circle of diameter 1 in a square. A staircase of teal steps goes round the circle, and every fold makes the steps smaller, so that it hugs the circle. A round glass in the middle of the circle shows a place on the circle larger: there, the stairs only go across and down.',
      insight,
    }),
    panel: () =>
      `<div id="numbers"></div>
      ${row('steps', 'Steps', steps, (n) => `${n} steps in a quarter`)}`,
    bind: bindStairs,
    film: () => ({ name: 'Fold the corners', end: stairEnd }),
    update: updateStairs,
    adopt: (s) => {
      const v = stairFilm(s)
      return { fold: +v.fold.toFixed(4), polygon: +v.polygon.toFixed(3), shown: !locked(s) }
    },
    reveal: (s) => Object.assign(s, { fold: 0, polygon: 0 }),
    tasks: stairTasks,
  }
}
// A new number of steps folds the corners in (or out) step by step, and then stands still.
function foldTo(s, fold) {
  touch(s, {})
  const from = s.fold
  if (calm.matches || from === fold) return touch(s, { fold })
  let done = 0
  move((ms) => {
    done = Math.min(1, done + ms / (650 * Math.sqrt(abs(fold - from))))
    s.fold = done === 1 ? fold : from + (fold - from) * ease(done, 0, 1)
    update(s)
    return done === 1
  })
}
function bindStairs(s) {
  choosePicture(s)
  bindRow('steps', (n) => foldTo(s, log2(n)))
  for (const id of ['polygon', 'area']) $('#' + id).onchange = (e) => touch(s, { [id]: +e.target.checked })
  // The lens is a point on the circle, in the first quarter, where the corner of the square was.
  useGrips([
    handle(
      'Lens on the circle',
      marks[0],
      (x, y) => touch(s, { angle: clamp(3, +((atan2(x, y) * 180) / PI).toFixed(1), 87) }),
      0.05,
    ),
  ])
}
function updateStairs(s) {
  const v = stairFilm(s),
    lock = locked(s),
    N = stepsOf(v),
    here = (s.angle * PI) / 180,
    wide = Math.sin(here) + Math.cos(here)
  put(
    '#numbers',
    formulaBox('<div>2 across + 2 down = 4</div>', 20) +
      measures(['Staircase', '4', teal], ['Circle', lock ? '?' : 'π ≈ 3.1416', words[2]]) +
      facts(
        ['Steps in all', Number.isInteger(v.fold) ? `4 · ${N} = ${4 * N}` : '—'],
        ['Farthest corner', `${digits(farthest(2 ** v.fold), 3)} away`],
        ['Area inside the steps', digits(inside(2 ** v.fold), 4)],
      ),
  )
  $('#polygon').checked = v.polygon > 0.5
  $('#polygon').disabled = lock
  $('#area').checked = s.area
  pressed('steps', (n) => n === N && Number.isInteger(v.fold))
  const heard = v.film
    ? ''
    : `<span class="unseen"> ${many(N)} in every quarter, ${4 * N} in all. The farthest corner is ${small(farthest(N), 4)} from the circle.${
        secret(s)
          ? ''
          : ` Close in, at ${round(s.angle)} degrees a stair is about ${small(wide, 4)} times as long as the circle there.`
      }</span>`
  return {
    state: `<span>${stairCaption(s, v, N)}</span>` + heard,
    tip: lock ? 'Guess first' : v.zoom > 0.5 && N >= 8 ? 'Drag the orange point' : 'Fold the corners',
    warn: false,
    code: stairCode(s),
  }
}
function stairCaption(s, v, N) {
  const start = 'A circle 1 wide in a square. The square is 4 around.'
  if (!v.film) {
    if (!v.fold) return start
    return Number.isInteger(v.fold)
      ? `${many(N)} in a quarter. Still ${bold('4', teal)} long: 2 across, 2 down.`
      : 'The corners fold in. Across and down stay the same.'
  }
  return [
    start,
    `Fold the corners in: ${many(N)} in a quarter. Still ${bold('4', teal)} long.`,
    `Closer in, the stairs only go ${bold('across and down', teal)}.`,
    `A polygon round it turns with it: ${small(around(N), 4)} long.`,
    `Close in place, not in direction. The circle is ${bold('π', words[2])}, not 4.`,
  ][v.scene]
}

// ── Questions of the staircase ──────────────────────────────────────────────
const stairTasks = [
  {
    first: true,
    says: () =>
      'The circle has diameter 1. The staircase comes as close as you like, and its length is 4. How long is the circle?',
    chips: () => bank.circle,
    start: asks('circle', () => ({ area: false })),
  },
  {
    says: () => 'The area inside the staircase is 1, 0.9142, 0.8648 … as it folds in. Where does it settle?',
    chips: () => bank.area,
    start: asks('area', () => ({ area: true })),
  },
  {
    says: () =>
      'At 45° a step goes 1 across and 1 down. How many times as long is that as the straight way between its ends?',
    chips: () => bank.step,
    start: asks('step', (s) => ({ angle: 45, fold: Math.max(s.fold, 3), area: false })),
  },
  {
    says: () => 'Press 128 steps. The staircase looks just like the circle. How long is it?',
    start: (s) => Object.assign(s, { ask: '', t: 0, fold: 2, area: false }),
    done: (s) =>
      s.fold === 7 &&
      !s.t &&
      'Still 4. It hugs the circle, but its steps only go across and down. Looking alike is no proof.',
    solve: () => ({ fold: 7 }),
  },
]

// ── Python ──────────────────────────────────────────────────────────────────
function pieceCode(s) {
  return `from fractions import Fraction as F
from math import atan, degrees

n = ${s.side}   # the side of the square
p = round(n / ((1 + 5 ** 0.5) / 2))
m = n - p     # the triangles are m high
tri, trap = F(n * m, 2), F((m + p) * p, 2)
print('triangle', tri, 'trapezoid', trap)
print('all four:', 2 * tri + 2 * trap)
print('square:', n * n)
print('rectangle:', n + p, 'by', p, '=', (n + p) * p)

# The slanted edges have the slopes m/n and (p - m)/p.
print('slopes:', F(m, n), F(p - m, p))
print('the same:', F(m, n) == F(p - m, p))
print('angles:', degrees(atan(m / n)), degrees(atan((p - m) / p)))

# The sliver between them has the corners
# A, B, C, D. Its area is exact (shoelace).
c = [(0, 0), (n, m), (n + p, p), (p, p - m)]
pairs = zip(c, c[1:] + c[:1])
twice = sum(x1 * y2 - x2 * y1 for (x1, y1), (x2, y2) in pairs)
print('sliver:', F(abs(twice), 2), 'gap' if (n + p) * p > n * n else 'overlap')`
}
function stairCode(s) {
  return `import numpy as np

# A staircase round a circle of diameter 1. Its
# inner corners are on the circle, and its steps
# go right and down.
for N in [1, 2, 4, 8, 16, 32, 64, 128]:   # steps in a quarter
    a = np.pi / 2 * np.arange(N + 1) / N
    x, y = 0.5 * np.sin(a), 0.5 * np.cos(a)
    stairs = 4 * (np.sum(np.diff(x)) - np.sum(np.diff(y)))
    polygon = 4 * N * np.tan(np.pi / (4 * N))
    area = 4 * np.sum(x[1:] * -np.diff(y))
    print(f'{N:4d}: stairs {stairs:.4f}, polygon {polygon:.4f}, area {area:.4f}')
print('circle:', np.pi, ' its area:', np.pi / 4)`
}
export const cheatCode = (s) => (s.how === 'stairs' ? stairCode(s) : pieceCode(s))

const insight = `<h2>A picture is not a proof</h2>
<p>A picture can look exact and be wrong. Two famous ones hide in this tab. Four pieces cut from a square of 8 × 8 = 64 small squares seem to make a rectangle of 13 × 5 = 65. A staircase round a circle that is 1 wide is 4 long, however fine its steps are. So 64 is not 65, and π is not 4. A proof is what finds out where each picture lies.</p>
<p><strong>The pieces.</strong> The two triangles have the legs 8 and 3, so their slanted edge has the slope 3/8 = 0.375. The two trapezoids have the slope 2/5 = 0.4. Two slopes make no straight line, so the pieces do not touch along it. A gap of exactly 1 square, a thin sliver about 14 units long and about 0.117 wide, runs from corner to corner. A thick line, as drawn here, is wider than the sliver and covers it. The sliver has the sides 8 across and 3 up, and 5 across and 2 up, so its area is 8 · 2 − 3 · 5 = 1.</p>
<p><strong>Fibonacci.</strong> Sizes that are Fibonacci numbers F(k), 5, 8, 13, 21, 34 and 55, cheat best, because F(k − 1) · F(k + 1) − F(k)² is always 1 or −1. It is +1 for 8, 21 and 55: the rectangle has one square more, and a gap hides. It is −1 for 5, 13 and 34: the rectangle has one less, and the pieces overlap. The bend between the two edges, 1.2454° for 8 and 0.1831° for 21, gets smaller and smaller, while the area stays exactly 1. That is why a bigger square cheats better.</p>
<p><strong>The staircase.</strong> Fold the corners of a square round a circle in again and again, and the steps come as close to the circle as you like. But the stairs go across 2 and down 2 in all, for every number of steps, so the length stays 4. The circle is only π ≈ 3.1416 long. Position comes close, but direction almost never does: the stairs only go across and down, and a curve goes along. The length of a path depends on its direction, not only on its place. At 45° a stair is about √2 ≈ 1.4142 times as long as the piece of the circle that it follows. The lengths are all 4, so their limit is 4, but the circle itself is π long.</p>
<p><strong>Where could this picture lie?</strong> A polygon round the circle has sides that turn along with it, and its length does come down to π: 4, 3.3137, 3.1826 and 3.1517 for 4, 8, 16 and 32 sides. See how <a href="#circle" data-module="circle">Circle</a> finds π with polygons. Here areas behave: the area inside the staircase does settle on the area of the circle, π/4 ≈ 0.7854, because an area asks only where the curve is, and a length also asks which way it goes. A picture is a good reason to look closely. A proof says what has to be true: for the pieces, that the edges lie on one line, which would need 3/8 = 2/5, and for the staircase, that the directions come close as well as the places.</p>`
