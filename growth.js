// Functions, the tab Growth: growing means that every equal step multiplies by the same number. Chop the year cuts the
// year into more and more pieces, and a dollar at 100% settles on e. Straighten it squeezes the tall part of the y-axis
// until growth is a straight line, which is what a log axis is. The numbers are in growth.mjs, the films in
// growthfilm.js and the paper in growthdraw.js.
import { marks, words, clamp, handle } from './paper.js'
import { $, layer, formulaBox, measures, facts, put, reopen } from './lesson.js'
import { Mistake } from './functions.mjs'
import { growth as bank } from './guesses.mjs'
import { balance, simple, doubling, unsqueeze, geometric, slopeAt, ways } from './growth.mjs'
import {
  yearLook,
  yearEnd,
  isFirst,
  locked,
  yearStops,
  axisLook,
  axisPlan,
  axisStops,
  axisAdopt,
  usesAB,
  cuts,
} from './growthfilm.js'
import { drawYear, drawAxis, useGrips, money, named, lnOf } from './growthdraw.js'
import {
  now,
  dial,
  bindDial,
  bindLayer,
  begin,
  touch,
  small,
  equals,
  playing,
  pythonStart,
} from './calculus.js'

export const drawGrowth = (s) => (s.how === 'axis' ? drawAxis(s) : drawYear(s))
const { abs, log, round, min } = Math,
  real = Number.isFinite

// `how` is the picture: Chop the year or Straighten it. The money of the first one is the start, the rate as a decimal
// number (6% is 0.06), the whole years, and the ways to pay a year, with ∞ for all the time. The second one has the
// squeeze p, and the height that its last film looks for (0 for the usual one).
export const start = {
  how: 'year',
  money: 1,
  rate: 1,
  years: 1,
  pieces: 1,
  simple: false,
  doubling: false,
  squeeze: 1,
  aim: 0,
  ratios: false,
  slope0: false,
}

// ── Words and numbers ───────────────────────────────────────────────────────
// An amount that somebody has set stays as it is: $1,000 and $0.5. The result of a calculation has money digits.
const plain = (n) => '$' + n.toLocaleString('en-US', { maximumFractionDigits: 4 }),
  dollars = (n) => '$' + money(n),
  percent = (r) => small(r * 100, 4) + '%',
  yearsOf = (t) => `${t} year${t === 1 ? '' : 's'}`,
  lasting = (t) => `${small(t, 4)} year${t === 1 ? '' : 's'}`,
  how = ['once a year', 'twice a year', '4 times a year', 'every month', 'every day', 'all the time'],
  // The factor of one year: (1 + r/n)^n, or e^r for a bank that pays all the time
  factor = (r, n) => balance(1, r, n, 1)

// ── The tab ─────────────────────────────────────────────────────────────────
const pictures = (s) =>
  `<span class="pictures" role="group" aria-label="Picture">${[
    ['year', 'Chop the year'],
    ['axis', 'Straighten it'],
  ]
    .map(
      ([id, name]) =>
        `<button class="tool" data-rule="${id}" aria-pressed="${s.how === id}">${name}</button>`,
    )
    .join('')}</span>`
export function openGrowth(s) {
  begin(s, s.how === 'axis' ? axis(s) : year(s))
}
// The two buttons above the drawing. A new picture is a new tab layout, so the lesson opens it again.
function choosePicture(s) {
  document.querySelectorAll('[data-rule]').forEach((button) => {
    button.onclick = () => {
      if (button.dataset.rule === s.how) return
      touch(s, { how: button.dataset.rule })
      reopen()
      $(`[data-rule="${s.how}"]`).focus()
    }
  })
}
// A rate can be typed as 6, 6% or 0.06
function readRate(text) {
  const plain = text.trim().replace('−', '-'),
    digits = plain.replace(/%$/, '').trim()
  if (!/^[-+]?(\d+\.?\d*|\.\d+)$/.test(digits)) throw new Mistake('Type a rate here, such as 6, 6% or 0.06.')
  return plain.endsWith('%') || abs(digits) >= 1 ? digits / 100 : +digits
}
// The start and the years say what they want, and the start can have a $ and the commas of 1,000.
const readNumber = (wish) => (text) => {
  const plain = text
    .trim()
    .replace(/^\$/, '')
    .replace(/^\d{1,3}(,\d{3})+(\.\d*)?$/, (all) => all.replaceAll(',', ''))
  if (!/^(\d+\.?\d*|\.\d+)$/.test(plain)) throw new Mistake(wish)
  return +plain
}
const wishes = {
  money: 'Type a start between 0.1 and 1,000.',
  years: 'Type a whole number of years, from 1 to 40.',
}
// The slider of the start moves in steps of 1, 2, 5, 10 … so that its numbers stay round.
const amounts = [0.1, 0.2, 0.5, 1, 2, 5, 10, 20, 50, 100, 200, 500, 1000],
  nearest = (n) =>
    amounts.reduce((best, a, i) => (abs(log(a / n)) < abs(log(amounts[best] / n)) ? i : best), 0)

