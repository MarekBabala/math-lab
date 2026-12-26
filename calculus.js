// What the parts of the Calculus lesson and the Limits lesson share: one function that people type
// or pick, its constants, the two ends of an area, the film, and the pens for curves and areas.
import {
  ink,
  gray,
  marks,
  words,
  tints,
  purple,
  clamp,
  ease,
  calm,
  ctx,
  W,
  H,
  view,
  margins,
  move,
  halt,
  repaint,
  at,
  path,
  line,
  arrow,
  shape,
  disc,
  cover,
  fillTrack,
  narrow,
  text,
  tag,
  tagWidth,
  handle,
} from './paper.js'
import { $, show, safe, icon, shell, ask, put, showCode } from './lesson.js'
import {
  Mistake,
  constants,
  most,
  read,
  compile,
  settle,
  derive,
  integrate,
  polynomial,
  python,
  hasX,
  number,
  reckon,
  superscript,
} from './functions.mjs'
import { area, poles, slopeAt, trace } from './numeric.mjs'
import { smooth, sliders, trouble, tables } from './samples.mjs'

const { abs, sign, max, min, log10, PI } = Math,
  real = Number.isFinite

export const start = {
  // The function, its constants, the ends of the area and the point of the slope
  text: 'x²',
  a: 1,
  b: 1,
  c: 1,
  k: 1,
  from: 0,
  to: 2,
  x0: 1,
  // As long as nobody has changed the function or the ends, every part shows its own example.
  own: false,
  // The second of the film. At 0, everything is as the visitor has set it.
  t: 0,
  // Slope
  h: 1,
  both: false,
  guess: false,
  trail: false,
  // Sums, of a function or of a table
  rule: 'left',
  n: 4,
  table: '',
  slopes: false,
  points: Object.fromEntries(Object.entries(tables).map(([name, { points }]) => [name, points])),
  // Area so far
  x: 1.2,
  family: false,
  // Calculator
  key: 'slope',
  step: 0.001,
}

// ── The function ────────────────────────────────────────────────────────────
const last = {}
let // While a new function replaces an old one: the old one, and how much of the new one is there.
  // People type fast, so the old one can still be on its way itself. `layers` counts how often.
  old = [],
  share = 1,
  layers = 0,
  changes = 0,
  // How much of the curve is drawn yet
  grown = 1

// Everything about the function in the state. `tree` still has the letters of the constants, and
// `own` has their numbers. The key of a second function is g.
export function known(s, key = 'text') {
  const id = [s[key], ...constants.map((name) => s[name])].join('|')
  if (last[key]?.id === id) return last[key]
  const { tree, used } = read(s[key]),
    own = settle(tree, Object.fromEntries(used.map((name) => [name, s[name]])))
  return (last[key] = { id, tree, used, own, f: compile(own), slope: compile(derive(own)) })
}
// All curves of the open part. Most of them have only f, and a part without a function has none.
const curves = (s) => (tab.plain ? [] : [known(s).f, ...(tab.more?.(s) ?? [])])
// The function to draw and to measure, or another one of the curves. A new one grows out of the old
// one.
export function now(s, i = 0) {
  const f = i ? curves(s)[i] : known(s).f
  if (share === 1) return f
  const [before, p] = [old[i], ease(share, 0, 1)]
  return (x) => {
    const [u, v] = [before(x), f(x)]
    return real(u) ? u + (v - u) * p : v
  }
}
export const settled = () => share === 1
// One picture asks for the same long calculation many times. This is a name for everything that it
// depends on, so that its result can be kept, but never for too long.
export const stamp = (s) => [known(s).id, s.from, s.to, share, changes].join('|')
// The slope at x: a number, or the reason why there is none
export function slopeOf(s, x) {
  const found = slopeAt(now(s), x)
  if (found.kind !== 'smooth' || share < 1) return found
  // The formula has more digits.
  const exact = known(s).slope(x)
  return abs(exact - found.slope) < 1e-3 * (1 + abs(exact)) ? { ...found, slope: exact } : found
}

// The area between the two ends: the best number that this page can find, the same as a text if it
// is a fraction or a part of π, and a formula F if there is one. Or the `gaps` or `poles` that
// leave no number at all.
let areas = {}
export function areaOf(s) {
  const id = stamp(s)
  if (areas[id]) return areas[id]
  if (Object.keys(areas).length > 40) areas = {}
  const best = area(now(s), s.from, s.to)
  return (areas[id] = 'value' in best && share === 1 ? { ...best, ...exactArea(s, best.value) } : best)
}
function exactArea(s, sum) {
  const { own } = known(s),
    fraction = fractionOf(polynomial(own), s.from, s.to),
    F = antiderivative(s, sum),
    [low, high] = F?.ends ?? [NaN, NaN],
    value = fraction
      ? fraction.v
      : // The formula has more digits, unless it takes one large number away from another one.
        max(abs(low), abs(high)) < 100 * abs(high - low)
        ? high - low
        : sum,
    name = nice(value)
  return {
    value,
    F,
    text: fraction?.q < 1e4 ? signed(fraction.p + '/' + fraction.q) : name.includes('π') ? name : '',
  }
}
// The exact area as a text. A number that is only close gets a sign for it.
export const areaText = ({ value, text }) =>
  real(value) ? text || (equals([value]) === '=' ? '' : '≈ ') + small(value) : '—'
// What lies below the x-axis counts as negative. Then people call the result a net area.
export function areaName(s) {
  const [low, high] = heights(now(s), s.from, s.to)
  return low < -1e-6 * (high - low) ? 'net area' : 'area'
}
const signed = (n) => String(n).replace('-', '−')
// The area under a polynomial. The powers and the ends have to be fractions.
function fractionOf(powers, from, to) {
  const ends = [from, to].map((x) => number(Math.round(x * 1000), 1000))
  if (!powers || ends.some(({ v }, i) => abs(v - [from, to][i]) > 1e-12)) return null
  const all = powers.reduce((all, power, i) => {
    const [low, high] = ends.map((x) =>
        Array.from({ length: i + 1 }).reduce((n) => reckon(n, x, '*'), power),
      ),
      part = reckon(high, reckon(low, number(-1), '*'), '+')
    return reckon(all, reckon(part, number(i + 1), '/'), '+')
  }, number(0))
  return Number.isInteger(all.v) || all.q ? all : null
}
// A formula F whose slope is f, but only if it gives the right area here. With a, b, c and k in it,
// it is nicer. But some formulas do not work for every number, such as 1/k for k = 0.
function antiderivative(s, sum) {
  const all = known(s)
  all.formulas ??= [all.tree, ...(all.used.length ? [all.own] : [])].map((tree) => integrate(tree))
  for (const tree of all.formulas) {
    if (!tree) continue
    const f = compile(tree, Object.fromEntries(all.used.map((name) => [name, s[name]]))),
      // Where F has no value itself, such as x·ln(x) at 0, the closest place next to it will do.
      F = (x) => [0, 1, -1].map((way) => f(x + way * max(4e-16 * abs(x), 1e-150))).find(real) ?? NaN,
      ends = [s.from, s.to].map(F)
    if (abs(ends[1] - ends[0] - sum) < 1e-7 * (1 + abs(sum))) return { tree, F, ends }
  }
  return null
}
export const formula = (s) => areaOf(s).F
// Why there is no number for the area
export function problem(s, { gaps, poles } = areaOf(s)) {
  const all = (list) => list.slice(0, 2).join(' and ') + (list.length > 2 ? ' and in other places' : '')
  if (gaps)
    return `No area here: f has no value ${all(gaps.map((gap) => 'from ' + gap.map((x) => nice(x, 2)).join(' to ')))}.`
  return poles && `No area here: f shoots up or down without end at x = ${all(poles.map((x) => nice(x)))}.`
}

