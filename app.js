import { triangles, leaveTriangles, triangleProgram } from './triangles.js'
import { openZoom, drawZoom, zoomCode } from './point.js'
import { openExact, drawExact, exactCode } from './exact.js'
import { puzzleStart, openPuzzle, drawPuzzle, puzzleCode } from './puzzle.js'
import { solverStart, solverCode } from './solver.js'
import { openCurves, drawCurves } from './curves.js'
import { openLines, drawLines } from './lines.js'
import { openPlanes, drawPlanes } from './planes.js'
import { start as limitsStart, openNear, drawNear, nearCode } from './near.js'
import { start as unitStart, openCircle, drawCircle, circleCode } from './circle.js'
import { start as sineStart, openSine, drawSine, sineCode } from './sine.js'
import { openLaws, drawLaws, lawsCode } from './laws.js'
import { openFar, drawFar, farCode } from './far.js'
import { openBoard, drawBoard, boardCode } from './board.js'
import { start as calculusStart } from './calculus.js'
import { start as functionsStart, openMove, drawMove, moveCode } from './move.js'
import { start as growthStart, openGrowth, drawGrowth, growthCode } from './growth.js'
import { start as circleStart } from './pie.js'
import { start as unrollStart, openUnroll, drawUnroll, unrollCode } from './unroll.js'
import { start as blocksStart, openBlocks, drawBlocks, blocksCode } from './blocks.js'
import { start as aroundStart, openAround, drawAround, aroundCode } from './around.js'
import { start as insideStart, openInside, drawInside, insideCode } from './inside.js'
import { start as anglesStart, openAngles, drawAngles, anglesCode } from './angles.js'
import { openSlope, drawSlope, slopeCode } from './slope.js'
import { start as motionStart, openMotion, drawMotion, motionCode } from './motion.js'
import { openSums, drawSums, sumsCode } from './sums.js'
import { openSoFar, drawSoFar, soFarCode } from './sofar.js'
import { openCalculator, drawCalculator, calculatorCode } from './calculator.js'
import { start as cheatStart, openCheat, drawCheat, cheatCode } from './cheat.js'
import { start as boxStart, openBox, drawBox, boxCode } from './box.js'
import { start as chainStart, openChain, drawChain, chainCode } from './chain.js'
import { start as stageStart, use as usePainter } from './stage.js'
import { start as volumeStart, openVolume, drawVolume, volumeCode } from './volume.js'
import { start as skinStart, openSkin, drawSkin, skinCode } from './skin.js'
import { start as spinStart, openSpin, drawSpin, spinCode } from './spin.js'
import { start as squareStart, openSquare, drawSquare, squareCode } from './square.js'
import { home, quarters } from './square.mjs'
import { loadPainter, loadSolids } from './kernel.js'
import {
  ink,
  purple,
  gray,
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
  closePaper,
  sharpen,
  measure,
  clear,
  gridShown,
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
  onDraw,
} from './paper.js'
import {
  $,
  fmt,
  show,
  icon,
  slider,
  key,
  layer,
  formulaBox,
  measures,
  facts,
  put,
  shell,
  ask,
  setSlider,
  bindSlider,
  bindCheck,
  stepper,
  stepButtons,
  bindSteps,
  showStep,
  colorCode,
  showCode,
  onReopen,
} from './lesson.js'

