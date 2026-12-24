// The graphs for one and two variables. With one variable, each side of the equation is a
// line. With two, each equation is one. Solving moves the lines, but not the crossing.
import { whole, write, writeRow, through } from './equations.mjs'
import {
  ink,
  marks,
  words,
  clamp,
  ease,
  W,
  H,
  view,
  margins,
  repaint,
  sheet,
  at as spot,
  line,
  path,
  straight,
  disc,
  dot,
  tag,
  tagWidth,
  handle,
  piece,
} from './paper.js'
import { $, ask } from './lesson.js'
import { openSolver, current, rewrite, playing, solution, lie, strength, shine } from './solver.js'

// A line is a list [a, b, d] and holds all points with a·x + b·y = d.
const meet = ([a, b, d], [p, q, e]) => {
  const turn = a * q - p * b
  return Math.abs(turn) < 1e-9 ? null : [(d * q - e * b) / turn, (a * e - p * d) / turn]
}
const mix = (a, b, p) => a.map((v, i) => v + (b[i] - v) * p)

// Where hands can hold each line, and the text that these places belong to. With one
// variable, a line has a handle on the y-axis and one that turns it.
let holds, known, grips, strips, tags, touched

export function openLines(s) {
  const set = current(s),
    one = set.texts.length < 2
  holds = [null, null]
  known = []
  tags = []
  grips = null
  touched = null
  openSolver(
    set,
    one
      ? {
          tip: 'Drag a line or its handles',
          picture:
            'A graph with an x-axis and a y-axis. Each side of the equation is a line. They cross where both sides are equal.',
          insight:
            '<h2>Why you may do the same to both sides</h2><p>An equation says that two sides are equal. Draw each side as a line, and the answer is the place where the two lines cross: look straight down from there and read x.</p><p>Take x away from both sides, and both lines tilt. Add 4, and both move up. But wherever the sides were equal, they are <b>still equal</b>, so the crossing never leaves its place above x. In the end one side is x alone, and you can read the answer without a graph.</p>',
        }
      : {
          tip: 'Drag a line or its handles',
          picture:
            'A graph with an x-axis and a y-axis. Each equation is a line. The point where they cross makes both equations true.',
          insight:
            '<h2>Why you may add two equations</h2><p>Every point of a line makes its equation true. The crossing lies on both lines, so it makes <b>both</b> true. Add the two equations, and the sum is true there as well. The new line turns, but it has to go through the same crossing.</p><p>So choose the sum that makes a letter disappear. An equation with x alone is an upright line, and one with y alone lies flat. When the lines stand like the axes, you read the answer right there.</p>',
        },
    follow,
  )
  const make = one ? holdOne : holdTwo
  strips = [0, 1].map((i) => {
    const strip = make.strip(set, i)
    strip.button.onpointerenter = () => ((touched = i), repaint())
    strip.button.onpointerleave = () => ((touched = null), repaint())
    return strip
  })
  grips = [0, 1].map((i) => make.grips(set, i))
  repaint()
}

// The closest whole number that is still on the paper
const within = (most, value) => clamp(-Math.floor(most), Math.round(value), Math.floor(most))

