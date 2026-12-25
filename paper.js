// The paper under every canvas lesson: dots that line up with the numbers, pens
// to draw with, and handles like the ones in Triangles.
import { superscript } from './functions.mjs'

export const ink = '#211f3c',
  purple = '#6146ed',
  gray = '#68697f'
// The first, second and third thing in a drawing. Text needs the darker shades, and
// surfaces the pale ones.
export const marks = ['#fa873b', '#08b5a1', '#7757fa'],
  words = ['#bd4b06', '#007d6e', '#6343dc'],
  tints = ['#ffe9da', '#d6f3ef', '#e4defff2']

export const clamp = (low, x, high) => Math.max(low, Math.min(high, x))
// How far along a movement is between two moments, eased at both ends. A movement without
// any time is over at once.
export const ease = (t, from, to) => {
  const s = to > from ? clamp(0, (t - from) / (to - from), 1) : +(t >= to)
  return s * s * (3 - 2 * s)
}
// Between two places, or between two lists of numbers
export const mix = (a, b, p) => a.map((v, i) => v + (b[i] - v) * p)
// The end of a color that says how much of it there is
export const hex = (share) =>
  Math.round(clamp(0, share, 1) * 255)
    .toString(16)
    .padStart(2, '0')
// True for visitors who asked their computer for less movement.
export const calm = matchMedia('(prefers-reduced-motion: reduce)')

// The pen, the size of the paper, how to turn numbers into pixels and back, and
// how much of the edges the buttons and captions cover.
export let ctx, W, H, view, margins
let canvas, observer, redraw, paper, zoom, camera, last, next, moving, held
let grid = true
// The views of the lanes, when a sheet has several
let lanes = {}
// Numbers that wait to be written, and what they must not touch: the spots that
// values and handles cover, and the curves.
let numbers = [],
  titles = [],
  covered = [],
  curves = [],
  // The lines that a lesson has drawn on top of the axes, if it asked to `guard` its numbers
  strokes = [],
  guarding = false

// The function that draws the open lesson.
export const onDraw = (draw) => (redraw = draw)
export const repaint = () => redraw()
export function openPaper(element) {
  closePaper()
  canvas = element
  ctx = canvas.getContext('2d')
  const exact = 'devicePixelContentBoxSize' in ResizeObserverEntry.prototype
  observer = new ResizeObserver(([entry]) => {
    const { width, height } = entry.contentRect
    if (!width || !height) return
    paper = { width, height, pixels: exact && entry.devicePixelContentBoxSize[0] }
    // On large paper, letters and lines grow along with the drawing.
    zoom = clamp(1, Math.min(width / 800, height / 620), 1.8)
    W = width / zoom
    H = height / zoom
    sharpen()
    canvas.parentElement.style.setProperty('--zoom', zoom)
    camera = null
    lanes = {}
    redraw()
  })
  observer.observe(canvas, exact ? { box: 'device-pixel-content-box' } : {})
}
// Every canvas pixel is one pixel of the screen, so lines and letters are sharp.
// A drawing that has to move fast can ask for fewer pixels.
export function sharpen(most = Infinity) {
  // Before the first drawing there is no paper yet.
  if (!W) return
  const { width, height, pixels } = paper
  const scale = Math.min(devicePixelRatio, 3, Math.sqrt(most / (width * height)))
  let size = [Math.round(width * scale), Math.round(height * scale)]
  // The browser knows the exact number, which can differ by one from the rounded one.
  if (pixels && Math.abs(pixels.inlineSize - size[0]) < 2) size = [pixels.inlineSize, pixels.blockSize]
  if (canvas.width !== size[0] || canvas.height !== size[1]) [canvas.width, canvas.height] = size
  ctx.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0)
}
// A phone has less room around the drawing.
export const narrow = () => W < 560
// The buttons and captions get higher when their text wraps or their font arrives.
export function measure() {
  const [side, air] = narrow() ? [22, 18] : [44, 30]
  const cover = (row) => canvas.parentElement.querySelector(row).offsetHeight / zoom + air
  margins = { side, top: cover('.draw-tools'), bottom: cover('.draw-bottom') }
}
export function closePaper() {
  observer?.disconnect()
  cancelAnimationFrame(next)
  halt()
  canvas = ctx = camera = held = null
  lanes = {}
  W = H = 0
}
export function showGrid(on) {
  grid = on
  redraw()
}
export const gridShown = () => grid