// ── Chop the year ───────────────────────────────────────────────────────────
const bankExamples = [
  { name: '$1 at 100%, 1 year (no real bank does)', money: 1, rate: 1, years: 1, pieces: 1 },
  { name: '$1,000 at 6%, 10 years', money: 1000, rate: 0.06, years: 10, pieces: 1 },
  { name: '$1,000 at 6%, 15 years', money: 1000, rate: 0.06, years: 15, pieces: 1 },
  { name: '$1,000 at 6%, 40 years, monthly', money: 1000, rate: 0.06, years: 40, pieces: 12 },
  { name: '$100 at 300%, 5 years', money: 100, rate: 3, years: 5, pieces: 1 },
  { name: '$1,000 losing 5% a year', money: 1000, rate: -0.05, years: 20, pieces: 1 },
]
// The time that the balance needs to double (or to halve), when the bank pays n times a year
const timeOf = (s) => doubling(factor(s.rate, s.pieces))

let kept
function year(s) {
  return {
    examples: { bank: ['Bank', bankExamples] },
    // The numbers of the bank belong to this picture. Choosing one must not make the function of the other picture "typed".
    pick: () => (kept = s.own),
    plain: 'Compound interest',
    label: 'Bank',
    title: (s) => `${plain(s.money)} at ${percent(s.rate)}`,
    stops: () => yearStops,
    look: () => ({
      tools:
        pictures(s) +
        layer('simple', 'Simple interest', '#68697f', s.simple) +
        layer('doubling', 'Doubling', marks[1], s.doubling),
      tip: 'Drag the orange point',
      picture:
        'The balance of a bank account over the years, as a purple curve. A ladder beside it, or above it on a phone, lists the balance after the chosen number of years for each way to pay: once a year, twice, four times, every month, every day and all the time. Paying more often makes the curve a little higher, but it never passes the dashed curve for paying all the time. The film cuts the year into more and more pieces.',
      insight,
    }),
    panel: () =>
      `<div id="numbers"></div>
      <div class="params moves">${dial('money', 'Start', 0, amounts.length - 1, 1, 0)}${dial('rate', 'Rate a year', -90, 300, 1, 0)}${dial('years', 'Years', 1, 40, 1, 1)}</div>
      <div class="ways" id="ways" role="group" aria-label="How often the bank pays"><span>Times a year</span>${ways
        .map(
          (n) =>
            `<button class="tool" data-n="${n}" aria-label="${n === Infinity ? '∞' : n}, ${how[ways.indexOf(n)]}">${n === Infinity ? '∞' : n}</button>`,
        )
        .join('')}</div>`,
    bind: bindYear,
    film: () => ({ name: 'Chop the year', end: yearEnd }),
    update: updateYear,
    adopt: (s) => ({ pieces: yearLook(s).n }),
    reveal: (s) => Object.assign(s, { pieces: 1 }),
    tasks: yearTasks,
  }
}
function bindYear(s) {
  choosePicture(s)
  bindDial(
    s,
    'money',
    () => s.money,
    (n) => {
      if (n < 0.1 || n > 1000) return wishes.money
      touch(s, { money: n })
    },
    {
      scale: (n) => nearest(n),
      back: (i) => amounts[i],
      text: (n) => small(n, 4),
      read: readNumber(wishes.money),
    },
  )
  bindDial(
    s,
    'rate',
    () => s.rate,
    (r) => {
      if (r < -0.9 || r > 3) return 'Stay between −90% and 300%.'
      touch(s, { rate: r })
    },
    { scale: (r) => round(r * 100), back: (n) => n / 100, text: percent, read: readRate },
  )
  bindDial(
    s,
    'years',
    () => s.years,
    (t) => {
      if (t < 1 || t > 40 || t !== round(t)) return wishes.years
      touch(s, { years: t })
    },
    { read: readNumber(wishes.years) },
  )
  for (const id of ['simple', 'doubling']) bindLayer(s, id)
  $('#ways').onclick = (e) => {
    const button = e.target.closest('button')
    if (button && !button.disabled) touch(s, { pieces: +button.dataset.n })
  }
  useGrips([handle('Time', marks[0], (x) => touch(s, { x0: clamp(0, +x.toFixed(2), s.years) }), 0.1)])
}
function updateYear(s) {
  const v = yearLook(s),
    { money: P, rate: r, years: t } = s,
    n = v.n,
    f = factor(r, n),
    end = balance(P, r, n, t),
    lock = locked(s),
    T = doubling(f),
    kind = r < 0 ? 'Halving' : 'Doubling',
    digits = playing() ? 2 : 4
  s.x0 = clamp(0, s.x0, t)
  if (kept !== undefined) [s.own, kept] = [kept, undefined]
  put(
    '#numbers',
    formulaBox(`<div>y = ${raised(formulaText(s, n))}</div>`, formulaText(s, n).length + 4) +
      measures(
        ['Growth per year', `× ${small(f, digits)}`, words[1]],
        [`After ${yearsOf(t)}`, money(end, playing() ? 2 : undefined), words[0]],
      ) +
      facts([`${kind} time`, T > 0 && real(T) ? lasting(T) : 'never']),
  )
  const buttons = [...$('#ways').querySelectorAll('button')]
  buttons.forEach((button) => {
    button.setAttribute('aria-pressed', +button.dataset.n === n)
    button.disabled = lock
  })
  // People who listen hear the numbers after the caption, when nothing moves, and where the handle stands. In a film, the
  // caption is enough.
  const heard = v.film
    ? ''
    : `<span class="unseen"> ${s.x0 < t ? `At ${yearsOf(+s.x0.toFixed(2))} the balance is ${dollars(balance(P, r, n, s.x0))}. ` : ''}Growth per year × ${small(f, 4)}. ${kind} time ${T > 0 && real(T) ? yearsOf(+T.toPrecision(5)) : 'never'}.</span>`
  return {
    state: yearCaption(s, v) + heard,
    tip: lock ? 'Guess first' : 'Drag the orange point',
    warn: false,
    code: yearCode(s),
  }
}
// Set b^x with a real exponent. People who listen, or copy the text, still get the ^ and its brackets.
const raised = (text) =>
  text.replace(
    /\^(\(?)([\w·]+(?:\.\w+)*)(\)?)/g,
    (_, open, power, close) =>
      `<sup><span class="unseen">^${open}</span>${power}${open && `<span class="unseen">${close}</span>`}</sup>${open ? '' : close}`,
  )
