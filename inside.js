// Circle, third part: πr². Cut the circle and put it together again as something with straight sides. There are
// two ways: slices, which lose nothing on the way and make a rectangle the more there are, and rings, which are
// almost strips and make a triangle and then exactly the same rectangle. The film is in insidefilm.js, the paper
// in insidedraw.js, the pieces in proof.mjs.
import { marks, words } from './paper.js'
import { formulaBox, measures, layer, put, $ } from './lesson.js'
import { begin, touch, turn, small, equals, bindDial, dial } from './calculus.js'
import { width, base } from './proof.mjs'
import { look, length, stops, fitted, opened } from './insidefilm.js'
import { drawInside } from './insidedraw.js'
import { radiusDial, bindRadius } from './pie.js'
import { rounds } from './rounds.mjs'
import { inside as answers } from './guesses.mjs'

export { drawInside }
const { PI, abs, round, max } = Math,
  // The numbers of the dial: slices for the first proof, rings for the second
  lists = { slices: [4, 6, 8, 12, 16, 24, 32, 48, 64, 96], rings: [3, 4, 6, 8, 12, 16, 24, 32, 48, 64] },
  names = { slices: 'Slices', rings: 'Rings' }

// `how` is the proof, `open` how far the hand has opened it, `squares` the layer, `seen` what people know so far
// (0 nothing, ½ the film has run, 1 the rectangle, 2 the squares), and `ask` that the first question has the paper.
export const start = { how: 'slices', open: 0, k: 12, squares: false, seen: 0, ask: '' }
const fresh = { open: 0, squares: false },
  examples = {
    circles: [
      'Circles',
      [{ name: 'Radius 1', r: 1, round: '' }].concat(
        Object.entries(rounds).map(([key, { name, r }]) => ({ name, r, round: key })),
      ),
    ],
  },
  unit = ({ round }) => (round ? ' ' + rounds[round].unit : ''),
  title = (s) => `r = ${small(s.r)}${unit(s)}`,
  area = (s) => small(PI * s.r * s.r) + (unit(s) ? unit(s) + '²' : '')

// ── Words ───────────────────────────────────────────────────────────────────
const leans = 'The ends lean. This half slice fits the gap at the other end'
// One sentence for every moment of the film, with the reason for the step where the picture has no words of its
// own. The words that name π wait until the guess is made or the film has shown it.
function caption(v, s) {
  const { p, shown, told } = v,
    rings = v.how === 'rings'
  if (!told && p >= (rings ? 0.95 : 1)) return 'The pieces make a shape with straight ends'
  // With few slices, the shape is not the rectangle of the squares yet.
  if (v.squares > 0.3 && (rings || shown >= 48)) return '3 squares and about 0.14 more: A = πr²'
  if (rings) {
    if (p >= 0.95) return 'Same area: πr is half of 2πr, and r high'
    if (p > 0.62) return 'Turn one half over, so that it fits onto the other'
    if (p > 0.55) return 'Cut the triangle in the middle'
    if (told && p >= 0.52) return 'The outer ring is about 2πr long. All rings stack r high'
    if (p > 0.08) return 'Open them all, so that every ring lies down'
    return p > 0 ? 'Cut all rings at the top' : s.round ? rounds[s.round].says : `A disc of ${s.k} rings`
  }
  const slices = `${shown} slices`
  if (p >= 1)
    return shown >= 48
      ? 'Same pieces, same area: πr wide, and r high like a slice'
      : `${shown} slices: a rectangle with wavy edges`
  if (p > 0.8) return 'Move the half slice to the other end'
  // The line for the cut is easy to see on a slice of 12 or 24, but not on one of 96, which is a needle.
  if (p > fitted) return shown >= 96 ? leans : 'The ends lean a little. Cut one slice in half'
  if (p === fitted) {
    if (v.leaning) return leans
    if (v.cutting && v.cut < 1) return 'Cut every slice in two'
    return shown >= 96 ? `${slices}: the edges look straight` : `${slices}: the edges are wavy`
  }
  if (p > 0.55) return 'The teeth fit into the gaps'
  if (p > opened) return 'Slide one half over by half a slice'
  if (told && p === opened) return 'Each row has half of the way around: πr'
  if (p > 0.1) return 'Open both halves like fans'
  return p > 0
    ? 'Cut the circle in two halves'
    : s.round
      ? rounds[s.round].says
      : `A circle, cut into ${s.n} slices`
}

