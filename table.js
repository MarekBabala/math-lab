// Sums, but without a function: only a few measurements, at times that are not equally far apart.
import {
  ink,
  marks,
  words,
  clamp,
  ease,
  view,
  sheet,
  at,
  corners,
  path,
  line,
  dot,
  text,
  tag,
  handle,
  cover,
} from './paper.js'
import { $, show, layer, formulaBox, facts, put, reopen } from './lesson.js'
import { begin, bindField, bindLayer, touch, fill, slip, fly, drawn, inside, equals } from './calculus.js'
import { tables } from './samples.mjs'

const { abs, max, min, round } = Math,
  names = { left: 'Left', right: 'Right', trap: 'Trapezoid' }
let grips

const ruleOf = (s) => (names[s.rule] ? s.rule : 'trap')
// The strips between the measurements. Each one has its own width.
const rowsOf = (points, rule) =>
  points.slice(1).map(([b, r], i) => {
    const [a, l] = points[i],
      height = { left: l, right: r, trap: (l + r) / 2 }[rule]
    return { a, b, l, r, height, area: height * (b - a) }
  })
// A slope as a division, with two digits after the point
const division = ({ a, b, l, r }, below = show(b - a)) => {
  const slope = (r - l) / (b - a),
    is = equals(...[l, r, b - a, slope].map((n) => [n, 2]))
  return `(${show(r)} − ${inside(l)}) ÷ ${below} ${is} ${show(slope)}`
}
const sumOf = (points, rule) => rowsOf(points, rule).reduce((all, { area }) => all + area, 0)
export const pickTable = (s, name) => {
  Object.assign(s, { table: name, t: 0 })
  reopen()
  $('#examples').focus()
}

