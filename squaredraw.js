// Algebra, Complete the square, the paper. On the left, the picture of the areas: a square x by x, a strip b by x that is cut in
// two halves, one half that swings round, and the corner that makes the whole a square. Beside it (below it on a phone), the
// parabola, with its lowest point falling to its place. Above everything, the line of algebra on a slip of paper. Colors keep
// their meaning: purple is the function and the square x², orange is b, the strips and what a hand holds, teal is the corner
// and the roots, gray is a guess. A picture is a pure function of the state and the film time (`look`), so a film can be
// stopped, dragged and drawn again at any moment.
import {
  ink,
  gray,
  purple,
  marks,
  words,
  tints,
  clamp,
  ease,
  calm,
  ctx,
  W,
  H,
  view,
  margins,
  gap,
  narrow,
  holding,
  repaint,
  sheet,
  at,
  line,
  path,
  arrow,
  dot,
  text,
  textWidth,
  tagWidth,
  tag,
  fade,
} from './paper.js'
import { paper, playing, choice } from './calculus.js'
import { look, script, side, reach, say, coef, frac, decimal, guessOf } from './square.mjs'

const { abs, min, max, sqrt, sin, cos, PI } = Math,
  plum = '#5841db',
  pale = '#9582ff88',
  tone = { ink, x: plum, c: plum, b: words[0], corner: words[1], k: words[0], root: words[1] }

// The handles of the open picture: x on the square, b on the strip, and the lowest point of the parabola
let grips = []
export const useGrips = (list) => (grips = list)
// Where the parabola stood in the last picture, for the hand that moves its lowest point
export const where = { box: null, end: 0 }
// What the open question has made of a guess: the area of a corner, or a place for the lowest point
const guessing = (s) => guessOf(s, choice(s))

// ── Pieces of paper ─────────────────────────────────────────────────────────
// A strip that is taken away has stripes, as everything that counts as negative in these lessons.
let stripes
const hatch = () =>
  (stripes ??= (() => {
    const tile = document.createElement('canvas'),
      pen = tile.getContext('2d')
    tile.width = tile.height = 14
    pen.fillStyle = tints[0]
    pen.fillRect(0, 0, 14, 14)
    pen.strokeStyle = '#f7bd92'
    pen.lineWidth = 3
    for (const o of [-14, 0, 14]) {
      pen.beginPath()
      pen.moveTo(o - 2, 16)
      pen.lineTo(o + 16, -2)
      pen.stroke()
    }
    return ctx.createPattern(tile, 'repeat')
  })())
const world = (x0, y0, x1, y1) => [
    [x0, y0],
    [x1, y0],
    [x1, y1],
    [x0, y1],
  ],
  pixels = (points) => points.map(([x, y]) => at(x, y)),
  rect = (...box) => pixels(world(...box))
// A piece lifted off the sheet has a shadow.
function piece(points, { fill, edge, dash, lift = 0, alpha = 1, width = 2.4 }) {
  if (alpha <= 0.01) return
  ctx.save()
  ctx.globalAlpha *= alpha
  if (lift > 0.01) {
    ctx.shadowColor = '#211c524d'
    ctx.shadowBlur = 20 * lift
    ctx.shadowOffsetY = 9 * lift
  }
  path(points, edge, width, { fill, dash })
  ctx.restore()
}
// A quarter turn clockwise, times `way`, about a place, in numbers (y goes up)
export const turn = ([px, py], [cx, cy], way) => {
  const [dx, dy, c, s] = [px - cx, py - cy, cos((way * PI) / 2), sin((way * PI) / 2)]
  return [cx + dx * c + dy * s, cy - dx * s + dy * c]
}
// The slip of paper with the line of algebra: its middle, and the free paper below it
const slipAt = () => margins.top + (narrow() ? 34 : 20)
const label = (string, [x, y], color, alpha = 1, size = 17) =>
  alpha > 0.02 && string && fade(alpha, () => text(string, x, y, { color, size, weight: 760 }))
const fits = (string, wide, high) => abs(wide) > textWidth(string, { size: 16 }) + 14 && abs(high) > 30

