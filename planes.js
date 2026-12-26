// The graph for three variables. Every equation is a plane in a box. Solving turns the
// planes until they stand like the walls of the box. Their common point never moves.
import { whole, writeRow, simplest } from './equations.mjs'
import {
  ink,
  marks,
  words,
  clamp,
  ease,
  mix,
  hex,
  calm,
  W,
  H,
  margins,
  repaint,
  setView,
  gridShown,
  path,
  line,
  number,
  arrow,
  disc,
  dot,
  text,
  tag,
  tagWidth,
  handle,
  holding,
} from './paper.js'
import { $, icon, ask } from './lesson.js'
import { openSolver, current, rewrite, playing, solution, lie, strength, shine } from './solver.js'

// A plane is a list [a, b, c, d] and holds all points with a·x + b·y + c·z = d.
const letters = ['x', 'y', 'z'],
  axes = [
    [1, 0, 0],
    [0, 1, 0],
    [0, 0, 1],
  ],
  dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  scaled = (a, by) => a.map((v) => v * by),
  height = ([a, b, c, d], [x, y, z]) => a * x + b * y + c * z - d

// Divide a shape into the parts below and above a plane. A shape is a list of corners.
// Two corners make a line, and one is a place.
export function cut(points, plane) {
  const heights = points.map((p) => height(plane, p)),
    parts = [[], []]
  points.forEach((p, i) => {
    const next = (i + 1) % points.length,
      [here, there] = [heights[i], heights[next]]
    if (here <= 1e-9) parts[0].push(p)
    if (here >= -1e-9) parts[1].push(p)
    if (Math.abs(here) < 1e-9 || Math.abs(there) < 1e-9 || here * there > 0) return
    if (points.length < 3 && i) return
    const between = mix(p, points[next], here / (here - there))
    parts[0].push(between)
    parts[1].push(between)
  })
  return parts.map((part) => (part.length >= Math.min(3, points.length) ? part : null))
}
// The part of a plane inside the box
function slice(plane, box) {
  const [a, b, c, d] = plane,
    size = Math.hypot(a, b, c)
  if (size < 1e-6) return null
  // Start with a sheet that is far too large, and cut it off at every wall.
  const up = [a / size, b / size, c / size],
    side = Math.abs(up[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0],
    u = cross(up, side),
    v = cross(up, u),
    middle = scaled(up, d / size),
    far = box * 40
  let sheet = [
    [1, 1],
    [-1, 1],
    [-1, -1],
    [1, -1],
  ].map(([p, q]) => middle.map((m, i) => m + (u[i] * p + v[i] * q) * far))
  for (const axis of axes) for (const way of [1, -1]) sheet &&= cut(sheet, [...scaled(axis, way), box])[0]
  return sheet
}
function cross(a, b) {
  const c = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
    size = Math.hypot(...c) || 1
  return scaled(c, 1 / size)
}

// The camera goes around the middle of the box. `project` turns numbers into pixels.
let box = 6,
  opened,
  eye,
  project,
  yaw,
  grips,
  taken,
  spot,
  shown = []
const sway = 11
// The directions from the middle of the box to the eye, to the right and up
function directions(yaw, pitch) {
  const [turn, tilt] = [(yaw * Math.PI) / 180, (pitch * Math.PI) / 180],
    [c, s] = [Math.cos(turn), Math.sin(turn)]
  return [
    [Math.cos(tilt) * c, Math.cos(tilt) * s, Math.sin(tilt)],
    [-s, c, 0],
    [-Math.sin(tilt) * c, -Math.sin(tilt) * s, Math.cos(tilt)],
  ]
}
// Seen from its edge, a plane looks like a line. Find a side from which no plane of the
// film ever does. The quarter of the room stays the same.
function goodSide({ yaw, pitch }) {
  const { first, shots } = solution(),
    planes = [first, ...shots.flatMap(({ after }) => (after ? [after] : []))]
      .flat()
      .filter((plane) => plane[0] || plane[1] || plane[2]),
    open = (side) =>
      Math.min(
        ...[-sway, 0, sway].flatMap((by) => {
          const [way] = directions(side + by, pitch)
          return planes.map((plane) => Math.abs(dot3(plane, way)) / Math.hypot(plane[0], plane[1], plane[2]))
        }),
      ),
    sides = [20, 25, 30, 35, 40, 45, 50, 55, 60, 65, 70].map((by) => Math.floor(yaw / 90) * 90 + by)
  return sides.reduce((best, side) => (open(side) > open(best) ? side : best))
}
function look(set, at) {
  // While the numbers fly, the view sways a little. That makes the depth easier to see.
  const [way, right, up] = directions(
      yaw + (calm.matches ? 0 : sway * Math.sin((at / 9) * Math.PI)),
      set.pitch,
    ),
    far = box * 9,
    { side, top, bottom } = margins,
    scale = Math.min((W - 2 * side) / 3.2, (H - top - bottom) / 2.86) / box,
    middle = [W / 2, top + (H - top - bottom) / 2 + 4]
  eye = scaled(way, far)
  project = (p) => {
    const size = (scale * far) / (far - dot3(p, way))
    return [middle[0] + dot3(p, right) * size, middle[1] - dot3(p, up) * size]
  }
  // Handles on the paper count in pixels here.
  setView(
    (x) => x,
    (y) => -y,
    (x) => x,
    (y) => -y,
  )
}
const sizes = [6, 10, 15, 25, 50, 100, 250]
function fit({ first, values, result }) {
  const reach = first.map(([a, b, c, d]) => (Math.abs(d) / (Math.hypot(a, b, c) || 1)) * 1.1)
  if (result === 'one') reach.push(...Object.values(values).map((n) => Math.abs(n) + 0.8))
  const most = Math.max(...reach)
  return sizes.find((size) => size >= most) ?? sizes.at(-1)
}

export function openPlanes(s) {
  const set = current(s)
  yaw = set.yaw
  opened = false
  grips = taken = spot = null
  shown = []
  openSolver(
    set,
    {
      tools: `<button class="tool" id="turn">${icon('spatial')}Turn</button>`,
      tip: 'Drag the paper to look around',
      picture:
        'A box with an x-axis, a y-axis and a z-axis. Each equation is a plane in it. The three planes meet in one point.',
      insight:
        '<h2>From lines to planes</h2><p>An equation with x, y and z is a flat plane. Two planes meet in a line, like two walls of a room. The third plane cuts that line in a single point: the corner of the room. Its three numbers fit all three equations.</p><p>Add one equation to another, and its plane turns around the line where the two meet. The corner is on that line, so it <b>stays</b>. Go on until every plane has one letter left. Then the planes stand like the walls of the box, and each one crosses its axis at the answer.</p>',
    },
    follow,
  )
  grips = [
    ...letters.map((letter, k) => {
      const grip = handle(
        `Plane, place on the ${letter}-axis`,
        marks[0],
        (x, y) => tilt(set, k, nearest(places(k), [x, -y])),
        1,
      )
      keys(grip, (by) => {
        const all = places(k),
          now = all.findIndex(([value]) => value === foot(set, k))
        tilt(set, k, all[clamp(0, now + by, all.length - 1)][0])
      })
      return grip
    }),
    handle('Plane, move without turning', marks[0], (x, y) => slide(set, [x, -y]), 1),
  ]
  keys(grips[3], (by) => push(set, by))
  const { button } = grips[3]
  button.addEventListener('pointerdown', () => {
    if (holding()) taken = { row: solution().rows[set.chosen], from: spot }
  })
  button.addEventListener('lostpointercapture', () => (taken = null))
  const canvas = $('#graph')
  canvas.classList.add('orbit')
  let start = null
  canvas.onpointerdown = (e) => {
    if (e.button || !e.isPrimary) return
    start = { x: e.clientX, y: e.clientY, yaw: set.yaw, pitch: set.pitch, still: true }
    canvas.setPointerCapture(e.pointerId)
  }
  canvas.onpointermove = (e) => {
    if (!start) return
    if (Math.hypot(e.clientX - start.x, e.clientY - start.y) > 4) start.still = false
    if (start.still) return
    yaw = set.yaw = start.yaw - (e.clientX - start.x) * 0.45
    set.pitch = clamp(4, start.pitch + (e.clientY - start.y) * 0.35, 80)
    repaint()
  }
  canvas.onlostpointercapture = (e) => {
    // A click on a plane picks it up.
    const hit = start?.still && shown.findLast(({ outline }) => inside(outline, onPaper(e)))
    start = null
    if (hit && !set.at) {
      set.chosen = hit.row
      choose(set)
    }
  }
  $('#turn').onclick = () => {
    set.yaw += 45
    repaint()
  }
  $('#another').addEventListener('click', () => {
    set.yaw = goodSide(set)
    repaint()
  })
  repaint()
}
function onPaper(e) {
  const { left, top, width } = $('#graph').getBoundingClientRect()
  return [((e.clientX - left) * W) / width, ((e.clientY - top) * W) / width]
}
function inside(outline, [x, y]) {
  let odd = false
  outline.forEach(([a, b], i) => {
    const [c, d] = outline.at(i - 1)
    if (b > y !== d > y && x < a + ((c - a) * (y - b)) / (d - b)) odd = !odd
  })
  return odd
}
function choose(set) {
  document
    .querySelectorAll('.equation')
    .forEach((row, i) => row.classList.toggle('chosen', i === set.chosen && !set.at))
  repaint()
}

// ── Handles ─────────────────────────────────────────────────────────────────
// Arrow keys change a value by one. Up and right are more.
function keys(grip, change) {
  grip.button.onkeydown = (e) => {
    const by = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: 1, ArrowDown: -1 }[e.key]
    if (!by) return
    e.preventDefault()
    change(by * (e.shiftKey ? 2 : 1))
  }
}
// Where a plane can cross an axis: at every whole number except 0. Beyond the ends it
// runs along the axis and never crosses it.
function places(k) {
  const list = []
  for (let value = Math.ceil(-box); value <= box; value++)
    if (value) list.push([value, project(scaled(axes[k], value))])
  return [...list, [Infinity, project(scaled(axes[k], box * 1.14))]]
}
function nearest(list, [x, y]) {
  const far = ([, [u, v]]) => Math.hypot(u - x, v - y)
  return list.reduce((best, item) => (far(item) < far(best) ? item : best))[0]
}
// Where the chosen plane crosses an axis
function foot(set, k) {
  const [n, d] = [solution().first[set.chosen][k], solution().first[set.chosen][3]]
  return Math.abs(n) < 1e-9 || Math.abs(d / n) > box ? Infinity : d / n
}
function tilt(set, k, value) {
  const row = { ...solution().rows[set.chosen] }
  row[letters[k]] = value === Infinity ? whole(0) : row[''].over(whole(value))
  if (letters.every((letter) => row[letter].zero)) return
  rewrite(set, set.chosen, writeRow(simplest(row, letters), letters))
}
function push(set, by, row = solution().rows[set.chosen]) {
  rewrite(set, set.chosen, writeRow({ ...row, '': row[''].plus(whole(by)) }, letters))
}
// The last handle moves along the axes, starting where the hand took hold of it. It goes
// to the place that is closest to the hand, and takes its plane along.
function slide(set, hand) {
  const { row, from } = taken,
    list = []
  letters.forEach((letter, k) => {
    const n = Math.abs(row[letter])
    if (!n) return
    // With a large number in front of the letter, not every place can have its turn.
    const step = Math.ceil((2 * box * n) / 2000)
    for (let by = step * Math.ceil(((-box - from[k]) * n) / step); by <= (box - from[k]) * n; by += step) {
      const place = from.map((v, i) => v + (i === k ? by / n : 0))
      list.push([{ place, by: by * Math.sign(row[letter]) }, project(place)])
    }
  })
  const { place, by } = nearest(list, hand)
  taken.place = place
  push(set, by, row)
}
const middle = (points) =>
  points &&
  scaled(
    points.reduce((a, b) => a.map((v, i) => v + b[i])),
    1 / points.length,
  )

