// Henry Perigal's puzzle in the Pythagoras lesson. Five pieces of paper from the
// squares on the legs fill the square on the hypotenuse, for every right triangle.
// The hypotenuse is always as long as 1 on the paper, from [0, 0] to [1, 0], so the
// drawing keeps its size. `s.c` is its length in units.
import { add, sub, mul, lerp, dot, mid, unit, length, polar, direction } from './geometry.mjs'
import { perigal, printed, balance } from './pieces.mjs'
import {
  marks,
  words,
  tints,
  clamp,
  ease,
  calm,
  ctx,
  W,
  H,
  repaint,
  move,
  gridShown,
  view,
  sheet,
  at,
  line,
  path,
  text,
  tag,
  handle,
  piece,
} from './paper.js'
import {
  $,
  show,
  formulaBox,
  put,
  shell,
  ask,
  stepper,
  stepButtons,
  bindSteps,
  showStep,
  showCode,
} from './lesson.js'

const triples = { '3–4–5': [3, 4], '5–12–13': [5, 12], '1–1–√2': [1, 1] }
const turnOf = ([a, b]) => 2 * Math.atan2(b, a)
export const puzzleStart = {
  step: 1,
  c: 5,
  // Where the corner is on the circle, as an angle at its center. The right end is 0.
  turn: turnOf([3, 4]),
  // Each piece is at 'home', 'in' the big square, or moved from home by [x, y].
  spots: Array(5).fill('home'),
  // The violet line of step 3: up to the first cut (0 to 1), then around (1 to 2).
  way: 0,
  // The corner in step 4, where it may leave the circle.
  free: null,
}
const steps = [
  [
    'Fit the five pieces',
    'The squares on the two legs are cut out of paper, the larger one into four equal pieces. Slide all five into the big square. They fit without turning.',
  ],
  [
    'Pull the corner',
    'The corner sits on a half circle above c. Everywhere on it the triangle has a right angle. That is Thales’ theorem. Drag the corner: the cuts change with it, and the five pieces still fill the big square.',
  ],
  [
    'Why they always fit',
    'Both cuts are exactly as long as c. Drag the violet line up between the parallel lines until it lies on the first cut. Then turn it onto the second one. The cuts cross in the middle, so all four halves are c/2 long. Two of them make one side of the big square.',
  ],
  [
    'Leave the circle',
    'Now drag the corner anywhere. Inside the half circle the angle is larger than 90°, and the small squares are not enough for the big one. Outside, the angle is smaller, and they are too much.',
  ],
]
const tips = [
  'Drag the pieces',
  'Drag the corner',
  'Drag the end of the violet line',
  'Drag the corner anywhere',
]
const pictures = [
  'A right triangle with a square on each side. The two smaller squares are cut into five pieces.',
  'The same triangle on a half circle. The five pieces fill the largest square.',
  'The same triangle. A violet line slides from its longest side to the cuts in one of the squares.',
  'A triangle with a square on each side. The two smaller squares are laid into the largest one to compare them.',
]
const middle = [0.5, 0]
// The shorter leg keeps at least a fifth of c, so that no piece gets too thin.
const flat = 2 * Math.asin(0.2)
const onCircle = (s) => !s.free || Math.abs(length(sub(s.free, middle)) - 0.5) < 1e-9
const corner = (s) => s.free ?? add(middle, polar(s.turn, 0.5))
const legs = (s) => {
  const p = corner(s)
  return [length(p), length(sub([1, 0], p))]
}

// The angle at the corner, in degrees.
function cornerAngle(s) {
  if (onCircle(s)) return 90
  const p = corner(s)
  return (Math.acos(dot(unit(mul(p, -1)), unit(sub([1, 0], p)))) * 180) / Math.PI
}

