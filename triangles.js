import {
  U,
  add,
  sub,
  mul,
  length,
  lerp,
  mid,
  direction,
  polar,
  rotate,
  corners,
  degrees,
  base,
  medians,
  centroid,
  drawable,
  cut,
  swing,
} from './geometry.mjs'
import { proofCode } from './triangle-python.js'

const $ = (selector) => document.querySelector(selector)
const board = $('#paper'),
  figure = $('#figure')
const handles = [...document.querySelectorAll('.handle')]
const presets = [
  [
    [92, 305],
    [508, 305],
    [245, 47],
  ],
  [
    [108, 300],
    [492, 300],
    [108, 50],
  ],
  [
    [150, 307],
    [450, 307],
    [300, 307 - 150 * Math.sqrt(3)],
  ],
  [
    [80, 295],
    [520, 295],
    [300, 55],
  ],
  [
    [65, 260],
    [535, 260],
    [216, 105],
  ],
]
const PI = Math.PI,
  purple = '#6546ed',
  ink = '#252342'
const colors = ['#fa873b', '#08b5a1', '#7757fa']
const textColors = ['#cf5509', '#008979', '#6343dc']
const name = (i) => 'ABC'[i]
const f = (x) => Number(x.toFixed(2))
const clamp = (a, x, b) => Math.max(a, Math.min(b, x))
const slide = (t, a, b) => {
  const s = clamp(0, (t - a) / (b - a), 1)
  return s * s * (3 - 2 * s)
}
const hop = (p, a, r) => add(p, polar(a, r))
const safe = ([x, y], margin = 19) => [clamp(margin, x, 600 - margin), clamp(14, y, 346)]
const line = (a, b, color = purple, w = 2, dash = '') =>
  '<line x1="' +
  a[0] +
  '" y1="' +
  a[1] +
  '" x2="' +
  b[0] +
  '" y2="' +
  b[1] +
  '" stroke="' +
  color +
  '" stroke-width="' +
  w +
  '" stroke-dasharray="' +
  dash +
  '"/>'
const polygon = (p, fill = 'url(#wash)', stroke = purple, w = 3) =>
  '<polygon points="' +
  p.join(' ') +
  '" fill="' +
  fill +
  '" stroke="' +
  stroke +
  '" stroke-width="' +
  w +
  '" stroke-linejoin="round"/>'
const point = (p, r, c, stroke = '#fff') =>
  '<circle cx="' +
  p[0] +
  '" cy="' +
  p[1] +
  '" r="' +
  r +
  '" fill="' +
  c +
  '" stroke="' +
  stroke +
  '" stroke-width="2.5"/>'
const label = (p, s, c = ink, n = 19, weight = 720) =>
  '<text x="' +
  p[0] +
  '" y="' +
  p[1] +
  '" text-anchor="middle" dominant-baseline="central" fill="' +
  c +
  '" font-size="' +
  n +
  '" font-weight="' +
  weight +
  '">' +
  s +
  '</text>'
const fade = (alpha, content) => '<g opacity="' + alpha + '">' + content + '</g>'
const arc = (p, r, a, b) => 'M' + hop(p, a, r) + ' A' + [r, r, 0, 0, 1, ...hop(p, b, r)].join(' ')
const wedge = (p, r, a, angle, i) =>
  '<path d="' +
  arc(p, r, a, a + angle) +
  ' L' +
  p +
  ' Z" fill="' +
  colors[i] +
  '" fill-opacity=".24"/><path d="' +
  arc(p, r, a, a + angle) +
  '" fill="none" stroke="' +
  colors[i] +
  '" stroke-width="3.5"/>'
