// Solve one to three equations. Straight lines and planes take the steps in equations.mjs, and
// two curves those in pairs.mjs. With one variable, the sides can also be curves with x² and
// x³, and their steps are found here.
import { Fraction, whole, powers, gap, read, part, write, toRow, solveOne, solveRows } from './equations.mjs'
import { solvePair } from './pairs.mjs'

export function solve(texts) {
  const letters = ['x', 'y', 'z'].slice(0, texts.length),
    sums = texts.map((text) => read(text, letters))
  if (letters.length < 2) return { letters, sums, ...solveSides(sums[0]) }
  if (sums.some((sum) => Object.keys(gap(sum)).some((name) => name.length > 1)))
    return { letters, sums, ...solvePair(sums) }
  const rows = sums.map((sum) => toRow(sum, letters))
  return { letters, sums, rows, ...solveRows(rows, letters) }
}

// ── Lists ───────────────────────────────────────────────────────────────────
// Here a side is a list of numbers: how many ones, how many x, how many x² and x³.
const names = ['', 'x', 'xx', 'xxx'],
  zero = whole(0),
  minusOne = whole(-1)
const list = (sum) => names.map((name) => sum[name] ?? zero),
  sum = (side) =>
    Object.fromEntries(names.map((name, k) => [name, side[k] ?? zero]).filter(([, n]) => !n.zero)),
  say = (side) => write(sum(side), powers),
  plus = (a, b, share = whole(1)) => a.map((n, k) => n.plus(b[k].times(share))),
  times = (side, by) => side.map((n) => n.times(by)),
  // The highest power that is left, or −1 when nothing is left
  degree = (side) => side.findLastIndex((n) => !n.zero),
  // What a side is worth for this x
  worth = (side, x) => side.reduceRight((all, n) => all.times(x).plus(n), zero),
  number = (side, x) => side.reduceRight((all, n) => all * x + Number(n), 0)
export const degreeOf = ({ left, right }) => Math.max(1, degree(list(left)), degree(list(right)))

// The square root or the cube root of a fraction, if that is a fraction as well
function root(n, power) {
  const [top, bottom] = [n.top, n.bottom].map((m) => {
    const near = BigInt(Math.round(Math.min(Number(m) ** (1 / power), 1e15)))
    return [near - 1n, near, near + 1n].find((r) => r >= 0n && r ** BigInt(power) === m)
  })
  return top === undefined || bottom === undefined ? null : new Fraction(top, bottom)
}
const signs = { 2: '√', 3: '∛' },
  under = (n, power) => signs[power] + (String(n).includes('/') ? `(${n})` : n)

// Three digits behind the point are enough to find a number on the graph.
export const about = (n) => String(+(Math.abs(n) < 1 ? n.toPrecision(3) : n.toFixed(3))).replace('-', '−')
const exactly = (value) => ({ x: Number(value), text: String(value), exact: value }),
  nearly = (x) => ({ x, text: about(x), exact: null }),
  // These spaces keep it on one line.
  named = ({ text, exact }) => `x\u00a0${exact ? '=' : '≈'}\u00a0${text}`,
  // x = 1, x = 2 or x = 3
  either = (all) =>
    all
      .map(named)
      .join(', ')
      .replace(/, ([^,]*)$/, ' or $1')

// Where a curve with x³ is 0, as decimals. Between two turns it can cross 0 only once.
function crossings(side) {
  const [c, b, a] = [1, 2, 3].map((k) => (k * Number(side[k])) / Number(side[3])),
    spread = b * b - 4 * a * c,
    turns = spread < 0 ? [] : [-1, 1].map((sign) => (-b + sign * Math.sqrt(spread)) / (2 * a)),
    far = 1 + Math.max(...side.slice(0, 3).map((n) => Math.abs(n / side[3]))),
    stops = [-far, ...turns, far],
    found = []
  for (let i = 1; i < stops.length; i++) {
    let [low, high] = [stops[i - 1], stops[i]]
    const up = number(side, high) > number(side, low)
    if (number(side, low) * number(side, high) > 0) continue
    for (let k = 0; k < 200; k++) {
      const middle = (low + high) / 2
      if (number(side, middle) > 0 === up) high = middle
      else low = middle
    }
    found.push((low + high) / 2)
  }
  return { found, turns }
}
// The simplest fraction that makes a curve with x³ and whole numbers 0
function simplestRoot(side) {
  const { found, turns } = crossings(side),
    most = Math.min(Number(side[3]), 1000)
  for (let bottom = 1; bottom <= most; bottom++) {
    const fits = [0, ...found, ...turns]
      .map((x) => new Fraction(Math.round(x * bottom) || 0, bottom))
      .filter((x) => worth(side, x).zero)
    if (fits.length) return fits.reduce((a, b) => (b.size < a.size ? b : a))
  }
  return null
}
// Where a curve with x² is 0, if fractions say it. The smaller one comes first.
function squareRoots([c, b, a]) {
  const spread = b.times(b).minus(a.times(c).times(whole(4))),
    r = spread.negative ? null : root(spread, 2)
  return r && [r.times(minusOne), r].map((n) => n.minus(b).over(a.times(whole(2))))
}
// (2x − 1) is 0 when x is ½.
const factor = (x) => [new Fraction(-x.top), new Fraction(x.bottom), zero, zero],
  bracket = (x) => (x.zero ? 'x' : `(${say(factor(x))})`)

