// The paper of the Unit circle: the circle with its rulers, the line x = 1 with three lengths on it, the
// areas, and the lens. A picture is a pure function of the angle and the time of the film.
import {
  ink,
  gray,
  marks,
  words,
  purple,
  clamp,
  ease,
  fade,
  guard,
  cover,
  narrow,
  ctx,
  H,
  view,
  margins,
  sheet,
  at,
  line,
  path,
  arrow,
  disc,
  dot,
  text,
  tag,
  free,
} from './paper.js'
import { small } from './calculus.js'
import { bend, turned, digits, marksOf } from './circle.mjs'
import { T, kind, film, look } from './circlefilm.js'
import { dec, written, tangent } from './circlewords.js'

const { abs, min, max, sin, cos, tan, asin, atan2, hypot, ceil, sign, PI } = Math,
  grey = '#dedeea'

// The paper keeps its place and its scale all the time. Only the numbers and the pictures change.
const room = () => ({ side: narrow() ? 14 : 34, top: margins.top - 12, bottom: margins.bottom - 8 })
// A part of the circle as points
function arc(from, to, r = 1) {
  const n = max(2, ceil((abs(to - from) * view.scale[0] * r) / 3))
  return Array.from({ length: n + 1 }, (_, i) => {
    const a = from + ((to - from) * i) / n
    return at(r * cos(a), r * sin(a))
  })
}
// A ruler, or a tape: the marked edge lies on the bent line and the body on its outer side. It is
// `long` units long, and `k` bends it. `turn` swings it about a `pivot`, and `way` turns it over.
function ribbon({
  long = 1,
  k = 0,
  turn = 0,
  pivot = [0, 0],
  way = 1,
  color = ink,
  fill = ink + '1c',
  edge = 2.4,
}) {
  if (long <= 0) return
  const [wide, n] = [width(), max(2, ceil((long * view.scale[0]) / 3))],
    spot = (s) => {
      const p = bend(s, k),
        [x, y] = turned({ x: p.x, y: way * p.y }, turn, pivot)
      return { p: at(x, y), a: way * p.u + turn }
    },
    out = (n, size) => [n.p[0] + size * cos(n.a), n.p[1] - size * sin(n.a)],
    along = Array.from({ length: n + 1 }, (_, i) => spot((long * i) / n)),
    outer = along.map((a) => out(a, wide))
  path([...along.map(({ p }) => p), ...outer.toReversed()], null, 1, { fill })
  path(outer, color, 1.2)
  for (let i = 0; i / 10 <= long + 1e-9; i++) {
    const a = spot(i / 10)
    line(a.p, out(a, wide * (i % 10 === 0 ? 1 : i % 5 ? 0.45 : 0.7)), color, 1.2)
  }
  line(along.at(-1).p, outer.at(-1), color, 1.2)
  path(
    along.map(({ p }) => p),
    color,
    edge,
  )
}
// How thick a ruler is
const width = () => max(9, 0.11 * view.scale[0]),
  mixPoint = (a, b, p) => [a[0] + (b[0] - a[0]) * p, a[1] + (b[1] - a[1]) * p],
  // A white number in a dark dot, such as the count of rulers
  numeral = (point, string) => {
    disc(point, 10, ink, '#fff', 2)
    ctx.font = '800 13px DM, Greek, sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillStyle = '#fff'
    ctx.fillText(string, point[0], point[1] + 1)
  }

