// The Point lesson, second tab. Lines, circles and a wheel meet the same four points
// exactly. Every way has texts for the parts of its movement, the piece of paper it needs,
// a drawing for each moment from 0 to 1, and a handle to play with.
import {
  ink,
  gray,
  marks,
  words,
  tints,
  clamp,
  ease,
  calm,
  W,
  move,
  halt,
  view,
  sheet,
  axis,
  at,
  corners,
  line,
  path,
  disc,
  text,
  tag,
  handle,
  repaint,
  fillTrack,
} from './paper.js'
import { $, icon, formulaBox, facts, put, shell, ask, showCode } from './lesson.js'
import { names, choice, bindChoice } from './point.js'

const turn = (x, y, r, from, to) =>
  Array.from({ length: 49 }, (_, i) => {
    const a = from + ((to - from) * i) / 48
    return at(x + r * Math.cos(a), y + r * Math.sin(a))
  })
const grow = (x, y, X, Y, share, ...style) =>
  share && line(at(x, y), at(x + (X - x) * share, y + (Y - y) * share), ...style)
const faint = '#a9a6c4'
const ways = {
  half: {
    title: 'Halve it with a compass',
    tools: 'Ruler and compass',
    time: 4600,
    paper: [
      [-0.72, 1.72],
      [-0.86, 0.86],
    ],
    texts: [
      [0, 'Draw a circle around 0, and another one of the same size around 1.'],
      [0.55, 'Join the two places where the circles cross.'],
      [0.8, 'Every place on this line is as far from 0 as from 1. So it meets the ruler exactly at ½.'],
    ],
    draw(t, { reach }) {
      const high = Math.sqrt(reach ** 2 - 0.25),
        [one, two, cut] = [ease(t, 0, 0.3), ease(t, 0.25, 0.55), ease(t, 0.6, 0.8)]
      const from = Math.atan2(high, 0.5)
      if (one) path(turn(0, 0, reach, from, from + 2 * Math.PI * one), marks[1], 2.4)
      if (two) path(turn(1, 0, reach, Math.PI - from, Math.PI - from - 2 * Math.PI * two), marks[1], 2.4)
      grow(0, 0, 0.5, high, ease(t, 0.5, 0.6), marks[1], 1.6, { dash: [5, 6] })
      grow(1, 0, 0.5, high, ease(t, 0.5, 0.6), marks[1], 1.6, { dash: [5, 6] })
      grow(0.5, high, 0.5, -high, cut, ink, 2.6)
      if (t > 0.55) disc(at(0.5, -high), 5, ink, '#fff', 2)
      return [0.5, high]
    },
    drag: (s, x, y) => ({ reach: clamp(0.56, Math.hypot(0.5, y), 0.98), t: 1 }),
    label: 'Open the compass wider',
  },
  third: {
    title: 'Cut it into three',
    tools: 'Ruler and compass',
    time: 5200,
    paper: [
      [-0.12, 1.2],
      [-0.12, 0.92],
    ],
    texts: [
      [0, 'Draw a slanted line from 0 and mark three equal steps on it, as long as you like.'],
      [0.36, 'Join the last mark with 1.'],
      [0.55, 'Draw parallel lines through the other two marks.'],
      [
        0.85,
        'Equal steps on one line give equal steps on the other. So the line through the first mark meets the ruler exactly at ⅓.',
      ],
    ],
    draw(t, { slant: [x, y] }) {
      grow(0, 0, x, y, ease(t, 0, 0.34), marks[1], 3)
      grow(x, y, 1, 0, ease(t, 0.36, 0.52), marks[2], 2.8)
      grow((2 * x) / 3, (2 * y) / 3, 2 / 3, 0, ease(t, 0.55, 0.7), marks[2], 2.8)
      grow(x / 3, y / 3, 1 / 3, 0, ease(t, 0.68, 0.84), marks[2], 2.8)
      for (const i of [1, 2])
        if (t > (0.34 * i) / 3) disc(at((x * i) / 3, (y * i) / 3), 5, marks[1], '#fff', 2)
      if (t > 0.8) {
        disc(at(2 / 3, 0), 5, ink, '#fff', 2)
        tag('⅔', ...shift(at(2 / 3, 0), 0, 44), gray)
      }
      return [x, y]
    },
    drag: (s, x, y) => ({ slant: [clamp(0.1, x, 1.15), clamp(0.25, y, 0.88)], t: 1 }),
    label: 'Tilt the slanted line',
  },
  root: {
    title: 'Swing the diagonal',
    tools: 'Ruler and compass',
    time: 4800,
    paper: [
      [-0.2, 1.72],
      [-0.12, 1.12],
    ],
    texts: [
      [0, 'Draw a square with sides of 1 on the ruler.'],
      [0.3, 'Its diagonal is √(1² + 1²) = √2 long. That is the Pythagorean theorem.'],
      [0.5, 'Swing the diagonal down with a compass. It lands exactly on √2.'],
    ],
    draw(t) {
      const up = ease(t, 0, 0.28),
        across = ease(t, 0.3, 0.48),
        angle = (Math.PI / 4) * (1 - ease(t, 0.5, 0.92)),
        [x, y] = [Math.SQRT2 * Math.cos(angle), Math.SQRT2 * Math.sin(angle)]
      if (up) path(corners(0, 0, 1, 0, 1, up, 0, up), marks[1], 2.4, { fill: tints[1] })
      if (up === 1) {
        text('1', ...shift(at(0, 0.5), -16, 0), { size: 18, color: words[1] })
        text('1', ...shift(at(0.5, 1), 0, -16), { size: 18, color: words[1] })
      }
      if (t > 0.5) {
        path(turn(0, 0, Math.SQRT2, Math.PI / 4, angle), marks[2], 1.8, { dash: [6, 6] })
        line(at(0, 0), at(1, 1), marks[2], 1.6, { dash: [6, 6] })
        line(at(0, 0), at(x, y), marks[2], 5)
        return [x, y]
      }
      grow(0, 0, 1, 1, across, marks[2], 5)
      return null
    },
    // Turn back the easing: find the moment at which the diagonal has this angle.
    drag(s, x, y) {
      const goal = clamp(0, Math.atan2(y, x) / (Math.PI / 4), 1)
      return { t: moment((t) => ease(t, 0.5, 0.92), 1 - goal, 0.505, 1) }
    },
    label: 'Swing the diagonal',
  },
  pi: {
    title: 'Roll a wheel',
    tools: 'A wheel',
    time: 5600,
    paper: [
      [-0.62, 3.72],
      [-0.12, 1.12],
    ],
    texts: [
      [0, 'Put a wheel with a diameter of 1 on the ruler, so that it touches 0.'],
      [0.1, 'Let it roll for one full turn. It lays down its whole rim on the ruler.'],
      [0.9, 'The rim of every wheel is π times as long as its diameter. So this one stops exactly at π.'],
    ],
    draw(t) {
      const x = Math.PI * ease(t, 0.08, 0.92),
        rim = (at) => [at - Math.sin(2 * at) / 2, 0.5 - Math.cos(2 * at) / 2]
      const trail = Array.from({ length: 97 }, (_, i) => at(...rim((x * i) / 96)))
      disc(at(x, 0.5), at(0.5, 0)[0] - at(0, 0)[0], '#a395ff24', marks[2], 3)
      if (x) path(trail, marks[0], 2, { dash: [3, 6] })
      line(at(...rim(x)), at(2 * x - rim(x)[0], 1 - rim(x)[1]), faint, 1.8)
      if (x) line(at(0, 0), at(x, 0), marks[2], 5)
      if (t < 0.08) text('1', ...shift(at(x, 0.75), 14, 0), { size: 18, color: words[2] })
      disc(at(...rim(x)), 5.5, marks[0], '#fff', 2)
      return [x, 0.5]
    },
    drag: (s, x) => ({ t: moment((t) => ease(t, 0.08, 0.92), clamp(0, x / Math.PI, 1), 0, 1) }),
    label: 'Roll the wheel',
  },
}
const shift = ([x, y], dx, dy) => [x + dx, y + dy]
// The moment at which a growing value reaches a goal.
function moment(value, goal, from, to) {
  for (let i = 0; i < 30; i++) {
    const middle = (from + to) / 2
    if (value(middle) < goal) from = middle
    else to = middle
  }
  return goal > 0.999 ? 1 : to
}
let grip, going