// ── Numbers for people ──────────────────────────────────────────────────────
// π/2 instead of 1.5708
export function nice(n, digits = 4) {
  for (const bottom of [1, 2, 3, 4, 6]) {
    const top = Math.round((n / PI) * bottom)
    if (top && abs(top) < 100 && abs((n / PI) * bottom - top) < 1e-9)
      return signed(
        (abs(top) === 1 ? String(top).replace('1', '') : top) + 'π' + (bottom > 1 ? '/' + bottom : ''),
      )
  }
  return small(n, digits)
}
// Very small and very large numbers with a power of ten: 2.6·10⁻⁹. Below `least`, a number is only
// what rounding has left of 0.
export function small(n, digits = 4, least = 1e-12) {
  if (!extreme(n, digits, least)) return show(n, digits)
  const [head, power] = n.toExponential(kept(n, digits)).split('e')
  return (
    (abs(+head) === 1 ? signed(head[0] === '-' ? '-' : '') : signed(+head) + '·') + '10' + superscript(+power)
  )
}
// (JavaScript writes 0.00000099 as 9.9e-7.)
const extreme = (n, digits, least = 1e-12) =>
    real(n) && n !== 0 && abs(n) >= least && (abs(n) < max(10 ** -digits, 1e-6) || abs(n) >= 1e7),
  // How many digits stand behind the point: as many as the number has without its power, or one
  kept = (n, digits) => (abs(n) < 1 ? max(1, digits + Math.floor(log10(abs(n)))) : 1)
// The sign in front of a result: = only if no number in the calculation has been rounded. Every
// number comes with its digits.
export const equals = (...numbers) =>
  numbers.every(([n, digits = 4]) => {
    const written = extreme(n, digits) ? +n.toExponential(kept(n, digits)) : +n.toFixed(digits)
    return !(abs(n - written) > 1e-11 * abs(n) + 1e-14)
  })
    ? '='
    : '≈'
// An integral as in a book, with its two ends above and below the sign. `inside` is f(x) dx.
export const integral = (from, to, inside) =>
  `<span class="integral" role="math" aria-label="Integral from ${from} to ${to} of ${inside}"><span>∫</span><span><sup>${to}</sup><sub>${from}</sub></span> ${inside}</span>`
// The same in a division, where even the smallest numbers mean something
export const tiny = (n, digits) => small(n, digits, 0)
// Seven digits are enough to see how a number settles. A narrow table has room for fewer `places`
// behind the point.
function sevenDigits(n, places) {
  if (abs(n) === Infinity) return n > 0 ? '> 10³⁰⁸' : '< −10³⁰⁸'
  if (!real(n)) return '—'
  if ((n && abs(n) < 1e-6) || abs(n) >= 1e9) return tiny(n, 7)
  return signed(+(+n.toPrecision(7)).toFixed(places))
}
// The digits that are already right stand out.
export function settling(n, goal, places = 8) {
  const all = sevenDigits(n, places)
  if (!real(goal) || !real(n)) return `<b>${all}</b>`
  const right = sevenDigits(goal, places),
    exact = right.padEnd(9, right.includes('.') ? '0' : '.0000000')
  let same = 0
  while (same < all.length && all[same] === exact[same]) same++
  // A minus alone is no digit.
  if (all.slice(0, same) === '−') same = 0
  // A number that is only close, such as 1.99 for 2, has no right digit.
  return `<b>${all.slice(0, same)}</b><i>${all.slice(same)}</i>`
}
// A number inside a longer formula
export const inside = (n, digits, write = show) => (n < 0 ? `(${write(n, digits)})` : write(n, digits))

// ── The panel ───────────────────────────────────────────────────────────────
let tab,
  goal = null,
  later,
  // What is wrong with the text in a field
  faults = {},
  // What people have heard who listen to the page
  told = '',
  quiet

const options = (list, group) =>
  list.map(({ name }, i) => `<option value="${group} ${i}">${safe(name)}</option>`).join('')
// Every lesson can bring its own examples.
const functions = {
    smooth: ['Functions', smooth],
    sliders: ['With sliders', sliders],
    trouble: ['With a problem', trouble],
  },
  examples = () => tab.examples ?? functions
// The field for a function
export const typed = (id, name) => `<label for="${id}">${name}(x) =</label>
  <input id="${id}" aria-describedby="oops" autocomplete="off" autocapitalize="off" spellcheck="false">`
// Instead of a function, a part can have a name in the first row, for a table or a ball, or a field of its own.
const topRow = (withTables, table, second = '', label = 'Table', first) => `<div class="function">${
  first ?? (table ? `<span>${label}</span><b id="name">${table}</b>` : typed('fx', 'f'))
}
  <span class="tool sq select-wrap" title="Examples">${icon('down')}<select id="examples" aria-label="Examples"><option value="" hidden>Examples</option>
  ${Object.entries(examples())
    .map(([group, [label, list]]) => `<optgroup label="${label}">${options(list, group)}</optgroup>`)
    .join('')}
  ${
    withTables
      ? `<optgroup label="Tables">${Object.entries(tables)
          .map(([id, { name }]) => `<option value="table ${id}">${name}</option>`)
          .join('')}</optgroup>`
      : ''
  }</select></span></div>${second}
  <p class="note warn oops" id="oops" role="status" hidden></p><p class="unseen" id="told" role="status"></p><div class="constants" id="constants" hidden></div>`
// A small field for a number. π/2 is fine, too.
export const field = (id, label) =>
  `<label class="field"><span>${label}</span><input id="${id}" autocomplete="off" autocapitalize="off" spellcheck="false" aria-describedby="oops"></label>`
// A slider whose number can be typed as well
export const dial = (id, label, low, high, step, mark) =>
  `<div class="param"${mark === undefined ? '' : ` style="--t:${words[mark]};--mark:${marks[mark]}"`}><label for="${id}">${label}</label>
  <input class="amount" id="${id}-text" aria-label="${label}, typed" autocomplete="off" spellcheck="false" aria-describedby="oops"><input type="range" id="${id}" min="${low}" max="${high}" step="${step}"></div>`