export function paint(s, grip) {
  const { t } = s,
    { theta } = look(s),
    story = t > 0 && kind(s) !== 'turn',
    phone = narrow()
  // On a narrow paper, the tags reach the end of the x axis, and its name would lie under one of them.
  sheet([phone ? -1.3 : -1.25, phone ? 2.3 : 2.75], [-1.2, 1.9], {
    equal: true,
    names: [phone ? '' : 'x', 'y'],
    film: true,
    room: room(),
  })
  const r = view.scale[0],
    // The line x = 1 reaches the edges of the paper
    [top, bottom] = [view.iy(margins.top - 12), view.iy(H - margins.bottom + 8)],
    // Something that is there at rest goes away when the film starts, and comes back when it is its turn.
    own = (a, b) => (!story ? 1 : max(1 - ease(t, 0, T.fade), ease(t, a, b))),
    // A film that turns the point shows no lens, and the story shows it when it comes close to A.
    running = t > 0 && t < film(s).end && (story ? t < T.close[0][0] : true),
    g = {
      t,
      theta,
      story,
      own,
      r,
      top,
      bottom,
      running,
      O: at(0, 0),
      A: at(1, 0),
      P: at(cos(theta), sin(theta)),
    }
  disc(g.O, r, '#a395ff1f', '#a9a6c4', 2)
  guard()
  line(at(1, bottom), at(1, top), '#aeadc4', 1.8)
  // The name of the place where everything starts
  text('A', g.A[0] + 11, g.A[1] + 17, { size: 16, weight: 800, align: 'left' })
  areas(s, g)
  if (story) rulers(s, g)
  body(s, g)
  lens(g)
  // A film shows the point as a dot, and the hand takes it over when the film has ended. The film that
  // counts rulers never shows the point, because the rulers have taken its place.
  const held = story && (t < film(s).end || kind(s) === 'radii')
  if (held) fade(own(T.set[0], T.set[0] + 0.3), () => disc(g.P, 11.75, marks[0], '#fff', 4.5))
  // The halo of the handle says that a hand can take it, so it goes when the film starts and comes when it ends.
  const last = kind(s) === 'radii' ? 0 : ease(t, film(s).end - 0.3, film(s).end)
  grip(g.P, 48, held ? max(1 - ease(t, 0, T.fade), last) : 1)
}

