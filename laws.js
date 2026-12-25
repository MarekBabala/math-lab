// Limits, second part: the rules. f and g head for two numbers. So what does their sum head for, or
// their product? At one x, all of that is plain arithmetic: bars show the numbers, with the same scale
// as the curves. Then x comes closer and closer to the place.
import {
  ink,
  purple,
  gray,
  marks,
  words,
  tints,
  clamp,
  ease,
  fade,
  guard,
  ctx,
  cover,
  narrow,
  W,
  H,
  view,
  margins,
  sheet,
  axis,
  line,
  path,
  disc,
  text,
  textWidth,
  handle,
} from './paper.js'
import { $, put } from './lesson.js'
import { constants, exactly, compile, python, superscript } from './functions.mjs'
import { heightAt, named } from './limits.mjs'
import { laws, lawless } from './samples.mjs'
import { laws as guesses } from './guesses.mjs'
import { limitIn, both, endless, plain, snap, where } from './near.js'
import {
  known,
  now,
  settled,
  heights,
  span,
  graph,
  drawn,
  typed,
  field,
  dial,
  bindField,
  bindDial,
  begin,
  touch,
  turn,
  small,
  settling,
  equals,
  slip,
  fly,
  paper,
  closer,
  label,
  drawGuess,
  pythonPlace,
} from './calculus.js'

const { abs, max, min, sign, log10, PI } = Math,
  real = Number.isFinite,
  // The paper shows this much of the curves on both sides of the place. Close to it, they matter most.
  around = 2.2,
  close = 0.9,
  sides = [-1, 1]
let grips,
  // Where the numbers of the bars stand, by their color
  ends = [],
  // The lens for the gap between the result and its answer, if the film needs one
  lens = null

// ── The rules ───────────────────────────────────────────────────────────────
// `work` makes one number out of two. k · f and fⁿ have no g: there, the second number is k or n.
const rules = {
    sum: { name: 'f + g', op: '+', sign: '+', work: (u, v) => u + v },
    difference: { name: 'f − g', op: '-', sign: '−', work: (u, v) => u - v },
    times: { name: 'k · f', op: '*', work: (u, k) => k * u, own: 'k' },
    product: { name: 'f · g', op: '*', sign: '·', work: (u, v) => u * v },
    quotient: { name: 'f ÷ g', op: '/', sign: '÷', work: (u, v) => u / v },
    power: { name: 'fⁿ', op: '^', work: (u, n) => u ** n, own: 'power' },
  },
  pair = (s) => !rules[s.rule].own,
  // The name of the result, with the k or the n of this moment
  title = (s) =>
    ({ times: `${small(s.k)} · f`, power: 'f' + superscript(s.power) })[s.rule] ?? rules[s.rule].name

// The function that a rule makes out of f and g
let made = {}
function whole(s) {
  const { op, own } = rules[s.rule],
    f = known(s),
    g = pair(s) && known(s, 'g'),
    id = [s.rule, f.id, g.id, own && s[own]].join('|')
  if (made.id === id) return made
  const tree = own ? { op, a: f.own, b: exactly(s[own]) } : { op, a: f.own, b: g.own }
  return (made = { id, own: tree, f: compile(tree) })
}
const nothing = () => NaN,
  // What the paper shows besides f
  more = (s) => [pair(s) ? known(s, 'g').f : nothing, whole(s).f]

// What f and g head for, and what the rule makes of that. It needs two numbers, and it cannot divide
// by 0. In that case, `why` tells what is missing, and the result is what really happens.
let last = {}
function verdict(s) {
  const all = whole(s),
    id = all.id + '|' + s.x0
  if (last.id === id) return last
  const { own, work } = rules[s.rule],
    L = limitIn(known(s), s.x0),
    M = own ? { limit: s[own] } : limitIn(known(s, 'g'), s.x0),
    there = limitIn(all, s.x0),
    parts = [known(s), ...(own ? [] : [known(s, 'g')])],
    // Is there an x next to the place where all parts have a height?
    room = sides.some((way) => parts.every((part) => real(heightAt(part.own, s.x0 + way * 1e-3)))),
    [why] =
      [
        ['none', there.kind === 'none' && !room],
        ['f', L.limit === undefined],
        ['g', M.limit === undefined],
        ['zero', s.rule === 'quotient' && L.limit === 0 && M.limit === 0],
        ['end', s.rule === 'quotient' && M.limit === 0],
      ].find(([, missing]) => missing) ?? [],
    { value, name } = why ? {} : named({ kind: 'number', value: work(L.limit, M.limit), off: 0 })
  return (last = { id, L, M, why, way: there.way, T: why ? there : { kind: 'number', limit: value, name } })
}
// x comes from the left or from the right. At the end of a curve there is only one way.
const wayOf = (s) => verdict(s).way ?? s.side
// The heights of f, of g and of the result at x. For k · f and fⁿ, the second one is k or n.
function heightsAt(s, x) {
  const { own } = rules[s.rule],
    [u, v, w] = settled()
      ? [known(s), pair(s) && known(s, 'g'), whole(s)].map((one) => one && heightAt(one.own, x))
      : [0, 1, 2].map((i) => now(s, i)(x))
  return [u, own ? s[own] : v, w]
}

// ── The film ────────────────────────────────────────────────────────────────
// First the two heights move over to the bars and become the result. Then x comes closer three times.
// At the end it arrives, if the rule has an answer.
const stops = [0.1, 0.01, 0.001],
  rows = [1, ...stops],
  // When x starts to walk, and when the numbers of every round fly
  walks = [3.6, 5.8, 8, 10.2],
  flights = [2.8, 4.7, 6.9, 9.1, 10.9],
  end = 12.4
// The distance that the film starts with. x steps back if it is too close already.
const begins = (s) =>
  [s.h < 0.5 ? 1 : s.h, 0.5, 0.2, 0.1].find((h) => heightsAt(s, s.x0 + wayOf(s) * h).every(real)) ?? 0.1