const formulaText = (s, n) => {
  const { money: P, rate: r } = s,
    head = P === 1 ? '' : small(P, 4) + ' · '
  // At the rate 0 nothing changes, whatever the bank does.
  if (r === 0) return small(P, 4)
  return n === Infinity
    ? `${head}e^${r === 1 ? 'x' : `(${small(r, 4)}x)`}`
    : n === 1
      ? `${head}${small(1 + r, 4)}^x`
      : `${head}(1 ${r < 0 ? '−' : '+'} ${small(abs(r), 4)} ÷ ${n})^(${n}x)`
}
function yearCaption(s, v) {
  const { money: P, rate: r, years: t, pieces: n } = s,
    pay = (m) => `${percent(r / m)}`
  if (!v.film)
    return `${plain(P)} ${r < 0 ? 'shrinks' : r ? 'grows' : 'stays'} to ${dollars(balance(P, r, n, t))} in ${yearsOf(t)}, paid ${how[ways.indexOf(n)]}.`.replace(
      'stays to',
      'stays at',
    )
  if (v.scene < 0) return 'A bank pays interest. Let it pay more and more often.'
  if (v.scene < cuts.length) {
    // What the payments are paid on depends on the sign of the rate: a larger balance, a smaller one, or the same.
    const m = cuts[v.scene],
      on = r > 0 ? 'a larger' : r < 0 ? 'a smaller' : 'the same',
      times = [
        `Once a year: ${pay(m)} of the balance.`,
        `Twice a year: ${pay(m)} each time${r > 0 ? ', and the first one earns interest too' : r < 0 ? ', the second one on a smaller balance' : ''}.`,
        `4 times a year: ${pay(m)} each time, always on ${on} balance.`,
        `Every month: ${pay(m)} each time, always on ${on} balance.`,
        `Every day: ${pay(m)} each time. The curve is almost smooth.`,
      ]
    return times[v.scene]
  }
  if (v.scene === 5) return 'Cut finer and finer: the balance settles on this curve.'
  return isFirst(s)
    ? 'The most that $1 can become in a year at 100% is $2.71828…, the number e.'
    : `No way of paying beats ${dollars(balance(P, r, Infinity, t))} ${equals([balance(P, r, Infinity, t), 2])} ${plain(P)} · e^${small(r * t, 4)}.`
}

