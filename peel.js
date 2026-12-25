// Sphere, Skin: the film "Peel the ball". Planes cut the skin of a ball into eight belts, every belt slides
// straight out onto the can around the ball and leaves the same number there, the can is cut open and its
// label rolls out flat, and the flat label turns into four flat discs.
// Everything here is a pure function of the state and of the film time, so the film can be dragged, stopped
// and drawn again at any moment: `scene` has the solids, `look` the camera and `draw` what JavaScript puts on
// top. At time 0 it is the first picture of the tab.
import {
  ease,
  mix,
  marks,
  words,
  clamp,
  fade,
  path,
  tag,
  disc,
  narrow,
  textWidth,
  tagWidth,
  W,
  H,
  margins,
} from './paper.js'
import { slip, fly, small } from './calculus.js'
import { zone, slant, skin as skinOf, label, written, unitsOf, exactly } from './ball.mjs'
import { flat, outline, triangles } from './flat.js'
import * as stage from './stage.js'
import * as S from './solids.mjs'

const { PI, sin, cos, sqrt, max, min, hypot, atan2 } = Math,
  TAU = 2 * PI

export const BELTS = 8
// The glass of the can is a little wider than the ball. The painter takes glass that lies on a solid for a part of
// it and leaves out its tint, so a can of exactly the radius of the ball would have a dark stripe at the equator.
export const WALL = 1.015
// The colors of the belts. The zone of the first picture is the dark one.
const LIGHT = S.LIGHT_VIOLET,
  VIOLET = S.VIOLET,
  DARK = '#5a3dd6',
  PALE = '#e4deff'
const blend = (a, b, p) => mix(S.rgb(a), S.rgb(b), clamp(0, p, 1))

// ── When things happen, in seconds ──────────────────────────────────────────
const at = {
  // The zone of the first picture dissolves, seven planes cut the skin into belts, the belts get two colors
  dissolve: [0.05, 0.7],
  cut: [0.55, 1.4],
  paint: [1.1, 1.7],
  height: [1.4, 2.0],
  planesGo: [2.0, 2.5],
  // The top belt is wide but short around, the middle one narrow but long around, and which has more skin?
  top: [2.5, 2.8],
  topOff: [3.4, 3.7],
  middle: [3.4, 3.7],
  both: [4.1, 4.4],
  lightsOff: [4.85, 5.15],
  // Belt after belt slides straight out. The top belt goes first. A number flies when its belt has landed.
  slide: 5.0,
  gap: 0.33,
  length: 0.78,
  flight: 0.5,
  // 8 · 2π = 16π, then the can is cut open along one line and its label rolls out
  tally: [8.75, 8.95],
  product: [9.0, 9.3],
  productOut: [12.0, 12.2],
  glass: [9.3, 9.8],
  cutLine: [9.4, 10.0],
  roll: [10.0, 12.1],
  tableOut: [11.0, 12.1],
  brackets: [12.1, 12.6],
  // The slip S = 2πr · 2r = 4πr² stays while the label is cut into triangles. Only the discs say S = 4 · πr².
  rectangle: [12.3, 12.6],
  rectangleOut: [17.0, 17.2],
  four: [17.2, 17.5],
  // Four triangles, which move apart, are cut into strips, stand up straight, and curl into discs
  split: [13.1, 13.6],
  apart: [13.6, 14.4],
  seams: [14.2, 14.6],
  center: [14.5, 15.3],
  curl: [15.3, 16.5],
  late: [15.9, 17.1],
  discs: [17.1, 17.5],
  // The camera comes closer when the arcs have drawn in: before that, they are as wide as the label was
  closer: [16.3, 17.5],
}
// The belt i is counted from the bottom (0) to the top (7), and the top one goes first
const slides = (i) => at.slide + at.gap * (BELTS - 1 - i),
  lands = (i) => slides(i) + at.length
// Where a film can stop and wait for a click on "One step"
export const stops = [2.55, 4.8, 9.3, 10.0, 12.6, 14.6, 15.3, 17.5]
export const end = 18
// How much the film has said about the skin at a moment: nothing (0), its area as a sum of belts (1), or the formula (2)
export const says = (t) => +(t >= at.product[1]) + +(t >= at.rectangle[1])