function look(s) {
  const { t } = s,
    { why } = verdict(s)
  if (!t) return { h: s.h, sure: s.h <= 0.01, carry: [1, 1], build: 1, link: 1, strong: 1 }
  const first = begins(s),
    path = [first, ...stops.map((stop) => min(first, stop))],
    there = why ? 0 : ease(t, walks[3], walks[3] + 0.6)
  let h = s.h * (first / s.h) ** ease(t, 0, 0.7)
  stops.forEach((_, i) => (h *= (path[i + 1] / path[i]) ** ease(t, walks[i], walks[i] + 1)))
  return {
    h: there === 1 ? 0 : +(h * (1 - there)).toPrecision(3),
    sure: t >= walks[3] + 0.6,
    carry: [ease(t, 0.8, 1.6), ease(t, 1.1, 2)],
    build: ease(t, 1.9, 2.7),
    link: ease(t, 2.6, 3.1),
    // The bars that are there at the start make room.
    strong: t < 0.8 ? 1 - ease(t, 0, 0.5) : 1,
  }
}
const film = (s) => ({ name: 'Come closer', end: verdict(s).T.kind === 'none' ? 0 : end })

// ── Words ───────────────────────────────────────────────────────────────────
const word = (found) =>
    found.limit !== undefined
      ? both(found)
      : (endless[found.kind] ?? { none: '—', unsure: '?' }[found.kind] ?? 'no limit'),
  // What the result does when it has no limit
  fails = {
    up: 'grows without end',
    down: 'falls without end',
    split: 'runs away on both sides',
    jump: 'jumps',
    wiggles: 'never settles',
    none: 'has no height at all',
  }
// A number after a sign has brackets if it is negative or a fraction: 3 · (−1) and 1 − (−3).
const second = (n, name) => (n < 0 || name.includes('/') ? `(${name})` : name)
// The calculation as pieces of text. `mark` is the color of a number: 2 for f, 1 for g and 0 for the
// result. The numbers can have a name, such as π.
function pieces(s, [u, v], [U, V] = [small(u), small(v)]) {
  if (s.rule === 'times') return [{ text: V + ' · ' }, { text: second(u, U), mark: 2 }]
  if (s.rule === 'power') return [{ text: second(u, U), mark: 2 }, { text: superscript(v) }]
  return [{ text: U, mark: 2 }, { text: ` ${rules[s.rule].sign} ` }, { text: second(v, V), mark: 1 }]
}
const reasons = {
  sum: 'Both bars settle, so their sum settles, too',
  difference: 'Both bars settle, so their difference settles, too',
  times: 'f settles, so all copies of it settle, too',
  product: 'Both sides settle, so the area settles, too',
  quotient: 'Area and base settle, and the base does not head for 0. So the height settles',
  power: 'Both sides settle, so the area settles, too',
}
// Add or take away something with a limit, and what is left cannot have a limit if the first part has
// none: otherwise it would give that part back.
const lonely = ({ rule }, L, M) =>
  ['sum', 'difference'].includes(rule) && (L.limit === undefined) !== (M.limit === undefined)
function conclusion(s) {
  const { L, M, T, why } = verdict(s),
    here =
      T.kind === 'unsure'
        ? `the numbers do not tell where ${title(s)} is heading`
        : `${title(s)} ${T.limit !== undefined ? 'heads for ' + word(T) : fails[T.kind]}`
  return !why
    ? reasons[s.rule]
    : why === 'zero'
      ? `0 ÷ 0 says nothing. Here, ${here}`
      : why === 'end'
        ? `${word(L)} ÷ 0 is no number. Here, ${here}`
        : why === 'none'
          ? `There is no x next to ${where(s.x0)} where both have a height`
          : (why === 'f' ? L : M).kind === 'unsure'
            ? `The numbers do not tell where ${why} is heading`
            : lonely(s, L, M)
              ? `${why === 'f' ? 'g' : 'f'} has a limit and ${why} has none. So ${title(s)} has none: otherwise ${why} would have one`
              : `${why} has no limit at ${where(s.x0)}, so the rule says nothing. Here, ${here}`
}
// For fⁿ, the base is f once for n = 2, and f · f for n = 3: the area is f high and fⁿ⁻¹ wide.
const starts = (s) =>
  ({
    sum: 'Put g on top of f. That is as high as f + g',
    difference: 'Take g away from f. That leaves f − g',
    times: 'Stack copies of f. That is as high as k · f',
    product: 'f high and g wide: that area is f · g',
    quotient: 'The same area f, but g wide: its height is f ÷ g',
    power: `f high, and ${s.power > 2 ? 'f' + superscript(s.power - 1) : 'f again'} for the base: the area is f${superscript(s.power)}`,
  })[s.rule]
function caption(s) {
  const { t } = s,
    x = where(s.x0)
  if (!t) return look(s).sure ? conclusion(s) : `Move x closer to ${x}. Watch the heights`
  return t >= walks[3] + 0.6
    ? conclusion(s)
    : t < walks[0]
      ? starts(s)
      : `x comes closer to ${x}. Watch the bars`
}

