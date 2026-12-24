// The Point lesson, first tab. A camera flies to a point on the number line, ten times
// closer with every step. Everything that has a size grows and passes by. The point stays.
import { points, onRuler, lastMark, write, distance, onTheWay, address, ends, offBy } from './digits.mjs'
import {
  ink,
  purple,
  gray,
  marks,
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
  dots,
  line,
  disc,
  text,
  tag,
  handle,
  fillTrack,
} from './paper.js'
import { $, icon, slider, measures, facts, put, shell, ask, showCode } from './lesson.js'
import { drawThings } from './things.js'

export const names = { half: '½', third: '⅓', root: '√2', pi: 'π' }
export const choice = (s) =>
  Object.entries(names)
    .map(
      ([id, name]) =>
        `<button class="tool name" data-point="${id}" aria-pressed="${id === s.point}">${name}</button>`,
    )
    .join('')
export function bindChoice(choose) {
  const all = document.querySelectorAll('[data-point]')
  all.forEach((b) => {
    b.onclick = () => {
      all.forEach((other) => other.setAttribute('aria-pressed', other === b))
      choose(b.dataset.point)
    }
  })
}

// `s.depth` is the ruler that the visitor works on: its steps are 1/10^depth long.
// `s.dot` is the place of the dot on it, in tenths of a step. It is null while the dot
// is still where it was on the ruler before.
const deepest = 100
const best = (s, k) => Math.round(onRuler(points[s.point], k) * 10)
const before = (s, k) => (Math.round(onRuler(points[s.point], k)) + (k ? 0 : 3)) * 10
const now = (s) => s.dot ?? before(s, s.depth)

// The camera looks at a place on the line. Between two rulers, its depth has a fraction.
// `trip` tells how the flight began: from which ruler, with the dot where, and if it goes
// inward. `trip.point` is the point that is in the middle of the paper.
let camera, trip, place, ring

export function openZoom(s) {
  trip = ring = null
  camera = { at: points[s.point], depth: s.depth, speed: 0 }
  shell({
    tools: choice(s),
    panel:
      '<div class="step"><div aria-live="polite"><h2 id="step-title"></h2><p class="explanation" id="step-text"></p></div></div><div class="result" id="numbers"></div><div class="params">' +
      slider('depth', 'Magnification', 0, deepest, 1, s.depth) +
      `</div><div class="pair"><button class="tool play" id="go">${icon('play')}${icon('pause')}<span>Keep going</span></button><button class="primary" id="closer">10× closer${icon('next')}</button></div>`,
    tip: 'Drag your dot onto the point',
    picture:
      'A number line with a point in the middle. With every step the camera goes ten times closer: the marks move apart, new ones appear between them, and drawings of smaller and smaller things pass by.',
    insight:
      '<h2>What is a point?</h2><p>“A point is that which has no part.” With this sentence Euclid opens his geometry book, around 300 BC. A point has a place and nothing else. Every dot that we draw has a width, so it covers more points than anyone could count.</p><p>The numbers 0.3, 0.33, 0.333 … come closer to ⅓ than any gap you can name. Mathematicians say that ⅓ is their <b>limit</b>. None of them is ⅓ itself: a decimal with n digits is a whole number divided by 10<sup>n</sup>, and 10<sup>n</sup> always leaves 1 when you divide it by 3.</p>',
    actions: `<button class="tool" data-module="point/exact">${icon('target')}Hit it exactly</button>`,
  })
  place = handle(
    'Your dot',
    marks[0],
    (x) => {
      const goal = best(s, s.depth),
        reach = (W / 2 - 24) / unit() / 0.1,
        tenths = clamp(Math.ceil(goal - reach), Math.round(x * 10), Math.floor(goal + reach)),
        was = now(s)
      // A hand cannot aim at a single pixel, so close to the point the best place wins.
      s.dot = Math.abs(tenths - goal) < 2 ? goal : tenths
      s.touched = true
      update(s)
      if (s.dot === goal && was !== goal) land(s)
    },
    0.1,
  )
  bindChoice((point) => visit(s, point))
  $('#depth').oninput = (e) => {
    // A flight to another point ends here at once.
    if (trip?.kind === 'visit') camera.at = points[(trip.point = s.point)]
    const goal = +e.target.value,
      far = goal - camera.depth
    glide(s, goal, 420 + 180 * Math.log2(1 + Math.abs(far)))
    // The numbers are there at once, and the camera follows.
    Object.assign(s, { depth: goal, dot: far > 0 ? null : best(s, goal), touched: true })
    update(s)
  }
  // A flight to another point comes to its end first.
  const next = (action) => () => {
    s.touched = true
    if (trip?.kind === 'visit') trip.then = action
    else action()
  }
  $('#closer').onclick = next(() => {
    const ruler = trip?.kind === 'slide' ? s.depth : Math.ceil(camera.depth - 0.01)
    glide(s, Math.min(deepest, ruler + 1), 1250, true)
  })
  $('#go').onclick = next(() => (trip?.kind === 'cruise' ? coast(s) : cruise(s)))
  // The first visit begins far away.
  if (!s.touched && !calm.matches) {
    camera.depth = 0
    glide(s, s.depth, 2300)
  }
  update(s)
}

