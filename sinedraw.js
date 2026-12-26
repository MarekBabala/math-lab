// Trigonometry, Slope of sine, the paper. The unit circle with the point P that is pushed a little along it: the step is a chord at a
// right angle to a radius, the big triangle of that radius turns and shrinks onto the small triangle of the step, and a glass and
// a card show how the slope settles when h shrinks. At the end the circle moves to the corner, and the point runs once round,
// next to the wave of sin with its tangent and the wave of cos that the slope of the tangent draws. Colors keep their meaning:
// purple is sin and the height, teal is cos and the sideways place, orange is the angle, the push h and everything that a hand
// holds, ink is the step and the radii, and gray is a guess. A picture is a pure function of the state and the film time
// (`look`), so a film can be stopped, dragged and drawn again at any moment.
import {
  ink,
  gray,
  purple,
  marks,
  words,
  clamp,
  ease,
  fade,
  guard,
  cover,
  ctx,
  W,
  H,
  margins,
  narrow,
  setView,
  dots,
  line,
  path,
  arrow,
  disc,
  text,
  tag,
  tagWidth,
  textWidth,
  free,
  number,
} from './paper.js'
import { paper, playing, choice, small, equals } from './calculus.js'
import { once } from './circle.mjs'
import { written } from './circlewords.js'
import { unitK, chord, landing, slope, sinc, goal, writes, plan, look, guesses } from './sine.mjs'

const { abs, min, max, sin, cos, hypot, atan2, asin, sqrt, PI } = Math,
  [orange, teal, violet] = words,
  [oMark, tMark] = marks,
  tint = '#f1eeff',
  paleGray = '#aeadc4'

// ── Numbers for people ──────────────────────────────────────────────────────
// With fewer digits while things move
export const num = (n, most = 4) => small(+n.toPrecision(playing() ? 3 : most + 1), most)
// The second factor is less than 1 for every step, also for the smallest one: 0.99999996, and never a bare 1
export const squeezed = (n) => honest(n, small(n, playing() ? 5 : 8))
// A number that is only close to 1 or −1 says so.
export const honest = (n, label) => (abs(n) !== 1 && /^−?1$/.test(label) ? `≈ ${label}` : label)
export const planOf = (s) => plan(s.go)
// The two things that the picture follows: the height of P (sin, purple) or its sideways place (cos, teal)
export const ofOf = (s) => (s.go === 'cos' ? 'cos' : 'sin')
// What a chosen answer stands for in the picture, or null
export const guessOf = (s) => {
  const i = choice(s),
    [label, , , at] = guesses.find((g) => g.key === s.q)?.chips[i] ?? []
  return i >= 0 && label !== undefined ? { label, at } : null
}

// ── Where everything stands ─────────────────────────────────────────────────
// The circle is large and in the middle at first. On a laptop it glides to the left when the card comes, on a phone the card has
// its place below the circle from the start, so that the circle never gets smaller. When the waves come, it moves to the corner
// and is smaller, so that a radian is as long on the circle as on the axis of the waves.
export function layout(v) {
  const { top, bottom } = margins,
    phone = narrow(),
    side = phone ? 14 : 34,
    high = H - top - bottom,
    below = phone ? 100 : 0,
    // on a laptop, the card needs at least 200 pixels beside the circle
    R = min((high - below) / 2 - 22, phone ? (W - 2 * side) / 2 - 6 : (W - 284) / 2),
    left = side + R + 10,
    Rw = min((W - 2 * side - 30) / (2 * PI + 2), (high - 92) / 4),
    y1 = top + 26 + Rw,
    to = (a, b, p) => a + (b - a) * p,
    card = phone
      ? { x: 14, y: H - bottom - below + 6, w: W - 28, h: 92, phone: true }
      : { x: left + R + 26, y: top + 16, w: W - left - R - 40, h: 216, phone: false }
  return {
    cx: to(to(W / 2, phone ? W / 2 : left, v.room), side + Rw, v.waves),
    cy: to(top + (high - below) / 2, y1, v.waves),
    R: to(R, Rw, v.waves),
    card,
    x0: side + 2 * Rw + 30,
    ys: [y1, y1 + 2 * Rw + 46],
    Rw,
    phone,
  }
}