// The three areas. They are rounded so that the sum on the circle stays exact, even
// when the larger square is shared out to four pieces.
function areas(s) {
  const [a, b] = legs(s).map((x) => (x * s.c) ** 2),
    c = +(s.c ** 2).toFixed(6),
    round = (x) => +x.toFixed(c < 10 ? 2 : 1)
  if (!onCircle(s)) return [round(a), round(b), c]
  const large = round(Math.max(a, b)),
    small = +(c - large).toFixed(2)
  return a < b ? [small, large, c] : [large, small, c]
}

// Movements that run at the same time, by the name of what moves. Each one gets a
// number that goes from 0 to 1.
let running = {}
function go(s, what, time, wait, run) {
  if (calm.matches) {
    delete running[what]
    return run(1)
  }
  running[what] = { time, wait, done: 0, run }
  run(0)
  move((ms) => {
    for (const [name, m] of Object.entries(running)) {
      m.wait -= ms
      if (m.wait > 0) continue
      m.done = Math.min(1, m.done + ms / m.time)
      if (m.done === 1) delete running[name]
      m.run(ease(m.done, 0, 1))
    }
    update(s)
    return !Object.keys(running).length
  })
}

// Where the pieces were in the last picture, and the ones on their way.
let shown, trips, order, lifted, grips, pull, end
const goal = (s, i, by) => {
  const spot = s.step === 1 ? s.spots[i] : s.step === 3 && s.way < 2 ? 'home' : 'in'
  return spot === 'home' ? [0, 0] : spot === 'in' ? by : spot
}
const offset = (s, i, by) => (trips[i] ? lerp(trips[i].from, goal(s, i, by), trips[i].part) : goal(s, i, by))
// Slide every piece from where it is to where it belongs now. The small square comes
// last, so that the hole for it can be seen.
function send(s, pause = 0) {
  const { pieces } = perigal(...legs(s))
  let wait = 0
  for (const i of [1, 2, 3, 4, 0]) {
    if (length(sub(goal(s, i, pieces[i].by), shown[i])) < 1e-6) continue
    trips[i] = { from: shown[i], part: 0 }
    go(s, i, 620, wait, (part) => (trips[i] = part < 1 && { from: trips[i].from, part }))
    wait += pause
  }
}
function setWay(s, way) {
  const landed = (s.way === 2) !== (way === 2)
  s.way = way
  if (landed) send(s, way === 2 ? 110 : 0)
}
const swing = (s, to, time = 700) => {
  const from = s.turn
  go(s, 'corner', time, 0, (t) => (s.turn = t < 1 ? from + (to - from) * t : to))
}
// Move the free corner straight away from the middle of c, or back to it.
const leave = (s, far, time = 900) => {
  const from = s.free,
    way = unit(sub(from, middle)),
    start = length(sub(from, middle))
  go(s, 'corner', time, 0, (t) => (s.free = add(middle, mul(way, t < 1 ? start + (far - start) * t : far))))
}

const solved = (s) =>
  !Object.keys(running).length &&
  [
    s.spots.every((spot) => spot === 'in'),
    Math.abs(s.turn - Math.PI / 2) < 1e-6,
    s.way === 2,
    s.step === 4 && onCircle(s),
  ][s.step - 1]
// The button in the strip shows the answer, or starts the task again.
function help(s) {
  const again = solved(s)
  if (s.step === 1) {
    s.spots = s.spots.map(() => (again ? 'home' : 'in'))
    send(s, again ? 60 : 260)
  } else if (s.step === 2)
    swing(
      s,
      again
        ? turnOf(Object.values(triples).find((t) => Math.hypot(...t) === s.c && t[0] !== t[1]) ?? [3, 4])
        : Math.PI / 2,
    )
  else if (s.step === 3) {
    if (again) setWay(s, 0)
    else {
      const from = s.way
      go(s, 'line', 1900 * (2 - from), 0, (t) => setWay(s, t < 1 ? from + (2 - from) * t : 2))
    }
  } else leave(s, again ? 0.34 : 0.5)
  update(s)
}
function enter(s) {
  running = {}
  trips = []
  // Back on the circle, the corner stays as close to its place as it can.
  if (s.step < 4 && s.free) {
    s.turn = clamp(flat, direction(sub(s.free, middle)), Math.PI - flat)
    s.free = null
  }
  if (s.step === 4 && !s.free) {
    s.free = corner(s)
    leave(s, 0.34)
  }
  send(s, 90)
  update(s)
}