export function openTable(s) {
  const { name, names: letters, units, unit, slope, words: says } = tables[s.table],
    points = s.points[s.table]
  begin(s, {
    plain: name,
    tables: true,
    table: pickTable,
    leave: (s) => {
      s.table = ''
      reopen()
      $('#examples').focus()
    },
    look: () => ({
      tools:
        Object.entries(names)
          .map(([rule, name]) => `<button class="tool" data-rule="${rule}">${name}</button>`)
          .join('') + layer('slopes', 'Slopes', marks[1], s.slopes),
      picture: `A graph with labeled axes: ${says[0]} across and ${says[1]} up. Strips of different widths stand between the measured points.`,
      insight: `<h2>A table is all you know</h2><p>Between two measurements anything could happen. So you cannot say whether a sum is too low or too high, unless you know that the values only climb or only fall. The trapezoid sum is always the average of the left and the right sum.</p><p>Every strip has its own width, so multiply each height by its own Δt. The unit of the area is the product of both units: ${says[1]} times ${says[0]} gives ${unit}. There is no midpoint sum here, because nobody measured in the middle.</p><p>The slope between two rows is the change in ${letters[1]} divided by the change in ${letters[0]}, so its unit is ${slope}. On an exam, write down that division and the unit, not only a number.</p>`,
    }),
    panel:
      () => `<table class="data"><thead><tr><th>${letters[0]} <small>${units[0]}</small></th><th>${letters[1]} <small>${units[1]}</small></th><th>Δ${letters[0]}</th><th>area</th></tr></thead><tbody>${points
        .map(
          (_, i) =>
            `<tr><td><input id="t-${i}" aria-label="${letters[0]}, row ${i + 1}" autocomplete="off"></td><td><input id="y-${i}" aria-label="${letters[1]}, row ${i + 1}" autocomplete="off"></td><td></td><td></td></tr>`,
        )
        .join('')}</tbody></table><div id="numbers"></div>
      <div class="pair even"><button class="tool" id="more">Add a point</button><button class="tool" id="less">Remove one</button></div>`,
    bind,
    film: (s) => ({ name: 'Add it up', end: s.points[s.table].length * 1.1 + 1.4 }),
    update,
    tasks,
  })
}
// Change one point. Its neighbors keep it between them.
function place(s, i, [t, y]) {
  const points = s.points[s.table],
    low = i ? points[i - 1][0] + 0.5 : -100,
    high = i < points.length - 1 ? points[i + 1][0] - 0.5 : 100
  touch(s, {
    points: { ...s.points, [s.table]: points.with(i, [clamp(low, t, high), clamp(-50, y, 50)]) },
  })
}
function bind(s) {
  const all = () => s.points[s.table],
    half = (n) => round(n * 2) / 2,
    [letter] = tables[s.table].names
  document
    .querySelectorAll('[data-rule]')
    .forEach((b) => (b.onclick = () => touch(s, { rule: b.dataset.rule })))
  bindLayer(s, 'slopes')
  all().forEach((_, i) => {
    bindField(
      s,
      't-' + i,
      () => show(all()[i][0]),
      (t) => {
        const points = all()
        if (i && t <= points[i - 1][0])
          return `${letter} has to grow: this row comes after ${show(points[i - 1][0])}.`
        if (points[i + 1] && t >= points[i + 1][0])
          return `${letter} has to grow: this row comes before ${show(points[i + 1][0])}.`
        if (abs(t) > 100) return 'Stay between −100 and 100.'
        touch(s, { points: { ...s.points, [s.table]: points.with(i, [t, points[i][1]]) } })
      },
    )
    bindField(
      s,
      'y-' + i,
      () => show(all()[i][1]),
      (y) => {
        if (abs(y) > 50) return 'Stay between −50 and 50.'
        touch(s, { points: { ...s.points, [s.table]: all().with(i, [all()[i][0], y]) } })
      },
    )
  })
  const change = (points, button) => {
    s.points = { ...s.points, [s.table]: points }
    reopen()
    // The button has been made anew. When it is of no use any more, the other one takes over.
    ;($(button).disabled ? $(button === '#more' ? '#less' : '#more') : $(button)).focus()
  }
  // The new point halves the widest strip.
  $('#more').onclick = () => {
    const points = all(),
      rows = rowsOf(points, 'trap'),
      i = rows.reduce((best, { a, b }, i) => (b - a > rows[best].b - rows[best].a ? i : best), 0)
    change(points.toSpliced(i + 1, 0, [half((rows[i].a + rows[i].b) / 2), half(rows[i].height)]), '#more')
  }
  $('#less').onclick = () => change(all().slice(0, -1), '#less')
  $('#more').disabled = all().length > 5
  $('#less').disabled = all().length < 4
  grips = all().map((_, i) =>
    handle(`Point ${i + 1}`, marks[0], (t, y) => place(s, i, [half(t), half(y)]), 0.5),
  )
}

const moment = (s, i, from = 0) => clamp(0, s.t - 0.2 - 1.1 * i - from, 1)
function update(s) {
  const { story, unit, units, slope } = tables[s.table],
    points = s.points[s.table],
    rule = ruleOf(s),
    rows = rowsOf(points, rule),
    sum = sumOf(points, rule)
  document.querySelectorAll('.data tbody tr').forEach((row, i) => {
    const here = rows[i],
      [, , wide, product] = row.children,
      there = here && (!s.t || moment(s, i, 0.9) >= 0.2)
    wide.textContent = here ? show(here.b - here.a) : ''
    product.textContent = there ? show(here.area) : ''
    row.classList.toggle('now', !!s.t && !!here && moment(s, i) > 0 && moment(s, i, 1.1) <= 0)
  })
  document
    .querySelectorAll('[data-rule]')
    .forEach((b) => b.setAttribute('aria-pressed', b.dataset.rule === rule))
  const steepest = rows.reduce((best, row) =>
      abs(row.r - row.l) / (row.b - row.a) > abs(best.r - best.l) / (best.b - best.a) ? row : best,
    ),
    [taken, slopeThere] = division(steepest).split(/ (?=[=≈])/),
    done = !s.t || s.t > rows.length * 1.1 + 0.9
  put(
    '#numbers',
    formulaBox(`${names[rule]}: <em>${done ? show(sum) : '…'}</em> ${unit}`, 25) +
      facts(
        [`Steepest: ${show(steepest.a)} to ${show(steepest.b)}`, taken],
        ['Slope there', `${slopeThere.replace('= ', '')} ${slope}`],
      ),
  )
  return {
    state: s.t ? `Height in ${units[1]} times width in ${units[0]} gives ${unit}` : story,
    tip: 'Drag the points',
    code: tableCode(s),
  }
}