// ── The panel ───────────────────────────────────────────────────────────────
// Every example starts far away again.
const fresh = { h: 1, side: -1 }
export function openLaws(s) {
  begin(s, {
    example: { text: 'x²', g: 'x + 1', rule: 'sum', x0: 2 },
    examples: { laws: ['The rule has an answer', laws], lawless: ['The rule says nothing', lawless] },
    look: () => ({
      tools: Object.entries(rules)
        .map(([rule, { name }]) => `<button class="tool rule" data-rule="${rule}">${name}</button>`)
        .join(''),
      picture:
        'On the left, a graph with labeled x- and y-axes: f, g and the function that the rule makes of them. On the right, bars show the heights at x, with the same scale. x comes closer to a place on the x-axis.',
      insight:
        '<h2>Why can you put limits together?</h2><p>At one x, f(x) and g(x) are two plain numbers. Put one bar on top of the other, and you have <span class="math">f(x) + g(x)</span>. Now x comes closer to the place. If one bar settles at 4 and the other one at 3, their sum has no choice: it settles at 7. That is the <strong>sum rule</strong>, and all the other rules work in the same way.</p><p>A product is an area, with f as its height and g as its base. If both sides settle, so does the area. A quotient turns that around: the area is f, the base is g, and you ask for the height. That works as long as the base does not head for 0.</p><p>If the base does head for 0, look at the area. If it settles at another number, such as 5, the height runs away. If the area shrinks as well, people write <strong>0 ÷ 0</strong>. That is no number. It is a race: 3x ÷ x heads for 3, x² ÷ x for 0, and x ÷ x² runs away. So 0 ÷ 0 means: look closer, or change the formula first.</p><p>A rule needs a limit for f and one for g. Without them, it says nothing, not even “no limit”. The heights of 1/x and −1/x both run away at 0, but their sum is always 0. Only one case is sure: if f has a limit and g has none, then f + g has none, because otherwise g = (f + g) − f would have one. For a product, even that fails: x · sin(1/x) heads for 0.</p><p>The heights of x head for the place, and a constant stays where it is. With the rules, that is enough for every polynomial, and for every fraction of polynomials whose bottom is not 0: just put the number in. The same works for a function inside another one, such as sin(x²), as long as the outer function is continuous there.</p>',
    }),
    pair,
    more,
    second: `<div class="function" id="with-g" style="color:${words[1]}">${typed('gx', 'g')}</div>
  <div class="params beside" id="with-k">${dial('times', 'k', -5, 5, 0.1)}</div>
  <div class="params beside" id="with-n">${dial('power', 'n', 2, 5, 1)}</div>`,
    panel: () => `<div id="numbers"></div>
      <table class="limits laws" id="laws"><thead><tr><th>x</th><th>f</th><th>g</th><th id="made"></th></tr></thead><tbody>${[...rows, 'goal'].map((h) => `<tr data-h="${h}"${h === 'goal' ? ' class="goal"' : ''}><td><button></button></td><td></td><td></td><td></td></tr>`).join('')}</tbody></table>
      <div class="fields">${field('x0', 'Place x₀')}${field('x', 'x')}</div>`,
    bind,
    film,
    update,
    adopt: (s) => ({ h: max(1e-3, +look(s).h.toPrecision(2)) }),
    pick: () => fresh,
    fresh,
    tasks,
  })
}
const xOf = (s) => s.x0 + wayOf(s) * look(s).h
function bind(s) {
  $('#state').classList.toggle('steady', true)
  document.querySelectorAll('[data-rule]').forEach((button) => {
    const { rule } = button.dataset
    button.onclick = () =>
      // 1 · f would only be f again.
      turn(s, rule === 'times' && s.k === 1 && !known(s).used.includes('k') ? { rule, k: 3 } : { rule })
  })
  bindDial(
    s,
    'times',
    () => s.k,
    (k) => touch(s, { k }),
  )
  bindDial(
    s,
    'power',
    () => s.power,
    (power) => {
      if (![2, 3, 4, 5].includes(power)) return 'Type 2, 3, 4 or 5.'
      touch(s, { power })
    },
  )
  bindField(
    s,
    'x0',
    () => where(s.x0),
    (x0) => touch(s, { x0 }),
  )
  bindField(
    s,
    'x',
    () => (look(s).h ? '' : '→ ') + small(xOf(s), 6),
    (x) => {
      const { way } = verdict(s),
        place = where(s.x0),
        h = +abs(x - s.x0).toPrecision(10)
      if (!h) return `x comes close to ${place}, but it never is ${place}.`
      if (h < 1e-6) return 'Closer than 0.000001 is too close to see.'
      if (h > around) return `Stay on the paper: at most ${around} away from ${place}.`
      if (way && sign(x - s.x0) !== way)
        return `Here, x can only come from the ${way > 0 ? 'right' : 'left'}.`
      touch(s, { h, side: sign(x - s.x0) })
    },
  )
  document.querySelectorAll('[data-h] button').forEach((button, i) => {
    button.onclick = () => touch(s, { h: rows[i] ?? 0.001 })
  })
  const step = () => max(s.h / 5, 0.002),
    pull = (x) => {
      const side = x < s.x0 ? -1 : 1
      touch(s, {
        side,
        // At the end of a curve, x cannot go to the other side.
        h: wayOf({ ...s, side }) === side ? +clamp(1e-3, abs(x - s.x0), around).toPrecision(2) : 1e-3,
      })
    }
  grips = [
    ...['f', 'g', 'the result'].map((name, i) => handle('Point on ' + name, marks[2 - i], pull, step)),
    handle(
      'Place x₀',
      marks[0],
      (x) => touch(s, { x0: snap(x, whole(s), s.text + s.g, s.x0 - around, s.x0 + around) }),
      0.1,
    ),
  ]
}
const colored = ({ text, mark }) =>
  mark === undefined ? text : `<em style="color:${words[mark]}">${text}</em>`
// The rule, and below it the numbers that it makes
function box(s, sure) {
  const { L, M, T, why, way } = verdict(s),
    { own, name, sign } = rules[s.rule],
    x = where(s.x0),
    lim = `<span class="lim" role="math" aria-label="Limit for x to ${x}"><span>lim</span><span>x → ${x}${way ? `<sup>${way > 0 ? '+' : '−'}</sup>` : ''}</span></span>`,
    [f, g] = ['f', 'g'].map((text, i) => lim + colored({ text, mark: 2 - i })),
    law = `${lim}${colored({ text: s.rule === 'power' ? name : `(${name})`, mark: 0 })} = ${
      { times: 'k · ' + f, power: `(${f})ⁿ` }[s.rule] ?? `${f} ${sign} ${g}`
    }`,
    line = (limits, names, sign, result) =>
      [...pieces(s, limits, names), { text: ` ${sign} ` }, { text: result, mark: 0 }].map(colored).join(''),
    numbers = !sure
      ? line([0, own ? M.limit : 0], ['?', own ? word(M) : '?'], '=', '?')
      : why === 'none'
        ? 'No x for both'
        : why === 'f' || why === 'g'
          ? why + ' has no limit'
          : line(
              [L.limit, M.limit],
              [word(L), word(M)],
              why ? '=' : equals([T.limit]),
              why ? '?' : small(T.limit),
            )
  return `<div class="formula law${sure && why ? ' alert' : ''}" style="--n:${max(11, numbers.replace(/<.*?>/g, '').length)}"><p>${law}</p>${numbers}</div>`
}
function update(s) {
  const { h, sure } = look(s),
    { L, M, T, why } = verdict(s),
    way = wayOf(s),
    two = pair(s)
  for (const [id, on] of [
    ['with-g', two],
    ['with-k', s.rule === 'times'],
    ['with-n', s.rule === 'power'],
  ])
    $('#' + id).hidden = !on
  document
    .querySelectorAll('[data-rule]')
    .forEach((button) => button.setAttribute('aria-pressed', button.dataset.rule === s.rule))
  put('#numbers', box(s, sure))
  put('#made', title(s))
  $('#laws').classList.toggle('single', !two)
  const buttons = document.querySelectorAll('[data-h] button')
  document.querySelectorAll('[data-h]').forEach((row, i) => {
    const size = rows[i] ?? 0,
      there = size ? h <= size * 1.0001 : sure,
      heights = size ? heightsAt(s, s.x0 + way * size) : [],
      cells = [...row.children].slice(1),
      name = size ? where(s.x0 + way * size) : '→ ' + where(s.x0)
    buttons[i].textContent = name
    buttons[i].setAttribute('aria-label', size ? 'Set x to ' + name : name + ', show the limits')
    row.classList.toggle('gone', !there)
    row.classList.toggle('now', size ? abs(h / size - 1) < 1e-6 : sure)
    ;[L, M, T].forEach((goal, j) => {
      cells[j].innerHTML = !there
        ? ''
        : size
          ? settling(heights[j], goal.limit ?? NaN, 7)
          : `<b>${word(goal)}</b>`
    })
  })
  return { state: caption(s), warn: sure && !!why, tip: 'Drag x or the place', code: lawsCode(s) }
}