// ── The picture of the areas ────────────────────────────────────────────────
// x is the side of the square and h is half of the strip. For a minus, h is negative, and the strips lie inside the square.
function figure(s, v, m, x, u, ask) {
  const { grow, cut, swing, fill, whole, leave, symbols } = v,
    h = Number(m.h),
    hw = h * grow,
    gap = (9 / u) * cut * (1 - swing),
    hinge = [x + hw, x + hw],
    mid = (x0, y0, x1, y1) => at((x0 + x1) / 2, (y0 + y1) / 2),
    below = (point, dy) => [point[0], point[1] + dy],
    beside = (point, dx) => [point[0] + dx, point[1]],
    // numbers while the film counts, letters when it turns to the formula
    both = (number, letters, point, color, alpha = 1, size = 17) => {
      label(number, point, color, alpha * (1 - symbols), size)
      label(letters, point, color, alpha * symbols, size)
    },
    strip = (box, extra = {}) => piece(box, { fill: h < 0 ? hatch() : tints[0], edge: marks[0], ...extra }),
    half = say(m.h.size),
    notch = ease(swing, 0.7, 1) * (1 - fill * (1 - leave)),
    guess = ask.corner && sqrt(ask.corner) * (h < 0 ? -1 : 1)

  // Where the half B will land, so that the swing has a reason
  piece(rect(0, x, x, x + hw), {
    edge: '#7757fa',
    dash: [6, 6],
    width: 1.8,
    alpha: 0.9 * cut * (1 - swing) * (1 - fill),
  })
  // With a other than 1, the picture counts a times: a stack of sheets behind it, and the number a.
  const sheets = m.A.size.bottom === 1n ? min(3, Number(m.A.size.top)) : 1
  for (let i = sheets - 1; i > 0; i--)
    piece(
      rect(0, 0, x, x).map(([px, py]) => [px - 6 * i, py - 6 * i]),
      { fill: '#f5f3ff', edge: pale, width: 1.6 },
    )
  piece(rect(0, 0, x, x), { fill: '#ebe6ff', edge: purple })
  // The strip is one piece until it is cut. B then turns a quarter, about the far corner of the big square.
  if (cut < 0.02 && swing < 0.02) strip(rect(x, 0, x + 2 * hw, x), { alpha: grow })
  else {
    strip(rect(x, 0, x + hw, x), { alpha: grow })
    strip(pixels(world(x + hw + gap, 0, x + 2 * hw + gap, x).map((p) => turn(p, hinge, swing))), {
      lift: sin(PI * swing),
      alpha: grow,
    })
  }
  if (cut > 0.02 && swing < 0.9) {
    const [top, bottom] = [at(x + hw + gap / 2, x + 0.25), at(x + hw + gap / 2, -0.25)]
    fade(cut * (1 - swing * 1.2), () => line(top, bottom, marks[0], 1.8, { dash: [5, 5] }))
  }
  // The notch is a dashed outline until the corner is in, and a guess lies in it as a gray corner.
  piece(rect(x, x, x + hw, x + hw), { edge: marks[1], dash: [6, 6], width: 2, alpha: notch })
  // The corner drops in from above. Later it leaves as a number.
  const drop = (1 - fill) * 1.4 + leave * 0.8
  piece(rect(x, x + drop, x + hw, x + hw + drop), {
    fill: tints[1],
    edge: marks[1],
    lift: min(1, (1 - fill) * 1.4 + leave),
    alpha: ease(fill, 0, 0.5) * (1 - ease(leave, 0.4, 1)),
  })
  // A guess lies on top of the corner that is really there, so that it shows how far off it was.
  if (guess)
    piece(rect(x, x, x + guess, x + guess), {
      fill: '#68697f1a',
      edge: gray,
      dash: [7, 5],
      width: 1.8,
      alpha: ease(swing, 0.7, 1) * (1 - leave),
    })
  piece(rect(0, 0, x + hw, x + hw), {
    edge: '#9a99b3',
    dash: [3, 6],
    width: 1.6,
    alpha: whole * (1 - leave),
  })

  // Words stand in the middle of their pieces, and outside a piece 18 pixels away from its edge. Where the strips lie inside
  // the square (a minus), x² has what is left of it, and a strip has its arm beyond the corner where the strips overlap.
  const left = x + min(hw, 0),
    inside = (number, letters, box, color, alpha) => {
      const [wide, high, point] = [(box[2] - box[0]) * u, (box[3] - box[1]) * u, mid(...box)]
      if (fits(number, wide, high)) label(number, point, color, alpha * (1 - symbols))
      if (fits(letters, wide, high)) label(letters, point, color, alpha * symbols)
    }
  label('x²', mid(0, 0, left, left), plum, h < 0 ? clamp(0, (left * u - 34) / 16, 1) : 1, 21)
  // With a other than 1 the picture counts a times
  if (!m.A.is(1)) {
    // Where the strip is thin, its width stands right beside the upper end of the square, so this word goes further down.
    const [px, py] = at(0, x),
      off = (-hw * u) / 2,
      dy = swing < 0.8 || off - 6 > 18 || 6 - off > 18 ? 6 : off + 18
    if ((x * u) / 2 - dy > 17) both(`× ${say(m.A)}`, '× a', [px - 26, py + dy], plum, 1, 15)
  }
  if (cut < 0.02 && swing < 0.02) inside(coef(m.p.size), 'bx/a', [x, 0, x + 2 * hw, x], words[0], grow)
  else {
    inside(coef(m.h.size), 'bx/2a', [x, 0, x + hw, left], words[0], grow)
    inside(coef(m.h.size), 'bx/2a', [0, x, left, x + hw], words[0], ease(swing, 0.8, 1))
  }
  const corner = mid(x, x, x + hw, x + hw)
  inside(say(m.q), '(b/2a)²', [x, x, x + hw, x + hw], words[1], fill * (1 - ease(leave, 0, 0.12)))
  // On a phone the hint of the strip stands in the lower part of the notch, so the question goes above it.
  if (!ask.told && notch > 0.3 && fits('?', hw * u, hw * u)) {
    const low = narrow() && h > 0 ? min(corner[1], at(0, x)[1] - 50) : corner[1]
    label('?', [corner[0], low], words[1], notch * (1 - fill))
  }
  // The sides. The live x stands under the square, where the hand that moves it is.
  const foot = at(x / 2, 0),
    near = 1 - v.pale,
    // A word on the left of the square ends 9 pixels from its edge, long or short.
    aside = (string, y, color, alpha) =>
      label(
        string,
        beside(at(0, y), -(textWidth(string, { size: 16, weight: 760 }) / 2 + 9)),
        color,
        alpha,
        16,
      )
  both(`x = ${say(frac(Math.round(s.x * 2), 2))}`, 'x', below(foot, 21), ink, near, 16)
  aside('x', x / 2, ink, near)
  if (grow > 0.5 && near > 0.05) {
    if (h > 0) {
      both(say(m.p.size), 'b/a', below(at(x + hw, 0), 21), words[0], (1 - cut) * grow * near, 16)
      both(half, 'b/2a', below(at(x + hw / 2, 0), 21), words[0], cut * grow * near, 16)
    }
    aside(half, x + hw / 2, words[0], ease(swing, 0.8, 1) * near * (1 - symbols))
    aside('b/2a', x + hw / 2, words[0], ease(swing, 0.8, 1) * near * symbols)
  }
  // The whole is a square with the side x + h: a dimension line above the big square, or above the square x when the strips
  // lie inside it, with its words in a gap of the line. Where the line is too short for them, the slip says it.
  if (whole > 0.02) {
    const top = at(0, max(x, x + hw))[1] - 10,
      [l, r] = [at(0, 0)[0], at(x + hw, 0)[0]],
      string = symbols < 0.5 ? `x ${h < 0 ? '−' : '+'} ${half}` : 'x + b/2a',
      gap = textWidth(string, { size: 16, weight: 760 }) / 2 + 7,
      roomy = (r - l) / 2 > gap + 8,
      middle = (l + r) / 2
    fade(whole * (1 - ease(leave, 0, 0.3)), () => {
      for (const [from, to] of roomy
        ? [
            [l, middle - gap],
            [middle + gap, r],
          ]
        : [[l, r]])
        line([from, top], [to, top], ink, 1.4)
      for (const end of [l, r]) line([end, top], [end, top + 6], ink, 1.4)
      if (roomy) text(string, middle, top + 1, { size: 16, weight: 760 })
    })
  }
  return { edge: at(x + hw, x / 2), right: at(x + max(hw, guess ?? 0), x + hw / 2) }
}