// ── The paper ───────────────────────────────────────────────────────────────
export function paint(s, grip) {
  const p = planOf(s),
    v = look(s, p),
    // what the scenes have shown goes away first, then the circle moves, and then the waves come
    move = ease(v.waves, 0.15, 0.85),
    L = layout({ ...v, waves: move }),
    { cx, cy, R } = L,
    k = unitK(s.unit),
    g = {
      s,
      v,
      L,
      k,
      R,
      of: ofOf(s),
      a: k * v.h,
      theta: v.theta,
      ghost: guessOf(s),
      O: [cx, cy],
      pt: (x, y) => [cx + x * R, cy - y * R],
      // what has been shown grows pale while the next scene runs, and everything is strong at rest
      strong: (id) => v.rest + (1 - v.rest) * (v.pale[id] ?? 1),
      // Marks grow pale, but the words that name them stay easy to read: the guess is the point of the film.
      say: (id) => max(0.8, v.rest + (1 - v.rest) * (v.pale[id] ?? 1)),
    }
  setView(
    (x) => cx + x * R,
    (y) => cy - y * R,
    (px) => (px - cx) / R,
    (py) => (cy - py) / R,
  )
  // the dots: one set for the circle and a wider one for the waves
  fade(1 - move, () => dots(0.25, 0.25))
  fade(move, () => dots(0.5, 0.5))
  axes(g, move)
  disc(g.O, R, '#a395ff1f', '#a9a6c4', 2)
  guard()
  const P = g.pt(cos(v.theta), sin(v.theta))
  fade(1 - ease(v.waves, 0, 0.4), () => scenes(g, P))
  fade(ease(v.waves, 0.55, 1), () => waves(g, P))
  // a film shows the point as a dot, and the hand takes it over when the film has ended
  const end = p.end,
    hand = v.film ? clamp(0, v.rest + ease(s.t, end - 0.3, end), 1) : 1
  fade(1 - hand, () => disc(P, 11.75, oMark, '#fff', 4.5))
  grip(P, 48, hand)
}

function axes({ L, O, R }, move) {
  const [cx, cy] = O,
    { ys, x0, Rw } = L,
    tip = W - 14,
    edge = '#aeadc4'
  line([0, cy], [tip, cy], edge, 1.5)
  const reach = (a, b) => a + (b - a) * move
  line([cx, reach(margins.top - 8, cy - R - 14)], [cx, reach(H - margins.bottom + 8, cy + R + 14)], edge, 1.5)
  fade(move, () => {
    for (const y of ys) line([x0, y - Rw - 12], [x0, y + Rw + 12], edge, 1.5)
    line([0, ys[1]], [tip, ys[1]], edge, 1.5)
    // lines at the quarters of a turn (with the axes, so that the names that the waves carry can stand on them)
    for (let i = 0; i <= 4; i++)
      line([x0 + (i * PI * Rw) / 2, ys[0] - Rw - 8], [x0 + (i * PI * Rw) / 2, ys[1] + Rw + 8], '#e4e4ee', 1.2)
  })
}

// ── The scenes in the circle ────────────────────────────────────────────────
// A part of the circle as points
function arc(g, from, to, r = 1) {
  const n = max(2, Math.ceil((abs(to - from) * g.R * r) / 3))
  return Array.from({ length: n + 1 }, (_, i) => {
    const t = from + ((to - from) * i) / n
    return g.pt(r * cos(t), r * sin(t))
  })
}
const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2],
  unit = (a, b) => {
    const d = hypot(b[0] - a[0], b[1] - a[1]) || 1
    return [(b[0] - a[0]) / d, (b[1] - a[1]) / d]
  }