// One variable. The first handle moves the side up and down, and the second one turns it.
const sides = () => solution().sums[0]
const height = ({ x = 0, '': n = 0 }, at) => x * at + Number(n)
function writeSide(set, i, change) {
  const { left, right } = sides(),
    both = [left, right]
  both[i] = { x: whole(0), '': whole(0), ...both[i], ...change }
  known[0] = both.map((side) => write(side, ['x'])).join(' = ')
  // Without any x there is nothing to solve.
  if (both.every((side) => !side.x || side.x.zero)) return
  rewrite(set, 0, known[0])
}
const holdOne = {
  grips: (set, i) => {
    const name = i ? 'Right side' : 'Left side'
    return [
      handle(
        name + ', up and down',
        marks[i],
        (x, y) => writeSide(set, i, { '': whole(within(reach.high, y)) }),
        1,
      ),
      handle(
        name + ', slope',
        marks[i],
        (x, y) => {
          const side = Object.values(sides())[i]
          x = within(reach.wide, x) || Math.sign(holds[i])
          holds[i] = x
          // Halves are the finest steps, so the numbers stay friendly.
          const slope = clamp(-12, Math.round(((y - height(side, 0)) / x) * 2), 12)
          writeSide(set, i, { x: whole(slope).over(whole(2)) })
        },
        () => Math.abs(holds[i]) / 2,
      ),
    ]
  },
  strip: (set, i) =>
    piece(
      i ? 'Right side, whole line' : 'Left side, whole line',
      (x, y) => {
        const side = Object.values(sides())[i],
          slope = height(side, 1) - height(side, 0)
        writeSide(set, i, { '': whole(within(reach.high, y - slope * x)) })
      },
      1,
    ),
}
// Two variables. The handles jump from one whole number to the next.
function hold(set, i, places) {
  const [[x, y], [u, v]] = places
  if (x.minus(u).zero && y.minus(v).zero) return
  holds[i] = places
  known[i] = writeRow(through(...places), ['x', 'y'])
  rewrite(set, i, known[i])
}
const holdTwo = {
  grips: (set, i) =>
    [0, 1].map((k) =>
      handle(
        `Line ${i + 1}, ${k ? 'second' : 'first'} handle`,
        marks[i],
        (x, y) => {
          const places = [...holds[i]]
          places[k] = [whole(within(reach.wide, x)), whole(within(reach.high, y))]
          hold(set, i, places)
        },
        1,
      ),
    ),
  strip: (set, i) =>
    piece(
      `Line ${i + 1}, whole line`,
      (x, y) => {
        const [[u, v]] = holds[i],
          by = [Math.round(x - u), Math.round(y - v)],
          places = holds[i].map(([p, q]) => [p.plus(whole(by[0])), q.plus(whole(by[1]))])
        if (places.every(([p, q]) => Math.abs(p) <= reach.wide && Math.abs(q) <= reach.high))
          hold(set, i, places)
      },
      1,
    ),
}

// ── The view ────────────────────────────────────────────────────────────────
// How far the graph reaches from the middle, and the heights that it shows.
let reach = { wide: 8, high: 6 }
function look(film) {
  const ratio = (W - 2 * margins.side) / (H - margins.top - margins.bottom),
    spots = [film.first, ...film.shots.flatMap(({ after }) => (after ? [after] : []))]
      .map((lines) => meet(...lines))
      .filter((p) => p && Math.abs(p[0]) < 100 && Math.abs(p[1]) < 400)
  // Without a crossing, show the part of each line that is closest to the middle.
  for (const [a, b, d] of film.first) {
    const size = a * a + b * b
    if (size && (!film.one || !spots.length)) spots.push([(a * d) / size, (b * d) / size])
  }
  const [xs, ys] = [0, 1].map((k) => Math.max(...spots.map((p) => Math.abs(p[k])))),
    high = Math.max(6, 6 / ratio, ys + 1.4, (xs + 1.4) / ratio)
  if (film.one && ys > 12) {
    // Steep lines get high quickly. Then the two axes have their own scales.
    const wide = Math.max(6, xs + 2),
      heights = [0, ...spots.map((p) => p[1]), ...film.first.map(([, , d]) => d)],
      [low, top] = [Math.min(...heights), Math.max(...heights)],
      room = (top - low) * 0.14
    reach = { wide, high: Math.max(top, -low) + room }
    return [[-wide, wide], [low - room, top + room], {}]
  }
  reach = { wide: high * ratio, high }
  return [[-high * ratio, high * ratio], [-high, high], { equal: true }]
}

