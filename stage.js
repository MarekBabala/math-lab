// The 3D stage of the lesson Sphere. Rust paints the solids on a glass table (`solids.mjs` describes the
// picture, `kernel.js` loads the painter), and JavaScript draws everything else on top: labels, lines, handles.
// A tab builds its scene as a pure function of its state, gives it to `paint`, and then asks `spot` where in
// the picture a place in the world is. The view that people turn belongs to the state of the lesson, so it is
// shared by all tabs and is reset together with them.
//
//   paint(s, scene, film)  paints, at the right sharpness. False means there is no picture (yet): draw nothing else.
//                          `film` can have `grid` (0 to 1) for how much of the words under the table are there.
//   spot([x, y, z])        the place on the paper for labels, lines and handles
//   slide(...)             a handle that moves along an axis of the picture
//   trace(points, ...)     a line in the world that hides where a solid is in front of it
//   table(r)               the glass table for a ball of radius r
//   radiusDial, bindRadius, title     what both tabs show for r
import {
  W,
  H,
  ctx,
  margins,
  marks,
  calm,
  clamp,
  gray,
  ink,
  narrow,
  handle,
  holding,
  gridShown,
  fade,
  repaint,
  sharpen,
  setView,
  path,
  text,
} from './paper.js'
import { $, icon } from './lesson.js'
import { dial, bindDial, playing, touch, small, equals } from './calculus.js'
import { balls, written } from './ball.mjs'
import { superscript } from './functions.mjs'
import * as S from './solids.mjs'

const { abs, min, max, hypot, sin, cos, tanh, log2, log10, floor, exp, PI } = Math

// What both tabs share. `own` and `t` are for `begin` in calculus.js, as in the other lessons.
export const start = {
  // The radius of the ball, and which real ball it is (empty for a plain radius)
  r: 2,
  ball: '',
  // The view that people turn: degrees, and how much closer
  yaw: 24,
  pitch: 16,
  zoom: 1,
  own: false,
  t: 0,
}
// The view turns between these pitches. A plain ball has its radius between these numbers on its dial, and any
// radius up to MOST can be typed.
const LOW = 5,
  HIGH = 85,
  RADII = [0.5, 4],
  MOST = 7000

// ── The size of things ──────────────────────────────────────────────────────
// A ball grows a little with its radius, from 10 % smaller at 0.5 to 10 % larger far out. The table around
// it shrinks by the same share, so that everything still fits, and its grid tells the rest.
export const grow = (r) => 1 + 0.1 * tanh(log2(max(r, 1e-9) / 2) / 1.5)
// One square of the table: 1, 2 or 5 times a power of ten, at most r / 1.5. So r = 2 has squares of 1.
export function gridStep(r) {
  const top = r / 1.5,
    power = 10 ** floor(log10(top))
  return [5, 2, 1].map((k) => k * power).find((step) => step <= top * (1 + 1e-9)) ?? power
}
// The table reaches a bit farther than the ball and its shadow: 1.55 and 1.5 times the radius to the sides.
const TABLE = [1.55, 1.5]
export function table(r, { reach = TABLE, step = gridStep(r) } = {}) {
  const u = r / grow(r)
  return S.table({
    y: -r,
    x: [-reach[0] * u, reach[0] * u],
    z: [-reach[1] * u, reach[1] * u],
    step,
    line: gridShown() ? 1 : 0,
  })
}
// The ball and its table, seen from the start view, fill the room between the buttons and the captions. The
// size does not change when somebody turns the view. `at` is where the middle of the world stands.
function fit(r) {
  const u = r / grow(r),
    probe = S.camera({ yaw: start.yaw, pitch: start.pitch, scale: 1, width: W, height: H }),
    corners = [-1, 1].flatMap((a) => [-1, 1].map((b) => [a * TABLE[0] * u, -r, b * TABLE[1] * u])),
    seen = [...corners, [0, r, 0], [0, -r, 0], [r, 0, 0], [-r, 0, 0]].map((p) => S.project(probe, p)),
    [xs, ys] = [seen.map((p) => p.x - W / 2), seen.map((p) => p.y - H / 2)],
    [left, right, up, down] = [min(...xs), max(...xs), min(...ys), max(...ys)],
    // The table may reach a little into the fade behind the buttons and the captions.
    [side, top, bottom] = [narrow() ? 10 : 24, max(8, margins.top - 8), max(8, margins.bottom - 22)],
    scale = min((W - 2 * side) / (right - left), (H - top - bottom) / (down - up))
  return {
    scale,
    at: [W / 2 - ((left + right) / 2) * scale, top + (H - top - bottom) / 2 - ((up + down) / 2) * scale],
  }
}

