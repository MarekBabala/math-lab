// Motion, the paper: the road with the car, and below it the graphs of position, velocity and acceleration, which share
// one time axis. A cursor line crosses all of them. Colors keep their meaning: purple is the car and its position,
// orange is a slope (the velocity is the slope of s, the acceleration the slope of v), violet is area, teal is a
// distance along the road, ink is exact, gray is the past.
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
  H,
  view,
  margins,
  narrow,
  lane,
  sheet,
  gap,
  spread,
  ticks,
  axis,
  number,
  at,
  line,
  path,
  disc,
  dot,
  text,
  textWidth,
  tag,
  tagWidth,
} from './paper.js'
import { graph, drawn, fill, under, slip, fly, small, playing } from './calculus.js'
import { model, plan, clock, look, prints, outro, wait } from './motionfilm.js'

const { abs, max, min, sign } = Math,
  real = Number.isFinite

// The handles of the open tab, made when the tab opens
let grips = []
export const useGrips = (list) => (grips = list)

// A color between two others, from 0 to 1
const tone = (a, b, p) =>
  '#' +
  [1, 3, 5]
    .map((i) =>
      Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - p) + parseInt(b.slice(i, i + 2), 16) * p)
        .toString(16)
        .padStart(2, '0'),
    )
    .join('')

// The names of the lanes wait until everything else is drawn, so that no number that flies by hides one. `taken` is
// the box of the name of the lane that is drawn now, which a number must keep away from.
let labels = [],
  taken = []

// ── The shape of the paper ──────────────────────────────────────────────────
// The room that the lanes get, from top to bottom: the road with the car, and then the graphs. The top of the road
// lane has room for the arrows, and for the slip at the end of the film.
const lead = () => (narrow() ? 46 : 32),
  road = () => lead() + 52,
  between = 12
// The graphs share the time axis, with some room at the left for the numbers of the value axis
const across = (s) => [s.from - 0.11 * (s.to - s.from), s.to + 0.035 * (s.to - s.from)]
function lanesOf(s) {
  const { top, bottom } = margins,
    names = ['pos', 'vel', ...(s.accel ? ['acc'] : [])],
    high = (H - top - bottom - road() - between * names.length) / names.length,
    result = { road: [top, top + road()] }
  names.forEach((name, i) => {
    const start = top + road() + between + i * (high + between)
    result[name] = [start, start + high]
  })
  return { ...result, names }
}
// How many places of a curve lie in a box, in pixels? A label never lies on a line, and the axis is a line, too.
function crossings(f, x0, x1, y0, y1, axis = true, air = 8) {
  let n = axis && abs(view.sy(0) - (y0 + y1) / 2) < 6 + air ? 1 : 0
  for (let x = x0; x <= x1; x += 5) {
    const y = view.sy(f(view.ix(x)))
    if (real(y) && y > y0 - air && y < y1 + air) n++
  }
  return n
}
// One lane of a graph: its frame, its name and its numbers. The name takes the first corner that the curve leaves free.
function frame(s, f, range, name, color, last, under = false) {
  const { top, bottom, side } = margins
  sheet(across(s), range, { axes: false })
  const spine = view.sx(s.from),
    y = clamp(top + 3, view.sy(0), H - bottom - 3)
  axis([side - 14, y], [W - side + 10, y])
  axis([spine, top - 4], [spine, H - bottom + 4])
  const [kx, ky] = view.scale
  for (const [v, label] of ticks(spread(gap(ky), ky, 26), view.iy(H - bottom), view.iy(top)))
    if (v && view.sy(v) > top + 6 && view.sy(v) < H - bottom - 4)
      number(label, spine - 8, view.sy(v), 'right')
  if (last)
    for (const [t, label] of ticks(spread(gap(kx), kx, 34), s.from, s.to)) {
      line([view.sx(t), H - bottom], [view.sx(t), H - bottom + 4], '#aeadc4', 1.5)
      number(label, view.sx(t), H - bottom + 15)
    }
  if (last)
    text('t (s)', spine - 12, H - bottom + 15, { size: 12.5, weight: 560, color: gray, align: 'right' })
  ctx.font = '720 13px DM, Greek, sans-serif'
  const wide = ctx.measureText(name).width,
    spots = [
      [spine + 10, top + 8, 'left'],
      [spine + 10, H - bottom - 8, 'left'],
      [W - side, top + 8, 'right'],
      [W - side, H - bottom - 8, 'right'],
      // A graph that lies along the top or the bottom of its lane, with the axis there, leaves these two.
      [spine + 10, top + 24, 'left'],
      [spine + 10, H - bottom - 24, 'left'],
    ]
  // Numbers fall into a lane from the lane above it, so there the bottom is the calmer place for a name.
  if (under) for (const i of [0, 2, 4]) [spots[i], spots[i + 1]] = [spots[i + 1], spots[i]]
  // The spot that the curve comes into least often, the first if several are free.
  const hits = spots.map(([x, py, align]) =>
      crossings(f, align === 'left' ? x : x - wide, align === 'left' ? x + wide : x, py - 8, py + 8),
    ),
    [x, py, align] = spots[hits.indexOf(Math.min(...hits))]
  labels.push([name, x, py, { size: 13, weight: 720, color, align }])
  taken = [[align === 'left' ? x : x - wide, align === 'left' ? x + wide : x, py - 8, py + 8]]
}
// Is a box of a text clear of the name of the lane?
const apart = (x0, x1, y0, y1) =>
  taken.every(([a, b, c, d]) => x1 < a - 4 || x0 > b + 4 || y1 < c - 2 || y0 > d + 2)