// Run one movement at a time. `step` gets the milliseconds since the last picture
// and stops the movement by returning true.
export const halt = () => cancelAnimationFrame(moving)
export function move(step) {
  halt()
  let before = performance.now()
  const go = (now) => {
    const passed = Math.max(0, now - before)
    before = now
    moving = requestAnimationFrame(go)
    if (step(passed)) halt()
  }
  moving = requestAnimationFrame(go)
}

// Take a new sheet. This happens before every drawing.
export function clear() {
  ctx.clearRect(0, 0, W, H)
  numbers = []
  titles = []
  covered = []
  curves = []
  strokes = []
  guarding = false
}
// From here on, the lines, dots and texts of this picture keep the numbers of the axes away. A lesson
// asks for that after its axes, when it has many dashes and boxes that the numbers could lie on.
export const guard = () => (guarding = true)
export function setView(sx, sy, ix, iy) {
  // How many pixels one unit has. For heights such as 10¹⁷¹ one unit is nothing, so all of the paper measures it.
  view = { sx, sy, ix, iy, scale: [W / (ix(W) - ix(0)), H / (iy(0) - iy(H))] }
}

// Several drawings below each other on one sheet. Each one has its own axes and its own view,
// and nothing leaves its strip. `view` stays the one of the last lane.
export function lane(name, top, bottom, draw) {
  const all = [margins, camera, last]
  ;[camera, last] = lanes[name] ?? []
  margins = { side: margins.side, top, bottom }
  ctx.save()
  ctx.beginPath()
  ctx.rect(0, top - 24, W, H - top - bottom + 40)
  ctx.clip()
  draw()
  ctx.restore()
  lanes[name] = [camera, last]
  ;[margins, camera, last] = all
}

