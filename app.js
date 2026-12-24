import { triangles, leaveTriangles, triangleProgram } from './triangles.js'
import { loadPainter } from './kernel.js'
const $ = (q) => document.querySelector(q)
const modules = {
  triangles: {
    name: 'Triangles',
    heading: 'The Magic of Triangles',
    description: 'Drag a corner or draw your own triangle to discover what stays the same.',
  },
  algebra: {
    name: 'Algebra',
    icon: 'ƒ',
    sub: 'Equations & roots',
    heading: 'Quadratic explorer',
    description: 'Explore how changing coefficients transforms a parabola and its roots.',
    badge: 'Beginner friendly',
  },
  monge: {
    name: 'Geometry',
    icon: '◉',
    sub: 'Monge’s theorem',
    heading: "Monge's three-circle theorem",
    description: 'Construct common tangents and discover why three special points lie on one line.',
    badge: 'Visual proof',
  },
  pythagoras: {
    name: 'Pythagorean theorem',
    icon: '△',
    sub: 'Right triangles & proof',
    heading: 'Pythagorean theorem',
    description:
      'Build a right triangle, compare the areas of its squares, and discover a visual proof of a² + b² = c².',
    badge: 'Visual proof',
  },
  trig: {
    name: 'Trigonometry',
    icon: '∿',
    sub: 'Waves & unit circle',
    heading: 'Trigonometry explorer',
    description: 'Connect circular motion to sine waves, amplitude, frequency and phase.',
    badge: 'Interactive experiment',
  },
  calculus: {
    name: 'Calculus',
    icon: '∫',
    sub: 'Derivatives & area',
    heading: 'Calculus explorer',
    description: 'See the slope of a tangent and how rectangles approximate an integral.',
    badge: 'Interactive experiment',
  },
  spatial: {
    name: '3D mathematics',
    icon: '◇',
    sub: 'Spheres & tangent planes',
    heading: 'Monge’s theorem in 3D',
    description:
      'Explore the classical proof: three spheres, two tangent planes, and their line of intersection.',
    badge: 'Spatial geometry',
  },
  python: {
    name: 'Python workspace',
    icon: '>_',
    sub: 'Run real Python',
    heading: 'Python workspace',
    description:
      'Experiment with real Python, symbolic mathematics, numerical arrays and plotting inside your browser.',
    badge: 'Browser runtime',
  },
}
const initial = {
  algebra: { a: 1, b: -2, c: -3, roots: true, vertex: true },
  monge: {
    step: 1,
    circles: [
      { x: -3, y: -1, r: 0.7 },
      { x: 1, y: 2, r: 1.4 },
      { x: 3, y: -1.4, r: 2.2 },
    ],
  },
  pythagoras: { a: 3, b: 4, step: 2, challenge: 0, answered: false },
  trig: { amp: 1, freq: 1, phase: 0, angle: 45, play: false },
  calculus: { x: 1.5, n: 8, area: true, tangent: true },
  spatial: { yaw: 30, pitch: 27, zoom: 1, planes: true, line: true },
  python: { example: 'algebra' },
}
const copy = (o) => JSON.parse(JSON.stringify(o))
let state = copy(initial),
  active = 'algebra',
  canvas,
  ctx,
  W,
  H,
  view,
  resizeObserver,
  frame,
  worker,
  working = false,
  runOutput = '',
  pythonCode = '',
  lastPlot = '',
  lastStatus = '',
  drag = null,
  paintScene
const colors = ['#1672dd', '#12a99b', '#ed9840'],
  fmt = (n, d = 2) => (Number.isFinite(n) ? (Math.abs(n) < 1e-8 ? '0' : String(+n.toFixed(d))) : '—')
const safe = (s) =>
  String(s).replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  )