// ── The car and its road ────────────────────────────────────────────────────
const wheel = (x, y, turn) => {
  disc([x, y], 4.4, ink)
  disc([x, y], 1.5, '#fff')
  line([x, y], [x + 3.6 * Math.cos(turn), y + 3.6 * Math.sin(turn)], '#fff', 1.3)
}
// The car is 38 px long, rounded, purple, with two wheels. They roll by exactly the way that the car goes: a wheel
// with the radius 4.4 turns by x ÷ 4.4.
function car(x, y) {
  for (const [dx, dy, w, h, r] of [
    [-19, -15, 38, 12, 4],
    [-10, -23, 20, 10, 4],
  ]) {
    ctx.beginPath()
    ctx.roundRect(x + dx, y + dy, w, h, r)
    ctx.fillStyle = purple
    ctx.fill()
  }
  ctx.beginPath()
  ctx.roundRect(x - 7, y - 21, 14, 6, 2)
  ctx.fillStyle = '#fffffff0'
  ctx.fill()
  wheel(x - 11, y - 2, x / 4.4)
  wheel(x + 11, y - 2, x / 4.4)
}
// An arrow whose length is the number: it grows out of its tail, and shrinks to a dot.
function vector(x, y, length, color, width, dash) {
  disc([x, y], width * 1.1, color)
  if (abs(length) < 1) return
  const tip = x + length,
    head = Math.min(9, abs(length) * 0.7),
    way = sign(length)
  line([x, y], [tip, y], color, width, { dash })
  path(
    [
      [tip - way * head, y - head * 0.55],
      [tip, y],
      [tip - way * head, y + head * 0.55],
    ],
    color,
    width,
  )
}
// A slip on a post, over the car
function flag(x, y, string, alpha) {
  fade(alpha, () => {
    line([x, y + 10], [x, y + 24], ink, 1.6)
    ctx.font = '700 15px DM, Greek, sans-serif'
    const wide = ctx.measureText(string).width + 18,
      left = clamp(8, x - wide / 2, W - wide - 8)
    ctx.beginPath()
    ctx.roundRect(left, y - 12, wide, 26, 8)
    ctx.fillStyle = '#fffffff5'
    ctx.fill()
    ctx.strokeStyle = ink
    ctx.lineWidth = 1.5
    ctx.stroke()
    ctx.fillStyle = ink
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(string, left + wide / 2, y + 1)
  })
}