// Fit a range of numbers between the tools and the captions, then draw the dots. A film moves
// the view by itself, so it does not glide. The axes can `end` earlier, so that something else has
// room on the right.
export function sheet(
  [x0, x1],
  [y0, y1],
  {
    equal = false,
    axes = true,
    names,
    cell,
    room = margins,
    film = false,
    end = W,
    big = false,
    edges = false,
  } = {},
) {
  const { side, top, bottom } = room
  const wide = end - 2 * side,
    high = H - top - bottom
  let kx = wide / (x1 - x0),
    ky = high / (y1 - y0)
  if (equal) kx = ky = Math.min(kx, ky)
  // The middle of the paper in numbers, and pixels per number.
  const goal = [(x0 + x1) / 2, (y0 + y1) / 2, kx, ky]
  camera = film ? goal : glide(goal)
  const [mx, my, sx, sy] = camera,
    cy = top + high / 2
  setView(
    (x) => end / 2 + (x - mx) * sx,
    (y) => cy - (y - my) * sy,
    (px) => mx + (px - end / 2) / sx,
    (py) => my - (py - cy) / sy,
  )
  const x = cell ? cell(sx) : gap(sx),
    y = equal ? x : gap(sy)
  dots(x, y)
  if (!axes) return
  const across = (room) => ticks(spread(x, sx, room), view.ix(0), view.ix(end), big),
    list = across()
  // Long numbers such as −0.001 need more room beside each other.
  ctx.font = small
  const long = Math.max(0, ...list.map(([, label]) => ctx.measureText(label).width))
  drawAxes(
    long > 33 ? across(long + 12) : list,
    ticks(spread(y, sy), view.iy(H), view.iy(0), big),
    names,
    end,
    edges,
    room,
  )
}
// Glide to a new scale instead of jumping. Hold still while a handle is held.
function glide(goal) {
  if (!camera || calm.matches) return goal
  if (held) return camera
  const now = performance.now(),
    part = 1 - Math.exp(-Math.min(now - last || 16, 32) / 70)
  last = now
  const near = goal.every((v, i) => Math.abs(v - camera[i]) <= (i < 2 ? 0.4 / goal[i + 2] : goal[i] * 0.001))
  if (near) return goal
  cancelAnimationFrame(next)
  next = requestAnimationFrame(redraw)
  // Like coming closer to a picture: the scale changes by a factor, and one place stands still. So
  // the way from x² to e^(8x) is not longer than any other one.
  const [x, y] = [0, 1].map((i) => {
    const [middle, scale] = [camera[i], camera[i + 2]],
      factor = goal[i + 2] / scale,
      way = Math.abs(factor - 1) < 1e-3 ? part : (factor ** -part - 1) / (1 / factor - 1)
    return [middle + (goal[i] - middle) * way, scale * factor ** part]
  })
  return [x[0], y[0], x[1], y[1]]
}
const round = (x) => [1, 2, 5, 10, 20, 50].map((k) => k * 10 ** Math.floor(Math.log10(x)))
// Dots sit on round numbers, about 28 pixels apart as in Triangles.
export function gap(scale) {
  const off = (step) => Math.abs(Math.log((step * scale) / 28))
  return round(28 / scale).reduce((a, b) => (off(b) < off(a) ? b : a))
}
// Numbers need more room than dots, but every number belongs to a dot.
export function spread(dot, scale, room = 45) {
  const step = round(dot * 1.001).find(
    (n) => n * scale > room && Math.abs(n / dot - Math.round(n / dot)) < 1e-6,
  )
  return dot >= 1 && step * scale > 130 && 2 * dot * scale > room ? 2 * dot : step
}
// The first whole step from there on. Too far out, a computer cannot count in steps any more.
const first = (low, step) => {
  const i = Math.ceil(low / step)
  return Number.isSafeInteger(i) ? i : Infinity
}
// `big` is for axes that go very far out: 1,000 with a comma, and a power of ten from a million on.
export function ticks(step, low, high, big = false) {
  const list = [],
    digits = Math.max(4, Math.ceil(-Math.log10(step)))
  for (let i = first(low, step); i * step <= high; i++) {
    // Far out, the product of a whole number and a step has noise in its last digits.
    const n = Math.abs(i * step) < 1e15 ? +(i * step).toFixed(digits) : +(i * step).toPrecision(12)
    list.push([i * step, big && Math.abs(n) >= 1e3 ? grouped(n) : tidy(n)])
  }
  return list
}
// 10,000 and 2,500 for numbers below a million, and 10⁶ or 2.5·10⁹ above. The sign is a real minus.
export function grouped(n) {
  if (Math.abs(n) < 1e6)
    return String(n)
      .replace(/^-?\d+/, (whole) => whole.replace(/\B(?=(\d{3})+$)/g, ','))
      .replace('-', '−')
  const [head, power] = (+n.toPrecision(6)).toExponential().split('e')
  return (
    (n < 0 ? '−' : '') +
    (Math.abs(+head) === 1 ? '' : head.replace('-', '') + '·') +
    '10' +
    superscript(+power)
  )
}
// Numbers of an axis: −3 with a real minus sign, and 2·10³¹ for what JavaScript writes as 2e+31
const tidy = (n) =>
  String(n)
    .replace(/^(-?)(.+)e\+?(.+)$/, (_, sign, head, power) =>
      [sign, head === '1' ? '' : head + '·', '10', superscript(+power)].join(''),
    )
    .replace('-', '−')
