// Solve two equations with x and y when at least one of them is a curve. The result is a list
// of steps, as in solve.mjs, and no step ever moves a crossing.
import { whole, gcd, gap, about, add, multiply, part, write, curves } from './equations.mjs'
import { brackets, meet, most, other, over, roots, single, small, toWhole, worth } from './meet.mjs'
import { nameOf, pairKind, say as nicest, shapeOf } from './shapes.mjs'
import { settle } from './trace.mjs'

// ── Words ───────────────────────────────────────────────────────────────────
const zero = whole(0),
  one = whole(1),
  minusOne = whole(-1),
  power = ['', '', '²', '³', '⁴'],
  // The biggest part comes first. Putting one curve into another one can give x⁴.
  names = ['xxxx', 'yyyy', ...curves],
  say = (sum) => write(sum, names),
  equation = (sides) => sides.map(say).join(' = '),
  times = (sum, n) => multiply(sum, { '': n }),
  same = (a, b) => !Object.keys(add(a, b, minusOne)).length,
  // x = 1, x = 2 or x = 3
  list = (texts, last = 'or') =>
    texts.length < 2 ? texts.join() : `${texts.slice(0, -1).join(', ')} ${last} ${texts.at(-1)}`,
  sentence = (texts) => list(texts, 'and').replace(/^./, (c) => c.toUpperCase()) + '.',
  show = ({ value, exact }) => (exact ? String(exact) : about(value)),
  // These spaces keep it on one line.
  named = (letter, n, sign = '') => `${letter}\u00a0${n.exact ? '=' : '≈'}\u00a0${sign}${show(n)}`,
  // To undo a third, multiply by 3.
  undo = ({ size: n }) => (n.top === 1n ? `multiply by ${n.bottom}` : `divide by ${n}`)

// Why an equation with squares is never true
function why(sum) {
  if (most(sum) < 2) return ''
  if (Object.keys(sum).every((name) => ['xx', 'yy', ''].includes(name)))
    return ', because a square is never negative'
  const { square } = shapeOf(sum)
  return square ? `. It is the same as ${nicest(sum, square)}, and a square is never negative` : ''
}

// A sum with numbers in the place of letters: x² + y² becomes 3² + (−4)².
function filled(sum, values) {
  let text = ''
  for (const name of [...names, '']) {
    const n = sum[name]
    if (!n) continue
    const factors = [...new Set(name)].map((letter) => {
        const count = name.split(letter).length - 1,
          value = values[letter]
        if (!value) return letter + power[count]
        const plain = value.negative
          ? !text && name.length < 2 && n.is(1)
          : count < 2 || !String(value).includes('/')
        return (plain ? `${value}` : `(${value})`) + power[count]
      }),
      size = n.size.is(1) && name ? [] : [n.size]
    // Nobody writes −0 + 1.
    if (!text && n.is(-1) && values[name]?.zero) text = '0'
    else
      text += (text ? (n.negative ? ' − ' : ' + ') : n.negative ? '−' : '') + [...size, ...factors].join('·')
  }
  return text || '0'
}

// ── Short ways ──────────────────────────────────────────────────────────────
// To lose the letter u, one equation says what u or u² is, and that goes into equation `to`.
// If that one has no u at all, there is nothing to put in.
function ways(pair) {
  const found = []
  for (const u of ['y', 'x'])
    for (const to of [0, 1]) {
      const [mine, theirs] = [pair[to], pair[1 - to]],
        having = Object.keys(theirs).filter((name) => name.includes(u))
      if (!having.length) continue
      if (!most(mine, u)) found.push({ u, to })
      else if (having.length === 1 && [u, u + u].includes(having[0])) {
        const [name] = having
        // y² = 25 − x² helps only where every y is squared.
        if (name === u || over(mine, u).every((list, k) => k % 2 === 0 || !list.length))
          found.push({ u, to, name })
      }
    }
  return found
}
// Two equations with the same big parts: take one away from the other. `by` are the numbers
// that make the big parts agree, and equation `slot` becomes what is left.
function cancels(pair) {
  const found = []
  for (const name of curves.slice(0, 5)) {
    const parts = pair.map((sum) => sum[name])
    if (!parts[0] || !parts[1]) continue
    const [m, n] = parts.map((n) => n.times(toWhole(parts))),
      by = [n.size, m.size],
      plus = m.negative !== n.negative,
      rest = add(times(pair[0], by[0]), times(pair[1], by[1]), plus ? one : minusOne),
      // 12x = 36 is nicer than −12x = −36.
      flip = !plus && !!rest[names.find((name) => rest[name])]?.negative
    // It helps only if a line is left, or a single letter.
    if (most(rest) > 1 && most(rest, 'x') && most(rest, 'y')) continue
    if (found.some((way) => same(small(way.rest), small(rest)))) continue
    for (const slot of [1, 0]) found.push({ rest: flip ? times(rest, minusOne) : rest, by, plus, flip, slot })
  }
  return found
}

