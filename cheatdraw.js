// Spot the cheat, the paper. Picture 1: four pieces of paper glide from a square into a rectangle, and a lens looks along
// the slanted line. Picture 2: a staircase round a circle, folded in, and a lens at its corners. Colors keep their
// meaning: the pieces are plain paper, orange is the square that hides (and what a hand holds), teal is the slope of the
// triangles' edges and the staircase, violet the slope of the trapezoids' edges, purple the circle, ink what is exact,
// gray a guess.
import {
  ink,
  gray,
  purple,
  marks,
  words,
  clamp,
  ease,
  fade,
  ctx,
  W,
  view,
  margins,
  narrow,
  sheet,
  at,
  line,
  path,
  disc,
  text,
  textWidth,
  tagWidth,
  cover,
} from './paper.js'
import { guessing, choice, label, small, playing } from './calculus.js'
import { cheat as bank } from './guesses.mjs'
import {
  cut,
  split,
  mover,
  progress,
  apart,
  area,
  balance,
  excess,
  sliver,
  across,
  thin,
  pencil,
  guessed,
  slopes,
  pieceLook,
  pieceStops,
  staircase,
  quarter,
  around,
  stairLook,
  stairStops,
} from './cheat.mjs'

const { abs, min, max, sin, cos, atan2, asin, hypot, sqrt, log, PI } = Math,
  slate = '#e3e8f3',
  sand = '#f4ecda',
  faint = '#b4b3c9'

// The handles of the open picture, made when the tab opens
let grips = []
export const useGrips = (list) => (grips = list)

// While a guess is open, nothing may give the answer away. The film shows each thing when it gets there (the scene "A thick
// line hid something", the scene of the polygon), and what it has shown stays when a hand takes the film over.
const reveal = (s) => (s.how === 'stairs' ? stairStops[2] : pieceStops[2])
export const locked = (s) => guessing(s) && !s.shown && s.t < reveal(s)
export const pieceFilm = (s) => pieceLook(s, !locked(s))
export const stairFilm = (s) => stairLook(s, !locked(s))
// The question that stands, if it is one of the tab's own: what has been guessed, or −1
const guess = (s, key) => (s.ask === key ? choice(s) : -1)
// The answers about a size (a gap, an overlap, it fits, a gap of 2) are checked with the marks of the answers for the
// square of 8 (weights, count, line, sum), so that every size has four different pictures: a gap with the line, "it fits"
// with the sum. The count shows the difference of 1. It belongs to the overlap where there is one, else to a gap of 2.
export const marked = (s) =>
  s.ask === 'size'
    ? ((excess(s.side) < 0 ? [2, 1, 3, 0] : [2, 0, 3, 1])[guess(s, 'size')] ?? -1)
    : guess(s, 'where')
// The number of the question about a stair at 45° stays a secret until somebody has chosen, even at the end of a film.
export const secret = (s) => s.ask === 'step' && guess(s, 'step') < 0
// How wide the sliver is at the share f of the line, as people read it
export const gapWidth = (n, f) => small(+across(n, f).toPrecision(playing() ? 2 : 3), 6)

// A text that the paper writes at the middle of a shape, in the color of its subject
const note = (string, [x, y], color = ink, alpha = 1, size = 17) =>
  fade(alpha, () => text(string, x, y, { color, size, weight: 720 }))
// Lines from a place to a glass, which touch it on both sides, as on a map
function leaders(from, [cx, cy], R, alpha) {
  const far = hypot(cx - from[0], cy - from[1])
  if (far <= R) return
  const to = atan2(cy - from[1], cx - from[0]),
    open = asin(R / far),
    long = sqrt(far * far - R * R)
  fade(alpha, () => {
    for (const side of [-1, 1])
      line(
        from,
        [from[0] + long * cos(to + side * open), from[1] + long * sin(to + side * open)],
        ink + '66',
        1.3,
        {
          dash: [3, 4],
        },
      )
    disc(from, 3.6, null, ink, 1.5)
  })
}
// A round glass: a white disc with a ring, and a picture inside it
function glass([cx, cy], R, alpha, inside) {
  fade(alpha, () => {
    ctx.beginPath()
    ctx.arc(cx, cy, R, 0, 7)
    ctx.fillStyle = '#fffffff7'
    ctx.fill()
    ctx.save()
    ctx.clip()
    inside()
    ctx.restore()
    disc([cx, cy], R, null, ink, 2.2)
  })
}
// Stripes inside a shape, for what lies twice
function hatch(points, color) {
  ctx.save()
  path(points, null, 0, { fill: color + '33' })
  ctx.beginPath()
  points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)))
  ctx.clip()
  const xs = points.map((p) => p[0]),
    ys = points.map((p) => p[1]),
    [x0, x1, y0, y1] = [min(...xs), max(...xs), min(...ys), max(...ys)]
  for (let x = x0 - (y1 - y0); x < x1; x += 5) line([x, y1], [x + (y1 - y0), y0], color, 1.4)
  ctx.restore()
}