// ── Questions of Chop the year ──────────────────────────────────────────────
// The numbers in a question are the ones on the page, so that every example has its questions.
const yearTasks = [
  {
    key: 'second',
    first: true,
    when: isFirst,
    says: () => '$1 earns 100% a year. How much is it after a year if the bank pays every second?',
    chips: () => bank.second,
    start: (s) => Object.assign(s, { pieces: 1 }),
  },
  {
    when: (s) => s.rate > 0 && s.years >= 2,
    start: (s) => Object.assign(s, { simple: false, pieces: 1 }),
    says: (s) =>
      `Turn on Simple interest. It adds ${percent(s.rate)} of ${plain(s.money)} every year. How far above this line is the balance after ${yearsOf(s.years)}?`,
    done: (s) => {
      const [line, curve] = [simple(s.money, s.rate, s.years), balance(s.money, s.rate, 1, s.years)]
      return (
        s.simple &&
        `Simple interest gives ${dollars(line)}. With interest on interest, the balance is ${dollars(curve)}: ${dollars(curve - line)} more. ${percent(s.rate)} for ${yearsOf(s.years)} does not add ${percent(s.rate * s.years)}.`
      )
    },
    solve: () => ({ simple: true }),
  },
  {
    when: (s) => s.rate > 0 && timeOf(s) <= 0.9 * s.years,
    says: (s) =>
      `Drag the orange point up to ${dollars(2 * s.money)}, twice the start. After how many years?`,
    // The point starts at 0, where it is never an answer, whatever the bank pays.
    start: (s) => Object.assign(s, { x0: 0 }),
    done: (s) => {
      const T = timeOf(s),
        rule = 72 / (100 * s.rate),
        { pieces: n, rate: r } = s,
        // The base of the time, written the way it is made, so that nothing in it is rounded
        base =
          n === Infinity
            ? small(r, 4)
            : n === 1
              ? `ln ${small(1 + r, 5)}`
              : `(${n} · ln (1 + ${small(r, 4)} ÷ ${n}))`
      return (
        !s.t &&
        // The keys move the point by a tenth of a year, so half of that is close enough.
        (abs(s.x0 - T) <= 0.05 + 1e-9 || abs(balance(s.money, r, n, s.x0) - 2 * s.money) < 0.015 * s.money) &&
        `About ${yearsOf(+T.toFixed(1))}. The rule of 72 says 72 ÷ ${small(100 * r, 4)} ${equals([rule, 3])} ${small(rule, 3)}${abs(rule - T) < 0.05 * T ? ': close, but' : ', which is not close here. It is'} only a rule of thumb. Exactly, it is ln 2 ÷ ${base} ${equals([T, 4])} ${lasting(T)}.`
      )
    },
    solve: (s) => ({ x0: +timeOf(s).toFixed(2) }),
  },
  {
    when: (s) => s.rate > 0,
    says: () =>
      'Try paying 1, 12 and ∞ times a year. How much more than yearly does paying all the time give?',
    start: (s) => Object.assign(s, { pieces: 1 }),
    done: (s) => {
      const [yearly, monthly, always] = [1, 12, Infinity].map((n) => balance(s.money, s.rate, n, s.years))
      return (
        s.pieces === Infinity &&
        `Yearly ${dollars(yearly)}, monthly ${dollars(monthly)}, all the time ${dollars(always)}: ${dollars(always - yearly)} more than yearly. No way to pay ${percent(s.rate)} can beat ${plain(s.money)} · e^${small(s.rate * s.years, 4)}.`
      )
    },
    solve: () => ({ pieces: Infinity }),
  },
  // For every other bank: the curve bends, so halfway in time is not halfway in money.
  {
    says: () => 'Drag the orange point to the middle of the time. How much is the balance there?',
    start: (s) => Object.assign(s, { x0: +(0.15 * s.years).toFixed(2) }),
    done: (s) => {
      const end = balance(s.money, s.rate, s.pieces, s.years),
        mid = balance(s.money, s.rate, s.pieces, s.years / 2)
      return (
        !s.t &&
        abs(s.x0 - s.years / 2) <= 0.04 * s.years &&
        (s.rate
          ? `After ${small(s.years / 2, 3)} years the balance is ${dollars(mid)}, less than the middle of ${dollars(s.money)} and ${dollars(end)}. A curve that bends is not a straight line.`
          : `The balance is ${dollars(s.money)} all the time, because the rate is 0.`)
      )
    },
    solve: (s) => ({ x0: s.years / 2 }),
  },
]