export function openPuzzle({ puzzle: s }) {
  shell({
    tools: Object.keys(triples)
      .map((name) => `<button class="tool" data-triple="${name}">${name}</button>`)
      .join(''),
    panel: stepper(steps) + '<div class="result" id="numbers"></div>' + stepButtons(),
    tip: '',
    picture: pictures[s.step - 1],
    insight:
      '<h2>The proof in five pieces</h2><p>The first cut is parallel to c and runs between the same two parallel lines. So it is exactly as long as c. A square looks the same after a quarter turn, so the second cut has the same length, and the two cross in the middle. That gives each of the four pieces a right angle between two sides of c/2. Put into the corners of the big square, they cover its whole edge.</p><p>In the middle they leave a square hole. Its side is the long edge of one piece minus the short edge of the next. If b is the longer leg, that is <span class="math">(b + a)/2 − (b − a)/2 = a</span>. So the square on the shorter leg fits exactly.</p><p>Henry Perigal, a London stockbroker, found this cut in the 19th century. He printed it on his business cards, and it is carved on his gravestone. The theorem is far older. A Babylonian clay tablet, about 3,700 years old, already gives the diagonal of a square to six digits.</p><p>The corner is on a half circle, and the angle is 90° there. That is Thales’ theorem. <a href="#circle/angles" data-module="circle/angles">Angles in a circle</a> shows why.</p>',
    actions: '<button class="tool" id="help-me"></button>',
  })
  $('#graph').parentElement.classList.add('bare')
  running = {}
  trips = []
  order = [1, 2, 3, 4, 0]
  lifted = null
  shown = perigal(...legs(s)).pieces.map(({ by }, i) => goal(s, i, by))
  grips = s.spots.map((_, i) => {
    const by = () => perigal(...legs(s)).pieces[i].by
    const grip = piece(
      '',
      (x, y) => {
        const { points } = perigal(...legs(s)).pieces[i],
          middle = balance(points),
          reach = [0, 1].map((k) => points.map((p) => p[k] - middle[k]))
        // The whole piece stays on the paper.
        const spot = sub(
          [
            clamp(view.ix(4) - Math.min(...reach[0]), x, view.ix(W - 4) - Math.max(...reach[0])),
            clamp(view.iy(H - 4) - Math.min(...reach[1]), y, view.iy(4) - Math.max(...reach[1])),
          ],
          middle,
        )
        delete running[i]
        trips[i] = null
        s.spots[i] = spot
        lift(i)
        update(s)
      },
      // One step with the keys is just enough to leave a place that holds the piece.
      0.12,
      () => {
        lifted = null
        const spot = s.spots[i]
        if (typeof spot === 'string') return
        shown[i] = spot
        if (near(spot, by())) s.spots[i] = 'in'
        else if (near(spot, [0, 0])) s.spots[i] = 'home'
        else return update(s)
        send(s)
        update(s)
      },
    )
    // Enter puts a piece into its place or back. A click by mouse was a drag.
    grip.button.onclick = (e) => {
      if (e.detail) return
      s.spots[i] = s.spots[i] === 'in' ? 'home' : 'in'
      lift(i)
      lifted = null
      send(s)
      update(s)
    }
    return grip
  })
  pull = handle(
    'Corner of the triangle',
    marks[2],
    (x, y) => {
      delete running.corner
      const [dx, dy] = sub([x, y], middle)
      if (s.free) {
        const far = Math.hypot(dx, dy),
          reach = Math.abs(far - 0.5) < 0.02 ? 0.5 : clamp(0.16, far, 0.6)
        s.free = add(
          middle,
          polar(
            clamp(0.24, Math.atan2(dy, dx) < -Math.PI / 2 ? Math.PI : Math.atan2(dy, dx), Math.PI - 0.24),
            reach,
          ),
        )
      } else {
        const angle = Math.atan2(dy, dx),
          turn = clamp(flat, angle < -Math.PI / 2 ? Math.PI : angle, Math.PI - flat)
        // Whole numbers and equal legs are easy to hit.
        s.turn = sweet(s.c).find((t) => Math.abs(t - turn) < 0.03) ?? turn
      }
      update(s)
    },
    0.025,
  )
  end = handle(
    'End of the violet line',
    marks[2],
    (x, y) => {
      delete running.line
      setWay(s, nearest(s, [x, y]))
      update(s)
    },
    0.1,
  )
  bindSteps(s, steps, () => enter(s))
  document.querySelectorAll('[data-triple]').forEach(
    (b) =>
      (b.onclick = () => {
        const triple = triples[b.dataset.triple]
        s.c = Math.hypot(...triple)
        if (s.step === 1) s.spots = s.spots.map(() => 'home')
        if (s.step === 3) setWay(s, 0)
        if (s.free) {
          s.free = null
          s.turn = turnOf(triple)
          s.free = corner(s)
        } else swing(s, turnOf(triple))
        send(s)
        update(s)
      }),
  )
  $('#help-me').onclick = () => help(s)
  if (s.step === 4) enter(s)
  else update(s)
}
const near = (p, q) => length(sub(p, q)) < 0.11
function lift(i) {
  lifted = i
  order = [...order.filter((other) => other !== i), i]
}
const sweet = (c) =>
  Object.values(triples)
    .filter((t) => Math.hypot(...t) === c)
    .flatMap(([a, b]) => [turnOf([a, b]), turnOf([b, a])])
    .concat(Math.PI / 2)