// ── The moment ──────────────────────────────────────────────────────────────
export function moment({ t }) {
  const e = (name) => ease(t, ...at[name]),
    cuts = at.cut[1] - at.cut[0] - 0.4
  return {
    t,
    zone: 1 - e('dissolve'),
    // The seven planes come one after the other, from the bottom up, and leave together.
    planes: Array.from(
      { length: BELTS - 1 },
      (_, p) =>
        ease(t, at.cut[0] + (cuts * p) / (BELTS - 2), at.cut[0] + 0.4 + (cuts * p) / (BELTS - 2)) *
        (1 - e('planesGo')),
    ),
    paint: e('paint'),
    height: e('height') - e('planesGo'),
    // How much a belt is in the light: the top belt, then the middle one, then both
    top: (e('top') - ease(t, ...at.topOff) + e('both')) * (1 - e('lightsOff')),
    middle: e('middle') * (1 - e('lightsOff')),
    tau: Array.from({ length: BELTS }, (_, i) => ease(t, slides(i), lands(i))),
    // The number of a belt that has landed flies to the slip.
    flight: Array.from({ length: BELTS }, (_, i) => (t - lands(i)) / at.flight),
    tally: 1 - e('tally'),
    product: e('product') - e('productOut'),
    glass: e('glass'),
    cutLine: e('cutLine'),
    roll: e('roll'),
    tableOut: e('tableOut'),
    brackets: e('brackets') - e('split'),
    rectangle: e('rectangle') - e('rectangleOut'),
    four: e('four'),
    split: e('split'),
    apart: e('apart'),
    seams: e('seams'),
    center: e('center'),
    curl: [e('curl'), e('late')],
    discs: e('discs'),
    // From here on the can has become its label
    wall: t >= at.glass[0],
    flat: t >= at.split[0],
  }
}

// The heights of the planes of the tab. A product of floats has noise (0.8 · 0.45 is 0.36000000000000004), and
// a height that carries it would no longer be a short decimal with an exact area.
export const heights = ({ r, lo, hi }) => [lo * r, hi * r].map((h) => +h.toFixed(9))
const cutsOf = (r) => Array.from({ length: BELTS - 1 }, (_, p) => -r + ((p + 1) * 2 * r) / BELTS)

// ── The solids ──────────────────────────────────────────────────────────────
export function scene(s) {
  const { r } = s,
    m = moment(s),
    [a, b] = heights(s),
    h = (2 * r) / BELTS,
    ring = (from, to, color, tau = 0, seam = 0.6, alpha = 1) =>
      S.ring({ radius: r, from, to, tau, axis: 'y', color, seam, alpha }),
    belts = m.t >= at.dissolve[1]
  // Until the zone has dissolved, the ball has the three pieces of the first picture. Then eight belts take over, in
  // the same color and without lines, so that nobody sees the change. After that, they get two colors and lines.
  // A belt that is in the light is dark, and the others are pale while one of them is.
  const ball = m.wall
    ? []
    : belts
      ? Array.from({ length: BELTS }, (_, i) => {
          const hot = max(i === 7 ? m.top : 0, i === 4 ? m.middle : 0),
            dim = max(m.top, m.middle) * (1 - hot),
            color = blend(blend(blend(LIGHT, i % 2 ? LIGHT : VIOLET, m.paint), PALE, 0.55 * dim), DARK, hot)
          return ring(-r + i * h, -r + (i + 1) * h, color, m.tau[i], 0.6 * m.paint)
        })
      : s.zone
        ? [
            ring(-r, a, LIGHT, 0, 0.6 * m.zone),
            ring(a, b, blend(LIGHT, DARK, m.zone), 0, 0.6 * m.zone),
            ring(b, r, LIGHT, 0, 0.6 * m.zone),
          ]
        : ring(-r, r, LIGHT, 0, 0)
  const pane = (value, share) =>
    S.pane({ plane: 'y', value, size: [1.4 * r, 1.4 * r], alpha: 0.18 * share, frameAlpha: 0.9 * share })
  return [
    m.tableOut < 1 ? table(r, m) : [],
    ball,
    // From the moment that the belts have landed, the wall of the can is the label: the same belts, cut open
    // at the front and rolled out behind the can. The sheet is a surface of its own, so no belt is lost.
    m.wall && !m.flat
      ? S.sheet({
          radius: r,
          kappa: (1 - m.roll) / r,
          from: -r,
          to: r,
          axis: 'y',
          at: [-r, 0],
          stripes: BELTS,
          colors: [VIOLET, LIGHT],
        })
      : [],
    // The belt of the same height on the wall of the can, where the label is: glass in the color of the zone
    s.zone && m.zone
      ? S.tube({
          axis: 'y',
          from: a,
          to: b,
          radius: WALL * r,
          color: S.rgb(DARK),
          alpha: 0.3 * m.zone,
          rim: 1.2 * m.zone,
        })
      : [],
    s.can && m.glass < 1
      ? S.tube({
          axis: 'y',
          from: -r,
          to: r,
          radius: WALL * r,
          alpha: 0.09 * (1 - m.glass),
          rim: 1.2 * (1 - m.glass),
        })
      : [],
    s.zone ? [pane(a, m.zone), pane(b, m.zone)] : [],
    cutsOf(r).map((value, p) => pane(value, m.planes[p])),
  ]
}
// The table grows under the label while it rolls out, and fades when the label stands up straight.
function table(r, m) {
  const reach = [1.55 + ((PI + 0.4) * stage.grow(r) - 1.55) * m.roll, 1.5],
    base = stage.table(r, { reach })
  return { ...base, alpha: base.alpha * (1 - m.tableOut), line: base.line * (1 - m.tableOut) }
}