// ── The film ────────────────────────────────────────────────────────────────
// Every step has a title and a text. It can also have:
//   slot, sides   equation `slot` gets a new line, as two lists of parts. A part is { key,
//                 text, from }. `from` are places like '1:0xx': in the last line of equation 1,
//                 x² on the left side. `add` is what the note brings along, and `tone` is the
//                 equation whose color the part has.
//   note, on      what happens to equation `on`, such as × 2
//   typed         the equations that are put in order where they stand
//   found         the numbers that are known now: [answer, letter, place]
//   again         every number for `letter` goes into equation `on`, and the other one comes out
//   close         the letters that the computer finds digit by digit
//   says, now     both equations after the step, for the labels and the curves
function tell(sums, answers, { u = 'y', to = 0, name, cancel, search }) {
  const v = other(u),
    on = 1 - to,
    steps = [],
    now = sums.map(gap),
    // The letters on the left and the plain number on the right
    row = ({ '': n = zero, ...left }) => [left, n.zero ? {} : { '': n.times(minusOne) }],
    // y = 2(x + 1) keeps its sides.
    ready = (sides) => sides.some((side) => ['x', 'y'].some((letter) => same(side, { [letter]: one }))),
    eqs = sums.map(({ left, right, neat }, i) =>
      neat || ready([left, right]) ? [left, right] : row(now[i]),
    ),
    says = eqs.map(equation),
    // The last line of each equation. A part `holds` the names that are in it.
    last = eqs.map((sides) => lay(sides)),
    start = { sides: [...last], says: [...says] },
    refs = (slot, parts) => parts.map(({ key }) => slot + ':' + key),
    where = (slot, name) =>
      refs(
        slot,
        last[slot].flat().filter(({ holds }) => holds.includes(name)),
      )
  // The words of a step that is told together with the next one
  let jump
  const push = (step) => steps.push({ ...step, now: [...now], says: [...says] })
  // The parts of both sides. `from` tells where the parts come from.
  function lay(sides, from = () => [], more) {
    return sides.map((side, i) => {
      let some = false
      const parts = [...names, '']
        .filter((name) => side[name])
        .map((name) => {
          const text = part(side[name], name, !some)
          some = true
          return { key: i + name, text, holds: [name], from: from(name), ...more }
        })
      return some ? parts : [{ key: i + '', text: '0', holds: [''], from: from('') }]
    })
  }
  // Write a new line for an equation.
  function line(slot, sides, step, parts = lay(sides, (name) => where(slot, name))) {
    last[slot] = parts
    eqs[slot] = sides
    push({ slot, sides: parts, on: slot, ...step })
  }

  // ── Two equations with two letters
  function order() {
    const typed = [0, 1].filter((i) => !sums[i].neat)
    if (typed.length)
      push({
        title: typed.length > 1 ? 'Put them in order' : 'Put it in order',
        text: 'Work out the brackets and collect what belongs together.',
        typed,
      })
  }
  // Two circles: x² and y² cancel out, and a straight line is left.
  function takeAway({ rest, by, plus, flip, slot }) {
    const keep = 1 - slot
    for (const i of [keep, slot]) {
      const sides = row(times(now[i], by[i]))
      if (sides.every((side, k) => same(side, eqs[i][k]))) continue
      const note = by[i].is(1) ? '' : '× ' + by[i]
      says[i] = equation(sides)
      line(
        i,
        sides,
        note
          ? {
              title: 'Make them match',
              text: `Multiply equation ${i + 1} by ${by[i]}. It is still the same curve, and now the big parts agree.`,
              note,
            }
          : {
              title: 'Letters to the left',
              text: `Bring all letters of equation ${i + 1} to the left side. It is still the same curve.`,
            },
        lay(sides, (name) => where(i, name), note && { add: note }),
      )
    }
    const gone = names.filter((name) => name.length > 1 && now[0][name] && now[1][name] && !rest[name]),
      { kind } = shapeOf(rest),
      sides = row(rest)
    now[slot] = rest
    says[slot] = equation(sides)
    line(
      slot,
      sides,
      {
        title: `${list(
          gone.map((name) => part(one, name)),
          'and',
        )} cancel${gone.length > 1 ? '' : 's'} out`,
        text:
          (plus
            ? 'Add both equations.'
            : `Take equation ${flip ? 1 : 2} away from equation ${flip ? 2 : 1}.`) +
          (kind === 'line'
            ? ' A straight line is left. A crossing fits both equations, so it lies on this line, too.'
            : kind === 'never'
              ? ''
              : ' What is left goes through the same crossings.'),
        note: plus ? '+' : '−',
        on: keep,
      },
      lay(sides, (name) => [...where(slot, name), ...where(keep, name)]),
    )
    return kind === 'never' && `${says[slot]} is never true${why(rest)}.`
  }
  // The side where u or u² stands alone, or −1
  const alone = (sides) =>
    sides.findIndex(
      (side, i) =>
        [u, u + u].some((name) => same(side, { [name]: one })) &&
        !Object.keys(sides[1 - i]).some((name) => name.includes(u)),
    )
  function isolate() {
    if (alone(eqs[on]) >= 0) return
    const { [name]: n, ...others } = now[on],
      sides = [{ [name]: one }, times(others, minusOne.over(n))],
      move = !eqs[on].some((side) => Object.keys(side).join() === name),
      todo = [move && 'move everything else to the other side', !n.size.is(1) && undo(n)].filter(Boolean)
    says[on] = equation(sides)
    line(on, sides, {
      title: part(one, name) + ' on its own',
      text: `${sentence(todo.length ? todo : ['turn all signs around'])} It is still the same ${nameOf(shapeOf(now[on]))}.`,
    })
  }
  function putIn() {
    const side = 1 - alone(eqs[on]),
      sum = eqs[on][side],
      words = say(sum),
      letter = part(one, name),
      was = nameOf(shapeOf(now[to])),
      // How often u (or u²) is in a part
      count = (key) => (key.split(u).length - 1) / name.length,
      swap = (all) =>
        Object.entries(all).reduce(
          (all, [key, n]) =>
            add(
              all,
              Array(count(key))
                .fill(sum)
                .reduce(multiply, { [key.replaceAll(u, '')]: n }),
            ),
          {},
        )
    const parts = lay(eqs[to], (key) => where(to, key)).map((parts, i) =>
      parts.map((old, k) => {
        const key = old.key.slice(1)
        if (!count(key)) return old
        const n = eqs[to][i][key],
          rest = key.replaceAll(u, ''),
          size = (n.size.is(1) ? '' : n.size) + (rest && part(one, rest)),
          // Behind a minus sign or a number, y + 5 needs brackets.
          bare = count(key) === 1 && !size && !n.negative && (!k || !/^−| /.test(words)),
          // A letter needs none at all: x² + x², and x·x.
          lone = /^[a-z]$/.test(words)
        return {
          key: old.key,
          text:
            (n.negative ? (k ? '− ' : '−') : k ? '+ ' : '') +
            size +
            (lone
              ? (rest ? '·' : '') + words + power[count(key)]
              : bare
                ? words
                : `(${words})${power[count(key)]}`),
          holds: Object.keys(swap({ [key]: n })),
          from: [...(size ? old.from : []), ...refs(on, last[on][side])],
          tone: on,
        }
      }),
    )
    const sides = eqs[to].map(swap)
    now[to] = gap({ left: sides[0], right: sides[1] })
    const lines = most(now[to]) > 0 ? roots(over(now[to], u)[0]).length : 0,
      way = v === 'x' ? 'upright line' : 'flat line'
    const title = `Put ${letter} in`,
      begin = `Equation ${on + 1} says ${letter} = ${words}, so write that for ${letter} in equation ${to + 1}`,
      becomes = `becomes ${lines > 1 ? way + 's' : (v === 'x' ? 'an ' : 'a ') + way}`
    says[to] = most(now[to]) > 0 ? equation([small(now[to]), {}]) : ''
    if (says[to] && parts.flat().reduce((all, { text }) => all + text.length + 1, 0) > 32) {
      // Nobody likes to read a very long line. So it is worked out at once.
      last[to] = parts
      eqs[to] = sides
      jump = {
        title,
        text: `${begin} and work it out. The ${was} ${lines ? becomes : 'disappears, because no crossing holds it'}.`,
      }
      return
    }
    line(
      to,
      sides,
      {
        title,
        text:
          `${begin}. The ${was} ` +
          (lines ? becomes + ', but no crossing moves.' : 'disappears, because no crossing holds it.'),
      },
      parts,
    )
  }

  // ── One equation with one letter. The result says why there is no answer.
  function solveOne() {
    const all = over(now[to], u)[0] ?? []
    if (all.length < 2) return `All letters cancel out, and ${equation(row(now[to]))} is never true.`
    const count = toWhole(all),
      tidy = all.map((n) => n.times(count)),
      [c, b, a] = tidy,
      size = all.length - 1,
      known = roots(all),
      solved = `So ${list(known.map((n) => named(v, n)))}.`,
      // The boxes that a number belongs to
      arrive = (place) =>
        known.flatMap((n, k) =>
          boxes(n).map((i) => [i, v, `${to}:${typeof place === 'string' ? place : place(k)}`]),
        ),
      both = [0, 1].map((side) => () => refs(to, last[to][side])),
      nothing = () => [{ key: '1', text: '0', holds: [''], from: both[1]() }]

    // Bring it into one of three forms: x = 3, x² = 9 or x² + x − 12 = 0.
    const pure = size < 2 || (size < 3 && b.zero),
      sides = pure
        ? [{ [v.repeat(size)]: one }, single([all[0].times(minusOne).over(all[size])], v)]
        : [single(tidy, v), {}],
      typed = last[to].flat(),
      open = typed.some(({ tone }) => tone !== undefined)
    if (open || !eqs[to].every((side, i) => same(side, sides[i]))) {
      const by = pure ? all[size].size : one.over(count).size,
        todo = [
          typed.some(({ text }) => text.includes('(')) && 'work out the brackets',
          pure ? 'bring all numbers to the other side' : 'bring everything to one side',
          !by.is(1) && (pure || by.top === 1n || by.bottom === 1n ? undo(by) : 'make all numbers whole'),
        ].filter(Boolean)
      says[to] = size < 2 ? named(v, known[0]) : equation(sides)
      line(
        to,
        sides,
        {
          title: size < 2 ? v + ' is alone' : 'Tidy up',
          ...jump,
          text: (jump?.text ?? sentence(todo)) + (size < 2 ? ' ' + solved : ''),
          ...(size < 2 && { found: arrive('1') }),
        },
        lay(sides, (name) => {
          const old = typed.filter(({ holds }) => holds.includes(name)),
            // A number can come from everywhere.
            parts = old.length ? old : typed
          return jump ? [...new Set(parts.flatMap(({ from }) => from))] : refs(to, parts)
        }),
      )
    } else if (size < 2)
      push({
        title: v + ' is alone',
        text: `There is no ${u} in equation ${to + 1}, so it tells ${v} at once. ${solved}`,
        found: arrive('1'),
      })
    if (size < 2) return ''

    if (pure) {
      const n = sides[1][''] ?? zero
      if (n.negative) return `${part(one, v + v)} = ${n} is never true, because a square is never negative.`
      const [end] = known.slice(-1),
        word = end.exact ? String(end.exact) : '√' + (String(n).includes('/') ? `(${n})` : n)
      line(
        to,
        sides,
        {
          title: 'Take the square root',
          text:
            (n.zero
              ? 'Only 0 gives 0. '
              : end.exact
                ? `${filled({ xx: one }, { x: end.exact })} = ${n}, and with a minus sign it is the same. `
                : `${word} is about ${show(end)}. With a minus sign, it has the same square. `) + solved,
          note: '√',
          found: arrive('1root'),
        },
        [
          [{ key: '0root', text: v, holds: [], from: both[0](), add: '√' }],
          [{ key: '1root', text: (n.zero ? '' : '±') + word, holds: [], from: both[1](), add: '√' }],
        ],
      )
      return ''
    }

    const factors = brackets(all),
      split = factors.length > 1 || factors[0].times > 1,
      hard = factors.some(({ list }) => list.length > 3),
      text = ({ list, times }) => {
        const sum = single(list, v)
        return (Object.keys(sum).length > 1 ? `(${say(sum)})` : say(sum)) + power[times]
      }
    if (split) {
      const [m, n = m] = known.map(({ exact }) => exact?.times(minusOne))
      line(
        to,
        sides,
        {
          title: 'Split it into brackets',
          text: c.zero
            ? `Every part has ${v === 'x' ? 'an x' : 'a y'}, so take it out.` +
              (factors.length > 2 ? ' Then split what is left.' : '')
            : size > 2 && !known.length
              ? 'It is a power of one bracket. Multiply it out, and you get the same again.'
              : size > 2
                ? `Try small numbers: ${named(v, known.find(({ exact }) => exact) ?? known[0])} makes it 0, so split off its bracket. Go on with what is left.`
                : !a.is(1)
                  ? 'Multiply the brackets out, and you get the same again.'
                  : known.length > 1
                    ? `Look for two numbers with the product ${c} and the sum ${b}. They are ${m} and ${n}.`
                    : `Which number, taken twice, has the product ${c} and the sum ${b}? It is ${m}.`,
        },
        [
          factors
            .map((one, i) => ({ key: '0b' + i, text: text(one), holds: [], from: both[0]() }))
            // x(x + 2) is easier to read than (x + 2)x.
            .sort((a, b) => a.text.startsWith('(') - b.text.startsWith('(')),
          nothing(),
        ],
      )
    }
    if (!known.length)
      return size < 3
        ? `The formula needs the root of ${b.times(b).minus(a.times(c).times(whole(4)))}, and a negative number has none.`
        : `${say(single(tidy, v))} is never 0.`
    const place = (k) => (split ? '0b' + known[k].from : last[to][0][0].key)
    if (hard)
      push({
        title: 'Close in on ' + (known.length > 1 ? 'the answers' : v),
        text: `No fraction fits ${split ? 'the long bracket' : 'here'}. So the computer tries numbers on both sides and finds one digit after the other.`,
        found: arrive(place),
        close: v,
      })
    else if (split) {
      const rare = factors.find((_, i) => !known.some(({ from }) => from === i))
      push({
        title: factors.length > 1 ? 'One bracket is 0' : 'The bracket is 0',
        text:
          (factors.length > 1
            ? 'A product is 0 only when one of its parts is 0. '
            : 'A power is 0 only when its bracket is 0. ') +
          solved +
          (rare ? ` But ${say(single(rare.list, v))} is never 0.` : ''),
        found: arrive(place),
      })
    } else {
      // (−b ± √(b² − 4ac)) / 2a, as short as it can be
      const [z, y, x] = tidy.map(({ top }) => top)
      let under = y * y - 4n * x * z,
        out = 1n
      for (let k = 2n; k < 2000n && k * k <= under; k++)
        while (under % (k * k) === 0n) [under, out] = [under / (k * k), out * k]
      const by = gcd(gcd(y, out), 2n * x),
        root = (out > by ? out / by : '') + '√' + under,
        top = y ? `${whole(-y / by)} ± ${root}` : '±' + root,
        bottom = (2n * x) / by
      line(
        to,
        sides,
        {
          title: 'Use the formula',
          text: `${v} = (−b ± √(b² − 4ac))/2a, with a = ${a}, b = ${b} and c = ${c}. ${solved}`,
          found: arrive('1root'),
        },
        [
          [{ key: '0root', text: v, holds: [], from: both[0]() }],
          [{ key: '1root', text: bottom > 1n ? `(${top})/${bottom}` : top, holds: [], from: both[0]() }],
        ],
      )
    }
    return ''
  }

  // ── The other letter
  const boxes = (n) =>
    answers.flatMap((answer, i) =>
      Math.abs(answer[v].value - n.value) < 1e-6 * (1 + Math.abs(n.value)) ? [i] : [],
    )
  function goBack() {
    const known = roots(over(now[to], u)[0]),
      sides = eqs[on],
      home = alone(sides),
      squared = home >= 0 && !sides[home][u],
      result = (n) => {
        const all = boxes(n).map((i) => answers[i][u])
        return all.length === 2 && Math.abs(all[0].value + all[1].value) < 1e-9
          ? named(u, all[1], '±')
          : list(all.map((n) => named(u, n)))
      },
      brief = (n) => `${named(v, n)} gives ${boxes(n).length ? result(n) : 'no ' + u}`,
      full = (n) => {
        if (!n.exact) return brief(n)
        const [left, right] = sides.map((side) => filled(side, { [v]: n.exact }))
        if (home < 0)
          return `${left} = ${right} ` + (boxes(n).length ? `gives ${result(n)}` : 'is never true')
        const text = [left, right][1 - home],
          value = String(worth(over(sides[1 - home], u)[0] ?? [], n.exact)),
          all = `${part(one, squared ? u + u : u)} = ${text}${text === value ? '' : ' = ' + value}`
        return !squared ? all : `${all} ${boxes(n).length ? `gives ${result(n)}` : 'is never true'}`
      },
      begin = `Put ${known.length > 1 ? 'each ' + v : named(v, known[0])} into ${equation(sides)}`,
      texts = [full, brief].map((way) => `${begin}: ${list(known.map(way), 'and')}.`),
      free = !sides.some((side) => Object.keys(side).some((name) => name.includes(v)))
    push({
      title: 'Now ' + u,
      text: free
        ? `There is no ${v} in equation ${on + 1}. It says ${result(known.find((n) => boxes(n).length) ?? known[0]) || 'no ' + u} for every ${v}.`
        : (texts.find((text) => text.length < 130) ?? `${begin}, and the ${u} that belongs to it comes out.`),
      again: { on, letter: v },
      found: answers.map((_, i) => [i, u, '']),
    })
  }

  // Without a short way, the computer closes in on every crossing.
  if (search) {
    if (answers.length)
      push({
        title: 'Find the crossings',
        text: 'There is no short way by hand. So the computer follows both curves and closes in on every crossing.',
        ...search,
        found: answers.flatMap((_, i) => ['x', 'y'].map((letter) => [i, letter, ''])),
        close: 'xy',
      })
    return { start, steps, reason: 'The computer follows both curves and finds no crossing.' }
  }
  order()
  let reason = cancel && takeAway(cancel)
  if (!reason) {
    if (name) {
      isolate()
      putIn()
    }
    reason = solveOne()
  }
  if (!reason) {
    goBack()
    if (!answers.length) reason = `No ${v} has ${u === 'x' ? 'an x' : 'a y'} that fits.`
  }
  return { start, steps, reason }
}
// Two curves up to x³ cross at most nine times.
export const inWords = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine']
// The check at the end
function prove(sums, answers) {
  const exact = answers.every(({ x, y }) => x.exact && y.exact),
    many = answers.length > 1,
    touch = answers.some(({ touch }) => touch) ? ' Where the curves only touch, two answers became one.' : '',
    title = ['It fits', 'Both fit'][answers.length - 1] ?? `All ${inWords[answers.length]} fit`
  if (!many && exact) {
    const [{ x, y }] = answers,
      values = { x: x.exact, y: y.exact },
      [a, b] = sums.map(({ left, right }) => `${filled(left, values)} = ${filled(right, values)}`),
      text = `Put ${named('x', x)} and ${named('y', y)} in: ${a} and ${b}. Both are true.` + touch
    // Long numbers would not leave enough room.
    if (text.length < 150) return [title, text]
  }
  return [
    title,
    `Put ${many ? 'every pair' : 'both numbers'} into both equations. Both sides are equal ` +
      (many ? 'each time' : 'there') +
      (exact ? '.' : ', except for the rounding.') +
      touch,
  ]
}