// The violet line runs between two parallel lines, then it turns around the middle
// of the square. `side` is the end of c where the larger square is.
function track(s) {
  const [a, b] = legs(s),
    p = corner(s),
    right = a < b,
    side = right ? [1, 0] : [0, 0],
    long = Math.max(a, b),
    [x, y] = sub(side, p),
    out = mul(right ? [-y, x] : [y, -x], 1 / long),
    far = (a + b) / 2
  const center = add(mid(p, side), mul(out, long / 2))
  return { right, side, out, far, center }
}
// Both ends of the violet line. The handle holds the first one.
function violet(s) {
  const { right, side, out, far, center } = track(s)
  if (s.way <= 1) {
    const by = mul(out, far * s.way)
    return [add(side, by), add([1 - side[0], 0], by)]
  }
  const angle = ((s.way - 1) * Math.PI) / 2,
    arm = polar(right ? angle : Math.PI - angle, 0.5)
  return [add(center, arm), sub(center, arm)]
}
// The place on the way that is closest to the hand.
function nearest(s, p) {
  const { right, side, out, far, center } = track(s),
    up = clamp(0, dot(sub(p, side), out) / far, 1),
    [x, y] = sub(p, center),
    angle = clamp(0, Math.atan2(y, right ? x : -x), Math.PI / 2),
    round = add(center, polar(right ? angle : Math.PI - angle, 0.5))
  const straight = length(sub(p, add(side, mul(out, far * up)))) < length(sub(p, round)),
    way = straight ? up : 1 + angle / (Math.PI / 2)
  // Both cuts catch the line when it is close.
  return [1, 2].find((cut) => Math.abs(cut - way) < 0.04) ?? way
}

