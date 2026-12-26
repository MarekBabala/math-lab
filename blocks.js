// Circle, the fourth tab, Count π: a small block stands between a wall and a heavy block that slides in. Count the hits, and the
// number is 3, 31, 314, 3141 for a block that is 1, 100, 10,000 and 1,000,000 times as heavy. Nobody sees a circle in the
// blocks, but there is one: the proof finds it. The numbers and the film are in blocks.mjs and the paper in blocksdraw.js.
// This file has the tab: the panel, the hands, the questions, the words and the program.
import { marks, words, handle } from './paper.js'
import { $, formulaBox, measures, facts, put } from './lesson.js'
import { blocks as bank } from './guesses.mjs'
import { begin, touch, bindField, field, equals, small, playing } from './calculus.js'
import { Mistake } from './functions.mjs'
import { most, masses, ladder, grams, hits, angle, half } from './blocks.mjs'
import { drawBlocks, useGrips, massAt, locked, film } from './blocksdraw.js'

export { drawBlocks }
const { abs, PI, log10, min, round } = Math

// What the tab adds to the state of the lesson: the mass of the big block in kg (the small one has 1 kg), how many times as fast
// as usual it comes in, whether the film has shown everything (so that a picture at rest shows it too), and the question that is open.
export const start = { m: 100, fast: 1, told: 0, query: '' }

const [orange, teal, violet] = words,
  bold = (text, color) => `<b style="color:${color}">${text}</b>`,
  // A number with commas, as this page writes it: 10,000
  grouped = (n) => n.toLocaleString('en-US'),
  kg = (m) => `${grouped(m)} kg`,
  // Said where the guess is: with real blocks, the number of hits would be 2 or 3.
  ideal = 'No friction, and nothing is lost in a hit.',
  exampleMasses = [100, 1, 10000, 1e6, 3, 2.5, 999999],
  examples = {
    masses: [
      'Big block',
      exampleMasses.map((m) => ({ name: m === 1 ? '1 kg, as heavy as the small one' : kg(m), m })),
    ],
  },
  // A question that starts clean: the picture is the first screen, and nothing has been shown yet.
  asks = (query, more) => (s) => Object.assign(s, { query, told: 0, fast: 1 }, more?.(s))

export { examples }

// ── The tab ─────────────────────────────────────────────────────────────────
export function openBlocks(s) {
  begin(s, {
    example: { m: 100, fast: 1, told: 0, query: '' },
    examples,
    // A new mass starts with the first screen again.
    pick: () => ({ told: 0, fast: 1, query: '' }),
    fresh: { told: 0, fast: 1, query: '' },
    plain: kg(100),
    label: 'Big block',
    title: (s) => kg(s.m),
    still: true,
    // Scenes that have no time (the rest of the hops, when there are none) have no mark.
    stops: (s) => [...new Set(film(s).T.stops)],
    look: () => ({
      tools: '',
      tip: 'Drag the orange point',
      picture:
        'A wall, a small block of 1 kg and a heavy block that slides in. A large number counts the hits. Later a circle appears next to the floor, with a point that jumps once for every hit, and two dashed mirrors that meet at a small angle.',
      insight,
    }),
    panel: () =>
      `<div id="numbers"></div>
      <div class="ways" id="mass" role="group" aria-label="Mass of the big block">${masses
        .map((m) => `<button class="tool" data-n="${m}" aria-label="${kg(m)}">${grouped(m)}</button>`)
        .join('')}</div>
      <div class="fields">${field('m', 'Mass, kg')}</div>`,
    bind,
    film: (s) => ({ name: 'Count the hits', end: film(s).T.end }),
    update,
    adopt: (s) => ({ told: +(s.told || s.t >= film(s).T.counted) }),
    reveal: (s) => Object.assign(s, { told: 0 }),
    tasks,
  })
}
// A weight is a plain number, with the commas of 10,000 or the comma of 2,5. The reader of formulas would say "Put a sign before
// 000" about 1 000, and ask for π/2, which this field does not take.
const readWeight = (text) => {
  const plain = text
    .trim()
    .replace('−', '-')
    .replace(/^-?\d{1,3}([ ,]\d{3})+(\.\d*)?$/, (all) => all.replace(/[ ,]/g, ''))
    .replace(/^(-?\d+),(\d+)$/, '$1.$2')
  if (!/^-?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?$/i.test(plain))
    throw new Mistake('Type the weight in kg, such as 2.5 or 10,000.')
  return +plain
}
const readMass = (n) => {
  if (n < 1) return 'The big block weighs at least 1 kg, as much as the small one.'
  if (n > most) return 'The big block weighs at most 1,000,000 kg.'
  if (grams(n) === null) return 'Use at most 3 decimals, such as 2.5 or 999.999.'
}
function bind(s) {
  $('#state').classList.toggle('steady', true)
  bindField(
    s,
    'm',
    () => grouped(s.m),
    (m) => readMass(m) ?? touch(s, { m, own: true }),
    { read: readWeight },
  )
  $('#mass').onclick = (e) => {
    const button = e.target.closest('button')
    if (button) touch(s, { m: +button.dataset.n, own: true })
  }
  // The hand on the big block: higher is heavier, in steps of 1, 2, 3 and 5 for every power of ten.
  const next = (m, way) =>
      way > 0
        ? (ladder.find((n) => n > m * (1 + 1e-9)) ?? ladder.at(-1))
        : (ladder.findLast((n) => n < m * (1 - 1e-9)) ?? 1),
    // A hand puts the mass at the nearest step.
    nearest = (m) => ladder.reduce((best, n) => (abs(log10(n / m)) < abs(log10(best / m)) ? n : best)),
    grip = handle(
      'Weight of the big block. Arrow keys: lighter and heavier. Page Up and Page Down: ten times as much or as little.',
      marks[0],
      (x, y) => touch(s, { m: nearest(massAt(s, y)), own: true }),
      0.1,
    )
  grip.button.onkeydown = (e) => {
    // Home and End go to the lightest and the heaviest, the page keys one power of ten (four steps) at a time.
    const [way, steps] =
        {
          ArrowUp: [1, 1],
          ArrowRight: [1, 1],
          ArrowDown: [-1, 1],
          ArrowLeft: [-1, 1],
          PageUp: [1, 4],
          PageDown: [-1, 4],
        }[e.key] ?? [],
      m =
        e.key === 'Home'
          ? 1
          : e.key === 'End'
            ? most
            : way && Array.from({ length: steps }).reduce((m) => next(m, way), s.m)
    if (!m) return
    e.preventDefault()
    touch(s, { m, own: true })
  }
  useGrips([grip])
}