// ── The parabola ────────────────────────────────────────────────────────────
// It stands in a card beside the picture, or below it on a phone, with a window of its own that holds the lowest point, the
// roots and the y-axis, so that nothing moves while the film plays. The window glides when a number changes, and stays
// while a hand holds something. Its height is counted in pixels: the lowest of the lowest point and the x-axis keeps 86 of
// them free below it for two rows of words, and the curve is as bent as the rest of the card allows.
let camera = null
// On a phone the card has room for two rows of words below the lowest point and one above the x-axis.
const gh = () => clamp(150, H * 0.34, 200)
const boxOf = (room) => {
  const wide = !narrow(),
    gw = 262
  return wide
    ? [W - gw - 12 + (1 - room) * (gw + 20), margins.top + 56, gw, H - margins.bottom - margins.top - 62]
    : [margins.side, H - margins.bottom - gh() + (1 - room) * (gh() + 20), W - 2 * margins.side, gh() - 4]
}
const innerOf = ([x, y, w, h]) => [x + 10, y + 12, w - 20, h - 26]
function goalOf(m, box) {
  const [a, h, k, n] = [m.A, m.h, m.k, m.m].map(Number),
    R = max(abs(h) + 1.2, (m.r?.value ?? 0) + 1.2, 2.6),
    [, top, wide, high] = innerOf(box),
    sx = wide / (2 * R),
    // From the lowest point up to the top of the card at the sides of the window, but not so steep that the x-axis, which is
    // one row of words from the top, is out of reach.
    bend = min((box[3] - 94) / (wide / 2) ** 2, n ? (box[3] - 116) / (abs(n) * sx * sx) : Infinity),
    sy = (bend * sx * sx) / abs(a),
    [low, edge] = a > 0 ? [min(0, k), box[1] + box[3] - 86] : [max(0, k), box[1] + 86],
    ymax = low + (edge - top) / sy
  return [-h - R, -h + R, ymax - high / sy, ymax]
}
// What the card says: the lowest point and the roots
function says(m) {
  const middle = m.h.times(frac(-1)),
    roots = (way, i) =>
      `x ${m.ends ? '=' : '≈'} ${m.ends ? say(m.ends[i]) : decimal(-Number(m.h) + way * m.r.value, 3)}`
  return {
    low: `(${say(middle)}, ${say(m.k)})`,
    roots: m.kind === 'one' ? [`x = ${say(middle)}`] : m.kind === 'two' ? [-1, 1].map(roots) : [],
  }
}
// Where the words of the card go. Every word takes the first of its places that touches nothing: not the curve, not a dot, not
// another word, not the edge of the card. A word that finds no place stays away, unless it must be there. Nothing here depends
// on how far the film has come, so nothing moves when the roots come. Down is the side that the parabola turns away from, and
// the curve climbs from its lowest point as the square of the distance from the axis.
function place(m, ask, box, inner, { gx, gy, sx, steep, yAxis }) {
  const [a, h, k] = [m.A, m.h, m.k].map(Number),
    down = a > 0 ? 1 : -1,
    [ax, zero, bottom] = [gx(-h), gy(0), gy(k)],
    base = down > 0 ? max(zero, bottom) : min(zero, bottom),
    said = says(m),
    taken = [],
    block = (x, y, r) => taken.push([x - r, y - r, x + r, y + r]),
    onCurve = ([l, t, r, b]) => {
      const [near, far] = [
          l <= ax && ax <= r ? 0 : min(abs(l - ax), abs(r - ax)),
          max(abs(l - ax), abs(r - ax)),
        ],
        [p, q] = [near, far].map((d) => bottom - down * steep * d * d)
      return min(p, q) - 3 < b && t < max(p, q) + 3
    },
    inCard = ([l, t, r, b]) =>
      l >= box[0] + 3 && r <= box[0] + box[2] - 3 && t >= box[1] + 3 && b <= box[1] + box[3] - 3,
    // the first of the places where a word of this size touches nothing: a word stays in the card, even if its place is not
    look = (wide, high, places) => {
      const spots = places.map(([x, y]) => [
          clamp(box[0] + 4.51 + wide / 2, x, box[0] + box[2] - 4.51 - wide / 2),
          y,
        ]),
        boxes = spots.map(([x, y]) => [
          x - wide / 2 - 1.5,
          y - high / 2 - 1.5,
          x + wide / 2 + 1.5,
          y + high / 2 + 1.5,
        ])
      return {
        spots,
        boxes,
        i: boxes.findIndex(
          (b) =>
            inCard(b) &&
            !onCurve(b) &&
            !taken.some((t) => b[0] < t[2] && t[0] < b[2] && b[1] < t[3] && t[1] < b[3]),
        ),
      }
    },
    put = (wide, high, places, must) => {
      const { spots, boxes, i } = look(wide, high, places)
      if (i < 0 && !must) return null
      taken.push(boxes[max(0, i)])
      return spots[max(0, i)]
    },
    // places in rows below a point (or above it, with a minus), a word at a time to each side
    grid = (px, py, dxs, dys) => dys.flatMap((dy) => dxs.map((dx) => [px + dx, py + down * dy])),
    // distances in steps of 4 pixels, so that a word goes no farther than it has to
    rows = (from, to, step = 4) =>
      Array.from(
        { length: Math.floor(abs(to - from) / step) + 1 },
        (_, i) => from + Math.sign(to - from) * step * i,
      ),
    wv = tagWidth(said.low),
    reachPx = (m.r?.value ?? 0) * sx,
    ends = [-1, 1].map((way) => ax + way * reachPx)
  block(ax, bottom, 14)
  if (m.kind === 'two') ends.forEach((px) => block(px, zero, 9))
  const low = put(
      wv,
      28,
      grid(
        ax,
        base,
        [m.kind === 'none' ? -(wv / 2 + 8) : 0, 0, -(wv / 2 + 14), wv / 2 + 14],
        [...rows(31, 71), ...rows(-31, -51)],
      ),
      true,
    ),
    roots = said.roots.map((string, i) => {
      const way = m.kind === 'one' ? 0 : i ? 1 : -1,
        w = tagWidth(string)
      return put(
        w,
        28,
        grid(ax + way * reachPx, zero, rows(way * (w / 2 + 10), -way * (w / 2 + 10), 8), [
          ...rows(31, 75 + abs(base - zero)),
          ...rows(-31, -51),
        ]),
        true,
      )
    }),
    // The two half widths stand at the same height, in the middle of their arrows, or close to the axis where the arrows are short.
    wide = textWidth(m.r?.text ?? '', { size: 15, weight: 760 }) + 4,
    apart = max(reachPx / 2, wide / 2 + 3),
    half = m.kind === 'two' && put(2 * apart + wide, 16, grid(ax, zero, [0], rows(-15, -47))),
    // With no roots, the height of the lowest point above the axis
    height = m.kind === 'none' && say(m.k.size),
    spot =
      height &&
      put(
        tagWidth(height),
        28,
        [
          [ax + 16 + tagWidth(height) / 2, (zero + bottom) / 2],
          ...grid(ax + 10 + tagWidth(height) / 2, zero, [0], rows(31, 75)),
        ],
        true,
      ),
    // A guess for the lowest point has its words under those of the lowest point, or else at the top of the card, as near to
    // the place of the guess as there is room. Where there is little, it has no words but its own.
    beside = Array.from({ length: 19 }, (_, i) => ((i + 1) >> 1) * 16 * (i % 2 ? 1 : -1)),
    spare =
      ask.at === undefined
        ? []
        : [
            ...grid(gx(ask.at), base, beside, rows(31, 79)),
            ...rows(box[1] + 18, box[1] + 110).flatMap((y) => beside.map((dx) => [gx(ask.at) + dx, y])),
          ],
    full = `Your guess: ${ask.label}`,
    saying = ask.at !== undefined && (look(tagWidth(full), 28, spare).i >= 0 ? full : ask.label),
    guess = saying && put(tagWidth(saying), 28, spare, true),
    // The names of the axes come last, and are left out where the words have taken their room. The x stands at the tip of its
    // axis, or as near to it as there is room, just above or below the axis where a root has taken the tip.
    names = [
      [
        'x',
        rows(0, -70, 14).flatMap((dx) =>
          [0, 14, -14, 20, -20].map((dy) => [inner[0] + inner[2] - 6 + dx, zero + dy]),
        ),
      ],
      ...(yAxis
        ? [
            [
              'y',
              [
                [gx(0) + 12, inner[1] + 8],
                [gx(0) - 12, inner[1] + 8],
              ],
            ],
          ]
        : []),
    ].map(([name, spots]) => [name, put(10, 16, spots)])
  return { ax, zero, bottom, ends, said, low, roots, half, apart, height, spot, saying, guess, names }
}
function graph(s, v, m, ask) {
  const { room, fall, reach } = v
  if (room < 0.02) return where
  const [a, h, k] = [m.A, m.h, m.k].map(Number),
    box = boxOf(room),
    inner = innerOf(box),
    goal = goalOf(m, boxOf(1))
  // The window glides to where it belongs, and a film or a hand does not wait for it.
  if (!camera || v.film || calm.matches) camera = goal
  else if (!holding()) {
    const part = 1 - Math.exp(-0.5)
    camera = camera.map((n, i) => n + (goal[i] - n) * part)
    if (camera.some((n, i) => abs(n - goal[i]) > 1e-3 * (1 + abs(goal[i])))) requestAnimationFrame(repaint)
    else camera = goal
  }
  const [x0, x1, y0, y1] = camera,
    gx = (x) => inner[0] + ((x - x0) / (x1 - x0)) * inner[2],
    gy = (y) => inner[1] + inner[3] - ((y - y0) / (y1 - y0)) * inner[3],
    wx = (px) => x0 + ((px - inner[0]) / inner[2]) * (x1 - x0),
    wy = (py) => y0 + ((inner[1] + inner[3] - py) / inner[3]) * (y1 - y0)
  Object.assign(where, { box, to: (px, py) => [wx(px), wy(py)], at: (x, y) => [gx(x), gy(y)] })

  const sx = inner[2] / (x1 - x0),
    yAxis = x0 < 0 && x1 > 0,
    w = place(m, ask, box, inner, {
      gx,
      gy,
      sx,
      yAxis,
      steep: (abs(a) * inner[3]) / (y1 - y0) / sx ** 2,
    }),
    { ax, zero, bottom, ends, said, low, roots, half, apart, height, spot, saying, guess, names } = w,
    vertex = [ax, gy(k * fall)],
    pill = (string, [px, py], color) => tag(string, px, py, color)
  fade(room, () => {
    ctx.save()
    ctx.beginPath()
    ctx.roundRect(...box, 14)
    ctx.fillStyle = '#fffffff2'
    ctx.fill()
    ctx.strokeStyle = '#d9d1ff'
    ctx.lineWidth = 1.4
    ctx.stroke()
    ctx.clip()
    // The axes, with a small mark at every whole number where there is room for them
    arrow([inner[0], zero], [inner[0] + inner[2] - 16, zero])
    if (x0 < 0 && x1 > 0) arrow([gx(0), inner[1] + inner[3]], [gx(0), inner[1]])
    if (inner[2] / (x1 - x0) > 14)
      for (let i = Math.ceil(x0); i <= x1; i++)
        if (i) line([gx(i), zero - 3], [gx(i), zero + 3], '#aeadc4', 1.3)
    names.forEach(([name, spot]) => spot && text(name, ...spot, { size: 14, weight: 700, color: gray }))
    // The axis of symmetry
    line([ax, inner[1]], [ax, inner[1] + inner[3]], marks[0], 1.4, { dash: [5, 6] })
    // The parabola: the square a(x + h)² has its lowest point at 0, and the last number moves it down or up.
    const points = []
    for (let px = inner[0]; px <= inner[0] + inner[2] + 2; px += 3) {
      const x = wx(px)
      points.push([px, gy(a * (x + h) ** 2 + k * fall)])
    }
    path(points, purple, 3.5)
    ctx.restore()
  })
  // What a guess says: the gray line at the place that somebody chose for the lowest point
  if (ask.at !== undefined) {
    const px = gx(ask.at),
      shown = px > inner[0] + 8 && px < inner[0] + inner[2] - 8
    fade(room * (1 - reach * 0.6), () => {
      if (shown) line([px, inner[1]], [px, inner[1] + inner[3]], gray, 1.6, { dash: [7, 6] })
      pill(saying, guess, gray)
    })
  }
  // The lowest point, and what it says once it has landed
  fade(room, () => {
    if (!v.live) dot(vertex, marks[0])
    fade(ease(fall, 0.85, 1), () => pill(said.low, low, words[0]))
  })
  // y = 0: the same distance to the left and to the right, which is the square root
  if (reach > 0.01 && m.kind !== 'none') {
    fade(reach, () => {
      if (m.kind === 'two')
        ends.forEach((px, i) => {
          arrow([ax, zero], [ax + (px - ax) * reach, zero], marks[1], 2.4)
          if (half)
            text(m.r.text, ax + (i ? apart : -apart), half[1], { color: words[1], size: 15, weight: 760 })
        })
      ;(m.kind === 'one' ? [ax] : ends).forEach((px) => dot([px, zero], marks[1]))
      roots.forEach((spot, i) => pill(said.roots[i], spot, words[1]))
    })
  } else if (reach > 0.01) {
    // No roots: a square is never negative, so the lowest point stays above the axis.
    fade(reach, () => {
      line([ax + 10, zero], [ax + 10, bottom], marks[1], 2.4, { dash: [6, 5] })
      pill(height, spot, words[1])
    })
  }
  return where
}