export function puzzleCode({ puzzle: s }) {
  const [a, b] = legs(s).map((x) => +(x * s.c).toFixed(6)),
    [short, long] = a < b ? 'ab' : 'ba'
  if (s.step === 4)
    return `import sympy as sp
a, b, angle = sp.symbols("a b angle", positive=True)

# The corner is at (0, 0). One leg ends at (a, 0), the other one at (x, y).
x, y = b*sp.cos(angle), b*sp.sin(angle)
big = sp.expand(sp.simplify((x - a)**2 + y**2))
too_much = sp.simplify(a**2 + b**2 - big)
print("The big square:", big)
print("The small squares are too much by:", too_much)
print("They fit exactly at an angle of:", sp.solveset(too_much, angle, sp.Interval(0, sp.pi)))

# Your triangle
numbers = {a: ${a}, b: ${b}, angle: sp.rad(${+cornerAngle(s).toFixed(4)})}
for name, area in [("a²", a**2), ("b²", b**2), ("The big square", big), ("Too much", too_much)]:
    print(name + ":", round(area.subs(numbers), 2))`
  return `import sympy as sp
a, b = sp.symbols("a b", positive=True)

# ${long} is the longer leg. Both cuts go through the middle of its square.
half, far, near = ${long}/2, (${long} + ${short})/2, (${long} - ${short})/2
pieces = [
    [(half, half), (${long}, near), (${long}, ${long}), (far, ${long})],
    [(half, half), (far, ${long}), (0, ${long}), (0, far)],
    [(half, half), (0, far), (0, 0), (near, 0)],
    [(half, half), (near, 0), (${long}, 0), (${long}, near)],
]

def area(p):  # shoelace formula
    pairs = zip(p, p[1:] + p[:1])
    return sp.expand(sum(x*v - u*y for (x, y), (u, v) in pairs) / 2)

cut = sp.sqrt(sp.expand(${long}**2 + (far - near)**2))
total = sum(area(p) for p in pieces) + ${short}**2
print("Length of each cut:", cut)
print("Area of each piece:", [area(p) for p in pieces])
print("All five pieces:", total)
print("The big square:", cut**2)

# Your triangle
print("In numbers:", round(total.subs({a: ${a}, b: ${b}}), 3))`
}

function update(s) {
  const [A, B, C] = areas(s),
    done = solved(s),
    sign = onCircle(s) ? '=' : A + B < C ? '&lt;' : '&gt;',
    values = [A, B, C].map((v) => show(v)),
    paint = (i) => `<span style="color:${words[i]}">${values[i]}</span>`,
    sum = `${values[0]} + ${values[1]} = ${values[2]}`
  const [short, long] = legs(s)[0] < legs(s)[1] ? 'ab' : 'ba'
  showStep(s, steps)
  put(
    '#step-note',
    s.step === 3
      ? `The hole in the middle has sides of <span class="math">(${long} + ${short})/2 − (${long} − ${short})/2 = ${short}</span>.`
      : '',
  )
  put(
    '#numbers',
    formulaBox(`${paint(0)} + ${paint(1)} ${sign} ${paint(2)}`, values.join('').length + 6) +
      `<div class="area-total">Angle at the corner <strong>${show(cornerAngle(s), 0)}°</strong></div>`,
  )
  const inside = s.spots.filter((spot, i) => spot === 'in' && !trips[i]).length,
    [a, b] = legs(s).map((x) => +(x * s.c).toFixed(6))
  $('#state').textContent = [
    inside + ' of 5 in place',
    [a, b, s.c].every(Number.isInteger)
      ? 'Whole numbers'
      : Math.abs(a - b) < 1e-6
        ? 'Two equal legs'
        : 'Right triangle',
    s.way === 2 ? 'Both as long as c' : s.way < 1 ? 'Sliding up' : 'Turning',
    { '=': 'On the circle', '&lt;': 'Inside the circle', '&gt;': 'Outside the circle' }[sign],
  ][s.step - 1]
  $('#tip').textContent = tips[s.step - 1]
  $('#graph').setAttribute('aria-label', pictures[s.step - 1])
  $('#help-me').textContent = done ? 'Start again' : 'Show me'
  ask(
    [
      'Can you fill the big square with all five pieces?',
      'Where is the corner when both small squares are equally large?',
      'Is each cut really as long as c? Lay the violet line on both.',
      'Where do the two small squares fill the big one exactly?',
    ][s.step - 1],
    done &&
      [
        `Nothing is left over, and no gap stays open: ${sum}.`,
        'Right above the middle. Then each small square is half as large as the big one.',
        'Yes. The line fits on both, and two halves of a cut make one side of the big square.',
        'Only on the half circle, where the angle is 90°. So a² + b² = c² is true for right triangles only.',
      ][s.step - 1],
  )
  showCode(puzzleCode({ puzzle: s }))
  repaint()
}