// Everything that belongs to the angle
function body(s, { t, theta, story, own, r, top, bottom, O, A, P }) {
  const [c, sn] = [cos(theta), sin(theta)],
    tn = tangent(theta),
    way = sign(theta) || 1,
    // The things that are there when nothing moves have a time of their own in a film.
    angle = own(T.set[0], T.set[0] + 0.3),
    legs = own(T.sin[0] - 0.2, T.sin[0] + 0.2),
    link = own(T.sin[0] + 0.2, T.sin[1]),
    ray = own(...T.tan),
    // sin θ, θ and tan θ
    rows = [
      own(T.sin[1] - 0.3, T.sin[1]),
      own(T.unroll[1] - 0.3, T.unroll[1]),
      own(T.tan[1] - 0.3, T.tan[1]),
    ],
    // The arc of θ is on the circle first and then on the line
    k = story && t >= T.set[0] ? 1 - ease(t, ...T.unroll) : 0,
    S = at(1, sn),
    // How far the line reaches on the paper, and where the ray ends: at the line x = 1, or at the edge
    room = way > 0 ? top : -bottom,
    reach = tn === null ? 0 : clamp(bottom, tn, top),
    end = tn === null ? at(0, sn < 0 ? bottom : top) : at(tn ? reach / tn : 1, reach)
  fade(angle, () => {
    // A small wedge at the center and the arc on the circle
    path([O, ...arc(0, theta, 0.2)], marks[0], 2, { fill: marks[0] + '30' })
    path(arc(0, theta), marks[0], 5)
    ribbon({
      long: k ? abs(theta) : min(abs(theta), room),
      k,
      way,
      color: marks[0],
      fill: marks[0] + '24',
      edge: 4.5,
    })
  })
  // With special angles, the places where the point can stop have a mark on the circle.
  if (s.special)
    fade(angle, () =>
      marksOf.forEach((a) => {
        const dir = [cos(a), -sin(a)]
        line(
          [O[0] + (r - 7) * dir[0], O[1] + (r - 7) * dir[1]],
          [O[0] + (r + 7) * dir[0], O[1] + (r + 7) * dir[1]],
          ink,
          1.6,
        )
      }),
    )
  fade(legs, () => {
    line(O, at(c, 0), marks[1], 4.5)
    line(at(c, 0), P, purple, 4.5)
  })
  fade(angle, () => line(O, P, ink, 2.4))
  if (link > 0.02) line(P, mixPoint(P, S, link), purple + 'aa', 1.6, { dash: [6, 6] })
  if (ray > 0.02 && (c > 0 || tn === null)) line(P, mixPoint(P, end, ray), ink, 1.8)
  else if (ray > 0.02) line(O, mixPoint(O, end, ray), ink + '99', 1.8, { dash: [6, 6] })
  // What leaves the paper has an arrow at the edge.
  const onward = (from, to, color, alpha) => {
    const size = hypot(to[0] - from[0], to[1] - from[1]) || 1
    fade(alpha, () =>
      arrow(
        [to[0] + (22 * (from[0] - to[0])) / size, to[1] + (22 * (from[1] - to[1])) / size],
        to,
        color,
        2.6,
      ),
    )
  }
  if (abs(theta) > room) onward(at(1, way * room - way * 1), at(1, way * room), marks[0], angle)
  if (tn === null || tn > top || tn < bottom) onward(c > 0 || tn === null ? P : O, end, ink, ray)
  // A dot comes when the line to it has arrived.
  fade(ease(link, 0.85, 1), () => dot(S, purple))
  if (abs(theta) <= room) fade(angle * ease(1 - k, 0.9, 1), () => dot(at(1, theta), marks[0]))
  if (tn !== null && tn <= top && tn >= bottom) fade(ease(ray, 0.85, 1), () => dot(at(1, tn), ink))
  fade(angle, () => dot(A, ink))
  tags(s, { A, theta, tn, sn, top, bottom, rows })
  // The name of the line takes the first place at its ends where nothing else is. Lines and tags come
  // and go at the right of it, so the first place is at the left. The other names look for room after it.
  const [first, last] = [at(0, top)[1] + 14, at(0, bottom)[1] - 14]
  ;[
    [A[0] - 8, last, 'right'],
    [A[0] - 8, first, 'right'],
    [A[0] + 10, last, 'left'],
    [A[0] + 10, first, 'left'],
  ].some(([x, y, align]) => tag('x = 1', x, y, gray, align, true))
  // The angle in the unit that the visitor has chosen, beside the point and not on the ray
  const still = story
    ? max(
        1 - ease(t, 0, T.fade),
        ease(t, T.set[1] - 0.2, T.set[1]) * (1 - ease(t, T.close[0][0], T.close[0][0] + 0.3)),
        ease(t, T.close[2][1] - 0.3, T.close[2][1]),
      )
    : 1
  fade(angle * still, () => {
    const ring = (a, size) => [...at(size * cos(a), size * sin(a)), 'center']
    // The point has a name, as A has. It stands beside the point and not on the ray: 28 pixels outside the
    // circle, or 30 inside. It never stands at the right of the line x = 1, where the tags are.
    ;[
      ...[26, -26, 50, -50].map((side) => ring(theta + (side * way) / r, 1 + 28 / r)),
      ...[0.25, -0.25].map((turn) => ring(theta + turn * way, 1 - 30 / r)),
    ].some(([x, y]) => {
      const there = x < A[0] - 10 && free(x, y, 8, 10)
      if (there) text('P', x, y, { size: 16, weight: 800, color: words[0] })
      return there
    })
    if (abs(theta) <= 0.3) return
    // The angle: beside the point, farther out, or inside, at the first place that is free
    const name = (note, places) => places.some(([x, y, align]) => tag(note, x, y, words[0], align, true))
    const places = [0.3, -0.3, 0.55, -0.55].flatMap((turn) => [
      ring(theta + turn * way, 1.3),
      ring(theta + turn * way, 1.55),
    ])
    places.push(ring(theta / 2, 0.55), ring(theta / 2, 0.75))
    name(`θ = ${written(theta, s.unit)}`, places)
  })
}