export function dots(stepX, stepY) {
  if (!grid) return
  ctx.beginPath()
  for (let i = first(view.ix(0), stepX); view.sx(i * stepX) < W; i++)
    for (let j = first(view.iy(H), stepY); view.sy(j * stepY) > 0; j++) {
      const [x, y] = at(i * stepX, j * stepY)
      ctx.moveTo(x + 1.15, y)
      ctx.arc(x, y, 1.15, 0, 7)
    }
  ctx.fillStyle = '#d3d3e3'
  ctx.fill()
}
export const axis = (from, to) => line(from, to, '#aeadc4', 1.5)
const small = '560 12.5px DM, Greek, sans-serif'
// A small gray number. It is written when the rest of the drawing is finished.
// `other` is a second place for it, if the first one is taken.
export const number = (label, x, y, align = 'center', other) => numbers.push([label, x, y, align, other])
// Numbers sit next to the axes, or at the edge when an axis is out of sight. With names,
// the axes end in arrows.
function drawAxes(xs, ys, names, end, edges, { top, bottom }) {
  const x = Math.round(view.sx(0)) + 0.5,
    y = Math.round(view.sy(0)) + 0.5
  if (names) {
    const [right, up] = [end - 14, top - (narrow() ? 2 : 18)],
      // When an axis is out of sight, its letter stays at the edge with the numbers.
      across = [right - 6, y < top ? top + 21 : Math.min(y, H - bottom - 3) - 19],
      along = [clamp(18, x + 19, end - 18), up + 5]
    arrow([0, y], [right, y])
    arrow([x, H], [x, up])
    // Below its axis, the letter x has another place in case a curve runs through the first one.
    titles.push([names[0], ...across, y < top ? 0 : 38], [names[1], ...along, 0])
    // The numbers of the y-axis are on its left, or right of its letter when the axis is out of sight.
    covered.push([across[0], across[1] + 19, 26, 24], [along[0] + (x < 0 ? 22 : -19), along[1], 24, 20])
  } else {
    axis([0, y], [end, y])
    axis([x, 0], [x, H])
  }
  // Long numbers need more room at the left edge.
  ctx.font = small
  const wide = Math.max(24, ...ys.map(([, label]) => ctx.measureText(label).width)),
    row = clamp(top, y + 15, H - bottom + (narrow() ? 2 : 12)),
    column = clamp(wide + 6, x - 9, end - 10)
  for (const [v, label] of xs)
    if (v && view.sx(v) > 16 && view.sx(v) < end - 16) number(label, view.sx(v), row)
  for (const [v, label] of ys)
    if (v && view.sy(v) > top - 8 && view.sy(v) < H - bottom + 8)
      // Next to a steep curve, the numbers of the y-axis can stand at the edge of the paper.
      number(label, column, view.sy(v), 'right', edges ? wide + 6 : undefined)
  if (row === y + 15 && column === x - 9) number('0', column, row, 'right')
}
// Keep numbers and spare values away from a place that a lesson has drawn on by itself.
export const cover = (x, y, wide, high) => covered.push([x, y, wide, high])
// Does a line touch the box around (x, y) that is `wide` and `high` on both sides of it? Its corners
// must lie on both sides of the line, and the line must not pass beside the box.
function touches(points, x, y, wide, high) {
  const [left, right, top, bottom] = [x - wide, x + wide, y - high, y + high]
  return points.some(([px, py], i) => {
    const [qx, qy] = points[i - 1] ?? [px, py]
    if (Math.max(px, qx) < left || Math.min(px, qx) > right) return false
    if (Math.max(py, qy) < top || Math.min(py, qy) > bottom) return false
    const sides = [
      [left, top],
      [right, top],
      [left, bottom],
      [right, bottom],
    ].map(([cx, cy]) => Math.sign((px - qx) * (cy - qy) - (py - qy) * (cx - qx)))
    return !(sides.every((n) => n > 0) || sides.every((n) => n < 0))
  })
}
// The names of the axes come last, so that no curve hides them, and then the numbers. Where a
// value, a handle, a curve, a line or another number is in the way, the number is left out. A long
// number has to be clear along its whole length.
export function writeNumbers() {
  guarding = false
  const crossed = (x, y, wide, high) =>
      curves.some((points) =>
        points.some(([px, py], i) => {
          const [, before] = points[i - 1] ?? [px, py]
          return Math.abs(px - x) < wide && Math.min(py, before) < y + high && Math.max(py, before) > y - high
        }),
      ),
    struck = (x, y, wide, high) => strokes.some((points) => touches(points, x, y, wide, high))
  for (const [name, x, y, down] of titles) {
    const moved = down && crossed(x, y, 8, 9) && !crossed(x, y + down, 8, 9)
    text(name, x, y + (moved ? down : 0), { size: 20, weight: 800 })
  }
  ctx.font = small
  for (const [label, first, y, align, other] of numbers) {
    const wide = ctx.measureText(label).width / 2,
      room = Math.max(13, wide + 5)
    for (const x of [first, other]) {
      if (x === undefined || (x !== first && Math.abs(x - first) < 3 * room)) continue
      const middle = align === 'right' ? x - Math.max(8, wide) : x
      if (
        crossed(middle, y, room, 9) ||
        struck(middle, y, wide + 3, 8) ||
        covered.some(
          ([X, Y, w, high]) => Math.abs(middle - X) < w + Math.max(0, wide - 8) && Math.abs(y - Y) < high,
        )
      )
        continue
      text(label, x, y, { size: 12.5, weight: 560, color: gray, align })
      covered.push([middle, y, Math.max(17, wide + 6), 12])
      break
    }
  }
}
// Something that comes in or goes out smoothly: it is drawn with a part of its strength.
export function fade(alpha, draw) {
  if (alpha <= 0) return
  ctx.save()
  ctx.globalAlpha *= Math.min(1, alpha)
  draw()
  ctx.restore()
}