const px = ([x, y]) => at(x, y)
const shape = (points, ...style) => path(points.map(px), ...style)
const square = (p, q) => {
  const [x, y] = sub(q, p)
  return [p, q, add(q, [-y, x]), add(p, [-y, x])]
}
const size = (n) => view.sx(n) - view.sx(0)

// How much room the drawing has. It reaches up between the buttons and down between
// the captions as long as it touches neither.
let fit = {}
function room(s) {
  const [tools, grid, state, tip] = ['#tools', '#grid', '#state', '#tip'].map($),
    zoom = $('#graph').offsetWidth / W,
    key = [W, H, s.step === 4, tip.offsetWidth, tools.offsetWidth].join()
  if (fit.key === key) return fit
  const gap = (left, right) => Math.min(W / 2 - left / zoom, right / zoom - W / 2) - 14,
    above = gap(tools.offsetLeft + tools.offsetWidth, grid.offsetLeft),
    below = gap(state.offsetLeft + Math.max(150, state.offsetWidth), tip.offsetLeft),
    rows = [tools, state].map((el) => el.parentElement.offsetHeight / zoom)
  // The outer corners of the leg squares move on a circle around [0.5, 0.5].
  const far = s.step === 4 ? 0.6 : 0.5,
    r = Math.SQRT2 * far,
    low = s.step === 4 ? Math.sqrt(2 * far * far + 0.5) : 1,
    wide = far + 0.5
  fit = { key, k: 0, far: r, low, wide }
  const from = (end) => Array.from({ length: 8 }, (_, i) => 14 + (Math.max(0, end - 14) * i) / 7)
  for (const top of from(rows[0] + 10))
    for (const bottom of from(rows[1] + 8)) {
      const k = Math.min((H - top - bottom) / (0.5 + r + low), (W / 2 - 10) / wide),
        deep = clamp(0, rows[0] + 8 - top, r * k)
      if (deep && Math.sqrt((r * k) ** 2 - (r * k - deep) ** 2) > above) continue
      if (bottom < rows[1] + 7 && (low - 0.5) * k > below) continue
      if (k > fit.k) Object.assign(fit, { k, top, bottom, side: 10 })
    }
  return fit
}

const left = [0, 0],
  right = [1, 0]
