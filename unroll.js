// Circle, first part: the number π. A circle that is 1 wide rolls along a number line, and one turn takes it to
// π. How far is that exactly? The straight edges of the slices are shortcuts, so together they are shorter than
// the rim. The pieces around the slices are a detour, so together they are longer. The more slices, the closer the
// two come together, and the digits that they share are certain. The picture and the film are in rolling.js.
import { marks, words, handle, clamp } from './paper.js'
import { formulaBox, put } from './lesson.js'
import { begin, touch } from './calculus.js'
import { bounds, certain, shared, doublings } from './slices.mjs'
import { hunters } from './rounds.mjs'
import { unroll as bank } from './guesses.mjs'
import { countDial, bindCount } from './pie.js'
import {
  look,
  draw,
  adopt,
  caption,
  stops,
  end,
  first,
  time,
  cutByHand,
  forget,
  places,
  count,
  most,
} from './rolling.js'

const { PI } = Math
let grip

export const start = { x: 0, who: '' }
// The number of slices that the picture shows now, and that a hand takes over when it stops the film
const sides = (s) => (s.t ? adopt(s).sides : s.sides),
  title = (s) => `${count(sides(s))} slices`,
  examples = {
    history: ['Slices', [6, 12, 96].map((sides) => ({ name: `${sides} slices`, sides, x: PI, who: '' }))],
    hunters: [
      'People who hunted for π',
      hunters.map(({ name, sides }) => ({
        name: `${name}, ${count(sides)} slices`,
        sides,
        x: PI,
        who: name,
      })),
    ],
  }

export function drawUnroll(s) {
  draw(s, grip)
}
export function openUnroll(s) {
  forget()
  begin(s, {
    example: { sides: first, x: 0, who: '' },
    examples,
    plain: title(s),
    label: 'Circle',
    still: true,
    title,
    look: () => ({
      tools: '',
      tip: 'Roll the circle',
      picture:
        'A circle that is 1 wide rolls along a number line. Its slices stand up like teeth on the line. The straight edges of the slices, laid in a row, are shorter than the rim, and the pieces around them are longer. The two numbers come closer to π when every slice is cut in two.',
      insight,
    }),
    panel: () =>
      `<div id="numbers" class="stack"></div><div class="params slim">${countDial('sides')}</div><button class="tool" id="cut">Cut every slice in two</button>`,
    bind,
    film: () => ({ name: 'Unroll it', end }),
    stops: () => stops,
    adopt,
    update,
    reveal,
    tasks,
  })
}
function bind(s) {
  // The caption keeps its height, so that the paper does not change its size when the words do.
  document.querySelector('#state').classList.toggle('steady', true)
  // While the film runs, the number of slices is the one that the picture shows.
  bindCount(s, 'sides', { value: () => sides(s), text: count })
  grip = handle(
    'Roll the circle',
    marks[0],
    (x) => touch(s, { x: clamp(0, x > PI - 0.05 ? PI : x, PI), own: true }),
    0.1,
  )
  document.querySelector('#cut').onclick = () => {
    touch(s, { sides: 2 * sides(s), own: true })
    cutByHand(s)
  }
}