// ── The panel and the words ─────────────────────────────────────────────────
const exact = (m) => m === 1 || m === 3,
  // α is π/4 or π/6 for 1 and 3, and nothing as simple for the others
  alphaText = (m, digits) => (m === 1 ? 'π/4' : m === 3 ? 'π/6' : small(+angle(m).toPrecision(digits), 8))
// π ÷ α as a sign and a number. A mass a little over 1 or 3 kg has a value just over a whole number: two decimals would write that
// number, and then "6 fit, 7 do not" would look wrong. There the sign is >.
const ratio = (m) => {
  const over = half(m),
    shown = +over.toFixed(2)
  return [shown === round(over) && over > shown ? '>' : equals([over, 2]), small(shown, 4)]
}
function update(s) {
  // Long answers stand in two even columns, which the style sheet does on a narrow screen.
  $('#chips').classList.toggle('long', s.query === 'same' || s.query === 'fast')
  const v = film(s),
    { m } = s,
    N = hits(m),
    // The count is on the page when the film has counted it, or when the picture at rest has shown it.
    counted = v.film ? v.k >= N : !!v.seen,
    angled = v.film ? v.angle > 0.5 : !!v.seen,
    digits = playing() ? 3 : 4,
    deg = (angle(m) * 180) / PI,
    [sign, shown] = ratio(m)
  put(
    '#numbers',
    formulaBox(
      angled ? `hits = ⌈π ÷ α⌉ − 1 = ${N}` : `1 kg and ${kg(m)}`,
      angled ? 21 + String(N).length : 7 + kg(m).length,
      'fixed',
    ) +
      measures(
        ['Hits in all', counted ? String(N) : '?', violet],
        ['Angle α', angled ? `${exact(m) ? '' : '≈ '}${small(+deg.toPrecision(3), 4)}°` : '?', orange],
      ) +
      facts(
        ['α in radians', angled ? `${exact(m) ? '=' : '≈'} ${alphaText(m, digits)}` : '?'],
        ['π ÷ α', angled ? `${sign} ${shown}` : '?'],
      ),
  )
  document.querySelectorAll('#mass button').forEach((b) => b.setAttribute('aria-pressed', +b.dataset.n === m))
  const heard = v.film
    ? ''
    : v.seen
      ? `<span class="unseen"> The big block weighs ${kg(m)}. There are ${N} hits. The angle α is about ${small(+deg.toPrecision(3), 4)} degrees, and π ÷ α is ${{ '=': '', '≈': 'about ', '>': 'a little more than ' }[sign]}${shown}.</span>`
      : ''
  return {
    state: `<span>${caption(s, v, N, `${sign} ${shown}`)}</span>` + heard,
    tip: v.film ? '' : locked(s) ? 'Guess first' : 'Drag the orange point',
    warn: false,
    code: blocksCode(s),
  }
}
function caption(s, v, N, ratio) {
  const { m } = s,
    first = `The heavy block slides in. ${ideal}`,
    scene = v.film ? v.scene : v.seen ? 6 : 0,
    circle = bold('circle', teal),
    alpha = bold('α', orange),
    hit = bold('hit', violet)
  if (scene === 0) return v.film ? 'The heavy block slides in, and nothing slows it down.' : first
  if (scene === 1)
    return v.k < N
      ? `Count every ${hit}: against the wall, and between the blocks.`
      : `${bold(String(N), violet)} hits. Then the blocks part for good.`
  if (scene === 2)
    return v.t < v.T.read
      ? `Forget the floor: each speed times the square root of its mass is a point on a ${circle}.`
      : 'Left is negative. The big block goes left, the small one rests: the start is at the bottom.'
  if (scene === 3) {
    const j = min(v.hops, v.T.slow - 1)
    return j % 2
      ? `Hit ${j + 1}, against the wall: the point flips from left to right.`
      : `Hit ${j + 1}, between the blocks: the point flips in a slanted mirror.`
  }
  if (scene === 4) return `Every ${hit} keeps the energy, half the squared distance from the middle.`
  if (scene === 5)
    return `The mirrors meet at ${alpha}, the width of the wedge. A wall hit and a blocks hit turn the point by 2${alpha}.`
  return `${bold(String(N), violet)} hops of 2${alpha} fit round the ${circle}, ${N + 1} do not, since π ÷ ${alpha} ${ratio}.`
}