function scenes(g, P) {
  const { v, O, pt, a, strong, ghost, theta } = g,
    step = chord(theta, a),
    [px, py, qx, qy] = [cos(theta), sin(theta), cos(theta + a), sin(theta + a)],
    Q = pt(qx, qy),
    M = pt(cos(step.m), sin(step.m)),
    corner = pt(px, qy),
    N = mid(P, Q),
    base = 0.45 + 0.55 * v.rest
  // the angle, the radius and the legs of P
  fade(base, () => {
    path([O, ...arc(g, 0, theta, 0.2)], oMark, 2, { fill: oMark + '30' })
    path(arc(g, 0, theta), oMark, 4.5)
    line(O, P, ink, 2.2)
  })
  fade(base * (1 - v.big), () => {
    line(O, pt(px, 0), tMark, 4.5)
    line(pt(px, 0), P, purple, 4.5)
  })
  // the guess of the question about places, as a gray ghost of P
  if (g.s.q === 'where' && ghost) disc(pt(cos(ghost.at), sin(ghost.at)), 9, '#fff', gray, 3)
  // the push: the arc from P to Q, and what the height (or the sideways place) gains on its axis
  fade(strong('push'), () => {
    path(arc(g, theta, theta + a), oMark, 5.5)
    disc(Q, 6.5, '#fff', oMark, 3)
  })
  bars(g, P, Q)
  // the chord, the middle of the step and the radius through it
  fade(strong('straight') * v.chord, () => line(P, Q, ink, 2.6))
  fade(strong('straight') * v.mid, () => {
    line(O, M, ink + 'aa', 1.6)
    disc(M, 4.5, ink, '#fff', 1.6)
  })
  fade(strong('straight') * v.square, () => {
    const [u, w] = [unit(N, M), unit(N, Q)],
      at = (x, y) => [N[0] + 12 * (u[0] * x + w[0] * y), N[1] + 12 * (u[1] * x + w[1] * y)]
    path([at(1, 0), at(1, 1), at(0, 1)], ink, 1.8)
  })
  // the hand holds P, and nothing may be written under it
  cover(...P, 26, 24)
  // the small triangle of the step, and the big triangle of the radius that turns onto it
  fade(strong('turn') * v.small, () => path([P, corner, Q], null, 1, { fill: tint }))
  fade(strong('turn') * v.big, () => triangle(g, v.turn, step))
  lens(g, step, P, Q, N, corner)
  card(g)
  names(g, P, Q, M, step)
}
// What the push gains: a bar on the axis (the y-axis for the height, the x-axis for the sideways place), the bar that the guess would
// make if its slope were right, and their names. The names stand outside the circle, on the side away from P, each with a thin line
// to its bar, and they keep their distance from each other.
function bars(g, P, Q) {
  const { v, O, pt, R, of, strong, say, ghost, theta, a } = g,
    sinWay = of === 'sin',
    [px, py, qx, qy] = [cos(theta), sin(theta), cos(theta + a), sin(theta + a)],
    [from, to] = sinWay ? [py, qy] : [px, qx],
    between = (a, b) => (sinWay ? [pt(0, a), pt(0, b)] : [pt(a, 0), pt(b, 0)]),
    // a bar of the guess goes up to the edge of the picture and has an arrow there if it would go farther
    wanted = ghost && g.s.q !== 'where' ? from + ghost.at * v.h : null,
    guess = wanted === null ? null : clamp(-1.1, wanted, 1.1),
    side = sinWay ? (px >= 0 ? -1 : 1) : py >= 0 ? 1 : -1,
    names = [
      [sinWay ? `rise ${num(qy - py)}` : `Δx ${num(qx - px)}`, between(from, to), sinWay ? violet : teal],
      ...(guess === null ? [] : [[`Your guess: ${ghost.label}`, between(guess, guess), gray]]),
    ].map(([label, bar, color]) => ({ label, color, spot: mid(...bar), along: mid(...bar)[sinWay ? 1 : 0] })),
    gap = sinWay ? 34 : 120,
    [low, high] = names.toSorted((m, n) => m.along - n.along)
  if (high && high.along - low.along < gap) {
    const push = (gap - (high.along - low.along)) / 2
    low.along -= push
    high.along += push
  }
  // they give way when the circle glides aside to make room for the card, which has the guess from then on
  const shown = v.rise * (1 - ease(v.room, 0, 0.35))
  fade(strong('push') * shown, () => {
    for (const point of [P, Q])
      line(point, sinWay ? [O[0], point[1]] : [point[0], O[1]], paleGray, 1.3, { dash: [4, 5] })
    line(...between(from, to), sinWay ? purple : tMark, 6)
    if (guess !== null) {
      const off = sinWay ? [-9, 0] : [0, 9],
        ends = between(from, guess).map(([x, y]) => [x + off[0], y + off[1]])
      if (guess === wanted) line(...ends, gray, 5, { dash: [2, 7] })
      else arrow(...ends, gray, 3)
    }
  })
  fade(say('push') * shown, () => {
    for (const { label, color, spot, along } of names) {
      const at = sinWay ? [O[0] + side * (R + 12), along] : [along, O[1] + side * (R + 22)]
      line(spot, at, color + '88', 1.2, { dash: [3, 4] })
      tag(label, ...at, color, sinWay ? (side < 0 ? 'right' : 'left') : 'center')
    }
  })
}
// The big triangle O, F, M of the radius through M, moved by p of the way to the small triangle: turned by p quarter turns, scaled
// from 1 to the length of the chord, and moved from O to P. The sides change their colors as they turn: the side along the x-axis
// is a length of cos, the side that stands up is a rise, which is a change of height. Its sides have names that grow with it.
function triangle(g, p, step) {
  const { pt, theta, a } = g,
    [O, F, M] = landing(theta, a, p).map((point) => pt(...point)),
    swap = ease(p, 0.55, 0.95),
    middle = [(O[0] + F[0] + M[0]) / 3, (O[1] + F[1] + M[1]) / 3],
    // the names: first the sides of the big triangle, then what they are for the step
    legs = [
      [O, F, 'cos', step.rise < 0 ? 'fall' : 'rise'],
      [F, M, 'sin', step.left < 0 ? 'right' : 'left'],
      [O, M, '1', 'step'],
    ]
  path([O, F, M], null, 1, { fill: '#e9f7f5aa' })
  for (const [alpha, along, across] of [
    [1 - swap, tMark, purple],
    [swap, purple, tMark],
  ])
    fade(alpha, () => {
      line(O, F, along, 4.5)
      line(F, M, across, 4.5)
    })
  line(O, M, ink, 2.2)
  // The names stay outside the triangle. After the turn, the side along the x-axis stands up and carries the rise.
  legs.forEach(([a, b, before, after], i) => {
    const at = mid(a, b),
      out = unit(middle, at),
      swapped = p > 0.5,
      label = swapped ? after : before,
      tone = i === 2 ? ink : swapped ? [violet, teal][i] : [teal, violet][i],
      alpha = (swapped ? ease(p, 0.9, 1) : 1 - ease(p, 0.02, 0.15)) * (1 - ease(g.v.room, 0, 0.5))
    fade(alpha, () => {
      const wide = tagWidth(label) / 2
      // outside the triangle, farther out, or inside it. A small triangle has no room for three names: one that finds no free
      // place stays away, and the colors and the caption name the side.
      ;[18, 30, -4, 44, 62, 80].some((far) =>
        tag(label, at[0] + out[0] * (far + wide * abs(out[0])), at[1] + out[1] * far, tone, 'center', true),
      )
    })
  })
}
// The names of the points, at the first place beside them that is free. The angle has its name only at rest.
function names(g, P, Q, M, step) {
  const { v, theta, a, R, pt } = g,
    letters = [],
    ring = (angle, size) => pt(size * cos(angle), size * sin(angle)),
    put = (letter, angle, color) =>
      [0, 0.1, -0.1, 0.2, -0.2].some((turn) => {
        const [x, y] = ring(angle + turn, 1 + 26 / R),
          there = free(x, y, 8, 10)
        if (there) {
          text(letter, x, y, { size: 16, weight: 800, color })
          letters.push([x, y])
        }
        return there
      })
  const ghost = g.ghost
  if (g.s.q === 'where' && ghost)
    [1.3, 1.55, 0.7].some((size) => {
      const [x, y] = ring(ghost.at, size)
      return tag(`Your guess: ${ghost.label}`, x, y, gray, 'center', true)
    })
  fade(0.45 + 0.55 * v.rest, () => put('P', theta - 0.12, words[0]))
  fade(g.say('push'), () => put('Q', theta + a + 0.12, words[0]))
  fade(g.say('straight') * v.mid, () => put('M', step.m, ink))
  fade(v.rest, () => {
    if (abs(theta) <= 0.3) return
    // a slip of paper may come close to other things, but never onto a letter
    for (const [x, y] of letters) cover(x, y, 24, 14)
    const places = [0.3, -0.3, 0.55, -0.55].flatMap((turn) => [
      ring(theta + turn, 1.3),
      ring(theta + turn, 1.55),
    ])
    places.push(ring(theta / 2, 0.55), ring(theta / 2, 0.75))
    places.some(([x, y]) => tag(`θ = ${written(theta, g.s.unit)}`, x, y, words[0], 'center', true))
  })
}
// The glass: close to P, the step is tiny. The glass makes the picture around the middle N of the step so large that the step is as
// long as the glass is wide, and says how many times larger.
function lens(g, step, P, Q, N, corner) {
  const { R, O, v, theta, strong } = g,
    Rl = 0.38 * R,
    size = step.c * R,
    mag = size ? (1.25 * Rl) / size : 0,
    alpha = ease(mag, 1.5, 2.2) * strong('shrink') * v.chord
  if (alpha <= 0) return
  const C = [O[0] - 0.52 * R * cos(theta), O[1] + 0.52 * R * sin(theta)],
    through = ([x, y]) => [C[0] + mag * (x - N[0]), C[1] + mag * (y - N[1])],
    far = hypot(C[0] - N[0], C[1] - N[1]),
    to = atan2(C[1] - N[1], C[0] - N[0]),
    open = asin(min(1, Rl / far)),
    radius = unit(N, O)
  fade(alpha, () => {
    // two thin lines lead from the step to the glass, as on a map
    for (const side of [-1, 1]) {
      const b = to + side * open,
        long = sqrt(max(0, far * far - Rl * Rl))
      line(N, [N[0] + long * cos(b), N[1] + long * sin(b)], violet + '88', 1.4, { dash: [3, 4] })
    }
    ctx.beginPath()
    ctx.arc(...C, Rl, 0, 7)
    ctx.fillStyle = '#fffffff5'
    ctx.fill()
    ctx.strokeStyle = '#a99bff'
    ctx.lineWidth = 1.8
    ctx.stroke()
    cover(...C, Rl + 6, Rl + 6)
    ctx.save()
    ctx.clip()
    // the radius through the middle of the step, the triangle, the arc and the chord
    const [u, w] = [radius, unit(N, Q)],
      far_ = (n) => [C[0] + n * u[0], C[1] + n * u[1]]
    line(far_(-2 * Rl), far_(2 * Rl), ink + 'aa', 1.4)
    path([through(P), through(corner), through(Q)], null, 1, { fill: tint })
    path(arc(g, theta, theta + g.a).map(through), oMark, 4)
    line(through(P), through(corner), purple, 4)
    line(through(corner), through(Q), tMark, 4)
    line(through(P), through(Q), ink, 2.2)
    path(
      [
        [C[0] + 8 * u[0], C[1] + 8 * u[1]],
        [C[0] + 8 * (u[0] + w[0]), C[1] + 8 * (u[1] + w[1])],
        [C[0] + 8 * w[0], C[1] + 8 * w[1]],
      ],
      ink,
      1.4,
    )
    disc(through(P), 5, oMark, '#fff', 1.6)
    disc(through(Q), 5, '#fff', oMark, 2)
    ctx.restore()
    // How many times larger it is, at the first place beside the glass that is free, inside the circle and not under the card.
    const label = '× ' + small(+mag.toPrecision(2), 2),
      wide = tagWidth(label) / 2,
      side = Rl + 10 + wide,
      { card } = g.L
    ;[
      [side, 14 - Rl],
      [0, -Rl - 26],
      [-side, 14 - Rl],
      [0, Rl + 26],
      [side, Rl - 14],
      [-side, Rl - 14],
      [wide + 8, -Rl - 26],
      [-wide - 8, -Rl - 26],
    ].some(([dx, dy]) => {
      const [x, y] = [C[0] + dx, C[1] + dy]
      return (
        hypot(abs(x - O[0]) + wide, abs(y - O[1]) + 14) < R - 4 &&
        (card.phone || x + wide + 8 < card.x) &&
        tag(label, x, y, violet, 'center', true)
      )
    })
  })
}

