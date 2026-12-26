// Algebra, the second tab: complete the square. x² + bx is a square with two strips and a missing corner, and the corner (b/2)²
// makes it the square (x + b/2)². From that one picture come the lowest point of a parabola, its roots, and the quadratic
// formula. The numbers are in square.mjs, the paper in squaredraw.js. This file has the tab: the panel, the hands, the
// questions, the words and the program.
import { marks, words, clamp, view, handle, holding } from './paper.js'
import { $, formulaBox, measures, facts, put } from './lesson.js'
import { square as bank } from './guesses.mjs'
import { begin, dial, bindDial, touch } from './calculus.js'
import {
  model,
  plan,
  look,
  adopt,
  coef,
  side,
  reach,
  say,
  decimal,
  frac,
  ratio,
  lowest,
  polynomial,
  startSide,
  squared,
  times,
  beside,
  home,
  field,
} from './square.mjs'
import { drawSquare, useGrips, where, fingerAt } from './squaredraw.js'

export { drawSquare }
const { abs, round, min, max } = Math

// What this tab adds to the state of the lesson: the side x of the square in the picture, how many scenes of the film have been
// shown (the picture rests after the last of them), the question that is open and whether a hand has moved something.
export const start = { side: 2, seen: 0, ask: '', hinted: false, t: 0, own: false }

// ── Examples ────────────────────────────────────────────────────────────────
const examples = {
  quadratics: [
    'Quadratics',
    [
      { name: 'x² + 6x + 5', a: 1, b: 6, c: 5 },
      { name: 'x² − 2x − 3, the first tab', a: 1, b: -2, c: -3 },
      { name: 'x² + 10x − 39, al-Khwarizmi (about 820)', a: 1, b: 10, c: -39 },
      { name: '2x² + 12x + 5', a: 2, b: 12, c: 5 },
      { name: 'x² + 2x + 5, no real root', a: 1, b: 2, c: 5 },
      { name: 'x² + 6x + 9, a perfect square', a: 1, b: 6, c: 9 },
    ],
  ],
}
// A calculation in color is one piece: it does not break into two lines.
const colored = (string, color) => `<b style="color:${color}">${string.replaceAll(' ', '\u00a0')}</b>`,
  purple = (string) => colored(string, '#5841db'),
  orange = (string) => colored(string, words[0]),
  teal = (string) => colored(string, words[1])