// Pens. Points are pairs of pixels. `at` turns numbers into pixels, and `corners`
// does so for a whole list: x, y, x, y and so on.
export const at = (x, y) => [view.sx(x), view.sy(y)]
export const corners = (...list) => list.flatMap((x, i) => (i % 2 ? [] : [at(x, list[i + 1])]))
export const line = (from, to, ...style) => path([from, to], ...style)
export function arrow(from, to, color = '#9a99b3', width = 1.8) {
  const turn = Math.atan2(to[1] - from[1], to[0] - from[0]),
    barb = (by) => [to[0] - 10 * Math.cos(turn + by), to[1] - 10 * Math.sin(turn + by)]
  line(from, to, color, width)
  path([barb(0.45), to, barb(-0.45)], color, width)
}
export function path(points, color, width = 2, { dash = [], fill, close = !!fill } = {}) {
  if (guarding && color) strokes.push(close ? [...points, points[0]] : points)
  ctx.beginPath()
  points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)))
  if (close) ctx.closePath()
  if (fill) {
    ctx.fillStyle = fill
    ctx.fill()
  }
  if (!color) return
  ctx.strokeStyle = color
  ctx.lineWidth = width
  ctx.lineJoin = ctx.lineCap = 'round'
  ctx.setLineDash(dash)
  ctx.stroke()
  ctx.setLineDash([])
}
export function curve(f, from, to, color, width = 3.5, dash) {
  const points = []
  for (let px = view.sx(from); px < view.sx(to); px += 2) points.push([px, view.sy(f(view.ix(px)))])
  points.push(at(to, f(to)))
  curves.push(points)
  path(points, color, width, { dash })
}
// A curve that can have several parts. A closed one has no ends.
export function shape(chains, color, width = 3.5) {
  ctx.beginPath()
  for (const { points, closed } of chains) {
    curves.push(points)
    points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)))
    if (closed) ctx.closePath()
  }
  ctx.strokeStyle = color
  ctx.lineWidth = width
  ctx.lineJoin = ctx.lineCap = 'round'
  ctx.stroke()
}
// All points with a·x + b·y = d. The result is the part of the line on the paper.
export function straight([a, b, d], color, width = 3.5, style) {
  const [u, v] = [a / view.scale[0], b / view.scale[1]],
    size = Math.hypot(u, v)
  if (size < 1e-9) return null
  // The place on the line that is closest to the middle of the paper, and the way to go.
  const [cx, cy] = [view.ix(W / 2), view.iy(H / 2)],
    off = (d - a * cx - b * cy) / size,
    middle = [W / 2 + (off * u) / size, H / 2 - (off * v) / size],
    [dx, dy] = [v / size, u / size],
    reach = W + H,
    points = []
  for (let way = -reach; way <= reach; way += 4) {
    const [x, y] = [middle[0] + dx * way, middle[1] + dy * way]
    if (x > -8 && x < W + 8 && y > -8 && y < H + 8) points.push([x, y])
  }
  if (points.length < 2) return null
  if (color) {
    curves.push(points)
    path([points[0], points.at(-1)], color, width, style)
  }
  return [points[0], points.at(-1)]
}
export function disc([x, y], r, fill, stroke, width = 2.5) {
  if (guarding) covered.push([x, y, r + 6, r + 6])
  ctx.beginPath()
  ctx.arc(x, y, r, 0, 7)
  if (fill) {
    ctx.fillStyle = fill
    ctx.fill()
  }
  if (stroke) {
    ctx.strokeStyle = stroke
    ctx.lineWidth = width
    ctx.stroke()
  }
}
// A plain dot marks a result. Only handles have a halo, and only they move.
export const dot = (point, color) => disc(point, 6, color, '#fff', 2.5)
// How wide a text is, with the letters of `text`
export function textWidth(string, { size = 17, weight = 720 } = {}) {
  ctx.font = weight + ' ' + size + 'px DM, Greek, sans-serif'
  return ctx.measureText(string).width
}
export function text(string, x, y, { color = ink, size = 17, weight = 720, align = 'center' } = {}) {
  const wide = textWidth(string, { size, weight }) / 2
  if (guarding) covered.push([x + wide * { left: 1, center: 0, right: -1 }[align], y, wide + 4, size / 2 + 2])
  ctx.textAlign = align
  ctx.textBaseline = 'middle'
  ctx.lineJoin = 'round'
  ctx.lineWidth = 4.5
  ctx.strokeStyle = '#ffffffe0'
  ctx.strokeText(string, x, y)
  ctx.fillStyle = color
  ctx.fillText(string, x, y)
}
// Is there still nothing at this place that a text must not touch?
export const free = (x, y, wide, high) =>
  !covered.some(([X, Y, w, h]) => Math.abs(x - X) < w + wide && Math.abs(y - Y) < h + high)