// A part that can say where its steps end has a second button, as in the Equations lesson.
const filmRow = (
  steps,
) => `<div class="film"><div class="timeline"><button class="rewind" id="rewind" aria-label="Back to the start" title="Back to the start">${'%reset'}</button><input id="progress" type="range" min="0" max="1000" value="0" aria-label="Progress of the film"></div>
  ${steps ? '<div class="pair"><button class="tool" id="one">One step</button>' : ''}<button class="primary play" id="play">${'%play'}${'%pause'}<span></span></button>${steps ? '</div>' : ''}</div>`

// Open a part of the lesson. `part` has the look of the lesson, what `update` writes, the
// `film` with its name and length, and the questions. A `check` can refuse a text before it is read.
export function begin(s, part) {
  tab = part
  goal = null
  share = 1
  faults = {}
  s.t = 0
  asked = null
  trail = -1
  before = ''
  made = false
  heard.clear()
  later = clearTimeout(later)
  quiet = clearTimeout(quiet)
  if (!s.own) Object.assign(s, part.example)
  // What somebody has typed stays, but in the letter of this part: t for the time of a car, x for all the others.
  const [other, letter] = part.letter ? ['x', part.letter] : ['t', 'x']
  if (s.text) s.text = s.text.replace(new RegExp(`(?<![a-z])${other}(?![a-z])`, 'g'), letter)
  shell({
    ...part.look(s),
    panel:
      topRow(part.tables, part.plain, part.second, part.label, part.row) +
      part.panel(s) +
      filmRow(!!part.stops).replace(/%(\w+)/g, (_, name) => icon(name)),
    actions: `<span class="chips" id="chips" role="group" aria-label="Answers" hidden></span><button class="tool" id="another">Another question</button><button class="tool" id="show-me"></button>`,
  })
  bindFunction(s)
  $('#play').onclick = () => {
    if (goal !== null) return rest(s, s.t)
    if (s.t === tab.film(s).end) s.t = 0
    play(s)
  }
  if (part.stops)
    $('#one').onclick = () => {
      const { end } = tab.film(s),
        next = tab.stops(s).find((stop) => stop > s.t + 1e-6) ?? end
      // A second click finishes the step that is running. A film that plays stops at its next stop.
      if (goal === next) return rest(s, goal)
      if (s.t < end) play(s, next)
    }
  $('#rewind').onclick = () => rest(s, 0)
  $('#progress').oninput = (e) => rest(s, (e.target.value / 1000) * tab.film(s).end)
  $('#another').onclick = () => {
    if (tab.fresh) {
      stop(s, 0)
      Object.assign(s, tab.fresh)
      // Without a new question about this function, the next example has one.
      const next = !ahead(() => unheard(s)).length && nextExample(s)
      if (next) return choose(s, next)
    }
    // Every other question may need what the film is about to show. Then the film goes to its end at once.
    if (!ahead(() => tab.tasks.some(fits(s)))) stop(s, tab.film(s).end)
    ahead(() => another(s))
    // The end of a film can answer a question before anybody has read it.
    if (s.t && ahead(() => solved(s, asked))) rest(s, 0)
    else update(s)
  }
  $('#show-me').onclick = () => {
    const { chips, solve } = ahead(() => question(s))
    if (chips && ahead(() => chosen(s))) return $('#another').onclick()
    if (chips)
      return pick(
        s,
        ahead(() => chips(s)).findIndex(([, , right]) => right),
      )
    const change = ahead(() => solve(s))
    s.t = 0
    replace(s, change)
    if ('t' in change) rest(s, tab.film(s).end)
  }
  $('#chips').onclick = (e) => {
    const chip = e.target.closest('button')
    if (chip) pick(s, +chip.dataset.i)
  }
  part.bind(s)
  // A part that is `still` has no curve that could grow.
  grown = calm.matches || part.still ? 1 : 0
  addEventListener('resize', fitTexts)
  document.fonts?.load(fieldFont).then(fitTexts)
  // Nobody has changed anything yet, so there is nothing to tell.
  told = null
  update(s)
  if (!grown)
    move((ms) => {
      grown = min(1, grown + ms / 800)
      repaint()
      return grown === 1
    })
}
// A question stays until somebody asks for another one, or until it makes no sense any more.
let asked,
  heard = new Set(),
  // The answer that somebody has chosen, and the question that it belongs to
  picked = {},
  // The example that the questions are about, and its functions when somebody last asked
  trail = -1,
  before = '',
  // A function that somebody has typed belongs to no example, not even if an example looks the same.
  made = false
const fits =
  (s) =>
  ({ when }) =>
    !when || when(s)
const solved = (s, task) => (task.chips ? task === asked && !!chosen(s) : task.done(s))
function question(s) {
  if (!asked || (!fits(s)(asked) && !solved(s, asked))) another(s, urgent(s))
  return asked
}
// A question that goes `first` is about a special kind of function, such as one with a corner.
const urgent = (s) => tab.tasks.filter(fits(s)).find((task) => task.first && !solved(s, task))
// The next question that makes sense now. Most of all, it should not be solved yet.
function another(s, special) {
  follow(s)
  const i = tab.tasks.indexOf(asked),
    list = [...tab.tasks.slice(i + 1), ...tab.tasks.slice(0, i + 1)].filter(fits(s))
  // If no question makes sense now, the old one stays, with its answer.
  if (asked && !special && !list.length) return
  picked = {}
  asked = special ?? unheard(s)[0] ?? list.find((task) => !solved(s, task)) ?? list[0] ?? tab.tasks[0]
  heard.add(asked)
  asked.start?.(s)
  // A question that puts the picture back at the beginning of its film takes the place of a film that still runs.
  if (goal !== null && !s.t) stop(s, 0)
}
// The questions after this one that nobody has heard yet. Where every question starts `fresh`,
// they lead from one example to the next one.
const unheard = (s) =>
  tab.fresh
    ? tab.tasks
        .slice(tab.tasks.indexOf(asked) + 1)
        .filter((task) => fits(s)(task) && !heard.has(task) && !solved(s, task))
    : []
const listed = () => Object.values(examples()).flatMap(([, list]) => list),
  parts = ['text', 'g', 'rule', 'way', 'place']
function nextExample(s) {
  const list = listed()
  follow(s)
  // Nobody wants to lose a function that they have typed.
  if (trail < 0) return null
  // After the last example, everything starts again.
  if (trail === list.length - 1) heard.clear()
  return list[(trail + 1) % list.length]
}
// Which example are the questions about? A function that answers a question still belongs to the
// example of that question.
function follow(s) {
  if (made) return (trail = -1)
  const now = parts.map((key) => s[key]).join('|'),
    open = listed().findIndex((example) => parts.every((key) => !(key in example) || example[key] === s[key]))
  if (open >= 0 || (now !== before && !(asked && solved(s, asked)))) trail = open
  before = now
}

// Some questions have a few answers to choose from. Every one of them knows what to say about it.
const about = (s) => [s.text, s.g, asked.says(s), ...(asked.chips(s) ?? []).map(([label]) => label)].join('|')
const chosen = (s) => (asked?.chips && picked.about === about(s) ? asked.chips(s)[picked.i] : null)
// Has somebody chosen an answer, and which one (its place in the list, or −1)? Is there a question with answers that
// still waits for one? With these, a panel can keep back what would give the answer away, and a drawing can show
// the shape that an answer stands for.
export const choice = (s) => (ahead(() => chosen(s)) ? picked.i : -1),
  guessed = (s) => choice(s) >= 0,
  guessing = (s) => !!ahead(() => question(s)).chips && !guessed(s)