// The three lengths on the line x = 1 have a name and a number. They stand in a column beside the line, in
// the order of their heights, and a thin line leads from every number to its dot.
function tags(s, { A, theta, tn, sn, top, bottom, rows }) {
  // On a phone, the words are shorter and the numbers have fewer digits, so that they fit beside the line.
  const phone = narrow(),
    d = phone ? 4 : digits(theta),
    list = [
      [phone ? 'sin' : 'sin θ', sn, words[2], purple],
      ['θ', theta, words[0], marks[0], s.unit === 'deg' ? ' rad' : ''],
      [phone ? 'tan' : 'tan θ', tn, ink, ink],
    ]
      .map(([name, v, color, dot, unit = ''], i) => {
        const off = v === null || v > top || v < bottom
        return {
          name,
          unit,
          color,
          dot,
          v,
          y: at(1, off ? (v === null || v > 0 ? top : bottom) : v)[1],
          alpha: rows[i],
        }
      })
      .toSorted((a, b) => a.y - b.y),
    ys = spread(
      list.map(({ y }) => y),
      30,
      margins.top - (phone ? 0 : 6),
      H - margins.bottom,
    ),
    x = A[0] + width() + (narrow() ? 15 : 26)
  list.forEach((item, i) => {
    if (item.alpha <= 0.01) return
    const arrow = item.v === null ? '' : item.v > top ? ' ↑' : item.v < bottom ? ' ↓' : ''
    fade(item.alpha, () => {
      line([A[0] + width() + 3, item.y], [x - 4, ys[i]], item.dot + '99', 1.2)
      tag(
        `${item.name} ${item.v === null ? (phone ? 'none' : 'does not exist') : small(item.v, d)}${item.unit}${arrow}`,
        x,
        ys[i],
        item.color,
        'left',
      )
    })
  })
}
// Places for labels: as close to where they want to be as they can, and at least `gap` apart
function spread(wanted, gap, low, high) {
  const ys = [...wanted]
  for (let i = 1; i < ys.length; i++) ys[i] = max(ys[i], ys[i - 1] + gap)
  // The group then moves back up, as far as it has been pushed down.
  const back = max(0, (ys.at(-1) - wanted.at(-1) + (ys[0] - wanted[0])) / 2)
  // The lowest stops at the bottom of the paper, and the others stand above it, at least `gap` apart.
  for (let i = ys.length - 1; i >= 0; i--)
    ys[i] = min(ys[i] - back, i < ys.length - 1 ? ys[i + 1] - gap : high)
  return ys.map((y, i) => max(y, low + i * gap))
}

// The three areas, one inside the other: ½ sin θ, ½ θ and ½ tan θ. They nest only in the first quarter.
function areas(s, { t, theta, story, own, O, A, P, top, bottom }) {
  if (theta <= 0 || theta >= PI / 2) return
  const [wanted, away] = [+s.areas, 1 - ease(t, ...T.away)],
    shown = (i) => {
      if (!story) return wanted
      const from = T.areas + 0.6 * i
      return max(wanted * own(T.close[2][0], T.close[2][0] + 0.7), ease(t, from, from + 0.6) * away)
    },
    tn = tan(theta),
    reach = min(tn, top),
    corner = at(1, reach),
    end = at(reach / tn, reach)
  fade(shown(2), () => path([O, A, corner, end], ink + 'aa', 1.8, { fill: grey }))
  fade(shown(1), () => path([O, ...arc(0, theta)], marks[0] + 'cc', 1.8, { fill: '#ffd8bc' }))
  fade(shown(0), () => path([O, A, P], purple + 'aa', 1.8, { fill: '#d8d0ff' }))
  // Their sizes stand at the top left, the largest first, as the lengths stand beside the line.
  if (!narrow())
    [
      ['½ tan θ', tn, ink],
      [`½ θ${s.unit === 'deg' ? ' (rad)' : ''}`, theta, words[0]],
      ['½ sin θ', sin(theta), words[2]],
    ].forEach(([name, v, color], i) =>
      fade(shown(2 - i), () => tag(`${name} ${dec(v / 2)}`, 14, margins.top + 12 + 30 * i, color, 'left')),
    )
}

// The rulers of the film: one stands on the radius, swings up and bends, five more follow, and what is
// left of the circle is dotted.
function rulers(s, { t, O, r }) {
  const gone = 1 - ease(t, ...T.gone),
    wide = width()
  fade(gone, () => {
    fade(ease(t, 0.5, 0.9) * (1 - ease(t, 1, 1.4)), () => tag('radius = 1', ...at(0.5, 0.33), ink, 'center'))
    // A radian: the wedge that the first ruler covers
    fade(ease(t, ...T.wedge), () => {
      path([O, ...arc(0, 1)], marks[0], 2, { fill: marks[0] + '30' })
      tag('1 radian', ...at(0.36, 0.34), words[0], 'center')
      tag('≈ 57.3°', ...at(0.36, 0.14), words[0], 'center')
    })
    fade(ease(t, ...T.ruler), () =>
      ribbon({
        k: ease(t, ...T.bend),
        turn: (PI / 2) * (1 - ease(t, ...T.swing)),
        pivot: [1, 0],
        fill: ink + '24',
      }),
    )
    for (let n = 2; n <= 6; n++) {
      const from = T.copies + T.each * (n - 2)
      ribbon({ long: ease(t, from, from + T.each), k: 1, turn: n - 1, fill: ink + (n % 2 ? '1c' : '0d') })
    }
    // The count at the end of each ruler
    for (let n = 1; n <= 6; n++) {
      const done = n === 1 ? T.bend[1] : T.copies + T.each * (n - 1)
      fade(ease(t, done - 0.2, done), () =>
        numeral(at(...turned({ x: 1 + (wide + 16) / r, y: 0 }, n)), String(n)),
      )
    }
    fade(ease(t, ...T.rest), () => {
      path([O, ...arc(6, 2 * PI)], null, 1, { fill: marks[0] + '24' })
      path(arc(6, 6 + (2 * PI - 6) * ease(t, ...T.rest)), marks[0], 4.5, { dash: [0.01, 9] })
      // Beside the number of the last ruler, also on a small paper
      const [six, low] = at(...turned({ x: 1 + (wide + 16) / r, y: 0 }, 6))
      tag('≈ 0.283 left', max(at(1.3, 0)[0], six + 18), low, words[0], 'left')
    })
  })
}