// A value on its own slip of paper, which keeps it readable on top of lines. A
// `spare` value is left out when it would cover another one or a handle. The result
// tells whether it is there.
export function tagWidth(string) {
  ctx.font = '700 15px DM, Greek, sans-serif'
  return ctx.measureText(string).width + 18
}
export function tag(string, x, y, color, align = 'center', spare = false) {
  const { top, bottom } = margins,
    w = tagWidth(string),
    // Close to the buttons and captions, the drawing fades out.
    air = narrow() ? 0 : 12
  x = clamp(8, x - w * { left: 0, center: 0.5, right: 1 }[align], W - w - 8)
  y = clamp(top - air, y, H - bottom + 2 + air)
  if (
    spare &&
    !(free(x + w / 2, y, w / 2 - 12, 6) && !strokes.some((line) => touches(line, x + w / 2, y, w / 2, 14)))
  )
    return false
  covered.push([x + w / 2, y, w / 2 + 14, 22])
  ctx.beginPath()
  ctx.roundRect(x, y - 14, w, 28, 8)
  ctx.fillStyle = '#fffffff2'
  ctx.fill()
  ctx.strokeStyle = '#e1e0ee'
  ctx.lineWidth = 1
  ctx.stroke()
  ctx.fillStyle = color
  ctx.textAlign = 'left'
  ctx.textBaseline = 'middle'
  ctx.fillText(string, x + 9, y + 1)
  return true
}