function drawRoad(s, m, v, top, hush) {
  const [lo, hi] = m.span.pos,
    // The arrows have one scale for the whole drive, so that a longer arrow is a larger number. The road leaves room for them.
    reach = narrow() ? 38 : 64,
    pad = 19 + reach + 8,
    left = pad,
    right = W - pad,
    here = (position) => left + ((position - lo) / (hi - lo)) * (right - left),
    yw = top + lead() + 24,
    base = yw + 2.6
  // The road: a band with a dashed line, and numbers below it
  ctx.beginPath()
  ctx.roundRect(8, base, W - 16, 9, 4.5)
  ctx.fillStyle = '#e8e7f1'
  ctx.fill()
  line([16, base + 4.5], [W - 16, base + 4.5], '#fff', 1.4, { dash: [8, 8] })
  const scale = (right - left) / (hi - lo)
  for (const [x, label] of ticks(spread(gap(scale), scale, 34), lo, hi)) {
    line([here(x), base + 9], [here(x), base + 13], '#aeadc4', 1.5)
    number(label, here(x), base + 25)
  }
  text(narrow() ? 'm' : 'road (m)', 10, base + 25, { size: 12.5, weight: 560, color: gray, align: 'left' })
  const place = (time) => here(m.pos(time)),
    start = place(s.from),
    x = place(v.tau)
  // The start line, an ink flag: the displacement is measured from here.
  line([start, base + 4], [start, base - 27], ink, 2)
  path(
    [
      [start, base - 27],
      [start + 11, base - 23],
      [start, base - 19],
    ],
    ink,
    1.5,
    { fill: ink },
  )
  // Footprints: where the car was, at equal steps of time
  for (const { time, alpha } of prints(s, v.tau))
    fade(alpha, () => disc([place(time), base + 4.5], 2.8, '#a5a4be'))
  car(x, yw)
  // The arrows say what the car does at this moment: 4 px for every m/s, and for every m/s²
  const velocity = m.vel(v.tau),
    accel = m.acc(v.tau),
    [fast, quick] = [m.span.vel, m.span.acc].map((range) => max(1e-9, ...range.map(abs)))
  fade(hush, () => {
    if (real(velocity)) vector(x, yw - 36, clamp(-reach, (reach * velocity) / fast, reach), marks[0], 3)
    if (s.accel && real(accel))
      vector(x, yw - 50, clamp(-reach, (reach * accel) / quick, reach), marks[0], 2.2, [5, 4])
  })
  return { x, yw }
}

// ── What flies from lane to lane ────────────────────────────────────────────
// Every half second of the drive, the slope of the lane above becomes the height of a point in the lane below. The
// number leaves the tangent, falls, and lands as a small stamp on the curve that it draws. With the acceleration, the
// same happens one lane further, a quarter of a second later. Close to the start of the axis, a number would lie on the
// axis and on its numbers, so the first one waits until the car has come a tenth of the way.
const FLIGHT = 0.75
function flights(s, p, v) {
  if (!v.running) return []
  const list = []
  for (const { t0, t1 } of p.legs)
    for (let t = t0 + 0.25; t < t1 - 0.2; t += 0.5)
      for (const [kind, late] of [['vel', 0], ...(s.accel ? [['acc', 0.25]] : [])]) {
        const begin = t + late,
          prog = (v.t - begin) / FLIGHT,
          tau = clock(p, begin, s)
        if (begin < t1 - 0.2 && prog > 0 && tau > s.from + 0.1 * (s.to - s.from))
          list.push({ kind, tau, prog })
      }
  return list
}

// ── The legs of the drive, added up ─────────────────────────────────────────
const rise = 10,
  signed = (d) => (d < 0 ? '−' : '+') + small(abs(d), 3)