const labelBox = (p, s, c = ink) => '<g class="outlined">' + label(safe(p, 34), s, c, 16) + '</g>'
const gauge = (c, d) => {
  let start = -PI
  const pieces = c
    .map(({ angle }, i) => {
      const gap = Math.min(0.014, angle * 0.14),
        end = start + angle
      const path = arc([130, 124], 106, start + gap, end - gap)
      start = end
      return '<path d="' + path + '" fill="none" stroke="' + colors[i] + '" stroke-width="19"/>'
    })
    .join('')
  return (
    '<svg viewBox="0 0 260 136" class="gauge" aria-label="Three angles form 180 degrees">' +
    pieces +
    line([12, 124], [248, 124], '#acaac2', 1.6, '4 4') +
    label([132, 87], '180°', ink, 44, 800) +
    '</svg>' +
    '<div class="angle-equation">' +
    d
      .map((v, i) => '<div style="--t:' + textColors[i] + '"><span>∠' + name(i) + '</span>' + v + '°</div>')
      .join('<b>+</b>') +
    '</div>'
  )
}
const terms = (arr) =>
  '<div class="measures">' +
  arr.map(([title, value]) => '<div><span>' + title + '</span><b>' + value + '</b></div>').join('') +
  '</div>'
let vertices = structuredClone(presets[0]),
  lesson = 0,
  t = 0,
  raf = null,
  playing = false,
  drag = null,
  draft = null,
  task = 0