// ── The panel ───────────────────────────────────────────────────────────────
export function openInside(s) {
  begin(s, {
    example: { r: 1, round: '', n: 12, k: 12, how: 'slices', open: 0, squares: false, seen: 0 },
    examples,
    plain: title(s),
    label: 'Circle',
    still: true,
    title,
    look: () => ({
      tools:
        Object.entries(names)
          .map(([how, name]) => `<button class="tool" data-rule="${how}">${name}</button>`)
          .join('') + layer('squares', 'Squares', marks[0], s.squares),
      tip: 'Move the Open slider',
      picture:
        'A circle in two shades, cut into slices or into rings. Its pieces open and lie down next to each other as a new shape. A square with the side r shows how much one r² is.',
      insight,
    }),
    panel: () => `<div id="numbers" class="stack"></div>
      <div class="params slim">${radiusDial()}${dial('count', 'Slices n', 0, 9, 1, 2)}${dial('open', 'Open, in %', 0, 100, 1)}</div>`,
    bind,
    film: (s) => ({ name: s.how === 'rings' ? 'Open the rings' : 'Slice it', end: length(s) }),
    stops,
    // A hand that takes the film over keeps what the film has shown, and the picture stays.
    adopt: (s) => {
      const v = look(s)
      return {
        open: +v.p.toFixed(4),
        n: v.how === 'slices' ? v.shown : s.n,
        squares: v.squares > 0.5,
        // The film has run, so the numbers that it showed stay.
        seen: max(v.seen, 0.5),
      }
    },
    // A guess starts from the circle again.
    reveal: (s, task) => Object.assign(s, fresh, task.key === 'rings' ? { k: 3, how: 'rings' } : {}),
    pick: () => fresh,
    update,
    tasks,
  })
}
function bind(s) {
  $('#state').classList.toggle('steady', true)
  bindRadius(s)
  const list = () => lists[s.how]
  bindDial(
    s,
    'count',
    () => (s.how === 'rings' ? s.k : look(s).shown),
    (n) => {
      const rings = s.how === 'rings'
      if (n !== round(n) || n < (rings ? 2 : 4) || n > 200 || (!rings && n % 2))
        return `Choose ${rings ? 'a whole number of rings from 2' : 'an even number of slices from 4'} to 200.`
      touch(s, { [rings ? 'k' : 'n']: n, own: true })
    },
    {
      // The sentence of this tab says what is possible. The check for far out numbers would say something else.
      most: Infinity,
      scale: (n) =>
        list().reduce((best, m, i) => (abs(Math.log(m / n)) < abs(Math.log(list()[best] / n)) ? i : best), 0),
      back: (i) => list()[i],
    },
  )
  bindDial(
    s,
    'open',
    () => round(100 * look(s).p),
    (percent) => {
      if (percent < 0 || percent > 100) return 'Choose a number from 0 to 100.'
      touch(s, { open: percent / 100, own: true })
    },
    { most: Infinity },
  )
  document.querySelectorAll('[data-rule]').forEach((button) => {
    button.onclick = () => turn(s, { how: button.dataset.rule, ...fresh, own: true })
  })
  $('#squares').onchange = (e) => touch(s, { squares: e.target.checked, own: true })
}
function update(s) {
  const v = look(s),
    level = v.seen,
    rings = v.how === 'rings',
    flat = v.told && (rings ? v.p >= 0.5 : v.p >= 0.4),
    // The width of what the pieces make, in radii: a triangle, a rectangle, or the rows of slices
    wide = rings ? (v.p >= 0.95 ? PI : v.p < 0.62 ? base(s.k) : NaN) : width(v.shown),
    shape = rings && v.p < 0.62 ? 'Base ÷ r' : 'Width ÷ r',
    // The rings are a triangle for a while, and the area of a triangle is half of base times height.
    triangle = rings && v.told && v.p >= 0.5 && v.p < 0.95,
    // The base of the triangle is heading for 2π, and the width of everything else for π.
    goal = rings && v.p < 0.62 ? 2 * PI : PI,
    number = (n, short = false) =>
      flat && Number.isFinite(n)
        ? `${equals([n])} ${equals([n]) === '=' || short ? small(n) : n.toFixed(4)}`
        : v.told || v.p < (rings ? 0.5 : 0.4)
          ? '—'
          : '?'
  put(
    '#numbers',
    formulaBox(
      level < 1
        ? triangle
          ? 'A = ½ · 2πr · r'
          : 'A = ? · r²'
        : level < 2
          ? 'A = πr · r'
          : `A = πr² <em>≈ ${area(s)}</em>`,
      level < 2 ? 14 : 12 + area(s).length,
      'fixed',
    ) +
      measures(
        [shape, number(wide), words[1]],
        // How far the width is from what it is heading for: this is what every cut makes four times smaller.
        [`Short of ${flat ? (goal === PI ? 'π' : '2π') : '?'}`, number(goal - wide, true), words[1]],
      ),
  )
  document
    .querySelectorAll('[data-rule]')
    .forEach((button) => button.setAttribute('aria-pressed', button.dataset.rule === s.how))
  $('#squares').checked = s.squares || v.squares > 0.5
  document.querySelector('label[for=count]').textContent = `${names[s.how]} ${rings ? 'k' : 'n'}`
  // What people have seen stays known, also after Back to the start.
  if (v.seen > s.seen) s.seen = v.seen
  return { state: caption(v, s), tip: 'Move the Open slider', code: insideCode(s) }
}