// ── The camera ──────────────────────────────────────────────────────────────
let camera = null,
  canvas
// The camera for this moment: the view of the visitor, plus what a film adds to it: `yaw` and `pitch` in
// degrees, `scale` as a factor, `shift`, the place in the world that comes to where the middle of the
// world stands otherwise, and `down`, how many pixels everything moves down (a slip of paper at the top needs
// room). `fitted` is the size of things and the place of the middle of the world.
export function view(s, film = {}, fitted = fit(max(s.r, 1e-9))) {
  const { yaw = 0, pitch = 0, scale = 1, shift = [0, 0, 0], down = 0 } = film,
    { scale: base, at } = fitted,
    size = base * s.zoom * scale,
    [a, b] = [(s.yaw + yaw) * (PI / 180), clamp(0, s.pitch + pitch, 90) * (PI / 180)],
    // The camera of docs/solids.md. The middle of the world always stays where `fit` put it.
    [right, up] = [
      [cos(a), 0, -sin(a)],
      [-sin(a) * sin(b), cos(b), -cos(a) * sin(b)],
    ],
    [dx, dy] = [at[0] - W / 2, at[1] + down - H / 2]
  return S.camera({
    yaw: s.yaw + yaw,
    pitch: clamp(0, s.pitch + pitch, 90),
    scale: size,
    center: [0, 1, 2].map((k) => shift[k] + (dy * up[k] - dx * right[k]) / size),
    width: W,
    height: H,
  })
}
// A new radius changes the size of things. They glide there, like the sheets of the other lessons, and they hold
// still while a handle is held, so that a handle for r stays under the hand: the ball grows with it, and
// settles when the hand lets go. A paper of another size, or one that lays out its buttons again, is not a
// new radius: the picture is right there at once.
let eased = null,
  laid = '',
  before = 0
function glide(goal) {
  const now = performance.now(),
    part = 1 - exp(-min(now - before, 50) / 70),
    place = [W, H, margins.top, margins.bottom].join()
  before = now
  if (!eased || calm.matches || place !== laid) eased = goal
  else if (!holding()) {
    const [from, to] = [eased, goal]
    eased = {
      scale: from.scale * (to.scale / from.scale) ** part,
      at: from.at.map((v, k) => v + (to.at[k] - v) * part),
    }
    const near = abs(eased.scale / to.scale - 1) < 2e-3 && eased.at.every((v, k) => abs(v - to.at[k]) < 0.5)
    if (near) eased = to
    else keep()
  }
  laid = place
  return eased
}
// The place on the paper of a point in the world, as the last picture shows it
export const spot = (point) => {
  const { x, y } = S.project(camera, point)
  return [x, y]
}
// The direction from the middle of the world to the eye. What faces the eye has a positive product with it.
export const eye = () => {
  const [a, b] = [camera.yaw * (PI / 180), camera.pitch * (PI / 180)]
  return [sin(a) * cos(b), sin(b), cos(a) * cos(b)]
}
// Does a place on a surface with this normal face the eye?
export const facing = (normal) => eye().reduce((sum, e, k) => sum + e * normal[k], 0) > 0

// ── Rust ────────────────────────────────────────────────────────────────────
// Undefined while nobody has asked, a promise's result later: a function, or null if this browser cannot run it.
let rust,
  asked = false,
  slow = false,
  wait = 0
