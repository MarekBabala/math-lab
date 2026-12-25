// Circle, first part: the number π. A circle that is 1 wide rolls along a number line, and one turn takes it to
// π. How far is that exactly? The shape inside the circle is shorter and the shape around it is longer. The more
// slices, the closer the two come together, and the digits that they share are certain.
// This is the first simple version.
import { marks, words, ease, sheet, at, line, disc, path, tag, handle, clamp } from './paper.js'
import { formulaBox, measures, facts, put } from './lesson.js'
import { begin, touch, small } from './calculus.js'
import { bounds, roll, onRim } from './slices.mjs'
import { drawSlice, ground, mark, shades, countDial, bindCount } from './pie.js'

const { PI } = Math,
  end = 7
let grip

const examples = {
    history: [
      'Slices',
      [
        { name: '6 slices', sides: 6 },
        { name: '12 slices', sides: 12 },
        { name: '96 slices, like Archimedes', sides: 96 },
      ],
    ],
  },
  title = ({ sides }) => `${sides.toLocaleString('en-US')} slices`,
  // How far the wheel has come. The film moves it, or a hand.
  rolled = (s) => (s.t ? PI * ease(s.t, 0.4, end - 0.6) : s.x)

export const start = { x: 0 }
export function drawUnroll(s) {
  const x = rolled(s),
    r = 0.5,
    // Nobody can see more slices than that.
    n = Math.min(s.sides, 96)
  sheet([-0.7, 3.9], [-0.5, 2.6], { equal: true, axes: false, film: true })
  ground(-0.6, 3.8)
  roll(n, r, x).forEach((slice, k) => drawSlice(slice, r, n, { fill: shades[k % 2] }))
  line(at(0, 0), at(x, 0), marks[1], 4.5)
  if (x < PI) disc(at(x, r), at(r, 0)[0] - at(0, 0)[0], null, '#a9a6c4', 1.6)
  mark(at(...onRim({ tip: [x, r], turn: -x / r }, r)))
  if (x) tag(small(x), at(x, 0)[0], at(0, -0.36)[1], words[1])
  grip(at(x, r))
}
export function openUnroll(s) {
  begin(s, {
    example: { sides: 12, x: 0 },
    examples,
    plain: title(s),
    label: 'Circle',
    still: true,
    title,
    look: () => ({
      tools: '',
      tip: 'Roll the circle',
      picture:
        'A circle that is 1 wide rolls along a number line. After one turn it has reached the number π.',
      insight:
        '<h2>What π is</h2><p>Unroll a circle that is 1 wide, and its rim is π long. The straight edges of the slices are a shortcut, so together they are shorter. The straight pieces around the circle are a detour, so together they are longer. π lies between them.</p>',
    }),
    panel: () => `<div id="numbers" class="stack"></div><div class="params slim">${countDial('sides')}</div>`,
    bind,
    film: () => ({ name: 'Unroll it', end }),
    adopt: (s) => ({ x: rolled(s) }),
    update,
    tasks,
  })
}
function bind(s) {
  bindCount(s, 'sides')
  grip = handle('Roll the circle', marks[0], (x) => touch(s, { x: clamp(0, x, PI) }), 0.1)
}
function update(s) {
  const { inside, outside, known } = bounds(s.sides)
  put(
    '#numbers',
    formulaBox(`${inside.toFixed(4)} &lt; π &lt; ${outside.toFixed(4)}`, 18) +
      measures(['Inside', inside.toFixed(4), words[0]], ['Outside', outside.toFixed(4), words[2]]) +
      facts(['Certain digits', known]),
  )
  return {
    state: rolled(s) >= PI ? 'One turn of the circle is π' : 'The circle is 1 wide',
    tip: 'Roll the circle',
    code: unrollCode(s),
  }
}
const tasks = [
  {
    says: () => 'Roll the circle until the orange point is back on the line. How far did it go?',
    done: (s) => Math.abs(rolled(s) - PI) < 0.02 && 'One turn is π, a bit more than 3.',
    solve: () => ({ x: PI }),
  },
]
export function unrollCode(s) {
  return `from math import sqrt

# The straight edges of 6 slices, and the pieces around them
inside, outside, n = 3, 2 * sqrt(3), 6
while n < ${Math.max(6, Math.min(s.sides, 1e6))}:
    # Cut every slice in two. All it takes is a square root.
    outside = 2 * inside * outside / (inside + outside)
    inside = sqrt(inside * outside)
    n = 2 * n
print(n, "slices:", inside, "< π <", outside)`
}