// ── The tab ─────────────────────────────────────────────────────────────────
export function openSquare(s) {
  // What somebody has set in the first tab stays. Until then, this tab has an example of its own.
  s.own ||= Object.keys(home).some((key) => s[key] !== home[key])
  if (!s.hinted) s.side = startSide(model(s).h)
  begin(s, {
    example: { a: 1, b: 6, c: 5, side: 2 },
    examples,
    // A new quadratic starts with a side x that fits its picture.
    pick: (values) => ({ side: startSide(model(values).h), seen: 0, hinted: false }),
    plain: 'y',
    label: 'Parabola',
    title: (s) => 'y = ' + polynomial(model(s)),
    still: true,
    stops: (s) => plan(s).stops,
    look: () => ({
      tools: '',
      tip: 'Drag orange points',
      picture:
        'A square x by x, and a strip b by x beside it. The strip is cut in two halves, and one half swings round to the top of the square. A corner, b/2 by b/2, is missing. Filling it makes a bigger square, x + b/2 on each side. Then a parabola appears beside the picture, with its lowest point at x = −b/2. A line of algebra above the picture says every step.',
      insight,
    }),
    panel: () =>
      `<div id="numbers"></div>
      <div class="params moves">${dial('a', 'a · Squares', -3, 3, 0.25)}${dial('b', 'b · Strip', -12, 12, 0.5, 0)}${dial('c', 'c · Constant', -40, 40, 0.5)}</div>`,
    bind,
    film: (s) => ({ name: 'Complete it', end: plan(s).end }),
    update,
    adopt,
    // Questions with answers start from the picture of the question, so that the film can show why.
    reveal: (s) => Object.assign(s, { seen: 0 }),
    tasks,
  })
}
// numberOf in calculus.js refuses what is beyond the most, with its own words.
const limits = { a: 3, b: 12, c: 40 }
function bind(s) {
  $('#state').classList.toggle('steady', true)
  for (const id of ['a', 'b', 'c'])
    bindDial(
      s,
      id,
      () => s[id],
      (n) => {
        if (!ratio(n)) return 'Type a decimal with up to 4 places, or a fraction, such as 2.5 or 5/2.'
        touch(s, { [id]: n, own: true, hinted: true })
      },
      { most: limits[id], text: field },
    )
  // The hand on the square: its side x. The hand on the strip: half of it, h, which sets b. The hand on the lowest point of
  // the parabola: the same one as in the first tab, which sets b and c and keeps a.
  // A hand that is held is read from the finger on the paper, and a key moves it from the place where it stands: x by a half,
  // and b by 1 whatever a is.
  const snap = (n) => round(n * 2) / 2,
    set = (change) => touch(s, { ...change, own: true, hinted: true })
  useGrips([
    handle(
      'Side x of the square',
      marks[0],
      (x) =>
        set({
          side: clamp(...reach(Number(model(s).h)), snap(holding() ? fingerAt('square', view.sx(x)) : x)),
        }),
      0.5,
    ),
    handle(
      'Strip b',
      marks[0],
      (u) => {
        const { A, h } = model(s),
          b = holding()
            ? 2 * Number(A) * fingerAt('strip', view.sx(u))
            : s.b + Math.sign(Number(A)) * round(2 * (u - side(s, h) - Number(h)))
        set({ b: clamp(-12, round(b), 12) })
      },
      0.5,
    ),
    handle(
      'Lowest point of the parabola',
      marks[0],
      (u, v) => {
        const [wx, wy] = where.to(view.sx(u), view.sy(v)),
          a = s.a,
          b = clamp(-12, round(-2 * a * wx), 12)
        // A question can begin because of the new b. The hand keeps the parabola that it holds.
        holds = true
        set({ b, c: clamp(-40, snap(wy + (b * b) / (4 * a)), 40) })
        holds = false
      },
      () => {
        const [px, py] = [where.at(1, 0)[0] - where.at(0, 0)[0], where.at(0, 0)[1] - where.at(0, 1)[1]]
        return [abs(0.5 * px) / view.scale[0], abs(0.5 * py) / view.scale[1]]
      },
    ),
  ])
}

// ── Numbers and words ───────────────────────────────────────────────────────
// What a question that is still open keeps back: the corner, the last number of the square, the lowest point, or the roots.
// Everything after it as well.
const order = ['corner', 'height', 'vertex', 'roots'],
  hidden = (s, what) => {
    const v = look(s),
      shown = { corner: v.fill > 0.5, vertex: v.fall > 0.9, roots: v.reach > 0.9 }
    return order.indexOf(s.ask) >= 0 && order.indexOf(s.ask) <= order.indexOf(what) && !shown[what]
  }
const rootsOf = (m) =>
  m.kind === 'none'
    ? 'none'
    : m.kind === 'one'
      ? say(m.h.times(frac(-1)))
      : m.ends
        ? m.ends.map(say).join(', ')
        : '≈ ' + [-1, 1].map((way) => decimal(-Number(m.h) + way * m.r.value, 3)).join(', ')