function pick(s, i) {
  const first = !ahead(() => chosen(s))
  picked = { about: ahead(() => about(s)), i }
  // A later answer can need the film to run back to where the answers are checked. Without movement, it stays.
  const back = first || calm.matches ? null : (tab.again?.(s) ?? null)
  if (back !== null) return play(s, tab.film(s).end, back)
  if (!first || playing()) return update(s)
  // The film shows why, and a part can start it from a clean sheet.
  stop(s, 0)
  tab.reveal?.(s, asked)
  play(s)
}
function writeQuestion(s) {
  const { says, done, chips } = ahead(() => question(s)),
    list = ahead(() => chips?.(s)) ?? [],
    [, why, right] = ahead(() => chosen(s)) ?? [],
    told = right || (why && s.t === tab.film(s).end)
  $('#chips').hidden = !chips
  $('#another').hidden = !!chips
  put('#chips', list.map(([label], i) => `<button class="tool" data-i="${i}">${label}</button>`).join(''))
  $('#chips')
    .querySelectorAll('button')
    .forEach((chip, i) => {
      chip.setAttribute('aria-pressed', !!why && i === picked.i)
      chip.classList.toggle('right', !!told && !!list[i][2])
    })
  put('#show-me', why ? 'Next' + icon('next') : 'Show me')
  $('#content .mission').classList.toggle('told', !!why)
  // A calculation stays on one line.
  const say = why?.replace(/ ([+−·÷=]) /g, '\u00a0$1\u00a0') ?? ahead(() => says(s))
  if (chips) return ask(say, right && say, why ? (right ? 'You got it!' : 'Not quite') : 'Guess first')
  const answer = ahead(() => done(s))
  ask(say, settled() && answer)
}
// Questions look at the new function, even while the old one is still turning into it.
function ahead(work) {
  const before = share
  share = 1
  const result = work()
  share = before
  return result
}
// For every part that needs an area
export const rescue = {
  first: true,
  when: (s) => !!problem(s),
  says: () => 'This area does not exist. Can you move the ends so that it does?',
  done: (s) => !problem(s) && 'Now there is an area between the two ends.',
  solve: (s) => {
    const { gaps = [], poles = [] } = areaOf(s),
      { f } = known(s),
      bad = [...gaps, ...poles.map((x) => [x, x])],
      wide = max(1, Math.ceil(s.to - s.from)),
      // The parts between the bad places, a bit away from them. The widest one comes first.
      free = [...bad, null]
        .map((next, i) => [
          i ? Math.ceil(10 * bad[i - 1][1] + 2) / 10 : s.from,
          next ? Math.floor(10 * next[0] - 2) / 10 : s.to,
        ])
        .sort(([a, b], [c, d]) => d - c - (b - a)),
      // If none of them is any good, look farther to the right and to the left.
      apart = [1, -1, 2, -2, 3, -3].map((k) => [s.from, s.to].map((x) => +(x + k * wide).toFixed(1))),
      found = [...free, ...apart].find(([a, b]) => b - a > 0.25 && 'value' in area(f, a, b))
    return found ? { from: found[0], to: found[1], own: true } : { text: 'x²', from: 0, to: 2, own: true }
  },
}

function bindFunction(s) {
  $('#examples').onchange = (e) => {
    const [group, i] = e.target.value.split(' ')
    faults = {}
    if (group === 'table') return tab.table(s, i)
    const { name, ...values } = examples()[group][1][i]
    // A table makes room for the function.
    if (tab.leave) {
      Object.assign(s, values, { own: true })
      return tab.leave(s)
    }
    choose(s, values)
  }
  if (tab.plain) return
  for (const [id, key] of texts()) {
    const input = $('#' + id)
    input.oninput = () => {
      delete faults[id]
      later = clearTimeout(later)
      try {
        // A part can keep letters for itself, such as a, b, c and d in Functions.
        const refusal = tab.check?.(input.value)
        if (refusal) throw new Mistake(refusal)
        const letters = lettersOf({ ...s, [key]: input.value })
        if (letters.length > most)
          throw new Mistake(
            `Both functions together can have up to three letters, not ${letters.join(', ')}.`,
          )
      } catch (e) {
        if (!(e instanceof Mistake)) throw e
        faults[id] = e.message
        return update(s)
      }
      if (input.value === s[key]) update(s)
      else {
        made = true
        replace(s, { [key]: input.value, own: true, table: '' })
        // The question that stands is about the new function now.
        asked?.start?.(s)
      }
    }
    input.onblur = () => {
      if (!input.isConnected) return
      if (!faults[id]) s[key] = tidy(s[key])
      update(s)
    }
    input.onkeydown = (e) => {
      if (e.key !== 'Enter') return
      if (faults[id]) return complain(faults[id], id)
      // Otherwise the button would feel the same key.
      e.preventDefault()
      $('#play').focus()
    }
  }
}
// The fields for functions, and where the state keeps them. `pair` tells if g is part of the
// calculation at this moment.
const texts = () => [['fx', 'text'], ...(tab.pair ? [['gx', 'g']] : [])],
  // The constants that need a slider
  lettersOf = (s) => {
    const used = [known(s), ...(tab.pair?.(s) ? [known(s, 'g')] : [])].flatMap(({ used }) => used)
    return constants.filter((name) => used.includes(name))
  }
// Another example is a good moment for another question.
function choose(s, { name, ...values }) {
  made = false
  s.table = ''
  const before = asked,
    done = ahead(() => solved(s, before))
  replace(s, { ...tab.pick?.(values), ...values, own: true })
  const special = ahead(() => urgent(s))
  if (asked !== before || (!special && ahead(() => fits(s)(before) && !done))) return
  ahead(() => another(s, special))
  update(s)
}
// The same with nicer signs: x² for x^2. If that is not the same, the text stays as it is.
export function tidy(text) {
  const nicer = text
      .trim()
      .replaceAll('**', '^')
      .replace(/\^ ?([2-9])(?![\d.^/])/g, (_, power) => superscript(power))
      .replace(/[-–]/g, '−')
      .replace(/\*/g, '·'),
    [a, b] = [text, nicer].map((text) => {
      try {
        return JSON.stringify(read(text).tree)
      } catch (e) {
        if (!(e instanceof Mistake)) throw e
        return ''
      }
    })
  return a === b ? nicer : text
}
// Is this example open, with all its numbers?
const isOpen = (s, { name, ...values }) => Object.entries(values).every(([key, value]) => s[key] === value)