// The card: rise ÷ h is a product of two numbers that settle, and a number line shows where it comes to rest.
function card(g) {
  const { v, L, of, k, theta, ghost, strong } = g,
    { x, y, w, h, phone } = L.card,
    alpha = strong('exact') * ease(v.room, 0.65, 1)
  if (alpha <= 0) return
  const q = slope(theta, v.h, k, of),
    m = theta + (k * v.h) / 2,
    first = k * (of === 'cos' ? -sin(m) : cos(m)),
    mine = of === 'cos' ? teal : violet,
    other = of === 'cos' ? violet : teal,
    a = k === 1 ? 'h' : 'a',
    system = g.s.unit,
    right = x + w - 18,
    // a row has its label at the left and its number at the right, and both get smaller if they would touch
    row = (label, value, color, top, size = 15) => {
      const room = w - 46,
        used = textWidth(label, { size, weight: 700 }) + textWidth(value, { size, weight: 800 }) + 12,
        fit = size * Math.min(1, room / used)
      text(label, x + 14, top, { size: fit, weight: 700, color, align: 'left' })
      text(value, right, top, { size: fit, weight: 800, color, align: 'right' })
    },
    // what a factor heads for stands below it, while the film looks at it
    note = (label, color, top, on) =>
      fade(on, () => text(label, right, top, { size: 13, weight: 650, color, align: 'right' })),
    // the slope per degree is small, and needs more digits
    digits = k === 1 ? 4 : 6,
    // the number line: the slope that the film comes to is the mark above it, the guess is the mark below it. A guess that is off
    // the line is an arrow at its end.
    [x1, x2] = [x + 44, x + w - 44],
    base = phone ? y + 30 : y + h - 58,
    at = (n) => (x1 + x2) / 2 + (clamp(-1.3, n / k, 1.3) / 1.25) * ((x2 - x1) / 2)
  fade(alpha, () => {
    paper(x + 14, y + h / 2, w - 28, h)
    if (!phone) {
      row(of === 'cos' ? 'Δx ÷ h' : 'rise ÷ h', honest(q, num(q, digits)), mine, y + 20, 17)
      row(`= ${writes(of, system, `θ + ${a}/2`)}`, honest(first, num(first, digits)), other, y + 54, 14)
      note(
        `heads for ${writes(of, system)} ${equals([goal(theta, k, of), digits])} ${num(goal(theta, k, of), digits)}`,
        other,
        y + 71,
        v.first,
      )
      row(`× sin(${a}/2) ÷ (${a}/2)`, squeezed(sinc((k * v.h) / 2)), ink, y + 105, 14)
      note('heads for 1: the squeeze', gray, y + 122, v.second)
    }
    line([x1 - 8, base], [x2 + 8, base], paleGray, 2)
    for (const n of [-1, 0, 1]) {
      line([at(n * k), base - 4], [at(n * k), base + 4], paleGray, 1.5)
      text(n ? (n < 0 ? '−' : '') + (k === 1 ? '1' : 'π/180') : '0', at(n * k), base + 16, {
        size: 12,
        weight: 560,
        color: gray,
      })
    }
    const aim = at(goal(theta, k, of))
    path(
      [
        [aim, base - 11],
        [aim - 6, base - 21],
        [aim + 6, base - 21],
      ],
      null,
      1,
      { fill: other },
    )
    disc([at(q), base], 6.5, of === 'cos' ? tMark : purple, '#fff', 2.2)
    if (ghost && g.s.q !== 'where') {
      const off = abs(ghost.at / k) > 1.3,
        mark = at(ghost.at),
        up = base + 26,
        way = Math.sign(ghost.at)
      path(
        off
          ? [
              [mark + way * 6, up + 5],
              [mark - way * 6, up - 1],
              [mark - way * 6, up + 11],
            ]
          : [
              [mark, up],
              [mark - 6, up + 10],
              [mark + 6, up + 10],
            ],
        null,
        1,
        { fill: gray },
      )
      text(`Your guess: ${ghost.label}`, x + w / 2, y + h - 14, { size: 14, weight: 700, color: gray })
    }
  })
}