function update(s) {
  const m = model(s),
    // A line has no corner, no lowest point and no discriminant. The panel keeps its places and says so with dashes.
    none = '—'
  let form = 'y = ' + polynomial(m),
    [corner, low, roots, disc] = [none, none, none, none]
  if (!m.line) {
    const open = hidden(s, 'vertex'),
      inner = open ? 'x + ?' : m.h.zero ? 'x' : `x ${m.h.negative ? '−' : '+'} ${say(m.h.size)}`,
      tail = open ? ' + ?' : m.k.zero ? '' : ` ${m.k.negative ? '−' : '+'} ${say(m.k.size)}`
    form = `y = ${times(m.A)}(${inner})²${tail}`.replace('(x)²', 'x²')
    ;[corner, low, roots, disc] = [
      hidden(s, 'corner') ? '?' : say(m.q),
      open ? '?' : `(${say(m.h.times(frac(-1)))}, ${say(m.k)})`,
      hidden(s, 'roots') ? '?' : rootsOf(m),
      say(m.D),
    ]
  }
  put(
    '#numbers',
    formulaBox(form, form.length) +
      measures(
        [!m.line && m.h.zero ? 'Missing corner' : 'Missing corner (b/2a)²', corner, words[1]],
        [m.A.negative ? 'Highest point' : 'Lowest point', low, words[0]],
      ) +
      facts(['Roots', roots], ['Discriminant b² − 4ac', disc]),
  )
  if (m.line)
    return {
      state: `<span>a = 0 is a line: there is no square to complete.</span>`,
      tip: '',
      warn: true,
      code: squareCode(s),
    }
  return { state: caption(s, m, plan(s)), tip: 'Drag orange points', warn: false, code: squareCode(s) }
}
// One short line for every scene. A word that names a part of the drawing has its color. For a minus the strips are
// taken away, and they overlap in the corner.
function caption(s, m, p) {
  const { t } = s,
    v = look(s),
    scene = p.ids[v.scene],
    h = say(m.h.size),
    away = m.h.negative,
    sign = away ? '−' : '+',
    root = m.kind === 'two' ? m.r.text : '',
    [x, k] = [say(m.h.times(frac(-1))), say(m.k)],
    // The corner is out when its number has flown to the line. A quadratic without b has no corner.
    gone = m.h.zero || v.leave > 0.99,
    never = m.A.negative ? 'above' : 'below'
  if (!t && !s.seen && !m.h.zero)
    return `<span>${
      away
        ? `Two ${orange('strips')} are taken away. They overlap in a ${teal('corner')}.`
        : `Two ${orange('strips')} leave a ${teal('corner')} missing.`
    }</span>`
  const lines = {
    strip: away
      ? `${purple('x²')} is a square. Take away ${orange(coef(m.p.size))}, a strip ${say(m.p.size)} by x.`
      : `${purple('x²')} is a square, ${orange(coef(m.p.size))} a strip ${say(m.p.size)} by x.`,
    cut: `Cut the ${orange('strip')} in two halves of ${h} by x.`,
    swing: away
      ? `One half swings round: the ${orange('strips')} overlap in a ${teal('corner')}.`
      : `One half swings round: a ${teal('corner')} is open.`,
    fill: away
      ? `Put the ${teal('corner')} ${h} · ${h} = ${say(m.q)} back once: now it is ${purple(`(x − ${h})²`)}.`
      : `${teal('Corner')} ${h} · ${h} = ${say(m.q)}: now it is ${purple(`(x + ${h})²`)}.`,
    out: gone
      ? `${purple(squared(m))} is never ${never} 0, so y is never ${never} ${k}, and it is ${k} only at x = ${x}.`
      : `Take the ${teal('corner')} out again${m.A.is(1) ? '' : `, counted a times: ${say(m.A)} · ${say(m.q)} = ${say(m.A.times(m.q))}`}.`,
    roots:
      m.kind === 'none'
        ? `A square is never ${say(m.m)}: no real root.`
        : m.kind === 'one'
          ? `${purple(`(x ${sign} ${h})²`)} is 0 only at x ${sign} ${h} = 0.`
          : `y = 0: x ${sign} ${h} is ${teal('±' + root)}. One square root, two signs.`.replace(
              'x + 0 ',
              'x ',
            ),
    letters: `The same steps with ${orange('letters')}.`,
    formula: away
      ? `The strips need x ≥ ${say(m.p.size)} here. The formula has no such limit.`
      : `The areas need x > 0. The formula does not.`,
  }
  return `<span>${lines[scene] ?? ''}</span>`
}