// ── Straighten it ───────────────────────────────────────────────────────────
const axisExamples = {
  grow: [
    'Growth',
    [
      { name: 'a·b^x', text: 'a·b^x', a: 1, b: 2 },
      { name: 'Medicine, halves every hour: (1/2)^x', text: '(1/2)^x' },
      { name: '6% a year: 1.06^x', text: '1.06^x' },
      { name: 'The number e: e^x', text: 'e^x' },
      { name: 'Tripling: 3^x', text: '3^x' },
    ],
  ],
  other: [
    'Not exponential',
    [
      { name: 'x², next to 2^x', text: 'x²' },
      { name: 'A line: 2x + 1', text: '2x + 1' },
      { name: 'A wave: sin(x)', text: 'sin(x)' },
    ],
  ],
}

function axis(s) {
  return {
    example: { text: 'a·b^x', a: 1, b: 2, squeeze: 1, aim: 0 },
    examples: axisExamples,
    row: `<label for="fx">y =</label><input id="fx" aria-describedby="oops" autocomplete="off" autocapitalize="off" spellcheck="false">`,
    stops: axisStops,
    look: () => ({
      tools:
        pictures(s) +
        layer('ratios', 'Ratios', marks[1], s.ratios) +
        layer('doubling', 'Doubling', marks[1], s.doubling) +
        layer('slope0', 'Slope', marks[0], s.slope0),
      tip: 'Drag the orange points',
      picture:
        'The graph of a function with a dot at every whole number from 0 to 6. The height axis can be squeezed: at first it is an ordinary axis, and the curve climbs faster and faster. With more squeeze, the tall heights come down, and growth by a ratio turns into a straight line. The squeeze is our own way to show how a log axis comes about. The numbers of the axis stay the true heights.',
      insight,
    }),
    panel: () =>
      `<div id="numbers"></div><div class="params moves">${dial('squeeze', 'Squeeze p', 0, 1, 0.01, 2)}</div>`,
    bind: bindAxis,
    film: (s) => ({ name: 'Straighten it', end: axisPlan(s).end }),
    update: updateAxis,
    adopt: axisAdopt,
    reveal: (s, task) => Object.assign(s, { squeeze: 1, aim: task.key === 'halves' ? 0.1 : 0 }),
    tasks: axisTasks,
  }
}
function bindAxis(s) {
  choosePicture(s)
  bindDial(
    s,
    'squeeze',
    () => axisLook(s).p,
    (p) => {
      if (p < 0 || p > 1) return 'Choose p from 0 to 1.'
      touch(s, { squeeze: p })
    },
    { text: (p) => small(p, 2), most: 1 },
  )
  for (const id of ['ratios', 'doubling', 'slope0']) bindLayer(s, id)
  // Two orange points on the curve: one sets the start a, and one sets the factor b, since it stands at x = 1.
  const height = (Y) => unsqueeze(Y, axisLook(s).p),
    keep = (v) => clamp(0.1, +v.toFixed(2), 5),
    arrows = (set) => (e) => {
      const way = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1 }[e.key]
      if (!way) return
      e.preventDefault()
      set(way * (e.shiftKey ? 0.5 : 0.1))
    },
    grips = [
      handle('Start a', marks[0], (x, Y) => touch(s, { a: keep(height(Y)), own: true }), 0.1),
      handle('Factor b', marks[0], (x, Y) => touch(s, { b: keep(height(Y) / s.a), own: true }), 0.1),
    ]
  grips[0].button.onkeydown = arrows((by) => touch(s, { a: keep(s.a + by), own: true }))
  grips[1].button.onkeydown = arrows((by) => touch(s, { b: keep(s.b + by), own: true }))
  useGrips(grips)
}
function updateAxis(s) {
  const v = axisLook(s),
    f = now(s),
    geo = geometric(f),
    plan = axisPlan(s),
    // For a·b^x the formula is exact, for any other function the slope is measured.
    m = geo ? geo.a * log(geo.b) : slopeAt(f),
    slope = real(m) ? slopeWords(geo, m) : 'does not exist',
    digits = playing() ? 2 : 4
  put(
    '#numbers',
    measures(
      ['Each step', geo ? `× ${named(geo.b, digits)}` : '—', words[1]],
      [
        geo && geo.b < 1 ? 'Halving time' : 'Doubling time',
        // Without a ratio there is no time that is the same for every doubling.
        !geo
          ? '—'
          : geo.b === 1
            ? 'never'
            : `${small(doubling(geo.b), digits)} step${doubling(geo.b) === 1 ? '' : 's'}`,
        words[1],
      ],
    ) + facts(['Slope at x = 0', slope]),
  )
  return {
    state:
      axisCaption(s, v, geo, plan) + (v.film ? '' : `<span class="unseen"> Slope at x = 0: ${slope}.</span>`),
    // Only a·b^x has points to drag.
    tip: usesAB(s) ? 'Drag the orange points' : '',
    warn: !plan.usable,
    code: axisCode(s),
  }
}
function slopeWords(geo, m) {
  if (!geo) return small(m, 4)
  return `${geo.a === 1 ? '' : small(geo.a, 4) + ' · '}${lnOf(geo.b)} ${equals([m, 4])} ${small(m, 4)}`
}
function axisCaption(s, v, geo, plan) {
  if (!plan.usable)
    return `${plan.gap < 0 ? 'A height below 0 has no place on a squeezed axis' : `There is no height at x = ${plan.gap}`}, so there is no film for this function.`
  const [p, part] = [v.p, geo?.b < 1 ? 'halving' : 'doubling']
  if (!v.film) {
    const same = geo
      ? `Every step multiplies by ${named(geo.b)}.`
      : 'The steps do not all multiply by the same number.'
    return p === 1
      ? same
      : p === 0
        ? geo
          ? geo.b === 1
            ? 'p = 0: nothing grows, so the line is flat.'
            : `p = 0: every ${part} is the same distance, so growth is a line.`
          : 'p = 0: the squeezed axis is a log axis.'
        : `The tall part is squeezed: p = ${small(p, 2)}.`
  }
  // One sentence for every scene of the film: the ratios, the squeeze, the slope, the steps and the lengths. At the very end
  // of a film without the last two, the slope is what the picture shows.
  return [
    geo
      ? `Each step to the right multiplies the height by ${named(geo.b)}.`
      : 'The steps do not all multiply by the same number.',
    plan.zero
      ? 'Squeeze the tall part. A height of 0 falls out below.'
      : 'Squeeze the tall part of the y-axis.',
    geo
      ? 'At x = 0, the slope of this line is ln b.'
      : now(s)(0) > 0
        ? 'This is the slope of the curve at x = 0, as the axis shows it.'
        : 'The height 0 is out of sight now, so no tangent can be drawn at x = 0.',
    'How many steps reach a height? The line tells.',
    'Lengths add where numbers multiply.',
  ][min(v.scene, plan.marks.length - 2)]
}