// Places for the handles of a line that was typed, on whole numbers if there are any.
function follow(set) {
  const film = solution(),
    { one } = film
  if (W) look(film)
  const cross = meet(...film.first),
    near = ([x, y], list) => list.some((p) => p && Math.hypot(x - p[0], y - p[1]) < reach.high * 0.24),
    choose = (list, cost) => list.reduce((best, item) => (cost(item) < cost(best) ? item : best))
  if (one && known[0] !== set.texts[0]) {
    known[0] = set.texts[0]
    tags = []
    const taken = [cross, ...film.first.map(([, , d]) => [0, d])]
    Object.values(sides()).forEach((side, i) => {
      const places = Array.from(
        { length: 2 * Math.floor(reach.wide) + 1 },
        (_, k) => k - Math.floor(reach.wide),
      ).filter(Boolean)
      holds[i] = choose(places, (x) => {
        const y = height(side, x)
        return (
          Math.abs(Math.abs(x) - reach.wide * 0.5) +
          (Math.abs(y) > reach.high * 0.85 ? 40 + Math.abs(y) : 0) +
          (near([x, y], taken) ? 9 : 0) +
          (Number.isInteger(y) ? 0 : 1)
        )
      })
      taken.push([holds[i], height(side, holds[i])])
    })
  }
  if (!one)
    film.rows.forEach((row, i) => {
      if (known[i] === set.texts[i]) return
      known[i] = set.texts[i]
      tags = []
      // x = x has no letters left, so there is no line to hold.
      if (row.x.zero && row.y.zero) return (holds[i] = null)
      const flat = Math.abs(row.y) >= Math.abs(row.x),
        [along, across] = flat ? ['x', 'y'] : ['y', 'x'],
        [far, most] = flat ? [reach.wide, reach.high] : [reach.high, reach.wide],
        places = []
      for (let u = -Math.floor(far - 0.4); u <= far - 0.4; u++) {
        const v = row[''].minus(row[along].times(whole(u))).over(row[across])
        places.push([u, v, flat ? [whole(u), v] : [v, whole(u)]])
      }
      const seen = places.filter(([, v]) => Math.abs(v) < most * 0.9),
        [low, top] = [seen[0]?.[0] ?? 0, seen.at(-1)?.[0] ?? 0],
        taken = [cross, ...holds.flatMap((pair, k) => (k !== i && pair ? pair : []))]
      holds[i] = []
      for (const share of [0.2, 0.8]) {
        const [, , place] = choose(places, ([u, v, p]) =>
          holds[i].includes(p)
            ? Infinity
            : Math.abs(u - low - (top - low) * share) +
              (Math.abs(v) < most * 0.9 ? 0 : 30 + Math.abs(v)) +
              (near(p, taken) ? 9 : 0) +
              (v.bottom === 1n ? 0 : 4),
        )
        holds[i].push(place)
        taken.push(place)
      }
    })

  const { result, values } = film,
    drawn = one ? 2 : film.first.filter(([a, b]) => a || b).length
  $('#state').textContent =
    result === 'one'
      ? 'One crossing'
      : result === 'none' && drawn > 1
        ? 'Side by side, no crossing'
        : drawn > 1
          ? 'The same line twice'
          : drawn
            ? 'Only one line'
            : 'No line at all'
  if (one)
    ask(
      'Make an equation that no x can solve. How do its two lines lie?',
      result === 'none' && 'Side by side: both are equally steep, so they never meet.',
    )
  else
    ask(
      'Drag the lines until they cross at x = −2 and y = 3. Then solve it and see if the numbers agree.',
      result === 'one' &&
        values.x.is(-2) &&
        values.y.is(3) &&
        'They cross at (−2, 3). Now let the numbers check it.',
    )
}

