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
import { paper, fly, playing, choice } from './calculus.js'
import { look, script, side, say, coef, frac, decimal, guessOf } from './square.mjs'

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
    const [px, py] = at(0, x)
    both(`× ${say(m.A)}`, '× a', [px - 26, py + 6], plum, 1, 15)
  }
  if (cut < 0.02 && swing < 0.02) inside(coef(m.p.size), 'bx/a', [x, 0, x + 2 * hw, x], words[0], grow)
  else {
    inside(coef(m.h.size), 'bx/2a', [x, 0, x + hw, left], words[0], grow)
    inside(coef(m.h.size), 'bx/2a', [0, x, left, x + hw], words[0], ease(swing, 0.8, 1))
  }
  const corner = mid(x, x, x + hw, x + hw)
  inside(say(m.q), '(b/2a)²', [x, x, x + hw, x + hw], words[1], fill * (1 - ease(leave, 0, 0.12)))
  if (!ask.told && notch > 0.3 && fits('?', hw * u, hw * u)) label('?', corner, words[1], notch * (1 - fill))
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
    fade(whole * (1 - leave), () => {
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
  return { corner, edge: at(x + hw, x / 2), right: at(x + max(hw, guess ?? 0), x + hw / 2) }
}

// ── The parabola ────────────────────────────────────────────────────────────
// It stands in a card beside the picture, or below it on a phone, with a window of its own that holds the lowest point, the
// roots and the y-axis, so that nothing moves while the film plays. The window glides when a number changes, and stays
// while a hand holds something.
let camera = null
const boxOf = (room) => {
  const wide = !narrow(),
    gw = 262,
    gh = clamp(130, H * 0.3, 170)
  return wide
    ? [W - gw - 12 + (1 - room) * (gw + 20), margins.top + 56, gw, H - margins.bottom - margins.top - 62]
    : [margins.side, H - margins.bottom - gh + (1 - room) * (gh + 20), W - 2 * margins.side, gh - 4]
}
const gh = () => clamp(130, H * 0.3, 170)
function goalOf(m) {
  const [a, h, k] = [m.A, m.h, m.k].map(Number),
    r = m.r?.value ?? 0,
    R = max(abs(h) + 1.2, r + 1.2, 2.6),
    reach = abs(a) * R * R,
    [low, high] = [min(0, k, a > 0 ? k : k - reach), max(0, k, a > 0 ? k + reach : k)],
    long = high - low
  return [-h - R, -h + R, low - long * (a > 0 ? 0.3 : 0.12), high + long * (a > 0 ? 0.12 : 0.3)]
}
function graph(s, v, m, ask) {
  const { room, fall, reach, pale } = v
  if (room < 0.02) return where
  const [a, h, k] = [m.A, m.h, m.k].map(Number),
    box = boxOf(room),
    inner = [box[0] + 10, box[1] + 12, box[2] - 20, box[3] - 26],
    goal = goalOf(m)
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
  // Every pill stays inside the card, and never lies across its border.
  const pill = (string, px, py, color, align = 'center', spare) => {
      const w = tagWidth(string),
        from = px - w * { left: 0, center: 0.5, right: 1 }[align]
      return tag(
        string,
        clamp(box[0] + 6, from, box[0] + box[2] - 6 - w),
        clamp(box[1] + 18, py, box[1] + box[3] - 18),
        color,
        'left',
        spare,
      )
    },
    up = a > 0 ? 1 : -1,
    vertex = [gx(-h), gy(k * fall)]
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
    arrow([inner[0], gy(0)], [inner[0] + inner[2], gy(0)])
    if (x0 < 0 && x1 > 0) arrow([gx(0), inner[1] + inner[3]], [gx(0), inner[1]])
    if (inner[2] / (x1 - x0) > 14)
      for (let i = Math.ceil(x0); i <= x1; i++)
        if (i) line([gx(i), gy(0) - 3], [gx(i), gy(0) + 3], '#aeadc4', 1.3)
    // on the side where no pill of a root is
    text('x', inner[0] + inner[2] - 10, gy(0) - up * 14, { size: 14, weight: 700, color: gray })
    if (x0 < 0 && x1 > 0) text('y', gx(0) + 12, inner[1] + 8, { size: 14, weight: 700, color: gray })
    // The axis of symmetry
    line([gx(-h), inner[1]], [gx(-h), inner[1] + inner[3]], marks[0], 1.4, { dash: [5, 6] })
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
      inside = px > inner[0] + 8 && px < inner[0] + inner[2] - 8
    fade(room * (1 - reach * 0.6), () => {
      if (inside) line([px, inner[1]], [px, inner[1] + inner[3]], gray, 1.6, { dash: [7, 6] })
      pill(`Your guess: ${ask.label}`, px, inner[1] + 14 + (abs(px - vertex[0]) < 70 ? 30 : 0), gray)
    })
  }
  // The lowest point, and what it says once it has landed
  fade(room, () => {
    if (!v.live) dot(vertex, marks[0])
    if (fall > 0.9) {
      const words2 = `(${say(m.h.times(frac(-1)))}, ${say(m.k)})`
      // With no roots a line runs from the lowest point to the axis, so its words stand beside it, on the other side.
      if (m.kind === 'none') pill(words2, vertex[0] - 14, vertex[1] + up * 30, words[0], 'right')
      else {
        // Below the lowest point if the card has room there, and otherwise above it.
        const below = vertex[1] + up * 32,
          roomy = below > box[1] + 22 && below < box[1] + box[3] - 22
        ;(roomy && pill(words2, vertex[0], below, words[0], 'center', true)) ||
          pill(words2, vertex[0] + 14, vertex[1] - up * 30, words[0], 'left')
      }
    }
  })
  // y = 0: the same distance to the left and to the right, which is the square root
  if (reach > 0.01 && m.kind !== 'none') {
    const r = m.r.value,
      y = gy(0),
      ends = [-h - r, -h + r].map(gx)
    fade(reach, () => {
      if (m.kind === 'two') {
        ends.forEach((px, i) => arrow([gx(-h), y], [gx(-h) + (px - gx(-h)) * reach, y], marks[1], 2.4))
        pill(m.r.text, (gx(-h) + ends[0]) / 2, y - up * 24, words[1])
        pill(m.r.text, (gx(-h) + ends[1]) / 2, y - up * 24, words[1])
      }
      ;[-1, 1].slice(m.kind === 'one' ? 1 : 0).forEach((way, i) => {
        const value = -h + way * r,
          px = m.kind === 'one' ? gx(-h) : ends[i]
        dot([px, y], marks[1])
        const string = m.ends ? say(m.ends[i]) : decimal(value, 3)
        if (m.kind === 'one') pill(`x = ${say(m.h.times(frac(-1)))}`, px, y - up * 30, words[1])
        else
          pill(
            `x ${m.ends ? '=' : '≈'} ${string}`,
            px + way * 8,
            y + up * 28,
            words[1],
            way < 0 ? 'right' : 'left',
          )
      })
    })
  } else if (reach > 0.01) {
    // No roots: a square is never negative, so the lowest point stays above the axis.
    const px = gx(-h) + 10
    fade(reach, () => {
      line([gx(-h) + 10, gy(0)], [gx(-h) + 10, vertex[1]], marks[1], 2.4, { dash: [6, 5] })
      pill(say(m.k.size), px + 6, (gy(0) + vertex[1]) / 2, words[1], 'left')
    })
  }
  return where
}