export function drawTable(s) {
  const { names: letters, unit } = tables[s.table],
    points = s.points[s.table],
    rule = ruleOf(s),
    rows = rowsOf(points, rule),
    [first, last] = [points[0][0], points.at(-1)[0]],
    ys = points.map(([, y]) => y),
    [low, high] = [min(0, ...ys), max(0, ...ys)],
    tall = max(high - low, 1),
    room = (last - first) * 0.13,
    { t } = s
  sheet([first - room, last + room], [low - tall * 0.2, high + tall * (t ? 0.36 : 0.2)], { names: letters })
  if (!drawn()) return grips.forEach((grip) => grip(null))
  const up = (i) => (t ? ease(moment(s, i), 0, 0.6) : 1)
  // A slanted lid can cross the axis: then one part counts as positive, and one as negative.
  const outlines = rows.map(({ a, b, l, r, height }, i) => {
    const [p, q] = rule === 'trap' ? [l, r] : [height, height]
    return corners(a, 0, a, p * up(i), b, q * up(i), b, 0)
  })
  fill(outlines, { edge: marks[2] })
  if (s.slopes)
    rows.forEach(({ a, b, l, r }) => {
      line(at(a, l), at(b, r), marks[1], 3)
    })
  rows.forEach(({ a, b, area, height }, i) => {
    const [l, y] = at(a, 0),
      r = view.sx(b),
      shown = up(i) === 1,
      under = low < 0 ? view.sy(low) + 26 : y + 28
    path(
      [
        [l + 3, under - 7],
        [l + 3, under],
        [r - 3, under],
        [r - 3, under - 7],
      ],
      marks[1],
      2,
    )
    tag(
      (r - l > 74 ? `Δ${letters[0]} ${equals([b - a, 2])} ` : '') + show(b - a),
      (l + r) / 2,
      under + 17,
      words[1],
    )
    const middle = (y + view.sy(height)) / 2
    if (shown && abs(y - view.sy(height)) > 30)
      text(show(area), (l + r) / 2, middle, { size: 18, color: words[2] })
    cover((l + r) / 2, middle, 28, 24)
    if (s.slopes) {
      const m = (rows[i].r - rows[i].l) / (b - a),
        // Below the axis, the number of the strip needs its place. Above it, there is room.
        lid = min(view.sy((rows[i].l + rows[i].r) / 2), y)
      tag((r - l > 120 ? 'slope ' : '') + show(m), (l + r) / 2, lid - 22, words[1], 'center', true)
    }
  })
  points.forEach(([x, y], i) => {
    dot(at(x, y), marks[0])
    grips[i](at(x, y))
  })
  if (!t) return
  const landed = rows.map((_, i) => moment(s, i, 0.55) / 0.62),
    parts = []
  rows.forEach(({ area }, i) => {
    if (i) parts.push({ text: ' + ' })
    parts.push({ text: inside(area), color: words[2], on: landed[i] >= 1 ? 1 : 0 })
  })
  const end = rows.length * 1.1 + 0.5,
    sum = sumOf(points, rule),
    is = equals(...[sum, ...rows.map(({ area }) => area)].map((n) => [n, 2]))
  parts.push({ text: ` ${is} ${show(sum)} ${unit}`, color: ink, on: ease(t, end, end + 0.5) })
  const places = slip(parts)
  rows.forEach(({ a, b, area, height }, i) =>
    fly(
      show(area),
      [(view.sx(a) + view.sx(b)) / 2, (view.sy(0) + view.sy(height)) / 2],
      places[2 * i],
      landed[i],
      words[2],
    ),
  )
}