// The page gives its painter (`loadSolids` in kernel.js), and tests give their own.
let load = async () => null
export function use(loader) {
  load = loader
  rust = undefined
  asked = false
}
function ask() {
  if (asked) return
  asked = true
  slow = false
  // A painter that comes in a blink needs no words.
  wait = setTimeout(() => ((slow = true), repaint()), 500)
  const done = (painter) => {
    clearTimeout(wait)
    asked = false
    rust = painter ?? null
    repaint()
  }
  load().then(done, () => done(null))
}
// One friendly sentence, instead of the picture
function say(...lines) {
  ctx.textBaseline = 'middle'
  lines.forEach((line, i) =>
    text(line, W / 2, H / 2 + (i - (lines.length - 1) / 2) * 26, {
      size: i ? 15 : 17,
      weight: i ? 560 : 720,
      color: i ? gray : ink,
    }),
  )
}
const nothing = () => {
  for (const hide of grips) hide(null)
  turning.hidden = true
  if (rust === null)
    say('This browser cannot draw the 3D picture.', 'The numbers and the questions still work.')
  else if (slow) say('Getting the 3D picture ready…')
  return false
}

// The grid tells how big the ball is, and a few words say how big a square is: 1 for a plain ball, and 1, 2,
// 5, 10 … units of a real ball. They stand below the edge of the table that is closest to the eye.
function square({ r, ball }, share = 1) {
  if (!gridShown() || share <= 0) return
  const [x, z] = TABLE.map((k) => (k * r) / grow(r)),
    [ex, , ez] = eye(),
    [px, py] = spot(
      [
        [0, z],
        [0, -z],
        [x, 0],
        [-x, 0],
      ]
        .reduce((a, b) => (a[0] * ex + a[1] * ez > b[0] * ex + b[1] * ez ? a : b))
        .flatMap((c, k) => (k ? [-r, c] : [c])),
    )
  const unit = balls[ball]?.unit,
    // A table that has left the paper at the bottom takes its words with it.
    low = H - margins.bottom + 6
  fade(share * (1 - clamp(0, (py + 15 - low) / 30, 1)), () =>
    text(
      `1 square = ${small(gridStep(r))}${unit ? ' ' + unit : ''}`,
      clamp(60, px, W - 60),
      min(py + 15, low),
      {
        size: 12.5,
        weight: 600,
        color: gray,
      },
    ),
  )
}

// ── Sharpness ───────────────────────────────────────────────────────────────
// While something moves, a picture gets fewer pixels if it takes more than 12 ms, and as soon as everything
// rests, every pixel of the screen. These are the numbers of pixels to try, from many to few.
const LEVELS = [3e6, 2e6, 1.4e6, 1e6, 7e5, 5e5, 3.5e5, 2.5e5, 1.6e5]
let level = 2,
  recent = [],
  last = -1e9,
  settle = 0,
  rested = false
const moving = () => !rested && (holding() || playing() || !!motion || performance.now() - last < 120)
// Paint the scene. Everything in it is a pure function of the state, so a picture can be drawn again at any
// moment. Returns true if the painter has put a picture on the paper.
export function paint(s, scene, film) {
  camera = view(s, film, glide(fit(max(s.r, 1e-9))))
  if (rust === undefined) ask()
  if (!rust) return nothing()
  const busy = moving(),
    begin = performance.now()
  rested = false
  sharpen(busy ? LEVELS[level] : Infinity)
  try {
    rust(ctx, scene, camera)
  } catch (error) {
    console.error('Rust stopped, so there is no 3D picture.', error)
    rust = null
    return nothing()
  }
  turning.hidden = false
  square(s, film?.grid)
  const ms = performance.now() - begin
  last = begin
  if (!busy) return true
  // A picture that takes too long costs pixels, and quick ones give them back. One slow picture means nothing
  // (a garbage collection, another tab), so four are judged together. Fewer pixels hardly help when the time
  // goes elsewhere, so a level comes back as soon as the pictures are under 9 ms, not only when they are very
  // quick, or one slow moment would blur the rest of a film.
  recent.push(ms)
  if (recent.length === 4) {
    const average = recent.reduce((sum, n) => sum + n) / 4,
      limited = canvas.width * canvas.height > 0.8 * LEVELS[level]
    recent = []
    if (average > 12 && level < LEVELS.length - 1) level++
    else if (average < 9 && limited && level > 0) level--
  }
  clearTimeout(settle)
  settle = setTimeout(() => ((rested = true), repaint()), 160)
  return true
}

// ── Turning ─────────────────────────────────────────────────────────────────
const wrap = (yaw) => ((((yaw + 180) % 360) + 360) % 360) - 180
// What goes on by itself after a hand has let go, or after a click: a fling that slows down, or a turn to a place.
let motion = null,
  frame = 0,
  state,
  turning
