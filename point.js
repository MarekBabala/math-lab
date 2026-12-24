// The Point lesson. The first tab puts a dot on a point and goes ten times closer,
// again and again. The second one reaches the same points exactly, with lines.
import { points, onRuler, address, ends, offBy } from './digits.mjs'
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
  margins,
  repaint,
  move,
  halt,
  setView,
  view,
  sheet,
  gap,
  dots,
  axis,
  at,
  corners,
  line,
  path,
  disc,
  text,
  tag,
  handle,
  fillTrack,
} from './paper.js'
import { $, icon, slider, formulaBox, measures, facts, put, shell, ask, showCode } from './lesson.js'

const names = { half: '½', third: '⅓', root: '√2', pi: 'π' }
const choice = (s) =>
  Object.entries(names)
    .map(
      ([id, name]) =>
        `<button class="tool name" data-point="${id}" aria-pressed="${id === s.point}">${name}</button>`,
    )
    .join('')
function bindChoice(choose) {
  const all = document.querySelectorAll('[data-point]')
  all.forEach((b) => {
    b.onclick = () => {
      all.forEach((other) => other.setAttribute('aria-pressed', other === b))
      choose(b.dataset.point)
    }
  })
}

// `s.depth` is the ruler that the visitor works on, with a fraction while the next
// one opens. `s.dot` is the place of the dot on it, in tenths of a step. It is null
// while the dot is still where it was on the ruler before.
const deepest = 100
const best = (s, k) => Math.round(onRuler(points[s.point], k) * 10)
const before = (s, k) => (k ? Math.round(onRuler(points[s.point], k)) * 10 : 70)
const now = (s) => s.dot ?? before(s, Math.floor(s.depth))
let place, going

export function openZoom(s) {
  going = null
  s.depth = Math.round(s.depth)
  shell({
    tools: choice(s),
    panel:
      '<div class="step"><div aria-live="polite"><h2 id="step-title"></h2><p class="explanation" id="step-text"></p></div></div><div class="result" id="numbers"></div><div class="params">' +
      slider('depth', 'Magnification', 0, deepest, 1, s.depth) +
      `</div><div class="pair"><button class="tool play" id="go">${icon('play')}${icon('pause')}<span>Keep going</span></button><button class="primary" id="closer">10× closer${icon('next')}</button></div>`,
    tip: 'Drag your dot onto the point',
    picture: 'Rulers below each other. Each one shows a tenth of the ruler above it, ten times larger.',
    insight:
      '<h2>What is a point?</h2><p>“A point is that which has no part.” With this sentence Euclid opens his geometry book, around 300 BC. A point has a place and nothing else. Every dot that we draw has a width, so it covers more points than anyone could count.</p><p>The numbers 0.3, 0.33, 0.333 … come closer to ⅓ than any gap you can name. Mathematicians say that ⅓ is their <b>limit</b>. None of them is ⅓ itself: a decimal with n digits is a whole number divided by 10<sup>n</sup>, and 10<sup>n</sup> always leaves 1 when you divide it by 3.</p>',
    actions: `<button class="tool" data-module="point/exact">${icon('target')}Hit it exactly</button>`,
  })
  place = handle(
    'Your dot',
    marks[0],
    (x) => {
      const tenths = clamp(0, Math.round(x * 10), 100),
        goal = best(s, s.depth)
      // A hand cannot aim at a single pixel, so close to the point the best place wins.
      s.dot = Math.abs(tenths - goal) < 2 ? goal : tenths
      s.touched = true
      update(s)
    },
    0.1,
  )
  bindChoice((point) => {
    settle(s)
    Object.assign(s, { point, dot: null })
    update(s)
  })
  $('#depth').oninput = (e) => {
    settle(s)
    Object.assign(s, { depth: +e.target.value, dot: null, touched: true })
    update(s)
  }
  $('#closer').onclick = () =>
    run(s, Math.min(deepest, Math.ceil(s.depth) + 1), going && going !== 'once' ? 'out' : 'once')
  $('#go').onclick = () => (going === 'on' ? run(s, Math.ceil(s.depth), 'out') : run(s, deepest, 'on'))
  update(s)
}
function settle(s) {
  halt()
  going = null
  s.depth = Math.round(s.depth)
}
// Go closer: one ruler at a time ('once'), without a stop and faster on the way ('on'),
// or steadily to the end of the ruler after a pause ('out').
function run(s, goal, on) {
  going = on
  s.touched = true
  let far = s.depth,
    speed = 1 / 1100
  move((ms) => {
    if (on === 'on') speed = Math.min(1 / 170, speed * 1.00035 ** ms)
    far = calm.matches && on === 'once' ? goal : Math.min(goal, far + ms * speed)
    const depth = calm.matches ? Math.floor(far) : far
    if (Math.floor(depth) > Math.floor(s.depth)) s.dot = null
    s.depth = depth
    if (far === goal) going = null
    update(s)
    return far === goal
  })
}