export function openExact(s) {
  shell({
    tools: choice(s),
    panel: `<div class="step"><div aria-live="polite"><h2 id="step-title"></h2><p class="explanation" id="step-text"></p></div></div><div class="result" id="numbers"></div>
      <div><div class="timeline"><button class="rewind" id="rewind" aria-label="Back to the start" title="Back to the start">${icon('reset')}</button><input id="progress" type="range" min="0" max="1000" value="0" aria-label="Progress of the drawing"></div><button class="primary play" id="build">${icon('play')}${icon('pause')}<span></span></button></div>`,
    tip: '',
    picture: 'A ruler, and lines and circles that meet it exactly at the point.',
    insight:
      '<h2>Exact, without a single digit</h2><p>Lines and circles have no width, so every place where two of them cross is exact. On paper a pencil line is a little wide, and the drawing is only close. It is the reason behind the drawing that makes the point exact.</p><p>Why does no fraction hit √2? Suppose √2 = a/b, and the fraction cannot be made simpler. Then a² = 2b², so a is even. Write it as 2c, and you get b² = 2c², so b is even too. Now the fraction could be made simpler after all, which is a contradiction.</p>',
    actions: `<button class="tool" data-module="pythagoras/puzzle" data-triple="1–1–√2">${icon('puzzle')}Why the diagonal is √2</button>`,
  })
  grip = handle(
    '',
    marks[0],
    (x, y) => {
      halt()
      going = null
      Object.assign(s, ways[s.point].drag(s, x, y))
      updateExact(s)
    },
    0.05,
  )
  const play = () => {
    going = 'on'
    if (s.t === 1) s.t = 0
    if (calm.matches) s.t = 1
    move((ms) => {
      s.t = Math.min(1, s.t + ms / ways[s.point].time)
      if (s.t === 1) going = null
      updateExact(s)
      return s.t === 1
    })
  }
  const rest = (t) => {
    halt()
    going = null
    s.t = t
    updateExact(s)
  }
  bindChoice((point) => {
    s.point = point
    s.dot = null
    s.t = 0
    play()
  })
  $('#build').onclick = () => (going ? rest(s.t) : play())
  $('#rewind').onclick = () => rest(0)
  $('#progress').oninput = (e) => rest(e.target.value / 1000)
  s.t = 0
  play()
  updateExact(s)
}
function updateExact(s) {
  const way = ways[s.point],
    { t } = s
  put('#step-title', way.title)
  put('#step-text', way.texts.findLast(([from]) => from <= t)[1])
  put(
    '#numbers',
    formulaBox({ half: '½', third: '⅓', root: '√2 = 1.4142…', pi: 'π = 3.1415…' }[s.point], 12) +
      facts(['Tools', way.tools], ['Off by', t === 1 ? 'nothing at all' : '…']),
  )
  $('#build').classList.toggle('playing', !!going)
  $('#build span').textContent = going ? 'Pause' : t === 1 ? 'Play again' : t ? 'Continue' : 'Play'
  $('#progress').value = Math.round(t * 1000)
  $('#progress').setAttribute('aria-valuetext', Math.round(t * 100) + ' percent')
  fillTrack($('#progress'))
  $('#state').textContent = t === 1 ? names[s.point] + ', exactly' : 'Under construction'
  $('#tip').textContent = {
    half: 'Drag the crossing',
    third: 'Drag the end of the slanted line',
    root: 'Drag the end of the diagonal',
    pi: 'Drag the wheel',
  }[s.point]
  showCode(exactCode(s))
  ask(
    'One of these four points is out of reach for ruler and compass. Which one?',
    s.point === 'pi' &&
      t === 1 &&
      'π. Ferdinand von Lindemann proved in 1882 that they cannot reach it. But a wheel gets there.',
  )
  repaint()
}
export function drawExact(s) {
  const way = ways[s.point],
    { t } = s,
    exact = { half: 0.5, third: 1 / 3, root: Math.SQRT2, pi: Math.PI }[s.point]
  sheet(...way.paper, { equal: true, axes: false })
  const y = at(0, 0)[1]
  axis([0, y], [W, y])
  for (let i = Math.ceil(view.ix(0) * 10); i < view.ix(W) * 10; i++) {
    const x = at(i / 10, 0)[0],
      whole = i % 10 === 0
    if (whole || view.sx(1) - view.sx(0) > 150) line([x, y], [x, y + (whole ? 12 : 6)], '#aeadc4', 1.5)
    if (whole && x > 16 && x < W - 16)
      text(String(i / 10).replace('-', '−'), x, y + 25, { size: 14, weight: 640, color: '#56566e' })
  }
  const spot = way.draw(t, s)
  grip(spot && at(...spot))
  grip.button.setAttribute('aria-label', way.label)
  const show = ease(t, 0.9, 1)
  if (show) {
    const [x] = at(exact, 0)
    disc([x, y], 7 * show, marks[0], '#fff', 2.5)
    // Next to the line through the two crossings, not on it.
    if (show === 1) tag(names[s.point], x + (s.point === 'half' ? 30 : 0), y + 44, ink)
  }
}