function turn(yaw, pitch) {
  state.yaw = wrap(yaw)
  state.pitch = clamp(LOW, pitch, HIGH)
  repaint()
}
function go(now) {
  frame = 0
  // Somebody has gone to another lesson in the meantime.
  if (canvas !== $('#graph')) return (motion = null)
  if (motion) {
    const s = state,
      passed = min(now - (motion.last ?? now), 50)
    motion.last = now
    if (motion.to !== undefined) {
      const p = clamp(0, (now - motion.start) / motion.ms, 1)
      s.yaw = wrap(motion.from + (motion.to - motion.from) * (1 - (1 - p) ** 3))
      if (p === 1) motion = null
    } else {
      // Like a ball on a table: the speed is halved every 180 ms.
      const [vyaw, vpitch] = motion.speed.map((v) => v * exp(-passed / 260))
      s.yaw = wrap(s.yaw + vyaw * passed)
      s.pitch = clamp(LOW, s.pitch + vpitch * passed, HIGH)
      motion.speed = [vyaw, s.pitch === LOW || s.pitch === HIGH ? 0 : vpitch]
      if (hypot(...motion.speed) < 0.004) motion = null
    }
  }
  repaint()
  if (motion) keep()
}
const keep = () => (frame ||= requestAnimationFrame(go))
// A click on the turn handle turns the view by 45°, smoothly. A second click on the way adds another 45°.
function quarter(s, way) {
  const from = s.yaw,
    to = (motion?.to ?? from) + way * 45
  if (calm.matches) return turn(to, s.pitch)
  motion = { from, to, start: performance.now(), ms: 380 }
  keep()
}
// A hand on the picture: dragging turns it by half a degree for every pixel, two fingers come closer or
// go apart, and a quick flick goes on turning for a moment.
function hand(s) {
  const fingers = new Map()
  let grab = null,
    pinch = null,
    track = []
  canvas.onpointerdown = (e) => {
    canvas.setPointerCapture(e.pointerId)
    fingers.set(e.pointerId, [e.clientX, e.clientY])
    motion = null
    if (fingers.size === 2) {
      grab = null
      pinch = { gap: gap(), zoom: s.zoom }
    } else if (e.isPrimary && !e.button) {
      grab = { x: e.clientX, y: e.clientY, yaw: s.yaw, pitch: s.pitch }
      track = [[e.timeStamp, e.clientX, e.clientY]]
      // The first picture of a movement already has fewer pixels.
      last = performance.now()
    }
  }
  const gap = () => {
    const [a, b] = [...fingers.values()]
    return hypot(a[0] - b[0], a[1] - b[1])
  }
  canvas.onpointermove = (e) => {
    if (!fingers.has(e.pointerId)) return
    fingers.set(e.pointerId, [e.clientX, e.clientY])
    if (pinch) {
      s.zoom = clamp(0.6, pinch.zoom * (gap() / pinch.gap), 1.8)
      return repaint()
    }
    if (!grab) return
    // Dragging to the right turns the ball to the right, so the eye goes to the left.
    turn(grab.yaw - (e.clientX - grab.x) * 0.5, grab.pitch + (e.clientY - grab.y) * 0.5)
    track = [...track.filter(([time]) => e.timeStamp - time < 80), [e.timeStamp, e.clientX, e.clientY]]
  }
  canvas.onpointerup =
    canvas.onpointercancel =
    canvas.onlostpointercapture =
      (e) => {
        fingers.delete(e.pointerId)
        if (fingers.size < 2) pinch = null
        if (!grab || e.type !== 'pointerup') return (grab = null)
        // How fast the hand was going when it let go. A hand that stopped before has no speed.
        const [time, x, y] = track[0],
          long = e.timeStamp - time,
          [vx, vy] =
            long > 0 && e.timeStamp - track.at(-1)[0] < 60
              ? [(e.clientX - x) / long, (e.clientY - y) / long]
              : [0, 0]
        grab = null
        if (!calm.matches && hypot(vx, vy) > 0.05) {
          motion = { speed: [-vx * 0.5, vy * 0.5] }
          keep()
        }
      }
  // A pinch on a touch pad is a wheel with the Ctrl key.
  canvas.onwheel = (e) => {
    if (!e.ctrlKey) return
    e.preventDefault()
    s.zoom = clamp(0.6, s.zoom * exp(-e.deltaY * 0.01), 1.8)
    repaint()
  }
}
// The round handle in the corner is for everybody who cannot drag: a click turns the view by 45°, the arrow
// keys turn it by 5° (Shift: 15°), and + and − come closer and go away.
function turner(s) {
  const button = document.createElement('button')
  button.type = 'button'
  button.className = 'turn'
  button.title = 'Turn the view. Click for a turn of 45°, or use the arrow keys.'
  button.setAttribute('aria-label', 'Turn the view')
  button.innerHTML = icon('turn')
  button.onclick = () => quarter(s, -1)
  button.onkeydown = (e) => {
    const step = e.shiftKey ? 15 : 5,
      way = { ArrowLeft: [step, 0], ArrowRight: [-step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[e.key]
    if (way) {
      e.preventDefault()
      motion = null
      return turn(s.yaw + way[0], s.pitch + way[1])
    }
    if (e.key === '+' || e.key === '=' || e.key === '-') {
      s.zoom = clamp(0.6, s.zoom * (e.key === '-' ? 1 / 1.1 : 1.1), 1.8)
      repaint()
    }
  }
  // Without a picture there is nothing to turn.
  button.hidden = true
  turning = button
  canvas.nextElementSibling.append(button)
}

// ── Handles ─────────────────────────────────────────────────────────────────
let grips = []
// A handle that moves along an axis of the picture: a line in the direction `axis` through a place of the
// world, with numbers along it. `set` gets the number that the hand is at, `step` is for the arrow keys: the
// arrows to the right and up make the number larger, Shift makes four times as much. Call the result
// with the number at which the handle stands, and with the place where the numbers start, if that is not the
// middle of the world. When the view looks along the axis, so that a unit of it is less than a quarter as long as
// a unit of the picture, the handle hides, and what is typed in the panel still works.
export function slide(label, color, { axis, set, step }) {
  const along = () => {
      const [a, b] = [grip.origin, grip.origin.map((c, k) => c + axis[k])].map(spot)
      return [a, [b[0] - a[0], b[1] - a[1]]]
    },
    grip = handle(label, color, (x, y) => {
      const [a, d] = along(),
        size = d[0] ** 2 + d[1] ** 2
      if (size) set(((x - a[0]) * d[0] + (y - a[1]) * d[1]) / size)
    })
  grip.button.onkeydown = (e) => {
    const way = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key]
    if (!way) return
    e.preventDefault()
    set(grip.value + way * (step.call ? step() : step) * (e.shiftKey ? 4 : 1))
  }
  // A film can fade a handle away with `alpha`.
  const show = (value, origin = [0, 0, 0], alpha = 1) => {
    if (value === null) return grip(null)
    Object.assign(grip, { value, origin })
    const [a, d] = along()
    // A big ball has small units: what counts is how short the axis is next to the picture, not in pixels.
    grip(hypot(...d) < 0.25 * camera.scale ? null : [a[0] + d[0] * value, a[1] + d[1] * value], 48, alpha)
  }
  grips.push(show)
  return show
}
// The step of a handle for r: 0.1 for the balls of the dial, and one place below the first digit of r for the larger
// ones, such as 100 km for the Earth.
export const radiusStep = (r) => max(0.1, 10 ** (floor(log10(max(r, 1e-9))) - 1))
// The handle for r at the top of the ball. A hand makes r round: two digits for small balls, three for large ones.
export function radiusHandle(s) {
  return slide('Radius r', marks[0], {
    axis: [0, 1, 0],
    set: (r) => touch(s, { r: clamp(...limits(s, +r.toPrecision(r < 10 ? 2 : 3))), own: true }),
    step: () => radiusStep(s.r),
  })
}

// ── Lines that hide behind solids ───────────────────────────────────────────
// A line in the world, as a list of points that are close enough to look smooth. `shows` tells for every
// point if it can be seen. The line is only there where it is: it breaks off behind a solid and comes back.
// A rule is a question about the eye: for an axis inside the missing quarter of a ball, "does the eye
// look into that quarter?", and for a place on a surface, `facing(normal)`.
export function trace(points, shows, color, width = 2, style = {}) {
  let run = []
  const end = () => {
    if (run.length > 1) path(run, color, width, style)
    run = []
  }
  for (const point of points)
    if (shows(point)) run.push(spot(point))
    else end()
  end()
}

// Is a place hidden by a solid ball? It is inside, or the way from it to the eye goes through the ball. A place
// on the ball itself is hidden when it faces away from the eye.
export function behind(point, center, radius) {
  const d = point.map((c, k) => c - center[k]),
    far = d.reduce((sum, c) => sum + c * c, 0),
    // The eye line comes closest to the middle of the ball after this far. A negative number: it goes away.
    near = -eye().reduce((sum, e, k) => sum + e * d[k], 0),
    small = radius * radius * (1 - 1e-9)
  return far < small || (near > 0 && far - near * near < small)
}

// ── Numbers for people ──────────────────────────────────────────────────────
// Two decimals, such as 33.51, and two digits for a number below 1, such as 0.26 and 0.0041. From 100,000 on, a
// power of ten with two digits, such as 2.2·10⁶: more digits would only be noise.
// (A number below 10⁻²⁰ is a power of ten anyway, and `toFixed` has a limit.)
const decimals = (n) => (n && abs(n) < 1 ? min(1 - floor(log10(abs(n))), 20) : 2),
  far = (n) => abs(n) >= 1e5 && Number.isFinite(n)
export function tidy(n) {
  if (!far(n)) return small(n, decimals(n))
  const [head, power] = n.toExponential(1).split('e')
  return (
    (abs(+head) === 1 ? (n < 0 ? '−' : '') : String(+head).replace('-', '−') + '·') +
    '10' +
    superscript(+power)
  )
}
// The sign in front of it: = if nothing was rounded
export const same = (n) => (!far(n) ? equals([n, decimals(n)]) : +n.toExponential(1) === n ? '=' : '≈')
// A number with π in it, as people write it: 32π/3 ≈ 33.51, or ≈ 100.06 where no short exact one exists.
// A real ball has a unit.
export function pi(q, unit) {
  // Nothing is 0, and not 0π = 0.
  if (!q.value) return '0' + (unit ? ' ' + unit : '')
  const { text, exact, rounded } = written(q, tidy),
    sign = same(q.value)
  return (
    (exact ? `${text} ${sign} ${rounded}` : `${sign === '=' ? '' : '≈ '}${rounded}`) +
    (unit ? ' ' + unit : '')
  )
}

// ── Words, and what both tabs show for r ────────────────────────────────────
// The first row of the panel: a real ball by its name, otherwise its radius
export function title({ r, ball }) {
  const unit = balls[ball]?.unit
  return ball && balls[ball].r === r ? balls[ball].name : `Radius ${small(r)}${unit ? ' ' + unit : ''}`
}
// The picture in words, for people who cannot see it
let said = ''
export function describe(words) {
  if (said !== words) $('#graph').setAttribute('aria-label', (said = words))
}
// The dial for r, orange like every radius and height
export const radiusDial = () => dial('r', 'Radius r', RADII[0], RADII[1], 0.1, 0)
// A hand can make a real ball a quarter of its size, or twice as large, and a plain ball as the dial says.
const limits = ({ ball }, r) => {
  const [low, high] = ball ? [balls[ball].r / 4, balls[ball].r * 2] : RADII
  return [low, r, high]
}
export function bindRadius(s) {
  bindDial(
    s,
    'r',
    () => s.r,
    (r) => {
      if (r < RADII[0]) return `Make the radius at least ${RADII[0]}.`
      if (r > MOST) return `Stay between ${RADII[0]} and ${small(MOST)}.`
      touch(s, { r, own: true })
    },
    // A radius is never negative, so "between −7000 and 7000" would promise too much: the field says the range itself.
    { most: Infinity, text: small },
  )
}

// ── Opening ─────────────────────────────────────────────────────────────────
// Call this once the tab has laid out its page: the picture can be turned, and Rust is on its way.
export function open(s) {
  canvas = $('#graph')
  state = s
  grips = []
  motion = null
  eased = null
  said = ''
  clearTimeout(settle)
  rested = false
  // Handles get the place of the hand on the paper, so a number on the paper is that place.
  setView(
    (x) => x,
    (y) => y,
    (x) => x,
    (y) => y,
  )
  canvas.className = 'orbit'
  hand(s)
  turner(s)
  if (!rust) ask()
}