const times = (k) => (k > 6 ? `10<sup>${k}</sup>×` : (10 ** k).toLocaleString('en') + '×')
const distance = ({ zeros, digits }) =>
  zeros > 6
    ? `${digits[0]}.${digits.slice(1)} · 10<sup>−${zeros + 1}</sup>`
    : zeros < 0
      ? digits[0] + '.' + digits.slice(1)
      : '0.' + '0'.repeat(zeros) + digits
// Digits in groups of five, like in printed tables.
const inFives = (n) => n.replace(/\.?\d{5}(?=\d)/g, '$& ')
// Long numbers keep both ends. The last digits are the ones that change.
const short = (n) => (n.length > 12 ? n.slice(0, 5) + '…' + n.slice(-4) : n)
// How long the last ruler would be if its numbers were centimeters, good to about a
// factor of two.
const sizes = {
  0: 'as long as your hand',
  1: 'as long as a fingernail is wide',
  2: 'as long as a grain of sand',
  3: 'as long as a hair is wide',
  4: 'as long as a droplet of fog',
  5: 'as long as a bacterium',
  6: 'as long as a virus',
  7: 'as long as the skin of a cell is thick',
  8: 'as long as a sugar molecule',
  9: 'as long as an atom',
  10: 'shorter than an atom',
  13: 'as long as the core of a gold atom',
  14: 'as long as a proton',
  15: 'shorter than a proton',
  34: 'shorter than anything physics can measure',
}
const size = (k) => sizes[Object.keys(sizes).findLast((from) => from <= k)]

function update(s) {
  const k = Math.floor(s.depth),
    point = points[s.point],
    dot = now(s),
    miss = offBy(point, k, dot),
    digits = address(point, k, dot),
    [low, high] = ends(point, k)
  const right = dot === best(s, k)
  if (!going || going === 'on') {
    const [title, words] = explain(s, k, right, !miss)
    put('#step-title', title)
    put('#step-text', words)
  }
  put(
    '#numbers',
    `<div class="formula digits" style="--n:${digits.length}">${inFives(digits)}</div>` +
      // From the second digit on, ½ itself is the left end of its ruler.
      measures(
        [onRuler(point, k) ? 'Too small' : 'Just right', short(low), ink],
        ['Too large', short(high), ink],
      ) +
      facts(['Your dot is off by', miss ? distance(miss) : 'nothing at all']),
  )
  $('#depth').value = s.depth
  $('#depth').setAttribute('aria-valuetext', k > 6 ? `10 to the power of ${k} times` : times(k))
  fillTrack($('#depth'))
  put('#depth-val', times(k))
  place.button.setAttribute('aria-label', 'Your dot, now at ' + short(digits))
  $('#go').classList.toggle('playing', going === 'on')
  $('#go span').textContent = going === 'on' ? 'Pause' : 'Keep going'
  $('#closer').disabled = $('#go').disabled = s.depth === deepest
  $('#state').textContent = 'If 1 is 1 cm, the last ruler is ' + size(k)
  showCode(zoomCode(s))
  ask(
    'Only one of these four points can be hit with a decimal. Which one?',
    s.point === 'half' && !miss && '½, because it is exactly 0.5. The digits of the other three never stop.',
  )
  repaint()
}
function explain(s, k, right, exact) {
  const name = names[s.point],
    half = s.point === 'half'
  if (going)
    return [
      'Closer and closer',
      (half ? 'Every ruler adds one more 0.' : `Every ruler gives ${name} one more digit.`) +
        ' The point never gets larger, because it has no size.',
    ]
  if (exact)
    return [
      'Exactly on the point',
      '½ is 0.5, and there the digits stop. Go as close as you like: the middle of your dot stays on the point.',
    ]
  if (!s.touched)
    return [
      'A place without a size',
      'Each ruler shows a tenth of the ruler above it, ten times larger. The lines stay thin, because a line has no width. Your dot swells, because it has one.',
    ]
  if (!k && !right)
    return [
      'Hit the point',
      `Drag your dot along the ruler until it sits on ${name}. Then go 10 times closer and look again.`,
    ]
  if (half)
    return ['Next to it', 'The digits of ½ stop, so a dot can hit it. Slide yours back onto the point.']
  if (k === deepest)
    return [
      'A googol times closer',
      `That is a 1 with 100 zeros. Your dot still misses the point. We stop here, but the digits of ${name} do not.`,
    ]
  if (right)
    return [
      'It looks right',
      `Your dot now has ${k + 1} digit${k ? 's' : ''} after the point. Go 10 times closer to see if it is really there.`,
    ]
  if (k === 16)
    return [
      'Past ordinary numbers',
      'A computer number is usually full after about 16 digits. This lesson counts in whole numbers instead, so it can go on.',
    ]
  return [
    'Not on it after all',
    'Ten times closer, the point is no longer under the middle of your dot. Slide the dot back onto it.',
  ]
}