// ── The drawing ─────────────────────────────────────────────────────────────
export function drawLines(s) {
  const set = current(s),
    { at } = set,
    film = solution(),
    { one, first, found, end } = film,
    [xs, ys, how] = look(film)
  sheet(xs, ys, { ...how, names: ['x', 'y'] })
  const lines = lie(at),
    cross = film.result === 'one' && meet(...lines),
    edge = { left: 26, right: W - 26, top: margins.top + 4, bottom: H - margins.bottom - 4 }

  // The first lines stay, pale, where they were.
  if (at) first.forEach((row, i) => straight(row, marks[i] + '4d', 3))
  const lit = shine(at)
  strips?.forEach((strip, i) => {
    const focused = strip.button.matches(':focus-visible')
    if (focused || touched === i) straight(first[i], marks[i] + (focused ? '55' : '2e'), 15)
  })

  // From the crossing down to the axes
  if (cross) {
    const feet = one ? { x: [cross[0], 0] } : { x: [cross[0], 0], y: [0, cross[1]] }
    for (const [letter, foot] of Object.entries(feet)) {
      const { start = Infinity, time = Infinity, row } = found[letter] ?? {},
        color = row === undefined ? ink : marks[row]
      line(spot(...cross), spot(...foot), at < start ? '#8a8aa0' : color, 2, { dash: [2, 7] })
    }
  }
  lines.forEach((row, i) => straight(row, marks[i] + hex(strength(at, i)), 4))
  if (lit) {
    const [from, to] = straight(lines[lit.row]) ?? []
    if (from)
      for (const [length, width] of [
        [0.16, 9],
        [0.09, 13],
      ])
        path(
          [
            mix(from, to, clamp(0, lit.way * 1.2 - 0.1 - length / 2, 1)),
            mix(from, to, clamp(0, lit.way * 1.2 - 0.1 + length / 2, 1)),
          ],
          marks[lit.row] + '59',
          width,
        )
  }
  if (cross) {
    dot(spot(...cross), ink)
    // A drop runs along the line to the axis, and the axis tells the number.
    for (const [letter, { start, time, row }] of Object.entries(found)) {
      if (at <= start) continue
      const foot = spot(...(letter === 'x' ? [cross[0], 0] : [0, cross[1]])),
        color = row === undefined ? ink : marks[row],
        p = ease(at, start, time),
        after = clamp(0, (at - time) / 0.6, 1)
      disc(mix(spot(...cross), foot, p), 6, color, '#fff', 2)
      if (after && after < 1) disc(foot, 6 + 22 * after, null, color + hex(1 - after), 2.5)
      if (one && at > time) tag(`x = ${film.values.x}`, foot[0], foot[1] + (cross[1] < 0 ? -28 : 28), ink)
    }
    const fits = film.shots.at(-1),
      ring = clamp(0, (at - fits.end + 1) / 0.8, 1)
    if (ring && ring < 1) disc(spot(...cross), 7 + 34 * ring, null, ink + hex(1 - ring), 2.5)
  }
  const says =
    film.shots.findLast((shot) => shot.says && at >= (shot.move ?? shot.shine ?? [0, 0])[1])?.says ??
    film.says
  turnTags(film, lines, says, at, cross, edge)
  lines.forEach((row, i) => label(i, row, says[i], film, at, cross, edge))

  // Hands can move the lines while the film stands at one of its ends.
  const free = !playing() && (!at || at === end)
  grips?.forEach((pair, i) => {
    const places = one
      ? [0, holds[i]].map((x) => [x, height(Object.values(sides())[i], x)])
      : holds[i]?.map((p) => p.map(Number))
    pair.forEach((grip, k) => grip(free && places ? spot(...places[k]) : null))
    const ends = free && places && straight(first[i])
    if (!ends) return strips[i](null)
    const [[x, y], [u, v]] = ends,
      size = Math.hypot(u - x, v - y),
      [p, q] = [((v - y) / size) * 11, ((x - u) / size) * 11]
    strips[i](
      spot(...places[0]),
      [
        [x + p, y + q],
        [u + p, v + q],
        [u - p, v - q],
        [x - p, y - q],
      ],
      1,
    )
  })
}
const hex = (share) =>
  Math.round(clamp(0, share, 1) * 255)
    .toString(16)
    .padStart(2, '0')