// ── Questions ───────────────────────────────────────────────────────────────
// A question about a mass has its own picture, and only fits while the block has that mass. Its words say the mass, so that an
// answer belongs to it: another mass is another question. After the first one, the questions that fit every mass come, and
// then the next mass.
const over = (s) => !s.t || s.t >= film(s).T.end,
  exactly = (n) => (s) => over(s) && hits(s.m) === n,
  tasks = [
    {
      first: true,
      when: (s) => s.m === 100,
      says: (s) =>
        `A 1 kg block stands between a wall and a block of ${kg(s.m)} that slides in. ${ideal} How many hits will there be?`,
      chips: () => bank.hits,
      start: asks('hits'),
    },
    {
      first: true,
      when: (s) => s.m === 1,
      says: (s) => `Now both blocks weigh ${kg(s.m)}. How many hits will there be?`,
      chips: () => bank.equal,
      start: asks('equal'),
    },
    {
      first: true,
      when: (s) => s.m === 10000,
      says: (s) =>
        `The big block weighs ${kg(s.m)} now, 100 times as heavy as 100 kg. How many hits will there be?`,
      chips: () => bank.heavy,
      start: asks('heavy'),
    },
    {
      says: () => 'In every hit, something stays the same. What?',
      chips: () => bank.same,
      start: asks('same'),
    },
    {
      says: () => 'The big block comes in twice as fast. Compared with before, how many hits are there?',
      chips: () => bank.fast,
      start: asks('fast', () => ({ fast: 2 })),
    },
    {
      says: () => 'Find a mass for the big block that gives exactly 5 hits.',
      start: (s) => Object.assign(s, { query: '', told: 1, fast: 1, m: 100, t: 0 }),
      done: (s) =>
        exactly(5)(s) &&
        '5 hits for every mass from 1.9 kg up to 3 kg. With exactly 3 kg, π ÷ α = 6, a whole number.',
      solve: () => ({ m: 2, told: 1 }),
    },
    {
      says: () => 'Which mass gives exactly 3141 hits, the first digits of π?',
      start: (s) => Object.assign(s, { query: '', told: 1, fast: 1, m: 100, t: 0 }),
      done: (s) =>
        exactly(3141)(s) &&
        '3141 hits. For 1, 100, 10,000 and 1,000,000 kg: 3, 31, 314 and 3141, one more digit of π each time.',
      solve: () => ({ m: 1e6, told: 1 }),
    },
  ]

// ── Python ──────────────────────────────────────────────────────────────────
export function blocksCode(s) {
  const open = [1, 100, 10000].includes(s.m)
    ? '1_000_000'
    : String(s.m).replace(/(\d)(?=(\d{3})+(\.|$))/g, '$1_')
  return `from math import atan, ceil, pi, sqrt

def hits(small, big):
    # The speeds are a / D and b / D with the same D,
    # so whole numbers are enough: nothing is rounded.
    # The big block starts with the speed -1.
    a, b, n = 0, -1, 0
    while True:
        if a > b:    # the blocks meet, nothing is lost
            a, b = (
                (small - big) * a + 2 * big * b,
                (big - small) * b + 2 * small * a,
            )
        elif a < 0:  # the small block hits the wall
            a = -a
        else:        # the blocks part for good
            return n
        n += 1

for kg in [1, 100, 10_000, ${open}]:
    # in grams, so that 2.5 kg is a whole number, too
    n = hits(1000, round(kg * 1000))
    alpha = atan(sqrt(1 / kg))   # angle between the mirrors
    again = ceil(pi / alpha) - 1
    print(f'{kg:>9,} kg: {n:>4} hits, ceil(pi / alpha) - 1 = {again}')`
}