// Somebody chooses something else. What was wrong with a field does not matter any more.
export function turn(s, change) {
  faults = {}
  replace(s, change)
}
// Put another function in place of this one. The curve and all numbers move over to it.
function replace(s, change) {
  const before = curves(s),
    shown = before.map((_, i) => now(s, i))
  halt()
  adopt(s, change)
  Object.assign(s, change)
  grown = 1
  changes++
  if (curves(s).some((f, i) => f !== before[i]) && !calm.matches) {
    // The curve on the screen can still be on its way. After a few times, that is too much work.
    layers = share < 1 && layers < 6 ? layers + 1 : 0
    old = layers ? shown : before
    share = 0
    move((ms) => {
      share = min(1, share + ms / 600)
      update(s)
      return share === 1
    })
  } else share = 1
  update(s)
}
// A hand changes something: the film stops, and what it has changed stays as it is.
export function touch(s, change) {
  halt()
  share = grown = 1
  adopt(s)
  Object.assign(s, change)
  update(s)
}
function adopt(s, change) {
  if (s.t) Object.assign(s, tab.adopt?.(s, change))
  goal = null
  s.t = 0
}
function play(s, until = tab.film(s).end, back = s.t) {
  share = grown = 1
  if (calm.matches) return rest(s, until)
  goal = until
  const from = s.t
  let gone = 0
  move((ms) => {
    // A film that has to go back runs back to `back` in a moment, and then plays on from there.
    // The first picture can come after 0 milliseconds, so a film at its end is not over while it still has to go back.
    const returning = back < from && gone < 900
    if (returning) s.t = from + (back - from) * ease((gone += ms), 0, 900)
    else s.t = min(goal, s.t + ms / 1000)
    const done = !returning && s.t === goal
    if (done) goal = null
    update(s)
    return done
  })
  update(s)
}
// While a film is running, everything moves smoothly. When it stops, people read the numbers. So
// they have to belong to the place that is written there.
export const playing = () => goal !== null
function rest(s, t) {
  stop(s, t)
  update(s)
}
function stop(s, t) {
  halt()
  goal = null
  share = grown = 1
  s.t = t
}

// A layer that people switch on and off. What the film has changed is taken over before that.
export const bindLayer = (s, id) => ($('#' + id).onchange = (e) => touch(s, { [id]: e.target.checked }))

// The number that somebody types. Calculators write 0.001 as 1E−3. A part of a lesson can allow
// numbers that are farther out than 1000.
function numberOf(text, most = 1000) {
  const plain = text.trim().replace(/[−–]/g, '-'),
    // 10,000 is ten thousand, as this page writes it, but 2,5 is two and a half.
    thousands = /^[-+]?[1-9]\d{0,2}(,\d{3})+$/.test(plain),
    whole = plain.replaceAll(',', ''),
    typed = thousands && (abs(whole) <= most || abs(whole) >= 1e6) ? whole : plain.replace(',', '.')
  let n = +typed
  if (!/^[-+]?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?$/i.test(typed)) {
    // What the reader says about an open bracket helps here as well, but nothing about functions.
    const strange = /[a-z]/i.test(typed.replace(/pi|sqrt|exp|arc|sin|cos|tan|ln|log|e/gi, ''))
    if (strange || !/[\dπie]/i.test(typed)) throw new Mistake('Type a number here, such as 2 or π/2.')
    n = compile(read(typed).tree)(0)
  }
  if (!real(n)) throw new Mistake('That is not a number.')
  if (abs(n) > most)
    throw new Mistake(`That is too far out. Stay between −${small(most)} and ${small(most)}.`)
  return n
}
// Read a field while people type. `use` can refuse a number with a reason.
export function bindField(s, id, value, use, { most, read = (text) => numberOf(text, most) } = {}) {
  const input = $('#' + id)
  input.oninput = () => {
    delete faults[id]
    later = clearTimeout(later)
    try {
      const n = read(input.value),
        refusal = use(n)
      if (refusal) faults[id] = refusal
    } catch (e) {
      if (!(e instanceof Mistake)) throw e
      faults[id] = e.message
    }
    update(s)
  }
  input.onblur = () => {
    // Leaving the lesson with a field open takes the field away first, and then the blur arrives.
    if (!input.isConnected) return
    // A number that does not work goes back to the last good one.
    delete faults[id]
    update(s)
  }
  input.onkeydown = (e) => {
    if (e.key !== 'Enter') return
    if (faults[id]) return complain(faults[id], id)
    // The next number can follow at once. On a touch screen, the keyboard has to go away.
    if (matchMedia('(pointer: coarse)').matches) return input.blur()
    input.value = input.show()
    input.select()
  }
  input.show = value
}
// A dial has a slider and a field. Its slider can have its own scale.
export function bindDial(
  s,
  id,
  value,
  use,
  { scale = (n) => n, back = (n) => n, text = show, most, read } = {},
) {
  bindField(s, id + '-text', () => text(value()), use, { most, read })
  const input = $('#' + id)
  input.oninput = () => use(back(+input.value))
  input.place = () => scale(value())
}
// Both ends of the area
export function bindEnds(s) {
  for (const [id, other, refusal] of [
    ['from', 'to', 'The start has to be smaller than the end.'],
    ['to', 'from', 'The end has to be larger than the start.'],
  ])
    bindField(
      s,
      id,
      () => nice(s[id]),
      (n) => {
        if (id === 'from' ? n >= s.to : n <= s.from) return refusal
        if (abs(n - s[other]) < 0.05) return 'Leave some room between the start and the end.'
        touch(s, { [id]: n, own: true })
      },
    )
}
// Where a hand puts an end of the area: at a tenth, and for waves at a part of π.
export function snapped(s, x) {
  const wave = (Math.round((x / PI) * 4) * PI) / 4
  return /sin|cos|tan/.test(s.text) && abs(wave - x) < 0.06 ? wave : +x.toFixed(1)
}
// The nearest place for an end of the area next to the other end
export const nextTo = (x, way) => +(x + way * 0.1).toFixed(4)
// Handles for both ends of an area. For waves, they snap to parts of π.
export function endGrips(s) {
  return [
    handle(
      'Start of the area',
      marks[0],
      (x) => touch(s, { from: min(snapped(s, x), nextTo(s.to, -1)), own: true }),
      0.1,
    ),
    handle(
      'End of the area',
      marks[0],
      (x) => touch(s, { to: max(snapped(s, x), nextTo(s.from, 1)), own: true }),
      0.1,
    ),
  ]
}