export function drawZoom(s) {
  const point = points[s.point],
    { side, top, bottom } = margins,
    x0 = side + (W < 560 ? 12 : 26),
    long = W - 2 * x0,
    room = H - top - bottom - 82,
    shown = clamp(3, Math.floor(room / 92) + 1, 6),
    space = room / (shown - 1),
    // Ten times as large, the dot just fits between two rulers.
    r = space / 20
  // One ruler at a time, the dot slides first. Without a stop, both happen at once.
  const k = Math.floor(s.depth),
    part = s.depth - k,
    steady = going === 'on' || going === 'out',
    slid = ease(part, 0, steady ? 0.5 : 0.3),
    open = steady ? part : ease(part, 0.3, 1),
    // The first rulers stand in the middle. When there is no more room, they move up.
    scroll = k + open - shown + 1,
    first = top + 50 - Math.min(0, scroll) * (space / 2),
    level = (i) => first + (i - Math.max(0, scroll)) * space
  // Dots on the paper, in line with the steps of the rulers.
  setView(
    (v) => x0 + (v * long) / 10,
    (v) => first - v * space,
    (px) => ((px - x0) * 10) / long,
    (py) => (first - py) / space,
  )
  dots(gap(long / 10), 1 / Math.round(space / 28))
  const rulers = []
  for (let i = Math.max(0, Math.floor(scroll) - 1); i <= k + (open > 0); i++) {
    const at = onRuler(point, i),
      digit = Math.floor(at),
      ruler = { i, at, digit, left: x0, long, y: level(i), full: 1 }
    if (i > k) {
      const up = rulers.at(-1),
        from = x0 + (up.digit * long) / 10
      ruler.left = from + (x0 - from) * open
      ruler.long = long * (0.1 + 0.9 * open)
      ruler.y = up.y + (ruler.y - up.y) * open
      ruler.full = open
    }
    ruler.x = (tenths) => ruler.left + (tenths * ruler.long) / 100
    rulers.push(ruler)
  }
  // The windows between the rulers lie at the bottom.
  rulers.forEach((ruler, n) => {
    const up = rulers[n - 1]
    if (!up) return
    const edge = [up.x(up.digit * 10), up.x(up.digit * 10 + 10)]
    path(
      [
        [edge[0], up.y],
        [edge[1], up.y],
        [ruler.x(100), ruler.y],
        [ruler.x(0), ruler.y],
      ],
      '#d3cbfb',
      1.2,
      { fill: '#a395ff1f' },
    )
  })
  rulers.forEach((ruler, n) => {
    const { i, at, digit, y, x, full } = ruler,
      up = rulers[n - 1],
      next = rulers[n + 1]
    if (i) {
      // It fades out with a ruler that leaves at the top.
      ctx.globalAlpha = clamp(0, 1 - (first - y) / space, 1)
      disc([x(Math.round(at) * 10), y], 10 * r * (0.1 + 0.9 * full), '#ffe3cfd9', marks[0] + '66', 1.2)
      ctx.globalAlpha = 1
    }
    if (full === 1) line([0, y], [W, y], '#d9d8e6', 1.5)
    line([x(0), y], [x(100), y], '#9a99b3', 1.8)
    for (let t = 0; t <= 10; t++) {
      const end = t % 10 === 0
      line([x(t * 10), y], [x(t * 10), y + (end ? 11 : 7) * (0.4 + 0.6 * full)], '#9a99b3', 1.5)
    }
    if (next) line([x(digit * 10), y], [x(digit * 10 + 10), y], purple, 4.5)
    if (up) {
      const a = [up.x(up.at * 10), up.y + 13],
        b = [x(at * 10), y - 16]
      if (b[1] > a[1]) line(a, b, ink + '70', 1.4, { dash: [4, 5] })
    }
  })
  rulers.forEach((ruler, n) => {
    const { i, at, digit, y, x, full } = ruler,
      next = rulers[n + 1],
      [low, high] = ends(point, i),
      show = ease(full, 0.6, 1)
    if (show) {
      for (let t = 1; t < 10; t++) {
        const chosen = next && t === digit
        text(String(t), x(t * 10), y + 21, {
          size: chosen ? 15 : 12.5,
          weight: chosen ? 800 : 560,
          color: chosen ? purple : gray,
        })
      }
      const zero = next && !digit
      text(short(low), x(0), y + 21, {
        size: zero ? 15 : 13,
        weight: zero ? 800 : 660,
        color: zero ? purple : '#56566e',
      })
      text(short(high), x(100), y + 21, { size: 13, weight: 660, color: '#56566e' })
      const spot = i < k ? best(s, i) : i === k ? now(s) : before(s, i),
        value = short(address(point, i, spot))
      // At the right end, or at the left one when the point is in the way.
      const away = x(at * 10) > x(100) - 130
      text(value, away ? side - 6 : W - side + 6, y - 17, {
        size: 15,
        weight: 720,
        color: words[0],
        align: away ? 'left' : 'right',
      })
    }
    line([x(at * 10), y - 16], [x(at * 10), y + 13], ink, 1.8)
    if (i < k || part > 0) {
      const spot = i < k ? best(s, i) : i === k ? now(s) + (best(s, k) - now(s)) * slid : null
      if (spot !== null) disc([x(spot), y], r, marks[0], '#fff', 1.6)
    }
  })
  // The name of the point stays at the top, on the line that joins all its places.
  const y = first - 36,
    n = rulers.findIndex((ruler) => ruler.y > y),
    [above, below] = [rulers[n - 1], rulers[n]]
  let X = below.x(below.at * 10)
  if (above) X += ((above.x(above.at * 10) - X) * (below.y - y)) / (below.y - above.y)
  else line([X, y], [X, below.y - 16], ink, 1.8)
  tag(names[s.point], X, y, ink)
  const { x, y: level0 } = rulers.find((ruler) => ruler.i === k)
  setView(
    (v) => x(v * 10),
    (v) => level0 - v,
    (px) => ((px - x0) * 10) / long,
    (py) => level0 - py,
  )
  place(part ? null : [x(now(s)), level0])
}