// ── The drawing ─────────────────────────────────────────────────────────────
// Where the graph ends and the bars begin
const border = () => W * (narrow() ? 0.58 : 0.62)
// The heights that the paper shows. In the film, the slip of paper at the top must not lie on the
// bars, neither at the start nor at the end.
function part(s) {
  const { L, M, T } = verdict(s),
    use = pair(s) ? [0, 1, 2] : [0, 2],
    goals = use.map((i) => [L, M, T][i].limit).filter((y) => y !== undefined),
    [low, top] = span(
      goals,
      ...use.map((i) => heights(now(s, i), s.x0 - close, s.x0 + close, { most: true })),
    ),
    air = (top - low) * 0.14,
    up = [low - air, top + air],
    first = s.t ? heightsAt(s, s.x0 + wayOf(s) * begins(s)).filter((y, i) => use.includes(i) && real(y)) : [],
    high = H - margins.top - margins.bottom
  lens = lensOf(s, high / (1.28 * (top - low)))
  // The slip needs room at the top, and in the film the lens as well.
  const share = (70 + (lens ? 50 : 0)) / high,
    room = (min(top, max(0, ...goals, ...first)) - share * up[0]) / (1 - share)
  if (room > up[1]) up[1] += (room - up[1]) * ease(s.t, 0, 0.6)
  return up
}
// The gap between a result and its answer is only a few pixels in the end. A lens shows how it closes:
// the gap is 7 to 14 pixels high when a round begins, and the lens looks 8 or 80 times closer. `scale`
// is about how many pixels a number is high. Nothing is there if the gap is plain to see all along.
function lensOf(s, scale) {
  const { T, why } = verdict(s)
  if (!s.t || why || narrow() || T.limit === undefined) return null
  const way = wayOf(s),
    first = begins(s)
  let times = 1,
    zoom = 0
  stops.forEach((h, i) => {
    const gap = abs(heightsAt(s, s.x0 + way * min(first, h))[2] - T.limit) * scale,
      // Rounded down to one digit: 14 ÷ gap = 11.8 is 10, and 19 is 10, too.
      ten = 10 ** Math.floor(log10(14 / gap)),
      more = ten * Math.floor(14 / gap / ten)
    if (real(more) && more >= 2 && more > times) {
      // The lens gets closer before the round, while x waits.
      zoom += log10(more / times) * ease(s.t, walks[i + 1] - 1, walks[i + 1] - 0.2)
      times = more
    }
  })
  return times > 1 ? { zoom, goal: T.limit } : null
}
function drawLens(s, w) {
  if (!lens || !real(w)) return
  const { zoom, goal } = lens,
    badge = '× ' + Math.round(10 ** zoom),
    x = W - 106,
    y = margins.top + 72
  fade(ease(zoom, 0, 0.3) * (1 - ease(s.t, 11.2, 11.8)), () => {
    closer(zoom, 0, [x - 36 - textWidth(badge, { size: 22, weight: 800 }), y])
    paper(x, y, 84)
    // The answer is dashed. The result lies a bit above or below, as far as the lens makes it.
    const gap = clamp(-15, (w - goal) * view.scale[1] * 10 ** zoom, 15)
    text('gap', x, y + 1, { color: gray, size: 13, weight: 700, align: 'left' })
    line([x + 30, y], [x + 84, y], marks[0], 1.8, { dash: [3, 5] })
    line([x + 33, y], [x + 33, y - gap], gray, 3.4)
    line([x + 42, y - gap], [x + 84, y - gap], marks[0], 3.4)
  })
}
export function drawLaws(s) {
  const moment = look(s),
    { h, link } = moment,
    { L, M, T } = verdict(s),
    x = s.x0 + wayOf(s) * h,
    there = drawn(),
    edge = border(),
    two = pair(s)
  sheet([s.x0 - around, s.x0 + around], part(s), { names: ['x', 'y'], film: s.t > 0, end: edge, edges: true })
  guard()
  // The slip of paper at the top needs its place.
  if (s.t) cover(W / 2, margins.top + 30, W / 2, 26)
  const [X, place, zero] = [view.sx(x), view.sx(s.x0), view.sy(0)],
    ground = clamp(margins.top + 8, zero, H - margins.bottom - 4),
    // When x has arrived, the bars show what the heights were heading for.
    numbers = h ? heightsAt(s, x) : [L.limit, M.limit, T.limit],
    shown = [numbers[0], two ? numbers[1] : NaN, link === 1 ? numbers[2] : NaN]
  // The x-axis goes on below the bars.
  axis([edge, zero], [W - 14, zero])
  if (there) drawBars(s, numbers, moment, X)
  const to = view.ix(edge - 12),
    names = ['f', 'g', title(s)]
  if (two) graph(now(s, 1), marks[1], 3.2, { to })
  graph(now(s), purple, 3.2, { to })
  graph(now(s, 2), marks[0], 3.6, { to })
  const spots = shown.map((y) => (Number.isNaN(y) || y === undefined ? null : [X, held(s, view.sy(y))]))
  if (there && h) {
    const ys = spots.filter(Boolean).map(([, y]) => y)
    if (ys.length) line([X, min(ground, ...ys)], [X, max(ground, ...ys)], gray, 1.5, { dash: [3, 6] })
  }
  grips.forEach((grip, i) =>
    grip(there && (i > 2 || h) ? (spots[i] ?? (i > 2 ? [place, ground] : null)) : null),
  )
  // All three points move x, so one is enough for the keyboard. The place may lie on top of it.
  const [a, b] = spots[2] ?? [place, ground],
    alone = max(abs(a - place), abs(b - ground)) > 24
  grips.forEach(({ button }, i) => (button.tabIndex = i > 2 || (i === 2 && alone) ? 0 : -1))
  if (!there) return
  if (!h)
    [L, two ? M : {}, T].forEach(({ limit }, i) => {
      if (limit !== undefined) disc([place, view.sy(limit)], 5.5, '#fff', marks[2 - i], 2.6)
    })
  names.forEach((name, i) => (i !== 1 || two) && nameCurve(s, now(s, i), name, words[2 - i], edge, place))
  label(h ? 'x = ' + small(x, 6) : 'x → ' + where(s.x0), ink, [
    [X, ground + 28, 'center'],
    [X - 20, ground + 28, 'right'],
    [X + 20, ground + 28, 'left'],
    [X, ground - 28, 'center'],
  ])
  drawGuess(s, edge)
  drawLens(s, numbers[2])
  if (s.t) drawSlip(s)
}
// Whatever is too high or too low waits at the edge of the paper.
const held = (s, y) => clamp(margins.top + (s.t ? 60 : -8), y, H - margins.bottom + 8)
// The name of a curve stands where it leaves the graph, or a bit before that if the place is taken.
function nameCurve(s, f, name, color, edge, place) {
  const at = (px) => [px, view.sy(f(view.ix(px)))],
    inside = ([, y]) => y === held(s, y)
  let px = edge - 16
  while (px > place && !inside(at(px))) px -= 3
  const places = [0, 40, 80, 120]
    .map((back) => at(px - back))
    .filter(inside)
    .flatMap(([x, y]) => [
      [x - 8, y - 22, 'right'],
      [x - 8, y + 22, 'right'],
    ])
  if (px > place) label(name, color, places)
}