// Short films with small numbers are the best ones, and x² is easier than x⁴.
const price = ({ steps }) =>
  steps.length * 3 +
  Math.max(
    ...steps.map(
      ({ sides = [], close }) =>
        sides.flat().reduce((all, { text }) => all + text.length + 1, 0) / 4 +
        (sides.flat().some(({ holds }) => holds.some((name) => name.length > 2)) ? 4 : 0) +
        (close ? 9 : 0),
    ),
  )
export function solvePair(sums) {
  const first = sums.map(gap),
    shapes = first.map(shapeOf),
    kinds = shapes.map(({ kind }) => kind),
    [a, b] = shapes.map(nameOf),
    texts = sums.map(({ left, right }) => equation([left, right])),
    empty = kinds.indexOf('never'),
    free = kinds.indexOf('all'),
    found = empty < 0 && free < 0 ? meet(...first) : { answers: [] },
    // x² + y² = 0 is only one point. When both equations have it, it is an answer.
    { kind, h, k } = found.same ? shapeOf(found.same) : {},
    dot = kind === 'point' && [h, k].map((n) => ({ value: Number(n), exact: n })),
    shared = !dot && found.same,
    answers = dot ? [...found.answers, { x: dot[0], y: dot[1] }] : found.answers
  let film, verdict, state
  if (empty >= 0)
    verdict = [
      'No point fits',
      `${texts[empty]} is never true${why(first[empty])}. So this equation has no point at all.`,
    ]
  else if (free >= 0) {
    state = 'Endless solutions'
    verdict = [
      'More than one point fits',
      'The letters of an equation cancel out, and what is left is always true. So this equation does not help to find the answer.',
    ]
  } else if (shared && first.every((sum) => same(small(sum), small(shared)))) {
    state = 'The same curve twice'
    verdict = [
      'Every point of the curve fits',
      'Both equations belong to the same curve. Every point on it fits both.',
    ]
  } else if (shared) {
    const name = nameOf(shapeOf(shared)),
      more = answers.map(({ x, y }) => `(${[x, y].map((n) => (n.exact ? '' : '≈') + show(n)).join(', ')})`)
    state = `They share a ${name}`
    verdict = [
      'More than one point fits',
      `Both equations contain the same ${name}, and every point of it fits both.` +
        (more.length > 1
          ? ` The points ${list(more, 'and')} fit as well.`
          : more.length
            ? ` The point ${more[0]} fits as well.`
            : ''),
    ]
  } else if (dot) {
    film = tell(sums, answers, {
      search: { title: 'Only one point', text: 'A sum of squares is 0 only where every square is 0.' },
    })
    verdict = prove(sums, answers)
  } else {
    const short = [
      ...ways(first),
      ...cancels(first).flatMap((cancel) =>
        shapeOf(cancel.rest).kind === 'never'
          ? { cancel, to: cancel.slot }
          : ways(first.with(cancel.slot, cancel.rest)).map((way) => ({ ...way, cancel })),
      ),
    ]
    film = short
      .map((way) => tell(sums, answers, way))
      .filter(({ steps }) => steps.length < 11 && steps.every(({ now }) => now.every((sum) => most(sum) < 5)))
      .sort((a, b) => price(a) - price(b))[0]
    film ??= tell(sums, answers, { search: {} })
    verdict = answers.length
      ? prove(sums, answers)
      : [
          'No point fits',
          `${film.reason} So the ${a === b ? `two ${a.replace(/$| of/, 's$&')}` : `${a} and the ${b}`} never meet.`,
        ]
  }
  film ??= tell(sums, [], { search: {} })
  const [start, ...states] = settle([first, ...film.steps.map(({ now }) => now)], answers)
  return {
    shapes,
    kind: pairKind(shapes),
    answers: shared ? [] : answers,
    // Crossings away from the curve that both equations share
    also: shared ? answers : [],
    // What the drawing says when there are too many crossings to count
    state,
    result: empty >= 0 ? 'none' : shared || free >= 0 ? 'many' : (['none', 'one'][answers.length] ?? 'some'),
    verdict,
    first: {
      ...film.start,
      // (x − 6)² + y² = 25 tells more than the same equation without brackets.
      says: sums.map(({ neat }, i) => (neat ? film.start.says[i] : nicest(first[i], shapes[i]))),
      graph: start,
    },
    steps: film.steps.map(({ now, ...step }, i) => ({ ...step, graph: states[i] })),
  }
}