function follow(set) {
  const film = solution(),
    { result, values, first } = film
  const lines = first.some((p, i) => first.slice(i + 1).some((q) => parallel(p, q)))
  $('#state').textContent =
    result === 'one'
      ? 'One common point'
      : result === 'none'
        ? 'No common point'
        : 'More than one common point'
  ask(
    'Move or type until two of the planes never meet. What do their equations have in common?',
    result === 'none' &&
      lines &&
      'The numbers in front of x, y and z are multiples of each other, so both planes lean the same way.',
  )
}
const parallel = (p, q) => {
  const [a, b] = [p, q].map((n) => Math.hypot(n[0], n[1], n[2]))
  return Math.abs(Math.abs(dot3(p, q)) / (a * b) - 1) < 1e-9
}

// ── The drawing ─────────────────────────────────────────────────────────────
// Draw things from the back to the front. A plane divides the room: what is behind it
// comes first, and what is in front of it comes last. The things in each half are divided
// by the next plane. `on` is the plane that a thing lies in.
function paint(planes, things, k = 0) {
  if (!things.length) return
  if (k === planes.length) return things.forEach(({ points, draw }) => draw(points))
  const halves = [[], []],
    here = []
  for (const thing of things)
    if (thing.on === k) here.push(thing)
    else cut(thing.points, planes[k]).forEach((points, i) => points && halves[i].push({ ...thing, points }))
  const near = height(planes[k], eye) > 0 ? 1 : 0
  paint(planes, halves[1 - near], k + 1)
  here.forEach(({ points, draw }) => draw(points))
  paint(planes, halves[near], k + 1)
}
const light = [0.35, 0.2, 0.92]