// One entry for each lesson: its texts, its start values, the function that opens
// it, the one that draws it, and its Python program. A lesson with tabs has a list
// of parts instead, and all parts share the same values.
const modules = {
  point: {
    heading: 'The mathematical point',
    description: 'A point has a place but no size. Go as close as you like and try to hit one.',
    start: { part: 0, point: 'third', depth: 3, dot: null, t: 0, reach: 0.8, slant: [0.82, 0.66] },
    parts: [
      { id: '', name: 'Zoom in', icon: 'zoom', open: openZoom, draw: drawZoom, code: zoomCode },
      {
        id: 'exact',
        name: 'Hit it exactly',
        icon: 'target',
        open: openExact,
        draw: drawExact,
        code: exactCode,
      },
    ],
  },
  triangles: {
    heading: 'The Magic of Triangles',
    description: 'Drag a corner or draw your own triangle to discover what stays the same.',
    open: triangles,
    code: triangleProgram,
  },
  equations: {
    heading: 'Equation solver',
    description:
      'Drag the lines and curves or type your own equations. Then watch how the numbers find the answer.',
    start: solverStart,
    parts: [
      { id: '', name: '1 variable', icon: 'one', open: openCurves, draw: drawCurves, code: solverCode },
      { id: 'two', name: '2 variables', icon: 'two', open: openLines, draw: drawLines, code: solverCode },
      {
        id: 'three',
        name: '3 variables',
        icon: 'three',
        open: openPlanes,
        draw: drawPlanes,
        code: solverCode,
      },
    ],
  },
  algebra: {
    heading: 'Quadratic explorer',
    description:
      'Explore how a, b and c shape a parabola. Then complete the square to find its lowest point and roots.',
    start: { ...squareStart, ...home, roots: true, vertex: true },
    parts: [
      {
        id: '',
        name: 'Coefficients',
        icon: 'quadratic',
        open: algebra,
        draw: drawAlgebra,
        code: algebraCode,
      },
      {
        id: 'square',
        name: 'Complete the square',
        icon: 'corner',
        open: openSquare,
        draw: drawSquare,
        code: squareCode,
      },
    ],
  },
  monge: {
    heading: 'Monge’s three-circle theorem',
    description: 'Construct common tangents and discover why three special points lie on one line.',
    start: {
      step: 1,
      circles: [
        { x: -3, y: -1, r: 0.7 },
        { x: 1, y: 2, r: 1.4 },
        { x: 3, y: -1.4, r: 2.2 },
      ],
    },
    open: monge,
    draw: drawMonge,
    code: mongeCode,
  },
  pythagoras: {
    heading: 'Pythagorean theorem',
    description: 'Compare the areas of three squares, and discover a visual proof of a² + b² = c².',
    start: { part: 0, a: 3, b: 4, step: 2, challenge: 0, puzzle: puzzleStart },
    parts: [
      {
        id: '',
        name: 'The theorem',
        icon: 'pythagoras',
        open: pythagoras,
        draw: drawPythagoras,
        code: pythagorasCode,
      },
      {
        id: 'puzzle',
        name: 'The puzzle',
        icon: 'puzzle',
        open: openPuzzle,
        draw: drawPuzzle,
        code: puzzleCode,
      },
    ],
  },
  circle: {
    heading: 'The circle, unrolled',
    description:
      'Cut a circle into slices and unroll it. See where π comes from, and why the circle is 2πr around and πr² inside.',
    start: { ...circleStart, ...unrollStart, ...aroundStart, ...insideStart, ...blocksStart, ...anglesStart },
    parts: [
      { id: '', name: 'The number π', icon: 'unroll', open: openUnroll, draw: drawUnroll, code: unrollCode },
      {
        id: 'around',
        name: 'Around: 2πr',
        icon: 'around',
        open: openAround,
        draw: drawAround,
        code: aroundCode,
      },
      {
        id: 'inside',
        name: 'Inside: πr²',
        icon: 'inside',
        open: openInside,
        draw: drawInside,
        code: insideCode,
      },
      { id: 'blocks', name: 'Count π', icon: 'blocks', open: openBlocks, draw: drawBlocks, code: blocksCode },
      {
        id: 'angles',
        name: 'Angles in a circle',
        icon: 'inscribed',
        open: openAngles,
        draw: drawAngles,
        code: anglesCode,
      },
    ],
  },
  trig: {
    heading: 'Trigonometry explorer',
    description:
      'Connect circular motion to sine waves, and see why a radian is the angle whose arc is as long as the radius.',
    start: { part: 0, amp: 1, freq: 1, phase: 0, angle: 45, play: false, ...unitStart, ...sineStart },
    parts: [
      { id: '', name: 'Waves', icon: 'trig', open: trig, draw: drawTrig, code: trigCode },
      {
        id: 'circle',
        name: 'Unit circle',
        icon: 'radian',
        open: openCircle,
        draw: drawCircle,
        code: circleCode,
      },
      { id: 'slope', name: 'Slope of sine', icon: 'sine', open: openSine, draw: drawSine, code: sineCode },
    ],
  },
  functions: {
    heading: 'Move, stretch and grow any graph',
    description:
      'Type any function. Move it, stretch it and flip it. Then watch money grow and squeeze the axis to a line.',
    start: { ...functionsStart, ...growthStart },
    parts: [
      { id: '', name: 'Move a graph', icon: 'move', open: openMove, draw: drawMove, code: moveCode },
      { id: 'growth', name: 'Growth', icon: 'growth', open: openGrowth, draw: drawGrowth, code: growthCode },
    ],
  },
  limits: {
    heading: 'Limits',
    description:
      'What are the heights of a curve heading for? Come closer from both sides, or walk off to infinity.',
    start: limitsStart,
    parts: [
      { id: '', name: 'Close in', icon: 'near', open: openNear, draw: drawNear, code: nearCode },
      { id: 'rules', name: 'Rules', icon: 'laws', open: openLaws, draw: drawLaws, code: lawsCode },
      {
        id: 'infinity',
        name: 'To Infinity and Beyond',
        icon: 'far',
        open: openFar,
        draw: drawFar,
        code: farCode,
      },
      { id: 'steps', name: 'Step by step', icon: 'steps', open: openBoard, draw: drawBoard, code: boardCode },
    ],
  },
  calculus: {
    heading: 'Calculus explorer',
    description: 'Type any function. See its slope, add up its area, and look inside a calculator.',
    start: { ...calculusStart, ...motionStart },
    parts: [
      { id: '', name: 'Slope', icon: 'slope', open: openSlope, draw: drawSlope, code: slopeCode },
      { id: 'motion', name: 'Motion', icon: 'motion', open: openMotion, draw: drawMotion, code: motionCode },
      { id: 'sums', name: 'Sums', icon: 'sums', open: openSums, draw: drawSums, code: sumsCode },
      {
        id: 'area',
        name: 'Area so far',
        icon: 'accumulate',
        open: openSoFar,
        draw: drawSoFar,
        code: soFarCode,
      },
      {
        id: 'calculator',
        name: 'Calculator',
        icon: 'calculator',
        open: openCalculator,
        draw: drawCalculator,
        code: calculatorCode,
      },
    ],
  },
  proofs: {
    heading: 'What a proof has to show',
    description: 'Find the cheat in a picture, watch a box grow, and send a step through two rulers.',
    start: { ...cheatStart, ...boxStart, ...chainStart },
    parts: [
      { id: '', name: 'Spot the cheat', icon: 'cheat', open: openCheat, draw: drawCheat, code: cheatCode },
      { id: 'box', name: 'Growing box', icon: 'box', open: openBox, draw: drawBox, code: boxCode },
      { id: 'chain', name: 'Chain rule', icon: 'chain', open: openChain, draw: drawChain, code: chainCode },
    ],
  },
  sphere: {
    heading: 'The sphere and its solids',
    description: 'Slice a ball into coins, peel off its skin, and spin any curve into a solid.',
    start: { ...stageStart, ...volumeStart, ...skinStart, ...spinStart },
    parts: [
      { id: '', name: 'Volume', icon: 'coins', open: openVolume, draw: drawVolume, code: volumeCode },
      { id: 'skin', name: 'Skin', icon: 'peel', open: openSkin, draw: drawSkin, code: skinCode },
      { id: 'spin', name: 'Spin a curve', icon: 'spin', open: openSpin, draw: drawSpin, code: spinCode },
    ],
  },
  spatial: {
    heading: 'Monge’s theorem in 3D',
    description:
      'Explore the classical proof: three spheres, two tangent planes and the line where they meet.',
    start: { yaw: 55, pitch: 30, zoom: 1, planes: true, line: true },
    open: spatial,
    draw: drawSpatial,
    // The balls are the circles of the Geometry lesson.
    example: 'monge',
  },
  python: {
    heading: 'Python workspace',
    description:
      'Experiment with real Python, symbolic mathematics, numerical arrays and plotting inside your browser.',
    start: { example: 'algebra' },
    open: python,
  },
}
usePainter(loadSolids)
// Every lesson with parts starts with the first one. The Python workspace needs that, too, before anybody opens it.
const begin = (id) => ({ part: 0, ...structuredClone(modules[id].start) })
let state = Object.fromEntries(Object.keys(modules).map((id) => [id, begin(id)])),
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
  began = 0,
  // The middle of the circle in Trigonometry, in pixels.
  hub = [0, 0]