// ── The slip of paper ───────────────────────────────────────────────────────
// The line of algebra changes line by line. The old line fades while the new one comes, in the same place, and the slip of
// paper takes the width in between, so that nothing jumps. A number that rises into the line leaves its place empty until it
// has landed.
function slipLine(v, m) {
  const list = script(v.p),
    mix = (time, weight) => {
      const j = max(
          0,
          list.findLastIndex((entry) => entry.at <= time + 1e-9),
        ),
        w = j ? ease(time, list[j].at, list[j].at + 0.5) : 1
      return [...(w < 1 ? [[list[j - 1], (1 - w) * weight]] : []), [list[j], w * weight]]
    },
    all = v.film && v.rest > 0.001 ? [...mix(v.home, v.rest), ...mix(v.t, 1 - v.rest)] : mix(v.t, 1),
    total = all.reduce((sum, [, w]) => sum + w, 0),
    // 17 pixels, and smaller where a line would not fit
    size = (line) => {
      const wide = (n) => line.reduce((sum, [string]) => sum + textWidth(string, { size: n }), 0)
      return min(17, max(11, (17 * (W - 64)) / wide(17)))
    },
    fitted = all.map(([{ line, id }, w]) => {
      const n = size(line)
      return { line, id, w, n, parts: line.map(([string]) => textWidth(string, { size: n })) }
    }),
    wide = fitted.reduce((sum, { parts, w }) => sum + parts.reduce((a, b) => a + b, 0) * w, 0) / total,
    y = slipAt()
  paper(W / 2 - wide / 2, y, wide)
  for (const { line, id, w, n, parts } of fitted) {
    let x = W / 2 - parts.reduce((a, b) => a + b, 0) / 2
    ctx.save()
    ctx.textAlign = 'left'
    ctx.textBaseline = 'middle'
    ctx.font = `720 ${n}px DM, Greek, sans-serif`
    line.forEach(([string, key], i) => {
      // The number that the corner turns into rises from below into its empty place in the line, and the rest does not move.
      const rise = id === 'out' && key === 'corner' ? ease(v.leave, 0.1, 0.85) : 1
      // The old line is gone before the new one comes: at the half of the change, neither of them is there.
      ctx.globalAlpha = max(0, (2 * w) / total - 1) * rise
      ctx.fillStyle = tone[key]
      ctx.fillText(string, x, y + 1 + (1 - rise) * 28)
      x += parts[i]
    })
    ctx.restore()
  }
}