function writeFunction(s) {
  const used = lettersOf(s),
    row = $('#constants')
  for (const [id, key] of texts())
    if (document.activeElement !== $('#' + id) && !faults[id]) $('#' + id).value = s[key]
  if (row.dataset.used !== used.join('')) {
    row.dataset.used = used.join('')
    row.hidden = !used.length
    row.innerHTML = used
      .map(
        (name) =>
          `<div class="param"><label for="k-${name}">${name}</label><output id="k-${name}-val" for="k-${name}" aria-live="off"></output><input type="range" id="k-${name}" min="-5" max="5" step="0.1"></div>`,
      )
      .join('')
    for (const name of used) $('#k-' + name).oninput = (e) => touch(s, { [name]: +e.target.value, own: true })
  }
  for (const name of used) {
    const input = $('#k-' + name)
    input.value = s[name]
    input.setAttribute('aria-valuetext', show(s[name]))
    $('#k-' + name + '-val').textContent = show(s[name])
    fillTrack(input)
  }
}
// A long function gets smaller letters, so that people can read all of it. The font can arrive
// after the page, and with another font every text has another width.
const fieldFont = '780 18px Manrope'
function fitText(input) {
  const now = [input.value, input.clientWidth, document.fonts?.check(fieldFont)].join()
  if (input.fitted === now) return
  input.fitted = now
  for (let size = 1; size > 0.7; size -= 0.03) {
    input.style.fontSize = size + 'em'
    if (input.scrollWidth <= input.clientWidth) return
  }
}
const fitTexts = () => document.querySelectorAll('.function > input').forEach(fitText)
export function update(s) {
  const active = document.activeElement
  if (!tab.plain) writeFunction(s)
  document.querySelectorAll('#panel input').forEach((input) => {
    const id = input.id
    if (input.show && input !== active && !faults[id]) input.value = input.show()
    if (input.place) {
      input.value = input.place()
      input.setAttribute('aria-valuetext', $('#' + id + '-text').show())
      fillTrack(input)
    }
    if (input.show || id === 'fx' || id === 'gx') input.setAttribute('aria-invalid', !!faults[id])
  })
  // Nobody wants to be corrected in the middle of a word. Only another key starts the time again.
  const found = Object.entries(faults),
    [id, fault] = found.find(([id]) => active === $('#' + id)) ?? found[0] ?? []
  // A note lies over the field below its own. It goes away while somebody types there.
  if (!fault || texts().some(([other]) => other !== id && active === $('#' + other))) {
    later = clearTimeout(later)
    complain('')
  } else later ??= setTimeout(() => complain(fault, id), active === $('#' + id) ? 700 : 0)

  const film = tab.film(s),
    running = goal !== null,
    { t } = s
  $('#play').classList.toggle('playing', running)
  $('#play').disabled = $('#progress').disabled = !film.end
  if (tab.stops) $('#one').disabled = !film.end || t === film.end
  // Safari does not click a button whose text was replaced between pressing and letting go.
  const word = running ? 'Pause' : t && t === film.end ? 'Play again' : t ? 'Continue' : film.name
  if ($('#play span').textContent !== word) $('#play span').textContent = word
  $('#progress').value = film.end ? Math.round((t / film.end) * 1000) : 0
  // A film with steps says which one it is in, and shows where they end.
  const steps = (tab.stops?.(s) ?? []).filter((stop) => stop > 1e-6 && stop < film.end - 1e-6)
  $('#progress').setAttribute(
    'aria-valuetext',
    tab.stops
      ? t
        ? `step ${steps.filter((stop) => stop < t - 1e-6).length + 1} of ${steps.length + 1}`
        : 'start'
      : Math.round((t / film.end) * 100 || 0) + ' percent',
  )
  stopMarks($('#progress'), steps, film.end)
  fillTrack($('#progress'))

  // A part without a function can name what it is about: a ball.
  if (tab.title) put('#name', safe(tab.title(s)))
  // The table, the example that is open, or no name at all
  $('#examples').value =
    tab.plain && tab.table
      ? 'table ' + s.table
      : (Object.entries(examples())
          .flatMap(([group, [, list]]) => list.map((example, i) => isOpen(s, example) && `${group} ${i}`))
          .find(Boolean) ?? '')

  const { state, tip, code, warn } = tab.update(s)
  put('#state', state)
  $('#state').classList.toggle('alert', !!warn)
  $('#tip').textContent = t ? '' : tip
  showCode(code)
  fitTexts()
  writeQuestion(s)
  tell(running)
  repaint()
}
// Small quiet gaps in the track of the film where "One step" stops. Where they would touch each other, there are none.
function stopMarks(input, steps, end) {
  const at = [0, ...steps.map((stop) => stop / end), 1],
    roomy = steps.length && at.every((x, i) => !i || x - at[i - 1] >= 0.04),
    // A tick is 2 pixels wide, and the track starts and ends half a thumb inside the input.
    layers = roomy
      ? steps
          .map((stop) => stop / end)
          .map(
            (f) =>
              `linear-gradient(#fff, #fff) calc(${(f * 100).toFixed(2)}% + ${(10 - 20 * f).toFixed(2)}px) 0 / 2px 100% no-repeat`,
          )
          .join(',')
      : 'none'
  if (input.dataset.ticks === layers) return
  input.dataset.ticks = layers
  input.style.setProperty('--ticks', layers)
}
// People who listen to the page hear what a film says, and after every change the result. That
// comes when everything has been quiet for a moment.
function tell(running) {
  const [state, result] = ['#state', '#numbers .formula'].map((what) => $(what)?.innerHTML ?? ''),
    words = running || !result ? state : `${result}. ${state}`
  if (told === null) told = words
  if (words === told) return
  told = words
  clearTimeout(quiet)
  quiet = setTimeout(
    () => {
      if ($('#told')) $('#told').innerHTML = words
    },
    running ? 0 : 900,
  )
}
function complain(fault, id) {
  const note = $('#oops')
  // The visitor may have left the lesson in the meantime.
  if (!note) return
  note.hidden = !fault
  note.textContent = fault
  if (!fault) return
  // It belongs right below the field with the mistake. On large screens the panel is zoomed.
  const panel = note.offsetParent,
    [box, row] = [panel, $('#' + id).closest('.function, .field, .param, tr')].map((el) =>
      el.getBoundingClientRect(),
    )
  note.style.top = ((row.bottom - box.top) * panel.offsetHeight) / box.height + 8 + 'px'
}