// ── Flights ─────────────────────────────────────────────────────────────────
// `follow` means that the numbers in the panel run along with the camera.
function depart(s, kind, inward, follow) {
  const from = Math.floor(camera.depth + 0.01)
  trip = { kind, inward, follow, point: trip?.point ?? s.point, from, dot: trip ? best(s, from) : now(s) }
  ring = null
}
function arrive(s, goal) {
  const { then } = trip
  camera = { at: points[s.point], depth: goal, speed: 0 }
  if (s.depth !== goal || trip.kind !== 'slide') s.dot = trip.inward ? null : best(s, goal)
  s.depth = goal
  trip = null
  update(s)
  // `move` stops when a flight ends. The next one begins after that.
  if (then) queueMicrotask(then)
}
// Move the camera with every picture. `step` gets the milliseconds since the last one and
// returns the ruler where the flight ends, as soon as it is there.
function fly(s, step) {
  move((ms) => {
    const was = camera.depth,
      goal = step(ms)
    camera.speed = ms ? (camera.depth - was) / ms : camera.speed
    if (goal !== undefined) arrive(s, goal)
    else {
      if (trip.follow && trip.kind !== 'visit') s.depth = Math.floor(camera.depth)
      update(s)
    }
    return goal !== undefined
  })
}
// To another ruler. A flight that is still under way keeps its speed at first.
function glide(s, goal, time, follow = false) {
  const from = camera.depth,
    far = goal - from,
    push = clamp(-3 * Math.abs(far), camera.speed * time, 3 * Math.abs(far))
  if (!far) return trip && arrive(s, goal)
  depart(s, follow ? 'dive' : 'slide', far > 0, follow)
  if (calm.matches) {
    halt()
    camera.depth = goal
    return arrive(s, goal)
  }
  let t = 0
  fly(s, (ms) => {
    t = Math.min(1, t + ms / time)
    camera.depth = from + push * t * (1 - t) ** 2 + far * t * t * (3 - 2 * t)
    return t === 1 ? goal : undefined
  })
}
// Keep going. There is a lot to see on the first rulers. Then the camera gets faster.
function cruise(s) {
  depart(s, 'cruise', true, true)
  let pace = Math.max(0, camera.speed),
    waited = 0
  fly(s, (ms) => {
    if (calm.matches) {
      // One ruler at a time, twice a second.
      waited += ms
      if (waited < 500) return
      waited = 0
      camera.depth = Math.min(deepest, Math.floor(camera.depth) + 1)
    } else {
      const rush = 1.22 ** Math.max(0, camera.depth - 13),
        goal = Math.min(rush / 850, 1 / 150, (deepest - camera.depth) / 400 + 1 / 2500)
      pace += (goal - pace) * (1 - Math.exp(-ms / 350))
      camera.depth = Math.min(deepest, camera.depth + ms * pace)
    }
    return camera.depth === deepest ? deepest : undefined
  })
}
// Slow down and stop on a whole ruler.
function coast(s) {
  if (calm.matches) return arrive(s, Math.floor(camera.depth))
  const goal = Math.min(deepest, Math.ceil(camera.depth + camera.speed * 160)),
    far = goal - camera.depth
  glide(s, goal, clamp(300, (3 * far) / Math.max(camera.speed, 1e-5), 1300), true)
}
// To another point: out of this one, along the line, and into the next one.
function visit(s, name) {
  if (name === s.point) return
  const deep = s.depth
  if (calm.matches) {
    Object.assign(s, { point: name, dot: null })
    camera.at = points[name]
    halt()
    trip = null
    return update(s)
  }
  const from = camera.at,
    start = camera.depth,
    far = Math.min(start, 9),
    [out, across, back] = [start && 420 + 75 * far, 620, deep && 640 + 95 * Math.min(deep, 9)],
    bend = (k) => 1 + 0.6 * Math.log2(Math.max(1, k / 3))
  depart(s, 'visit', false, true)
  trip.start = trip.point
  Object.assign(s, { point: name, dot: null })
  let t = 0
  fly(s, (ms) => {
    t += ms
    const share = ease(t, out, out + across)
    camera.at = onTheWay(from, points[name], share)
    if (t < out + across / 2) camera.depth = start * (1 - ease(t, 0, out)) ** bend(start)
    else {
      Object.assign(trip, { point: name, inward: true, from: 0, dot: best(s, 0) })
      camera.depth = deep * ease(t, out + across * 0.7, out + across + back) ** bend(deep)
    }
    trip.hop = share > 0 && share < 1 ? share : 0
    return t >= out + across + back ? deep : undefined
  })
}
// The dot has found its place: a ring runs outward once.
function land(s) {
  if (calm.matches || trip) return
  ring = 0
  move((ms) => {
    ring += ms / 480
    if (ring >= 1) ring = null
    repaint()
    return ring === null
  })
}