// ── The hands of the strip and of the square ────────────────────────────────
// A hand that is held is read from the finger alone: the place of the finger on the paper gives h (the strip) or x (the
// square), and nothing that is drawn is asked, so nothing can run away and the same place always gives the same number. From
// the place where it was taken, the hand goes far enough for its whole range, never faster than the picture itself: the strip
// to the right edge of the paper and to its left third, the square as far to the right as leaves room for the strip beside
// it. The paper follows the hand: it keeps its scale, or takes less where the picture would not fit.
let rest = null,
  hold = null
function take(what) {
  const { h, x, k, most, left, right } = rest,
    strip = what === 'strip',
    from = strip ? h : x,
    p = rest[what],
    [low, high] = strip ? [-most, most] : reach(h),
    // how far the hand goes to the left and to the right, in pixels
    ways = strip
      ? [p - left - (right - left) / 3, right - p]
      : [Infinity, left + ((right - left) * (high + 0.8)) / (high + 0.8 + max(h, 0)) - p],
    // pixels of the paper for a unit, below and above the place where the hand was taken
    gains = [from - low, high - from].map((range, i) => (range > 0 ? clamp(0.001, ways[i] / range, k) : k))
  return { ...rest, strip, from, p, low, high, gains }
}
const handAt = (n) => hold.p + (n - hold.from) * hold.gains[+(n > hold.from)]
// The half strip h, or the side x, for a finger at this place of the paper. The paper hands the place back with noise in its
// last digits, and a finger exactly between two values must not flip with it.
export function fingerAt(what, px) {
  hold ??= take(what)
  const { from, p, low, high, gains } = hold,
    place = Math.round(px * 1e6) / 1e6
  return clamp(low, from + (place - p) / gains[+(place > p)], high)
}