// ── Questions ───────────────────────────────────────────────────────────────
// Only the first question has the paper to itself: it shows the square with the side r, and the shape that was chosen.
const calmly =
  (change = {}) =>
  (s) =>
    Object.assign(s, { ask: '' }, change)
const tasks = [
  {
    key: 'guess',
    first: true,
    says: () => 'How many squares with side r hold as much as the circle?',
    chips: () => answers.guess,
    start: (s) => Object.assign(s, fresh, { ask: 'guess' }),
  },
  {
    says: () => 'Make the area 4 times as large as with r = 1. What is the radius?',
    start: calmly(),
    done: (s) =>
      abs(s.r - 2) < 0.02 && 'r = 2: the radius is twice as large, so the area is 2 · 2 = 4 times as large.',
    solve: () => ({ r: 2, round: '' }),
  },
  {
    says: () => 'The rectangle is πr wide. Choose r so that it is 10 wide. What is r?',
    start: calmly(),
    done: (s) => abs(PI * s.r - 10) < 0.06 && 'r = 10 ÷ π ≈ 3.18. The area is πr · r ≈ 31.83.',
    solve: () => ({ r: +(10 / PI).toFixed(3), round: '' }),
  },
  {
    key: 'pizza',
    says: () => 'One pizza is 30 cm wide. Two other pizzas are 20 cm wide each. Which is more pizza?',
    chips: () => answers.pizza,
    start: calmly({ r: 15, round: 'pizza' }),
  },
  {
    says: () => 'When is the area the same number as the way around? What is r?',
    start: calmly(),
    done: (s) =>
      abs(s.r - 2) < 0.02 && 'r = 2: the area πr² = 4π and the way around 2πr = 4π are both ≈ 12.57.',
    solve: () => ({ r: 2, round: '' }),
  },
  {
    when: (s) => s.how === 'slices',
    says: () => 'Open the circle. How few slices are enough to be less than 0.01 r short of πr?',
    start: calmly(),
    done: (s) =>
      s.how === 'slices' &&
      !s.t &&
      s.open >= fitted &&
      s.n === 24 &&
      '24 slices give about 3.1326 r, which is about 0.009 r short of πr. With 22 slices, it is about 0.011 r short.',
    solve: () => ({ n: 24, open: 1 }),
  },
  {
    key: 'rings',
    when: (s) => s.how === 'rings',
    says: () => 'Do 3 rings make a rectangle as well as 100 rings do?',
    chips: () => answers.rings,
    start: calmly(),
  },
]