// ── Questions ───────────────────────────────────────────────────────────────
// Answers to choose from come first. A question that a hand answers comes after them.
const one = (s, b, c) => s.a === 1 && s.b === b && (c === undefined || s.c === c)
// A question starts from the picture of the question, unless a hand holds the lowest point of the parabola. That picture is
// the one after the swing, and without a b, which has no strips to swing, the first one.
let holds = false
const answers = (s, ask, seen = 0, more = {}) =>
  touch(s, { ask, seen: holds ? s.seen : min(seen, plan(s).ids.indexOf('swing') + 1), ...more })
const tasks = [
  {
    first: true,
    when: (s) => model(s).line,
    says: () => 'a = 0 is a line, and a line has no square to complete. Try another number for a.',
    start: (s) => answers(s, ''),
    done: (s) => !model(s).line && 'Now there is a square to complete.',
    solve: () => ({ a: 1 }),
  },
  {
    key: 'corner',
    first: true,
    when: (s) => one(s, 6),
    says: () => 'A square x by x, and two strips 3 by x. How big is the missing corner?',
    chips: () => bank.corner,
    start: (s) => answers(s, 'corner'),
  },
  {
    key: 'lowest',
    when: (s) => !model(s).line && !model(s).h.zero,
    says: (s) =>
      `Where is the ${model(s).A.negative ? 'highest' : 'lowest'} point of y = ${polynomial(model(s))}?`,
    chips: (s) => (model(s).line ? [] : lowest(model(s))),
    start: (s) => answers(s, 'vertex', 3),
  },
  {
    key: 'times',
    when: (s) => s.a === 2 && s.b === 12 && s.c === 5,
    says: () => 'Complete the square of 2x² + 12x + 5. What is the number at the end of 2(x + 3)² + ?',
    chips: () => bank.times,
    start: (s) => answers(s, 'height', 3),
  },
  // Three questions about the slips, each for the numbers that its answers are about
  ...[
    ['perfect', 'Which of these is a perfect square?', (s) => one(s, 6), ''],
    ['forgot', 'A pupil writes x² + 6x = (x + 3)². What did the pupil forget?', (s) => one(s, 6), ''],
    ['none', 'Why does x² + 2x + 5 have no real root?', (s) => one(s, 2, 5), 'roots'],
  ].map(([key, says, when, ask]) => ({
    key,
    when,
    says: () => says,
    chips: () => bank[key],
    start: (s) => answers(s, ask, 3),
  })),
  {
    when: (s) => !model(s).line && !model(s).h.zero && abs(Number(model(s).q.times(model(s).A))) <= 40,
    says: (s) => {
      const body = polynomial({ ...model(s), C: frac(0) })
      return model(s).A.is(1)
        ? `Change c so that ${body} + c is a perfect square. Which c is it?`
        : `Change c so that y = ${body} + c touches the x-axis in one point. Which c is it?`
    },
    done: (s) => {
      const { A, q, h, kind } = model(s)
      return (
        !s.t &&
        kind === 'one' &&
        (A.is(1)
          ? `c = ${beside(h.size, '²')}² = ${say(q)}. The corner is exactly what c has to be, and then there is one repeated root.`
          : `c = a · ${beside(h.size, '²')}² = ${say(A)} · ${say(q)} = ${say(A.times(q))}. The corner counts a times, and then the parabola touches the x-axis in one point.`)
      )
    },
    start: (s) => answers(s, ''),
    solve: (s) => ({ c: Number(model(s).A.times(model(s).q)) }),
  },
  {
    when: (s) => s.a === 1,
    says: () => 'Drag the orange point on the strip until the missing corner is 4 by 4. How big is b?',
    start: (s) => answers(s, '', 3, { side: 3 }),
    done: (s) =>
      !s.t &&
      s.b === 8 &&
      'b = 8: each strip is 4 wide, the corner is 4 · 4 = 16, and x² + 8x + 16 is (x + 4)².',
    solve: () => ({ b: 8 }),
  },
]