// ── The camera ──────────────────────────────────────────────────────────────
const SIDE = () => (narrow() ? 10 : 24)
// The room for the picture: from under the slip at the top to the captions
const room = () => [margins.top + 52, H - margins.bottom - 6]
// How many pixels one unit of length has when something of this size has to fit the room, in the middle
const sized = (wide, high, extra = 0) => {
  const [top, bottom] = room()
  return min((W - 2 * SIDE() - extra) / wide, (bottom - top) / high)
}
// A slip of paper at the top needs room, so everything goes down a little and gets smaller. Later the camera
// turns to face the label and comes closer to it, and moves back to make room for the four discs.
export function look(s) {
  const m = moment(s),
    { r } = s,
    base = stage.view(s),
    home = S.project(base, [0, 0, 0]),
    turn = ease(m.t, ...at.roll),
    slim = ease(m.t, 0.1, 0.7),
    [top, bottom] = room(),
    unit = base.scale / s.zoom,
    // The room that the number of the height of the label needs at its left: its slip, and a little air
    tags = max(80, tagWidth(wording(s).high) + 20),
    // The label is 2πr long and 2r high with brackets around it, the four triangles stand in a column, and the
    // four discs fill a square
    onLabel = sized(TAU * r, 2 * r + 1.3 * r, tags + 24) / unit,
    onStack = sized(TAU * r + 0.5 * r, 4.4 * r) / unit,
    onDiscs = sized(4.4 * r, 4.6 * r) / unit,
    k = (1 - 0.12 * slim) * (1 - turn) + onLabel * turn,
    stack = k + (onStack - k) * m.apart,
    zoom = stack + (onDiscs - stack) * ease(m.t, ...at.closer)
  return {
    grid: 1 - ease(m.t, 0.1, 0.7),
    yaw: -stage.start.yaw * turn,
    pitch: -stage.start.pitch * turn,
    scale: zoom,
    // The label moves toward +x, away from the number of its height at the end with −x, until the brackets are gone
    shift: [(-(tags / 2) / (onLabel * unit)) * turn * (1 - m.split), 0, -r * turn],
    down: 62 * slim * (1 - turn) + ((top + bottom) / 2 - home.y) * turn,
  }
}

// ── What JavaScript draws on top ────────────────────────────────────────────
// How a number is written on the paper: four digits are plenty
const num = (x) =>
  Number.isInteger(x) ? String(x) : Math.abs(x) >= 100 ? small(+x.toPrecision(4), 4) : stage.tidy(x)