// The number of a leg stands in its piece of the area, where the piece is high enough. Otherwise it stands beside the
// piece, above or below, where no line is: the curve and the axis are lines, too. The middle of the leg is the first
// choice, and then the places closer to its ends. `n` tells how many lines are still in the way: on a phone with three
// lanes, a thin piece has no place, and its number is only in the slip at the end.
function legNumber(f, leg, spine) {
  const wide = textWidth(signed(leg.d), { size: 15 }) / 2
  let best = null
  // First with a good distance from every line, and then with a small one.
  for (const air of [8, 3])
    for (const i of [5, 4, 6, 3, 7, 2, 8, 1, 9]) {
      const time = leg.from + ((leg.to - leg.from) * i) / 10,
        y = f(time),
        // The first leg starts at the axis of values, which its number must not touch.
        x = max(view.sx(time), spine + 6 + wide),
        up = sign(y) || 1,
        away = 10 + air
      if (!real(y)) continue
      // In the piece, beside its curve, and on the other side of the axis
      for (const py of [view.sy(y / 2), view.sy(y) - away * up, view.sy(0) + away * up]) {
        if (py < margins.top + 10 || py > H - margins.bottom - 10) continue
        const n =
          crossings(f, x - wide, x + wide, py - 8, py + 8, true, air) +
          (apart(x - wide, x + wide, py - 8, py + 8) ? 0 : 5)
        if (!best || n < best.n) best = { n, spot: [x, py] }
        if (!n) return best
      }
    }
  return best
}

// The slip with the legs: first with their signs, which gives the displacement, then without, which gives the
// distance traveled. What changes goes out, and then its replacement comes in, so that two texts are never on top
// of each other. The numbers stay where they are, and change their color. The result is where the parts are, for the
// numbers that fly in.
function drawSlip(m, o, alpha) {
  const { legs } = m,
    few = legs.length <= 4,
    m0 = outro.morph,
    // What goes out fades and then shrinks, and what comes in grows and then fades in.
    [fadeOut, shrink, grow, fadeIn] = [0, 0.2, 0.4, 0.6].map((late) => ease(o, m0 + late, m0 + late + 0.2)),
    color = tone(words[2], words[1], fadeIn),
    sum = (f) => legs.reduce((all, { d }) => all + f(d), 0),
    result = (value) => small(abs(value) < 1e-9 ? 0 : value, 4) + ' m',
    arrive = (i) => ease(o, outro.fly + 0.15 * i + 0.55, outro.fly + 0.15 * i + 0.75),
    done = few
      ? ease(o, outro.fly + 0.15 * (legs.length - 1) + 0.75, outro.first)
      : ease(o, outro.fly, outro.fly + 0.4),
    parts = [],
    where = [],
    // A text that is replaced by another one
    change = (a, b, on = 1, tint = ink) => {
      parts.push(
        { text: a, color: tint, grow: 1 - shrink, on: on * (1 - fadeOut) },
        { text: b, color: tint, grow, on: on * fadeIn },
      )
    },
    // Two signs are equally wide, so one takes the place of the other and the numbers beside them stay where they are.
    // It does not wait for the words, so that the sum is never without its sign for long.
    swap = (a, b, on) => {
      const late = o >= m0 + 0.2
      parts.push({
        text: late ? b : a,
        color: ink,
        on: on * (late ? ease(o, m0 + 0.2, m0 + 0.4) : 1 - fadeOut),
      })
    }
  change('displacement = ', 'distance traveled = ')
  legs.forEach(({ d }, i) => {
    if (!few) return
    // Only a leg that goes backwards has a minus sign in front, and only before the signs have gone.
    if (!i) change(d < 0 ? '−' : '', '', arrive(0))
    else if (d < 0) swap(' − ', ' + ', arrive(i))
    else parts.push({ text: ' + ', color: ink, on: arrive(i) })
    where[i] = parts.length
    parts.push({ text: small(abs(d), 3), color, on: arrive(i) })
  })
  // One leg is the whole result.
  if (legs.length === 1 && few) parts.push({ text: ' m', color: ink, on: arrive(0) })
  else {
    parts.push({ text: ' = ', color: ink, on: done })
    change(result(sum((d) => d)), result(sum(abs)), done, color)
  }
  let spots = []
  // The slip rides a little higher than usual, so that the car under it has room.
  fade(alpha, () => {
    ctx.save()
    ctx.translate(0, -rise)
    spots = slip(parts).map(([x, y]) => [x, y - rise])
    ctx.restore()
  })
  return { where, spots }
}