// ── Pens ────────────────────────────────────────────────────────────────────
// Around a point x₀, the paper shows this much on both sides of its middle. It follows a point that
// is far away.
export const wide = 3.2
export const middle = (s) => sign(s.x0) * max(0, abs(s.x0) - 2.2)
// The heights that a drawing needs to show between two places. Where f shoots up without end,
// most of it is enough. An area so far never does that, so nobody has to look for it.
export function heights(f, from, to, { most = false, floor = true, tame = false } = {}) {
  let ys = Array.from({ length: 401 }, (_, i) => f(from + ((to - from) * i) / 400)).filter(real)
  if (!ys.length) return [-1, 1]
  ys.sort((a, b) => a - b)
  const cut = most || (!tame && poles(f, from, to).length) ? 0.1 : 0,
    pick = (part) => ys[Math.round((ys.length - 1) * part)]
  let [low, high] = [pick(cut), pick(1 - cut)]
  // The x-axis belongs to the drawing, unless the curve is far away from it.
  if (floor || low < 2 * (high - low)) low = min(low, 0)
  if (floor || -high < 2 * (high - low)) high = max(high, 0)
  // A flat curve needs some room as well, and a very high one needs more of it.
  const large = max(abs(low), abs(high))
  if (high - low < max(1e-6, 1e-9 * large)) {
    const room = max(1, 1e-3 * large)
    return [low - room, high + room]
  }
  return [low, high]
}
// From the lowest to the highest of all these heights. Some of them grow without end, and the paper
// does not have to show 10³⁰⁰.
export function span(seen, ...ranges) {
  const all = [...seen, ...ranges.flat()],
    most = min(1e12, 10 * max(1e6, ...seen.map(abs), ...ranges.map((ends) => min(...ends.map(abs))))),
    [low, top] = [min(...all), max(...all)].map((y) => clamp(-most, y, most))
  return low < top ? [low, top] : [low - most / 10, top + most / 10]
}
// The graph of f with its breaks, its holes and the lines that it never touches. A `bare` one is
// only the line, and one that lies `behind` everything leaves the numbers at the axes alone.
export function graph(
  f,
  color = purple,
  width = 3.5,
  { from = -Infinity, to = Infinity, dash, bare, behind } = {},
) {
  const [l, r] = [max(view.ix(0), from), min(view.ix(W), to)]
  if (!(r > l)) return
  const end = l + (r - l) * ease(grown, 0, 1)
  if (end <= l) return
  const { chains, holes, jumps } = trace(f, l, end, 2 / view.scale[0], H / view.scale[1])
  if (!bare)
    for (const x of poles(f, l, end)) line([view.sx(x), 0], [view.sx(x), H], '#aeadc4', 1.4, { dash: [6, 7] })
  const lines = chains.map((points) => ({ points: points.map(([x, y]) => at(x, y)) }))
  if (dash || behind) lines.forEach(({ points }) => path(points, color, width, { dash }))
  else shape(lines, color, width)
  if (bare) return
  for (const [x, y] of holes) disc(at(x, y), 5, '#fff', color, 2.5)
  for (const [x, p, q] of jumps)
    for (const y of [p, q])
      disc(at(x, y), 5, abs(f(x) - y) < 1e-9 * (1 + abs(y)) ? color : '#fff', color, 2.5)
}
export const drawn = () => grown === 1

// Fill pieces of area. What lies below the x-axis counts as negative, so it has stripes. Another
// `base` line can take the place of the x-axis.
let stripes
export function fill(pieces, { edge, width = 1.8, strong = 1, flip = false, base = 0 } = {}) {
  if (!pieces.length || !strong) return
  const y = clamp(0, view.sy(base), H)
  if (!stripes) {
    const tile = document.createElement('canvas')
    tile.width = tile.height = 16
    const pen = tile.getContext('2d')
    pen.fillStyle = '#f1eeff'
    pen.fillRect(0, 0, 16, 16)
    pen.strokeStyle = '#b8a8ff'
    pen.lineWidth = 3
    for (const x of [-16, 0, 16]) {
      pen.beginPath()
      pen.moveTo(x - 2, 18)
      pen.lineTo(x + 18, -2)
      pen.stroke()
    }
    stripes = tile
  }
  const outline = () => {
    ctx.beginPath()
    for (const points of pieces) {
      points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)))
      ctx.closePath()
    }
  }
  const pattern = ctx.createPattern(stripes, 'repeat')
  pattern.setTransform(new DOMMatrix().scale(0.5))
  for (const [top, high, plus] of [
    [0, y, !flip],
    [y, H - y, flip],
  ]) {
    ctx.save()
    ctx.globalAlpha *= strong
    ctx.beginPath()
    ctx.rect(0, top, W, high)
    ctx.clip()
    outline()
    ctx.fillStyle = plus ? tints[2] : pattern
    ctx.fill()
    ctx.restore()
  }
  if (!edge) return
  outline()
  ctx.save()
  ctx.globalAlpha *= strong
  ctx.strokeStyle = edge
  ctx.lineWidth = width
  ctx.lineJoin = 'round'
  ctx.stroke()
  ctx.restore()
}
// The area between the x-axis and f, as pieces for `fill`
export const under = (f, from, to) =>
  from < to
    ? trace(f, from, to, 2 / view.scale[0], H / view.scale[1]).chains.map((points) => [
        at(points[0][0], 0),
        ...points.map(([x, y]) => at(x, y)),
        at(points.at(-1)[0], 0),
      ])
    : []