// ── The panel ───────────────────────────────────────────────────────────────
const times = (k) => (k > 6 ? `10<sup>${k}</sup>×` : (10 ** k).toLocaleString('en') + '×')
const gapText = ({ zeros, digits }) =>
  zeros > 6
    ? `${digits[0]}.${digits.slice(1)} · 10<sup>−${zeros + 1}</sup>`
    : zeros < 0
      ? digits[0] + '.' + digits.slice(1)
      : '0.' + '0'.repeat(zeros) + digits
// Digits in groups of five, like in printed tables.
const inFives = (n) => n.replace(/\.?\d{5}(?=\d)/g, '$& ')
// Long numbers keep both ends. The last digits are the ones that change.
const short = (n) => (n.length > 12 ? n.slice(0, 5) + '…' + n.slice(-4) : n)
// How wide the paper would be if its numbers were centimeters, good to about a factor
// of two.
const sizes = {
  0: 'as wide as your hand',
  1: 'as wide as a fingernail',
  2: 'as wide as a poppy seed',
  3: 'as wide as a hair',
  4: 'as wide as a red blood cell',
  5: 'as wide as a bacterium',
  6: 'as wide as a virus',
  7: 'as wide as the skin of a cell is thick',
  8: 'as wide as a sugar molecule',
  9: 'as wide as an atom',
  10: 'somewhere inside an atom',
  13: 'as wide as the core of a gold atom',
  14: 'narrower than a proton',
  34: 'narrower than anything physics can measure',
}
const size = (k) => sizes[Object.keys(sizes).findLast((from) => from <= k)]