// A number with π that has no short exact text, such as 4489π/800, is easier to read as a rounded number.
export const brief = (q) => (q.exact && q.text.length > 8 ? { ...q, text: q.rounded, exact: false } : q)
// The numbers and words of the film, for this ball
function wording({ r, ball }) {
  const units = unitsOf(ball),
    // A belt is as high as any other, so its area needs no sum of heights.
    one = brief(written(zone(r, 0, (2 * r) / BELTS).area, stage.tidy)),
    all = written(skinOf(r), stage.tidy),
    // A decimal next to a number with π would not add up, so a rounded belt has a rounded sum.
    sure = one.exact && all.exact,
    wide = label(r),
    long = { of: 2 * r, exact: exactly(2 * r), value: wide.length },
    around = written(long, num),
    [length, area] = units ? [' ' + units.length, ' ' + units.area] : ['', '']
  return {
    belt: one.text,
    area,
    same: one.exact ? '=' : '≈',
    // 8 · 2π = 16π, or a rounded sum for a belt that has no short exact number
    sum: `8 · ${one.text} ${sure ? '=' : '≈'} ${sure ? all.text : all.rounded}${area}`,
    all: `${all.exact ? '=' : '≈'} ${all.text}${area}`,
    long: `2πr ${around.exact ? `= ${around.text} ≈` : '≈'} ${num(wide.length)}${length}`,
    // 2r is exact, but a length is written with four digits at most
    high: `2r ${+num(wide.height) === wide.height ? '=' : '≈'} ${num(wide.height)}${length}`,
    height: num((2 * r) / BELTS) + length,
    // The slant of the top belt and of the middle one, measured along the ball
    top: num(slant(r, r - (2 * r) / BELTS, r)) + length,
    middle: num(slant(r, 0, (2 * r) / BELTS)) + length,
  }
}
// The film says what it is doing in a few words, and before it starts, what the first picture shows. Where the
// paper is narrow, a shorter text is taken: a caption of two lines is higher, and the whole picture would move
// when the words change. Of every list of texts, the first one that fits is taken.
export function caption(s) {
  const { t } = s,
    w = wording(s),
    list = [
      // What the first picture shows depends on the layers: without the zone there is no zone to talk about.
      ...(s.zone
        ? [[0, 'The zone and its belt on the can have the same area', 'Zone and belt: the same area']]
        : [[0, s.can ? 'A ball fits its can exactly' : 'The skin of a ball']]),
      [
        1e-6,
        'Seven planes cut the skin into eight belts of equal height',
        'Seven planes cut it into eight belts',
      ],
      [at.top[0], 'The top belt is wide, but short around'],
      [at.middle[0], 'The middle belt is narrow, but long around'],
      [at.both[0], 'Which of the two has more skin?'],
      [at.slide, 'Slide each belt straight out onto the can'],
      [
        lands(7),
        `A belt on the can has the area 2πr · h ${w.same} ${w.belt}${w.area}`,
        `A belt on the can: 2πr · h ${w.same} ${w.belt}${w.area}`,
      ],
      // The answer to the question of the film
      [
        lands(4),
        'The top belt and the middle belt have the same skin',
        'Top belt and middle belt: the same skin',
      ],
      [at.tally[0], `All the skin is on the can: ${w.sum}`, `On the can: ${w.sum}`],
      [at.cutLine[0], 'Cut the can open along one line'],
      [at.roll[0] + 0.2, 'Roll the label out flat: nothing stretches'],
      [at.rectangle[0], 'A rectangle, 2πr long and 2r high'],
      [at.split[0], 'Cut it into four right triangles'],
      [at.seams[0], 'Cut each triangle into thin strips'],
      [at.center[0], 'Center every strip, and each triangle stands up straight', 'Center every strip'],
      [
        at.curl[0],
        'A strip d from the tip is 2πd long: it curls into a ring',
        'A strip d from the tip is 2πd long: a ring',
      ],
      [at.discs[0], 'Four discs as wide as the ball: S = 4 · πr²'],
    ],
    [, ...texts] = list.findLast(([from]) => t >= from),
    // The box around the words, and next to them "Drag to turn" before the film
    room = (W || Infinity) - 75 - (t ? 0 : 90)
  return texts.find((text) => textWidth(text, { size: 13, weight: 620 }) <= room) ?? texts.at(-1)
}