// ── The bars ────────────────────────────────────────────────────────────────
// A box between two heights. Its edge has the color of its number. A very thin one is a line. With
// `unit`, whole squares can be counted.
function block(left, right, from, to, mark, unit = 0) {
  const [low, high] = [from, to].map((y) => clamp(-40, view.sy(y), H + 40)),
    corners = [
      [left, low],
      [left, high],
      [right, high],
      [right, low],
    ]
  if (right - left < 3) return line([left, low], [left, high], marks[mark], 3.5)
  path(corners, null, 0, { fill: tints[mark] })
  if (min(unit, view.scale[1]) >= 9) {
    for (let x = left + unit; x < right - 1; x += unit) line([x, low], [x, high], '#fff', 1.4)
    for (let y = 1; y < min(40, abs(to) - 0.02); y++) {
      const place = view.sy(y * sign(to))
      line([left, place], [right, place], '#fff', 1.4)
    }
  }
  path(corners, marks[mark], 2.2, { close: true })
}
// A number at the end of a bar, on the side where the bar does not lie. If the bar leaves the paper,
// its number stands inside, or beside a thin one that is only twice `half` wide.
function write(s, n, x, height, mark, below = height < 0, half = 0) {
  const style = { color: words[mark] ?? gray, size: narrow() ? 13 : 16, weight: 760 },
    // The whole number has to stay on the paper.
    wide = textWidth(small(n), style),
    y = view.sy(height),
    end = held(s, y)
  x = clamp(wide / 2 + 6, x, W - wide / 2 - 6)
  ends[mark] = [x, end]
  if (y === end) return text(small(n), x, y + (below ? 15 : -14), style)
  if (!half) return text(small(n), x, end + (below ? -28 : 18), style)
  const right = x + half + 8 + wide < W - 6
  text(small(n), x + (right ? half + 8 : -half - 8), end + (below ? -10 : 18), {
    ...style,
    align: right ? 'left' : 'right',
  })
}
// The result is as high as its point on the curve.
function tie(s, x, X, w, link) {
  const y = view.sy(w)
  if (link && y === held(s, y)) line([x, y], [x + (X - x) * link, y], marks[0], 1.8, { dash: [3, 6] })
}
function drawBars(s, numbers, film, X) {
  ends = []
  ctx.save()
  ctx.globalAlpha *= film.strong
  if (['sum', 'difference', 'times'].includes(s.rule)) drawColumns(s, numbers, film, X)
  else drawAreas(s, numbers, film, X)
  ctx.restore()
}
// Sums, differences and copies: the parts stand next to each other like stairs, and then the result.
function drawColumns(s, [u, v, w], { carry, build, link }, X) {
  const [left, right] = narrow() ? [border() + 6, W - 8] : [border() + 14, W - 14],
    gap = narrow() ? 8 : 20,
    wide = min(56, (right - left - gap) / 3),
    start = (left + right - gap - 3 * wide) / 2,
    // The middle of every column
    [one, two, last] = [0.5, 1.5, 2.5].map((i) => start + i * wide + (i > 2 ? gap : 0)),
    column = (x, from, to, mark, open = 1) =>
      block(x - max(1, (wide / 2) * open), x + max(1, (wide / 2) * open), from, to, mark),
    // On its way from the curve, a height is only a line. It opens where it arrives.
    carried = (p, x, lift, tall, mark) =>
      real(tall) && p && column(X + (x - X) * p, lift, lift + tall, mark, clamp(0, 3 * p - 2, 1)),
    done = build === 1
  if (!real(u)) return
  tie(s, last - wide / 2, X, w, link)
  carried(carry[0], one, 0, u, 2)
  if (s.rule === 'times') {
    const many = min(40, abs(v)),
      way = sign(v)
    // One copy after the other
    for (let i = 0; i < many; i++) {
      const p = ease(carry[1], i / many, (i + 1) / many)
      if (p) column(one + (two - one) * p, way * i * u, way * min(many, i + 1) * u, 2)
    }
  }
  // g stands on top of f, or it hangs down from there.
  else if (real(v)) carried(carry[1], two, (s.rule === 'sum' ? u : u - v) * ease(carry[1], 0.4, 1), v, 1)
  if (!real(w)) return
  if (build) column(last, 0, w * build, 0)
  if (!done) return
  write(s, u, one, u, 2)
  if (s.rule !== 'times') write(s, v, two, w, 1, w < u)
  write(s, w, last, w, 0)
  for (const [name, x] of [
    ['f', one],
    [s.rule === 'times' ? '' : 'g', two],
    [title(s), last],
  ])
    text(name, x, H - margins.bottom + 4, { color: gray, size: narrow() ? 12 : 14, weight: 700 })
}
// Products, powers and quotients: two shapes with the same area. One of them is exactly 1 wide, so its
// height is its area. A product starts with the other one, and a quotient ends with it.
function drawAreas(s, [u, v, w], { carry, build, link }, X) {
  const [left, right] = narrow() ? [border() + 6, W - 14] : [border() + 14, W - 28],
    divides = s.rule === 'quotient',
    power = s.rule === 'power',
    // How wide the other one is: g, or for a power all the other f
    wideAt = power ? (x) => now(s)(x) ** (s.power - 1) : now(s, 1),
    base = power ? u ** (s.power - 1) : v
  if (!real(u) || !real(base)) return
  const [low, high] = heights(wideAt, s.x0 - close, s.x0 + close, { most: true }),
    [from, to] = [min(low, base), max(high, base)],
    gap = narrow() ? 16 : 30,
    // Numbers beside the area need some room.
    beside = divides || narrow() ? 0 : 46,
    unit = min(44, (right - left - gap - beside) / (to - from + 1)),
    // 0 ÷ 0: f and g are both tiny. The area and its base get a scale of their own, times `more`, so that
    // they can be seen: the base about half as wide as the area, and the area not higher than a third of
    // the paper. The bar of the quotient keeps the scale of the graph.
    more =
      divides && base && verdict(s).why === 'zero'
        ? clamp(
            1,
            min(0.5 / abs(base), (0.3 * (H - margins.top - margins.bottom)) / view.scale[1] / abs(u)),
            1000,
          )
        : 1,
    [tiny, wide] = [more * u, more * base],
    start = (left + right + beside - gap - (to - from + 1) * unit) / 2,
    strip = divides ? start : start + (to - from) * unit + gap,
    // The area begins at this corner, and with a negative base it goes to the left.
    corner = (divides ? start + unit + gap : start) - from * unit,
    [l, r] = [corner + min(0, wide) * unit, corner + max(0, wide) * unit],
    zero = view.sy(0),
    [side, foot] = [divides ? 0 : 2, power ? 2 : 1],
    first = divides ? strip : corner,
    area = divides ? 2 : 0,
    // How much of the first shape is there, and how far the other one is
    open = divides ? clamp(0, 3 * carry[0] - 2, 1) : ease(build, 0, 0.35),
    p = ease(build, divides ? 0 : 0.35, 1)
  if (real(w)) tie(s, divides ? l : strip, X, w, link)
  if (open)
    block(divides ? strip : l, divides ? strip + unit * open : l + (r - l) * open, 0, tiny, area, unit)
  // On its way, the shape gets wider or narrower, but its area stays the same.
  if (p && !Number.isNaN(w)) {
    const [a, b] = divides ? [1, abs(wide)] : [abs(base), 1],
      across = a ** (1 - p) * b ** p,
      tall = base > 0 ? (divides ? tiny : w) / across : tiny + (w - tiny) * p,
      x = divides ? strip + (l - strip) * p : l + (strip - l) * p
    block(x, x + across * unit, 0, clamp(-1e9, tall, 1e9), area, unit)
  }
  // The height of f comes first, and then the height of g lies down and becomes the base.
  const x = X + (first - X) * carry[0]
  if (carry[0]) line([x, zero], [x, view.sy(u)], marks[2], 5)
  if (carry[1]) {
    const turn = (PI / 2) * (1 - carry[1]),
      long = base * (view.scale[1] + (unit - view.scale[1]) * carry[1]),
      x = X + (corner - X) * carry[1]
    line([x, zero], [x + long * Math.cos(turn), zero - long * Math.sin(turn)], marks[foot], 5)
  }
  if (build < 1) return
  const middle = (l + r) / 2,
    tall = divides ? w : u
  if (Number.isNaN(w)) return
  if (divides) line([l, zero], [l, clamp(-40, view.sy(w), H + 40)], marks[0], 5)
  write(s, 1, strip + unit / 2, 0, 3, (divides ? u : w) >= 0)
  write(s, divides ? u : w, strip + unit / 2, divides ? tiny : w, area, undefined, unit / 2)
  if (more > 1.5) {
    // The badge stands beyond the number of the area, on the side where the area is.
    const wide = textWidth('× ' + Math.round(more), { size: 22, weight: 800 }),
      way = u < 0 ? 1 : -1
    closer(log10(more), 0, [
      min(strip + unit / 2 - wide / 2, l - 24 - wide),
      clamp(margins.top + 90, view.sy(tiny) + way * 46, H - margins.bottom - 24),
    ])
  }
  write(s, base, middle, 0, foot, tall >= 0)
  if (!beside) return write(s, tall, middle, tall, side, undefined, max(1, (r - l) / 2))
  // The height stands beside its edge, and the area is inside.
  const y = view.sy(u),
    half = (zero + y) / 2
  const number = { color: words[2], size: 16, weight: 760 },
    room = textWidth(small(u), number),
    // It lies on the other side if a long number would leave the paper.
    [roomRight, roomLeft] = [corner + 9 + room < W - 6, corner - 9 - room > border() - 20],
    after = base < 0 ? roomRight || !roomLeft : !roomLeft && roomRight
  text(small(u), corner + (after ? 9 : -9), u < 0 ? max(half, zero + 12) : min(half, zero - 12), {
    ...number,
    align: after ? 'left' : 'right',
  })
  if (r - l > 62 && abs(y - zero) > 26)
    text(small(w), middle, half, { color: words[0], size: 16, weight: 760 })
}
// The calculation of every round. Its numbers fly up from the bars.
function drawSlip(s) {
  const { t } = s,
    { L, M, T, why } = verdict(s),
    list = why ? flights.slice(0, -1) : flights,
    i = list.findLastIndex((start) => t >= start)
  if (i < 0) return
  const way = wayOf(s),
    first = begins(s),
    done = i === 4,
    numbers = done
      ? [L.limit, M.limit, T.limit]
      : heightsAt(s, s.x0 + way * min(first, [first, ...stops][i])),
    [u, v, w] = numbers,
    p = (t - list[i]) / 0.6,
    parts = [
      ...pieces(s, [u, v], done ? [word(L), word(M)] : undefined),
      { text: ` ${equals([u], [v], [w])} ` },
      { text: small(w), mark: 0 },
    ],
    spots = slip(
      parts.map((part) => ({
        ...part,
        color: words[part.mark],
        on: part.mark === undefined || p >= 1 ? 1 : 0,
      })),
    )
  parts.forEach(({ text, mark }, j) => ends[mark] && fly(text, ends[mark], spots[j], p, words[mark]))
}