let shown
function update(s) {
  const follow = trip?.follow,
    name = follow ? trip.point : s.point,
    here = { ...s, point: name },
    k = follow ? Math.floor(camera.depth) : s.depth,
    point = points[name],
    dot = follow ? (k === trip.from ? best(here, k) : before(here, k)) : now(s),
    miss = offBy(point, k, dot),
    digits = address(point, k, dot),
    [low, high] = ends(point, k),
    right = dot === best(here, k)
  const [title, words] = explain(s, k, right, !miss)
  put('#step-title', title)
  put('#step-text', words)
  // A new digit drops into place. While the visitor moves the dot, it only changes.
  const fresh = shown !== undefined && shown !== k && !calm.matches,
    last = fresh || (trip && $('.digits i')) ? `<i>${digits.at(-1)}</i>` : digits.at(-1)
  shown = k
  put(
    '#numbers',
    `<div class="formula digits" style="--n:${digits.length}">${inFives(digits).slice(0, -1)}${last}</div>` +
      // From the second digit on, ½ itself is the left end of its ruler.
      measures(
        [onRuler(point, k) ? 'Too small' : 'Just right', short(low), ink],
        ['Too large', short(high), ink],
      ) +
      facts(['Your dot is off by', miss ? gapText(miss) : 'nothing at all']),
  )
  $('#depth').value = k
  $('#depth').setAttribute('aria-valuetext', k > 6 ? `10 to the power of ${k} times` : times(k))
  fillTrack($('#depth'))
  put('#depth-val', times(k))
  place.button.setAttribute('aria-label', 'Your dot, now at ' + short(digits))
  const going = trip?.kind === 'cruise'
  $('#go').classList.toggle('playing', going)
  $('#go span').textContent = going ? 'Pause' : 'Keep going'
  $('#closer').disabled = $('#go').disabled = !trip && s.depth === deepest
  $('#state').textContent = 'If 1 is 1 cm, this paper is ' + size(k)
  if (!trip) showCode(zoomCode(s))
  ask(
    'Only one of these four points can be hit with a decimal. Which one?',
    !follow &&
      s.point === 'half' &&
      !miss &&
      '½, because it is exactly 0.5. The digits of the other three never stop.',
  )
  repaint()
}
function explain(s, k, right, exact) {
  const name = names[s.point],
    half = s.point === 'half'
  if (trip?.kind === 'visit')
    return ['On the way to ' + name, 'Out of one point, along the number line, and into the next one.']
  if (trip?.follow)
    return [
      'Closer and closer',
      (half ? 'Every step adds one more 0.' : `Every step gives ${name} one more digit.`) +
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
      'Go 10 times closer, and the marks move apart. The lines stay thin, because a line has no width. Your dot swells, because it has one.',
    ]
  if (!k && !right)
    return [
      'Hit the point',
      `Drag your dot along the line until it sits on ${name}. Then go 10 times closer and look again.`,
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

// ── The drawing ─────────────────────────────────────────────────────────────
// The length of one step on the ruler that is in view, and the size of the dot.
const unit = () => clamp(50, Math.min(W / 11, (H - margins.top - margins.bottom) / 6.6), 100)
const radius = 9.6
// All digits of a point, so that they can run past.
const tape = Object.fromEntries(
  Object.entries(points).map(([name, point]) => {
    const all = write(lastMark(point, deepest + 8)[0], deepest + 8)
    return [name, all.replace('.', '')]
  }),
)
export function drawZoom(s) {
  const { top, bottom } = margins,
    cx = W / 2,
    cy = top + (H - top - bottom) * 0.62,
    one = unit(),
    z = camera.depth,
    first = Math.floor(z),
    step = (i) => one * 10 ** (z - i),
    name = trip?.point ?? s.point,
    here = { ...s, point: name },
    point = points[name],
    X = (p) => cx + distance(camera.at, p) * step(0)
  // Too fast to see anything: everything that rushes past turns pale.
  const light = 1 - 0.92 * ease(Math.abs(camera.speed) * 1000, 9, 28)
  // Where the dot lies on ruler i, in tenths of a step.
  const dotOn = (i) => {
    if (!trip) return i === s.depth ? now(s) : best(here, i)
    if (!trip.inward) return i === trip.from ? trip.dot : best(here, i)
    if (i < trip.from) return best(here, i)
    const from = i === trip.from ? trip.dot : before(here, i)
    return from + (best(here, i) - from) * ease(z, i, i + 0.35)
  }
  const spot = (i) => X(point) + (dotOn(i) / 10 - onRuler(point, i)) * step(i)

  drawDots(cx, cy, z, step, light)
  // Every point has the same things around it. On the way to another one, both are there.
  if (trip?.hop) {
    drawThings(X(points[trip.start]), cy, one, z, 1 - ease(trip.hop, 0.1, 0.6))
    drawThings(X(points[s.point]), cy, one, z, ease(trip.hop, 0.4, 0.9))
  } else drawThings(cx, cy, one, z, light)

  // The old dots swell, turn pale and leave.
  for (let i = Math.max(0, first - 1); i <= Math.min(first + 1, deepest); i++) {
    const grown = z - i,
      r = radius * 10 ** grown
    if (grown < 0.02 || trip?.hop) continue
    ctx.globalAlpha = (1 - ease(grown, 1.05, 1.62)) * ease(grown, 0, 0.25) * light
    disc([spot(i), cy], r, '#ffe3cfd9', marks[0] + '66', 1.2)
    ctx.globalAlpha = 1
  }
  line([0, cy], [W, cy], '#9a99b3', 1.8)
  drawMarks(cx, cy, z, one, step, light)

  // The point: a line without a width, and its name.
  const digitsY = top + 6,
    shownNames = trip?.kind === 'visit' && z < 1.4 ? new Set([s.point, name, trip.start]) : new Set([name])
  for (const id of shownNames) {
    if (!id) continue
    const x = X(points[id])
    if (x < -30 || x > W + 30) continue
    ctx.globalAlpha = id === name ? 1 : 1 - ease(z, 0.6, 1.4)
    line([x, id === name && !trip?.hop ? digitsY + 21 : cy - 40], [x, cy + 15], ink, 1.6)
    tag(names[id], x, cy - 48, ink)
    ctx.globalAlpha = 1
  }
  drawTape(name, cx, digitsY, cy, z, step, light)

  // The dots that are still small, above everything else.
  if (trip?.hop) {
    const there = points[s.point],
      home = points[trip.start],
      [a, b] = [home, there].map(
        (p) => X(p) + (Math.round(onRuler(p, 0) * 10) / 10 - onRuler(p, 0)) * step(0),
      ),
      up = Math.sin(Math.PI * trip.hop) * 64
    solid([a + (b - a) * trip.hop, cy - up], radius)
  } else
    for (let i = Math.max(0, first); i <= Math.min(first + 1, deepest); i++) {
      const grown = z - i
      if (!trip) continue
      ctx.globalAlpha = 1 - ease(grown, 0.03, 0.55)
      solid([spot(i), cy], radius * 10 ** grown)
      ctx.globalAlpha = 1
    }
  if (ring !== null) {
    ctx.globalAlpha = 1 - ease(ring, 0.2, 1)
    disc([spot(s.depth), cy], 16 + 46 * (1 - (1 - ring) ** 3), null, marks[0], 2.5)
    ctx.globalAlpha = 1
  }
  const start = onRuler(point, s.depth)
  setView(
    (v) => cx + (v - start) * one,
    (v) => cy - v,
    (px) => start + (px - cx) / one,
    (py) => cy - py,
  )
  place(trip ? null : [spot(s.depth), cy])
}
const solid = (at, r) => {
  if (r > 0.4) disc(at, r + 2.2 * Math.min(1, r / radius), marks[0], '#fff', 4.4 * Math.min(1, r / radius))
}
// The dots of the paper come closer too, and new ones appear between them.
function drawDots(cx, cy, z, step, light) {
  const first = Math.floor(z),
    grids = [
      [first, 1],
      [first, 2],
      [first + 1, 1],
      [first + 1, 2],
    ].map(([i, parts]) => [cx - lastMark(camera.at, i)[1] * step(i), step(i) / parts]),
    seen = ([, gap]) => ease(Math.log10(gap), 1.12, 1.42),
    n = grids.findLastIndex((grid) => seen(grid) > 0)
  for (const grid of seen(grids[n]) < 1 ? [grids[n - 1], grids[n]] : [grids[n]]) {
    if (!grid) continue
    const [x, gap] = grid
    setView(
      (v) => x + v,
      (v) => cy - v,
      (px) => px - x,
      (py) => cy - py,
    )
    ctx.globalAlpha = seen(grid) * light
    dots(gap, gap)
    ctx.globalAlpha = 1
  }
}
// Marks grow with the distance between them. So do the numbers below them.
function drawMarks(cx, cy, z, one, step, light) {
  const start = Math.max(0, Math.floor(z) - 1),
    numbered = (i) => ease(step(i) / one, 0.62, 0.92)
  for (let i = start; i <= start + 3; i++) {
    const gap = step(i),
      wide = Math.log10(gap / one),
      seen = ease(wide, -1.35, -1) * light
    if (seen < 0.02) continue
    const [n, rest] = lastMark(camera.at, i),
      tall = 5 + 4.5 * ease(wide, -1, 0) + 4 * ease(wide, 0, 1),
      list = []
    for (let j = Math.ceil(rest - cx / gap); cx + (j - rest) * gap < W; j++) {
      // The marks of the ruler before are already there.
      if (i > start && (n + BigInt(j)) % 10n === 0n) continue
      list.push([j, cx + (j - rest) * gap])
    }
    ctx.globalAlpha = seen
    ctx.beginPath()
    for (const [, x] of list) {
      ctx.moveTo(x, cy)
      ctx.lineTo(x, cy + tall)
    }
    ctx.strokeStyle = '#9a99b3'
    ctx.lineWidth = 1.5
    ctx.lineCap = 'round'
    ctx.stroke()
    // The step that the point lies in, from one mark to the next.
    const here = ease(wide, -0.5, -0.05) * (1 - ease(wide, 0.15, 0.8)) * light
    if (here > 0.01) {
      ctx.globalAlpha = here
      line([cx - rest * gap, cy], [cx + (1 - rest) * gap, cy], purple, 4.5)
    }
    const [own, next] = [numbered(i), numbered(i + 1)],
      level = Math.round(z)
    if (own > 0.02)
      for (const [j, x] of list) {
        const value = n + BigInt(j),
          near = i === level && (j === 0 || j === 1),
          [a, b] = [i, i + 1].map((k) => label(value, i, k)),
          write = (string, share) => {
            ctx.globalAlpha = share * light
            text(string, x, cy + 26, {
              size: near ? 14 : 12.5,
              weight: near ? 760 : 560,
              color: near ? ink : gray,
            })
          }
        if (a === b) write(a, own)
        else {
          if (next < 1) write(a, own * (1 - next))
          if (next > 0) write(b, own * next)
        }
      }
    ctx.globalAlpha = 1
  }
}
// The number at a mark of ruler i, while ruler k is in view. Long ones only show their
// last digits.
function label(n, i, k) {
  if (k < 6) return i ? write(n, i).replace(/\.?0+$/, '') : write(n, i)
  return '…' + write(n * 10n ** BigInt(k - i), k).slice(-4)
}
// The digits of the point run past at the top. Each one rises from the ruler that shows it.
function drawTape(name, cx, y, cy, z, step, light) {
  const digits = tape[name],
    wide = 17.5,
    first = Math.floor(z),
    x = (j) => cx + (j - z) * wide - (j ? 0 : 7 * clamp(0, z, 1)),
    edge = (px) => ease(px, 26, 120) * ease(W - px, 26, 120),
    hop = trip?.hop ? Math.abs(2 * trip.hop - 1) : 1
  const put = (string, px, py, size, color, alpha, align = 'center') => {
    ctx.globalAlpha = alpha * edge(px) * hop
    if (ctx.globalAlpha < 0.02) return
    ctx.font = `800 ${size}px Manrope, Greek, sans-serif`
    ctx.textAlign = align
    ctx.textBaseline = 'middle'
    ctx.fillStyle = color
    ctx.fillText(string, px, py)
  }
  for (let j = Math.max(0, first - 40); j <= first; j++) {
    const last = 1 - ease(z, j + 0.5, j + 1)
    put(digits[j], x(j), y, 25, ink, (1 - last) * light)
    put(digits[j], x(j), y, 25, purple, last * light)
    if (!j) {
      if (z > 0.3) put('.', x(0) + 12.5, y, 25, ink, ease(z, 0.3, 0.8))
      put(names[name] + ' =', x(0) - 15, y, 21, gray, 1, 'right')
    }
  }
  const next = first + 1
  if (next <= deepest) {
    // The next digit leaves the number below the mark and flies up.
    const up = ease(z, first + 0.52, first + 1),
      mark = cx - lastMark(points[name], next)[1] * step(next),
      path = 1 - (1 - up) ** 2
    if (up)
      put(
        digits[next],
        // It passes to the right of the name.
        mark + 12 + (x(next) - mark - 12) * path + 26 * Math.sin(Math.PI * up),
        cy + 26 + (y - cy - 26) * up,
        14 + 11 * up,
        purple,
        ease(up, 0, 0.12) * light,
      )
  }
  // There is always one more.
  for (let j = next; j < next + 6; j++) {
    ctx.globalAlpha = 0.8 * (1 - (j - z) / 7) * edge(x(j)) * hop
    disc([x(j), y + 7], 1.8, '#a9a6c4')
  }
  ctx.globalAlpha = 1
  // The digit in the middle belongs to the purple step on the ruler.
  if (hop === 1) line([cx - 8, y + 19], [cx + 8, y + 19], purple, 3.5)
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