export function drawPuzzle({ puzzle: s }) {
  const frame = room(s),
    cell = frame.k / s.c
  sheet([0.5 - frame.wide, 0.5 + frame.wide], [-frame.low, 0.5 + frame.far], {
    equal: true,
    axes: false,
    room: frame,
    cell: () => (cell > 90 ? 0.25 : cell > 32 ? 0.5 : cell < 12 ? 5 : 1) / s.c,
  })
  const p = corner(s),
    [a, b] = legs(s),
    big = square(right, left)
  shape(big, null, 0, { fill: '#a395ff1c' })
  if (s.step === 4) drawAreas(p, a, b)
  else drawPieces(s, p, a, b, false)
  shape(big, marks[2], 3, { close: true })
  if (s.step % 2 === 0) {
    const arc = Array.from({ length: 65 }, (_, i) => px(add(middle, polar((i * Math.PI) / 64, 0.5))))
    path(arc, marks[2], 2)
    if (s.step === 2) line(px(middle), px(p), marks[2], 1.6, { dash: [5, 6] })
  }
  drawTriangle(s, p, a, b)
  if (s.step === 4) {
    const [A, B, C] = areas(s),
      rest = onCircle(s)
        ? 'Exactly enough'
        : show(Math.abs(C - A - B)) + (A + B < C ? ' missing' : ' too much')
    tag(rest, view.sx(Math.max(1, Math.hypot(a, b))) + 14, view.sy(-0.9), words[2], 'left')
  } else {
    const [x, y] = at(0, -0.5),
      name = (label, y) => text(label, x - 13, y, { size: 17, color: words[2], align: 'right' })
    if (s.step === 3 && s.way === 2) {
      name('c/2', view.sy(-0.25))
      name('c/2', view.sy(-0.75))
      line([x - 8, y], [x + 8, y], marks[2], 3)
    } else name('c = ' + (s.c === Math.SQRT2 ? '√2' : show(s.c)), y)
    // The loose pieces lie on top of everything.
    drawPieces(s, p, a, b, true)
  }
  pull(s.step % 2 ? null : px(p))
  end(s.step === 3 ? px(violet(s)[0]) : null)
}

function drawTriangle(s, p, a, b) {
  shape([left, right, p], null, 0, { fill: tints[2] })
  const [u, v] = [unit(sub(left, p)), unit(sub(right, p))],
    r = Math.min(26, size(Math.min(a, b)) * 0.3) / size(1)
  if (onCircle(s)) shape([add(p, mul(u, r)), add(p, mul(add(u, v), r)), add(p, mul(v, r))], '#7a74a0', 1.8)
  else {
    // The angle opens downwards, so both of its sides have negative directions.
    const [from, to] = [direction(u), direction(v)].map((t) => (t > 0 ? t - 2 * Math.PI : t)),
      rim = Array.from({ length: 25 }, (_, i) => add(p, polar(from + ((to - from) * i) / 24, 34 / size(1))))
    shape([p, ...rim], null, 0, { fill: marks[2] + '33' })
    shape(rim, marks[2], 2.4)
  }
  if (s.step === 3 && s.way < 2) {
    // The two parallel lines that c runs between.
    const { side, out } = track(s)
    for (const from of [side, sub(right, side)])
      line(px(add(from, mul(out, -0.2))), px(add(from, mul(out, 1.2))), marks[2] + 'a6', 1.6)
  }
  line(px(left), px(right), marks[2], 5)
  line(px(left), px(p), marks[0], 5)
  line(px(p), px(right), marks[1], 5)
  if (s.step === 3) line(...violet(s).map(px), marks[2], 6)
  const name = (i, n, spot) => {
    if (size(n) > 58) tag('ab'[i] + (size(n) > 112 ? ' = ' + show(n * s.c) : ''), ...px(spot), words[i])
  }
  name(0, a, mid(left, p))
  name(1, b, mid(p, right))
}