// ── The same in Python ──────────────────────────────────────────────────────
// SymPy keeps fractions exact, and decimals not.
const fraction = (x) => `Rational(${Math.round(x * 100)}, 100)`
export function exactCode(s) {
  const [x, y] = s.slant.map(fraction),
    end = s.slant.map((v) => v.toFixed(2)).join(', ')
  return {
    half: `from sympy import Circle, Line, Point, Rational

# Two circles of the same size around 0 and 1
r = ${fraction(s.reach)}
one, two = Circle(Point(0, 0), r), Circle(Point(1, 0), r)
crossings = one.intersection(two)
ruler = Line(Point(0, 0), Point(1, 0))
print("The circles cross at", crossings)
print("Their line meets the ruler at", ruler.intersection(Line(*crossings))[0])`,
    third: `from sympy import Line, Point, Rational

# Three equal steps on a slanted line, the last one at (${end})
last = Point(${x}, ${y})
first = last / 3
ruler = Line(Point(0, 0), Point(1, 0))
join = Line(last, Point(1, 0))
print("The line through the first mark meets the ruler at", ruler.intersection(join.parallel_line(first))[0])`,
    root: `from sympy import Circle, Point, Segment

# The diagonal of a square with sides of 1, swung down to the ruler
diagonal = Point(0, 0).distance(Point(1, 1))
ruler = Segment(Point(0, 0), Point(2, 0))
print("Length of the diagonal:", diagonal)
print("It lands on", Circle(Point(0, 0), diagonal).intersection(ruler)[0])`,
    pi: `import sympy as sp

# The rim of a wheel with a diameter of 1, added up from tiny pieces
t = sp.symbols("t")
x, y = sp.cos(t) / 2, sp.sin(t) / 2
speed = sp.sqrt(sp.simplify(sp.diff(x, t)**2 + sp.diff(y, t)**2))
print("After one full turn the wheel is at", sp.integrate(speed, (t, 0, 2*sp.pi)))

# Straight sides inside the wheel come closer and closer
for sides in [6, 12, 24, 48, 96]:
    print(sides, "sides:", sp.N(sides * sp.sin(sp.pi / sides), 8))`,
  }[s.point]
}