function selectModule(id, updateHash = true) {
  if (!Object.hasOwn(modules, id)) id = 'triangles'
  if (active === 'trig') state.trig.play = false
  if (active === 'triangles') leaveTriangles()
  cancelAnimationFrame(frame)
  resizeObserver?.disconnect()
  active = id
  const m = modules[id]
  document.title = 'Math-Lab · ' + m.heading
  document.querySelectorAll('.nav-button[data-module]').forEach((el) => {
    const current = el.dataset.module === id
    el.classList.toggle('active', current)
    if (current) el.setAttribute('aria-current', 'page')
    else el.removeAttribute('aria-current')
  })
  $('#crumb').textContent = m.name
  $('#heading').textContent = m.heading
  $('#description').textContent = m.description
  $('#reset').disabled = id === 'python' && working
  $('.sidebar').classList.remove('open')
  $('#tri-lab').hidden = $('#triangle-python').hidden = id !== 'triangles'
  $('#content').hidden = $('#reset').hidden = id === 'triangles'
  if (id === 'triangles') $('#content').replaceChildren()
  if (updateHash && location.hash !== '#' + id) history.pushState(null, '', '#' + id)
  render()
  window.scrollTo(0, 0)
}
$('#shade').onclick = () => $('.sidebar').classList.remove('open')
$('#help').onclick = () => {
  $('.sidebar').classList.remove('open')
  $('#guide').showModal()
}
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') $('#shade').click()
})
$('#triangle-python').onclick = () => {
  if (working) {
    selectModule('python')
    return
  }
  state.python.example = 'triangles'
  pythonCode = triangleProgram()
  runOutput = lastPlot = lastStatus = ''
  selectModule('python')
}
document.addEventListener('click', (e) => {
  let b = e.target.closest('[data-module]')
  if (b) {
    e.preventDefault()
    selectModule(b.dataset.module)
  }
})
$('#menu').onclick = () => $('.sidebar').classList.toggle('open')
$('#reset').onclick = () => {
  if (active === 'python') {
    pythonCode = ''
    runOutput = ''
    lastPlot = ''
    lastStatus = ''
    state.python = copy(initial.python)
  } else state[active] = copy(initial[active])
  cancelAnimationFrame(frame)
  render()
}
window.addEventListener('hashchange', () => selectModule(location.hash.slice(1), false))
function slider(id, label, min, max, step, val, unit = '') {
  return (
    '<div class="param"><div class="param-top"><label for="' +
    id +
    '">' +
    label +
    '</label><output id="' +
    id +
    '-val" for="' +
    id +
    '">' +
    fmt(val) +
    unit +
    '</output></div><input type="range" id="' +
    id +
    '" min="' +
    min +
    '" max="' +
    max +
    '" step="' +
    step +
    '" value="' +
    val +
    '"><div class="scales"><span>' +
    min +
    unit +
    '</span><span>' +
    max +
    unit +
    '</span></div></div>'
  )
}
function check(id, label, checked) {
  return (
    '<label class="checkbox"><input id="' +
    id +
    '" type="checkbox" ' +
    (checked ? 'checked' : '') +
    '> ' +
    label +
    '</label>'
  )
}
function key(label, color, dot = false) {
  return (
    '<span class="key"><i class="swatch ' +
    (dot ? 'dot' : '') +
    '" style="--swatch:' +
    color +
    '"></i>' +
    label +
    '</span>'
  )
}
function metric(label, value) {
  return '<div class="metric"><span>' + label + '</span><strong>' + value + '</strong></div>'
}
function codeCard(code) {
  return (
    '<div class="code-panel"><div class="code-head"><h2>Behind the math</h2><span class="chip">PYTHON</span></div><pre id="snippet">' +
    safe(code) +
    '</pre><div class="python-actions"><span>Try the equivalent code in your browser.</span><button class="outline small" id="try-python">Open in Python</button></div></div>'
  )
}
function shell(title, subtitle, legend, controls, insight, code, tag = 'LIVE VIEW') {
  $('#content').innerHTML =
    '<div class="experiment"><div id="plot"></div><section class="panel" id="controls">' +
    controls +
    '</section></div><div class="bottom-grid"><section class="insight" id="insight">' +
    insight +
    '</section>' +
    codeCard(code) +
    '</div>'
  $('#plot').append($('#plotTemplate').content.cloneNode(true))
  $('#board-title').textContent = title
  $('#board-subtitle').textContent = subtitle
  $('#board-tag').textContent = tag
  $('#legend').innerHTML = legend
  $('#try-python').onclick = () => {
    if (working) {
      selectModule('python')
      return
    }
    runOutput = lastPlot = lastStatus = ''
    pythonCode = $('#snippet').textContent
    state.python.example = active === 'spatial' ? 'monge' : active
    selectModule('python')
  }
  canvas = $('#graph')
  ctx = canvas.getContext('2d')
  resizeObserver?.disconnect()
  resizeObserver = new ResizeObserver(resize)
  resizeObserver.observe(canvas)
  resize()
}
function resize() {
  if (!canvas || !canvas.isConnected) return
  let dpr = Math.min(window.devicePixelRatio || 1, 2),
    rect = canvas.getBoundingClientRect()
  W = rect.width
  H = rect.height
  if (!W || !H) return
  canvas.width = Math.round(W * dpr)
  canvas.height = Math.round(H * dpr)
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  draw()
}
function bindSlider(id, object, prop, update, unit = '') {
  let input = $('#' + id)
  input.addEventListener('input', () => {
    object[prop] = +input.value
    $('#' + id + '-val').textContent = fmt(object[prop]) + unit
    update()
  })
}
function bindCheck(id, object, prop, update) {
  $('#' + id).onchange = (e) => {
    object[prop] = e.target.checked
    update()
  }
}
function base(xmin, xmax, ymin, ymax, { equal = false } = {}) {
  ctx.clearRect(0, 0, W, H)
  ctx.fillStyle = '#f8fafc'
  ctx.fillRect(0, 0, W, H)
  const pad = { l: 44, r: 18, t: 20, b: 30 },
    pw = W - pad.l - pad.r,
    ph = H - pad.t - pad.b
  if (equal) {
    const scale = Math.min(pw / (xmax - xmin), ph / (ymax - ymin))
    const xc = (xmin + xmax) / 2,
      yc = (ymin + ymax) / 2
    xmin = xc - pw / (2 * scale)
    xmax = xc + pw / (2 * scale)
    ymin = yc - ph / (2 * scale)
    ymax = yc + ph / (2 * scale)
  }
  const sx = (x) => pad.l + ((x - xmin) / (xmax - xmin)) * pw,
    sy = (y) => pad.t + ((ymax - y) / (ymax - ymin)) * ph
  view = {
    xmin,
    xmax,
    ymin,
    ymax,
    sx,
    sy,
    ix: (x) => xmin + ((x - pad.l) / pw) * (xmax - xmin),
    iy: (y) => ymax - ((y - pad.t) / ph) * (ymax - ymin),
    pad,
    pw,
    ph,
  }
  let span = (xmax - xmin) / Math.max(4, pw / 75),
    pow10 = 10 ** Math.floor(Math.log10(span)),
    step = [1, 2, 5, 10].map((k) => k * pow10).find((k) => k >= span) || pow10
  const ys = (ymax - ymin) / Math.max(4, ph / 52),
    py = 10 ** Math.floor(Math.log10(ys)),
    ystep = equal ? step : [1, 2, 5, 10].map((k) => k * py).find((k) => k >= ys) || py
  ctx.font = '11px system-ui'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'top'
  for (let x = Math.ceil(xmin / step) * step; x <= xmax + 0.00001; x += step) {
    let p = sx(x)
    linePx(p, pad.t, p, H - pad.b, Math.abs(x) < 1e-8 ? '#8295aa' : '#e0e7ef', Math.abs(x) < 1e-8 ? 1.4 : 1)
    ctx.fillStyle = '#75869a'
    ctx.fillText(fmt(x), p, H - pad.b + 6)
  }
  ctx.textAlign = 'right'
  ctx.textBaseline = 'middle'
  for (let y = Math.ceil(ymin / ystep) * ystep; y <= ymax + 0.00001; y += ystep) {
    let p = sy(y)
    linePx(pad.l, p, W - pad.r, p, Math.abs(y) < 1e-8 ? '#8295aa' : '#e0e7ef', Math.abs(y) < 1e-8 ? 1.4 : 1)
    ctx.fillStyle = '#75869a'
    ctx.fillText(fmt(y), pad.l - 7, p)
  }
  ctx.fillStyle = '#607589'
  ctx.textAlign = 'right'
  ctx.textBaseline = 'top'
  ctx.fillText('x', W - 5, H - 18)
  ctx.textAlign = 'left'
  ctx.fillText('y', 8, 5)
  ctx.save()
  ctx.beginPath()
  ctx.rect(pad.l, pad.t, pw, ph)
  ctx.clip()
}
function end() {
  ctx.restore()
}
function linePx(x1, y1, x2, y2, color, width = 1, dash = []) {
  ctx.beginPath()
  ctx.strokeStyle = color
  ctx.lineWidth = width
  ctx.setLineDash(dash)
  ctx.moveTo(x1, y1)
  ctx.lineTo(x2, y2)
  ctx.stroke()
  ctx.setLineDash([])
}
function line(a, b, color, width = 1, dash = []) {
  linePx(view.sx(a.x), view.sy(a.y), view.sx(b.x), view.sy(b.y), color, width, dash)
}
function point(x, y, color, label = '', radius = 5, offset = [9, -12]) {
  let px = view.sx(x),
    py = view.sy(y)
  ctx.beginPath()
  ctx.fillStyle = color
  ctx.arc(px, py, radius, 0, 2 * Math.PI)
  ctx.fill()
  ctx.strokeStyle = '#fff'
  ctx.lineWidth = 2
  ctx.stroke()
  if (label) {
    ctx.font = 'bold 12px system-ui'
    ctx.textAlign = 'left'
    ctx.textBaseline = 'middle'
    ctx.fillStyle = color
    ctx.fillText(label, px + offset[0], py + offset[1])
  }
}
function curve(fn, xmin, xmax, color, width = 3, dash = []) {
  ctx.beginPath()
  ctx.strokeStyle = color
  ctx.lineWidth = width
  ctx.setLineDash(dash)
  for (let i = 0; i <= 600; i++) {
    let x = xmin + ((xmax - xmin) * i) / 600,
      y = fn(x)
    if (i === 0) ctx.moveTo(view.sx(x), view.sy(y))
    else ctx.lineTo(view.sx(x), view.sy(y))
  }
  ctx.stroke()
  ctx.setLineDash([])
}
function roots(s) {
  let { a, b, c } = s
  if (Math.abs(a) < 1e-9) return Math.abs(b) < 1e-9 ? [] : [-c / b]
  let d = b * b - 4 * a * c
  return d < 0
    ? []
    : d === 0
      ? [-b / (2 * a)]
      : [(-b - Math.sqrt(d)) / (2 * a), (-b + Math.sqrt(d)) / (2 * a)].sort((a, b) => a - b)
}
function formula(s) {
  let out = ''
  ;[
    [s.a, 'x²'],
    [s.b, 'x'],
    [s.c, ''],
  ].forEach(([v, t]) => {
    if (!v) return
    let magnitude = Math.abs(v),
      p = t && magnitude === 1 ? t : fmt(magnitude) + t
    out += (out ? (v < 0 ? ' − ' : ' + ') : v < 0 ? '−' : '') + p
  })
  return 'y = ' + (out || '0')
}
function algebraCode(s) {
  return (
    'import sympy as sp\nx = sp.symbols("x")\na, b, c = ' +
    [s.a, s.b, s.c].join(', ') +
    '\nf = a*x**2 + b*x + c\nprint("Equation:", f)\nprint("Roots:", sp.solve(f, x))\nprint("Derivative:", sp.diff(f, x))'
  )
}
function algebra() {
  let s = state.algebra
  let controls =
    '<div class="panel-title"><h2>Coefficients</h2><span class="chip">ax² + bx + c</span></div>' +
    slider('a', 'a · Curvature', -3, 3, 0.25, s.a) +
    slider('b', 'b · Linear term', -6, 6, 0.25, s.b) +
    slider('c', 'c · Constant', -8, 8, 0.25, s.c) +
    '<hr class="divider">' +
    check('roots', 'Show real roots', s.roots) +
    check('vertex', 'Show vertex', s.vertex) +
    '<hr class="divider"><div class="formula" id="formula"></div><div class="metrics" id="metrics"></div><div id="result-note"></div>'
  shell(
    'Function plot',
    'Cartesian coordinates · x and y',
    key('Function', '#1672dd') + key('Real roots', '#12a99b', true) + key('Vertex', '#ed9840', true),
    controls,
    '<h2>What to look for</h2><p>The coefficient <b>a</b> changes curvature and opening direction, <b>b</b> shifts the vertex, and <b>c</b> determines the y-intercept. The discriminant Δ = b² − 4ac tells you how many real roots a quadratic has.</p><div class="callout">Challenge: change the sliders until the graph has exactly one real root. What happens to the discriminant?</div>',
    algebraCode(s),
  )
  ;['a', 'b', 'c'].forEach((k) => bindSlider(k, s, k, updateAlgebra))
  bindCheck('roots', s, 'roots', updateAlgebra)
  bindCheck('vertex', s, 'vertex', updateAlgebra)
  updateAlgebra()
}
function updateAlgebra() {
  let s = state.algebra,
    d = s.b * s.b - 4 * s.a * s.c,
    r = roots(s),
    vx = s.a ? -s.b / (2 * s.a) : NaN,
    vy = s.a ? s.a * vx * vx + s.b * vx + s.c : NaN
  $('#formula').textContent = formula(s)
  $('#metrics').innerHTML =
    metric('Discriminant', s.a ? fmt(d) : 'N/A') +
    metric('Real roots', s.a === 0 && s.b === 0 && s.c === 0 ? 'All x' : r.length) +
    metric('Vertex', s.a ? '(' + fmt(vx) + ', ' + fmt(vy) + ')' : 'N/A') +
    metric('y-intercept', fmt(s.c))
  $('#result-note').innerHTML =
    '<div class="callout">' +
    (s.a === 0
      ? s.b
        ? 'Linear equation'
        : s.c
          ? 'Constant: no roots'
          : 'Identity: every x is a root'
      : d < 0
        ? 'No real roots'
        : d === 0
          ? 'One repeated real root'
          : 'Roots: ' + r.map((x) => fmt(x)).join(', ')) +
    '</div>'
  $('#snippet').textContent = algebraCode(s)
  draw()
}
function drawAlgebra() {
  let s = state.algebra,
    r = roots(s),
    v = s.a ? -s.b / (2 * s.a) : 0
  let xmax = Math.min(40, Math.max(6, ...r.map(Math.abs), Math.abs(v) + 2)),
    xmin = -xmax
  let f = (x) => s.a * x * x + s.b * x + s.c
  let ymin = Math.min(-8, f(v) - 2, s.c - 2),
    ymax = Math.max(12, f(v) + 2, s.c + 2)
  base(xmin, xmax, ymin, ymax)
  curve(f, xmin, xmax, '#1672dd')
  if (s.roots) r.forEach((x) => point(x, 0, '#12a99b', 'x = ' + fmt(x)))
  if (s.vertex && s.a) {
    line({ x: v, y: ymin }, { x: v, y: ymax }, '#e9a14b', 1.5, [5, 4])
    point(v, f(v), '#d88827', 'V (' + fmt(v) + ', ' + fmt(f(v)) + ')')
  }
  end()
}
const pairs = [
    [0, 1],
    [0, 2],
    [1, 2],
  ],
  names = ['A', 'B', 'C']