// ── Hit it exactly ──────────────────────────────────────────────────────────
// Every way has texts for the parts of its movement, the piece of paper it needs,
// a drawing for each moment from 0 to 1, and a handle to play with.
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
let grip

export function openExact(s) {
  shell({
    tools: choice(s),
    panel: `<div class="step"><div aria-live="polite"><h2 id="step-title"></h2><p class="explanation" id="step-text"></p></div></div><div class="result" id="numbers"></div>
      <div><div class="timeline"><button class="rewind" id="rewind" aria-label="Back to the start" title="Back to the start">${icon('reset')}</button><input id="progress" type="range" min="0" max="1000" value="0" aria-label="Progress of the drawing"></div><button class="primary play" id="build">${icon('play')}${icon('pause')}<span></span></button></div>`,
    tip: '',
    picture: 'A ruler, and lines and circles that meet it exactly at the point.',
    insight:
      '<h2>Exact, without a single digit</h2><p>Lines and circles have no width, so two of them cross at one exact place. On paper a pencil line is a little wide, and the drawing is only close. It is the reason behind the drawing that makes the point exact.</p><p>Why does no fraction hit √2? Suppose √2 = a/b, and the fraction cannot be made simpler. Then a² = 2b², so a is even. Write it as 2c, and you get b² = 2c², so b is even too. Now the fraction could be made simpler after all, which is a contradiction.</p>',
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
const exact = {
  half: 'sp.Rational(1, 2)',
  third: 'sp.Rational(1, 3)',
  root: 'sp.sqrt(2)',
  pi: 'sp.pi',
}
export function zoomCode(s) {
  const digits = Math.floor(s.depth) + 1
  return `import sympy as sp
point = ${exact[s.point]}

# The best decimal with 1, 2, 3 … digits, and how far off it is
for digits in range(1, ${Math.max(6, Math.min(digits, 30)) + 1}):
    parts = 10**digits
    steps = int(sp.floor(point * parts + sp.Rational(1, 2)))
    gap = abs(point - sp.Rational(steps, parts))
    print(f"{steps // parts}.{steps % parts:0{digits}}", "is off by", gap.evalf(3))
    if gap == 0:
        print("Exactly on the point")
        break`
}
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