// ── Picture 1: the pieces ───────────────────────────────────────────────────
export const lensSize = () => (narrow() ? 50 : 62)
// How many times the glass makes things larger: the sliver becomes as wide as 30 pixels, or the glass is not needed
const magnify = (n) => clamp(1.5, 30 / max(1e-9, thin(n) * view.scale[0]), 900)
// The place on the line from corner to corner, at the share f
export const onLine = (n, f) => {
  const [, , C] = sliver(n)
  return [f * C[0], f * C[1]]
}

export function drawPieces(s) {
  const v = pieceFilm(s),
    n = s.side,
    [m, p] = split(n),
    k = n / 8,
    parts = cut(n),
    u = progress(v.g),
    [A, B, C, D] = sliver(n),
    kind = excess(n) > 0 ? 'gap' : 'overlap',
    picked = marked(s)
  sheet([-1.2 * k, n + p + 1.2 * k], [-1.9 * k, n + 1.2 * k], { equal: true, axes: false })
  // What the paper has to say about the pieces on their way: one is lifted, and the others are pale.
  const lifts = u.map((x, i) => (i ? sin(PI * x) : 0)),
    pale = lifts.map((_, i) => 1 - 0.5 * max(...lifts.filter((_, j) => j !== i).map((a) => ease(a, 0, 0.3)))),
    where = parts.map((q, i) => {
      const go = mover(q, u[i]),
        off = apart[i].map((a) => a * k * v.apart * (1 - u[i])),
        points = q.from.map((c) => at(...go(c).map((a, j) => a + off[j])))
      return { go, off, points, centre: balance(points) }
    }),
    [pa, pb, pc, pd] = [A, B, C, D].map(([x, y]) => at(x, y)),
    scale = view.scale[0]

  // The ghost of the square stays behind: a dashed outline, which the pieces leave when they are cut apart.
  fade(max(ease(v.g, 0, 0.08), v.apart * 0.8), () =>
    path(
      [
        [0, 0],
        [n, 0],
        [n, n],
        [0, n],
      ].map(([x, y]) => at(x, y)),
      faint,
      1.4,
      { dash: [5, 5], close: true },
    ),
  )
  // A gap is a place where no piece lies, so it goes below them.
  if (kind === 'gap')
    fade(v.honest * (v.g === 1), () => path([pa, pb, pc, pd], marks[0], 1, { fill: marks[0] + 'ee' }))
  parts
    .map((q, i) => i)
    .sort((a, b) => lifts[a] - lifts[b])
    .forEach((i) => {
      const { points, go, centre } = where[i],
        q = parts[i],
        lift = lifts[i],
        wide = 1 + 0.03 * lift,
        shown = points.map(([x, y]) => [
          centre[0] + (x - centre[0]) * wide,
          centre[1] + (y - centre[1]) * wide,
        ])
      fade(pale[i], () => {
        for (const [dy, a] of [
          [2, 0.07],
          [5, 0.05],
          [9, 0.035],
        ])
          path(
            shown.map(([x, y]) => [x, y + dy * lift]),
            null,
            0,
            { fill: `rgba(33,28,82,${a * lift})` },
          )
        path(shown, null, 0, { fill: i < 2 ? slate : sand })
        // The small squares that the piece was cut from are printed on it, and travel with it.
        if (scale > 5) {
          ctx.save()
          ctx.beginPath()
          shown.forEach(([x, y], j) => (j ? ctx.lineTo(x, y) : ctx.moveTo(x, y)))
          ctx.clip()
          const [xs, ys] = [0, 1].map((c) => q.from.map((a) => a[c])),
            to = ([x, y]) => at(...go([x, y]).map((a, j) => a + where[i].off[j]))
          for (let x = Math.ceil(min(...xs)); x < max(...xs); x++)
            line(to([x, min(...ys)]), to([x, max(...ys)]), ink + '29', 1)
          for (let y = Math.ceil(min(...ys)); y < max(...ys); y++)
            line(to([min(...xs), y]), to([max(...xs), y]), ink + '29', 1)
          ctx.restore()
        }
        path(shown, ink, 2, { close: true })
      })
    })
  // The weights of the pieces, while they are cut and moved
  parts.forEach((q, i) => note(String(area(q.from)), where[i].centre, ink, v.weigh * pale[i]))

  // What lies twice shows only when it is looked for
  if (kind === 'overlap') fade(v.honest * (v.g === 1), () => hatch([pa, pb, pc, pd], marks[0]))
  // The true edges of the two slopes: the triangles' in teal, the trapezoids' in violet
  fade(v.honest * (v.g === 1), () => {
    line(pa, pb, marks[1], 2.2)
    line(pd, pc, marks[1], 2.2)
    line(pa, pd, marks[2], 2.2)
    line(pb, pc, marks[2], 2.2)
  })
  // The pencil line from corner to corner, as people draw it: thick enough to hide the sliver. That is the cheat.
  fade(ease(v.g, 0.9, 1) * (1 - v.honest), () => line(pa, pc, ink, pencil(n, scale)))
  // A guess that the line is straight is a gray line along it
  if (picked === 2) fade(v.straight, () => line(pa, pc, gray, 1.6, { dash: [7, 6] }))

  // Sizes: below the square, and below the rectangle
  const base = at(0, -1.25 * k)[1],
    say = (string, x, alpha) => {
      note(string, [at(x, 0)[0], base], ink, alpha)
      if (alpha > 0.5) cover(at(x, 0)[0], base, 70, 22)
    }
  say(`${n} × ${n} = ${n * n}`, n / 2, 1 - ease(v.g, 0, 0.1))
  say(`${n + p} × ${p} = ${(n + p) * p}`, (n + p) / 2, ease(v.g, 0.95, 1))

  // The answer that somebody chose is checked in the picture, in gray
  if (v.check) checking(v, parts, where, picked, n, p)

  // The names come before the lens, so that the number beside the lens can keep away from them.
  if (v.tell > 0.01) tells(s, v, n, [pa, pb, pc, pd])
  if (v.lens > 0.01) lensOf(s, v, n, [pa, pc], kind, picked)
  else grips[0]?.(false)
}
// Gray marks: the weights of the pieces, the squares counted, or the sum. Each answer has its own picture.
function checking(v, parts, where, picked, n, p) {
  const ghost = at(n / 2, (n + p) / 2),
    show = (string, place) => note(string, place, gray, v.check, 15)
  if (picked === 1) {
    // Small squares can be counted when they are big enough, and the word goes when the strip beside the square is too
    // narrow for it, so that the numbers are what can be read.
    if (view.scale[0] > 9)
      for (let i = 0; i < n + p; i++)
        for (let j = 0; j < p; j++) fade(v.check, () => disc(at(i + 0.5, j + 0.5), 2.2, gray + 'aa'))
    const word = textWidth(`${(n + p) * p} squares`, { size: 15 }) < p * view.scale[0] - 8 ? ' squares' : ''
    show(`${n * n}${word}`, ghost)
    show(`${(n + p) * p}${word}`, at((2 * n + p) / 2, (n + p) / 2))
  } else if (picked === 0) {
    // Every piece keeps its weight: "12 = 12". Where that does not fit inside every piece, with room for the pencil line,
    // the weight alone is shown, and a weight that has no room at all in its piece is not shown.
    const weights = parts.map((q) => area(q.from)),
      air = max(4, pencil(n, view.scale[0]) / 2 + 3),
      options = [(a) => `${a} = ${a}`, String].map((label) => [
        label,
        where.map((piece, i) => room(piece, textWidth(label(weights[i]), { size: 15 }), air)),
      ]),
      [label, places] = options.find(([, list]) => list.every(Boolean)) ?? options[1]
    places.forEach((place, i) => place && show(label(weights[i]), place))
  } else if (picked !== 2) {
    // The pieces add up to the square. The sum stands in the dashed square above the rectangle. Where it is wider than
    // that, it breaks after the second plus, and where that is still too wide, it keeps what it adds up to.
    const sums = parts.map((q) => area(q.from)),
      options = [
        [`${sums.join(' + ')} = ${n * n}`],
        [`${sums.slice(0, 2).join(' + ')} +`, `${sums.slice(2).join(' + ')} = ${n * n}`],
        [`= ${n * n}`],
      ],
      lines =
        options.find((list) =>
          list.every((string) => textWidth(string, { size: 15 }) < n * view.scale[0] - 16),
        ) ?? options[2]
    lines.forEach((string, i) => show(string, [ghost[0], ghost[1] + (i - (lines.length - 1) / 2) * 22]))
  }
}
// The place nearest to the middle of a convex piece where a text of this width, 16 high and with `air` round it lies
// inside the piece, or nothing. The middle is tried first, and then the places of a fine grid, the nearest first. The
// text is inside if the four corners of its box lie on the same side of every edge of the piece.
function room({ points, centre }, wide, air) {
  const [xs, ys] = [0, 1].map((c) => points.map((q) => q[c])),
    [x0, y0] = [min(...xs), min(...ys)],
    grid = Array.from({ length: 256 }, (_, i) => [
      x0 + ((i % 16) + 0.5) * ((max(...xs) - x0) / 16),
      y0 + (Math.floor(i / 16) + 0.5) * ((max(...ys) - y0) / 16),
    ]).sort((a, b) => hypot(a[0] - centre[0], a[1] - centre[1]) - hypot(b[0] - centre[0], b[1] - centre[1])),
    side = (p, [ax, ay], [bx, by]) => (bx - ax) * (p[1] - ay) - (by - ay) * (p[0] - ax),
    holds = ([x, y]) => {
      const edges = points.map((a, i) =>
        [-1, 1].flatMap((u) =>
          [-1, 1].map((v) =>
            side([x + u * (wide / 2 + air), y + v * (8 + air)], a, points[(i + 1) % points.length]),
          ),
        ),
      )
      return edges.every((e) => e.every((d) => d > 0)) || edges.every((e) => e.every((d) => d < 0))
    }
  return [centre, ...grid].find(holds)
}
// The lens on the line from corner to corner
function lensOf(s, v, n, [pa, pc], kind, picked) {
  const [m, p] = split(n),
    [A, B, C, D] = sliver(n),
    f = clamp(0.03, v.spot, 0.97),
    [x, y] = onLine(n, f),
    P = at(x, y),
    R = lensSize(),
    top = at(0, p)[1],
    centre = [clamp(R + 10, P[0], W - R - 10), max(margins.top + R + 2, top - R - 14)],
    Z = magnify(n),
    through = (q) => {
      const [qx, qy] = at(...q)
      return [centre[0] + (qx - P[0]) * Z, centre[1] + (qy - P[1]) * Z]
    },
    shape = [A, B, C, D].map(through)
  leaders(P, centre, R, v.lens)
  cover(centre[0], centre[1], R + 16, R + 12)
  glass(centre, R, v.lens, () => {
    if (kind === 'gap') path(shape, marks[0], 1, { fill: marks[0] + 'ee' })
    cut(n).forEach((q, i) =>
      path(q.to.map(through), ink, 1.8, { fill: (i < 2 ? slate : sand) + (kind === 'overlap' ? 'cc' : '') }),
    )
    if (kind === 'overlap') hatch(shape, marks[0])
    for (const [from, to, color] of [
      [A, B, marks[1]],
      [D, C, marks[1]],
      [A, D, marks[2]],
      [B, C, marks[2]],
    ])
      line(through(from), through(to), color, 2.4)
    if (picked === 2) {
      const [ax, ay] = through(A),
        [cx, cy] = through(C),
        long = hypot(cx - ax, cy - ay)
      line(
        [centre[0] - ((cx - ax) / long) * 2 * R, centre[1] - ((cy - ay) / long) * 2 * R],
        [centre[0] + ((cx - ax) / long) * 2 * R, centre[1] + ((cy - ay) / long) * 2 * R],
        gray,
        1.6,
        { dash: [7, 6] },
      )
    }
  })
  const times = '× ' + small(+Z.toPrecision(2), 2),
    right = centre[0] + R + 10 + textWidth(times, { size: 15, weight: 800 }) < W - 6
  cover(
    centre[0] + (right ? R + 10 : -R - 10),
    centre[1] - R * 0.7,
    textWidth(times, { size: 15, weight: 800 }) + 16,
    21,
  )
  fade(v.lens, () =>
    text(times, centre[0] + (right ? R + 10 : -R - 10), centre[1] - R * 0.7, {
      size: 15,
      weight: 800,
      color: words[0],
      align: right ? 'left' : 'right',
    }),
  )
  grips[0]?.(P, 48, v.lens)
  // The live number stands next to the hand: how wide the sliver is right here
  fade(v.lens, () =>
    label(
      `${narrow() ? '' : kind + ': '}${gapWidth(n, f)} wide`,
      words[0],
      // The first free place: the nearest one, to the right and left, above and below the point.
      [24, 80, 140]
        .flatMap((dx) =>
          [30, 60, 90, 120].flatMap((dy) => [
            [dx, dy, 'left'],
            [-dx, -dy, 'right'],
            [dx, -dy, 'left'],
            [-dx, dy, 'right'],
          ]),
        )
        .concat(
          [30, 60, 90, 120].flatMap((dy) => [
            [0, -dy - 10, 'center'],
            [0, dy + 10, 'center'],
          ]),
        )
        .sort((a, b) => hypot(a[0], a[1]) - hypot(b[0], b[1]))
        .map(([dx, dy, align]) => [P[0] + dx, P[1] + dy, align]),
    ),
  )
}
// The names of the two slopes, and of what hides along the line
function tells(s, v, n, [pa, pb, pc, pd]) {
  const { triangle: t, trapezoid: z } = slopes(n),
    // The text stands to the side of its edge, far enough that its nearer end does not touch the line.
    beside = (from, to, f, side, string, color) => {
      const [x, y] = [from[0] + (to[0] - from[0]) * f, from[1] + (to[1] - from[1]) * f],
        long = hypot(to[0] - from[0], to[1] - from[1]),
        [nx, ny] = [-(to[1] - from[1]) / long, (to[0] - from[0]) / long],
        away = side * ((textWidth(string) / 2) * abs(nx) + 9 * abs(ny) + 8)
      note(string, [x + nx * away, y + ny * away], color, v.tell)
      cover(x + nx * away, y + ny * away, textWidth(string) / 2 + 16, 21)
    }
  beside(pa, pb, 0.62, 1, `slope ${t.join('/')}`, words[1])
  beside(pa, pd, 0.62, -1, `slope ${z.join('/')}`, words[2])
}