// The open part of a lesson, or the lesson itself when it has no parts.
const open = (id) => modules[id].parts?.[state[id].part] ?? modules[id]
// What stands behind the # in the address bar: a lesson, and its part if that is
// not the first one.
const address = (id) => id + (open(id).id ? '/' + open(id).id : '')

function selectModule(place, updateHash = true) {
  let [id, part = ''] = place.split('/')
  if (!Object.hasOwn(modules, id)) id = 'triangles'
  if (active === 'triangles') leaveTriangles()
  // A text field wants to finish its work while its own lesson is still open.
  if (document.activeElement?.matches('#content input')) document.activeElement.blur()
  // From here on, nothing may draw the old lesson any more.
  closePaper()
  active = id
  const m = modules[id]
  if (m.parts)
    state[id].part = Math.max(
      0,
      m.parts.findIndex((p) => p.id === part),
    )
  document.title = 'Math-Lab · ' + m.heading
  document.querySelectorAll('.nav-button[data-module]').forEach((el) => {
    const current = el.dataset.module === id
    el.classList.toggle('active', current)
    if (current) el.setAttribute('aria-current', 'page')
    else el.removeAttribute('aria-current')
  })
  $('#heading').textContent = m.heading
  $('#description').textContent = m.description
  $('#content').dataset.lesson = id
  $('#open-python').hidden = id === 'python'
  $('#open-python').disabled = false
  $('#open-python span').textContent = id === 'triangles' ? 'Python proof' : 'Open in Python'
  $('.sidebar').classList.remove('open')
  $('#tri-lab').hidden = id !== 'triangles'
  $('#content').hidden = $('#reading').hidden = id === 'triangles'
  if (document.fullscreenElement?.hidden) document.exitFullscreen()
  $('#code').hidden = id === 'python'
  $('#content').replaceChildren()
  if (updateHash && location.hash !== '#' + address(id)) history.pushState(null, '', '#' + address(id))
  render()
  window.scrollTo(0, 0)
}
// A lesson can open another one with something to start from.
document.addEventListener('open-with', ({ detail: { to, change } }) => {
  Object.assign(state[to], change)
  selectModule(to)
})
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
    state.python.example = modules[active].example ?? active
    pythonCode = program(state.python.example)
  }
  selectModule('python')
}
$('#open-python').onclick = openPython
document.addEventListener('click', (e) => {
  const link = e.target.closest('[data-module]'),
    tab = e.target.closest('[data-part]')
  if (link) {
    // With Ctrl, Shift and the like, a link opens in a new tab or window as usual.
    if (link.href && (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey)) return
    e.preventDefault()
    // The menu goes back to the tab that was open before.
    const to = link.dataset.module
    selectModule(to.includes('/') ? to : address(to))
    // A link to the puzzle can also choose a triangle there.
    if (link.dataset.triple) $(`#tools [data-triple="${link.dataset.triple}"]`).click()
  } else if (tab) {
    if (+tab.dataset.part === state[active].part) return
    state[active].part = +tab.dataset.part
    history.pushState(null, '', '#' + address(active))
    render()
    $(`[data-part="${tab.dataset.part}"]`).focus()
  } else if (e.target.closest('[data-reset]')) {
    state[active] = { ...begin(active), part: state[active].part }
    if (active === 'spatial') state.monge = begin('monge')
    render()
    $('#reset').focus()
  } else if (e.target.closest('[data-python]')) openPython()
  else if (e.target.closest('[data-fullscreen]')) {
    if (document.fullscreenElement) document.exitFullscreen()
    // A browser may refuse. Then the page stays as it is.
    else
      e.target
        .closest('#content, #tri-lab')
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
document.addEventListener('input', (e) => e.target.type === 'range' && fillTrack(e.target))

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
  return `import sympy as sp
x = sp.symbols("x")
a, b, c = sp.Rational("${s.a}"), sp.Rational("${s.b}"), sp.Rational("${s.c}")
f = a*x**2 + b*x + c
print("Equation:", f)
print("Real roots:", sp.solveset(f, x, sp.S.Reals))
print("Derivative:", sp.diff(f, x))`
}
function algebra() {
  const real = state.algebra
  // Until somebody sets something, each tab has its own example. After that both show the same quadratic. Here it is the
  // nearest one that the sliders can hold, and only a hand here changes the numbers of the other tab.
  if (!real.own) Object.assign(real, home)
  const s = quarters(real),
    keep = () => {
      Object.assign(real, { a: s.a, b: s.b, c: s.c })
      updateAlgebra()
    }
  shell({
    tools:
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
      // Keep the curvature and find the b and c that put the vertex there. Halfway
      // between two quarters, go on instead of back.
      const quarter = (goal, now, most) => {
        const far = (goal - now) * 4
        return clamp(-most, now + (Math.sign(far) * Math.round(Math.abs(far) + 1e-6)) / 4, most)
      }
      s.b = quarter(-2 * s.a * x, s.b, 6)
      s.c = quarter(y + (s.b * s.b) / (4 * s.a), s.c, 8)
      setSlider('b', s.b)
      setSlider('c', s.c)
      keep()
    }),
  ]
  ;['a', 'b', 'c'].forEach((k) => bindSlider(k, s, k, keep))
  bindCheck('roots', real, 'roots', updateAlgebra)
  bindCheck('vertex', real, 'vertex', updateAlgebra)
  updateAlgebra()
}
function updateAlgebra() {
  const s = quarters(state.algebra),
    d = s.b * s.b - 4 * s.a * s.c,
    r = roots(s),
    vx = -s.b / (2 * s.a),
    everywhere = !s.a && !s.b && !s.c,
    equation = formula(s)
  put(
    '#numbers',
    formulaBox(equation, equation.length) +
      measures(
        ['Real roots', everywhere ? 'All x' : r.map((x) => show(x)).join(', ') || 'None', words[1]],
        [
          'Vertex',
          s.a ? '(' + show(vx) + ', ' + show(s.a * vx * vx + s.b * vx + s.c) + ')' : 'None',
          words[0],
        ],
      ) +
      facts(['Discriminant', s.a ? show(d) : 'N/A'], ['y-intercept', show(s.c)]),
  )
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
  const s = quarters(state.algebra),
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
    // Where both sides are taken, the panel still shows the value.
    ;[34, -36].some((y) => tag(`(${show(v)}, ${show(f(v))})`, px, py + up * y, words[0], 'center', true))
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
    'Pick three circles of different sizes. Drag them, or change their radius with the sliders. The proof is clearest when they do not overlap.',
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
    'A straight line through the external centers of two pairs also contains the third, wherever you drag the circles.',
  ],
  [
    'Why the theorem is true',
    'One function <span class="math">R(x, y) = ax + by + c</span> equals the radius at all three centers. At every external center it gives <span class="math">R(H) = 0</span>. So all three lie on the straight line <span class="math">R = 0</span>.',
  ],
]
function mongeCode({ circles: c }) {
  return `import numpy as np
A, B, C = np.array(${JSON.stringify(c.map((o) => [o.x, o.y]))})
ra, rb, rc = ${c.map((o) => o.r).join(', ')}

# Where the outer tangents of two circles meet. The radii must differ.
def H(a, b, r, s):
    return (r*b - s*a) / (r - s)

P, Q, R = H(A, B, ra, rb), H(A, C, ra, rc), H(B, C, rb, rc)
print("External centers:", P, Q, R)

# Three points on one line make a triangle without any area.
u, v = Q - P, R - P
print("Area of the triangle PQR:", round(abs(u[0]*v[1] - u[1]*v[0]) / 2, 9))`
}
function monge() {
  const s = state.monge
  shell({
    panel:
      stepper(proof) +
      '<div class="params">' +
      s.circles
        .map((c, i) => slider('r' + i, 'Circle ' + names[i] + ' radius', 0.3, 2.8, 0.1, c.r, '', i))
        .join('') +
      '</div>' +
      stepButtons(),
    tip: 'Drag the circles to experiment',
    picture: 'Three circles A, B and C with their common tangents.',
    insight:
      '<h2>The theorem</h2><p>For three circles with pairwise common external tangents and distinct radii, the three external centers of similitude are collinear. The numerical measurement illustrates the result; the function R at step 5 proves it.</p><p>R changes at a steady rate from point to point. That makes its value at <span class="math">H = (r<sub>A</sub>B − r<sub>B</sub>A)/(r<sub>A</sub> − r<sub>B</sub>)</span> equal to <span class="math">(r<sub>A</sub>r<sub>B</sub> − r<sub>B</sub>r<sub>A</sub>)/(r<sub>A</sub> − r<sub>B</sub>) = 0</span>. The radii differ, so R is not constant and is 0 along one straight line only. If the three centers lie on one line themselves, there is no single R, but then the external centers lie on that same line.</p>',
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
  $('#step-note').classList.toggle('warn', g.nested || parallel)
  $('#step-note').textContent = g.nested
    ? 'One circle is inside or internally tangent to another; the two common external tangents may not exist.'
    : parallel
      ? 'Equal radii give parallel external tangents (no finite intersection).'
      : s.step >= 4
        ? 'Distance from the third external center to the line through the other two: ' +
          (g.resid === null ? 'undefined (coincident centers)' : fmt(g.resid, 6)) +
          (g.overlap ? '. Circles overlap, but external tangents remain possible.' : '')
        : ''
  $('#state').textContent = g.nested
    ? 'One circle inside another'
    : parallel
      ? 'Equal radii'
      : g.overlap
        ? 'Overlapping circles'
        : 'Separate circles'
  ask(
    'What happens to the tangents when two circles have the same size?',
    s.step > 1 && parallel && !g.nested && 'They run parallel. They never meet, so there is no third point.',
  )
  showCode(mongeCode(s))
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
  if (s.step >= 3) markCenters(hs.map((h) => h && at(h.x, h.y)))
}
// Mark the three external centers. Their names stand next to the line through
// them: above it when it falls to the right, below it when it rises.
function markCenters(points) {
  const [p, q] = points.filter(Boolean),
    below = q && (q[0] - p[0]) * (q[1] - p[1]) < 0
  points.forEach((point, i) => {
    if (!point) return
    const [x, y] = [point[0], point[1] + (below ? 17 : -15)]
    dot(point, ink)
    text('H', x + 14, y, { size: 19, weight: 780, align: 'left' })
    text(pairs[i].map((k) => names[k]).join(''), x + 29, y + 5, { size: 13, align: 'left' })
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
    'Arrange four triangles',
    'Put four copies of the right triangle into a square of side a + b. The empty region in the middle is a square of side c.',
  ],
  [
    'Rearrange them',
    'The same four triangles now leave two squares empty, with sides a and b. Both outer squares are equal, so the empty areas are equal too: <span class="math">c² = a² + b²</span>.',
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
  return `import sympy as sp
# Legs of a right triangle
a = sp.Rational("${s.a}")
b = sp.Rational("${s.b}")
# The hypotenuse follows from a² + b² = c².
c = sp.sqrt(a**2 + b**2)
print("Exact hypotenuse:", c)
print("Decimal:", float(c))
print("Area of the leg squares:", a**2 + b**2)
print("Area of the hypotenuse square:", c**2)
print("Equal?", sp.simplify(a**2 + b**2 - c**2) == 0)`
}
function pythagoras() {
  const s = state.pythagoras
  shell({
    tools: ['3,4,5', '5,12,13', '6,8,10']
      .map((t) => `<button class="tool" data-triple="${t}">${t.replaceAll(',', '–')}</button>`)
      .join(''),
    panel:
      stepper(pythSteps) +
      '<div class="result" id="numbers"></div><div class="params">' +
      slider('pa', 'Leg a', 1, 15, 0.25, s.a, '', 0) +
      slider('pb', 'Leg b', 1, 15, 0.25, s.b, '', 1) +
      '</div>' +
      stepButtons(),
    tip: '',
    picture: 'A right triangle with a square on each side.',
    insight:
      '<h2>What the pictures prove</h2><p>The theorem applies to right triangles only. The visual equality of the squares illustrates the theorem; the rearrangement proves it for every positive a and b.</p><p>Both outer squares have an area of <span class="math">(a + b)²</span>, and in each of them the triangles take up 2ab. Subtract that same area from both: c² is left in one square, and <span class="math">a² + b²</span> in the other.</p>',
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
  bindSteps(s, pythSteps, () => {
    began = performance.now()
    updatePythagoras()
  })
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
    if (Math.abs(q.c - $('#answer').value) < 0.001) ask('', `Correct. √(${q.a}² + ${q.b}²) = ${q.c}.`)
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
  put(
    '#numbers',
    formulaBox(
      `<span style="color:${words[0]}">${squares[0]}</span> + <span style="color:${words[1]}">${squares[1]}</span> = <span style="color:${words[2]}">${squares[2]}</span>`,
      squares.join('').length + 6,
    ) + `<div class="area-total">Hypotenuse c <strong>${show(c, 4)}</strong></div>`,
  )
  $('#state').textContent = Number.isInteger(c) ? 'Whole-number sides' : 'Right triangle'
  // Steps 1 and 2 write their tip when they draw, because only the drawing knows the size of a grid space.
  if (s.step > 2) $('#tip').textContent = 'Identical outer squares and identical triangles'
  showCode(pythagorasCode(s))
  draw()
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
  // Small squares get a grid of dots every 5 units.
  const unit = cell(view.scale[0])
  $('#tip').textContent = `Drag A or B · 1 grid space = ${unit} unit${unit > 1 ? 's' : ''}`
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
      const [x, y] = fits || !outside ? inside : outside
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
    if (size(n) > 130) return tag(value, px, py, words[i], 'center', true)
    return !both && tag(value, px + dx, py + dy, words[i], align)
  }
  measure(0, a, a / 2, 0, 0, 28, 'center')
  measure(1, b, 0, b * 0.3, -14, 0, 'right')
  // In a flat triangle the middle of c is taken.
  ;[0.5, 0.25, 0.75].some((t) => measure(2, c, a * t, b * (1 - t), 14, -14, 'left'))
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
    space = k * Math.ceil(44 / k),
    x0 = both ? (W - space) / 2 - size : (W - size) / 2,
    y0 = top + 36 + (room + size) / 2
  setView(
    (x) => x0 + x * k,
    (y) => y0 - y * k,
    (px) => (px - x0) / k,
    (py) => (y0 - py) / k,
  )
  dots(k > 11 ? 1 : 5, k > 11 ? 1 : 5)
  const t = calm.matches ? 1 : clamp(0, (performance.now() - began - 350) / 2100, 1)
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
    shape([0, 0, a, 0, a, a, 0, a], marks[0], tints[0])
    shape([a, a, total, a, total, total, a, total], marks[1], tints[1])
    ctx.globalAlpha = 1
    const piece = (list, dx, dy) => shape(list, purple, '#d9d1ffd9', dx, dy)
    piece([total, 0, total, a, a, 0])
    // In this order they never slide across each other.
    piece([0, total, 0, b, b, total], a * ease(t, 0, 0.35), -b * ease(t, 0, 0.35))
    piece([0, 0, a, 0, 0, b], 0, a * ease(t, 0.25, 0.6))
    piece([total, total, b, total, total, a], -b * ease(t, 0.5, 0.85))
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
  arrange(total + space / k, t)
  text('=', x0 + size + space / 2, y0 - size / 2, { size: 30, weight: 760 })
}

function trigCode(s) {
  return `import numpy as np
A, f, phase = ${s.amp}, ${s.freq}, ${s.phase}
x = np.linspace(0, 2*np.pi, 9)
y = A * np.sin(f*x + np.deg2rad(phase))
print("x:", np.round(x, 2))
print("y:", np.round(y, 2))`
}
function trig() {
  const s = state.trig
  s.play = false
  shell({
    tools: key('Sine', purple) + key('Cosine', marks[1]) + key('Sample point', marks[0]),
    panel:
      '<h2>Wave parameters</h2><div class="result" id="numbers"></div><div class="params">' +
      slider('amp', 'Amplitude', 0.25, 3, 0.25, s.amp) +
      slider('freq', 'Frequency', 0.5, 3, 0.25, s.freq) +
      slider('phase', 'Phase shift', -180, 180, 15, s.phase, '°') +
      slider('angle', 'Sample angle', 0, 360, 1, s.angle, '°', 0) +
      `</div><button id="spin" class="primary play">${icon('play')}${icon('pause')}<span>Animate angle</span></button>`,
    tip: 'Drag an orange point',
    picture: 'A point on a circle, and the sine and cosine waves it draws.',
    insight:
      '<h2>Why sine waves repeat</h2><p>A point on a circle of radius A has the coordinates (A cos, A sin), and here its angle is the effective angle: frequency · θ + phase. Changing amplitude scales the wave, frequency controls how fast it repeats, and phase moves it left or right, by phase ÷ frequency.</p>',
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
          turn = (Math.atan2(hub[1] - view.sy(y), view.sx(x) - hub[0]) * 180) / Math.PI - now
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
      if (!s.play) return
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
  put(
    '#numbers',
    formulaBox(wave, wave.length) +
      measures(
        ['Sine wave at θ', show(s.amp * Math.sin(theta)), words[2]],
        ['Cosine wave at θ', show(s.amp * Math.cos(theta)), words[1]],
      ) +
      facts(['Period', fmt((2 * Math.PI) / s.freq) + ' rad']),
  )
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
  const most = Math.min(0.245 * W, (H - top - bottom) / 2 - 8),
    r = most * (s.amp / 3) ** 0.2,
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
  hub = [cx, cy]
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

// The color of the tangent planes, here and in scene.rs.
const glass = '#5b9bf0'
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
    tools:
      layer('planes', 'Tangent planes', glass, s.planes) + layer('line', 'Intersection line', ink, s.line),
    panel:
      '<h2>Camera</h2><div class="result" id="numbers"></div><div class="params">' +
      slider('yaw', 'Rotation', -180, 180, 1, s.yaw, '°') +
      slider('pitch', 'Elevation', 5, 80, 1, s.pitch, '°') +
      slider('zoom', 'Zoom', 0.6, 1.8, 0.05, s.zoom) +
      '</div>',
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
    put(
      '#numbers',
      formulaBox(r, r.length) +
        facts(['|∇R|', fmt(a.g, 4)], ['Tangent planes', 'Valid']) +
        '<p class="note">The dark line is where both planes intersect.</p>',
    )
  } else
    put(
      '#numbers',
      '<p class="note warn">These circle settings do not give two distinct intersecting tangent planes in this particular 3D construction. Reset the lesson or use the more general 2D proof.</p>',
    )
  $('#state').textContent = 'xy-plane · orthographic projection'
  ask(
    'What do the spheres look like from almost straight above?',
    s.pitch >= 78 && 'Like the three circles of the 2D proof, with the same line beside them.',
  )
  showCode(mongeCode(state.monge))
  draw()
}
function drawSpatial() {
  let s = state.spatial,
    cs = state.monge.circles,
    a = affine(cs),
    good = a && a.g < 1 - 1e-8 && a.g > 1e-8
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
          glass + '26',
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
      const rgb = [1, 3, 5].map((at) => parseInt(marks[i].slice(at, at + 2), 16))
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
    markCenters(
      pairs.map(([i, j]) => {
        const h = center(cs[i], cs[j])
        return h && pr([h.x, h.y, 0])
      }),
    )
  }
  // The letters stand above their balls, or below where another ball is in the way.
  const balls = cs.map((c) => [...pr([c.x, c.y, 0]), c.r * sc])
  balls.forEach(([x, y, , r], i) => {
    const free = (Y) => balls.every(([u, v, , R], j) => j === i || Math.hypot(x - u, Y - v) > R + 12),
      [above, below] = [y - r - 15, y + r + 17]
    text(names[i], x, free(above) || !free(below) ? above : below, { size: 21, weight: 780 })
  })
}

// Two more programs that do not belong to a lesson.
const samples = {
  plot: () => `import numpy as np
import matplotlib.pyplot as plt

x = np.linspace(-5, 5, 200)
y = x**2 - 4
plt.figure(figsize=(6, 4))
plt.plot(x, y, label="y = x² - 4")
plt.axhline(0, color="gray")
plt.axvline(0, color="gray")
plt.scatter([-2, 2], [0, 0], color="red", label="Roots")
plt.grid(True)
plt.legend()
plt.xlabel("x")
plt.ylabel("y")
print("Exact roots: -2 and 2")`,
  hello: () => `print("Hello, Math-Lab!")

# Change the numbers below and run again.
a = 6
b = 3
print("Sum:", a + b)
print("Product:", a * b)
print("Power:", a ** b)`,
}
// The Python program of a lesson, with the numbers of its current drawing.
const program = (id) => (modules[id] ? open(id).code(state[id]) : samples[id]())
function python() {
  if (!pythonCode) pythonCode = program(state.python.example)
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
  $('#example-name').textContent =
    $('#example').selectedOptions[0]?.text ?? modules[state.python.example].heading
  const load = (example, control) => {
    state.python.example = example
    pythonCode = runOutput = lastPlot = lastStatus = ''
    python()
    $(control).focus()
  }
  $('#example').onchange = (e) => load(e.target.value, '#example')
  $('#reset').onclick = () => load(state.python.example, '#reset')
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
  // The last line of an error says what went wrong.
  if (lastStatus === 'Execution failed') $('#output').scrollTop = $('#output').scrollHeight
  $('#python-state').textContent = lastStatus || (worker ? 'Python workspace ready' : 'Runtime not loaded')
  // A button that cannot be used loses the focus, so the other one takes it.
  const [from, to] = working ? ['#run', '#stop'] : ['#stop', '#run'],
    held = document.activeElement === $(from)
  $('#example').disabled = $('#run').disabled = $('#reset').disabled = working
  $('#stop').disabled = !working
  if (held) $(to).focus()
  $('#plot-image').hidden = !lastPlot
  $('#first-run').hidden = !!lastPlot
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
          runOutput = data.output + data.text
          if (data.loading)
            runOutput += '\n\nPython could not be downloaded. Check your internet connection and try again.'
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
  measure()
  clear()
  open(active).draw(state[active])
  writeNumbers()
}
onDraw(draw)
function render() {
  cancelAnimationFrame(frame)
  clearTimeout(rest)
  closePaper()
  open(active).open(state[active])
  const { parts } = modules[active]
  // A lesson with one part has nothing to switch between.
  if (parts?.length > 1)
    $('#content').insertAdjacentHTML(
      'afterbegin',
      `<div class="tabs" role="group" aria-label="Parts of this lesson">${parts.map((p, i) => `<button data-part="${i}" aria-pressed="${i === state[active].part}">${icon(p.icon)}${p.name}</button>`).join('')}</div>`,
    )
}
onReopen(render)
selectModule(location.hash.slice(1) || 'triangles', false)
// Letters drawn before the fonts are ready would keep the fallback font.
Promise.all(
  ['700 16px DM', '700 16px Greek', '800 16px Manrope'].map((font) => document.fonts.load(font)),
).then(draw)