const insight = `<h2>Two blocks and a wall count the digits of π</h2>
<p>A small block of 1 kg stands between a wall and a heavy block. The heavy block slides in, and nothing is lost in any hit: no friction, no sound, no heat. That cannot be built, but it is a good question to ask. Count the hits against the wall and between the blocks. If the heavy block weighs 1 kg, there are 3 hits. For 100 kg there are 31, for 10,000 kg there are 314, and for 1,000,000 kg there are 3141. Each of these masses is 100 times as heavy as the one before, and each time one more digit of π appears.</p>
<p><strong>Physics and geometry.</strong> The mass of a block is how heavy it is, and its speed is how fast it goes. The physics is only this: the energy of a block is half of its mass × speed × speed, and the energy of the two blocks together is the same before and after every hit. A hit between the blocks also keeps mass × speed added up, and a hit with the wall only turns the small block round. All the rest is geometry. Take the speed of the small block times the square root of its mass, and go across. Take the speed of the big block times the square root of its mass, and go up. A block that goes left counts as negative, so at the start the small block rests, the big block goes left, and the point is at the bottom. Every state of the two blocks is a point, and its energy is half of its squared distance from the middle, so the point cannot leave its circle.</p>
<p><strong>Mirrors.</strong> A hit with the wall turns the small block round: the point is flipped from left to right, a mirror in the vertical line. A hit between the blocks keeps the energy and the sum of mass × speed, and that is a mirror in a slanted line through the middle. The slanted line goes across by the square root of the small mass and up by the square root of the big mass, so the angle α between the two mirrors has tan α = √(small mass ÷ big mass), which is 1/10 for 100 kg. For 100<sup>k</sup> kg, the square root of the mass is 10<sup>k</sup>, so tan α = 1/10<sup>k</sup>. When that is small, α is almost 1/10<sup>k</sup>, and π ÷ α is almost π · 10<sup>k</sup>: 31.4, 314.2, 3141.6 and so on. That is where the digits of π come from.</p>
<p>Two mirrors that meet at α turn a point by 2α. The hits take turns for as long as the blocks meet: after the wall the small block goes right and meets the big one, and after a hit between the blocks it goes left to the wall. So the points that the hits land on lie 2α apart, round the circle one way and the other, and they meet at the top. There the point is in the thin wedge of the angle α, where the blocks part for good and nothing can hit again. N hops of 2α fit round the circle and N + 1 do not: 2α · N &lt; 2π ≤ 2α · (N + 1), which is N &lt; π ÷ α ≤ N + 1. The last gap, at the top, is not longer than 2α. The start is a point but not a hit, so the number of hits is N = ⌈π ÷ α⌉ − 1: π ÷ α rounded up, minus 1. For 1 kg, α = π/4 and π ÷ α = 4: 3 hits. For 3 kg, α = π/6 and π ÷ α = 6: 5 hits, and the small block ends at rest. These two are the only masses that you can type for which π ÷ α is a whole number.</p>
<p><strong>Where could this picture lie?</strong> The hops in the circle are not equally long: they turn the point by 2α, then by 4α, then by 6α, and so on, going back and forth. Only the points that they land on are 2α apart, and the last gap is not longer. And α is not tan α: for 100 kg, tan α = 1/10 exactly, and α ≈ 0.0997, only almost the same. So π ÷ α ≈ 31.52 is a little more than 10π ≈ 31.42, and the count is ⌈π ÷ α⌉ − 1 = 31. The film gives every hit the same time, so that you can count them. In real time, in this ideal world, the hits crowd together in the middle and are far apart at the start and at the end. Their order and their places are the same. Nobody has proved that the digits of π go on like this for every k. A computer has checked that ⌈π ÷ α⌉ − 1, the number of hits for 100<sup>k</sup> kg, is the whole part of π · 10<sup>k</sup> for k from 0 to 400. It would fail if the k digits of π after its first k + 1 digits were all 9s, or very nearly. Nobody has proved that this never happens.</p>
<p>See how <a href="#circle" data-module="circle">the first tab of Circle</a> finds π with slices, in another way.</p>`