const tasks = [
  [
    'Can you make a right triangle?',
    'Line up C vertically with A and B horizontally with A. Corners snap into place.',
    (v) => corners(v).some(({ angle }) => Math.abs(angle - PI / 2) < 1e-7),
  ],
  [
    'Can you make all three angles equal?',
    'Start with the isosceles preset. Move the top corner until all three labels read 60°.',
    (v, d) => d.every((x) => x === 60),
  ],
  [
    'Can you get an angle bigger than 120°?',
    'Move one corner closer to the midpoint of the opposite side.',
    (v, d) => Math.max(...d) > 120,
  ],
  [
    'Can you make an area of 30 square units?',
    'Start with the right triangle preset. Move B along the bottom edge until the area reaches 30.',
    (v, d, m) => Math.abs((m.b * m.h) / (2 * U * U) - 30) < 0.05,
  ],
  [
    'Can you move G onto the orange target?',
    'Move one corner toward the center of the board. G will move a third as far.',
    (v) => length(sub(centroid(v), [300, 180])) < 6,
  ],
]
function challenge(m, d) {
  const ok = tasks[task][2](vertices, d, m) && !draft
  $('.mission').classList.toggle('solved', ok)
  $('#mission-label').textContent = ok ? 'You got it!' : 'Try it yourself'
  $('#task').textContent = ok
    ? [
        'A right angle measures 90°.',
        'All three angles round to 60°.',
        'That’s a very wide obtuse angle!',
        'Your area rounds to 30.0 square units.',
        'G is on the target!',
      ][task]
    : tasks[task][0]
  $('#hint').textContent = tasks[task][1]
}
function type(m, c) {
  const largest = Math.max(...c.map((v) => (v.angle * 180) / PI))
  const sides = vertices.map((p, i) => length(sub(p, vertices[(i + 1) % 3])))
  const same = sides.map((a, i) => Math.abs(a - sides[(i + 1) % 3]) < 0.005)
  const type = same.every(Boolean) ? 'Equilateral' : same.some(Boolean) ? 'Isosceles' : 'Scalene'
  return type + ' · ' + (Math.abs(largest - 90) < 0.00001 ? 'Right' : largest > 90 ? 'Obtuse' : 'Acute')
}
function angleScene(c, d) {
  // A half-turn about the midpoint of AC carries A to C and AB to a
  // parallel through C. The same construction at B completes the straight angle.
  const [a, b, apex] = vertices,
    axis = direction(sub(b, a))
  const zoom = slide(t, 0.01, 0.23),
    motion = slide(t, 0.23, 0.83)
  const rays = [hop(apex, axis, 139), hop(apex, axis, -139)]
  const extent = [...vertices, ...rays, add(apex, [0, 105]), add(apex, [0, -105])]
  const bounds = [0, 1].map((i) => [
    Math.min(...extent.map((p) => p[i])),
    Math.max(...extent.map((p) => p[i])),
  ])
  const center = bounds.map(([x, y]) => (x + y) / 2)
  const scale = Math.min(1, 500 / (bounds[0][1] - bounds[0][0]), 270 / (bounds[1][1] - bounds[1][0]))
  const fit = (p) => lerp(p, add([300, 180], mul(sub(p, center), scale)), zoom)
  const C = fit(apex)
  let scene = polygon(vertices.map(fit))
  scene += fade(
    zoom,
    line(hop(C, axis, -159), hop(C, axis, 159), ink, 2.25, '7 4') + line(fit(a), fit(b), ink, 2.5),
  )
  c.forEach(({ point: p, start, angle, limit }, i) => {
    const r = Math.min(49, 0.21 * limit, 35 + 10 / angle)
    const focus = i === 2 ? C : lerp(fit(p), C, motion)
    const turn = start + (i === 2 ? 0 : (i === 0 ? 1 : -1) * PI * motion)
    if (i !== 2) scene += fade(motion * 0.5, wedge(fit(p), r * scale, start, angle, i))
    const radius = r + motion * (Math.max(27, Math.min(72, c[2].limit * scale * 0.6)) - r)
    scene += wedge(focus, radius, turn, angle, i)
    const q = hop(focus, turn + angle / 2, radius + 26)
    if ((limit > 100 && angle > 0.32 && angle < 2.73) || (motion > 0.96 && angle > 0.32)) {
      scene += label(safe(q, 29), d[i] + '°', textColors[i], 20, 790)
    }
  })
  const normal = axis + ((Math.sin(c[2].bisector - axis) > 0 ? -1 : 1) * PI) / 2
  if (t > 0.82)
    scene += fade(slide(t, 0.82, 0.98), label(safe(hop(C, normal, 35), 36), '180°', ink, 28, 800))
  return scene
}
// Turn the longest side until it is horizontal, then spin both smaller pieces
// about the side midpoints. Each rotation is exactly a half-turn.
function areaScene(m) {
  const { a, z, c, b, h, d, foot, axis, left, right, k } = m
  const turn = slide(t, 0.04, 0.33),
    slice = slide(t, 0.31, 0.47),
    spin = slide(t, 0.51, 0.91)
  const scale = Math.min(1, 453 / b, 242 / h, 517 / (b + h * 0.54))
  const center = mid(a, z),
    target = [300, 180 + (scale * h) / 2]
  // Fit the entire moving drawing, even when the base initially points up.
  const turned = (p) =>
    add(
      lerp(center, target, turn),
      mul(rotate(sub(p, center), [0, 0], -direction(axis) * turn), 1 + (scale - 1) * turn),
    )
  const fit = Math.max(
    1,
    ...[a, z, c].map(turned).map(([x, y]) => Math.max(Math.abs(x - 300) / 272, Math.abs(y - 180) / 149)),
  )
  const orient = (p) => lerp([300, 180], turned(p), 1 / fit)
  const [A, B, C, F] = [a, z, c, foot].map(orient)
  const H = sub(C, F),
    along = sub(B, A)
  const n = mul(H, 1 / length(H)),
    ax = mul(along, 1 / length(along))
  const pieces = cut(A, B, C, F)
  const TA = add(A, H),
    TB = add(B, H)
  let output = fade(
    slice,
    polygon([A, B, TB, TA], '#f4f1ff', 'none') +
      '<g stroke-dasharray="6 6">' +
      polygon([A, B, TB, TA], 'none', '#9a91c9', 2) +
      '</g>',
  )
  if (slice < 1) output += polygon([A, B, C])
  if (slice) {
    output += fade(
      slice,
      polygon(pieces.body, '#d9d1ff', purple, 2.7) +
        polygon(swing(pieces.left, -PI * spin), '#ffcf98', '#ec8436', 2.5) +
        polygon(swing(pieces.right, PI * spin), '#a0ebdf', '#079e8e', 2.5) +
        point(pieces.left[0], 5, '#ee8139') +
        point(pieces.right[0], 5, '#009b89'),
    )
  }
  output += fade(
    1 - spin,
    line(C, F, '#098e83', 2.5, '6 5') +
      polygon(
        [
          F,
          add(F, mul(ax, d > b / 2 ? -11 : 11)),
          add(add(F, mul(ax, d > b / 2 ? -11 : 11)), mul(n, 11)),
          add(F, mul(n, 11)),
        ],
        'none',
        '#098e83',
        1.6,
      ) +
      labelBox(add(mid(C, F), mul(ax, d > b / 2 ? -36 : 36)), 'h = ' + f(h / U), '#008779'),
  )
  output += labelBox(add(mid(A, B), mul(n, -24)), 'b = ' + f(b / U), purple)
  if (spin > 0.7)
    output += fade(
      slide(spin, 0.7, 1),
      labelBox(add(mid(TA, TB), mul(n, 23)), 'Full height = ' + f(h / U), '#756e96') +
        labelBox(
          add(B, mul(H, 0.25)).map((v, i) => (i ? v : v + 38)),
          'h / 2',
          '#008779',
        ) +
        labelBox(add(mid(A, B), mul(H, 0.25)), f((b * h) / (2 * U * U)) + ' units²', ink),
    )
  if (t > 0)
    output += fade(1 - slice, [A, B, C].map((v, i) => point(v, 7, colors[[left, right, k][i]])).join(''))
  return output
}
function balanceScene() {
  const g = centroid(vertices),
    mids = medians(vertices)
  let out = polygon(vertices)
  if (task === 4 && t === 0) out += point([300, 180], 8, 'none', '#cc5c00')
  mids.forEach((p, i) => {
    const q = t === 0 ? 1 : slide(t, i * 0.24, i * 0.24 + 0.21)
    out += fade(
      Math.min(1, q * 5),
      line(vertices[i], lerp(vertices[i], p, q), textColors[i], 2.5, '7 4') + point(p, 5.6, textColors[i]),
    )
  })
  if (t > 0.78) {
    const a = vertices[0],
      m = mids[0]
    out += fade(
      slide(t, 0.78, 0.94),
      line(a, g, colors[0], 5) +
        line(g, m, ink, 4) +
        point(mid(a, g), 4, colors[0]) +
        labelBox(add(mid(a, g), [-10, -20]), '2 parts', textColors[0]) +
        labelBox(add(mid(m, g), [10, -18]), '1 part'),
    )
  }
  out += fade(
    t ? slide(t, 0.59, 0.8) : 1,
    point(g, 15, '#25234222', 'none') + point(g, 8, ink) + labelBox(add(g, [17, 16]), 'G'),
  )
  return out
}
function describe(m, c, d) {
  const formula = $('#result')
  const { left, right, k, b, h } = m
  const s = name(left) + name(right),
    g = centroid(vertices)
  let info
  if (lesson === 0) {
    formula.innerHTML = gauge(c, d)
    info =
      t === 0
        ? 'The three interior angles of any triangle always add up to <strong>180°</strong>, a straight line.'
        : t < 0.24
          ? 'Draw a line through C parallel to AB. See how the two dark lines run in the same direction?'
          : t < 0.82
            ? 'Slide copies of angles A and B to C. Turn each a half turn so it lies between the new line and the triangle.'
            : 'Parallel lines give equal alternate angles. All three corners fit on one straight line, making <strong>180°</strong>.'
  } else if (lesson === 1) {
    formula.innerHTML =
      '<div class="formula">A = <span>½</span> × b × h</div>' +
      terms([
        ['Base ' + s, f(b / U)],
        ['Height', f(h / U)],
      ]) +
      '<div class="area-total">Area <strong>' +
      f((b * h) / (2 * U * U)) +
      ' units²</strong></div>'
    info =
      t === 0
        ? 'Use the longest side as the base. The height runs from ' +
          name(k) +
          ' to ' +
          s +
          ' at <strong>90°</strong>. Can you turn this triangle into a rectangle?'
        : t < 0.32
          ? 'Turn the drawing until the base is level. The dashed height stays perpendicular to it.'
          : t < 0.53
            ? 'Cut halfway up, parallel to the base. Split the top along the height to get two right triangles.'
            : t < 0.91
              ? 'Turn each small triangle 180° about its colored dot. Its top corner lands on a base corner.'
              : 'The same pieces fill a rectangle of width <strong>b</strong> and height <strong>h / 2</strong>. That’s half the area of the full dashed rectangle.'
  } else {
    formula.innerHTML =
      '<div class="formula">2 <span>∶</span> 1</div><div class="proportion"><i></i><i></i><i></i></div>' +
      '<div class="ratio-key"><span>Corner to G</span><span>G to midpoint</span></div>' +
      '<div class="area-total">G <strong>(' +
      f(g[0] / U) +
      ', ' +
      f((360 - g[1]) / U) +
      ')</strong></div>'
    info =
      t === 0
        ? 'Join each corner to the midpoint of the opposite side. The three <strong>medians</strong> meet at G, where a flat, uniform triangle balances.'
        : t < 0.24
          ? 'Find the halfway point of BC. Connect it to A to draw the first median.'
          : t < 0.48
            ? 'Now connect B to the middle of AC. Notice where the two lines cross.'
            : t < 0.78
              ? 'Draw the third median from C. It passes through exactly the same point, G.'
              : 'G is the average of the three corners. Go <strong>⅔ of the way</strong> from any corner to its opposite midpoint and you reach that same average.'
  }
  $('#explanation').innerHTML = info
}
function controls() {
  $('#animate').classList.toggle('playing', playing)
  $('#animate span').textContent = playing
    ? 'Pause'
    : t >= 1
      ? 'Replay proof'
      : t > 0
        ? 'Continue'
        : 'Play proof'
  $('.timeline').hidden = !(playing || t > 0)
  $('#time').value = Math.round(t * 1000)
  $('#animate').disabled = !!draft
  $('#triangle-python').disabled = !!draft
  $('#create-shape span').textContent = draft ? 'Cancel' : 'Draw triangle'
  board.classList.toggle('placing', !!draft)
}
function paint() {
  controls()
  const c = corners(vertices),
    d = degrees(vertices),
    m = base(vertices)
  describe(m, c, d)
  challenge(m, d)
  if (draft) {
    handles.forEach((el) => (el.style.display = 'none'))
    figure.innerHTML =
      (draft.length === 2 ? line(...draft) : '') +
      draft.map((p, i) => point(p, 9, colors[i]) + label(add(p, [0, -23]), name(i))).join('')
    $('#kind').textContent = 'Corner ' + (draft.length + 1) + ' of 3'
    $('#action-tip').textContent = 'Place ' + name(draft.length) + ' on the board'
    $('#result').innerHTML = '<div class="formula">' + (draft.length + 1) + ' <span>/</span> 3</div>'
    $('#explanation').textContent =
      'Choose three corners on the board. Leave some space between them to see the shape clearly.'
    return
  }
  $('#kind').textContent = type(m, c)
  $('#action-tip').textContent =
    lesson === 0 ? 'Angles rounded to 1°' : lesson === 1 ? '1 grid space = ½ unit' : 'G = centroid'
  if ((t > 0 || !$('#show-grid').matches('[aria-pressed=true]')) && lesson === 1)
    $('#action-tip').textContent = 'b = base, h = height'
  let out = [() => angleScene(c, d), () => areaScene(m), balanceScene][lesson]()
  c.forEach(({ point: p, bisector }, i) => {
    const handle = handles[i],
      live = t === 0 || lesson === 2
    handle.style.display = live ? '' : 'none'
    handle.setAttribute('transform', 'translate(' + p + ')')
    handle.style.color = colors[i]
    if (live) out += label(safe(hop(p, bisector + PI, 28)), name(i), ink, 20, 780)
  })
  figure.innerHTML = out
}
function pause() {
  cancelAnimationFrame(raf)
  playing = false
}
function restart() {
  pause()
  t = 0
  draft = null
  drag = null
}
function start() {
  if (playing) {
    pause()
    paint()
    return
  }
  if (t === 1) t = 0
  playing = true
  const duration = [5650, 7900, 7800][lesson]
  const begin = performance.now() - t * duration
  function tick(now) {
    t = clamp(0, (now - begin) / duration, 1)
    if (t === 1) playing = false
    paint()
    if (playing) raf = requestAnimationFrame(tick)
  }
  tick(performance.now())
}
function switchTo(id) {
  restart()
  lesson = id
  task = [0, 3, 4][id]
  $('#hint').hidden = true
  $('#hint-btn span').textContent = 'Hint'
  document
    .querySelectorAll('[data-lesson]')
    .forEach((button, i) => button.setAttribute('aria-pressed', i === id))
  $('#concept').textContent = ['Interior angles', 'Triangle area', 'The centroid'][lesson]
  paint()
}
// Every second dot is one unit, independent of viewport size.
new ResizeObserver(() => {
  const matrix = board.getScreenCTM()
  if (!matrix || !board.clientWidth) return
  const box = $('#drawing').getBoundingClientRect(),
    gap = (matrix.a * U) / 2
  const grid = $('#drawing').style
  grid.backgroundSize = gap + 'px ' + gap + 'px'
  grid.backgroundPosition =
    matrix.e - box.left - 1 - gap / 2 + 'px ' + (matrix.f - box.top - 1 - gap / 2) + 'px'
}).observe(board)
function position(e) {
  const { x, y } = new DOMPoint(e.clientX, e.clientY).matrixTransform(board.getScreenCTM().inverse())
  return [clamp(36, Math.round(x), 564), clamp(35, Math.round(y), 325)]
}
function adjust(i, p) {
  const proposed = vertices.with(i, p)
  if (drawable(proposed)) {
    vertices = proposed
    t = 0
    pause()
    paint()
  } else $('#action-tip').textContent = 'Leave room between corners'
}
board.addEventListener('pointerdown', (e) => {
  if (!e.isPrimary || e.button !== 0) return
  const p = position(e)
  if (draft) {
    if (draft.some((v) => length(sub(v, p)) < 42) || (draft.length === 2 && !drawable([...draft, p]))) {
      $('#action-tip').textContent = 'Try a point farther away'
      return
    }
    draft.push(p)
    if (draft.length === 3) {
      vertices = draft
      draft = null
    }
    paint()
    return
  }
  if (t > 0 && lesson !== 2) {
    restart()
    paint()
    return
  }
  const handle = e.target.closest('.handle')
  if (!handle) return
  drag = Number(handle.dataset.corner)
  board.setPointerCapture(e.pointerId)
  handle.focus({ preventScroll: true })
})
board.addEventListener('pointermove', (e) => {
  if (drag === null || !e.isPrimary) return
  const p = position(e)
  // Snap close horizontal and vertical alignments for right triangles.
  vertices.forEach((v, i) => {
    if (i !== drag)
      v.forEach((x, j) => {
        if (Math.abs(p[j] - x) < 5) p[j] = x
      })
  })
  adjust(drag, p)
})
board.addEventListener('lostpointercapture', () => (drag = null))
board.addEventListener('keydown', (e) => {
  const delta = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]
  if (!delta) return
  e.preventDefault()
  const i = Number(e.target.dataset.corner)
  const [x, y] = add(vertices[i], mul(delta, e.shiftKey ? 10 : 1))
  adjust(i, [clamp(36, x, 564), clamp(35, y, 325)])
})
$('#animate').onclick = start
$('#time').oninput = (e) => {
  pause()
  t = Number(e.target.value) / 1000
  paint()
}
$('.rewind').onclick = () => {
  restart()
  paint()
}
$('#create-shape').onclick = () => {
  const create = !draft
  restart()
  if (create) draft = []
  paint()
}
$('#choose-shape').onchange = (e) => {
  restart()
  vertices = structuredClone(presets[e.target.value])
  e.target.selectedIndex = 0
  paint()
}
$('#show-grid').onclick = (e) => {
  const show = $('#drawing').classList.toggle('dotted')
  e.currentTarget.setAttribute('aria-pressed', show)
  paint()
}
$('#reset-shape').onclick = () => {
  restart()
  vertices = structuredClone(presets[0])
  paint()
}
$('#hint-btn').onclick = () => {
  $('#hint').hidden = !$('#hint').hidden
  $('#hint-btn span').textContent = $('#hint').hidden ? 'Hint' : 'Hide hint'
}
$('#new-task').onclick = () => {
  const id = (task + 1) % tasks.length
  switchTo(id === 3 ? 1 : id === 4 ? 2 : 0)
  task = id
  paint()
}
document.querySelectorAll('[data-lesson]').forEach((button, i) => (button.onclick = () => switchTo(i)))
export const triangleProgram = () => proofCode(vertices)
export function triangles() {
  paint()
}
export function leaveTriangles() {
  pause()
  drag = null
}