// ── Questions of Straighten it ──────────────────────────────────────────────
const is = (geo, a, b) => !!geo && abs(geo.a - a) < 1e-9 && abs(geo.b - b) < 1e-9,
  axisTasks = [
    {
      first: true,
      when: (s) => !geometric(now(s)),
      says: () =>
        'The steps do not all multiply by the same number. Can you change the function so that they do?',
      done: (s) =>
        !!geometric(now(s)) && 'Now every step multiplies by the same number. That is exponential growth.',
      solve: () => ({ text: 'a·b^x', a: 1, b: 2, own: true }),
    },
    {
      key: 'squeeze',
      first: true,
      when: (s) => is(geometric(now(s)), 1, 2),
      says: () => 'What happens to y = 2^x on a fully squeezed y-axis?',
      chips: () => bank.squeeze,
    },
    {
      when: usesAB,
      start: (s) => Object.assign(s, { slope0: false }),
      says: () => 'Set a = 1 and turn on Slope. Move b until the slope at x = 0 is 1. Which base is it?',
      done: (s) => {
        const geo = geometric(now(s))
        return (
          !s.t &&
          s.slope0 &&
          is(geo, 1, geo?.b) &&
          abs(log(geo.b) - 1) < 0.02 &&
          `b = ${small(geo.b, 4)} gives the slope ln b ≈ ${small(log(geo.b), 4)}. It is exactly 1 for b = e = 2.71828… Then the slope everywhere is the height: eˣ is its own slope.`
        )
      },
      solve: () => ({ a: 1, b: 2.7, slope0: true }),
    },
    {
      key: 'halves',
      when: (s) => is(geometric(now(s)), 1, 0.5),
      says: () => 'A medicine halves every hour. After how many whole hours is less than 10% left?',
      chips: () => bank.halves,
    },
    {
      when: usesAB,
      start: (s) => Object.assign(s, { squeeze: 1 }),
      says: () => 'Squeeze the axis all the way, to p = 0. Choose b so that the straight line has slope 1.',
      done: (s) => {
        const geo = geometric(now(s))
        return (
          !s.t &&
          s.squeeze < 0.02 &&
          !!geo &&
          abs(log(geo.b) - 1) < 0.02 &&
          'The line has slope ln b. It is 1 for b = e = 2.71828…'
        )
      },
      solve: () => ({ squeeze: 0, b: 2.7 }),
    },
    // For every other exponential growth, such as 3^x or 1.06^x, which have no points to move
    {
      when: (s) => !!geometric(now(s)) && !usesAB(s),
      start: (s) => Object.assign(s, { squeeze: 1 }),
      says: () => 'Squeeze the axis all the way, to p = 0. How much does each step add now?',
      done: (s) => {
        const geo = geometric(now(s))
        return (
          !s.t &&
          s.squeeze < 0.02 &&
          !!geo &&
          `Each step adds the same ${lnOf(geo.b)} ${equals([log(geo.b), 4])} ${small(log(geo.b), 4)}. That is the slope of the line.`
        )
      },
      solve: () => ({ squeeze: 0 }),
    },
  ]