// How far the words on the left of the picture reach: the width of the strip, and the number that the picture counts
const leftWords = (m) =>
  max(
    textWidth(say(m.h.size), { size: 16, weight: 760 }) + 9,
    m.A.is(1) ? 0 : textWidth(`× ${say(m.A)}`, { size: 15, weight: 760 }) / 2 + 26,
  )

// ── Everything ──────────────────────────────────────────────────────────────
export function drawSquare(s) {
  const v = look(s),
    m = v.p.m
  if (!v.p.end) return flat(m)
  const x = side(s, m.h),
    h = Number(m.h),
    wide = !narrow(),
    ask = { ...guessing(s) }
  ask.told = !!s.t || s.seen > 0 || ask.corner !== undefined
  // A hand can hold something when nothing moves: at rest, and when the film has come to its end.
  v.live = !playing() && (!v.film || s.t >= v.p.end)
  if (!holding()) hold = null
  // At rest the paper holds the picture that is there, as large as it goes. In the film the strip lies beside the square before
  // one half swings round, so the paper opens for all of it and for the line above the figure, which needs 22 pixels below the
  // slip of paper so that its words never lie under it. The opening gives the camera its first moments to glide there.
  const [across, up] = [x + max(h, 0) * (2 - v.rest), x + max(h, 0)]
  where.end = wide ? W - 278 * v.room : W
  const room = {
      ...margins,
      top: slipAt() + 40 - 14 * v.rest * (1 - v.fill),
      // The words under the figure end 6 pixels above the caption.
      bottom: margins.bottom + (wide ? 8 : 15 + (gh() + 8) * v.room),
    },
    // Where a hand that is held has put the strip, and the room that the picture has around it
    handed = !!hold && !v.film,
    g = handed && hold.strip ? x + h * v.grow : x,
    p = handed && handAt(hold.strip ? h : x),
    // what of the picture lies to the right of the hand
    beyond = handed && max(0, hold.strip ? -h : h),
    k =
      handed &&
      min(
        hold.k,
        (p - hold.left) / (g + 0.8),
        // the words on the left of the picture stay on the paper
        (p - 4 - leftWords(m)) / g,
        beyond ? (hold.right - p) / beyond : Infinity,
        (H - room.top - room.bottom) / up,
      )
  sheet(handed ? [g - (p - hold.left) / k, g + (hold.right - p) / k] : [-0.8, across + 0.9], [0, up], {
    equal: true,
    axes: false,
    film: v.film || handed,
    // Dots on whole numbers, and not millions of them when a is tiny and the strip is thousands long
    cell: (u) => (u < 12 ? gap(u) : u < 16 ? 2 : 1),
    end: where.end,
    room,
  })
  const u = view.scale[0]
  let spots
  fade(1 - 0.5 * v.pale, () => (spots = figure({ ...s, x }, v, m, x, u, ask)))
  if (!hold)
    rest = {
      h,
      x,
      strip: spots.edge[0],
      square: at(x, 0)[0],
      k: u,
      most: 6 / abs(Number(m.A)),
      left: margins.side,
      right: where.end - margins.side,
    }
  graph(s, v, m, ask)
  slipLine(v, m)
  if (ask.corner !== undefined && v.swing > 0.7 && v.leave < 0.5)
    tag(`Your guess: ${ask.corner}`, spots.right[0] + 12, spots.right[1], gray, 'left')
  handles(s, v, m, x, spots, ask)
}
// The orange hands: x on the square, b on the strip, and the lowest point on the parabola
function handles(s, v, m, x, spots, ask) {
  // The hands fade while the film begins, and come back when it has come to its end.
  const on = v.live ? 1 : v.rest,
    shown = (on > 0.02 || v.live) && v.pale < 0.5
  grips[0](shown ? at(x, 0) : null, 48, on)
  grips[1](shown ? spots.edge : null, 48, on)
  const vertex = v.room > 0.9 && v.fall > 0.99 && v.live
  grips[2](vertex ? where.at(-Number(m.h), Number(m.k)) : null, 48, on)
  // The first thing to drag says so, at the handle, with its live number.
  if (shown && ask.corner === undefined) {
    // For a minus the strips lie inside the square, so the words stand outside its right edge. Where the paper ends there, they
    // stand inside, left of the hand, and for a plus above the strip, in the notch, where no line is under them.
    const [px, py] = spots.edge,
      minus = Number(m.h) < 0,
      beyond = minus ? at(x, 0)[0] - px + 12 : 30,
      string = `${s.hinted ? '' : '← '}b = ${say(m.B)}${s.hinted ? '' : ' →'}`,
      room = px + beyond + tagWidth(string) < W - 8,
      spot = room
        ? [px + beyond, py, 'left']
        : minus
          ? [px - 30, py, 'right']
          : [px - 8, at(0, x)[1] - 22, 'right']
    fade(on, () => tag(string, ...spot.slice(0, 2), words[0], spot[2], true))
  }
}
// a = 0 is a line, with nothing to complete
function flat(m) {
  grips.forEach((grip) => grip(null))
  sheet([-6, 6], [-8, 8], { names: ['x', 'y'] })
  const [b, c] = [m.B, m.C].map(Number)
  path([at(-6, -6 * b + c), at(6, 6 * b + c)], purple, 3.5)
}
