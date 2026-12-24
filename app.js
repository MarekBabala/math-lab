import { triangles, leaveTriangles, triangleProgram } from './triangles.js'
import { loadPainter } from './kernel.js'
import {
  ink,
  purple,
  gray,
  marks,
  words,
  ctx,
  W,
  H,
  view,
  openPaper,
  closePaper,
  sharpen,
  showGrid,
  gridShown,
  margins,
  clear,
  setView,
  sheet,
  gap,
  spread,
  dots,
  axis,
  number,
  ticks,
  writeNumbers,
  at,
  corners,
  line,
  path,
  curve,
  disc,
  dot,
  text,
  tag,
  handle,
  fillTrack,
} from './paper.js'

const $ = (q) => document.querySelector(q)
const modules = {
  triangles: {
    heading: 'The Magic of Triangles',
    description: 'Drag a corner or draw your own triangle to discover what stays the same.',
  },
  algebra: {
    heading: 'Quadratic explorer',
    description: 'Explore how changing coefficients transforms a parabola and its roots.',
  },
  monge: {
    heading: 'Monge’s three-circle theorem',
    description: 'Construct common tangents and discover why three special points lie on one line.',
  },
  pythagoras: {
    heading: 'Pythagorean theorem',
    description:
      'Build a right triangle, compare the areas of its squares, and discover a visual proof of a² + b² = c².',
  },
  trig: {
    heading: 'Trigonometry explorer',
    description: 'Connect circular motion to sine waves, amplitude, frequency and phase.',
  },
  calculus: {
    heading: 'Calculus explorer',
    description: 'See the slope of a tangent and how rectangles approximate an integral.',
  },
  spatial: {
    heading: 'Monge’s theorem in 3D',
    description:
      'Explore the classical proof: three spheres, two tangent planes, and their line of intersection.',
  },
  python: {
    heading: 'Python workspace',
    description:
      'Experiment with real Python, symbolic mathematics, numerical arrays and plotting inside your browser.',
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
  pythagoras: { a: 3, b: 4, step: 2, challenge: 0 },
  trig: { amp: 1, freq: 1, phase: 0, angle: 45, play: false },
  calculus: { x: 1.5, n: 8, area: true, tangent: true },
  spatial: { yaw: 30, pitch: 27, zoom: 1, planes: true, line: true },
  python: { example: 'algebra' },
}
const copy = (o) => JSON.parse(JSON.stringify(o))
const clamp = (low, x, high) => Math.max(low, Math.min(high, x))
let state = copy(initial),
  active = 'algebra',
  frame,
  rest,
  worker,
  working = false,
  runOutput = '',
  pythonCode = '',
  lastPlot = '',
  lastStatus = '',
  paintScene,
  // The handles of the open lesson, and the start time of its animation.
  grips = [],
  began = 0
const fmt = (n, d = 2) => (Number.isFinite(n) ? (Math.abs(n) < 1e-8 ? '0' : String(+n.toFixed(d))) : '—')
// The same number with a proper minus sign, for people instead of Python.
const show = (n, d) => fmt(n, d).replace('-', '−')
const safe = (s) =>
  String(s).replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  )

function selectModule(id, updateHash = true) {
  if (!Object.hasOwn(modules, id)) id = 'triangles'
  if (active === 'trig') state.trig.play = false
  if (active === 'triangles') leaveTriangles()
  active = id
  const m = modules[id]
  document.title = 'Math-Lab · ' + m.heading
  document.querySelectorAll('.nav-button[data-module]').forEach((el) => {
    const current = el.dataset.module === id
    el.classList.toggle('active', current)
    if (current) el.setAttribute('aria-current', 'page')
    else el.removeAttribute('aria-current')
  })
  $('#heading').textContent = m.heading
  $('#description').textContent = m.description
  $('#open-python').hidden = id === 'python'
  $('#open-python').disabled = false
  $('#open-python span').textContent = id === 'triangles' ? 'Python proof' : 'Open in Python'
  $('.sidebar').classList.remove('open')
  $('#tri-lab').hidden = id !== 'triangles'
  $('#content').hidden = id === 'triangles'
  $('#content').replaceChildren()
  if (updateHash && location.hash !== '#' + id) history.pushState(null, '', '#' + id)
  render()
  window.scrollTo(0, 0)
}
$('#shade').onclick = () => $('.sidebar').classList.remove('open')
$('#menu').onclick = () => $('.sidebar').classList.toggle('open')
$('#help').onclick = () => {
  $('.sidebar').classList.remove('open')
  $('#guide').showModal()
}
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') $('#shade').click()
})
function openPython() {
  if (!working) {
    runOutput = lastPlot = lastStatus = ''
    pythonCode = active === 'triangles' ? triangleProgram() : $('#snippet').textContent
    state.python.example = active === 'spatial' ? 'monge' : active
  }
  selectModule('python')
}
$('#open-python').onclick = openPython
document.addEventListener('click', (e) => {
  const link = e.target.closest('[data-module]')
  if (link) {
    e.preventDefault()
    selectModule(link.dataset.module)
  } else if (e.target.closest('[data-python]')) openPython()
  else if (e.target.closest('[data-fullscreen]')) {
    if (document.fullscreenElement) document.exitFullscreen()
    // A browser may refuse. Then the page stays as it is.
    else
      e.target
        .closest('.tri-layout')
        .requestFullscreen()
        .catch(() => {})
  }
})
document.documentElement.classList.toggle('no-fullscreen', !document.fullscreenEnabled)
document.addEventListener('fullscreenchange', () =>
  document
    .querySelectorAll('[data-fullscreen]')
    .forEach((b) => b.setAttribute('aria-pressed', !!document.fullscreenElement)),
)
window.addEventListener('hashchange', () => selectModule(location.hash.slice(1), false))

// Small pieces of the page.
const icon = (name) => $('#icons').content.querySelector('[data-icon=' + name + ']').innerHTML
const slider = (id, label, min, max, step, value, unit = '', color = '') =>
  `<div class="param" ${color && `style="--t:${color}"`}><label for="${id}">${label}</label>
  <output id="${id}-val" for="${id}">${show(value)}${unit}</output>
  <input type="range" id="${id}" min="${min}" max="${max}" step="${step}" value="${value}"></div>`
const key = (label, color) => `<span class="key" style="--t:${color}">${label}</span>`
const layer = (id, label, color, on) =>
  `<label class="tool layer" style="--t:${color}"><input id="${id}" type="checkbox" ${on ? 'checked' : ''}>${label}</label>`
const formulaBox = (html, length) => `<div class="formula" style="--n:${length}">${html}</div>`
const measures = (...items) =>
  `<div class="measures">${items.map(([label, value, color]) => `<div style="--n:${value.length}"><span>${label}</span><b style="color:${color}">${value}</b></div>`).join('')}</div>`