// ── Picture 2: the staircase ────────────────────────────────────────────────
// How many pixels the circle is wide
const wide = () => view.scale[0]
// The glass is in the middle of the circle, where nothing else is. How many times it magnifies: a step of the staircase
// is as long as most of its radius, or the glass is not needed.
const strength = (fold, R) => max(1, (0.75 * R) / ((0.5 * (PI / 2) * wide()) / 2 ** Math.round(fold)))

// The corners of the polygon round the circle with 4N sides, which touches it at the inner corners of the stairs
const polygon = (N) =>
  Array.from({ length: 4 * N }, (_, i) => {
    const a = (2 * PI * (i + 0.5)) / (4 * N),
      q = 0.5 / cos(PI / (4 * N))
    return [q * sin(a), q * cos(a)]
  })

export function drawStairs(s) {
  const v = stairFilm(s),
    r = 0.5,
    big = 2 ** Math.round(v.fold),
    lock = locked(s),
    stepped = guess(s, 'step')
  sheet([-0.62, 0.62], [-0.62, 0.62], {
    equal: true,
    axes: false,
    room: { ...margins, bottom: margins.bottom + 44 },
  })
  const [cx, cy] = at(0, 0),
    rr = r * wide(),
    R = min(0.58 * rr, 90),
    // What a guess has drawn stays as long as the question stands
    shown = (told) => (v.film ? v.tell : told)
  // The square round the circle is where the staircase began. It stays behind as a pale dashed outline.
  fade(ease(v.fold, 0, 0.3), () =>
    path(
      [
        [-r, r],
        [r, r],
        [r, -r],
        [-r, -r],
      ].map(([x, y]) => at(x, y)),
      faint,
      1.4,
      { dash: [5, 5], close: true },
    ),
  )
  if (s.area) areaBand(v.fold)
  disc([cx, cy], rr, null, purple, 3)
  path(
    staircase(v.fold).map(([x, y]) => at(x, y)),
    marks[1],
    3.2,
    { close: true },
  )
  // A polygon round the circle, with sides that turn along with it
  fade(v.polygon, () =>
    path(
      polygon(big).map(([x, y]) => at(x, y)),
      ink,
      2,
      { close: true },
    ),
  )
  const a = (clamp(3, s.angle, 87) * PI) / 180,
    P = at(r * sin(a), r * cos(a)),
    k = strength(v.fold, R) ** v.zoom,
    glassAlpha = ease(log(k), 0.1, 0.6)
  if (k > 1.15) {
    const through = ([x, y]) => {
      const [qx, qy] = at(x, y)
      return [cx + (qx - P[0]) * k, cy + (qy - P[1]) * k]
    }
    leaders(P, [cx, cy], R, glassAlpha)
    glass([cx, cy], R, glassAlpha, () => {
      const span = (1.2 * R) / (k * rr)
      path(
        Array.from({ length: 41 }, (_, i) =>
          through([r * sin(a + ((i - 20) / 20) * span), r * cos(a + ((i - 20) / 20) * span)]),
        ),
        purple,
        2.8,
      )
      fade(v.polygon, () => path(polygon(big).map(through), ink, 2.2, { close: true }))
      path(staircase(v.fold).map(through), marks[1], 3, { close: true })
      // Half of the corners are on the circle, and half are not.
      if (abs(v.fold - Math.round(v.fold)) < 1e-6)
        for (const [x, y] of quarter(Math.round(v.fold))) {
          const [wx, wy] = through([x, y])
          disc([wx, wy], 3.6, abs(hypot(x, y) - r) < 1e-9 ? ink : '#fff', ink, 1.6)
        }
      if (stepped >= 0 && shown(1)) ruler(through, big, a, guessed.step[stepped])
      // How much it magnifies, in the corner that is on the inside of the circle, where nothing else is
      text('× ' + small(+k.toPrecision(2), 2), cx - R * 0.7, cy + R * 0.68, {
        size: 15,
        weight: 800,
        color: words[1],
        align: 'left',
      })
    })
  }
  grips[0]?.(k > 1.15 ? P : false, 48, glassAlpha)
  // The live number stands beside the hand: how many times as long the stairs are as the circle at this place
  if (k > 1.15) {
    const ratioText = `${secret(s) ? '?' : small(sin(a) + cos(a), 3)} × as long`,
      // To the right of the point. On a narrow paper it slides left, and then it stands on top of the circle.
      left = min(P[0] + 24, W - tagWidth(ratioText) - 8),
      top = cy - sqrt(max(0, rr * rr - max(0, left - cx) ** 2))
    fade(glassAlpha, () =>
      label(ratioText, words[1], [
        [left, min(top - 20, P[1] - 10), 'left'],
        [P[0] - 24, P[1] - 34, 'right'],
        [P[0] + 24, P[1] + 34, 'left'],
      ]),
    )
  }
  if (guess(s, 'circle') >= 0) ring(shown(1), guess(s, 'circle'), [cx, cy], rr, P)
  if (guess(s, 'area') >= 0) areaRing(shown(1), guess(s, 'area'), [cx, cy], rr, P)
  // The three lengths stand below the picture, each at its own place, so that nothing moves when the next one comes.
  const slot = min(125, W / 3),
    base = at(0, -0.5)[1]
  ;[
    ['staircase', '4', words[1], 1],
    ['polygon', small(around(big), 4), ink, v.polygon],
    ['circle', lock ? '?' : 'π ≈ 3.1416', words[2], v.film ? v.tell : 1],
  ].forEach(([name, number, color, alpha], i) => {
    const x = cx + (i - 1) * slot
    fade(alpha, () => {
      text(name, x, base + 17, { size: 13, weight: 620, color: gray })
      text(number, x, base + 38, { size: 17, weight: 800, color })
    })
  })
}
// The straight way between the ends of a stair, and what a guess makes of it: a bar beside it, as long as the guess says
function ruler(through, N, a, ratio) {
  const j = Math.min(N - 1, Math.floor((a * 2 * N) / PI)),
    [from, to] = [j, j + 1].map((i) =>
      through([0.5 * sin((PI / 2) * (i / N)), 0.5 * cos((PI / 2) * (i / N))]),
    ),
    long = hypot(to[0] - from[0], to[1] - from[1]),
    [dx, dy] = [(to[0] - from[0]) / long, (to[1] - from[1]) / long],
    start = [from[0] - dy * 18, from[1] + dx * 18]
  line(start, [start[0] + dx * long * ratio, start[1] + dy * long * ratio], gray, 2.4, { dash: [6, 5] })
}
// The area of a circle that a guess has in mind, as a dashed circle
function areaRing(alpha, picked, [cx, cy], rr, handle) {
  const A = guessed.area[picked],
    radius = rr * sqrt((4 * A) / PI)
  if (A)
    fade(alpha, () => {
      path(
        Array.from({ length: 90 }, (_, i) => [
          cx + radius * sin((2 * PI * i) / 89),
          cy - radius * cos((2 * PI * i) / 89),
        ]),
        gray,
        2.2,
        { dash: [6, 5] },
      )
      named(bank.area[picked][0], [cx, cy], rr, max(rr, radius), handle)
    })
}
// The ring that a guess makes: its length wound round the inside of the circle, starting at the top
function ring(alpha, picked, [cx, cy], rr, handle) {
  const L = guessed.circle[picked]
  fade(alpha, () => {
    const turn = 2 * L
    for (let lap = 0; lap < 2 && turn > lap * 2 * PI; lap++) {
      const to = min(turn - lap * 2 * PI, 2 * PI),
        radius = rr - 14 - 10 * lap
      path(
        Array.from({ length: 80 }, (_, i) => [
          cx + radius * sin((to * i) / 79),
          cy - radius * cos((to * i) / 79),
        ]),
        gray,
        2.4,
        { dash: [6, 5] },
      )
    }
    named(bank.circle[picked][0], [cx, cy], rr, rr, handle)
  })
}
// The name of a guess stands above the square round the circle, or above its ring where that is larger, where no line
// is, on the side that the lens does not use. It touches neither the ring nor the handle of the lens, and it cannot rise
// above the buttons. On a small paper where the ring is too high for "Your guess: on 1", the name is "on 1".
function named(guess, [cx, cy], rr, top, [px, py]) {
  const name = max(cy - top - 22, margins.top - (narrow() ? 0 : 12)),
    clear = (x, wide) =>
      x >= 8 &&
      x + wide <= W - 8 &&
      hypot(max(x - cx, 0, cx - x - wide), max(name - 14 - cy, 0, cy - name - 14)) > top + 2 &&
      !(x < px + 13 && x + wide > px - 13 && name - 14 < py + 13 && name + 14 > py - 13),
    [string, places] = [`Your guess: ${guess}`, guess]
      .map((s) => [s, [cx - rr, 8].filter((x) => clear(x, tagWidth(s)))])
      .find(([, list]) => list.length) ?? [guess, [8]]
  label(
    string,
    gray,
    places.map((x) => [x, name, 'left']),
  )
}
// The area that the staircase has too much, between it and the circle
function areaBand(fold) {
  const outer = staircase(fold).map(([x, y]) => at(x, y)),
    [cx, cy] = at(0, 0)
  ctx.beginPath()
  outer.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)))
  ctx.closePath()
  ctx.moveTo(cx + 0.5 * wide(), cy)
  ctx.arc(cx, cy, 0.5 * wide(), 0, 2 * PI)
  ctx.fillStyle = marks[1] + '38'
  ctx.fill('evenodd')
}
