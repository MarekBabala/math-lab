// The rope around the Earth, in the tab Around: 2πr. A rope lies tight around a circle. It is made longer and lifted
// by the same height all the way round, and C = 2πr says how high: more ÷ 2π, for every circle.
import {
  marks,
  words,
  gray,
  ease,
  narrow,
  margins,
  sheet,
  at,
  line,
  path,
  disc,
  text,
  fade,
} from './paper.js'
import { formulaBox, measures, facts } from './lesson.js'
import { small } from './calculus.js'
import { rounds } from './rounds.mjs'
import { TAU, long } from './around.mjs'
import { gapOf, look, rope, spokes, frame } from './rope.mjs'

// ── Words ───────────────────────────────────────────────────────────────────
// The height of the rope in the unit that people say: 16 cm, or 1.2 m
export const metres = (m) =>
    m < 1
      ? `${+(100 * m).toPrecision(3)} cm`
      : m < 1000
        ? `${+m.toPrecision(3)} m`
        : `${+(m / 1000).toPrecision(3)} km`,
  gap = (s) => metres(gapOf(s.more)),
  more = (s) => `${small(s.more)} m`,
  // Has the film shown the height yet? Then it stays told.
  told = (s) => s.learned || look(s).rolled > 0.5

export function caption(s) {
  const { unrolled, joined, rolled } = look(s)
  if (rolled > 0.5) return `${gap(s)} high all the way round, for any circle.`
  if (rolled) return 'The longer rope closes around a larger circle.'
  if (joined) return `Add ${more(s)} of rope at the end.`
  if (unrolled) return 'The rope unrolls into a line.'
  return 'A tight rope around it. Guess first, then watch.'
}
export function numbers(s) {
  const shown = told(s),
    C = TAU * s.r
  return (
    formulaBox(
      shown ? `h = ${more(s)} ÷ 2π <em>≈ ${gap(s)}</em>` : 'h = <em>?</em>',
      12 + (shown ? gap(s).length + more(s).length : 1),
      'fixed',
    ) +
    measures(['Radius r', long(s, s.r), words[0]], ['Gap h', shown ? '≈ ' + gap(s) : '?', words[0]]) +
    facts(['More rope', more(s)], ['Around C', long(s, C)])
  )
}

// ── The drawing ─────────────────────────────────────────────────────────────
export function drawRope(s) {
  const L = look(s),
    [x, y] = frame(s.more, L),
    g = gapOf(s.more),
    { old, added } = rope(s, L),
    per = () => at(1, 0)[0] - at(0, 0)[0]
  sheet(x, y, {
    equal: true,
    axes: false,
    film: true,
    cell: () => 0.5,
    room: { side: narrow() ? 10 : 16, top: margins.top + 14, bottom: margins.bottom },
  })
  disc(at(0, 0), per(), '#f4f2fc', '#aeadc4', 2.4)
  path(
    old.map((p) => at(...p)),
    marks[1],
    4.5,
  )
  if (added.length)
    path(
      added.map((p) => at(...p)),
      marks[0],
      4.5,
    )
  // The piece that was added has its length under it, as long as it lies flat.
  const flat = L.joined * (1 - ease(L.rolled, 0, 0.12))
  if (flat && added.length)
    fade(flat, () => {
      const [mx, my] = added[added.length >> 1]
      text('+ ' + more(s), ...at(mx, my - 0.5), { size: 15, color: words[0] })
    })
  // The marks wait until the ring is closed: before that, it is still a little to the right of the ball.
  const end = ease(L.rolled, 0.95, 1)
  if (end) {
    fade(end * 0.55, () => {
      for (const [from, to] of spokes(s.more)) line(at(...from), at(...to), marks[0], 1.6)
    })
    fade(end, () => {
      const [a, b] = [at(1, 0), at(1 + g, 0)]
      line(a, b, marks[0], 4)
      text(gap(s), b[0] + 10, b[1], { size: 15, color: words[0], align: 'left' })
    })
  }
  text('Not to scale', 16, margins.top + 12, { size: 13, weight: 560, color: gray, align: 'left' })
}

// ── Questions ───────────────────────────────────────────────────────────────
// How high does the rope float? Every wrong answer is a number that comes from a typical mistake.
export function height(s) {
  const h = gap(s),
    big = metres(100 * s.more)
  return [
    ['a hair', `A hair is under 1 mm. The rope floats ${h}, around a coin and around the Earth.`],
    [h, `${more(s)} more around is ${more(s)} ÷ 2π more radius, for every circle.`, true],
    [more(s), `It floats ${more(s)} high only with 2π · ${more(s)} ≈ ${metres(TAU * s.more)} more rope.`],
    [big, `To float ${big} high, the rope needs 2π · ${big} ≈ ${metres(TAU * 100 * s.more)} more.`],
  ]
}
export const tasks = [
  {
    key: 'rope',
    first: true,
    when: (s) => s.rope && !s.guessed.includes('rope'),
    says: (s) =>
      `A rope around ${rounds[s.round]?.name.replace(/^(A|The) /, (w) => w.toLowerCase()) ?? 'a circle'} is ${more(s)} longer, and floats evenly. How high?`,
    chips: height,
  },
  {
    when: (s) => s.rope && told(s),
    says: () => 'Set More rope so that the rope floats 1 m high all the way round.',
    done: (s) =>
      Math.abs(gapOf(s.more) - 1) < 0.03 &&
      `With ${more(s)} more, the rope floats ${+gapOf(s.more).toPrecision(3)} m high: 2π · 1 m ≈ 6.28 m, for every circle.`,
    solve: () => ({ more: TAU }),
  },
]

// ── Python ──────────────────────────────────────────────────────────────────
export function code(s) {
  const u = rounds[s.round]?.unit ?? 'm',
    // How many metres and how many centimetres one unit of the circle is
    [metre, cm] = { cm: [0.01, 1], in: [0.0254, 2.54], m: [1, 100], km: [1000, 1e5] }[u]
  return `import sympy as sp

r = sp.Rational("${+s.r.toFixed(6)}")  # the radius, in ${u}
more = sp.Rational("${+(s.more / metre).toPrecision(6)}")  # more rope, in ${u}: ${small(s.more)} m
C = 2 * sp.pi * r

# The rope floats at the height h all the way round: 2π(r + h) = C + more.
h = sp.symbols("h", positive=True)
height = sp.solve(sp.Eq(2 * sp.pi * (r + h), C + more), h)[0]
print("the rope floats", height, "${u}, that is", sp.N(height * ${cm}, 4), "cm")
print("without r in it:", sp.simplify(height - more / (2 * sp.pi)) == 0)`
}