// ── Python ──────────────────────────────────────────────────────────────────
export function insideCode(s) {
  const r = +s.r.toFixed(6)
  if (s.how === 'rings')
    return `from math import pi

r, rings = ${r}, ${s.k}
wide = r / rings
total = 0
for i in range(rings):
    middle = (i + 0.5) * wide      # the middle line of ring i
    # A thin ring is almost a strip that is as long as its middle line and as wide as the ring.
    total += 2 * pi * middle * wide
print("the strips together:", total)
print("πr² =", pi * r**2)`
  return `from math import sqrt, pi

r = ${r}
n, edge = 6, 1.0          # a circle of radius 1 in 6 slices: every straight edge is as long as the radius
print("slices   width ÷ r   area of the rectangle")
for _ in range(10):
    width = n / 2 * edge   # half of the straight edges lie on top, the other half below
    print(f"{n:6}   {width:.6f}   {width * r * r:.6f}")
    # Cutting every slice in two needs only a square root.
    edge, n = sqrt(2 - sqrt(4 - edge**2)), 2 * n
print("π =", pi, " and πr² =", pi * r**2)`
}

const insight = `<h2>Why the inside of a circle is πr²</h2>
<p>The edge of a circle is round, so its area is hard to measure. The trick is to cut the circle into pieces and put them together as something with straight sides.</p>
<p><strong>With slices.</strong> Cut the circle into two halves, and each half into slices. Open both halves like fans, and let the teeth fit into each other. The top and the bottom are wavy, because every slice has a piece of the circle at its end. Cut every slice in two, and the waves get smaller. With 96 slices, nobody sees them any more. One half slice goes to the other end, and the shape is a rectangle. Nothing is cut away and nothing is added, so it has the area of the circle. Half of the way around is at the top and half at the bottom, so it is πr wide. It is as high as a slice is long, which is r. So the area is πr · r = πr².</p>
<p>Is it really a rectangle? Not quite, not even with a million slices: there are always tiny waves. But they get smaller and smaller, and the shape comes as close to a rectangle as you want. That is a limit, and the lesson Limits is about it. The pieces never change, so together they always have the area of the circle. Only the shape changes.</p>
<p><strong>With rings.</strong> Cut a disc into thin rings, like an onion, and cut every ring at the top. They open together, and every ring lies down as a strip. The strips make a triangle that is r high, because all rings together are as wide as the radius. Its base is the outer ring, about 2πr long. A triangle is half of a rectangle, so its area is ½ · 2πr · r = πr². Archimedes used a triangle like this one, as high as r and as long as the way around. Cut it in the middle and turn one half over, and the two halves make the same rectangle, πr wide and r high.</p>
<p>Is a ring really a strip? Not quite: its outer edge is longer than its inner edge. But a thin ring is almost a strip as long as its middle line and as wide as the ring, and the thinner the rings, the closer each one comes to its strip. The strips themselves fit exactly, for any number of rings, even for 3. Only the triangle has steps. They stick out as much as they fall short, so its area is that of a true triangle, and they get smaller the more rings you take. (A check, once you know πr²: a ring between the radii a and b has the area π(b² − a²) = 2π · (a + b) ÷ 2 · (b − a), exactly as large as its strip.)</p>
<p><strong>π squares.</strong> A square with the side r has the area r². The circle holds π of them: 3, and about 0.14 more. The square around the circle holds 4, and the shape with 12 sides inside it holds exactly 3.</p>
<p>The rings tell one more thing. A thin ring has about the area (way around) · (width) = 2πr · (width). So when the radius grows by a little, the area grows by about the way around times that little. That is why the slope of A = πr² is 2πr: the derivative of the area is the way around.</p>`