// ── The picture ─────────────────────────────────────────────────────────────
export function drawMotion(s) {
  labels = []
  paint(s)
  for (const [name, x, y, look] of labels) text(name, x, y, look)
}
function paint(s) {
  const m = model(s),
    v = look(s),
    p = plan(s),
    where = lanesOf(s),
    views = {},
    list = flights(s, p, v),
    // The arrows and flags leave the top of the road for the slip at the end of the film.
    o = v.out,
    hush = o < 0 ? 1 : 1 - ease(o, 0, outro.clear) + ease(o, outro.away + 0.1, outro.end),
    stamp = o < 0 ? 1 : 1 - ease(o, 0, outro.clear),
    rest = (name) => [where[name][0], H - where[name][1]],
    // The flag and the ring of a stop come and go slowly, so that nothing is there in one picture and gone in the next.
    stay = v.stop < 0 ? 0 : ease(v.wait, 0, 0.35) * (1 - ease(v.wait, wait - 0.25, wait)),
    ring = (point) => fade(stay, () => disc(point, 13, null, ink, 2.2)),
    there = drawn() && !m.problem,
    numbers = []
  lane('road', ...rest('road'), () => {
    if (m.problem) return
    const { x, yw } = drawRoad(s, m, v, where.road[0], hush)
    if (v.stop >= 0)
      flag(x, yw - (s.accel ? 68 : 50), p.legs[v.stop].kind === 'corner' ? 'v jumps' : 'v = 0', stay * hush)
  })
  // The position
  lane('pos', ...rest('pos'), () => {
    frame(s, m.pos, m.span.pos, 'position s (m)', purple, where.names.length === 1)
    views.pos = view
    if (!drawn()) return
    if (m.problem) {
      if (s.typing === 'position') graph(m.f, purple, 3.6, { from: s.from })
      return
    }
    if (s.areas && there) {
      // What the car has gained since the start: the height of the dot above the line of the start
      const y0 = m.pos(s.from)
      line(at(s.from, y0), at(v.tau, y0), marks[2], 1.6, { dash: [4, 5] })
      line(at(v.tau, y0), at(v.tau, m.pos(v.tau)), marks[2], 4.5)
    }
    graph(m.pos, purple, 3.6, { from: s.from, to: v.reach })
    if (v.reach < s.to) graph(m.pos, '#cfc7ff', 2.4, { from: v.reach, to: s.to, dash: [3, 7], bare: true })
    const place = at(v.tau, m.pos(v.tau)),
      slope = m.vel(v.tau)
    if (s.tangent && real(slope)) {
      const turn = Math.atan2(slope * view.scale[1], view.scale[0]),
        [dx, dy] = [44 * Math.cos(turn), 44 * Math.sin(turn)]
      line([place[0] - dx, place[1] + dy], [place[0] + dx, place[1] - dy], marks[0], 3.4)
    }
    dot(place, purple)
    if (v.stop >= 0) ring(place)
    // How much the car has gained, on a slip beside the violet line, where no curve is in the way
    const gain = m.pos(v.tau) - m.pos(s.from),
      [px, py] = at(v.tau, m.pos(s.from) + gain / 2)
    if (s.areas && abs(gain) * view.scale[1] > 22) {
      const name = (gain > 0 ? '+' : '−') + small(abs(gain), 2) + ' m',
        wide = tagWidth(name)
      for (const [dx, align] of [
        [12, 'left'],
        [-12, 'right'],
      ]) {
        const [a, b] = align === 'left' ? [px + dx, px + dx + wide] : [px + dx - wide, px + dx]
        if (
          a > view.sx(s.from) &&
          b < W - 6 &&
          apart(a, b, py - 14, py + 14) &&
          !crossings(m.pos, a, b, py - 14, py + 14, false)
        )
          return tag(name, px + dx, py, words[2], align)
      }
    }
  })
  // The velocity, and the acceleration
  for (const name of where.names.slice(1)) {
    const velocity = name === 'vel',
      f = velocity ? m.vel : m.acc
    lane(name, ...rest(name), () => {
      frame(
        s,
        f,
        m.span[name],
        velocity ? 'velocity v (m/s)' : 'acceleration a (m/s²)',
        words[0],
        name === where.names.at(-1),
        true,
      )
      views[name] = view
      if (!drawn()) return
      if (m.problem) {
        if (velocity && s.typing === 'velocity') graph(m.f, marks[0], 3.4, { from: s.from })
        return
      }
      if (velocity && s.areas) fill(under(f, s.from, min(v.tau, v.reach)), { edge: marks[2] })
      graph(f, marks[0], 3.4, { from: s.from, to: v.reach })
      for (const { kind, tau, prog } of list)
        if (kind === name && prog >= 1 && real(f(tau))) fade(stamp, () => dot(at(tau, f(tau)), marks[0]))
      const value = f(v.tau),
        slope = m.acc(v.tau)
      // With the acceleration, the velocity has a tangent of its own: its slope is a.
      if (velocity && s.accel && s.tangent && real(value) && real(slope)) {
        const turn = Math.atan2(slope * view.scale[1], view.scale[0]),
          [dx, dy] = [34 * Math.cos(turn), 34 * Math.sin(turn)],
          [px, py] = at(v.tau, value)
        line([px - dx, py + dy], [px + dx, py - dy], marks[0], 3)
      }
      if (real(value)) {
        dot(at(v.tau, value), marks[0])
        if (velocity && v.stop >= 0) ring(at(v.tau, value))
      }
      if (!velocity) return
      // The number of every leg that is over, in its piece. It goes into the slip at the end of the film.
      m.legs.forEach((leg, i) => {
        const { spot, n } = legNumber(f, leg, view.sx(s.from)) ?? {
          n: 9,
          spot: [view.sx((leg.from + leg.to) / 2), view.sy(0)],
        }
        numbers[i] = spot
        if (!s.areas || v.tau < leg.to - 1e-9 || m.legs.length > 4) return
        const over = p.legs.find(({ b }) => b >= leg.to - 1e-9)?.t1 ?? 0,
          gone = o >= 0 ? 1 - ease(o, outro.fly + 0.15 * i, outro.fly + 0.15 * i + 0.1) : 1,
          came = v.running && o < 0 ? ease(v.t, over, over + 0.4) : 1
        if (n < 3)
          fade(gone * came, () => text(signed(leg.d), spot[0], spot[1], { size: 15, color: words[2] }))
      })
    })
  }
  // The unit of the time axis, left of its first number
  text('t (s)', views[where.names.at(-1)].sx(s.from) - 12, H - margins.bottom + 15, {
    size: 12.5,
    weight: 560,
    color: gray,
    align: 'right',
  })
  if (!there) return grips[0](null)
  const [top] = where.names,
    x = views.pos.sx(v.tau)
  line([x, where[top][0] + 2], [x, where[where.names.at(-1)][1] - 2], '#aeadc4', 1.4, { dash: [3, 6] })
  // The numbers that fall from one lane into the next. Only a film that really runs has numbers in the air: a stopped
  // picture has the stamps, and no number that stands still.
  for (const { kind, tau, prog } of playing() ? list : []) {
    const [above, below] = kind === 'vel' ? ['pos', 'vel'] : ['vel', 'acc'],
      value = (kind === 'vel' ? m.vel : m.acc)(tau)
    if (!real(value) || prog >= 1) continue
    const from = [views[above].sx(tau), views[above].sy((above === 'pos' ? m.pos : m.vel)(tau))],
      to = [views[below].sx(tau), views[below].sy(value)]
    fly(small(value, 2), from, to, prog, words[0])
  }
  // The handle of the time rides on the dot of the position
  grips[0](playing() ? null : [x, views.pos.sy(m.pos(v.tau))], 48)
  if (o < 0 || !m.legs.length) return
  const shown = ease(o, 0.1, outro.clear) * (1 - ease(o, outro.away, outro.away + 0.4)),
    { where: slots, spots } = drawSlip(m, o, shown)
  if (m.legs.length > 4) return
  m.legs.forEach((leg, i) => {
    const spot = spots[slots[i]]
    if (spot && numbers[i] && spot[0] === spot[0])
      fly(small(abs(leg.d), 3), numbers[i], spot, (o - outro.fly - 0.15 * i) / 0.7, words[2])
  })
}