// The calculation on the slip at the top, which becomes another one now and then. The first one is the tally of the
// belts, and its spots are where the numbers of the belts fly to.
function slips(m, w) {
  // A number that is long, such as 6.4·10⁷, is not written eight times: the slip shows the last four.
  const window = w.belt.length > 3 ? 4 : BELTS,
    came = (j) => (j < BELTS ? ease(m.flight[BELTS - 1 - j], -0.001, 0.3) : 0),
    gone = (j) => (j < BELTS ? ease(m.flight[BELTS - 1 - j], -0.001, 0.12) : 0),
    tally = [{ text: 'S = ' }, { text: '… + ', grow: came(window), on: came(window) }]
  // The belt j, counted from the top, has its number and a plus. Every part is there at all times, so that a
  // number always finds its place by the number of its part: 2 + 2j.
  for (let j = 0; j < BELTS; j++) {
    const grow = came(j) * (1 - came(j + window))
    tally.push(
      // A number that makes room for the next one has gone before the room is gone.
      { text: w.belt, color: words[2], grow, on: +(m.flight[BELTS - 1 - j] >= 1) * (1 - gone(j + window)) },
      // After the last number there is no plus, and nothing more to come.
      j < BELTS - 1
        ? { text: ' + ', grow, on: ease(m.flight[BELTS - 1 - j], 0.9, 1) * (1 - gone(j + window)) }
        : { text: ' + ', grow: 0, on: 0 },
    )
  }
  tally.push(
    came(0)
      ? { text: '…', grow: 1 - came(BELTS - 1), on: 1 - came(BELTS - 1) }
      : { text: '?', color: words[2] },
  )
  let spots
  for (const [alpha, parts, here] of [
    [m.tally * ease(m.t, 0.45, 0.8), tally, true],
    [m.product, [{ text: 'S = ' }, { text: w.sum, color: words[2] }]],
    [m.rectangle, [{ text: 'S = 2πr · 2r = 4πr² ' }, { text: w.all, color: words[2] }]],
    [m.four, [{ text: 'S = 4 · πr² ' }, { text: w.all, color: words[2] }]],
  ])
    fade(alpha, () => {
      const found = slip(parts)
      if (here) spots = found
    })
  return spots
}

// A bracket of the paper: a line with two ticks, and its number on a slip of its own. `side` is where the slip goes.
function bracket(from, to, color, ink, string, side = [0, 0]) {
  const [dx, dy] = [to[0] - from[0], to[1] - from[1]],
    long = hypot(dx, dy) || 1,
    [nx, ny] = [(-dy / long) * 7, (dx / long) * 7]
  path([from, to], color, 2.4)
  for (const [x, y] of [from, to])
    path(
      [
        [x - nx, y - ny],
        [x + nx, y + ny],
      ],
      color,
      2.4,
    )
  tag(
    string,
    (from[0] + to[0]) / 2 + side[0],
    (from[1] + to[1]) / 2 + side[1],
    ink,
    side[0] > 0 ? 'left' : side[0] < 0 ? 'right' : 'center',
  )
}
// The direction to the right on the paper, as a place on the world: the edge of the can that the eye sees
// at its right, and the point on the can that is closest to the eye
const turned = () => {
  const [x, , z] = stage.eye(),
    yaw = atan2(x, z)
  return { right: [cos(yaw), -sin(yaw)], front: [sin(yaw), cos(yaw)] }
}

export function draw(s) {
  const m = moment(s)
  if (!m.t) return
  const { r } = s,
    w = wording(s),
    h = (2 * r) / BELTS,
    { right, front } = turned(),
    spots = slips(m, w)
  // The height of a belt, here the one above the equator, while the planes are there
  fade(m.height, () => {
    const [y0, y1] = [0, h],
      side = (y) => {
        const [x, py] = stage.spot([r * right[0], y, r * right[1]])
        return [x + 20, py]
      }
    bracket(side(y0), side(y1), marks[0], words[0], w.height, [16, 0])
  })
  // Which belt has more skin? The width along the ball, and the length around it
  for (const [i, weight, string] of [
    [7, m.top, w.top],
    [4, m.middle, w.middle],
  ])
    fade(weight, () => compare(s, i, string))
  // A belt that has landed sends its number to the slip, to the place that is kept for it
  if (spots)
    for (let i = 0; i < BELTS; i++) {
      const y = -r + (i + 0.5) * h,
        from = stage.spot([r * front[0], y, r * front[1]]),
        j = BELTS - 1 - i
      fade(ease(m.tau[i], 0.6, 1), () => fly(w.belt, from, spots[2 + 2 * j], m.flight[i], words[2]))
    }
  if (m.cutLine > 0 && m.roll < 0.02) cutOpen(r, m)
  // The flat label first, so that its brackets lie on top of it
  if (m.flat) finale(r, m)
  fade(m.brackets, () => rectangle(r, w))
}
// The cut along the front of the can, from the top to the bottom
function cutOpen(r, m) {
  const points = Array.from({ length: 25 }, (_, k) => [0, r - (2 * r * m.cutLine * k) / 24, r])
  for (const [color, width] of [
    ['#ffffffe0', 5.5],
    [marks[1], 2.6],
  ])
    stage.trace(points, () => stage.facing([0, 0, 1]), color, width)
}
// The label is a place in the plane behind the can, in units of r
const plane =
  (r) =>
  ([x, y]) =>
    stage.spot([x * r, y * r, -r])