// ── Python ──────────────────────────────────────────────────────────────────
function yearCode(s) {
  const { money: P, rate: r, years: t } = s,
    [p, rate] = [+P.toPrecision(6), +r.toPrecision(6)]
  return `import numpy as np

# Example numbers, not advice about money
P, r, t = ${p}, ${rate}, ${t}   # the start, the rate a year as a decimal number, the years
for n in [1, 2, 4, 12, 365]:
    print(f'n = {n:>3}: {P * (1 + r / n)**(n * t):12.2f}')
print('all the time:', round(P * np.exp(r * t), 2))
${r > 0 ? "print('simple interest:', round(P * (1 + r * t), 2), '  (no interest on interest)')\n" : ''}${r === 0 ? "print('r = 0: nothing grows, so there is no doubling time')" : `print('${r < 0 ? 'halving' : 'doubling'} time, paid once a year:', round(np.log(2) / abs(np.log(1 + r)), 4), 'years')`}
n = np.array([1, 2, 4, 12, 365, 10**6])
print('(1 + 1/n)^n:', np.round((1 + 1 / n)**n, 6), '  e =', round(np.e, 6))`
}
function axisCode(s) {
  return `${pythonStart(s)}
import numpy as np

def at(k):
    try:
        with np.errstate(all="ignore"):
            return float(height(k))
    except ZeroDivisionError:
        return float("nan")

y = np.array([at(k) for k in range(7)])
with np.errstate(all="ignore"):
    print("heights :", np.round(y, 4))
    print("ratios  :", np.round(y[1:] / y[:-1], 4))   # the same number every time: exponential growth
    if (y > 0).all():
        for p in [1, 0.5, 1e-9]:   # the axis squeezed by p: 1 + (y^p - 1) / p
            print(f"squeezed, p = {p}:", np.round(1 + (y**p - 1) / p, 2))
slope = sp.N(sp.diff(f, x).subs(x, 0), 6)
print("slope at x = 0:", slope if slope.is_finite else "does not exist")`
}
export const growthCode = (s) => (s.how === 'axis' ? axisCode(s) : yearCode(s))

