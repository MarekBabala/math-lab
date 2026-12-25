// Circle, third part: πr². Cut the circle into slices and open it. One half of the slices points up, the other
// half points down, and they fit into each other. The more slices, the closer this comes to a rectangle that is
// πr wide and r high.
// This is the first simple version.
import { marks, words, ease, sheet, at, line, tag, handle, clamp } from './paper.js'
import { formulaBox, measures, facts, put } from './lesson.js'
import { begin, touch, small } from './calculus.js'
import { chain, shifted, upsideDown, chord, height } from './slices.mjs'
import { drawSlice, shades, radiusDial, bindRadius, countDial, bindCount } from './pie.js'

const { PI } = Math,
  end = 8,
  list = [4, 6, 8, 12, 16, 24, 32, 48, 64, 96]
let grip

const examples = { plain: ['Circles', [1, 2, 3].map((r) => ({ name: `Radius ${r}`, r, round: '' }))] },
  title = ({ r }) => `r = ${small(r)}`

export const start = {}
export function drawInside(s) {
  const { r, n, t } = s,
    open = ease(t, 1.5, 4),
    apart = 0.45 * r * ease(t, 0.6, 1.8),
    meet = ease(t, 4.6, 6.4),
    m = n / 2,
    low = shifted(chain(m, n, r, open), 0, -apart),
    high = shifted(
      upsideDown(chain(m, n, r, open)),
      (chord(r, n) / 2) * meet,
      apart - (2 * apart + height(r, n)) * meet,
    )
  sheet([-1.9 * r, 1.9 * r], [-1.7 * r, 1.7 * r], { equal: true, axes: false, film: true })
  high.forEach((slice) => drawSlice(slice, r, n, { fill: shades[0], rim: 3 }))
  low.forEach((slice) => drawSlice(slice, r, n, { fill: shades[1], rim: 3 }))
  if (!t) {
    line(at(0, 0), at(r, 0), marks[0], 3.5)
    tag('r = ' + small(r), at(r / 2, 0)[0], at(0, 0)[1] - 20, words[0])
  }
  grip(t ? null : at(r, 0))
}
export function openInside(s) {
  begin(s, {
    example: { r: 1, round: '', n: 12 },
    examples,
    plain: title(s),
    label: 'Circle',
    still: true,
    title,
    look: () => ({
      tools: '',
      tip: 'Drag the orange point',
      picture:
        'A circle in slices opens into two rows of teeth, which fit into each other and make a rectangle.',
      insight:
        '<h2>Why the inside is πr²</h2><p>Half of the rim is at the top of the new shape and half of it at the bottom, so it is πr wide. It is as high as a slice is long, which is r. Nothing got lost on the way, so the circle has the same area: πr · r = πr².</p>',
    }),
    panel: () =>
      `<div id="numbers" class="stack"></div><div class="params slim">${radiusDial()}${countDial('n', list)}</div>`,
    bind,
    film: () => ({ name: 'Slice it', end }),
    update,
    tasks,
  })
}
function bind(s) {
  bindRadius(s)
  bindCount(s, 'n', { list, least: 4, most: 200, even: true })
  grip = handle(
    'Radius',
    marks[0],
    (x) => touch(s, { r: clamp(0.5, +x.toFixed(1), 5), round: '', own: true }),
    0.1,
  )
}
function update(s) {
  const { r, n } = s
  put(
    '#numbers',
    formulaBox(`A = πr² <em>≈ ${small(PI * r * r)}</em>`, 10 + small(PI * r * r).length) +
      measures(['Height r', small(r), words[0]], ['Width πr', '≈ ' + small(PI * r), words[1]]) +
      facts([`Width with ${n} slices`, '≈ ' + small((n / 2) * chord(r, n))], ['A ÷ r²', 'π ≈ 3.1416']),
  )
  return {
    state: s.t >= end ? 'The same slices, almost a rectangle' : 'A circle, cut into slices',
    tip: 'Drag the orange point',
    code: insideCode(s),
  }
}
const tasks = [
  {
    says: () => 'Make the area 4 times as large as with r = 1. What is the radius?',
    done: ({ r }) => Math.abs(r - 2) < 0.02 && 'r = 2: twice the radius, four times the area.',
    solve: () => ({ r: 2, round: '' }),
  },
]
export function insideCode({ r, n }) {
  return `import numpy as np

r, n = ${+r.toFixed(6)}, ${n}
# The straight edges of half of the slices
width = n / 2 * 2 * r * np.sin(np.pi / n)
print("width of the shape:", width, " and πr =", np.pi * r)
print("area of the circle:", np.pi * r**2)`
}