// The brackets of the flat label: 2πr long and 2r high
function rectangle(r, w) {
  const place = plane(r),
    [[left, top], [right]] = [place([-PI, 1]), place([PI, 1])],
    bottom = place([-PI, -1])[1],
    // The end of the label with its height is where the world has its left, whichever side of the paper that is
    side = left < right ? 1 : -1
  bracket([left, top - 24], [right, top - 24], marks[1], words[1], w.long)
  bracket([left - 14 * side, top], [left - 14 * side, bottom], marks[0], words[0], w.high, [-8 * side, 0])
}
// Four triangles, thin strips, four discs
function finale(r, m) {
  const place = plane(r)
  // A visitor who has turned the view around sees the outside of the label, and the painter shows it dark.
  flat(place, { apart: m.apart, center: m.center, curl: m.curl, seams: m.seams, outside: stage.eye()[2] < 0 })
  // The cuts: the middle line, and a diagonal in each half
  const cuts = [
    [[-PI, 0], [PI, 0], ease(m.split, 0, 0.5)],
    [[-PI, 0], [PI, 1], ease(m.split, 0.4, 1)],
    [[-PI, -1], [PI, 0], ease(m.split, 0.4, 1)],
  ]
  if (!m.apart) for (const [a, b, p] of cuts) if (p > 0) path([a, mix(a, b, p)].map(place), '#ffffffee', 2.2)
  if (m.apart > 0)
    fade(1 - m.seams, () => {
      for (const tri of triangles) path(outline(tri, m.apart).map(place), '#ffffffee', 2.2, { close: true })
    })
  // The radius of every disc is r, as long as the radius of the ball
  fade(m.discs, () =>
    triangles.forEach(({ disc: [x, y] }, k) => {
      const [from, to] = [place([x, y]), place([x + 1, y])]
      path([from, to], marks[0], 2.6)
      disc(from, 3.5, marks[0])
      if (!k) tag('r', (from[0] + to[0]) / 2, from[1] - 20, words[0])
    }),
  )
}

// The belt i: its width along the ball, with a number, on the left edge of the ball where the arc is seen from the
// side and keeps its length, and the circle around the ball in the middle of the belt
function compare(s, i, string) {
  const { r } = s,
    h = (2 * r) / BELTS,
    [y0, y1] = [-r + i * h, -r + (i + 1) * h],
    y = (y0 + y1) / 2,
    around = sqrt(r * r - y * y),
    [lx, lz] = turned().right.map((c) => -c),
    // A meridian a little outside the ball
    arc = Array.from({ length: 17 }, (_, k) => {
      const f = Math.asin(y0 / r) + ((Math.asin(y1 / r) - Math.asin(y0 / r)) * k) / 16
      return [1.07 * r * cos(f) * lx, 1.07 * r * sin(f), 1.07 * r * cos(f) * lz]
    })
  stage.trace(
    Array.from({ length: 73 }, (_, k) => [around * sin((k * TAU) / 72), y, around * cos((k * TAU) / 72)]),
    (p) => !stage.behind(p, [0, 0, 0], r),
    marks[1],
    2.6,
  )
  stage.trace(arc, () => true, marks[1], 3)
  // A tick across the arc at both ends
  const [a, b, c, d] = [arc[0], arc[1], arc[15], arc[16]].map(stage.spot)
  for (const [[x0, y0], [x1, y1]] of [
    [a, b],
    [d, c],
  ]) {
    const long = hypot(x1 - x0, y1 - y0) || 1,
      [nx, ny] = [((y1 - y0) / long) * 6, ((x0 - x1) / long) * 6]
    path(
      [
        [x0 - nx, y0 - ny],
        [x0 + nx, y0 + ny],
      ],
      marks[1],
      2.4,
    )
  }
  const [mx, my] = stage.spot(arc[8])
  tag(string, mx - 14, my, words[1], 'right')
}