// ── The waves ───────────────────────────────────────────────────────────────
function waves(g, P) {
  const { v, L, k, ghost } = g,
    { x0, ys, Rw } = L,
    x = once(v.theta),
    reach = max(2 * PI * v.run, v.film ? 0 : x),
    px = (t) => x0 + t * Rw,
    sample = (f, y) => {
      const n = max(2, Math.ceil((reach * Rw) / 2))
      return Array.from({ length: n + 1 }, (_, i) => [px((reach * i) / n), y - f((reach * i) / n) * Rw])
    },
    // The point is on the wave while it runs, and comes back at the end.
    dotA = v.film ? max(ease(v.run, 0, 0.02) * (1 - ease(v.run, 0.98, 1)), ease(v.back, 0.5, 0.9)) : 1,
    heights = [ys[0] - sin(x) * Rw, ys[1] - cos(x) * Rw]
  if (reach > 0) {
    path(sample(cos, ys[1]), tMark, 3.6)
    path(sample(sin, ys[0]), purple, 3.6)
  }
  fade(dotA, () => {
    const len = 0.55 * Rw,
      along = unit([0, 0], [1, -cos(x)]),
      here = [px(x), heights[0]]
    line(P, here, oMark, 1.6, { dash: [6, 6] })
    line(here, [px(x), heights[1]], paleGray, 1.4, { dash: [4, 5] })
    line(
      [here[0] - len * along[0], here[1] - len * along[1]],
      [here[0] + len * along[0], here[1] + len * along[1]],
      ink,
      2.6,
    )
    disc(here, 6, purple, '#fff', 2.5)
    disc([px(x), heights[1]], 6, tMark, '#fff', 2.5)
  })
  const ticks = k === 1 ? ['0', 'π/2', 'π', '3π/2', '2π'] : ['0°', '90°', '180°', '270°', '360°']
  ticks.forEach((label, i) => number(label, px((i * PI) / 2), ys[1] + Rw + 18))
  for (const y of ys) {
    number(k === 1 ? '1' : 'π/180'.replace('π/180', y === ys[0] ? '1' : 'π/180'), x0 - 8, y - Rw, 'right')
    number('−' + (k === 1 || y === ys[0] ? '1' : 'π/180'), x0 - 8, y + Rw, 'right')
  }
  // the line of a guess about the slope goes under the names of the waves, not over them
  const gy = ghost && g.s.q !== 'where' ? ys[1] - clamp(-1.2, ghost.at / k, 1.2) * Rw : null
  if (gy !== null) line([x0, gy], [px(2 * PI), gy], gray, 1.8, { dash: [7, 6] })
  // A guess near 0 has its name in the valley of the cos wave, so the name of the wave stands above it, between the waves.
  const level = gy !== null && abs(gy - ys[1]) < 0.3 * Rw,
    lift = level ? Rw + 20 : 0.6 * Rw
  const titles = [
    [L.phone ? 'sin θ' : 'sin θ: the height of P', 1.5 * PI, ys[0] - 0.6 * Rw, words[2]],
    [
      (k === 1
        ? ['cos θ: the slope of sin', 'slope = cos θ']
        : ['π/180 · cos θ: the slope', 'π/180 · cos θ'])[+L.phone],
      PI,
      ys[1] - lift,
      words[1],
    ],
  ]
  for (const [label, at, y, color] of titles) tag(label, px(at), y, color, 'center')
  // the guess: a place on the circle, or a slope
  if (!ghost) return
  if (g.s.q === 'where') {
    const gx = px(ghost.at)
    disc(g.pt(cos(ghost.at), sin(ghost.at)), 7, '#fff', gray, 2.6)
    line([gx, ys[0] - Rw - 8], [gx, ys[1] + Rw + 8], gray, 1.8, { dash: [7, 6] })
    for (const [f, y] of [
      [sin, ys[0]],
      [cos, ys[1]],
    ])
      disc([gx, y - f(ghost.at) * Rw], 5, gray, '#fff', 2)
    tag(
      `Your guess: ${ghost.label}`,
      clamp(110, gx, W - 110),
      ys[1] + Rw + 44 > H - margins.bottom ? ys[0] - Rw - 28 : ys[1] + Rw + 40,
      gray,
      'center',
    )
  } else if (level)
    tag(`Your guess: ${ghost.label}`, px(PI), min(gy, ys[1]) - (L.phone ? 25 : 18), gray, 'center')
  else {
    // Along the line, above it or below it, at the first place where the finished waves and their names are not. What moves does
    // not count, so the name of the guess stays where it is while the waves are drawn.
    const label = `Your guess: ${ghost.label}`,
      wide = tagWidth(label) / 2,
      up = ghost.at / k > 0 ? -16 : 16,
      onWave = (x, y) =>
        [0, 1].some((i) =>
          Array.from({ length: 126 }, (_, n) => n / 20).some(
            (u) => abs(px(u) - x) < wide + 2 && abs(ys[i] - [sin, cos][i](u) * Rw - y) < 16,
          ),
        ),
      onName = (x, y) =>
        titles.some(
          ([name, at, top]) => abs(px(at) - x) < wide + tagWidth(name) / 2 + 2 && abs(top - y) < 30,
        ),
      places = [px(2 * PI) - wide, x0 + 12 + wide, px(PI), px(0.5 * PI), px(1.5 * PI)],
      [x, y] = [up, -up, 1.6 * up, -1.6 * up]
        .flatMap((dy) => places.map((x) => [x, gy + dy]))
        .find((spot) => !onWave(...spot) && !onName(...spot)) ?? [px(PI), ys[1] + Rw + 44]
    // On a phone, some guesses have no such place. Their name then stands below the waves, with a piece of the line as its key.
    if (y > ys[1] + Rw + 40) line([x - wide - 34, y], [x - wide - 6, y], gray, 1.8, { dash: [7, 6] })
    tag(label, x, y, gray, 'center')
  }
}