// A white piece of paper for a text that lies on top of the drawing, or for several lines
export function paper(x, y, wide, high = 36) {
  ctx.beginPath()
  ctx.roundRect(x - 14, y - high / 2, wide + 28, high, 10)
  ctx.fillStyle = '#fffffff5'
  ctx.fill()
  ctx.strokeStyle = '#d9d1ff'
  ctx.lineWidth = 1.4
  ctx.stroke()
  cover(x + wide / 2, y, wide / 2 + 30, high / 2 + 10)
}
// How many times closer the drawing has come, below the letter of the y-axis, and below a slip of
// paper if there is one
export function closer(deep, below = 0, at) {
  const times = '× ' + Math.round(10 ** deep),
    [x, y] = at ?? [max(26, margins.side - 14), margins.top + (narrow() ? 38 : 24) + below]
  ctx.font = '800 22px DM, Greek, sans-serif'
  paper(x, y, ctx.measureText(times).width)
  text(times, x, y + 1, { size: 22, weight: 800, align: 'left' })
}
// A calculation on a slip of paper at the top. Every part is a text with a color, and `on`
// tells how much of it is there. A part with `grow` (0 to 1) takes only that share of its room, so a
// calculation can get longer without a jump. The result has the middle of every part, so that numbers can
// fly to it. It is below the letter of the y-axis. A part can have small `up` and `down` numbers beside it,
// such as the ends of an integral, and `ends` tells how much of them is there. With `wrap`, a calculation that
// would have to shrink below 14 pixels on a phone breaks into two rows instead, after one of its plus signs.
export function slip(parts, { wrap = false } = {}) {
  const fits = (size) => {
    ctx.font = `720 ${size}px DM, Greek, sans-serif`
    return parts.map(({ text, up = '', down = '', grow = 1 }) => {
      const wide = ctx.measureText(text).width * clamp(0, grow, 1)
      if (!up && !down) return wide
      ctx.font = `720 ${size * 0.72}px DM, Greek, sans-serif`
      const side = max(ctx.measureText(up).width, ctx.measureText(down).width) + 3
      ctx.font = `720 ${size}px DM, Greek, sans-serif`
      return wide + side
    })
  }
  const y = margins.top + (narrow() ? 34 : 20),
    sum = (list, i = 0, j = list.length) => list.slice(i, j).reduce((a, b) => a + b, 0)
  let size = 17,
    wide = fits(size),
    all = sum(wide),
    // Where the second row starts, if there is one
    cut = parts.length
  if (all > W - 60) {
    size = max(9, (size * (W - 60)) / all)
    if (wrap && size < 14) {
      // The row ends with the plus sign that comes closest to the middle.
      let half = 0
      parts.forEach(({ text }, i) => {
        if (text.trim() === '+' && abs(sum(wide, 0, i + 1) - all / 2) < abs(half - all / 2))
          [cut, half] = [i + 1, sum(wide, 0, i + 1)]
      })
      size = min(17, (17 * (W - 60)) / max(sum(wide, 0, cut), sum(wide, cut)))
    }
    wide = fits(size)
    all = sum(wide)
  }
  const rows = [
      [0, cut],
      [cut, parts.length],
    ].filter(([from, to]) => to > from),
    widest = max(...rows.map(([from, to]) => sum(wide, from, to))),
    high = 36 + 26 * (rows.length - 1)
  paper(W / 2 - widest / 2, y + (high - 36) / 2, widest, high)
  ctx.textAlign = 'left'
  ctx.textBaseline = 'middle'
  const spots = []
  rows.forEach(([from, to], row) => {
    let x = W / 2 - sum(wide, from, to) / 2
    parts.slice(from, to).forEach(({ text, color = ink, on = 1, up, down, ends = 1 }, i) => {
      ctx.save()
      ctx.globalAlpha *= clamp(0, on, 1)
      ctx.font = `720 ${size}px DM, Greek, sans-serif`
      ctx.fillStyle = color
      ctx.fillText(text, x, y + 26 * row + 1)
      if (up || down) {
        const near = x + ctx.measureText(text).width + 1
        ctx.font = `720 ${size * 0.72}px DM, Greek, sans-serif`
        ctx.globalAlpha *= clamp(0, ends, 1)
        ctx.fillText(up ?? '', near, y + 26 * row - size * 0.42)
        ctx.fillText(down ?? '', near, y + 26 * row + size * 0.5)
      }
      ctx.restore()
      x += wide[from + i]
      spots[from + i] = [x - wide[from + i] / 2, y + 26 * row]
    })
  })
  return spots
}
// A label that has to be there. It takes the first of these places that is still free.
export function label(string, color, places) {
  const write = ([x, y, align], spare) => tag(string, x, y, color, align, spare)
  if (!places.some((place) => write(place, true))) write(places[0])
}
// The edge of the paper that is farther from the place `px`, which everybody looks at
export const spare = (px) => (px > W - 190 ? 34 : W - 34)
// What somebody has guessed, as a gray line at that height. A film shows how far away it is. An arrow
// stands for a guess that is not on the paper.
export function drawGuess(s, at = spare(view.sx(s.x0))) {
  const [guess = ''] = ahead(() => chosen(s)) ?? []
  if (!s.t || !/^[−\d.,/πe∞]+$/.test(guess)) return
  const words = 'Your guess: ' + guess,
    height = guess.endsWith('∞') ? null : numberOf(guess, Infinity),
    y = height === null ? (guess === '∞' ? -1 : 1) / 0 : view.sy(height)
  if (y < margins.top || y > H - margins.bottom) {
    // The calculation at the top needs its room, and so does the place that everybody looks at. The
    // curve has a sign of its own at both edges.
    const way = Math.sign(y - H / 2),
      edge = way < 0 ? margins.top + 94 : H - margins.bottom - 40,
      left = at < W - 34
    arrow([at, edge - way * 34], [at, edge], gray, 2.4)
    return tag(words, left ? at + 16 : at - 16, edge - way * 16, gray, left ? 'left' : 'right')
  }
  // The line lies behind everything else, and it leaves room for the numbers at the y-axis.
  const axis = clamp(margins.side, view.sx(0), W - margins.side),
    end = W * ease(s.t, 0, 0.6)
  ctx.save()
  ctx.globalCompositeOperation = 'destination-over'
  for (const [from, to] of [
    [0, min(end, axis - 44)],
    [axis, end],
  ])
    if (to > from) line([from, y], [to, y], gray, 1.6, { dash: [7, 6] })
  ctx.restore()
  label(words, gray, [
    [10, y - 19, 'left'],
    [10, y + 19, 'left'],
    [W - 10, y - 19, 'right'],
    [W - 10, y + 19, 'right'],
  ])
}
// A label next to a point, on the side where it has room. The letter x stands above the end of
// its axis.
export function beside(label, [x, y], color, far = 16) {
  const right = x + far + tagWidth(label) > W - (abs(y - view.sy(0)) < 40 ? 40 : 8)
  tag(label, x + (right ? -far : far), y, color, right ? 'right' : 'left')
}
// A number on its way from one place to another, with a trail
export function fly(string, from, to, p, color) {
  if (p <= 0 || p >= 1) return
  for (const [late, strong] of [
    [0.09, 0.16],
    [0.045, 0.34],
    [0, 1],
  ]) {
    const q = ease(clamp(0, p - late, 1), 0, 1),
      bend = Math.sin(q * PI) * min(70, abs(to[0] - from[0]) / 4 + 20)
    ctx.save()
    ctx.globalAlpha *= strong
    ctx.font = '720 17px DM, Greek, sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.lineJoin = 'round'
    ctx.lineWidth = 4.5
    ctx.strokeStyle = '#ffffffe0'
    const place = [from[0] + (to[0] - from[0]) * q, from[1] + (to[1] - from[1]) * q - bend]
    ctx.strokeText(string, ...place)
    ctx.fillStyle = color
    ctx.fillText(string, ...place)
    ctx.restore()
  }
}

// ── Python ──────────────────────────────────────────────────────────────────
// The first lines of every program: the function with its constants. `adds` is true for a program
// that needs an area.
export function pythonStart(s, adds = false) {
  const { tree, used } = known(s)
  return `import sympy as sp
${adds && rugged(tree) ? 'import numpy as np\n' : ''}
x = sp.symbols("x", real=True)
${used.length ? `${used.join(', ')} = ${used.map((name) => +s[name].toFixed(4)).join(', ')}\n` : ''}f = ${python(tree)}
height = sp.lambdify(x, f)   # f(x) as an ordinary number`
}
// Does f have corners, jumps or odd roots? SymPy adds up such functions very slowly.
export const rugged = (t) =>
  !!t &&
  (['abs', 'step', 'cbrt'].includes(t.name) ||
    (t.op === '^' && t.b.q % 2 === 1 && hasX(t.a)) ||
    rugged(t.a) ||
    rugged(t.b))
// The area as a number that is as good as exact
export const pythonArea = (s) =>
  rugged(known(s).tree)
    ? `def area(a, b):
    # A million thin strips, because f has corners or roots
    wide = float(b - a) / 10**6
    return float(np.sum(height(float(a) + wide * (np.arange(10**6) + 0.5))) * wide)`
    : `def area(a, b):
    # chop turns an area of 0 into 0. Without it, SymPy writes -0.e-107, which means zero within rounding.
    return sp.N(sp.Integral(f, (x, a, b)), chop=True)`
// A function whose slope is f. SymPy has a very long one for step(x).
export const pythonF = (s) => {
  const F = formula(s)
  return F && /"step"/.test(JSON.stringify(known(s).tree)) ? python(F.tree) : 'sp.integrate(f, x)'
}
export const pythonNumber = (n) => {
  const text = nice(n)
  return text.includes('π') ? python(read(text).tree) : String(+n.toPrecision(12))
}
// An exact place, so that SymPy can find an exact limit
export const pythonPlace = (n) => {
  const number = pythonNumber(n)
  return /^-?\d+$|sp/.test(number) ? number : `sp.Rational("${number}")`
}
// For calculations that need an ordinary number
export const pythonFloat = (n) => pythonNumber(n).replace(/^.*sp.*$/, 'float($&)')