export function drawPlanes(s) {
  const set = current(s),
    { at } = set,
    film = solution()
  // The view glides to its goal, except under a hand.
  if (Math.abs(set.yaw - yaw) > 0.2 && !calm.matches) {
    yaw += (set.yaw - yaw) * 0.14
    requestAnimationFrame(repaint)
  } else yaw = set.yaw
  // The box gets larger when the numbers do, but never under a hand.
  const goal = holding() ? box : fit(film)
  if (Math.abs(goal / box - 1) > 0.004 && opened && !calm.matches) {
    box *= (goal / box) ** 0.16
    requestAnimationFrame(repaint)
  } else box = goal
  opened = true
  look(set, at)
  walls()

  const planes = lie(at),
    things = [],
    lit = shine(at)
  shown = []
  planes.forEach((plane, row) => {
    const sheet = slice(plane, box)
    if (!sheet) return
    const size = Math.hypot(plane[0], plane[1], plane[2]),
      strong = strength(at, row),
      facing = Math.abs(dot3(plane, light)) / size,
      picked = !at && set.chosen === row
    things.push({
      on: row,
      points: sheet,
      draw: (points) => {
        const outline = points.map(project)
        shown.push({ row, outline })
        path(outline, null, 0, { fill: '#ffffff' + hex(0.34 * strong) })
        path(outline, null, 0, {
          fill: marks[row] + hex((0.3 + 0.24 * (1 - facing) + (picked ? 0.08 : 0)) * strong),
        })
      },
    })
    if (lit?.row === row) {
      // A light runs over the plane. It is the same plane, with other numbers.
      const start = sheet[0],
        end = sheet.reduce((best, p) => (apart(p, start) > apart(best, start) ? p : best)),
        way = end.map((v, i) => v - start[i]),
        long = dot3(way, way),
        place = dot3(start, way) + long * (lit.way * 1.3 - 0.15),
        band = cut(cut(sheet, [...way, place + long * 0.07])[0] ?? [start], [...way, place - long * 0.07])[1]
      if (band?.length > 2)
        things.push({
          on: row,
          points: band,
          draw: (p) => path(p.map(project), null, 0, { fill: '#ffffffa6' }),
        })
    }
    sheet.forEach((p, i) =>
      things.push({
        on: row,
        points: [p, sheet[(i + 1) % sheet.length]],
        draw: ([a, b]) => line(project(a), project(b), marks[row] + hex(strong), picked ? 3 : 1.8),
      }),
    )
    // Where it meets the planes that come later
    planes.slice(row + 1).forEach((other) => {
      const [below, above] = cut(sheet, other),
        shared = below && above && below.filter((p) => above.some((q) => apart(p, q) < 1e-6))
      if (shared?.length === 2)
        things.push({
          on: row,
          points: shared,
          draw: ([a, b]) => line(project(a), project(b), ink + '8c', 2),
        })
    })
  })
  things.push(...furniture(set))
  paint(planes, things)

  const { result, values, found, shots } = film
  if (result === 'one') {
    const place = letters.map((letter) => Number(values[letter])),
      [x, y] = place
    // The way to each axis lies in the plane that has found its letter.
    const ways = {
      x: [place, [x, y, 0], [x, 0, 0]],
      y: [place, [x, y, 0], [0, y, 0]],
      z: [place, [0, 0, place[2]]],
    }
    for (const [letter, { start, time, row }] of Object.entries(found)) {
      if (at <= start) continue
      const done = walk(ways[letter], ease(at, start, time)).map(project),
        after = clamp(0, (at - time) / 0.6, 1),
        end = done.at(-1)
      path(done, words[row], 2.2, { dash: [2, 6] })
      disc(end, 6, marks[row], '#fff', 2)
      if (after && after < 1) disc(end, 6 + 22 * after, null, marks[row] + hex(1 - after), 2.5)
      if (at < time) continue
      const string = letter + ' = ' + values[letter],
        half = tagWidth(string) / 2,
        [dx, dy] = { x: [-half - 10, 14], y: [0, 28], z: [-half - 14, 0] }[letter]
      tag(string, end[0] + dx, end[1] + dy, words[row])
    }
    const spot = project(place),
      ring = clamp(0, (at - shots.at(-1).end + 1) / 0.8, 1)
    dot(spot, ink)
    if (ring && ring < 1) disc(spot, 7 + 34 * ring, null, ink + hex(1 - ring), 2.5)
  }
  placeGrips(set, film)
}
const apart = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])
// The first part of a way with corners
function walk(points, share) {
  const lengths = points.slice(1).map((p, i) => apart(p, points[i])),
    done = [points[0]]
  let left = share * lengths.reduce((a, b) => a + b, 0)
  for (const [i, length] of lengths.entries()) {
    done.push(mix(points[i], points[i + 1], length ? Math.min(1, left / length) : 1))
    left -= length
    if (left <= 0) break
  }
  return done
}