const pointsOf = (s) => s.points[s.table]
const equalWidths = (points) => {
  const wide = rowsOf(points, 'trap').map(({ a, b }) => b - a)
  return max(...wide) - min(...wide) < 0.01
}
const tasks = [
  {
    says: (s) =>
      s.table === 'tank'
        ? 'How many liters flow in? Use the trapezoids.'
        : 'How far from the start is the car at the end? Use the trapezoids.',
    done: (s) => {
      const about = `About ${show(sumOf(pointsOf(s), 'trap'))} ${tables[s.table].unit}`,
        back = s.table === 'car' && pointsOf(s).some(([, v]) => v < 0)
      return (
        s.rule === 'trap' &&
        (back
          ? about +
            '. That is the displacement. The car drives farther than that, because it also comes back.'
          : about + '. Every strip has its own width, so every height is multiplied by its own Δt.')
      )
    },
    solve: () => ({ rule: 'trap' }),
  },
  {
    says: (s) => `Change one number so that the trapezoids add up to exactly ${tables[s.table].goal}.`,
    done: (s) =>
      ruleOf(s) === 'trap' &&
      abs(sumOf(pointsOf(s), 'trap') - tables[s.table].goal) < 1e-6 &&
      'That is it. A point in the middle belongs to two strips, so it counts with half the width of both.',
    solve: (s) => ({
      rule: 'trap',
      points: {
        ...s.points,
        [s.table]: tables[s.table].points.map((p, i) =>
          s.table === 'tank' ? (i === 1 ? [2, 6] : p) : i ? p : [0, 6],
        ),
      },
    }),
  },
  {
    says: () => 'How fast do the values change in every strip? Turn on Slopes.',
    done: (s) => {
      const [first] = rowsOf(pointsOf(s), 'trap')
      return (
        s.slopes &&
        `The change up divided by the change across. In the first strip: ${division(first, `(${show(first.b)} − ${inside(first.a)})`)} ${tables[s.table].slope}.`
      )
    },
    solve: () => ({ slopes: true }),
  },
  {
    says: () =>
      'Make all strips equally wide. Then make the Left and the Right sum equal. What has to be true?',
    done: (s) =>
      equalWidths(pointsOf(s)) &&
      abs(sumOf(pointsOf(s), 'left') - sumOf(pointsOf(s), 'right')) < 1e-6 &&
      'The first and the last value are the same. Everything in the middle belongs to both sums.',
    solve: (s) => {
      const points = pointsOf(s)
      return {
        points: {
          ...s.points,
          [s.table]: points.map(([, y], i) => [3 * i, i < points.length - 1 ? y : points[0][1]]),
        },
      }
    },
  },
  {
    when: (s) => s.table === 'car',
    says: () => 'Can you make the car end where it started?',
    done: (s) =>
      ruleOf(s) === 'trap' &&
      abs(sumOf(pointsOf(s), 'trap')) < 0.005 &&
      'A sum of 0 means that it is back. It has still been driving: the way back counts as negative.',
    solve: (s) => ({
      rule: 'trap',
      points: { ...s.points, car: tables.car.points.with(4, [14, -13.5]) },
    }),
  },
]

export function tableCode(s) {
  const { names: letters, words: says, unit, name } = tables[s.table],
    [t, y] = letters,
    points = s.points[s.table],
    list = (i) => points.map((p) => +p[i].toFixed(4)).join(', ')
  return `import numpy as np

# ${name}: ${t} in ${says[0]}, ${y} in ${says[1]}
${t} = np.array([${list(0)}])
${y} = np.array([${list(1)}])

wide = np.diff(${t})   # every strip has its own width
print("Widths:   ", wide)
print("Left:     ", (${y}[:-1] * wide).sum(), "${unit}")
print("Right:    ", (${y}[1:] * wide).sum(), "${unit}")
print("Trapezoid:", ((${y}[:-1] + ${y}[1:]) / 2 * wide).sum(), "${unit}")
print("Slopes:   ", np.round(np.diff(${y}) / wide, 4))`
}