const facts = (...rows) =>
  `<dl class="facts">${rows.map(([label, value]) => `<div><dt>${label}</dt><dd>${value}</dd></div>`).join('')}</dl>`

function shell({ layers = '', panel, tip, picture, insight, actions = '' }) {
  $('#content').replaceChildren($('#lesson').content.cloneNode(true))
  $('#layers').innerHTML = layers
  $('#panel').innerHTML = panel
  $('#tip').textContent = tip
  $('#insight').innerHTML = insight
  $('#ask-actions').innerHTML = actions
  $('#graph').setAttribute('aria-label', picture)
  $('#grid').setAttribute('aria-pressed', gridShown())
  $('#grid').onclick = () => {
    showGrid(!gridShown())
    $('#grid').setAttribute('aria-pressed', gridShown())
  }
  $('#reset').onclick = () => {
    state[active] = copy(initial[active])
    render()
  }
  document.querySelectorAll('#panel [type=range]').forEach(fillTrack)
  openPaper($('#graph'), draw)
}
// The challenge strip turns green as soon as the drawing answers its question.
function ask(question, answer) {
  $('#content .mission').classList.toggle('solved', !!answer)
  const say = (el, words) => el.textContent === words || (el.textContent = words)
  say($('#ask-label'), answer ? 'You got it!' : 'Try it yourself')
  say($('#ask'), answer || question)
}
document.addEventListener('input', (e) => e.target.type === 'range' && fillTrack(e.target))
function setSlider(id, value, unit = '', d) {
  $('#' + id).value = value
  $('#' + id + '-val').textContent = show(value, d) + unit
  fillTrack($('#' + id))
}
function bindSlider(id, object, prop, update, unit = '') {
  $('#' + id).addEventListener('input', (e) => {
    object[prop] = +e.target.value
    $('#' + id + '-val').textContent = show(object[prop]) + unit
    update()
  })
}
function bindCheck(id, object, prop, update) {
  $('#' + id).onchange = (e) => {
    object[prop] = e.target.checked
    update()
  }
}
const stepper = (steps) =>
  `<ol class="steps" aria-label="Proof steps">${steps.map(([title], i) => `<li><button data-step="${i + 1}" aria-label="Step ${i + 1}: ${title}">${i + 1}</button></li>`).join('')}</ol>
  <div aria-live="polite"><h2 id="step-title"></h2><p class="explanation" id="step-text"></p></div>`
const stepButtons = () =>
  `<div class="pair"><button class="tool" id="prev">Previous</button><button class="primary" id="next"></button></div>`