// ── The labels ──────────────────────────────────────────────────────────────
// A label sits near one end of its line and goes along when the line turns. `way` points
// from the crossing to this end, and `side` tells on which side of the line it is.
let seen = 0
const pointing = ([a, b]) => {
  const way = [b * view.scale[0], a * view.scale[1]],
    size = Math.hypot(...way)
  return size > 1e-9 && way.map((v) => v / size)
}
// The middle of a label, and half of its width
function placeLabel(row, string, { way, side }, cross, edge) {
  const ends = straight(row),
    half = tagWidth(string) / 2
  if (!ends) return null
  const inside = ([x, y]) => x > edge.left && x < edge.right && y > edge.top && y < edge.bottom,
    start = cross && inside(spot(...cross)) ? spot(...cross) : mix(...ends, 0.5),
    room = [0, 1].map((k) => {
      const [low, high] = k ? [edge.top, edge.bottom] : [edge.left, edge.right]
      return Math.abs(way[k]) < 1e-6 ? Infinity : ((way[k] > 0 ? high : low) - start[k]) / way[k]
    }),
    far = Math.max(60, Math.min(...room) - 34),
    normal = [way[1] * side, -way[0] * side],
    off = half * Math.abs(normal[0]) + 14 * Math.abs(normal[1]) + 9
  return [
    clamp(edge.left + half, start[0] + way[0] * far + normal[0] * off, edge.right - half),
    clamp(edge.top + 14, start[1] + way[1] * far + normal[1] * off, edge.bottom - 14),
    half,
  ]
}
// At rest, the labels look for places where they cover neither a handle nor each other.
function settleTags(film, lines, says, cross, edge) {
  const { one } = film,
    dots = grips
      ? [0, 1].flatMap((i) =>
          one
            ? [0, holds[i]].map((x) => spot(x, height(Object.values(sides())[i], x)))
            : (holds[i] ?? []).map((p) => spot(...p.map(Number))),
        )
      : [],
    choices = lines.map((row, i) => {
      const way = pointing(row) || [1, 0],
        list = []
      for (const turn of [1, -1])
        for (const side of [1, -1]) {
          const tag = { way: way.map((v) => v * turn), side },
            place = placeLabel(row, says[i], tag, cross, edge)
          if (!place) continue
          const [x, y, half] = place,
            other = tags[i],
            stays = other && other.side === side && other.way[0] * tag.way[0] + other.way[1] * tag.way[1] > 0,
            // How much of another line it covers
            under = lines.some((line, k) => {
              const ends = k !== i && straight(line)
              return (
                ends &&
                Array.from({ length: 60 }, (_, n) => mix(...ends, n / 59)).some(
                  ([u, v]) => Math.abs(u - x) < half && Math.abs(v - y) < 14,
                )
              )
            })
          list.push({
            tag,
            place,
            cost:
              dots.filter(([u, v]) => Math.abs(u - x) < half + 20 && Math.abs(v - y) < 34).length * 10 +
              (under ? 5 : 0) +
              (cross && Math.hypot(spot(...cross)[0] - x, spot(...cross)[1] - y) < 50 ? 6 : 0) +
              (tag.way[1] > 0.05 ? 1 : 0) -
              (stays ? 2 : 0),
          })
        }
      return list.length ? list : [{ tag: { way, side: 1 }, place: [-999, -999, 0], cost: 0 }]
    })
  let best
  for (const a of choices[0])
    for (const b of choices[1]) {
      const [[x, y, p], [u, v, q]] = [a.place, b.place],
        cost = a.cost + b.cost + (Math.abs(x - u) < p + q + 6 && Math.abs(y - v) < 34 ? 20 : 0)
      if (!best || cost < best.cost) best = { cost, tags: [a.tag, b.tag] }
    }
  tags = best.tags
}
let settled = []
function turnTags(film, lines, says, at, cross, edge) {
  if (!at || !tags.length) {
    settleTags(film, film.first, film.says, meet(...film.first), edge)
    settled = tags
    seen = 0
  } else if (Math.abs(at - seen) > 0.3) {
    tags = settled
    seen = 0
  }
  // Follow the lines in small steps, so that no label jumps to the other end.
  const steps = Math.ceil(Math.abs(at - seen) / 0.05)
  for (let k = 1; k <= steps; k++)
    lie(seen + ((at - seen) * k) / steps).forEach((row, i) => {
      const way = pointing(row)
      if (!way) return
      const same = way[0] * tags[i].way[0] + way[1] * tags[i].way[1]
      tags = tags.with(i, { ...tags[i], way: same < 0 ? way.map((v) => -v) : way })
    })
  seen = at
}
function label(i, row, string, film, at, cross, edge) {
  const place = placeLabel(row, string, tags[i], cross, edge)
  if (!place || strength(at, i) < 0.4) return
  let [x, y, half] = place
  // As soon as a letter is found, its label goes to the axis.
  const letter = Object.keys(film.found).find((name) => film.found[name].row === i)
  if (letter && cross) {
    const { time } = film.found[letter],
      [u, v] = spot(...cross),
      [ox, oy] = spot(0, 0),
      home =
        letter === 'x' ? [u, oy + (cross[1] < 0 ? -28 : 28)] : [ox + (cross[0] < 0 ? 1 : -1) * (half + 14), v]
    ;[x, y] = mix([x, y], home, ease(at, time - 0.35, time + 0.45))
  }
  tag(string, x, y, words[i])
}