// ── The panel ───────────────────────────────────────────────────────────────
// The last five rows of the table: each one has half as many slices as the next. Rows that have not come yet wait,
// empty, below.
function ladder(top) {
  const list = [top || first]
  while (list[0] > first && list[0] % 2 === 0 && list[0] / 2 >= 3) list.unshift(list[0] / 2)
  while (list.length > 5) list.shift()
  while (list.length < 5 && doublings(list.at(-1) * 2)) list.push(list.at(-1) * 2)
  return list
}
const lit = (text, same) => `<b>${text.slice(0, same.length)}</b><i>${text.slice(same.length)}</i>`
function table(top) {
  const rows = ladder(top),
    // With many digits, two numbers that start alike say nothing: the table counts the digits instead.
    long = bounds(top || first).known.length > 10,
    d = Math.min(8, places(top || first)),
    head = long
      ? '<th colspan="2">Certain decimals</th>'
      : `<th style="color: ${words[0]}">Edges</th><th style="color: ${words[2]}">Around</th>`
  return `<table class="limits near steady tight"><thead><tr><th>Slices</th>${head}</tr></thead><tbody>${rows
    .map((n) => {
      const there = top && n <= top,
        { low, high } = certain(n, d),
        same = shared(low, high),
        cells = long
          ? `<td colspan="2">${there ? bounds(n).known.length - 2 : ''}</td>`
          : `<td>${there ? lit(low, same) : ''}</td><td>${there ? lit(high, same) : ''}</td>`
      return `<tr data-n="${BigInt(n)}" class="${n === top ? 'now' : there ? '' : 'gone'}"><td><button aria-label="Choose ${count(n)} slices">${count(n)}</button></td>${cells}</tr>`
    })
    .join('')}</tbody></table>`
}
// What the page says about π: two numbers around it, or, when they are long, the digits that they share
function sentence(top) {
  if (!top) return formulaBox('π = ?', 18, 'fixed')
  const { low, high } = certain(top, places(top)),
    { known } = bounds(top)
  return places(top) <= 6
    ? formulaBox(`${low} &lt; π &lt; ${high}`, low.length + high.length + 5, 'fixed')
    : formulaBox(`π = ${known.slice(0, 40)}…`, Math.min(known.length, 40) + 5, 'fixed')
}
function update(s) {
  const f = look(s),
    last = 2 * f.hi > most
  put('#numbers', sentence(f.top) + table(f.top))
  document.querySelectorAll('#numbers [data-n]').forEach((row) => {
    row.querySelector('button').onclick = () => touch(s, { sides: Number(row.dataset.n), x: PI, own: true })
  })
  // Past the roots of this page, a cut would not find more digits.
  document.querySelector('#cut').disabled = last
  return {
    state: caption(s).replaceAll('<', '&lt;'),
    tip: s.x < PI ? 'Roll the circle' : last ? 'Choose fewer slices' : 'Cut the slices in two',
    code: unrollCode(s),
  }
}

// ── Questions ───────────────────────────────────────────────────────────────
// A guess starts from a clean sheet: the film shows the whole proof. After the question about 22/7, it shows only the
// last cut.
const reveal = (s, task) =>
    Object.assign(
      s,
      { x: 0, sides: first, who: '' },
      task.key === 'guess' ? {} : { t: time.cuts[3][0] - 0.2 },
    ),
  // The fewest slices for which something is certain: it works for them, and not for one slice less
  fewest = (n, works) => n > 3 && works(n) && !works(n - 1),
  rolled = (s) => Object.assign(s, { x: PI, own: true }),
  tasks = [
    {
      key: 'guess',
      first: true,
      says: () => 'How many times does the width of a circle fit around it?',
      chips: () => bank.guess,
    },
    {
      // The film has shown the answer. The wheel goes back to the start, so that the hand rolls it.
      start: (s) => touch(s, { x: 0, sides: first, who: '' }),
      says: () => 'Roll the circle one full turn with the orange handle. How far does its rim reach?',
      done: (s) => s.x >= PI - 0.02 && 'One turn takes the circle to π, a bit more than 3 along the line.',
      solve: () => ({ x: PI, own: true }),
    },
    {
      start: rolled,
      says: () => 'Type the fewest slices whose straight edges add up to more than 3.',
      done: (s) =>
        fewest(s.sides, (n) => bounds(n).inside > 3) &&
        `With ${s.sides} slices, the straight edges add up to ${certain(s.sides).low}. With ${s.sides - 1}, they add up to exactly 3.`,
      solve: () => ({ sides: 7, x: PI, own: true }),
    },
    {
      start: rolled,
      says: () => 'Type the fewest slices that show π is less than 3.2.',
      done: (s) =>
        fewest(s.sides, (n) => bounds(n).outside < 3.2) &&
        `With ${s.sides} slices, the pieces around add up to less than ${certain(s.sides).high}. That is less than 3.2.`,
      solve: () => ({ sides: 14, x: PI, own: true }),
    },
    {
      start: rolled,
      says: () => 'Type the fewest slices for which both numbers start with 3.14.',
      done: (s) =>
        fewest(s.sides, (n) => bounds(n).known.startsWith('3.14')) &&
        `With ${s.sides} slices, ${certain(s.sides).low} < π < ${certain(s.sides).high}. Both start with 3.14.`,
      solve: () => ({ sides: 57, x: PI, own: true }),
    },
    {
      key: 'seven',
      says: () => 'People often use 22/7 for π. Is it exactly π?',
      chips: () => bank.seven,
    },
  ]