function bindSteps(s, steps, update) {
  const go = (step) => {
    s.step = step
    began = performance.now()
    update()
  }
  document.querySelectorAll('[data-step]').forEach((b) => (b.onclick = () => go(+b.dataset.step)))
  $('#prev').onclick = () => go(s.step - 1)
  $('#next').onclick = () => go(Math.min(steps.length, s.step + 1))
}
function showStep(s, steps, last) {
  $('#step-title').textContent = steps[s.step - 1][0]
  $('#step-text').innerHTML = steps[s.step - 1][1]
  document.querySelectorAll('[data-step]').forEach((b) => {
    const step = +b.dataset.step
    b.classList.toggle('done', step < s.step)
    if (step === s.step) b.setAttribute('aria-current', 'step')
    else b.removeAttribute('aria-current')
  })
  const end = s.step === steps.length
  $('#prev').disabled = s.step === 1
  $('#next').disabled = end && !last
  $('#next').innerHTML = end && last ? icon('reset') + last : 'Next step' + icon('next')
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
  const s = state.algebra
  shell({
    layers:
      key('Function', purple) +
      layer('roots', 'Real roots', marks[1], s.roots) +
      layer('vertex', 'Vertex', marks[0], s.vertex),
    panel:
      '<h2>Coefficients</h2><div class="result" id="numbers"></div><div class="params">' +
      slider('a', 'a · Curvature', -3, 3, 0.25, s.a) +
      slider('b', 'b · Linear term', -6, 6, 0.25, s.b) +
      slider('c', 'c · Constant', -8, 8, 0.25, s.c) +
      '</div>',
    tip: 'Drag the orange vertex or use the sliders',
    picture: 'Graph of the parabola with its real roots and its vertex.',
    insight:
      '<h2>What to look for</h2><p>The coefficient <b>a</b> changes curvature and opening direction, <b>b</b> shifts the vertex, and <b>c</b> determines the y-intercept. The discriminant <span class="math">Δ = b² − 4ac</span> tells you how many real roots a quadratic has.</p>',
  })
  grips = [
    handle('Move the vertex', marks[0], (x, y) => {
      // Keep the curvature and find the b and c that put the vertex there.
      const quarter = (v, most) => clamp(-most, Math.round(v * 4) / 4, most)
      s.b = quarter(-2 * s.a * x, 6)
      s.c = quarter(y + (s.b * s.b) / (4 * s.a), 8)
      setSlider('b', s.b)
      setSlider('c', s.c)
      updateAlgebra()
    }),
  ]
  ;['a', 'b', 'c'].forEach((k) => bindSlider(k, s, k, updateAlgebra))
  bindCheck('roots', s, 'roots', updateAlgebra)
  bindCheck('vertex', s, 'vertex', updateAlgebra)
  updateAlgebra()
}
function updateAlgebra() {
  const s = state.algebra,
    d = s.b * s.b - 4 * s.a * s.c,
    r = roots(s),
    vx = -s.b / (2 * s.a),
    everywhere = !s.a && !s.b && !s.c,
    equation = formula(s)
  $('#numbers').innerHTML =
    formulaBox(equation, equation.length) +
    measures(
      ['Real roots', everywhere ? 'All x' : r.map((x) => show(x)).join(', ') || 'None', words[1]],
      ['Vertex', s.a ? '(' + show(vx) + ', ' + show(s.a * vx * vx + s.b * vx + s.c) + ')' : 'None', words[0]],
    ) +
    facts(['Discriminant', s.a ? show(d) : 'N/A'], ['y-intercept', show(s.c)])
  $('#state').textContent = !s.a
    ? s.b
      ? 'Linear equation'
      : s.c
        ? 'Constant: no roots'
        : 'Identity: every x is a root'
    : d < 0
      ? 'No real roots'
      : d === 0
        ? 'One repeated real root'
        : 'Two real roots'
  ask(
    'Change the sliders until the graph has exactly one real root. What happens to the discriminant?',
    s.a && d === 0 && 'The discriminant is 0, and the parabola only touches the x-axis.',
  )
  showCode(algebraCode(s))
  draw()
}
function drawAlgebra() {
  const s = state.algebra,
    r = roots(s),
    v = s.a ? -s.b / (2 * s.a) : 0,
    f = (x) => s.a * x * x + s.b * x + s.c,
    reach = Math.min(40, Math.max(6, ...r.map(Math.abs), Math.abs(v) + 2))
  sheet([-reach, reach], [Math.min(-8, f(v) - 2, s.c - 2), Math.max(12, f(v) + 2, s.c + 2)])
  const vertex = s.vertex && s.a
  if (vertex) line(at(v, view.iy(0)), at(v, view.iy(H)), marks[0], 1.6, { dash: [6, 6] })
  curve(f, view.ix(0), view.ix(W), purple)
  const up = s.a >= 0 ? 1 : -1
  if (s.roots)
    r.forEach((x, i) => {
      const [px, py] = at(x, 0),
        value = 'x = ' + show(x)
      dot([px, py], marks[1])
      if (s.a && r.length === 1) tag(value, px, py - up * 34, words[1])
      else if (i || !s.a) tag(value, px + 10, py + up * 26, words[1], 'left')
      else tag(value, px - 10, py + up * 26, words[1], 'right')
    })
  grips[0](vertex ? at(v, f(v)) : null)
  if (vertex) {
    const [px, py] = at(v, f(v))
    tag('(' + show(v) + ', ' + show(f(v)) + ')', px, py + up * 34, words[0])
  }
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
    'For circles centered at A and B with radii r<sub>A</sub> and r<sub>B</sub>, the external center is <span class="math">H = (r<sub>A</sub>B − r<sub>B</sub>A)/(r<sub>A</sub> − r<sub>B</sub>)</span>.',
  ],
  [
    'Observe collinearity',
    'A straight line through the external centers of two pairs also contains the third. The residual measures its distance from the line.',
  ],
  [
    'Why the theorem is true',
    'If the centers are not collinear, there is a unique affine function R(x, y) with <span class="math">R(A) = r<sub>A</sub></span>, <span class="math">R(B) = r<sub>B</sub></span>, <span class="math">R(C) = r<sub>C</sub></span>. At every external center H, <span class="math">R(H) = 0</span>. Since R is nonconstant, <span class="math">R = 0</span> is a single straight line. If the centers are collinear, their external centers are on the same center line.',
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
  const s = state.monge
  shell({
    panel:
      stepper(proof) +
      '<div class="params"><h3>Circle radii</h3>' +
      s.circles
        .map((c, i) => slider('r' + i, 'Circle ' + names[i] + ' radius', 0.3, 2.8, 0.1, c.r, '', words[i]))
        .join('') +
      '</div><p class="note" id="monge-note"></p>' +
      stepButtons(),
    tip: 'Drag the circles to experiment',
    picture: 'Three circles A, B and C with their common tangents.',
    insight:
      '<h2>The theorem</h2><p>For three circles with pairwise common external tangents and distinct radii, the three external centers of similitude are collinear. The numerical measurement illustrates the result; the affine-function argument at step 5 proves it.</p>',
    actions: `<button class="tool" data-module="spatial">${icon('spatial')}Explore the 3D proof</button>`,
  })
  grips = s.circles.map((c, i) =>
    handle('Move circle ' + names[i], marks[i], (x, y) => {
      c.x = clamp(-12, +x.toFixed(2), 12)
      c.y = clamp(-12, +y.toFixed(2), 12)
      updateMonge()
    }),
  )
  s.circles.forEach((c, i) => bindSlider('r' + i, c, 'r', updateMonge))
  bindSteps(s, proof, updateMonge)
  updateMonge()
}
function updateMonge() {
  const s = state.monge,
    g = geometry(),
    parallel = g.hs.some((h) => !h)
  showStep(s, proof)
  $('#monge-note').classList.toggle('warn', g.nested || parallel)
  $('#monge-note').textContent = g.nested
    ? 'One circle is inside or internally tangent to another; the two common external tangents may not exist.'
    : parallel
      ? 'Equal radii give parallel external tangents (no finite intersection).'
      : s.step >= 4
        ? 'Distance from third center to Monge line: ' +
          (g.resid === null ? 'undefined (coincident centers)' : fmt(g.resid, 6)) +
          (g.overlap ? ' · Circles overlap, but external tangents remain possible.' : '')
        : 'The proof is clearest with different-sized, non-overlapping circles.'
  $('#state').textContent = g.nested
    ? 'One circle inside another'
    : parallel
      ? 'Equal radii'
      : g.overlap
        ? 'Overlapping circles'
        : 'Separate circles'
  ask(
    'What happens to the tangents when two circles have the same size?',
    parallel && !g.nested && 'They run parallel. They never meet, so there is no third point.',
  )
  showCode(mongeCode())
  draw()
}
function drawMonge() {
  const s = state.monge,
    { cs, hs, nested } = geometry(),
    far = s.step >= 3 ? hs.filter((h) => h && Math.abs(h.x) < 100 && Math.abs(h.y) < 100) : [],
    xs = [...cs.flatMap((c) => [c.x - c.r, c.x + c.r]), ...far.map((h) => h.x)],
    ys = [...cs.flatMap((c) => [c.y - c.r, c.y + c.r]), ...far.map((h) => h.y)]
  sheet([Math.min(...xs), Math.max(...xs)], [Math.min(...ys), Math.max(...ys)], { equal: true, axes: false })
  // Run a line through two points past the edges of the paper.
  const through = (p, q, color, width, dash) => {
    const [x, y] = at(p.x, p.y),
      [X, Y] = at(q.x, q.y),
      k = (3 * (W + H)) / Math.hypot(X - x, Y - y)
    if (Number.isFinite(k))
      line([x - k * (X - x), y - k * (Y - y)], [x + k * (X - x), y + k * (Y - y)], color, width, { dash })
  }
  if (s.step >= 2)
    pairs.forEach(([i, j], k) => {
      const a = cs[i],
        b = cs[j],
        [dx, dy] = [b.x - a.x, b.y - a.y],
        len = Math.hypot(dx, dy),
        tilt = (a.r - b.r) / len
      if (!(Math.abs(tilt) < 1)) return
      const p = Math.sqrt(1 - tilt * tilt)
      for (const sign of [-1, 1]) {
        const nx = (tilt * dx - sign * p * dy) / len,
          ny = (tilt * dy + sign * p * dx) / len
        through(
          { x: a.x + a.r * nx, y: a.y + a.r * ny },
          { x: b.x + b.r * nx, y: b.y + b.r * ny },
          ['#a89a5a', '#c07f9d', '#6f93cf'][k],
          1.7,
          [7, 6],
        )
      }
    })
  if (s.step >= 4 && !nested && hs.every(Boolean)) through(hs[0], hs[1], ink, 3.5)
  cs.forEach((c, i) => {
    const [x, y] = at(c.x, c.y),
      r = view.sx(c.x + c.r) - x
    disc([x, y], r, marks[i] + '2b', marks[i], 3)
    grips[i]([x, y], 2 * r)
    text(names[i], x, y - (r > 46 ? 32 : r + 18), { size: 21, weight: 780 })
  })
  if (s.step >= 3)
    hs.forEach((h, i) => {
      if (!h) return
      const [x, y] = at(h.x, h.y)
      dot([x, y], ink)
      text('H', x + 15, y - 15, { size: 19, weight: 780, align: 'left' })
      text(['AB', 'AC', 'BC'][i], x + 30, y - 10, { size: 13, align: 'left' })
    })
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
    'The same four triangles fit in a second square of side a + b, leaving two squares of sides a and b. Both outer areas are <span class="math">(a + b)²</span>; each contains triangles totaling 2ab. Subtract that same area from each arrangement: <span class="math">c² = a² + b²</span>.',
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
  const s = state.pythagoras
  shell({
    layers: ['3,4,5', '5,12,13', '6,8,10']
      .map((t) => `<button class="tool" data-triple="${t}">${t.replaceAll(',', '–')}</button>`)
      .join(''),
    panel:
      stepper(pythSteps) +
      '<div class="result" id="numbers"></div><div class="params">' +
      slider('pa', 'Leg a', 1, 15, 0.25, s.a, '', words[0]) +
      slider('pb', 'Leg b', 1, 15, 0.25, s.b, '', words[1]) +
      '</div>' +
      stepButtons(),
    tip: '',
    picture: 'A right triangle with a square on each side.',
    insight:
      '<h2>What the pictures prove</h2><p>The theorem applies to right triangles only. The visual equality of the squares illustrates the theorem; the rearrangement proves it for every positive a and b.</p>',
    actions:
      '<form id="quiz" class="quiz"><label for="answer">Hypotenuse c</label><input id="answer" type="number" min="0" step="any" required placeholder="Your answer"><button class="primary">Check answer</button><button type="button" id="new-triangle" class="tool">New triangle</button></form>',
  })
  const resize = (leg, value) => {
    s[leg] = clamp(1, Math.round(value * 4) / 4, 15)
    setSlider('p' + leg, s[leg])
    updatePythagoras()
  }
  grips = [
    handle('Move endpoint A', marks[0], (x) => resize('a', x)),
    handle('Move endpoint B', marks[1], (x, y) => resize('b', y)),
  ]
  bindSlider('pa', s, 'a', updatePythagoras)
  bindSlider('pb', s, 'b', updatePythagoras)
  bindSteps(s, pythSteps, updatePythagoras)
  document.querySelectorAll('[data-triple]').forEach(
    (b) =>
      (b.onclick = () => {
        const [first, second] = b.dataset.triple.split(',')
        resize('a', first)
        resize('b', second)
      }),
  )
  const quiz = () => {
    const q = pythChallenges[s.challenge]
    ask(`A right triangle has legs of ${q.a} and ${q.b} units. How long is its hypotenuse?`)
    $('#answer').value = ''
  }
  $('#quiz').onsubmit = (e) => {
    e.preventDefault()
    const q = pythChallenges[s.challenge]
    if (Math.abs(q.c - $('#answer').value) < 0.001) ask('', `Correct! √(${q.a}² + ${q.b}²) = ${q.c}.`)
    else
      ask(`Not quite for ${q.a} and ${q.b}. First square the legs and add them; then take the square root.`)
  }
  $('#new-triangle').onclick = () => {
    s.challenge = (s.challenge + 1) % pythChallenges.length
    quiz()
  }
  quiz()
  began = 0
  updatePythagoras()
}
function updatePythagoras() {
  const s = state.pythagoras,
    { a, b } = s,
    c = Math.hypot(a, b),
    squares = [a * a, b * b, c * c].map((v) => show(v, 4))
  showStep(s, pythSteps, 'Replay')
  $('#numbers').innerHTML =
    formulaBox(
      `<span style="color:${words[0]}">${squares[0]}</span> + <span style="color:${words[1]}">${squares[1]}</span> = <span style="color:${words[2]}">${squares[2]}</span>`,
      squares.join('').length + 6,
    ) + `<div class="area-total">Hypotenuse c <strong>${show(c, 4)}</strong></div>`
  $('#state').textContent = Number.isInteger(c) ? 'Whole-number sides' : 'Right triangle'
  $('#tip').textContent =
    s.step <= 2 ? 'Drag A or B · 1 grid space = 1 unit' : 'Identical outer squares and identical triangles'
  showCode(pythagorasCode(s))
  draw()
}
// How far along an animation is between two moments, eased at both ends.
const ease = (t, from, to) => {
  const s = clamp(0, (t - from) / (to - from), 1)
  return s * s * (3 - 2 * s)
}
function drawPythagoras() {
  const { a, b, step } = state.pythagoras,
    c = Math.hypot(a, b),
    cell = (k) => (k > 11 ? 1 : 5)
  if (step > 2) {
    grips.forEach((place) => place(null))
    return drawRearrangement(a, b, c, step === 4)
  }
  const both = step === 2
  // Without the squares, the letter B needs a little room above the triangle.
  sheet(both ? [-b, a + b] : [0, a], both ? [-a, a + b] : [0, b * 1.12], { equal: true, axes: false, cell })
  const shape = (list, ...style) => path(corners(...list), ...style)
  const size = (n) => view.sx(n) - view.sx(0)
  if (both) {
    const squares = [
      [0, 0, a, 0, a, -a, 0, -a],
      [0, 0, 0, b, -b, b, -b, 0],
      [a, 0, 0, b, b, a + b, a + b, a],
    ]
    squares.forEach((list, i) => shape(list, marks[i], 2.5, { fill: marks[i] + '2b' }))
    // A label that does not fit inside its small square moves next to it.
    const area = (n, i, inside, outside, align) => {
      const fits = size(Math.sqrt(n)) > 62
      const [x, y] = fits ? inside : outside
      text('abc'[i] + '² = ' + show(n), x, y, { size: 20, color: words[i], align: fits ? 'center' : align })
    }
    const low = at(a / 2, -a),
      left = at(-b, b / 2)
    area(a * a, 0, at(a / 2, -a / 2), [low[0], low[1] + 18], 'center')
    area(b * b, 1, at(-b / 2, b / 2), [left[0] - 10, left[1]], 'right')
    area(c * c, 2, at((a + b) / 2, (a + b) / 2))
  }
  shape([0, 0, a, 0, 0, b], null, 0, { fill: '#a395ff4d' })
  const corner = Math.min(a, b) * 0.13
  shape([corner, 0, corner, corner, 0, corner], '#8f8aa8', 1.8)
  shape([0, 0, a, 0], marks[0], 5)
  shape([0, 0, 0, b], marks[1], 5)
  shape([a, 0, 0, b], marks[2], 5)
  // Every length lies on its side. Next to a short side there is room only
  // while there are no squares.
  const measure = (i, n, x, y, dx, dy, align) => {
    const value = 'abc'[i] + ' = ' + show(n, 3),
      [px, py] = at(x, y)
    if (size(n) > 130) tag(value, px, py, words[i])
    else if (!both) tag(value, px + dx, py + dy, words[i], align)
  }
  measure(0, a, a / 2, 0, 0, 28, 'center')
  measure(1, b, 0, b * 0.3, -14, 0, 'right')
  measure(2, c, a / 2, b / 2, 14, -14, 'left')
  grips[0](at(a, 0))
  grips[1](at(0, b))
  const [Ax, Ay] = at(a, 0),
    [Bx, By] = at(0, b)
  text('A', Ax + 30, Ay + 6, { size: 21, weight: 780 })
  text('B', Bx - 6, By - 30, { size: 21, weight: 780 })
}
// Two equal outer squares hold the same four triangles. Sliding three of them
// turns the empty square c² into the empty squares a² and b².
function drawRearrangement(a, b, c, both) {
  const { side, top, bottom } = margins,
    total = a + b,
    room = H - top - bottom - 72,
    size = Math.min(room, both ? (W - 2 * side) * 0.46 : W - 2 * side),
    k = size / total,
    gap = k * Math.ceil(44 / k),
    x0 = both ? (W - gap) / 2 - size : (W - size) / 2,
    y0 = top + 36 + (room + size) / 2
  clear()
  setView(
    (x) => x0 + x * k,
    (y) => y0 - y * k,
    (px) => (px - x0) / k,
    (py) => (y0 - py) / k,
  )
  dots(k > 11 ? 1 : 5, k > 11 ? 1 : 5)
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches
  const t = still ? 1 : clamp(0, (performance.now() - began - 350) / 2100, 1)
  if (both && t < 1) {
    cancelAnimationFrame(frame)
    frame = requestAnimationFrame(draw)
  }
  const label = size < 190 ? 13 : 20
  const arrange = (shift, t) => {
    const shape = (list, color, fill, dx = 0, dy = 0) =>
      path(corners(...list.map((v, i) => v + (i % 2 ? dy : shift + dx))), color, 2.4, { fill })
    shape([0, 0, total, 0, total, total, 0, total], '#a9a6c4', '#fff')
    const middle = shift + total / 2,
      name = (n, i, x, y) => text('abc'[i] + '² = ' + show(n), ...at(x, y), { size: label, color: words[i] })
    if (t < 1) shape([a, 0, total, a, b, total, 0, b], marks[2], marks[2] + '2b')
    ctx.globalAlpha = ease(t, 0.85, 1)
    shape([0, 0, a, 0, a, a, 0, a], marks[0], '#ffe9da')
    shape([a, a, total, a, total, total, a, total], marks[1], '#d6f3ef')
    ctx.globalAlpha = 1
    const piece = (list, dx, dy) => shape(list, purple, '#d9d1ffd9', dx, dy)
    piece([total, 0, total, a, a, 0])
    piece([0, 0, a, 0, 0, b], 0, a * ease(t, 0, 0.35))
    piece([total, total, b, total, total, a], -b * ease(t, 0.25, 0.6))
    piece([0, total, 0, b, b, total], a * ease(t, 0.5, 0.85), -b * ease(t, 0.5, 0.85))
    if (t === 0) name(c * c, 2, middle, total / 2)
    if (t === 1) {
      name(a * a, 0, shift + a / 2, a / 2)
      name(b * b, 1, shift + a + b / 2, a + b / 2)
    }
    const [mx, my] = at(middle, total)
    text(t ? 'Two squares: a² + b²' : 'One square: c²', mx, my - 24, { size: size < 190 ? 14 : 17 })
    text('a + b = ' + show(total), mx, y0 + 24, { size: 14, weight: 600, color: gray })
  }
  arrange(0, 0)
  if (!both) return
  arrange(total + gap / k, t)
  text('=', x0 + size + gap / 2, y0 - size / 2, { size: 30, weight: 760 })
}