// Draw the pieces that lie still, or the loose ones.
function drawPieces(s, p, a, b, loose) {
  const { pieces } = perigal(a, b),
    values = areas(s),
    small = a < b ? 0 : 1,
    units = size(1) / s.c,
    away = (i) => lifted === i || !!trips[i] || (s.step === 1 && typeof s.spots[i] !== 'string')
  pieces.forEach(({ by }, i) => (shown[i] = offset(s, i, by)))
  if (!loose) {
    if (gridShown())
      for (let i = 1; i < s.c - 1e-6; i++) {
        line(at(i / s.c, 0), at(i / s.c, -1), '#7757fa2e', 1)
        line(at(0, -i / s.c), at(1, -i / s.c), '#7757fa2e', 1)
      }
    // Dashed lines show where the pieces came from.
    const dashed = [marks[1 - small] + '90', 1.6, { dash: [5, 6] }],
      home = square(...(small ? [left, p] : [p, right]))
    home.forEach((v, i) => line(px(v), px(home[(i + 1) % 4]), ...dashed))
    pieces.slice(1).forEach(({ points }) => line(px(points[0]), px(points[1]), ...dashed))
    shape(pieces[0].points, marks[small] + '90', 1.6, { dash: [5, 6], close: true })
    const name = (i, n, square, gone) => {
      if (gone && s.step < 3 && size(n) > 78)
        text('ab'[i] + '² = ' + show(values[i]), ...px(mid(square[0], square[2])), { color: words[i] })
    }
    const gone = pieces.map((_, i) => length(shown[i]) > 0.2)
    name(small, Math.min(a, b), pieces[0].points, gone[0])
    name(1 - small, Math.max(a, b), home, gone.slice(1).every(Boolean))
  }
  for (const i of order) {
    if (away(i) !== loose) continue
    const { points } = pieces[i],
      by = shown[i],
      place = points.map((v) => px(add(v, by))),
      color = i ? 1 - small : small
    if (loose) {
      const high = lifted === i ? 1 : 0.4,
        density = ctx.canvas.width / W
      ctx.shadowColor = '#211c524d'
      ctx.shadowBlur = 22 * high * density
      ctx.shadowOffsetY = 9 * high * density
    }
    path(place, null, 0, { fill: tints[color] })
    ctx.shadowColor = 'transparent'
    if (gridShown())
      for (const ends of printed(pieces[i], 1 / s.c))
        line(...ends.map((v) => px(add(v, by))), marks[color] + '4d', 1)
    path(place, marks[color], 2.4, { close: true })
    // The halves of a cut turn violet as soon as the violet line has been on it.
    if (s.step === 3 && i)
      for (const n of [1, 3]) {
        const flat = Math.abs(points[n][1] - points[0][1]) < 1e-9
        if (s.way >= (flat ? 1 : 2)) line(place[0], place[n], marks[2], 4.5)
      }
    if (grips[i].button.matches(':focus-visible')) {
      path(place, '#fff', 8, { close: true })
      path(place, '#9582ff', 4, { close: true })
    }
    const area = i ? values[1 - small] / 4 : values[small]
    text(show(area, 3), ...px(add(balance(points), by)), {
      size: clamp(12, Math.sqrt(area) * units * 0.24, 22),
      color: words[color],
    })
  }
  if (!loose) return
  if (lifted !== null && near(shown[lifted], pieces[lifted].by)) {
    const place = pieces[lifted].points.map((v) => add(v, pieces[lifted].by))
    shape(place, marks[2], 3, { close: true, dash: [7, 7] })
  }
  grips.forEach((grip, i) => {
    if (s.step > 1) return grip(null)
    const place = (v) => px(add(v, shown[i]))
    grip(place(balance(pieces[i].points)), pieces[i].points.map(place), order.indexOf(i) + 1)
    const spot = { in: 'in place', home: 'at home' }[s.spots[i]] ?? 'on the table'
    grip.button.setAttribute(
      'aria-label',
      (i ? `Piece ${i} of the larger square, ` : 'The smaller square, ') + spot,
    )
  })
}

// Step 4: how much of the big square the two small ones would fill. The square a²
// lies in its corner, and b² is a strip around it.
function drawAreas(p, a, b) {
  const sum = Math.hypot(a, b),
    inner = Math.min(sum, 1)
  const paper = (i, points) => shape(points, marks[i], 2.4, { fill: tints[i] })
  const name = (i, n, spot) => size(n) > 28 && text('ab'[i] + '²', ...px(spot), { size: 21, color: words[i] })
  paper(0, square(left, p))
  paper(1, square(p, right))
  paper(1, square([sum, 0], left))
  paper(0, square([a, 0], left))
  name(0, a, mid(p, [-p[1], p[0]]))
  name(1, b, mid(right, [p[0] + p[1], p[1] + 1 - p[0]]))
  name(0, a, [a / 2, -a / 2])
  name(1, inner - a, [(a + inner) / 2, (-a - inner) / 2])
}