// ── Python ──────────────────────────────────────────────────────────────────
export function unrollCode(s) {
  const how = doublings(s.sides),
    // A number as large as 2⁶² is exact only as a BigInt.
    n = BigInt(Math.max(3, s.sides))
  if (!how)
    return `from math import pi, sin, tan

# ${n} slices do not come from a triangle, a square or a hexagon that is cut in two again and again, so a
# square root is not enough. The sine and the tangent give the straight edges and the pieces around.
# They use π themselves, so this is only a check.
n = ${n}
print(n, "slices:", n * sin(pi / n), "< π <", n * tan(pi / n))`
  const [a, b] =
    how.from === 3
      ? ['Decimal(3) / 2 * Decimal(3).sqrt()', '3 * Decimal(3).sqrt()']
      : ['Decimal(8).sqrt()', 'Decimal(4)']
  return `from decimal import Decimal, getcontext

getcontext().prec = 80   # 80 digits are plenty

# A circle that is 1 wide. These are the straight edges inside and the pieces around ${how.from} slices.
inside, outside, n = ${a}, ${b}, ${how.from}

while n < ${n}:
    # Cut every slice in two. All it takes is a fraction and a square root.
    outside = 2 * inside * outside / (inside + outside)
    inside = (inside * outside).sqrt()
    n = 2 * n

# The last digits of a long calculation are not exact, so only 40 are kept.
inside, outside = round(inside, 40), round(outside, 40)
print(n, "slices")
print("inside: ", inside)
print("outside:", outside)

# The digits that both numbers share are certain.
low, high = str(inside), str(outside)
same = 0
while same < len(low) and low[same] == high[same]:
    same += 1
print("Certain digits:", low[:same].rstrip("."))`
}

const insight = `<h2>What π is</h2><p>Roll a circle that is 1 wide along a line. After one turn, its rim lies flat, and it is <strong>π</strong> long. So π is the <strong>way around</strong> (the circumference <span class="math">C</span>) of a circle that is 1 wide. For a circle of any width d, it is <span class="math">C = π · d</span>, and the next part shows why. π is a bit more than 3, but how much more? A ruler is straight, so it cannot follow the rim. So the circle is cut into slices (sectors, in school books), and every slice has two lengths that a ruler can measure.</p><p>The <strong>straight edge</strong> of a slice runs from one corner of its rim to the other. A straight line is the shortest way between two places, so the edge is shorter than the piece of rim, and all the edges together are shorter than π. The <strong>piece around</strong> is the bottom of the triangle that touches the circle. The slice fits inside that triangle, so its area is smaller. The area of both is <span class="math">½ · bottom · r</span>, where <span class="math">r</span> is the radius, the height of both, and the bottom of the slice is its piece of rim. So the piece of rim is shorter than the piece around. All the pieces around together are longer than π. That is why π lies between the two numbers.</p><p>Cut every slice in two, and both numbers move toward each other. Every cut makes the gap between them about four times smaller, and π stays about one third of the way from the inside number to the outside one. The digits that both numbers share are certain: with 96 slices the numbers are 3.1410 and 3.1428, so π starts with 3.14. The upper numbers are rounded up and the lower ones down, so every line stays true.</p><p>Archimedes did exactly this, from a hexagon to 96 slices. Liu Hui, Zu Chongzhi, al-Kashi and Ludolph van Ceulen went on with more and more slices. A picture cannot show more than about 96 of them, but the numbers can go on, and the box with the close-up says how much it zooms in.</p><p><strong>Where does the computer get π from?</strong> Not from π. For 6, 12, 24, 48, 96 slices and every cut after that, each number on this page comes from one fraction and one square root. If the inside is <span class="math">a</span> and the outside is <span class="math">b</span>, then after a cut the outside is <span class="math">2ab ÷ (a + b)</span> and the inside is <span class="math">√(a · outside)</span>. For 3, 4, 8, 16 … slices, it starts from a triangle or a square instead. For another number of slices, such as 7, square roots are not enough, and the page uses the sine and the tangent. Those numbers use π themselves, so for them the page only checks π and does not find it.</p><p>With more and more slices, both numbers come as close to π as you like, and no cut is the last one. That idea is a <strong>limit</strong>, and the lesson Limits is about it. The next two parts of this lesson use π: for the way around a circle of any size, and for its area.</p>`