const insight = raised(`<h2>Growing means multiplying</h2>
<p>A quantity <strong>grows exponentially</strong> when every step of the same size multiplies it by the same number b. After x steps, <span class="math">y = a · b^x</span>. Doubling gives 1, 2, 4, 8, 16, and adding the same amount every step gives 1, 2, 3, 4, 5. The first kind of growth takes off, and the second one is a straight line.</p>
<p><strong>Interest on interest.</strong> A bank that pays the rate r (6% is 0.06) once a year multiplies the balance by 1 + r. So $1,000 at 6% is worth 1000 · 1.06^10 ≈ $1,790.85 after 10 years, not $1,600. Simple interest would add the same $60 every year, and its balance is a line. With compound interest, every payment also earns interest. If the bank pays n times a year, the balance after t years is <span class="math">P(1 + r ÷ n)^(n·t)</span>. The curve in the picture is this formula. A real bank adds the interest at its payments only, which is the staircase of the film.</p>
<p><strong>The number e.</strong> Cut the year into more and more pieces. For $1 at 100% a year (no real bank pays that much), the balance after a year is (1 + 1/n)ⁿ: about 2, 2.25, 2.44, 2.61 and 2.71 for 1, 2, 4, 12 and 365 payments. Every cut helps a bit less than the one before, and the numbers settle: they never pass <strong>e = 2.71828…</strong> Paying all the time gives <span class="math">P · e^(r·t)</span>, the most that any way of paying can reach. Why r·t? Cut the year into n = r·m pieces. Then (1 + r ÷ n)ⁿ = ((1 + 1 ÷ m)^m)^r, and the inside settles on e, so the whole settles on e^r.</p>
<p><strong>How long to double?</strong> The balance doubles when b^T = 2, so <span class="math">T = ln 2 ÷ ln b</span>. That is the logarithm of 2 to the base b, <span class="math">log<sub>b</sub> 2</span>: how many steps of × b make × 2. At 6% that is ln 2 ÷ ln 1.06 ≈ 11.8957 years. The rule of 72 says 72 ÷ 6 = 12: a rule of thumb that works well for rates from about 4% to 10%, but it is not exact. A factor below 1 halves instead, and for b = 1 nothing grows, so there is no doubling time.</p>
<p><strong>A straight line.</strong> The second picture is our own way to show how a log axis comes about. Draw a height y at <span class="math">1 + (y^p − 1) ÷ p</span>. With p = 1 nothing changes. When p comes down to 0, the tall heights are squeezed more and more, and what is left is <span class="math">1 + ln y</span>: on this axis, every doubling is the same distance. Then exponential growth is a straight line, and its slope is ln b. The numbers on the axis stay the true heights. A height of 0 or below has no place on such an axis, because the log of it does not exist.</p>
<p><strong>What a logarithm is for.</strong> It answers “how many steps?”. Three doublings take 1 to 8, so log₂ 8 = 3, and about 1.585 doublings take 1 to 3, so log₂ 3 ≈ 1.585. Lengths on the squeezed axis add where heights multiply: ln 3 + ln 5 = ln 15. The slope of b^x at x = 0 is ln b. For b = e it is 1, and then the slope everywhere is the height: eˣ is its own slope. That is why e is the natural base.</p>
<p>All the amounts on this page are examples, not advice about money.</p>`)
