// The paper under every canvas lesson: dots that line up with the numbers, pens
// to draw with, and handles like the ones in Triangles.
export const ink = '#252342',
  purple = '#6546ed',
  gray = '#68697f'
// The first, second and third thing in a drawing. Text needs the darker shades.
export const marks = ['#fa873b', '#08b5a1', '#7757fa'],
  words = ['#bd4b06', '#007d6e', '#6343dc']

const clamp = (low, x, high) => Math.max(low, Math.min(high, x))
const calm = matchMedia('(prefers-reduced-motion: reduce)')

// The size of the paper, and how much of its edges the buttons and captions cover.
export let ctx, W, H, view, margins
let canvas, observer, redraw, paper, zoom, camera, last, next, held
let grid = true
// Numbers that wait to be written, and the spots that values and handles cover.
let numbers = [],
  covered = []

export function openPaper(element, draw) {
  closePaper()
  canvas = element
  ctx = canvas.getContext('2d')
  redraw = draw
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
    const [side, air] = W < 560 ? [22, 18] : [44, 30]
    const cover = (row) => canvas.parentElement.querySelector(row).offsetHeight / zoom + air
    margins = { side, top: cover('.draw-tools'), bottom: cover('.draw-bottom') }
    camera = null
    redraw()
  })
  observer.observe(canvas, exact ? { box: 'device-pixel-content-box' } : {})
}
// Every canvas pixel is one pixel of the screen, so lines and letters are sharp.
// A drawing that has to move fast can ask for fewer pixels.
export function sharpen(most = Infinity) {
  if (!canvas) return
  const { width, height, pixels } = paper
  const scale = Math.min(devicePixelRatio, 3, Math.sqrt(most / (width * height)))
  let size = [Math.round(width * scale), Math.round(height * scale)]
  // The browser knows the exact number, which can differ by one from the rounded one.
  if (pixels && Math.abs(pixels.inlineSize - size[0]) < 2) size = [pixels.inlineSize, pixels.blockSize]
  if (canvas.width !== size[0] || canvas.height !== size[1]) [canvas.width, canvas.height] = size
  ctx.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0)
}
export function closePaper() {
  observer?.disconnect()
  cancelAnimationFrame(next)
  canvas = ctx = camera = held = null
  W = H = 0
}
export function showGrid(on) {
  grid = on
  redraw?.()
}
export const gridShown = () => grid

export function clear() {
  ctx.clearRect(0, 0, W, H)
  numbers = []
  covered = []
}
export function setView(sx, sy, ix, iy) {
  view = { sx, sy, ix, iy }
}

// Fit a range of numbers between the tools and the captions, then draw the dots.
export function sheet([x0, x1], [y0, y1], { equal = false, axes = true, cell } = {}) {
  const { side, top, bottom } = margins
  const wide = W - 2 * side,
    high = H - top - bottom
  let kx = wide / (x1 - x0),
    ky = high / (y1 - y0)
  if (equal) kx = ky = Math.min(kx, ky)
  // The middle of the paper in numbers, and pixels per number.
  camera = glide([(x0 + x1) / 2, (y0 + y1) / 2, kx, ky])
  const [mx, my, sx, sy] = camera,
    cy = top + high / 2
  setView(
    (x) => W / 2 + (x - mx) * sx,
    (y) => cy - (y - my) * sy,
    (px) => mx + (px - W / 2) / sx,
    (py) => my - (py - cy) / sy,
  )
  clear()
  const x = cell ? cell(sx) : gap(sx),
    y = equal ? x : gap(sy)
  dots(x, y)
  if (axes)
    drawAxes(ticks(spread(x, sx), view.ix(0), view.ix(W)), ticks(spread(y, sy), view.iy(H), view.iy(0)))
}
// Glide to a new scale instead of jumping. Hold still while a handle is held.
function glide(goal) {
  if (!camera || calm.matches) return goal
  if (held) return camera
  const now = performance.now(),
    part = 1 - Math.exp(-Math.min(now - last || 16, 32) / 70)
  last = now
  const far = goal.some((v, i) => Math.abs(v - camera[i]) > (i < 2 ? 0.4 / goal[i + 2] : goal[i] * 0.001))
  if (!far) return goal
  cancelAnimationFrame(next)
  next = requestAnimationFrame(redraw)
  return camera.map((v, i) => v + (goal[i] - v) * part)
}
const round = (x) => [1, 2, 5, 10, 20, 50].map((k) => k * 10 ** Math.floor(Math.log10(x)))
// Dots sit on round numbers, about as far apart as in Triangles.
export const gap = (scale) => round(28 / scale).reduce((a, b) => (b * scale * a * scale < 28 * 28 ? b : a))
// Numbers need more room than dots, but every number belongs to a dot.
export function spread(dot, scale) {
  const step = round(dot * 1.001).find(
    (n) => n * scale > 45 && Math.abs(n / dot - Math.round(n / dot)) < 1e-6,
  )
  return dot >= 1 && step * scale > 130 ? 2 * dot : step
}
export function ticks(step, low, high) {
  const list = []
  for (let i = Math.ceil(low / step); i * step <= high; i++)
    list.push([i * step, String(+(i * step).toFixed(4)).replace('-', '−')])
  return list
}
export function dots(stepX, stepY) {
  if (!grid) return
  ctx.fillStyle = '#d3d3e3'
  for (let i = Math.ceil(view.ix(0) / stepX); view.sx(i * stepX) < W; i++)
    for (let j = Math.ceil(view.iy(H) / stepY); view.sy(j * stepY) > 0; j++) {
      ctx.beginPath()
      ctx.arc(view.sx(i * stepX), view.sy(j * stepY), 1.15, 0, 7)
      ctx.fill()
    }
}
export const axis = (from, to) => line(from, to, '#aeadc4', 1.5)
// A small gray number. It is written when the rest of the drawing is finished.
export const number = (label, x, y, align = 'center') => numbers.push([label, x, y, align])
// Numbers sit next to the axes, or at the edge when an axis is out of sight.
function drawAxes(xs, ys) {
  const { top, bottom } = margins
  const x = Math.round(view.sx(0)) + 0.5,
    y = Math.round(view.sy(0)) + 0.5
  axis([0, y], [W, y])
  axis([x, 0], [x, H])
  const row = clamp(top, y + 15, H - bottom + 12),
    column = clamp(30, x - 9, W - 10)
  for (const [v, label] of xs) if (v && view.sx(v) > 16 && view.sx(v) < W - 16) number(label, view.sx(v), row)
  for (const [v, label] of ys)
    if (v && view.sy(v) > top - 8 && view.sy(v) < H - bottom + 8) number(label, column, view.sy(v), 'right')
  if (row === y + 15 && column === x - 9) number('0', column, row, 'right')
}
// Numbers come last, on top of the curves. A value or a handle in the same spot
// replaces the number.
export function writeNumbers() {
  for (const [label, x, y, align] of numbers) {
    const middle = align === 'right' ? x - 8 : x
    if (!covered.some(([X, Y, wide, high]) => Math.abs(middle - X) < wide && Math.abs(y - Y) < high))
      text(label, x, y, { size: 12.5, weight: 560, color: gray, align })
  }
}