function trigCode(s) {
  return (
    'import numpy as np\nA, f, phase = ' +
    [s.amp, s.freq, s.phase].join(', ') +
    '\nx = np.linspace(0, 2*np.pi, 9)\ny = A * np.sin(f*x + np.deg2rad(phase))\nprint("x:", np.round(x, 2))\nprint("y:", np.round(y, 2))'
  )
}
function trig() {
  const s = state.trig
  shell({
    layers: key('Sine', purple) + key('Cosine', marks[1]) + key('Sample point', marks[0]),
    panel:
      '<h2>Wave parameters</h2><div class="result" id="numbers"></div><div class="params">' +
      slider('amp', 'Amplitude', 0.25, 3, 0.25, s.amp) +
      slider('freq', 'Frequency', 0.5, 3, 0.25, s.freq) +
      slider('phase', 'Phase shift', -180, 180, 15, s.phase, '°') +
      slider('angle', 'Sample angle', 0, 360, 1, s.angle, '°', words[0]) +
      `</div><button id="spin" class="primary play">${icon('play')}${icon('pause')}<span>Animate angle</span></button>`,
    tip: 'Drag an orange point',
    picture: 'A point on a circle, and the sine and cosine waves it draws.',
    insight:
      '<h2>Why sine waves repeat</h2><p>A rotating point on a circle has coordinates (cos θ, sin θ). Changing amplitude scales the wave, frequency controls how fast it repeats, and phase moves it left or right.</p>',
  })
  const sample = (angle) => {
    s.angle = clamp(0, angle, 360)
    updateTrig()
  }
  grips = [
    handle(
      'Turn the point on the circle',
      marks[0],
      (x, y) => {
        // Turn by the shortest way from where the point is now.
        const now = s.freq * s.angle + s.phase,
          turn = (Math.atan2(y * grips.unit, (x - grips.middle) * grips.scale) * 180) / Math.PI - now
        sample(s.angle + ((((turn % 360) + 540) % 360) - 180) / s.freq)
      },
      0.1,
    ),
    handle('Move the point on the wave', marks[0], (x) => sample((x * 180) / Math.PI), Math.PI / 36),
  ]
  ;['amp', 'freq', 'phase', 'angle'].forEach((k) =>
    bindSlider(k, s, k, updateTrig, ['phase', 'angle'].includes(k) ? '°' : ''),
  )
  $('#spin').onclick = () => {
    s.play = !s.play
    updateTrig()
    let last = performance.now()
    const loop = (now) => {
      if (!s.play || active !== 'trig') return
      s.angle = (s.angle + (now - last) * 0.045) % 360
      last = now
      updateTrig()
      frame = requestAnimationFrame(loop)
    }
    cancelAnimationFrame(frame)
    frame = requestAnimationFrame(loop)
  }
  updateTrig()
}
function updateTrig() {
  const s = state.trig,
    theta = ((s.freq * s.angle + s.phase) * Math.PI) / 180,
    times = (n) => (n === 1 ? '' : fmt(n)),
    wave = `y = ${times(s.amp)}${s.amp === 1 ? '' : ' '}sin(${times(s.freq)}x${s.phase ? (s.phase < 0 ? ' − ' : ' + ') + Math.abs(s.phase) + '°' : ''})`
  setSlider('angle', s.angle, '°', 0)
  $('#spin').classList.toggle('playing', s.play)
  $('#spin span').textContent = s.play ? 'Pause animation' : 'Animate angle'
  $('#numbers').innerHTML =
    formulaBox(wave, wave.length) +
    measures(
      ['Sine at θ', show(s.amp * Math.sin(theta)), words[2]],
      ['Cosine at θ', show(s.amp * Math.cos(theta)), words[1]],
    ) +
    facts(['Period', fmt((2 * Math.PI) / s.freq) + ' rad'])
  $('#state').textContent = 'Effective angle ' + show((s.freq * s.angle + s.phase) % 360, 0) + '°'
  ask(
    'Set the amplitude to 2. How does the highest point change?',
    s.amp === 2 && 'The highest point is now at 2. The amplitude is the height of the wave.',
  )
  showCode(trigCode(s))
  draw()
}
function drawTrig() {
  const s = state.trig,
    { top, bottom } = margins,
    side = W < 560 ? 18 : 32,
    phase = (s.phase * Math.PI) / 180,
    theta = (s.angle * Math.PI) / 180,
    turn = (((s.freq * theta + phase) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI),
    f = (x) => s.amp * Math.sin(s.freq * x + phase),
    g = (x) => s.amp * Math.cos(s.freq * x + phase)
  // The circle and the wave share one scale and one axis. A larger amplitude
  // draws both larger, but gently, so the largest still fits.
  const most = Math.min(0.23 * W, (H - top - bottom) / 2 - 8),
    r = most * (s.amp / 3) ** 0.3,
    unit = r / s.amp,
    x0 = side + 2 * most + (W < 560 ? 26 : 44),
    scale = (W - side - x0) / (2 * Math.PI),
    cell = (scale * Math.PI) / 4,
    cx = x0 - cell * Math.round((x0 - side - most) / cell),
    cy = top + (H - top - bottom) / 2
  setView(
    (x) => x0 + x * scale,
    (y) => cy - y * unit,
    (px) => (px - x0) / scale,
    (py) => (cy - py) / unit,
  )
  grips.unit = unit
  grips.scale = scale
  grips.middle = view.ix(cx)
  clear()
  const row = gap(unit)
  dots(Math.PI / (scale > 72 ? 8 : 4), row)
  axis([0, cy], [W, cy])
  for (const x of [cx, x0]) axis([x, cy - r - 16], [x, cy + r + 16])
  // Below the waves, where no curve can cross them.
  ;['0', 'π/2', 'π', '3π/2', '2π'].forEach((label, i) =>
    number(label, view.sx((i * Math.PI) / 2), cy + r + 30),
  )
  for (const [y, label] of ticks(spread(row, unit), -s.amp, s.amp))
    if (y) number(label, x0 - 9, view.sy(y), 'right')
  disc([cx, cy], r, '#a395ff1f', '#a9a6c4', 2)
  const point = [cx + r * Math.cos(turn), cy - r * Math.sin(turn)],
    wave = at(theta, f(theta))
  // The angle, as a wedge like the ones in Triangles.
  const wedge = Math.min(34, r * 0.32)
  ctx.beginPath()
  ctx.moveTo(cx, cy)
  ctx.arc(cx, cy, wedge, 0, -turn, true)
  ctx.fillStyle = marks[0] + '3d'
  ctx.fill()
  ctx.beginPath()
  ctx.arc(cx, cy, wedge, 0, -turn, true)
  ctx.strokeStyle = marks[0]
  ctx.lineWidth = 3
  ctx.stroke()
  line([cx, cy], point, ink, 2.4)
  line([cx, cy], [point[0], cy], marks[1], 4.5)
  line([point[0], cy], point, purple, 4.5)
  curve(g, 0, 2 * Math.PI, marks[1], 2.6, [8, 7])
  curve(f, 0, 2 * Math.PI, purple, 4)
  line(point, wave, marks[0], 1.8, { dash: [6, 6] })
  line(at(theta, 0), wave, purple, 4.5)
  if (r > 70) {
    const right = Math.cos(turn) >= 0 ? 1 : -1,
      above = Math.sin(turn) >= 0 ? 1 : -1
    if (Math.abs(Math.cos(turn)) > 0.3)
      text('cos', (cx + point[0]) / 2, cy + above * 16, { size: 15, color: words[1] })
    // Inside the triangle when it is wide enough there, else next to it.
    const side = Math.abs(point[0] - cx) > 76 ? -right : right
    if (Math.abs(Math.sin(turn)) > 0.25)
      text('sin', point[0] + side * 9, (cy + point[1]) / 2, {
        size: 15,
        color: words[2],
        align: side > 0 ? 'left' : 'right',
      })
  }
  grips[0](point)
  grips[1](wave)
  tag('θ = ' + show(s.angle, 0) + '°', wave[0], cy + (f(theta) < -1e-9 ? -30 : 30), words[0])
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
  const s = state.calculus
  shell({
    layers:
      key('Function', purple) +
      layer('tangent', 'Tangent', marks[0], s.tangent) +
      layer('area', 'Midpoint rectangles', marks[1], s.area),
    panel:
      '<h2>Derivative and integral</h2><div class="result" id="numbers"></div><div class="params">' +
      slider('cx', 'Tangent position x', -2, 3, 0.1, s.x, '', words[0]) +
      slider('n', 'Number of rectangles', 1, 50, 1, s.n, '', words[1]) +
      '</div>',
    tip: 'Drag the orange point along the curve',
    picture: 'Graph of x squared with a tangent line, and rectangles under the curve from 0 to 2.',
    insight:
      '<h2>Two fundamental ideas</h2><p>A derivative tells how quickly a function changes at a point. An integral measures accumulated change or area. Here the exact area under x² from 0 to 2 is 8/3. Midpoint rectangles approximate that area.</p>',
  })
  grips = [
    handle(
      'Move the tangent point',
      marks[0],
      (x) => {
        s.x = +clamp(-2, x, 3).toFixed(1)
        setSlider('cx', s.x)
        updateCalculus()
      },
      0.1,
    ),
  ]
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
  const s = state.calculus,
    sum = integral(s),
    error = fmt(Math.abs(8 / 3 - sum), 5)
  $('#numbers').innerHTML =
    formulaBox('f′(x) = 2x', 10) +
    measures(['Tangent slope', show(2 * s.x), words[0]], ['Midpoint sum', fmt(sum, 5), words[1]]) +
    facts(['Exact area', '8/3'], ['Absolute error', error])
  $('#state').textContent = 'f(x) = x²'
  ask(
    'Increase the rectangles from 1 to 50 and compare the estimate with the exact result.',
    s.n === 50 && 'With 50 rectangles the estimate misses 8/3 by only ' + error + '.',
  )
  showCode(calculusCode(s))
  draw()
}
function drawCalculus() {
  const s = state.calculus
  sheet([-2.4, 3.4], [-0.8, 9.8])
  if (s.area) {
    const dx = 2 / s.n
    for (let i = 0; i < s.n; i++) {
      const [left, right, y] = [i * dx, (i + 1) * dx, ((i + 0.5) * dx) ** 2]
      path(corners(left, 0, right, 0, right, y, left, y), marks[1], 1.2, { fill: marks[1] + '33' })
    }
  }
  curve((x) => x * x, view.ix(0), view.ix(W), purple)
  grips[0](s.tangent ? at(s.x, s.x * s.x) : null)
  if (!s.tangent) return
  const tangent = (x) => 2 * s.x * (x - s.x) + s.x * s.x
  line(at(view.ix(0), tangent(view.ix(0))), at(view.ix(W), tangent(view.ix(W))), marks[0], 2.8)
  // The space inside the curve is always free.
  const [px, py] = at(s.x, s.x * s.x),
    side = Math.sign(s.x)
  tag(
    'Slope = ' + show(2 * s.x),
    px - side * 24,
    py - (side ? 26 : 36),
    words[0],
    ['left', 'center', 'right'][side + 1],
  )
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
  const s = state.spatial
  shell({
    layers:
      layer('planes', 'Tangent planes', '#5b9bf0', s.planes) +
      layer('line', 'Intersection line', ink, s.line),
    panel:
      '<h2>Camera</h2><div class="result" id="numbers"></div><div class="params">' +
      slider('yaw', 'Rotation', -180, 180, 1, s.yaw, '°') +
      slider('pitch', 'Elevation', 5, 80, 1, s.pitch, '°') +
      slider('zoom', 'Zoom', 0.6, 1.8, 0.05, s.zoom) +
      '</div><button class="tool" id="default-geometry">Use default circle geometry</button>',
    tip: 'Drag to orbit',
    picture: 'Three spheres on a floor with two tangent planes that meet in a line.',
    insight:
      '<h2>From 3D geometry to a 2D line</h2><p>Replace the three circles with spheres whose centers lie in the xy-plane. When the affine radius gradient is shorter than 1, the two planes <span class="math">z = ±R(x, y)/√(1 − |∇R|²)</span> are tangent to all three spheres. Their common intersection lies in z = 0, on R = 0. Each pair’s external center therefore lies on that same line.</p><p>This 3D construction requires the displayed nondegeneracy condition. The 2D affine proof is more general.</p>',
    actions: `<button class="tool" data-module="monge">${icon('monge')}Open the 2D proof</button>`,
  })
  grips = []
  // Every pixel of this picture is computed. While it moves, fewer pixels keep it
  // smooth. As soon as it rests, it is sharp again.
  const turn = () => {
    sharpen(1.5e6)
    updateSpatial()
    clearTimeout(rest)
    rest = setTimeout(() => {
      sharpen()
      draw()
    }, 150)
  }
  ;['yaw', 'pitch', 'zoom'].forEach((k) => bindSlider(k, s, k, turn, k === 'zoom' ? '' : '°'))
  bindCheck('planes', s, 'planes', updateSpatial)
  bindCheck('line', s, 'line', updateSpatial)
  $('#default-geometry').onclick = () => {
    state.monge = copy(initial.monge)
    updateSpatial()
  }
  const canvas = $('#graph')
  canvas.classList.add('orbit')
  let start = null
  canvas.onpointerdown = (e) => {
    if (e.button || !e.isPrimary) return
    start = { x: e.clientX, y: e.clientY, yaw: s.yaw, pitch: s.pitch }
    canvas.setPointerCapture(e.pointerId)
  }
  canvas.onpointermove = (e) => {
    if (!start) return
    s.yaw = ((start.yaw + (e.clientX - start.x) * 0.5 + 540) % 360) - 180
    s.pitch = clamp(5, start.pitch + (e.clientY - start.y) * 0.4, 80)
    setSlider('yaw', s.yaw, '°', 0)
    setSlider('pitch', s.pitch, '°', 0)
    turn()
  }
  canvas.onlostpointercapture = () => (start = null)
  updateSpatial()
  // JavaScript has drawn the view. Rust takes over as soon as it has loaded.
  if (!paintScene)
    loadPainter().then((painter) => {
      paintScene = painter
      draw()
    })
}
function updateSpatial() {
  const s = state.spatial,
    a = affine(state.monge.circles),
    signed = (v) => (v < 0 ? ' − ' : ' + ') + fmt(Math.abs(v), 3)
  if (a && a.g < 1 - 1e-8 && a.g > 1e-8) {
    const r = 'R = ' + show(a.a, 3) + 'x' + signed(a.b) + 'y' + signed(a.c)
    $('#numbers').innerHTML =
      formulaBox(r, r.length) +
      facts(['|∇R|', fmt(a.g, 4)], ['Tangent planes', 'Valid']) +
      '<p class="note">The dark line is where both planes intersect.</p>'
  } else
    $('#numbers').innerHTML =
      '<p class="note warn">These circle settings do not give two distinct intersecting tangent planes in this particular 3D construction. Reset circle geometry or use the more general 2D proof.</p>'
  $('#state').textContent = 'xy-plane · orthographic projection'
  $('#default-geometry').hidden =
    JSON.stringify(state.monge.circles) === JSON.stringify(initial.monge.circles)
  ask(
    'What do the spheres look like from almost straight above?',
    s.pitch >= 78 && 'Like the three circles of the 2D proof, with the same line beside them.',
  )
  showCode(mongeCode())
  draw()
}
function drawSpatial() {
  let s = state.spatial,
    cs = state.monge.circles,
    a = affine(cs),
    good = a && a.g < 1 - 1e-8 && a.g > 1e-8
  ctx.fillStyle = '#fff'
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
        W / (Math.max(xmax - xmin, ymax - ymin) * 1.32),
        H / (Math.max(xmax - xmin, ymax - ymin) * 1.12),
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
  const poly = (points, fill, stroke, width = 1) =>
    path(
      points.map((p) => pr(p)),
      stroke,
      width,
      { fill, close: true },
    )
  let step = Math.max(1, Math.ceil(Math.max(xmax - xmin, ymax - ymin) / 15))
  // Rust measures depth at every pixel. The labels below use the same camera.
  if (paintScene)
    try {
      const density = ctx.canvas.width / W
      paintScene(
        ctx,
        [yaw, pitch, sc * density, cx, cy, density],
        [xmin, xmax, ymin, ymax, gridShown() ? step : 0],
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
        // at the dark line. Only Rust draws that part exactly.
        let front = sign * Math.sin(pitch) + slope * Math.cos(pitch) > 0
        addFace(
          front ? 2 : -2,
          [
            [xmin, ymin, z(xmin, ymin)],
            [xmax, ymin, z(xmax, ymin)],
            [xmax, ymax, z(xmax, ymax)],
            [xmin, ymax, z(xmin, ymax)],
          ],
          '#5b9bf026',
          '#5a8fdb',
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
        [250, 135, 59],
        [8, 181, 161],
        [119, 87, 250],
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
            facing = Math.max(0, normal[0] * 0.35 - normal[1] * 0.4 + normal[2] * 0.8)
          const color = rgb.map((v, k) => {
            const lit = v + ([60, 50, 120][k] - v) * 0.3 * (1 - facing)
            return Math.round(lit + (255 - lit) * 0.45 * facing ** 16)
          })
          const fill = 'rgb(' + color + ')'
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
      '#dcd7fa73',
      '#b9b4d8b3',
    )
    const edge = (a, b) => line(pr(a), pr(b), '#b9b4d8b3', 1)
    if (gridShown()) {
      for (let x = Math.ceil(xmin); x < xmax; x += step) edge([x, ymin, 0], [x, ymax, 0])
      for (let y = Math.ceil(ymin); y < ymax; y += step) edge([xmin, y, 0], [xmax, y, 0])
    }
    show(faces.filter((f) => f.layer > 0))
  }
  if (good && s.line) {
    let p = [(-a.c * a.a) / (a.g * a.g), (-a.c * a.b) / (a.g * a.g)],
      ux = -a.b / a.g,
      uy = a.a / a.g,
      L = Math.max(xmax - xmin, ymax - ymin) * 4
    line(pr([p[0] - ux * L, p[1] - uy * L, 0]), pr([p[0] + ux * L, p[1] + uy * L, 0]), ink, 3.5)
    pairs.forEach(([i, j], k) => {
      const h = center(cs[i], cs[j])
      if (!h) return
      const [x, y] = pr([h.x, h.y, 0])
      dot([x, y], ink)
      text('H', x + 14, y - 15, { size: 18, weight: 780, align: 'left' })
      text(['AB', 'AC', 'BC'][k], x + 28, y - 10, { size: 12.5, align: 'left' })
    })
  }
  cs.forEach((c, i) => {
    const [x, y] = pr([c.x, c.y, c.r])
    text(names[i], x, y - 18, { size: 21, weight: 780 })
  })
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
// Color text, comments, keywords and numbers in Python code.
function colorCode(code) {
  const token =
    /("(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*')|(#.*)|\b(import|as|from|def|return|for|while|in|if|elif|else|and|or|not|print|range|sum|True|False|None)\b|\b(\d+(?:\.\d+)?)\b/g
  let html = '',
    end = 0
  for (const m of code.matchAll(token)) {
    const kind = ['string', 'comment', 'word', 'number'][m.slice(1).findIndex(Boolean)]
    html += safe(code.slice(end, m.index)) + `<i class="${kind}">${safe(m[0])}</i>`
    end = m.index + m[0].length
  }
  return html + safe(code.slice(end))
}
const showCode = (code) => ($('#snippet').innerHTML = colorCode(code))
function python() {
  if (!pythonCode) pythonCode = examples[state.python.example]?.() || examples.algebra()
  closePaper()
  $('#content').replaceChildren($('#workspace').content.cloneNode(true))
  $('#insight').innerHTML =
    state.python.example === 'triangles'
      ? '<h2>Where did x go?</h2><p>The perpendicular splits the base into lengths x and b − x. Each piece is half of a rectangle. Add their areas and SymPy cancels the x terms. Try changing one point, then run the code again.</p><button class="tool" data-module="triangles">Back to your triangle</button>'
      : '<h2>Learn by changing code</h2><p>Start with the basics example, modify one line at a time, and predict the result. SymPy handles exact algebra, NumPy provides numerical arrays, and Matplotlib draws figures. The live experiments use JavaScript for instant response; the workspace lets you learn the equivalent Python code.</p>'
  // The colored copy under the text field also gives the field its height.
  const write = (code) => {
    pythonCode = code
    $('#colored').innerHTML = colorCode(code) + '\n'
  }
  $('#editor').value = pythonCode
  write(pythonCode)
  $('#editor').oninput = (e) => write(e.target.value)
  $('#example').value = state.python.example
  $('#example-name').textContent = $('#example').selectedOptions[0].text
  const load = (example) => {
    state.python.example = example
    pythonCode = runOutput = lastPlot = lastStatus = ''
    python()
  }
  $('#example').onchange = (e) => load(e.target.value)
  $('#reset').onclick = () => load(state.python.example)
  $('#run').onclick = runPython
  $('#stop').onclick = stopPython
  showPythonResult()
}
function showPythonResult() {
  if (active !== 'python') return
  $('#output').textContent = runOutput || (working ? '' : 'Run an example to see the result here.')
  $('#output').classList.toggle('empty', !runOutput)
  $('#output').classList.toggle('failed', lastStatus === 'Execution failed')
  $('#output').setAttribute('aria-busy', working)
  $('#python-state').textContent = lastStatus || (worker ? 'Python workspace ready' : 'Runtime not loaded')
  $('#example').disabled = $('#run').disabled = $('#reset').disabled = working
  $('#stop').disabled = !working
  $('#plot-image').hidden = !lastPlot
  if (lastPlot) $('#plot-image').src = 'data:image/png;base64,' + lastPlot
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
  if (!W) return
  ;({
    algebra: drawAlgebra,
    monge: drawMonge,
    pythagoras: drawPythagoras,
    trig: drawTrig,
    calculus: drawCalculus,
    spatial: drawSpatial,
  })[active]()
  writeNumbers()
}
function render() {
  cancelAnimationFrame(frame)
  clearTimeout(rest)
  closePaper()
  ;({ triangles, algebra, monge, pythagoras, trig, calculus, spatial, python })[active]()
}
selectModule(location.hash.slice(1) || 'triangles', false)
// Letters drawn before the fonts are ready would keep the fallback font.
Promise.all(['700 16px DM', '800 16px Manrope'].map((font) => document.fonts.load(font))).then(draw)