const center = (a, b) =>
  Math.abs(a.r - b.r) < 1e-8
    ? null
    : { x: (a.r * b.x - b.r * a.x) / (a.r - b.r), y: (a.r * b.y - b.r * a.y) / (a.r - b.r) }
function geometry() {
  let cs = state.monge.circles,
    hs = pairs.map(([i, j]) => center(cs[i], cs[j]))
  let nested = pairs.some(
    ([i, j]) => Math.hypot(cs[i].x - cs[j].x, cs[i].y - cs[j].y) <= Math.abs(cs[i].r - cs[j].r) + 1e-7,
  )
  let overlap = pairs.some(([i, j]) => Math.hypot(cs[i].x - cs[j].x, cs[i].y - cs[j].y) < cs[i].r + cs[j].r)
  let resid = null
  if (hs.every(Boolean)) {
    let [p, q, r] = hs
    let len = Math.hypot(q.x - p.x, q.y - p.y)
    if (len > 1e-8) resid = Math.abs((q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x)) / len
  }
  return { cs, hs, nested, overlap, resid }
}
const proof = [
  [
    'Start with three circles',
    'Pick three circles with distinct radii. Drag the centers or adjust the radius sliders.',
  ],
  [
    'Draw external tangents',
    'For each pair, draw the two lines that touch both circles from the same side. Each pair of tangents meets at an external center of similitude.',
  ],
  [
    'Find the three intersections',
    'For circles centered at A and B with radii rₐ and rᵦ, the external center is H = (rₐB − rᵦA)/(rₐ − rᵦ).',
  ],
  [
    'Observe collinearity',
    'A straight line through the external centers of two pairs also contains the third. The residual measures its distance from the line.',
  ],
  [
    'Why the theorem is true',
    'If the centers are not collinear, there is a unique affine function R(x,y) with R(A)=rₐ, R(B)=rᵦ, R(C)=r꜀. At every external center H, R(H)=0. Since R is nonconstant, R=0 is a single straight line. If the centers are collinear, their external centers are on the same center line.',
  ],
]
function mongeCode() {
  let c = state.monge.circles
  return (
    'import numpy as np\nA, B, C = np.array(' +
    JSON.stringify(c.map((o) => [o.x, o.y])) +
    ')\nra, rb, rc = ' +
    c.map((o) => o.r).join(', ') +
    '\ndef H(a, b, r, s):\n    return (r*b - s*a)/(r-s)\nP, Q, R = H(A,B,ra,rb), H(A,C,ra,rc), H(B,C,rb,rc)\nu, v = Q-P, R-P\nprint("External centers:", P, Q, R)\nprint("Signed double area:", u[0]*v[1]-u[1]*v[0])'
  )
}
function monge() {
  let s = state.monge
  let controls =
    '<h2>Proof steps</h2><div class="steps">' +
    proof
      .map(
        (_, i) =>
          '<button class="step" data-step="' +
          (i + 1) +
          '" aria-label="Proof step ' +
          (i + 1) +
          '">' +
          (i + 1) +
          '</button>',
      )
      .join('') +
    '</div><div class="proof-title" id="proof-title"></div><p class="proof-text" id="proof-text"></p><div class="actions"><button class="outline small" id="prev">Previous</button><button class="primary small" id="next">Next step</button></div><hr class="divider"><h2>Circle radii</h2>' +
    s.circles
      .map((c, i) => slider('r' + i, 'Circle ' + names[i] + ' radius', 0.3, 2.8, 0.1, c.r))
      .join('') +
    '<div class="hint">Drag circles by their centers. The proof is clearest with different-sized, non-overlapping circles.</div><div id="monge-note"></div>'
  shell(
    'Geometric construction',
    'Drag the circles to experiment',
    key('Circle A', colors[0]) +
      key('Circle B', colors[1]) +
      key('Circle C', colors[2]) +
      key('Monge line', '#884dd1'),
    controls,
    '<h2>The theorem</h2><p>For three circles with pairwise common external tangents and distinct radii, the three external centers of similitude are collinear. The numerical measurement illustrates the result; the affine-function argument at step 5 proves it.</p><div class="actions"><button class="outline small" data-module="spatial">Explore the 3D proof</button></div>',
    mongeCode(),
  )
  s.circles.forEach((c, i) => bindSlider('r' + i, c, 'r', updateMonge))
  document.querySelectorAll('[data-step]').forEach(
    (b) =>
      (b.onclick = () => {
        s.step = +b.dataset.step
        updateMonge()
      }),
  )
  $('#prev').onclick = () => {
    s.step = Math.max(1, s.step - 1)
    updateMonge()
  }
  $('#next').onclick = () => {
    s.step = Math.min(5, s.step + 1)
    updateMonge()
  }
  canvas.style.cursor = 'grab'
  canvas.onpointerdown = (e) => {
    let rect = canvas.getBoundingClientRect(),
      x = e.clientX - rect.left,
      y = e.clientY - rect.top
    let i = s.circles.findIndex(
      (c) =>
        Math.hypot(view.sx(c.x) - x, view.sy(c.y) - y) <
        Math.max(22, Math.abs(view.sx(c.x + c.r) - view.sx(c.x))),
    )
    if (i >= 0) {
      drag = { i, x, y, ix: view.ix, iy: view.iy, startX: s.circles[i].x, startY: s.circles[i].y }
      canvas.setPointerCapture(e.pointerId)
      canvas.style.cursor = 'grabbing'
    }
  }
  canvas.onpointermove = (e) => {
    if (!drag) return
    let rect = canvas.getBoundingClientRect(),
      x = e.clientX - rect.left,
      y = e.clientY - rect.top,
      c = s.circles[drag.i]
    c.x = Math.max(-12, Math.min(12, drag.startX + drag.ix(x) - drag.ix(drag.x)))
    c.y = Math.max(-12, Math.min(12, drag.startY + drag.iy(y) - drag.iy(drag.y)))
    updateMonge()
  }
  canvas.onpointerup = canvas.onpointercancel = () => {
    drag = null
    canvas.style.cursor = 'grab'
    draw()
  }
  updateMonge()
}
function updateMonge() {
  let s = state.monge,
    g = geometry()
  $('#proof-title').textContent = proof[s.step - 1][0]
  $('#proof-text').textContent = proof[s.step - 1][1]
  document.querySelectorAll('[data-step]').forEach((b) => {
    b.classList.toggle('active', +b.dataset.step === s.step)
    b.classList.toggle('done', +b.dataset.step < s.step)
  })
  $('#prev').disabled = s.step === 1
  $('#next').disabled = s.step === 5
  let message = g.nested
    ? 'One circle is inside or internally tangent to another; the two common external tangents may not exist.'
    : g.hs.some((h) => !h)
      ? 'Equal radii give parallel external tangents (no finite intersection).'
      : s.step >= 4
        ? 'Distance from third center to Monge line: ' +
          (g.resid === null ? 'undefined (coincident centers)' : g.resid.toExponential(2)) +
          (g.overlap ? ' · Circles overlap, but external tangents remain possible.' : '')
        : 'Try the next step to reveal more of the construction.'
  $('#monge-note').innerHTML =
    '<div class="callout ' + (g.nested || g.hs.some((h) => !h) ? 'warn' : '') + '">' + message + '</div>'
  $('#snippet').textContent = mongeCode()
  draw()
}
function extended(p, q, color, width, dash = []) {
  let dx = q.x - p.x,
    dy = q.y - p.y,
    len = Math.hypot(dx, dy)
  if (len < 1e-9) return
  let L = 4 * Math.max(view.xmax - view.xmin, view.ymax - view.ymin),
    ux = dx / len,
    uy = dy / len
  line({ x: p.x - L * ux, y: p.y - L * uy }, { x: p.x + L * ux, y: p.y + L * uy }, color, width, dash)
}
function drawMonge() {
  let s = state.monge,
    { cs, hs, nested } = geometry(),
    points = cs.flatMap((c) => [
      { x: c.x - c.r, y: c.y - c.r },
      { x: c.x + c.r, y: c.y + c.r },
    ])
  if (s.step >= 3) points.push(...hs.filter((h) => h && Math.abs(h.x) < 100 && Math.abs(h.y) < 100))
  let xs = points.map((p) => p.x),
    ys = points.map((p) => p.y)
  base(Math.min(...xs) - 1, Math.max(...xs) + 1, Math.min(...ys) - 1, Math.max(...ys) + 1, { equal: true })
  if (s.step >= 2)
    pairs.forEach(([i, j], k) => {
      let a = cs[i],
        b = cs[j],
        dx = b.x - a.x,
        dy = b.y - a.y,
        len = Math.hypot(dx, dy),
        kval = (a.r - b.r) / len
      if (!Number.isFinite(kval) || Math.abs(kval) >= 1) return
      let ux = dx / len,
        uy = dy / len,
        p = Math.sqrt(1 - kval * kval)
      for (let sign of [-1, 1]) {
        let nx = kval * ux - sign * p * uy,
          ny = kval * uy + sign * p * ux
        let p1 = { x: a.x + a.r * nx, y: a.y + a.r * ny },
          p2 = { x: b.x + b.r * nx, y: b.y + b.r * ny }
        extended(p1, p2, ['#647fa5', '#8aa99a', '#bb8f65'][k], 1.4, [5, 4])
      }
    })
  if (s.step >= 4 && !nested && hs.every(Boolean)) extended(hs[0], hs[1], '#884dd1', 2.7)
  cs.forEach((c, i) => {
    let px = view.sx(c.x),
      py = view.sy(c.y),
      r = Math.abs(view.sx(c.x + c.r) - px)
    ctx.beginPath()
    ctx.arc(px, py, r, 0, 2 * Math.PI)
    ctx.fillStyle = colors[i] + '24'
    ctx.fill()
    ctx.strokeStyle = colors[i]
    ctx.lineWidth = 2.5
    ctx.stroke()
    point(c.x, c.y, colors[i], names[i], 4, [8, 11])
  })
  if (s.step >= 3)
    hs.forEach((h, i) => {
      if (h) point(h.x, h.y, '#884dd1', 'H' + ['AB', 'AC', 'BC'][i], 5, [9, -12])
    })
  end()
}
const pythSteps = [
  [
    'Build a right triangle',
    'The two perpendicular legs are a and b. Drag either endpoint or use the sliders. The hypotenuse c is opposite the 90° angle.',
  ],
  [
    'Compare the three squares',
    'Each square has an area equal to its side length squared. The two leg squares together have exactly the same area as the hypotenuse square.',
  ],
  [
    'Rearrange four identical triangles',
    'Arrange four copies of the right triangle inside a square of side a + b. The unoccupied region in the middle is a square of side c.',
  ],
  [
    'Same area, different arrangement',
    'The same four triangles fit in a second square of side a + b, leaving two squares of sides a and b. Both outer areas are (a + b)²; each contains triangles totaling 2ab. Subtract that same area from each arrangement: c² = a² + b².',
  ],
]
const pythChallenges = [
  { a: 5, b: 12, c: 13 },
  { a: 8, b: 15, c: 17 },
  { a: 7, b: 24, c: 25 },
  { a: 9, b: 12, c: 15 },
  { a: 20, b: 21, c: 29 },
]
function pythagorasCode(s) {
  return (
    'import sympy as sp\n# Legs of a right triangle\na = sp.Rational("' +
    s.a +
    '")\nb = sp.Rational("' +
    s.b +
    '")\n# The hypotenuse follows from a² + b² = c².\nc = sp.sqrt(a**2 + b**2)\nprint("Exact hypotenuse:", c)\nprint("Decimal:", float(c))\nprint("Area of the leg squares:", a**2 + b**2)\nprint("Area of the hypotenuse square:", c**2)\nprint("Equal?", sp.simplify(a**2 + b**2 - c**2) == 0)'
  )
}
function pythagoras() {
  let s = state.pythagoras
  let controls =
    '<h2>Triangle dimensions</h2>' +
    slider('pa', 'Leg a', 1, 15, 0.25, s.a) +
    slider('pb', 'Leg b', 1, 15, 0.25, s.b) +
    '<div class="presets"><button class="outline small" data-triple="3,4">3–4–5</button><button class="outline small" data-triple="5,12">5–12–13</button><button class="outline small" data-triple="6,8">6–8–10</button></div><hr class="divider"><h2>Proof steps</h2><div class="steps">' +
    pythSteps
      .map(
        (_, i) =>
          '<button class="step" data-pyth-step="' +
          (i + 1) +
          '" aria-label="Pythagorean proof step ' +
          (i + 1) +
          '">' +
          (i + 1) +
          '</button>',
      )
      .join('') +
    '</div><div class="proof-title" id="pyth-title"></div><p class="proof-text" id="pyth-text"></p><div class="actions"><button class="outline small" id="pyth-prev">Previous</button><button class="primary small" id="pyth-next">Next step</button></div><hr class="divider"><div class="formula" id="pyth-formula"></div><div class="metrics" id="pyth-metrics"></div>'
  // The challenge deliberately asks the learner to solve a new triangle independently.
  let insight =
    '<h2>Try it yourself</h2><p id="pyth-question"></p><form id="pyth-quiz" class="quiz-form"><label for="pyth-answer">Hypotenuse c</label><input id="pyth-answer" type="number" min="0" step="any" required placeholder="Enter your answer"><div class="actions"><button type="submit" class="primary small">Check answer</button><button type="button" id="pyth-new" class="outline small">New triangle</button></div></form><div id="pyth-feedback" role="status"></div><div class="callout">The theorem applies to right triangles only. The visual equality of the squares illustrates the theorem; the rearrangement proves it for every positive a and b.</div>'
  shell(
    'The geometry of a right triangle',
    'Adjust the legs or drag the blue and teal endpoints',
    key('a²', '#1672dd') + key('b²', '#12a99b') + key('c²', '#884dd1') + key('Right triangle', '#ed9840'),
    controls,
    insight,
    pythagorasCode(s),
  )
  bindSlider('pa', s, 'a', updatePythagoras)
  bindSlider('pb', s, 'b', updatePythagoras)
  document.querySelectorAll('[data-triple]').forEach(
    (b) =>
      (b.onclick = () => {
        ;[s.a, s.b] = b.dataset.triple.split(',').map(Number)
        syncPyth()
        updatePythagoras()
      }),
  )
  document.querySelectorAll('[data-pyth-step]').forEach(
    (b) =>
      (b.onclick = () => {
        s.step = +b.dataset.pythStep
        updatePythagoras()
      }),
  )
  $('#pyth-prev').onclick = () => {
    s.step = Math.max(1, s.step - 1)
    updatePythagoras()
  }
  $('#pyth-next').onclick = () => {
    s.step = Math.min(4, s.step + 1)
    updatePythagoras()
  }
  function quiz() {
    let q = pythChallenges[s.challenge]
    $('#pyth-question').textContent =
      'A right triangle has legs of ' + q.a + ' and ' + q.b + ' units. How long is its hypotenuse?'
    $('#pyth-answer').value = ''
    $('#pyth-feedback').innerHTML = ''
    s.answered = false
  }
  $('#pyth-quiz').onsubmit = (e) => {
    e.preventDefault()
    let q = pythChallenges[s.challenge],
      value = +$('#pyth-answer').value,
      correct = Math.abs(q.c - value) < 0.001
    s.answered = correct
    $('#pyth-feedback').innerHTML =
      '<div class="callout ' +
      (correct ? '' : 'warn') +
      '">' +
      (correct
        ? 'Correct! √(' + q.a + '² + ' + q.b + '²) = ' + q.c + '.'
        : 'Not quite. First square the legs and add them; then take the square root.') +
      '</div>'
  }
  $('#pyth-new').onclick = () => {
    s.challenge = (s.challenge + 1) % pythChallenges.length
    quiz()
  }
  quiz()
  let move = null
  canvas.onpointerdown = (e) => {
    if (s.step > 2) return
    let rect = canvas.getBoundingClientRect(),
      px = e.clientX - rect.left,
      py = e.clientY - rect.top
    let aDist = Math.hypot(px - view.sx(s.a), py - view.sy(0)),
      bDist = Math.hypot(px - view.sx(0), py - view.sy(s.b))
    if (Math.min(aDist, bDist) < 26) {
      let leg = aDist < bDist ? 'a' : 'b'
      move = { leg, ix: view.ix, iy: view.iy }
      canvas.setPointerCapture(e.pointerId)
      canvas.style.cursor = 'grabbing'
    }
  }
  canvas.onpointermove = (e) => {
    if (!move) return
    let r = canvas.getBoundingClientRect(),
      v = move.leg === 'a' ? move.ix(e.clientX - r.left) : move.iy(e.clientY - r.top)
    s[move.leg] = Math.max(1, Math.min(15, Math.round(v * 4) / 4))
    syncPyth()
    updatePythagoras()
  }
  canvas.onpointerup = canvas.onpointercancel = () => {
    move = null
    canvas.style.cursor = s.step <= 2 ? 'grab' : 'default'
    draw()
  }
  updatePythagoras()
}
function syncPyth() {
  let s = state.pythagoras
  $('#pa').value = s.a
  $('#pb').value = s.b
  $('#pa-val').textContent = fmt(s.a)
  $('#pb-val').textContent = fmt(s.b)
}
function updatePythagoras() {
  let s = state.pythagoras,
    c = Math.hypot(s.a, s.b)
  $('#pyth-title').textContent = pythSteps[s.step - 1][0]
  $('#pyth-text').textContent = pythSteps[s.step - 1][1]
  document.querySelectorAll('[data-pyth-step]').forEach((b) => {
    b.classList.toggle('active', +b.dataset.pythStep === s.step)
    b.classList.toggle('done', +b.dataset.pythStep < s.step)
  })
  $('#pyth-prev').disabled = s.step === 1
  $('#pyth-next').disabled = s.step === 4
  $('#pyth-formula').textContent = fmt(s.a * s.a, 4) + ' + ' + fmt(s.b * s.b, 4) + ' = ' + fmt(c * c, 4)
  $('#pyth-metrics').innerHTML =
    metric('Hypotenuse c', fmt(c, 4)) +
    metric('Right angle', '90°') +
    metric('a² + b²', fmt(s.a * s.a + s.b * s.b, 4)) +
    metric('c²', fmt(c * c, 4))
  $('#board-title').textContent =
    s.step <= 2 ? 'The geometry of a right triangle' : 'Area rearrangement proof'
  $('#board-subtitle').textContent =
    s.step <= 2
      ? 'Adjust the legs or drag the endpoints'
      : 'Identical outer squares and identical triangles'
  $('#snippet').textContent = pythagorasCode(s)
  if (canvas) canvas.style.cursor = s.step <= 2 ? 'grab' : 'default'
  draw()
}
function drawPythagoras() {
  let s = state.pythagoras,
    { a, b, step } = s,
    c = Math.hypot(a, b)
  function polygon(points, fill, stroke, width = 2) {
    ctx.beginPath()
    points.forEach((p, i) =>
      i ? ctx.lineTo(view.sx(p[0]), view.sy(p[1])) : ctx.moveTo(view.sx(p[0]), view.sy(p[1])),
    )
    ctx.closePath()
    ctx.fillStyle = fill
    ctx.fill()
    ctx.strokeStyle = stroke
    ctx.lineWidth = width
    ctx.stroke()
  }
  function label(x, y, t, color = '#29425f', font = 'bold 14px system-ui') {
    ctx.fillStyle = color
    ctx.font = font
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(t, view.sx(x), view.sy(y))
  }
  if (step <= 2) {
    let pad = Math.max(a, b) * 0.15
    const xs = step === 2 ? [-b - pad, a + b + pad] : [-pad, a + pad],
      ys = step === 2 ? [-a - pad, a + b + pad] : [-pad, b + pad]
    base(xs[0], xs[1], ys[0], ys[1], { equal: true })
    if (step === 2) {
      polygon(
        [
          [0, 0],
          [a, 0],
          [a, -a],
          [0, -a],
        ],
        '#1672dd20',
        '#1672dd',
      )
      polygon(
        [
          [0, 0],
          [0, b],
          [-b, b],
          [-b, 0],
        ],
        '#12a99b20',
        '#12a99b',
      )
      polygon(
        [
          [a, 0],
          [0, b],
          [b, a + b],
          [a + b, a],
        ],
        '#884dd124',
        '#884dd1',
      )
      label(a / 2, -a / 2, 'a² = ' + fmt(a * a), '#1766dc')
      label(-b / 2, b / 2, 'b² = ' + fmt(b * b), '#0b817a')
      label((a + b) / 2, (a + b) / 2, 'c² = ' + fmt(c * c), '#884dd1')
    }
    polygon(
      [
        [0, 0],
        [a, 0],
        [0, b],
      ],
      '#ed984022',
      '#d68b37',
      2.4,
    )
    let sq = Math.min(a, b) * 0.14
    line({ x: sq, y: 0 }, { x: sq, y: sq }, '#6b7f95', 1.5)
    line({ x: sq, y: sq }, { x: 0, y: sq }, '#6b7f95', 1.5)
    label(a / 2, Math.min(a, b) * 0.13, 'a = ' + fmt(a), '#1766dc')
    label(Math.min(a, b) * 0.13, b / 2, 'b = ' + fmt(b), '#0b817a')
    label(a / 2 + Math.min(a, b) * 0.12, b / 2 + Math.min(a, b) * 0.12, 'c = ' + fmt(c, 3), '#884dd1')
    point(0, 0, '#64748b', '', 4)
    point(a, 0, '#1672dd', 'A', 6, [9, 12])
    point(0, b, '#12a99b', 'B', 6, [10, -11])
    end()
    return
  }
  // Two congruent containers, each with the same four triangles.
  ctx.clearRect(0, 0, W, H)
  ctx.fillStyle = '#f8fafc'
  ctx.fillRect(0, 0, W, H)
  let total = a + b,
    gap = 26,
    both = step === 4,
    side = Math.min(H - 92, both ? (W - gap - 52) / 2 : W - 80)
  let left = both ? (W - 2 * side - gap) / 2 : (W - side) / 2,
    top = (H - side) / 2 + 5
  function arrange(x0, y0, kind) {
    const K = side / total,
      sx = (x) => x0 + x * K,
      sy = (y) => y0 + side - y * K
    function shape(pts, fill, stroke) {
      ctx.beginPath()
      pts.forEach((p, i) => (i ? ctx.lineTo(sx(p[0]), sy(p[1])) : ctx.moveTo(sx(p[0]), sy(p[1]))))
      ctx.closePath()
      ctx.fillStyle = fill
      ctx.fill()
      ctx.strokeStyle = stroke
      ctx.lineWidth = 1.8
      ctx.stroke()
    }
    function txt(x, y, t, color = '#42556d', size = 13) {
      ctx.fillStyle = color
      ctx.font = 'bold ' + size + 'px system-ui'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText(t, sx(x), sy(y))
    }
    let tri = '#ed98403f',
      edge = '#c78434'
    shape(
      [
        [0, 0],
        [total, 0],
        [total, total],
        [0, total],
      ],
      '#fff',
      '#627891',
    )
    if (kind === 1) {
      shape(
        [
          [0, 0],
          [a, 0],
          [0, b],
        ],
        tri,
        edge,
      )
      shape(
        [
          [total, 0],
          [total, a],
          [a, 0],
        ],
        tri,
        edge,
      )
      shape(
        [
          [total, total],
          [b, total],
          [total, a],
        ],
        tri,
        edge,
      )
      shape(
        [
          [0, total],
          [0, b],
          [b, total],
        ],
        tri,
        edge,
      )
      shape(
        [
          [a, 0],
          [total, a],
          [b, total],
          [0, b],
        ],
        '#884dd126',
        '#884dd1',
      )
      txt(total / 2, total / 2, 'c² = ' + fmt(c * c), '#884dd1', side < 150 ? 10 : 14)
    } else {
      shape(
        [
          [0, 0],
          [a, 0],
          [a, a],
          [0, a],
        ],
        '#1672dd24',
        '#1672dd',
      )
      shape(
        [
          [a, a],
          [total, a],
          [total, total],
          [a, total],
        ],
        '#12a99b24',
        '#12a99b',
      )
      shape(
        [
          [0, a],
          [a, a],
          [0, total],
        ],
        tri,
        edge,
      )
      shape(
        [
          [a, a],
          [a, total],
          [0, total],
        ],
        tri,
        edge,
      )
      shape(
        [
          [a, 0],
          [total, 0],
          [a, a],
        ],
        tri,
        edge,
      )
      shape(
        [
          [total, 0],
          [total, a],
          [a, a],
        ],
        tri,
        edge,
      )
      txt(a / 2, a / 2, 'a² = ' + fmt(a * a), '#1766dc', side < 150 ? 9 : 13)
      txt(a + b / 2, a + b / 2, 'b² = ' + fmt(b * b), '#0b817a', side < 150 ? 9 : 13)
    }
    ctx.fillStyle = '#344a62'
    ctx.textAlign = 'center'
    ctx.font = 'bold 13px system-ui'
    ctx.fillText(kind === 1 ? 'One square: c²' : 'Two squares: a² + b²', x0 + side / 2, y0 - 17)
    ctx.font = '12px system-ui'
    ctx.fillStyle = '#64748b'
    ctx.fillText('a + b = ' + fmt(total), x0 + side / 2, y0 + side + 20)
  }
  arrange(left, top, 1)
  if (both) {
    arrange(left + side + gap, top, 2)
    ctx.fillStyle = '#884dd1'
    ctx.font = 'bold 22px system-ui'
    ctx.textAlign = 'center'
    ctx.fillText('=', left + side + gap / 2, top + side / 2)
  }
}
function trigCode(s) {
  return (
    'import numpy as np\nA, f, phase = ' +
    [s.amp, s.freq, s.phase].join(', ') +
    '\nx = np.linspace(0, 2*np.pi, 9)\ny = A * np.sin(f*x + np.deg2rad(phase))\nprint("x:", np.round(x, 2))\nprint("y:", np.round(y, 2))'
  )
}
function trig() {
  let s = state.trig
  shell(
    'Sine and cosine',
    'Radians · phase angle',
    key('Sine', '#1672dd') + key('Cosine', '#12a99b') + key('Sample point', '#ed9840', true),
    '<h2>Wave parameters</h2>' +
      slider('amp', 'Amplitude', 0.25, 3, 0.25, s.amp) +
      slider('freq', 'Frequency', 0.5, 3, 0.25, s.freq) +
      slider('phase', 'Phase shift', -180, 180, 15, s.phase, '°') +
      slider('angle', 'Sample angle', 0, 360, 1, s.angle, '°') +
      '<button id="animate" class="primary" style="width:100%">▶ Animate angle</button><hr class="divider"><div class="formula small-formula" id="formula"></div><div class="metrics" id="metrics"></div>',
    '<h2>Why sine waves repeat</h2><p>A rotating point on a circle has coordinates (cos θ, sin θ). Changing amplitude scales the wave, frequency controls how fast it repeats, and phase moves it left or right.</p><div class="callout">Challenge: set the amplitude to 2. How does the highest point change?</div><div class="unit-wrap"><canvas id="unit" width="420" height="210" aria-label="Unit circle showing the effective phase angle"></canvas></div>',
    trigCode(s),
  )
  ;['amp', 'freq', 'phase', 'angle'].forEach((k) =>
    bindSlider(k, s, k, updateTrig, ['phase', 'angle'].includes(k) ? '°' : ''),
  )
  $('#animate').onclick = () => {
    s.play = !s.play
    $('#animate').textContent = s.play ? 'Ⅱ Pause animation' : '▶ Animate angle'
    if (s.play) {
      let last = performance.now()
      function loop(now) {
        if (!s.play || active !== 'trig') return
        s.angle = (s.angle + (now - last) * 0.045) % 360
        last = now
        $('#angle').value = s.angle
        $('#angle-val').textContent = fmt(s.angle, 0) + '°'
        updateTrig()
        frame = requestAnimationFrame(loop)
      }
      frame = requestAnimationFrame(loop)
    }
  }
  updateTrig()
}
function updateTrig() {
  let s = state.trig,
    theta = ((s.freq * s.angle + s.phase) * Math.PI) / 180
  $('#formula').textContent =
    'y = ' +
    fmt(s.amp) +
    ' sin(' +
    fmt(s.freq) +
    'x ' +
    (s.phase < 0 ? '− ' : '+ ') +
    Math.abs(s.phase) +
    '°)'
  $('#metrics').innerHTML =
    metric('Period', fmt((2 * Math.PI) / s.freq) + ' rad') +
    metric('Sine at θ', fmt(s.amp * Math.sin(theta))) +
    metric('Cosine at θ', fmt(s.amp * Math.cos(theta))) +
    metric('Angle', fmt(s.angle, 0) + '°')
  $('#snippet').textContent = trigCode(s)
  draw()
  drawUnitCircle()
}
function drawTrig() {
  let s = state.trig,
    k = (s.phase * Math.PI) / 180,
    theta = (s.angle * Math.PI) / 180
  const f = (x) => s.amp * Math.sin(s.freq * x + k),
    g = (x) => s.amp * Math.cos(s.freq * x + k)
  base(0, 2 * Math.PI, -s.amp * 1.4, s.amp * 1.4)
  curve(f, 0, 2 * Math.PI, '#1672dd', 3)
  curve(g, 0, 2 * Math.PI, '#12a99b', 2, [6, 4])
  line({ x: theta, y: view.ymin }, { x: theta, y: view.ymax }, '#ed9840', 1.5, [5, 4])
  point(theta, f(theta), '#d88827', 'sin = ' + fmt(f(theta)))
  end()
}
function drawUnitCircle() {
  let el = $('#unit')
  if (!el) return
  let c = el.getContext('2d'),
    w = el.width,
    h = el.height,
    ox = 110,
    oy = 105,
    r = 75,
    s = state.trig,
    t = ((s.freq * s.angle + s.phase) * Math.PI) / 180,
    px = ox + r * Math.cos(t),
    py = oy - r * Math.sin(t)
  c.clearRect(0, 0, w, h)
  c.fillStyle = '#f4f7fb'
  c.fillRect(0, 0, w, h)
  function l(x, y, X, Y, col, width = 1) {
    c.beginPath()
    c.strokeStyle = col
    c.lineWidth = width
    c.moveTo(x, y)
    c.lineTo(X, Y)
    c.stroke()
  }
  l(20, oy, 200, oy, '#a3b4c6')
  l(ox, 15, ox, 195, '#a3b4c6')
  c.strokeStyle = '#8298b3'
  c.lineWidth = 1.5
  c.beginPath()
  c.arc(ox, oy, r, 0, 7)
  c.stroke()
  l(ox, oy, px, oy, '#12a99b', 3)
  l(px, oy, px, py, '#1672dd', 3)
  l(ox, oy, px, py, '#ed9840', 2)
  c.fillStyle = '#ed9840'
  c.beginPath()
  c.arc(px, py, 5, 0, 7)
  c.fill()
  c.font = 'bold 14px system-ui'
  c.fillStyle = '#29425f'
  c.fillText('Unit circle', 220, 50)
  c.font = '13px system-ui'
  c.fillStyle = '#64748b'
  c.fillText('Effective angle', 220, 75)
  c.fillStyle = '#29425f'
  c.fillText(fmt((s.freq * s.angle + s.phase) % 360) + '°', 220, 94)
  c.fillStyle = '#12a99b'
  c.fillText('cos = ' + fmt(Math.cos(t)), 220, 126)
  c.fillStyle = '#1672dd'
  c.fillText('sin = ' + fmt(Math.sin(t)), 220, 148)
}
function calculusCode(s) {
  return (
    'import sympy as sp\nx = sp.symbols("x")\nf = x**2\nprint("Derivative:", sp.diff(f, x))\nprint("Slope at x = ' +
    fmt(s.x) +
    ' : ", sp.diff(f, x).subs(x, ' +
    s.x +
    '))\nprint("Integral 0 to 2:", sp.integrate(f, (x,0,2)))\nn = ' +
    s.n +
    '\ndx = 2/n\nprint("Midpoint estimate:", sum(((i+0.5)*dx)**2*dx for i in range(n)))'
  )
}
function calculus() {
  let s = state.calculus
  shell(
    'Derivative and integral',
    'f(x) = x²',
    key('Function', '#1672dd') + key('Tangent', '#ed9840') + key('Midpoint rectangles', '#12a99b'),
    '<h2>Calculus controls</h2>' +
      slider('cx', 'Tangent position x', -2, 3, 0.1, s.x) +
      slider('n', 'Number of rectangles', 1, 50, 1, s.n) +
      check('tangent', 'Show tangent line', s.tangent) +
      check('area', 'Show integral approximation', s.area) +
      '<hr class="divider"><div class="formula">f′(x) = 2x</div><div id="metrics" class="metrics"></div>',
    '<h2>Two fundamental ideas</h2><p>A derivative tells how quickly a function changes at a point. An integral measures accumulated change or area. Here the exact area under x² from 0 to 2 is 8/3. Midpoint rectangles approximate that area.</p><div class="callout">Challenge: increase the rectangles from 1 to 50 and compare the estimate with the exact result.</div>',
    calculusCode(s),
  )
  bindSlider('cx', s, 'x', updateCalculus)
  bindSlider('n', s, 'n', updateCalculus)
  bindCheck('area', s, 'area', updateCalculus)
  bindCheck('tangent', s, 'tangent', updateCalculus)
  updateCalculus()
}
function integral(s) {
  let dx = 2 / s.n
  return Array.from({ length: s.n }, (_, i) => ((i + 0.5) * dx) ** 2 * dx).reduce((a, b) => a + b, 0)
}
function updateCalculus() {
  let s = state.calculus,
    a = integral(s)
  $('#metrics').innerHTML =
    metric('Tangent slope', fmt(2 * s.x)) +
    metric('Exact area', '8/3') +
    metric('Midpoint sum', fmt(a, 5)) +
    metric('Absolute error', fmt(Math.abs(8 / 3 - a), 5))
  $('#snippet').textContent = calculusCode(s)
  draw()
}
function drawCalculus() {
  let s = state.calculus
  base(-3.2, 3.5, -2, 12.5)
  if (s.area) {
    let dx = 2 / s.n
    for (let i = 0; i < s.n; i++) {
      let x = i * dx,
        y = ((i + 0.5) * dx) ** 2
      ctx.fillStyle = '#12a99b29'
      ctx.strokeStyle = '#12a99b'
      ctx.lineWidth = 0.8
      let px = view.sx(x),
        py = view.sy(y),
        w = view.sx(x + dx) - px,
        h = view.sy(0) - py
      ctx.fillRect(px, py, w, h)
      ctx.strokeRect(px, py, w, h)
    }
  }
  curve((x) => x * x, -3.2, 3.5, '#1672dd')
  if (s.tangent) {
    curve((x) => 2 * s.x * (x - s.x) + s.x * s.x, -3.2, 3.5, '#ed9840', 2)
    point(s.x, s.x * s.x, '#d88827', 'Slope = ' + fmt(2 * s.x))
  }
  end()
}
function affine(cs) {
  let [A, B, C] = cs,
    dx1 = B.x - A.x,
    dy1 = B.y - A.y,
    dx2 = C.x - A.x,
    dy2 = C.y - A.y,
    dr1 = B.r - A.r,
    dr2 = C.r - A.r,
    det = dx1 * dy2 - dy1 * dx2
  if (Math.abs(det) < 1e-8) return null
  let a = (dr1 * dy2 - dy1 * dr2) / det,
    b = (dx1 * dr2 - dr1 * dx2) / det,
    c = A.r - a * A.x - b * A.y,
    g = Math.hypot(a, b)
  return { a, b, c, g }
}
function spatial() {
  let s = state.spatial
  shell(
    'Spatial construction',
    'Rotate the model with the sliders or drag to orbit',
    key('Spheres', '#1672dd', true) +
      key('Tangent planes', '#12a99b') +
      key('Intersection line', '#884dd1'),
    '<h2>Camera & layers</h2>' +
      slider('yaw', 'Rotation', -180, 180, 1, s.yaw, '°') +
      slider('pitch', 'Elevation', 5, 80, 1, s.pitch, '°') +
      slider('zoom', 'Zoom', 0.6, 1.8, 0.05, s.zoom) +
      check('planes', 'Show tangent planes', s.planes) +
      check('line', 'Show intersection line', s.line) +
      '<hr class="divider"><div id="spatial-note"></div><button class="outline small" style="width:100%;margin-top:14px" id="default-geometry">Use default circle geometry</button>',
    '<h2>From 3D geometry to a 2D line</h2><p>Replace the three circles with spheres whose centers lie in the xy-plane. When the affine radius gradient is shorter than 1, the two planes z = ±R(x,y)/√(1 − |∇R|²) are tangent to all three spheres. Their common intersection lies in z = 0, on R = 0. Each pair’s external center therefore lies on that same line.</p><div class="callout">This 3D construction requires the displayed nondegeneracy condition. The 2D affine proof is more general.</div>',
    mongeCode(),
    '3D PROJECTION',
  )
  ;['yaw', 'pitch', 'zoom'].forEach((k) => bindSlider(k, s, k, updateSpatial, k === 'zoom' ? '' : '°'))
  bindCheck('planes', s, 'planes', updateSpatial)
  bindCheck('line', s, 'line', updateSpatial)
  $('#default-geometry').onclick = () => {
    state.monge = copy(initial.monge)
    updateSpatial()
  }
  canvas.style.cursor = 'grab'
  let start = null
  canvas.onpointerdown = (e) => {
    start = { x: e.clientX, y: e.clientY, yaw: s.yaw, pitch: s.pitch }
    canvas.setPointerCapture(e.pointerId)
    canvas.style.cursor = 'grabbing'
  }
  canvas.onpointermove = (e) => {
    if (!start) return
    s.yaw = ((start.yaw + (e.clientX - start.x) * 0.5 + 540) % 360) - 180
    s.pitch = Math.max(5, Math.min(80, start.pitch + (e.clientY - start.y) * 0.4))
    ;['yaw', 'pitch'].forEach((k) => {
      $('#' + k).value = s[k]
      $('#' + k + '-val').textContent = fmt(s[k], 0) + '°'
    })
    updateSpatial()
  }
  canvas.onpointerup = canvas.onpointercancel = () => {
    start = null
    canvas.style.cursor = 'grab'
  }
  updateSpatial()
  // JavaScript has drawn the view. Rust takes over as soon as it has loaded.
  if (!paintScene)
    loadPainter().then((painter) => {
      paintScene = painter
      draw()
    })
}
function updateSpatial() {
  let a = affine(state.monge.circles)
  $('#spatial-note').innerHTML =
    a && a.g < 1 - 1e-8 && a.g > 1e-8
      ? '<div class="formula small-formula">R = ' +
        fmt(a.a, 3) +
        'x ' +
        (a.b < 0 ? '− ' : '+ ') +
        fmt(Math.abs(a.b), 3) +
        'y ' +
        (a.c < 0 ? '− ' : '+ ') +
        fmt(Math.abs(a.c), 3) +
        '</div><div class="metrics">' +
        metric('|∇R|', fmt(a.g, 4)) +
        metric('Tangent planes', 'Valid') +
        '</div><div class="callout">The purple line is where both planes intersect.</div>'
      : '<div class="callout warn">These circle settings do not give two distinct intersecting tangent planes in this particular 3D construction. Reset circle geometry or use the more general 2D proof.</div>'
  $('#snippet').textContent = mongeCode()
  draw()
}
function drawSpatial() {
  let s = state.spatial,
    cs = state.monge.circles,
    a = affine(cs),
    good = a && a.g < 1 - 1e-8 && a.g > 1e-8
  ctx.clearRect(0, 0, W, H)
  ctx.fillStyle = '#f8fafc'
  ctx.fillRect(0, 0, W, H)
  let xmin = Math.min(...cs.map((c) => c.x - c.r)) - 2,
    xmax = Math.max(...cs.map((c) => c.x + c.r)) + 2,
    ymin = Math.min(...cs.map((c) => c.y - c.r)) - 2,
    ymax = Math.max(...cs.map((c) => c.y + c.r)) + 2
  if (good) {
    let p = { x: (-a.c * a.a) / (a.g * a.g), y: (-a.c * a.b) / (a.g * a.g) }
    if (Math.hypot(p.x, p.y) < 30) {
      xmin = Math.min(xmin, p.x - 1)
      xmax = Math.max(xmax, p.x + 1)
      ymin = Math.min(ymin, p.y - 1)
      ymax = Math.max(ymax, p.y + 1)
    }
  }
  let cx = (xmin + xmax) / 2,
    cy = (ymin + ymax) / 2,
    yaw = (s.yaw * Math.PI) / 180,
    pitch = (s.pitch * Math.PI) / 180,
    sc =
      Math.min(
        W / (Math.max(xmax - xmin, ymax - ymin) * 1.5),
        H / (Math.max(xmax - xmin, ymax - ymin) * 1.2),
      ) * s.zoom
  function pr(p) {
    let x = p[0] - cx,
      y = p[1] - cy,
      z = p[2],
      u = x * Math.cos(yaw) - y * Math.sin(yaw),
      v = x * Math.sin(yaw) + y * Math.cos(yaw)
    return [
      W / 2 + u * sc,
      H / 2 - (v * Math.sin(pitch) + z * Math.cos(pitch)) * sc,
      v * Math.cos(pitch) - z * Math.sin(pitch),
    ]
  }
  function poly(points, color, stroke, width = 1) {
    let pp = points.map(pr)
    ctx.beginPath()
    pp.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])))
    ctx.closePath()
    if (color) {
      ctx.fillStyle = color
      ctx.fill()
    }
    if (stroke) {
      ctx.strokeStyle = stroke
      ctx.lineWidth = width
      ctx.stroke()
    }
  }
  function edge(a, b, color, width = 1) {
    let p = pr(a),
      q = pr(b)
    linePx(p[0], p[1], q[0], q[1], color, width)
  }
  let step = Math.max(1, Math.ceil(Math.max(xmax - xmin, ymax - ymin) / 15))
  // Rust measures depth at every pixel. The labels below use the same camera.
  if (paintScene)
    try {
      const dpr = canvas.width / W
      paintScene(
        ctx,
        [yaw, pitch, sc * dpr, cx, cy, dpr],
        [xmin, xmax, ymin, ymax, step],
        cs.flatMap((c) => [c.x, c.y, c.r]),
        good && s.planes ? [a.a, a.b, a.c] : [],
      )
    } catch (error) {
      console.error('Rust stopped, so JavaScript draws the 3D view.', error)
      paintScene = null
    }
  if (!paintScene) {
    let faces = []
    function addFace(layer, points, fill, stroke) {
      let depth = points.reduce((d, p) => d + pr(p)[2], 0) / points.length
      faces.push({ layer, points, fill, stroke, depth })
    }
    if (good && s.planes) {
      let den = Math.sqrt(1 - a.g * a.g),
        slope = (a.a * Math.sin(yaw) + a.b * Math.cos(yaw)) / den
      for (let sign of [-1, 1]) {
        let z = (x, y) => (sign * (a.a * x + a.b * y + a.c)) / den
        // Every ball touches this plane from the same side, so the plane is in
        // front of all of them or behind all of them. It also crosses the floor
        // at the purple line. Only Rust draws that part exactly.
        let front = sign * Math.sin(pitch) + slope * Math.cos(pitch) > 0
        addFace(
          front ? 2 : -2,
          [
            [xmin, ymin, z(xmin, ymin)],
            [xmax, ymin, z(xmax, ymin)],
            [xmax, ymax, z(xmax, ymax)],
            [xmin, ymax, z(xmin, ymax)],
          ],
          sign > 0 ? '#1cb6ab26' : '#4c8ce526',
          sign > 0 ? '#139b91' : '#4b80ca',
        )
      }
    }
    cs.forEach((c, i) => {
      function sphere(t, p) {
        return [
          c.x + c.r * Math.sin(t) * Math.cos(p),
          c.y + c.r * Math.sin(t) * Math.sin(p),
          c.r * Math.cos(t),
        ]
      }
      let rgb = [
        [22, 114, 221],
        [18, 169, 155],
        [237, 152, 64],
      ][i]
      for (let k = 0; k < 18; k++)
        for (let j = 0; j < 28; j++) {
          let t = (k * Math.PI) / 18,
            t2 = ((k + 1) * Math.PI) / 18,
            p = (j * 2 * Math.PI) / 28,
            p2 = ((j + 1) * 2 * Math.PI) / 28
          let normal = [
              Math.sin((t + t2) / 2) * Math.cos((p + p2) / 2),
              Math.sin((t + t2) / 2) * Math.sin((p + p2) / 2),
              Math.cos((t + t2) / 2),
            ],
            shade = 0.62 + 0.38 * Math.max(0, normal[0] * 0.35 - normal[1] * 0.4 + normal[2] * 0.8)
          let fill = 'rgb(' + rgb.map((v) => Math.round(v * shade + 30 * (1 - shade))).join(',') + ')'
          addFace(k < 9 ? 1 : -1, [sphere(t, p), sphere(t, p2), sphere(t2, p2), sphere(t2, p)], fill, fill)
        }
    })
    faces.sort((a, b) => a.layer - b.layer || b.depth - a.depth)
    let show = (faces) => faces.forEach((f) => poly(f.points, f.fill, f.stroke, 0.45))
    // The glass floor lies between the lower and the upper half of every ball.
    show(faces.filter((f) => f.layer < 0))
    poly(
      [
        [xmin, ymin, 0],
        [xmax, ymin, 0],
        [xmax, ymax, 0],
        [xmin, ymax, 0],
      ],
      '#d6e2ec80',
      '#afc1d399',
    )
    for (let x = Math.ceil(xmin); x < xmax; x += step) edge([x, ymin, 0], [x, ymax, 0], '#afc1d399')
    for (let y = Math.ceil(ymin); y < ymax; y += step) edge([xmin, y, 0], [xmax, y, 0], '#afc1d399')
    show(faces.filter((f) => f.layer > 0))
  }
  if (good && s.line) {
    let p = [(-a.c * a.a) / (a.g * a.g), (-a.c * a.b) / (a.g * a.g), 0],
      ux = -a.b / a.g,
      uy = a.a / a.g,
      L = Math.max(xmax - xmin, ymax - ymin) * 1.1
    edge([p[0] - ux * L, p[1] - uy * L, 0], [p[0] + ux * L, p[1] + uy * L, 0], '#884dd1', 3)
    let hs = pairs.map(([i, j]) => center(cs[i], cs[j]))
    hs.forEach((h, i) => {
      if (!h) return
      let p = pr([h.x, h.y, 0])
      if (p[0] < 5 || p[0] > W - 5 || p[1] < 5 || p[1] > H - 5) return
      ctx.fillStyle = '#884dd1'
      ctx.beginPath()
      ctx.arc(p[0], p[1], 4, 0, 7)
      ctx.fill()
      ctx.font = 'bold 11px system-ui'
      ctx.fillText('H' + ['AB', 'AC', 'BC'][i], p[0] + 7, p[1] - 7)
    })
  }
  cs.forEach((c, i) => {
    let p = pr([c.x, c.y, c.r])
    ctx.fillStyle = '#29425f'
    ctx.font = 'bold 13px system-ui'
    ctx.textAlign = 'center'
    ctx.fillText(names[i], p[0], p[1] - 9)
  })
  ctx.fillStyle = '#63778a'
  ctx.font = '12px system-ui'
  ctx.textAlign = 'left'
  ctx.fillText('xy-plane · orthographic projection', 13, 19)
}
const examples = {
  triangles: triangleProgram,
  algebra: () => algebraCode(state.algebra),
  monge: () => mongeCode(),
  pythagoras: () => pythagorasCode(state.pythagoras),
  trig: () => trigCode(state.trig),
  calculus: () => calculusCode(state.calculus),
  plot: () =>
    'import numpy as np\nimport matplotlib.pyplot as plt\n\nx = np.linspace(-5, 5, 200)\ny = x**2 - 4\nplt.figure(figsize=(6, 4))\nplt.plot(x, y, label="y = x² - 4")\nplt.axhline(0, color="gray")\nplt.axvline(0, color="gray")\nplt.scatter([-2, 2], [0, 0], color="red", label="Roots")\nplt.grid(True)\nplt.legend()\nplt.xlabel("x")\nplt.ylabel("y")\nprint("Exact roots: -2 and 2")',
  hello: () =>
    'print("Hello, Math-Lab!")\n\n# Change the numbers below and run again.\na = 6\nb = 3\nprint("Sum:", a + b)\nprint("Product:", a * b)\nprint("Power:", a ** b)',
}
function python() {
  if (!pythonCode) pythonCode = examples[state.python.example]?.() || examples.algebra()
  $('#content').innerHTML =
    '<div class="python-layout"><section class="code-panel"><div class="code-head"><h2>Python editor</h2><span class="chip">EDITABLE</span></div><div style="padding:0 18px 10px"><label for="example" class="hint">Choose an example</label><select id="example" class="select"><option value="triangles">Triangles · Area proof with SymPy</option><option value="hello">Getting started · Python basics</option><option value="algebra">Algebra · SymPy</option><option value="monge">Geometry · NumPy</option><option value="pythagoras">Pythagorean theorem · SymPy</option><option value="trig">Trigonometry · NumPy</option><option value="calculus">Calculus · SymPy</option><option value="plot">Plotting · Matplotlib</option></select></div><textarea id="editor" spellcheck="false" aria-label="Python source code"></textarea><div class="python-actions"><button id="run" class="primary">▶ Run Python</button><button id="stop" class="outline small">Stop</button><span id="python-state"></span></div></section><section class="panel"><h2>Output</h2><p class="hint" style="margin:4px 0 14px">Results from the local Python runtime</p><div class="output" id="output" role="status"></div><img id="plot-image" class="plot-image hidden" alt="Matplotlib chart output"><div class="callout">The first run downloads Python and requested packages. Depending on your connection, it may take a little while. A worker runs your code locally in this browser.</div></section><section class="insight wide"><h2>Learn by changing code</h2><p>Start with the basics example, modify one line at a time, and predict the result. SymPy handles exact algebra, NumPy provides numerical arrays, and Matplotlib draws figures. The live experiments use JavaScript for instant response; the workspace lets you learn the equivalent Python code.</p></section></div>'
  if (state.python.example === 'triangles') {
    $('.python-layout .insight').innerHTML =
      '<h2>Where did x go?</h2><p>The perpendicular splits the base into lengths x and b − x. Each piece is half of a rectangle. Add their areas and SymPy cancels the x terms. Try changing one point, then run the code again.</p><button class="tool" style="margin-top:12px" data-module="triangles">← Back to your triangle</button>'
  }
  $('#example').value = state.python.example
  $('#editor').value = pythonCode
  $('#editor').oninput = (e) => (pythonCode = e.target.value)
  $('#example').onchange = (e) => {
    state.python.example = e.target.value
    pythonCode = examples[e.target.value]()
    runOutput = lastPlot = lastStatus = ''
    python()
  }
  $('#run').onclick = runPython
  $('#stop').onclick = stopPython
  showPythonResult()
}
function showPythonResult() {
  if (active !== 'python') return
  $('#output').textContent = runOutput || 'Run an example to see the result here.'
  $('#python-state').textContent = lastStatus || (worker ? 'Python workspace ready' : 'Runtime not loaded')
  $('#example').disabled = working
  $('#run').disabled = working
  $('#stop').disabled = !working
  $('#reset').disabled = working
  let img = $('#plot-image')
  img.classList.toggle('hidden', !lastPlot)
  if (lastPlot) img.src = 'data:image/png;base64,' + lastPlot
  else img.removeAttribute('src')
}
function runPython() {
  if (working) return
  working = true
  runOutput = ''
  lastPlot = ''
  lastStatus = 'Starting Python…'
  showPythonResult()
  try {
    if (!worker) {
      worker = new Worker('python-worker.js')
      worker.onmessage = ({ data }) => {
        if (data.type === 'status') {
          lastStatus = data.text
        } else if (data.type === 'result') {
          runOutput = data.output
          lastPlot = data.plot || ''
          lastStatus = 'Execution complete'
          working = false
        } else if (data.type === 'error') {
          runOutput =
            (data.output || '') +
            '\n' +
            data.text +
            '\n\nIf the runtime failed to download, check your internet connection and try again.'
          lastStatus = 'Execution failed'
          working = false
        }
        showPythonResult()
      }
      worker.onerror = (e) => {
        working = false
        runOutput = 'Python worker could not start: ' + (e.message || 'check browser or network settings')
        lastStatus = 'Execution failed'
        worker.terminate()
        worker = null
        showPythonResult()
      }
    }
    worker.postMessage({ code: pythonCode })
  } catch (e) {
    working = false
    lastStatus = 'Execution failed'
    runOutput = String(e)
    showPythonResult()
  }
}
function stopPython() {
  worker?.terminate()
  worker = null
  working = false
  lastStatus = 'Stopped'
  runOutput = 'Python execution stopped. Run again to restart the runtime.'
  showPythonResult()
}
function draw() {
  if (!ctx || !W || !H || active === 'python') return
  ;(
    ({
      algebra: drawAlgebra,
      monge: drawMonge,
      pythagoras: drawPythagoras,
      trig: drawTrig,
      calculus: drawCalculus,
      spatial: drawSpatial,
    })[active] || (() => {})
  )()
}
function render() {
  drag = null
  canvas = null
  ctx = null
  ;({ triangles, algebra, monge, pythagoras, trig, calculus, spatial, python })[active]()
}
selectModule(location.hash.slice(1) || 'triangles', false)