// ── Python ──────────────────────────────────────────────────────────────────
const exact = (f) => `sp.Rational("${f.top}/${f.bottom}")`
export function squareCode(s) {
  const m = model(s)
  if (m.line) return `print("a = 0 is a line: there is no square to complete.")`
  return `import sympy as sp

x = sp.symbols("x", real=True)
a, b, c = ${exact(m.A)}, ${exact(m.B)}, ${exact(m.C)}
f = a*x**2 + b*x + c

h = b / (2*a)            # half of the strip
corner = h**2            # the missing corner
k = c - a*corner         # take the corner out again
vertex_form = a*(x + h)**2 + k
print("y =", f)
print("corner (b/2a)^2 =", corner)
print("y = a(x + h)^2 + k:", vertex_form)
print("the same function?", sp.simplify(vertex_form - f) == 0)

# A square is never below 0, and it is 0 only at x = -h.
print("lowest or highest point:", (-h, k))
# y = 0 means (x + h)^2 = m
m = h**2 - c/a
print("(x + h)^2 =", m)
print("roots:", sp.solveset(f, x, sp.S.Reals))`
}

// ── Reading ─────────────────────────────────────────────────────────────────
const insight = `<h2>The corner that is missing</h2>
<p><span class="math">x² + bx</span> is a square with the side x and a strip b by x. Cut the strip in two halves, each <span class="math">b/2</span> by x, and let one half swing round to the top of the square. The two halves lie along two sides, and a corner is missing: a square with the side b/2. It has the area <span class="math">(b/2)²</span>. Fill it and the whole is a square with the side <span class="math">x + b/2</span>:</p>
<p><span class="math">x² + bx + (b/2)² = (x + b/2)²</span></p>
<p>The corner is the area b/2 times b/2, not b/2 and not b. People often add b/2, or forget to take the corner out again after they have added it. For x² + 6x + 5, the corner is 9. So x² + 6x + 5 = (x + 3)² − 9 + 5 = (x + 3)² − 4. If you forget the 9, you are off by 9. If you take out 3 instead of 9, you are off by 6.</p>
<h2>The lowest point</h2>
<p>A square is never below 0, and it is 0 only when what is inside is 0. So <span class="math">(x + 3)² − 4</span> is never below −4, and it is −4 only at x = −3. The lowest point of the parabola is (−3, −4). The sign is the part that people get wrong: the bracket says x + 3, so the point is at −3, not 3. If a is negative, the parabola opens down and this is its highest point. With a ≠ 1, there are a squares, so the corner counts a times: 2x² + 12x + 5 = 2(x + 3)² − 18 + 5 = 2(x + 3)² − 13.</p>
<h2>The roots, and the formula</h2>
<p>y = 0 means <span class="math">(x + 3)² = 4</span>, so x + 3 is 2 or −2, and x is −5 or −1. One square root, with two signs. If the number is negative, such as (x + 1)² = −4, there is no real root, because a square is never negative. Do the same steps with letters, and out falls the quadratic formula: <span class="math">y = a(x + b/2a)² − (b² − 4ac)/4a</span>, and y = 0 gives <span class="math">x = (−b ± √(b² − 4ac)) / 2a</span>.</p>
<h2>Where could this picture lie?</h2>
<p>The areas live where x is positive, because a length is never negative. Take x² + 10x = 39. The picture is a square x by x and two strips 5 by x, and its corner is 25, so (x + 5)² = 64 and x + 5 = 8. It finds x = 3, a length. It has no place for the other root, −13, which the algebra finds from x + 5 = −8. The same problem is in al-Khwarizmi's book of about the year 820, solved with a picture like this. With a negative b the strips are taken away, and the picture needs x to be at least |b|. Pictures of areas show why a step is true. Algebra then goes where the picture cannot.</p>
<p>The Equations lesson completes the square for equations such as x² + 6x + 2 = 0. Type one there to see the same steps: <a href="#equations" data-module="equations">Equations, 1 variable</a>.</p>`
