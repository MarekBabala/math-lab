// Circle, second part: 2πr. Enlarge a picture, and everything in it gets longer by the same factor. So the
// radius fits around every circle equally often, 2π times.
// This is the first simple version.
import { marks, words, ease, sheet, at, line, disc, tag, handle, clamp } from './paper.js'
import { formulaBox, measures, facts, put } from './lesson.js'
import { begin, touch, small, equals } from './calculus.js'
import { onRim } from './slices.mjs'
import { ground, mark, radiusDial, bindRadius } from './pie.js'

const { PI, max } = Math,
  end = 6
let grip

const examples = { plain: ['Circles', [1, 2, 3].map((r) => ({ name: `Radius ${r}`, r, round: '' }))] },
  title = ({ r }) => `r = ${small(r)}`,
  turns = (s) => (s.t ? ease(s.t, 0.4, end - 0.6) : s.turns)

export const start = { turns: 0 }
export function drawAround(s) {
  const { r } = s,
    x = 2 * PI * r * turns(s)
  sheet([-1.2 * r, 2 * PI * r + 0.6 * r], [-0.6 * r, 3.2 * r], { equal: true, axes: false, film: true })
  ground(-1.1 * r, 2 * PI * r + 0.5 * r, 0, { step: r })
  line(at(0, 0), at(x, 0), marks[1], 4.5)
  disc(at(x, r), at(r, 0)[0] - at(0, 0)[0], '#a395ff1f', marks[1], 3.5)
  const rim = at(...onRim({ tip: [x, r], turn: -x / r }, r))
  line(at(x, r), rim, marks[0], 3)
  mark(rim)
  if (x) tag(small(x), at(x, 0)[0], at(0, -0.4 * r)[1], words[1])
  grip(at(x, r))
}
export function openAround(s) {
  begin(s, {
    example: { r: 1, round: '', turns: 0 },
    examples,
    plain: title(s),
    label: 'Circle',
    still: true,
    title,
    look: () => ({
      tools: '',
      tip: 'Roll the circle',
      picture:
        'A circle rolls one turn along a line and leaves its rim there. The radius fits onto it 2π times.',
      insight:
        '<h2>Why every circle is 2πr around</h2><p>Enlarge a picture of a circle, and everything in it grows by the same factor: the radius, and the way around. So the radius fits around a large circle as often as around a small one.</p>',
    }),
    panel: () => `<div id="numbers" class="stack"></div><div class="params slim">${radiusDial()}</div>`,
    bind,
    film: () => ({ name: 'Roll it', end }),
    adopt: (s) => ({ turns: turns(s) }),
    update,
    tasks,
  })
}
function bind(s) {
  bindRadius(s)
  grip = handle('Roll the circle', marks[0], (x) => touch(s, { turns: clamp(0, x / (2 * PI * s.r), 1) }), 0.1)
}
function update(s) {
  const around = 2 * PI * s.r
  put(
    '#numbers',
    formulaBox(`C = 2πr <em>≈ ${small(around)}</em>`, 10 + small(around).length) +
      measures(['Radius r', small(s.r), words[0]], ['Around C', '≈ ' + small(around), words[1]]) +
      facts(['C ÷ r', '2π ≈ 6.2832'], ['C ÷ d', 'π ≈ 3.1416']),
  )
  return {
    state: turns(s) === 1 ? 'One turn: the radius fits 2π times' : 'The rim of the circle is C long',
    tip: 'Roll the circle',
    code: aroundCode(s),
  }
}
const tasks = [
  {
    says: () => 'Make a circle that rolls exactly 10 in one turn. How large is its radius?',
    done: ({ r }) => Math.abs(2 * PI * r - 10) < 0.04 && 'r = 10 ÷ 2π ≈ 1.59.',
    solve: () => ({ r: 1.5915, round: '' }),
  },
]
export function aroundCode({ r }) {
  return `import sympy as sp

r = sp.Rational("${+r.toFixed(6)}")
around = 2 * sp.pi * r
print("around:", around, "=", sp.N(around, 8))
print("the radius fits", sp.N(around / r, 8), "times")`
}