// Pens. Points are pairs of pixels. `at` turns numbers into pixels, and `corners`
// does so for a whole list: x, y, x, y and so on.
export const at = (x, y) => [view.sx(x), view.sy(y)]
export const corners = (...list) => list.flatMap((x, i) => (i % 2 ? [] : [at(x, list[i + 1])]))
export const line = (from, to, ...style) => path([from, to], ...style)
export function path(points, color, width = 2, { dash = [], fill, close = !!fill } = {}) {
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
  path(points, color, width, { dash })
}
export function disc([x, y], r, fill, stroke, width = 2.5) {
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
export function text(string, x, y, { color = ink, size = 17, weight = 720, align = 'center' } = {}) {
  ctx.font = weight + ' ' + size + 'px DM, sans-serif'
  ctx.textAlign = align
  ctx.textBaseline = 'middle'
  ctx.lineJoin = 'round'
  ctx.lineWidth = 4.5
  ctx.strokeStyle = '#ffffffe0'
  ctx.strokeText(string, x, y)
  ctx.fillStyle = color
  ctx.fillText(string, x, y)
}
// A value on its own slip of paper, which keeps it readable on top of lines.
export function tag(string, x, y, color, align = 'center') {
  const { top, bottom } = margins
  ctx.font = '700 15px DM, sans-serif'
  const w = ctx.measureText(string).width + 18
  x = clamp(8, x - w * { left: 0, center: 0.5, right: 1 }[align], W - w - 8)
  y = clamp(top - 12, y, H - bottom + 14)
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
}

// The part of a slider before its thumb is colored in.
export const fillTrack = (input) =>
  input.style.setProperty('--fill', (input.value - input.min) / (input.max - input.min))

// A handle is a real button, so it works with a mouse, a finger and arrow keys.
// `move` gets the numbers at its new place. The result puts it on the paper.
export function handle(label, color, move, step = 0.25) {
  const button = document.createElement('button')
  let place = [0, 0],
    grab = null
  button.type = 'button'
  button.className = 'grip'
  button.style.color = color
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
    redraw?.()
  }
  button.onkeydown = (e) => {
    const go = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key]
    if (!go) return
    e.preventDefault()
    const by = step * (e.shiftKey ? 4 : 1)
    move(view.ix(place[0]) + go[0] * by, view.iy(place[1]) + go[1] * by)
  }
  canvas.nextElementSibling.append(button)
  return (point, size = 48) => {
    button.hidden = !point
    if (!point) return
    place = point
    covered.push([...point, 24, 20])
    size = Math.max(48, size)
    button.style.width = button.style.height = size * zoom + 'px'
    // Where handles overlap, the smaller one lies on top.
    button.style.zIndex = Math.round(4800 / size)
    button.style.translate = `calc(${point[0] * zoom}px - 50%) calc(${point[1] * zoom}px - 50%)`
  }
}