// ── Questions ───────────────────────────────────────────────────────────────
const reads = (a, b) => a.replace(/\s|·/g, '') === b.replace(/\s|·/g, ''),
  // Numbers that people can add in their heads
  plainNumber = (n) => n !== undefined && Number.isInteger(n * 4) && abs(n) < 100
// 1/3 and not 0.3333
const exact = (value) => word({ limit: value, name: named({ kind: 'number', value, off: 0 }).name })
// What somebody can say who mixes up the rules, and what is wrong with it. `a` and `b` are the two
// limits as text.
const mistakes = {
  sum: ([u, v], a, b) => [
    [u * v, `That is ${a} · ${second(v, b)}. But one bar stands on top of the other one, so add them.`],
    [u - v, `That takes g away. But one bar stands on top of the other one, so add them.`],
  ],
  difference: ([u, v], a, b) => [
    [v - u, `That is g − f. The order counts: ${a} − ${second(v, b)}.`],
    [u + v, `That adds g. But here, g is taken away from f.`],
  ],
  times: ([u, k], a, b) => [
    [u, `That is f alone. But every height is multiplied by ${b}.`],
    [u + k, `That adds ${b}. But every height is multiplied by ${b}.`],
  ],
  product: ([u, v], a, b) => [
    [u + v, `That adds the sides. The area is one side times the other: ${a} · ${second(v, b)}.`],
    [u, `That is f alone. But the area is ${b} wide, not 1.`],
    [v, `That is g alone. But the area is ${a} high, not 1.`],
  ],
  quotient: ([u, v], a, b) => [
    [v / u, `Upside down: that is g ÷ f.`],
    [u * v, `That is f · g. But here, f is the area and g is its base: ${a} ÷ ${second(v, b)}.`],
    [u, `That is f alone. But the area has a base of ${b}, not of 1.`],
  ],
  power: ([u, n], a, b) => {
    // (−2)³ is (−2) · (−2) · (−2), and not 3 times −2.
    const base = a.startsWith('−') ? `(${a})` : a,
      said = `But ${base}${superscript(n)} is ${Array(n).fill(base).join(' · ')}.`
    return [
      [u * n, `That is ${a} · ${b}. ${said}`],
      [u, `That is f alone. ${said}`],
    ]
  },
}
const because = {
  sum: 'Both bars settle, so their sum settles, too',
  difference: 'Both bars settle, so what is left settles, too',
  times: 'Every height is multiplied by k, and so is the limit',
  product: 'Both sides of the area settle, so the area settles, too',
  quotient: 'The area settles and so does its base. So the height settles, too',
  power: 'Both sides of the area settle, so the area settles, too',
}
function answers(s) {
  const { L, M, T, why } = verdict(s)
  if (why) {
    const example = lawless.find(
      ({ rule, text, g, x0 }) => rule === s.rule && x0 === s.x0 && reads(text, s.text) && reads(g, s.g),
    )
    return guesses[example?.name] ?? plain(whole(s), s.x0, title(s))
  }
  if (![L.limit, M.limit].every(plainNumber) || abs(T.limit) > 2000) return null
  const [a, b] = [word(L), word(M)],
    right = T.limit,
    line = pieces(s, [L.limit, M.limit], [a, b])
      .map(({ text }) => text)
      .join(''),
    list = [[right, `${because[s.rule]}: ${line} ${equals([right])} ${small(right)}.`, true]]
  for (const [n, says] of mistakes[s.rule]([L.limit, M.limit], a, b))
    if (list.length < 3 && real(n) && !list.some(([m]) => abs(m - n) < 1e-9)) list.push([n, says])
  return [
    ...list.sort(([a], [b]) => a - b).map(([n, ...rest]) => [exact(n), ...rest]),
    [
      'no limit',
      `${pair(s) ? 'f and g both settle' : 'f settles'}. Then ${title(s)} cannot do anything else.`,
    ],
  ]
}
// The first of these places that is good, starting at the one that is open. There, `f` heads for 0. One
// look next to each place is enough to skip most of them.
const find = (s, f, good) =>
  Array.from({ length: 41 }, (_, i) => s.x0 + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 0.5)
    .filter((x0) => sides.some((way) => abs(f(x0 + way * 1e-6)) < 1e-4))
    .slice(0, 5)
    .find((x0) => good(verdict({ ...s, x0 })))