// A magnifying glass inside the circle, for a small angle: the three lengths are almost the same, and
// the glass makes the whole picture around A larger until θ is as tall as the glass. Two thin lines lead
// from A to the glass, as on a map. How much it magnifies is written beside it.
function lens({ running, theta, O, A, r }) {
  const size = abs(theta),
    way = sign(theta) || 1,
    R = 0.48 * r,
    k = (1.05 * R) / (r * (size || 1e-9)),
    // Nothing is magnified while the point turns out of A, but only for the film that comes close.
    alpha = ease(k, 1.6, 2.2) * (running ? 0 : 1)
  if (!size || alpha <= 0) return
  const C = [O[0] + 0.06 * r, O[1] - way * 0.52 * r],
    // A is at the bottom of the glass, and the heights grow upward, or the other way for a negative θ
    home = [C[0], C[1] + way * 0.62 * R],
    through = (x, y) => [home[0] + (x - 1) * r * k, home[1] - y * r * k],
    far = hypot(C[0] - A[0], C[1] - A[1]),
    to = atan2(C[1] - A[1], C[0] - A[0]),
    open = asin(R / far)
  fade(alpha, () => {
    // The lines from A to the glass touch it on both sides.
    for (const side of [-1, 1]) {
      const a = to + side * open,
        long = Math.sqrt(far * far - R * R)
      line(A, [A[0] + long * cos(a), A[1] + long * sin(a)], purple + '88', 1.4, { dash: [3, 4] })
    }
    ctx.beginPath()
    ctx.arc(...C, R, 0, 7)
    ctx.fillStyle = '#fffffff5'
    ctx.fill()
    ctx.strokeStyle = '#a99bff'
    ctx.lineWidth = 1.8
    ctx.stroke()
    cover(...C, R + 6, R + 6)
    ctx.save()
    ctx.clip()
    line([C[0] - R, home[1]], [C[0] + R, home[1]], '#aeadc4', 1.5)
    line([home[0], C[1] - R], [home[0], C[1] + R], '#aeadc4', 1.8)
    // The line in the glass is the line x = 1, and it starts at A.
    text('A', home[0] + 9, home[1] + way * 15, { size: 14, weight: 800, align: 'left' })
    path(
      Array.from({ length: 41 }, (_, i) => {
        const a = ((i - 20) / 20) * 1.2 * max(size, 0.05)
        return through(cos(a), sin(a))
      }),
      '#8f8dab',
      2,
    )
    const [c, sn, tn] = [cos(theta), sin(theta), tan(theta)]
    line(home, through(1, theta), marks[0], 4.5)
    line(through(c, sn), through(1, sn), purple + 'aa', 1.4, { dash: [4, 4] })
    line(through(0, 0), through(1, tn), ink, 1.6)
    for (const [y, color] of [
      [tn, ink],
      [theta, marks[0]],
      [sn, purple],
    ])
      disc(through(1, y), 4.5, color, '#fff', 1.6)
    disc(through(c, sn), 4.5, marks[0], '#fff', 1.6)
    ctx.restore()
    text('× ' + small(+k.toPrecision(2), 2), C[0] + R + 8, C[1] - way * (R - 14), {
      size: 16,
      weight: 800,
      color: purple,
      align: 'left',
    })
  })
}