// ── Solving ─────────────────────────────────────────────────────────────────
// Every step says what happens and how the equation looks afterwards:
//   note   what is done to both sides, such as − x or ÷ 2
//   sides  the new line, as two lists of parts. A part has a `key` and a `text`. `from`
//          are the parts of the line before that turn into it, and `add` is what the note
//          brings along. Without `sides`, the last line stays.
//   graph  one pair of curves for every answer, as { list, text }. All pairs begin the same,
//          and some drift apart later. But the answer never moves away from its x.
//   found  the answers that are known now, as pairs of an index and the key of a part. If
//          the new line has no such part, it is one of the line before.
export function solveSides({ left, right }) {
  let sides = [list(left), list(right)]
  const steps = [],
    answers = [],
    gap = plus(...sides, minusOne),
    top = degree(gap),
    // x gathers on the side that has more of it. So its number stays positive.
    home = top > 0 && gap[top].negative ? 1 : 0,
    other = 1 - home,
    order = (mine, rest) => (home ? [rest, mine] : [mine, rest]),
    lead = home ? times(gap, minusOne) : gap
  let result = '',
    reason,
    // Pairs that belong to one answer only, and whether a pair without an answer is left
    alone = {},
    dead = false
  const face = (side, text = say(side)) => ({ list: side.map(Number), text: 'y = ' + text }),
    both = (all) => all.map((side) => face(side))
  let main = both(sides)
  const note = (step) =>
    steps.push({
      ...step,
      // How many answers there are is only known at the end.
      graph: { main, alone: { ...alone } },
    })

  // The parts of both sides. `touch` tells what the note does to a part.
  const lay = (before, touch, from = (key) => [key]) =>
    sides.map((side, i) => {
      const empty = degree(side) < 0
      let some = false
      return names.toReversed().flatMap((name) => {
        const k = names.indexOf(name),
          key = i + name,
          had = before && (!before[i][k].zero || (!k && degree(before[i]) < 0)),
          add = touch(k, i),
          text = part(side[k], name, !some) || (empty && !k ? '0' : '')
        some ||= !!text
        return had || add || text ? [{ key, text, from: had ? from(key) : [], add }] : []
      })
    })
  // Add the same to both sides.
  function add(by, title, text) {
    if (degree(by) < 0) return
    const before = sides
    sides = sides.map((side) => plus(side, by))
    main = both(sides)
    note({
      title,
      text,
      note: names
        .toReversed()
        .map((name) => part(by[names.indexOf(name)], name, false))
        .filter(Boolean)
        .join(' '),
      sides: lay(before, (k) => part(by[k], names[k], false)),
    })
  }
  // Multiply both sides. To undo ½ of x, take it twice.
  function scale(by, title, text) {
    if (by.is(1)) return
    const before = sides,
      sign = by.bottom > 1n ? '÷ ' + whole(1).over(by) : '× ' + by
    sides = sides.map((side) => times(side, by))
    main = both(sides)
    note({ title, text, note: sign, sides: lay(before, (k, i) => (before[i][k].zero ? '' : sign)) })
  }
  const change = (by) =>
    by.bottom > 1n ? `Divide both sides by ${whole(1).over(by)}.` : `Multiply both sides by ${by}.`
  // “Take x away from both sides and add 4.”
  function tell(by) {
    const [less, more] = [true, false].map((negative) =>
      by.map((n) => (n.negative === negative ? n.size : zero)),
    )
    if (degree(less) < 0) return `Add ${say(more)} to both sides.`
    return `Take ${say(less)} away from both sides${degree(more) < 0 ? '' : ' and add ' + say(more)}.`
  }

  // ── The ways to an answer. Each one goes on from the sides as they are now.
  // Straight lines
  function straight() {
    const plan = solveOne({ left: sum(sides[0]), right: sum(sides[1]) })
    for (const { change, by, name, title, text } of plan.steps)
      if (change === 'divide') scale(whole(1).over(by), title, text)
      else
        add(
          names.map((n) => (n === name ? by : zero)),
          title,
          text,
        )
    if (plan.result !== 'one') return (result = plan.result)
    answers.push(exactly(plan.values.x))
    const found = [[0, other + '']]
    if (plan.steps.length) {
      steps.at(-1).found = found
      steps.at(-1).text += ` So ${named(answers[0])}.`
    } else note({ title: 'x is alone', text: `Nothing is left to do: ${named(answers[0])}.`, found })
  }
  // Letters on one side and plain numbers on the other, with one x² or x³
  function sort(power) {
    const by = times(sides[other], minusOne)
    by[0] = sides[home][0].times(minusOne)
    add(
      by,
      'Letters here, numbers there',
      tell(by) + ' The picture changes, but every crossing stays above its x.',
    )
    const count = whole(1).over(sides[home][power])
    scale(
      count,
      `One ${part(whole(1), names[power])} is left`,
      change(count) + ' Every crossing stays above its x.',
    )
  }
  // x² = 4 or x³ = 8. `at` are the places of the answers in the list.
  function plain(power, at) {
    sort(power)
    const n = sides[other][0],
      sign = signs[power]
    if (power === 2 && n.negative) return never(say(sides[home]), n)
    const r = root(n.size, power),
      size = r ? String(r) : under(n.size, power),
      far = Number(n.size) ** (1 / power),
      ends = n.zero ? [0] : power === 3 ? [n.negative ? -1 : 1] : [-1, 1],
      x = [zero, whole(1), zero, zero]
    const text = (end) => (end < 0 ? '−' : '') + size
    ends.forEach((end, i) => {
      answers[at[i]] = r ? exactly(r.times(whole(end))) : nearly(end * far)
      alone[at[i]] = order(face(x), { list: [end * far, 0, 0, 0], text: 'y = ' + text(end) })
    })
    // 2·2 = 4 and (−2)·(−2) = 4
    const proof = (x) => {
      const n = x.negative ? `(${x})` : x
      return Array(power).fill(n).join('·') + ` = ${worth([...Array(power).fill(zero), whole(1)], x)}`
    }
    note({
      title: power === 2 ? 'Take the square root' : 'Take the cube root',
      text:
        (n.zero
          ? 'Only 0 gives 0.'
          : r
            ? ends
                .map((_, i) => proof(answers[at[i]].exact))
                .reverse()
                .join(' and ') + '.'
            : `${size} is about ${about(far)}. ` +
              (power === 2 ? 'With a minus sign, it has the same square.' : 'No other number fits.')) +
        ` So ${either(ends.map((_, i) => answers[at[i]]))}.`,
      note: sign,
      sides: order(
        [{ key: home + 'x', text: 'x', from: [home + names[power]], add: sign }],
        [
          {
            key: other + '',
            text: n.zero ? '0' : power === 2 ? '±' + size : text(ends[0]),
            from: [other + ''],
            add: sign,
          },
        ],
      ),
      found: ends.map((_, i) => [at[i], other + '']),
    })
  }
  const never = (square, n) => {
    reason = `${square} = ${n} is never true, because a square is never negative.`
    return false
  }
  // x² − 2x = 1 needs one more number to be a square: (x − 1)² = 2.
  function complete(at) {
    sort(2)
    const b = sides[home][1],
      h = b.over(whole(2)),
      extra = h.times(h),
      sum = [h, whole(1), zero, zero],
      square = `(${say(sum)})²`
    add(
      [extra, zero, zero, zero],
      'Complete the square',
      `Half of ${b} is ${h}, and the square of ${h} is ${extra}. Add it to both sides.`,
    )
    const n = sides[other][0],
      [mine, rest] = [home, other].map((i) => lay(sides, () => '')[i])
    note({
      title: 'Write it as a square',
      text: `${say(sides[home])} is ${square}. Multiply the brackets out to check it.`,
      sides: order(
        [{ key: 'square', text: square, from: mine.map(({ key }) => key) }],
        [{ key: 'root', text: String(n), from: rest.map(({ key }) => key) }],
      ),
    })
    if (n.negative) return never(square, n)
    const size = under(n, 2),
      far = Math.sqrt(n),
      apart = (shift, middle) =>
        [-1, 1].forEach((end, i) => {
          alone[at[i]] = order(face([shift, whole(1), zero, zero]), {
            list: [Number(middle) + end * far, 0, 0, 0],
            text: 'y = ' + (middle.zero ? (i ? '' : '−') : `${middle} ${i ? '+' : '−'} `) + size,
          })
        })
    apart(h, zero)
    note({
      title: 'Take the square root',
      text: `${size} is about ${about(far)}. With a minus sign, it has the same square.`,
      note: '√',
      sides: order(
        [
          { key: 'x', text: 'x', from: ['square'], add: '√' },
          { key: 'plain', text: part(h, '', false), from: ['square'] },
        ],
        [{ key: 'root', text: '±' + size, from: ['root'], add: '√' }],
      ),
    })
    const middle = h.times(minusOne),
      move = part(middle, '', false)
    apart(zero, middle)
    ;[-1, 1].forEach((end, i) => (answers[at[i]] = nearly(Number(middle) + end * far)))
    note({
      title: 'x is alone',
      text: `${tell([middle, zero, zero, zero])} So ${either(at.map((k) => answers[k]))}.`,
      note: move,
      sides: order(
        [
          { key: 'x', text: 'x', from: ['x'] },
          { key: 'plain', text: '', from: ['plain'], add: move },
        ],
        [
          { key: 'middle', text: String(middle), from: [], add: move },
          { key: 'root', text: '± ' + size, from: ['root'] },
        ],
      ),
      found: at.map((k) => [k, 'root']),
    })
  }
  // Everything goes to one side, as small whole numbers.
  function toZero() {
    const by = times(sides[other], minusOne)
    add(by, '0 on one side', tell(by) + ' Now look for the places where the curve is 0.')
    const mine = sides[home],
      bottom = mine.reduce((all, n) => (all * n.bottom) / shared(all, n.bottom), 1n),
      most = mine.reduce((all, n) => shared(all, n.times(new Fraction(bottom)).top), 0n),
      count = new Fraction(bottom, most)
    scale(count, count.bottom > 1n ? 'Smaller numbers' : 'Whole numbers', change(count) + ' 0 stays 0.')
  }
  const everything = (i) => lay(sides, () => '')[i].map(({ key }) => key),
    nothing = () => [{ key: other + '', text: '0', from: [other + ''] }]
  // Two numbers with the right product and sum lead to the brackets.
  function hint([c, b, a], [p, q]) {
    if (c.zero) return 'Every part has an x, so take it out.'
    const [m, n] = [p, q].map((x) => x.times(minusOne))
    if (!a.is(1)) return 'Multiply the brackets out, and you get the same again.'
    return m.minus(n).zero
      ? `Which number, taken twice, has the product ${c} and the sum ${b}? It is ${m}.`
      : `Look for two numbers with the product ${c} and the sum ${b}. They are ${m} and ${n}.`
  }
  // One bracket for each of the numbers in `roots`. `from` tells where a bracket comes from.
  function split(roots, title, text, from) {
    const each = roots.filter((x, i) => roots.findIndex((y) => y.minus(x).zero) === i).sort((a, b) => a - b)
    each.forEach((x, i) => (answers[i] = exactly(x)))
    const brackets = each
      .map((x, i) => {
        const count = roots.filter((y) => y.minus(x).zero).length
        return { key: 'bracket' + i, text: bracket(x) + ['', '²', '³'][count - 1], from: from(x) }
      })
      // x(x + 2) is easier to read than (x + 2)x.
      .sort((a, b) => a.text.startsWith('(') - b.text.startsWith('('))
    note({ title, text, sides: order(brackets, nothing()) })
    each.forEach((x, i) => (alone[i] = order(face(factor(x)), face([zero, zero, zero, zero]))))
    note({
      title: each.length > 1 ? 'One bracket is 0' : 'The bracket is 0',
      text:
        (each.length > 1
          ? 'A product is 0 only when one of its parts is 0. '
          : 'A power is 0 only when its bracket is 0. ') + `So ${either(answers)}.`,
      found: each.map((_, i) => [i, 'bracket' + i]),
    })
  }
  // x³ and something else
  function cubic() {
    if (lead[1].zero && lead[2].zero) return plain(3, [0])
    toZero()
    const side = sides[home],
      first = simplestRoot(side)
    if (!first) {
      // No fraction fits, so a computer has to close in on the answers.
      crossings(side).found.forEach((x) => answers.push(nearly(x)))
      const some = answers.length > 1
      return note({
        title: 'Close in on the ' + (some ? 'answers' : 'answer'),
        text: `No fraction fits here. But the curve is below 0 on one side of ${some ? 'each' : 'the'} crossing and above 0 on the other. So the computer finds one digit after the other.`,
        found: answers.map((_, i) => [i, home + 'xxx']),
        close: true,
      })
    }
    // Divide by the bracket of the first answer.
    const [, d1] = factor(first),
      two = side[3].over(d1),
      one = side[2].plus(two.times(new Fraction(first.top))).over(d1),
      none = side[1].plus(one.times(new Fraction(first.top))).over(d1),
      rest = [none, one, two, zero],
      roots = squareRoots(rest),
      out = first.zero
        ? 'Every part has an x, so take it out.'
        : `Try small numbers: x = ${first} makes it 0. So one bracket is ${bracket(first)}, and division finds the other one.`
    note({
      title: first.zero ? 'Take out an x' : 'Find one answer',
      text: out,
      sides: order(
        [
          { key: 'one', text: bracket(first), from: everything(home) },
          { key: 'rest', text: `(${say(rest)})`, from: everything(home) },
        ],
        nothing(),
      ),
    })
    if (roots)
      return split([first, ...roots], 'Split the other bracket', hint(rest, roots), (x) => [
        ...(x.minus(first).zero ? ['one'] : []),
        ...(roots.some((y) => y.minus(x).zero) ? ['rest'] : []),
      ])
    // The first answer is there, and a smaller equation is left.
    const spread = one.times(one).minus(none.times(two).times(whole(4)))
    dead = spread.negative
    const far = [-1, 1].map((end) => (-one + end * Math.sqrt(Math.max(0, spread))) / (2 * two)),
      at = dead ? 0 : far.filter((x) => x < first).length
    answers[at] = exactly(first)
    alone[at] = order(face(factor(first)), face([zero, zero, zero, zero]))
    sides = order(rest, [zero, zero, zero, zero])
    main = both(sides)
    note({
      title: 'One answer is there',
      text: `A product is 0 only when one of its parts is 0. The first part gives ${named(answers[at])}. The other one is a smaller equation.`,
      sides: lay(null, () => '').map((parts, i) =>
        parts.map((p) => ({ ...p, from: i === home ? ['rest'] : [other + ''] })),
      ),
      found: [[at, 'one']],
    })
    const open = [0, 1, 2].filter((k) => k !== at).slice(0, 2)
    if ((one.zero ? plain(2, open) : complete(open)) === false) {
      note({
        title: 'No more answers',
        text: `${reason} So ${named(answers[at])} is the only answer.`,
      })
      reason = ''
    }
  }

  // The same x² and x³ on both sides cancel out.
  if (top < 2 && degreeOf({ left, right }) > 1) {
    const by = times([zero, zero, ...sides[1].slice(2)], minusOne)
    add(
      by,
      'The curves become straight',
      `${tell(by)} Both sides have the same amount of it, so only straight lines are left.`,
    )
  }
  if (top < 2) straight()
  else if (top > 2) cubic()
  else if (lead[1].zero) plain(2, [0, 1])
  else {
    const roots = squareRoots(lead)
    if (roots) {
      toZero()
      split(roots, 'Split it into brackets', hint(sides[home], roots), () => everything(home))
    } else complete([0, 1])
  }
  // Now it is clear how many pairs of curves there are.
  const count = Math.max(1, answers.length + (dead ? 1 : 0)),
    spreadOut = ({ main, alone }) => Array.from({ length: count }, (_, i) => alone[i] ?? main)
  sides = [list(left), list(right)]
  return {
    steps: steps.map((step) => ({ ...step, graph: spreadOut(step.graph) })),
    first: { sides: lay(null, () => ''), graph: spreadOut({ main: both(sides), alone: {} }) },
    answers,
    reason,
    result: result || (answers.length > 1 ? 'some' : answers.length ? 'one' : 'none'),
    values: answers.length === 1 && answers[0].exact ? { x: answers[0].exact } : {},
  }
}
const shared = (a, b) => {
  while (b) [a, b] = [b, a % b]
  return a < 0n ? -a : a
}