const same = (s) => find(s, whole(s).f, even),
  silent = (s) => find(s, known(s, 'g').f, zero),
  twice = (s) => -2 * verdict(s).L.limit,
  fourth = (s) => verdict(s).L.limit ** 4,
  zero = ({ why }) => why === 'zero' || why === 'end',
  even = ({ why, T }) => !why && T.limit === 0
const tasks = [
  {
    first: true,
    when: (s) => !!answers(s),
    says: (s) => {
      const { L, M, why } = verdict(s),
        x = where(s.x0),
        asks = `What does ${title(s)} head for?`,
        lost = [
          [L, 'f'],
          [M, 'g'],
        ].filter(([{ limit }]) => limit === undefined)
      if (why === 'zero') return `f and g both head for 0. ${asks}`
      if (lost.length)
        return `${lost.map(([, name]) => name).join(' and ')} ${lost.length > 1 ? 'have' : 'has'} no limit at ${x}. ${asks}`
      return `f heads for ${word(L)}${pair(s) ? ` and g for ${word(M)}` : ''}. ${asks}`
    },
    chips: answers,
  },
  {
    when: (s) => s.rule === 'sum' && plainNumber(verdict(s).L.limit) && plainNumber(s.x0),
    says: () => 'Change g so that f + g heads for 10.',
    done: (s) => {
      const { L, M, T, why } = verdict(s)
      return (
        !why &&
        T.limit === 10 &&
        `${word(L)} + ${second(M.limit, word(M))} = 10. Many other functions work as well.`
      )
    },
    solve: (s) => {
      const rest = 10 - verdict(s).L.limit - s.x0
      return { g: rest ? `x ${rest < 0 ? '−' : '+'} ${abs(rest)}` : 'x' }
    },
  },
  {
    when: (s) => s.rule === 'difference' && same(s) !== undefined,
    says: () => 'Find a place where f and g head for the same number.',
    done: (s) =>
      even(verdict(s)) && `At ${where(s.x0)}, both head for ${word(verdict(s).L)}. So f − g heads for 0.`,
    solve: (s) => ({ x0: same(s) }),
  },
  {
    when: (s) =>
      s.rule === 'times' &&
      plainNumber(verdict(s).L.limit) &&
      verdict(s).L.limit !== 0 &&
      !known(s).used.includes('k'),
    says: (s) => `For which k does k · f head for ${small(twice(s))}?`,
    done: (s) =>
      abs(s.k + 2) < 1e-9 &&
      `For k = −2: ${pieces(s, [verdict(s).L.limit, s.k])
        .map(({ text }) => text)
        .join('')} = ${small(twice(s))}.`,
    solve: () => ({ k: -2 }),
  },
  {
    when: (s) => s.rule === 'product' && plainNumber(verdict(s).L.limit) && plainNumber(s.x0),
    says: () => 'Change g so that f · g heads for 0.',
    done: (s) =>
      even(verdict(s)) &&
      'If one side of an area shrinks to nothing, the area does, too. The other side just has to settle.',
    solve: (s) => ({ g: `x ${s.x0 < 0 ? '+' : '−'} ${abs(s.x0)}` }),
  },
  {
    when: (s) => s.rule === 'quotient' && verdict(s).why === 'zero' && verdict(s).T.kind !== 'none',
    says: () => 'Both head for 0. Change f so that f ÷ g heads for 5.',
    done: (s) => {
      const { why, T } = verdict(s)
      return (
        why === 'zero' &&
        T.limit === 5 &&
        'A quotient of two things that head for 0 can head for any number. Here, f shrinks just as fast as 5 · g.'
      )
    },
    solve: (s) => ({ text: `5(${s.g})` }),
  },
  {
    when: (s) => s.rule === 'quotient' && silent(s) !== undefined,
    says: () => 'Move the place to where the rule for f ÷ g says nothing.',
    done: (s) =>
      zero(verdict(s)) &&
      `At ${where(s.x0)}, g heads for 0. Nothing can be divided by 0, so the rule says nothing.`,
    solve: (s) => ({ x0: silent(s) }),
  },
  {
    when: (s) =>
      s.rule === 'power' &&
      Number.isInteger(verdict(s).L.limit) &&
      abs(verdict(s).L.limit) > 1 &&
      fourth(s) < 1000,
    says: (s) => `For which n does fⁿ head for ${small(fourth(s))}?`,
    done: (s) =>
      s.power === 4 && `For n = 4: ${second(verdict(s).L.limit, word(verdict(s).L))}⁴ = ${small(fourth(s))}.`,
    solve: () => ({ power: 4 }),
  },
  {
    when: (s) => !verdict(s).why && aim(s) < 1000,
    says: (s) =>
      `How close must x be, so that ${title(s)} is less than ${aim(s)} away from ${word(verdict(s).T)}?`,
    // Where the rule says nothing, this question is not asked, and nothing solves it by chance.
    done: (s) =>
      !s.t &&
      !verdict(s).why &&
      far(s, s.h) < aim(s) &&
      `x = ${small(xOf(s), 6)} is close enough. For any other distance, you would find an x as well.`,
    solve: (s) => ({
      h: [0.5, 0.2, 0.1, 0.05, 0.02, 0.01, 0.005, 0.002].find((h) => far(s, h) < aim(s)) ?? 0.001,
    }),
  },
  {
    // If no other question makes sense, this one always does.
    when: (s) =>
      (s.rule === 'sum' && verdict(s).why === 'f') || !tasks.slice(0, -1).some(({ when }) => when(s)),
    says: () => 'Can f + g have a limit if f and g have none? Find an example.',
    done: (s) => {
      const { L, M, T } = verdict(s)
      return (
        s.rule === 'sum' &&
        [L.limit, M.limit].every((limit) => limit === undefined) &&
        T.limit !== undefined &&
        `Yes, f and g have no limit at ${where(s.x0)}, but f + g heads for ${word(T)}.`
      )
    },
    // Whatever f does, −f does the opposite.
    solve: (s) =>
      [
        { rule: 'sum', g: `−(${s.text})` },
        { rule: 'sum', text: '|x|/x', g: '−|x|/x', x0: 0 },
      ].find((change) => tasks.at(-1).done({ ...s, ...change })),
  },
]
// How far the result is away from its limit
const far = (s, h) => abs(heightsAt(s, s.x0 + wayOf(s) * h)[2] - verdict(s).T.limit),
  // So close should it come. That is 0.01, but more if the curve is steep.
  aim = (s) => 10 ** max(-2, Math.floor(Math.log10(far(s, 1e-3))) + 1)