// ── The slip of paper ───────────────────────────────────────────────────────
// The line of algebra changes line by line. The old line fades while the new one comes, in the same place, and the slip of
// paper takes the width in between, so that nothing jumps. A number that flies in leaves its place in the line empty until
// it lands.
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
  let corner = null
  for (const { line, id, w, n, parts } of fitted) {
    let x = W / 2 - parts.reduce((a, b) => a + b, 0) / 2
    ctx.save()
    ctx.textAlign = 'left'
    ctx.textBaseline = 'middle'
    ctx.font = `720 ${n}px DM, Greek, sans-serif`
    line.forEach(([string, key], i) => {
      // The corner's number is not in the line until it has flown there.
      const landing = id === 'out' && key === 'corner'
      if (landing) corner = [x + parts[i] / 2, y]
      // The old line is gone before the new one comes: at the half of the change, neither of them is there.
      ctx.globalAlpha = max(0, (2 * w) / total - 1) * (landing ? ease(v.leave, 0.8, 1) : 1)
      ctx.fillStyle = tone[key]
      ctx.fillText(string, x, y + 1)
      x += parts[i]
    })
    ctx.restore()
  }
  return corner
}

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
  // The strip lies beside the square before one half swings round, so the paper has room for all of it from the start.
  const [across, up] = [x + 2 * max(h, 0), x + max(h, 0)]
  where.end = wide ? W - 278 * v.room : W
  // The line above the figure needs 22 pixels below the slip of paper, so that its words never lie under it.
  sheet([-0.8, across + 0.9], [-0.9, up], {
    equal: true,
    axes: false,
    film: v.film,
    cell: (u) => (u < 16 ? 2 : 1),
    end: where.end,
    room: {
      ...margins,
      top: slipAt() + 18 + 22,
      bottom: margins.bottom + 24 + (wide ? 0 : (gh() + 8) * v.room),
    },
  })
  const u = view.scale[0]
  let spots
  fade(1 - 0.5 * v.pale, () => (spots = figure({ ...s, x }, v, m, x, u, ask)))
  graph(s, v, m, ask)
  const landing = slipLine(v, m)
  // The number that the corner turns into flies to its place in the line.
  if (v.leave > 0 && v.leave < 1 && !m.h.zero && landing) {
    const number = m.A.times(m.q).times(frac(-1))
    fly((number.negative ? '' : '+') + say(number), spots.corner, landing, v.leave, words[1])
  }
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
    // For a minus the strips lie inside the square, so the words stand outside its right edge.
    const [px, py] = spots.edge,
      beyond = Number(m.h) < 0 ? at(x, 0)[0] - px + 12 : 30
    fade(on, () =>
      tag(
        `${s.hinted ? '' : '← '}b = ${say(m.B)}${s.hinted ? '' : ' →'}`,
        px + beyond,
        py,
        words[0],
        'left',
        true,
      ),
    )
  }
}
// a = 0 is a line, with nothing to complete
function flat(m) {
  grips.forEach((grip) => grip(null))
  sheet([-6, 6], [-8, 8], { names: ['x', 'y'] })
  const [b, c] = [m.B, m.C].map(Number)
  path([at(-6, -6 * b + c), at(6, 6 * b + c)], purple, 3.5)
}