// The three walls behind everything, with lines on them
function walls() {
  const step = steps(),
    back = eye.map((v) => (v > 0 ? -box : box))
  for (const k of [0, 1, 2]) {
    const [i, j] = [0, 1, 2].filter((n) => n !== k),
      at = (p, q) => {
        const point = [0, 0, 0]
        point[i] = p
        point[j] = q
        point[k] = back[k]
        return project(point)
      }
    path([at(-box, -box), at(box, -box), at(box, box), at(-box, box)], '#dcdbe9', 1.2, { fill: '#fafaff' })
    if (!gridShown()) continue
    for (let v = -step * Math.ceil(box / step - 1); v < box * 0.999; v += step) {
      line(at(v, -box), at(v, box), '#ebeaf5', 1)
      line(at(-box, v), at(box, v), '#ebeaf5', 1)
    }
  }
}
const steps = () => [1, 2, 5, 10, 20, 50, 100].find((step) => box / step <= 5) ?? 100
// The axes with their names and numbers. They go through the planes.
function furniture(set) {
  const step = steps(),
    list = [],
    // A handle that waits at the end of an axis needs some room.
    waiting = (k) => !set.at && Math.abs(solution().first[set.chosen][3]) > 1e-9 && foot(set, k) === Infinity
  axes.forEach((axis, k) => {
    const [root, end, tip] = [-1, 1, 1.12].map((share) => scaled(axis, box * share)),
      [x, y] = project(tip),
      [u, v] = project(end),
      far = Math.hypot(x - u, y - v) || 1
    list.push({ points: [root, end], draw: ([a, b]) => line(project(a), project(b), '#8f8da9', 1.8) })
    list.push({ points: [tip], draw: () => arrow([u, v], [x, y], '#8f8da9', 1.8) })
    list.push({
      points: [tip],
      draw: () => {
        const off = (waiting(k) ? 38 : 17) / far
        text(letters[k], x + (x - u) * off, y + (y - v) * off, { size: 21, weight: 800 })
      },
    })
    for (let value = -step * Math.ceil(box / step - 1); value < box * 0.98; value += step) {
      if (!value) continue
      const [p, q] = project(scaled(axis, value)),
        [dx, dy] = k === 2 ? [-15, 0] : [k ? 4 : -9, 15]
      list.push({ points: [scaled(axis, value)], draw: () => disc([p, q], 1.8, '#8f8da9') })
      number(String(value).replace('-', '−'), p + dx, q + dy)
    }
  })
  return list
}

// The chosen plane has a handle on each axis, and one in the middle that moves all of it.
function placeGrips(set, { first }) {
  if (!grips) return
  const { at, chosen } = set,
    free = !playing() && !at,
    plane = first[chosen],
    sheet = free && slice(plane, box),
    turning = sheet && Math.abs(plane[3]) > 1e-9
  grips.forEach((grip, k) => {
    grip.button.style.color = marks[chosen]
    if (k < 3) {
      const value = turning && foot(set, k)
      grip(turning ? project(scaled(axes[k], value === Infinity ? box * 1.14 : value)) : null)
      return
    }
    // Without a hand it glides to the middle of its plane.
    const goal = sheet && (taken?.place ?? (taken?.from || middle(sheet)))
    spot =
      sheet && spot && !taken && !calm.matches && apart(spot, goal) > box / 200 ? mix(spot, goal, 0.2) : goal
    if (spot !== goal) requestAnimationFrame(repaint)
    grip(sheet ? project(spot) : null)
  })
}