// ── Python ──────────────────────────────────────────────────────────────────
export function lawsCode(s) {
  const { own, op } = rules[s.rule],
    two = pair(s),
    parts = [known(s), ...(two ? [known(s, 'g')] : [])],
    used = constants.filter(
      (name) => parts.some(({ used }) => used.includes(name)) || (name === 'k' && s.rule === 'times'),
    ),
    way = wayOf(s),
    result = own ? (own === 'k' ? 'k * f' : `f ** ${s.power}`) : `f ${op} g`,
    names = two ? ['f', 'g', 'result'] : ['f', 'result'],
    { way: one, T } = verdict(s),
    // Without a height, there is nothing to print.
    steps = rows.filter((h) => heightsAt(s, s.x0 + way * h).every(real)),
    begin = `import sympy as sp

x = sp.symbols("x", real=True)
${used.length ? `${used.join(', ')} = ${used.map((name) => +s[name].toFixed(4)).join(', ')}\n` : ''}${parts.map(({ tree }, i) => `${'fg'[i]} = ${python(tree)}`).join('\n')}
x0 = ${pythonPlace(s.x0)}   # the place
`
  if (T.kind === 'none')
    return begin + `\nprint("${result} has no heights next to x0, so there is nothing to find.")`
  return `${begin}result = ${result}

# x comes closer and closer. Every row is plain arithmetic.
print("x         ${names
    .map((name) => name.padEnd(14))
    .join('')
    .trimEnd()}")
for h in [${steps.join(', ')}]:
    row = [sp.sympify(part).subs(x, x0 ${way < 0 ? '-' : '+'} h) for part in (${names.join(', ')})]
    print(f"{float(x0) ${way < 0 ? '-' : '+'} h:<10.6g}" + "".join(f"{float(n):<14.7g}" for n in row))

# SymPy works with the formulas and finds the exact limits.
def limit(part):
    ${
      one
        ? `found = sp.limit(part, x, x0, "${one < 0 ? '-' : '+'}")`
        : `left, right = [sp.limit(part, x, x0, side) for side in "-+"]
    found = left if left == right else f"{left} from the left, {right} from the right"`
    }
    # Waves that never settle are no limit, even if both sides show the same waves.
    if isinstance(found, sp.AccumBounds):
        return f"no limit, it swings between {found.min} and {found.max}"
    return found

${names.map((name) => `print("${name}:", limit(${name}))`).join('\n')}`
}