// The part of a slider before its thumb is colored in.
export const fillTrack = (input) =>
  input.style.setProperty('--fill', (input.value - input.min) / (input.max - input.min))

// True while a handle or a piece is in the visitor's hand
export const holding = () => !!held

// Things to drag are real buttons, so they work with a mouse, a finger and arrow
// keys. `move` gets the numbers at the new place, and `drop` runs when the visitor
// lets go. The result tells the button where it is now.
function drag(button, label, move, step, drop) {
  let place = [0, 0],
    grab = null
  button.type = 'button'
  // The first drawing shows it.
  button.hidden = true
  button.setAttribute('aria-label', label)
  button.onpointerdown = (e) => {
    if (e.button || !e.isPrimary) return
    button.setPointerCapture(e.pointerId)
    grab = [e.clientX - place[0] * zoom, e.clientY - place[1] * zoom]
    held = button
  }
  button.onpointermove = (e) => {
    if (grab) move(view.ix((e.clientX - grab[0]) / zoom), view.iy((e.clientY - grab[1]) / zoom))
  }
  button.onlostpointercapture = () => {
    grab = held = null
    drop?.()
    redraw()
  }
  button.onkeydown = (e) => {
    const go = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key]
    if (!go) return
    e.preventDefault()
    // A step can be different for the two directions.
    const [across, up = across] = [step.call ? step() : step].flat().map((n) => n * (e.shiftKey ? 4 : 1))
    move(view.ix(place[0]) + go[0] * across, view.iy(place[1]) + go[1] * up)
  }
  button.onkeyup = (e) => {
    if (!drop || grab || !e.key.startsWith('Arrow')) return
    drop()
    redraw()
  }
  canvas.nextElementSibling.append(button)
  return (point) => {
    button.hidden = !point
    if (point) place = point
    return point
  }
}
// A round handle in the color of the point that it moves.
export function handle(label, color, move, step = 0.25) {
  const button = document.createElement('button'),
    put = drag(button, label, move, step)
  button.className = 'grip'
  button.style.color = color
  // In a film, a handle can fade into a plain dot, so that nothing changes in a single step.
  const show = (point, size = 48, alpha = 1) => {
    if (!put(alpha > 0 && point)) return
    button.style.opacity = alpha < 1 ? alpha : ''
    covered.push([...point, 24, 20])
    size = Math.max(48, size)
    button.style.width = button.style.height = size * zoom + 'px'
    // Where handles overlap, the smaller one lies on top.
    button.style.zIndex = Math.round(4800 / size)
    button.style.translate = `calc(${point[0] * zoom}px - 50%) calc(${point[1] * zoom}px - 50%)`
  }
  return Object.assign(show, { button })
}
// A piece of paper with straight edges. The canvas shows it. The button lies on top,
// has the same shape and feels the hand.
export function piece(label, move, step, drop) {
  const button = document.createElement('button'),
    put = drag(button, label, move, step, drop)
  button.className = 'piece'
  button.onfocus = button.onblur = () => redraw()
  const show = (point, outline, level) => {
    if (!put(point)) return
    const [xs, ys] = [0, 1].map((i) => outline.map((p) => p[i])),
      [left, top] = [Math.min(...xs), Math.min(...ys)],
      px = (n) => (n * zoom).toFixed(2) + 'px'
    Object.assign(button.style, {
      width: px(Math.max(...xs) - left),
      height: px(Math.max(...ys) - top),
      translate: px(left) + ' ' + px(top),
      clipPath: `polygon(${outline.map(([x, y]) => px(x - left) + ' ' + px(y - top)).join()})`,
      zIndex: level,
    })
  }
  return Object.assign(show, { button })
}
