// Equations with x, y and z: read what people type, and solve straight ones in small steps.
// Every number is a fraction of two whole numbers, so nothing is ever rounded.

export const gcd = (a, b) => {
  while (b) [a, b] = [b, a % b]
  return a < 0n ? -a : a
}
export class Fraction {
  constructor(top, bottom = 1n) {
    const [a, b] = [BigInt(top), BigInt(bottom)],
      shared = gcd(a, b) * (b < 0n ? -1n : 1n)
    this.top = a / shared
    this.bottom = b / shared
  }
  plus(b) {
    return new Fraction(this.top * b.bottom + b.top * this.bottom, this.bottom * b.bottom)
  }
  minus(b) {
    return this.plus(b.times(minusOne))
  }
  times(b) {
    return new Fraction(this.top * b.top, this.bottom * b.bottom)
  }
  over(b) {
    return new Fraction(this.top * b.bottom, this.bottom * b.top)
  }
  get zero() {
    return this.top === 0n
  }
  get negative() {
    return this.top < 0n
  }
  get size() {
    return this.negative ? this.times(minusOne) : this
  }
  is(n) {
    return this.bottom === 1n && this.top === BigInt(n)
  }
  // In a drawing a fraction works like an ordinary number.
  valueOf() {
    return Number(this.top) / Number(this.bottom)
  }
  // 0.5 is easier to read than 1/2. A third has no end, so it stays a fraction.
  toString() {
    const sign = this.negative ? '−' : '',
      { top, bottom } = this.size
    if (bottom === 1n) return sign + top
    return sign + (1000n % bottom ? top + '/' + bottom : String(Number(top) / Number(bottom)))
  }
}
const minusOne = new Fraction(-1)
export const whole = (n) => new Fraction(n)
const nothing = whole(0)

// ── Reading ─────────────────────────────────────────────────────────────────
// A sum is a list of parts: { x: 2, '': −3 } means 2x − 3. The name of a part is the
// letters in it, so 'xx' is x² and 'xy' is x times y.
export const add = (a, b, share = whole(1)) => {
  const sum = { ...a }
  for (const [name, n] of Object.entries(b)) sum[name] = (sum[name] ?? nothing).plus(n.times(share))
  return Object.fromEntries(Object.entries(sum).filter(([, n]) => !n.zero))
}
export const multiply = (a, b) => {
  let sum = {}
  for (const [one, n] of Object.entries(a))
    for (const [two, m] of Object.entries(b))
      sum = add(sum, { [[...(one + two)].sort().join('')]: n.times(m) })
  return sum
}
// Everything on the left side
export const gap = ({ left, right }) => add(left, right, minusOne)
// The powers of x that this page can solve. With x and y, these are the parts of a curve.
export const powers = ['xxx', 'xx', 'x'],
  curves = ['xxx', 'yyy', 'xx', 'xy', 'yy', 'x', 'y']
// How people write them: 'xx' is x², and 'xxy' is x²y.
const small = ['', '', '²', '³', '⁴', '⁵', '⁶', '⁷', '⁸', '⁹'],
  letter = (name) => name.replace(/(.)\1*/g, (all, one) => one + (small[all.length] ?? '^' + all.length))
const known = {
  '−': '-',
  '–': '-',
  '×': '*',
  '·': '*',
  '÷': '/',
  ':': '/',
  '²': '^2',
  '³': '^3',
  '⁴': '^4',
  '⁵': '^5',
  '⁶': '^6',
  '⁷': '^7',
  '⁸': '^8',
  '⁹': '^9',
  '½': '(1/2)',
  '⅓': '(1/3)',
  '⅔': '(2/3)',
  '¼': '(1/4)',
  '¾': '(3/4)',
  '[': '(',
  ']': ')',
}
// Three digits behind the point are enough to find a number on the graph.
export const about = (n) => String(+(Math.abs(n) < 1 ? n.toPrecision(3) : n.toFixed(3))).replace('-', '−')
// Something that a visitor can fix.
export class Mistake extends Error {}

// Turn text into two sums, { left, right }. `letters` are the ones that may appear, and
// `tidy` tells whether the text already looks like the sums.
export function read(text, letters) {
  const plain = [...text.toLowerCase().replaceAll('**', '^')]
      .map((c) => known[c] ?? c)
      .join('')
      // The end of a sentence
      .replace(/[\s.,;]+$/, ''),
    parts = plain.match(/\d+(?:[.,]\d+)?|[.,]\d+|[^\s\d]/g) ?? []
  let at = 0
  const list = letters.length < 3 ? letters.join(' and ') : 'x, y and z',
    one = letters.length < 2
  if (!parts.length) throw new Mistake('Type an equation, such as ' + sample[letters.length] + '.')
  if (/√|sqrt|root|abs|sin|cos|tan|log|ln|exp/.test(plain))
    throw new Mistake(
      'Roots and other functions are not possible here.' +
        (letters.length === 2 ? ' For a root, use a power: y^2 = x.' : ''),
    )
  const sides = parts.filter((part) => part === '=').length
  if (sides > 1 && !one) throw new Mistake('Only one equation goes in each row.')
  if (plain.match(/[a-z]{3,}/g)?.some((word) => /[^xyz]/.test(word)))
    throw new Mistake('Words do not work here. For x², type x^2.')
  for (const part of parts)
    if (/\p{L}/u.test(part) && !letters.includes(part))
      throw new Mistake(
        `This page solves for ${list}, so ${part} does not fit.` +
          ('xyz'.includes(part) ? ' Choose more variables above.' : ''),
      )
  if (sides !== 1)
    throw new Mistake(sides ? 'One equals sign is enough.' : 'An equation needs an equals sign: =')

  const tooHigh = () =>
    new Mistake(
      one
        ? 'This page goes up to x³.'
        : letters.length < 3
          ? 'This page goes up to x³ and y³.'
          : 'That makes a curved surface, and here everything is flat. For curves, choose fewer variables above.',
    )
  function sum() {
    let total = {},
      sign = 1
    for (let first = true; ; first = false) {
      const next = parts[at]
      if (next === '+' || next === '-') {
        at++
        sign = next === '-' ? -1 : 1
      } else if (!first) return total
      total = add(total, product(), whole(sign))
      sign = 1
    }
  }
  function product() {
    let total = factor()
    for (;;) {
      const next = parts[at]
      if (next === '*') {
        at++
        total = multiply(total, factor())
      } else if (next === '/') {
        at++
        const by = factor()
        if (Object.keys(by).some((name) => name))
          throw new Mistake(
            'This page cannot divide by a letter.' +
              (letters.length === 2 ? ' For y = 6/x, type xy = 6.' : ''),
          )
        if (!by['']) throw new Mistake('Nothing can be divided by 0.')
        total = multiply(total, { '': whole(1).over(by['']) })
      } else if (next === '(' || /[a-z]/.test(next ?? '')) total = multiply(total, factor())
      else if (/^[\d.,]/.test(next ?? ''))
        throw new Mistake(
          letters.length < 3 && letters.includes(parts[at - 1]) && '23'.includes(next)
            ? `For ${letter(parts[at - 1].repeat(next))}, type ${parts[at - 1]}^${next}.`
            : 'Put a sign before ' + next + '. A number goes before its letter.',
        )
      else return total
    }
  }
  function factor() {
    const part = parts[at++]
    let value
    if (part === '-') return multiply({ '': minusOne }, factor())
    if (part === '+') return factor()
    if (part === '(') {
      value = sum()
      if (parts[at++] !== ')') throw new Mistake('A bracket is still open.')
    } else if (/^[\d.,]/.test(part ?? '')) {
      const [units, decimals = ''] = part.replace(',', '.').split('.')
      if (letters.length === 2 && Math.max(units.length, decimals.length) > 6)
        throw new Mistake('That number is too long. Use up to six digits.')
      value = add({}, { '': new Fraction(BigInt(units + decimals), 10n ** BigInt(decimals.length)) })
    } else if (letters.includes(part)) value = { [part]: whole(1) }
    else if (part === ')') throw new Mistake('One bracket is closed too early.')
    else if (part === undefined || part === '=')
      throw new Mistake(
        parts[at - 2]
          ? `Something is missing after ${parts[at - 2] === '-' ? '−' : parts[at - 2]}`
          : 'Something is missing before =',
      )
    else throw new Mistake(`What does ${part} mean here?`)
    while (parts[at] === '^') {
      const power = Number(parts[++at])
      at++
      if (!Number.isInteger(power) || power > 9) throw new Mistake('Powers have to be small whole numbers.')
      // Nobody can wait for (x + y)^9^9.
      if (power * Math.max(0, ...Object.keys(value).map((name) => name.length)) > 9) throw tooHigh()
      const base = value
      value = { '': whole(1) }
      for (let i = 0; i < power; i++) value = multiply(value, base)
    }
    return value
  }
  const left = sum()
  if (parts[at] === ')') throw new Mistake('One bracket is closed too early.')
  if (parts[at++] !== '=') throw new Mistake(`What does ${parts[at - 1]} mean here?`)
  const right = sum()
  if (parts[at] === ')') throw new Mistake('One bracket is closed too early.')
  if (at < parts.length) throw new Mistake(`What does ${parts[at]} mean here?`)
  const names = Object.keys(one ? { ...left, ...right } : gap({ left, right })),
    high = names.find((name) => (letters.length === 2 ? name && !curves.includes(name) : name.length > 1))
  if (one ? names.some((name) => name.length > 3) : high && (letters.length > 2 || new Set(high).size < 2))
    throw tooHigh()
  if (letters.length === 2 && high)
    throw new Mistake(
      (plain.includes('(') ? `Multiplied out, this has ${letter(high)}, and that` : letter(high)) +
        ' is too much. x² and y², xy, x³ and y³ are possible here.',
    )
  if (![left, right].some((side) => Object.keys(side).some((name) => name)))
    throw new Mistake('There is no ' + (one ? 'x' : letters.join(' or ')) + ' in it.')
  const bare = (words) =>
      [...words]
        .map((c) => known[c] ?? c)
        .join('')
        .replace(/[\s*]/g, ''),
    same = (neat) => bare(text.toLowerCase()) === bare(neat),
    inOrder = (names) => same(write(left, names) + '=' + write(right, names))
  return {
    left,
    right,
    tidy: one ? inOrder(powers) : same(writeRow(toRow({ left, right }, letters), letters)),
    // With a curve, y = x² − 4 is in order as well.
    ...(letters.length === 2 && { neat: inOrder(curves) }),
  }
}
const sample = { 1: '3x − 4 = x + 2', 2: '2x + y = 7', 3: 'x + y + z = 6' }

// ── Writing ─────────────────────────────────────────────────────────────────
// One part of a sum, with its sign: 2x, − x² or + 5.
export function part(n, name = '', first = true) {
  if (!n || n.zero) return ''
  const size = n.size,
    x = letter(name),
    number = x && size.is(1) ? '' : String(size),
    // A third of x is x/3, and two thirds are 2x/3.
    [top, bottom] = number.split('/')
  return (
    (first ? (n.negative ? '−' : '') : n.negative ? '− ' : '+ ') +
    (bottom && x ? `${top === '1' ? '' : top}${x}/${bottom}` : number + x)
  )
}
// `names` are the parts that can have a letter: some of x, y and z, or powers of x.
export function write(sum, names) {
  let text = ''
  for (const name of [...names, '']) {
    const next = part(sum[name], name, !text)
    text += (text && next ? ' ' : '') + next
  }
  return text || '0'
}
// An equation as a row: the letters on the left, the plain number on the right.
export function toRow({ left, right }, letters) {
  const all = gap({ left, right })
  return Object.fromEntries([
    ...letters.map((l) => [l, all[l] ?? nothing]),
    ['', (all[''] ?? nothing).times(minusOne)],
  ])
}
export const writeRow = (row, letters) => `${write({ ...row, '': nothing }, letters)} = ${row['']}`
// A part with a number instead of its letter: 2x becomes 2·3, and x² becomes 3².
export function fill(n, value, first = true, power = '') {
  if (n.zero) return ''
  const alone = power
      ? !String(value).includes('/') && !value.negative
      : !value.negative || (first && n.is(1)),
    plain = (alone ? String(value) : `(${value})`) + power,
    count = n.size.is(1) ? '' : `${n.size}·`
  return (first ? (n.negative ? '−' : '') : n.negative ? '− ' : '+ ') + count + plain
}
// The same row with the smallest whole numbers, and without a minus sign in front.
export function simplest(row, letters) {
  const names = [...letters, ''],
    bottom = names.reduce((all, l) => (all * row[l].bottom) / gcd(all, row[l].bottom), 1n),
    shared = names.reduce((all, l) => gcd(all, row[l].times(new Fraction(bottom)).top), 0n),
    first = letters.find((l) => !row[l].zero),
    by = new Fraction(row[first].negative ? -bottom : bottom, shared)
  return Object.fromEntries(names.map((l) => [l, row[l].times(by)]))
}
// The line through two points, as a row for x and y.
export function through([x, y], [u, v]) {
  const a = v.minus(y),
    b = x.minus(u)
  return simplest({ x: a, y: b, '': a.times(x).plus(b.times(y)) }, ['x', 'y'])
}

// ── Solving ─────────────────────────────────────────────────────────────────
// A step is one change of the equations: what to do, why, and how they look afterwards.
// `result` is 'one' answer, 'none' or 'many', and `values` are the answers.
const times = (n) => (n.is(1) ? '' : n + ' times ')

// One variable. The same is done to both sides, so they stay equal for the same x.
export function solveOne({ left, right }) {
  const steps = [],
    see = (side, name) => side[name] ?? nothing
  const both = (change, by, name, title, text) => {
    const act = (side) =>
      change === 'divide'
        ? Object.fromEntries(Object.entries(side).map(([key, n]) => [key, n.over(by)]))
        : add(side, { [name]: by })
    left = act(left)
    right = act(right)
    steps.push({ change, by, name, title, text, left, right })
  }
  // x gathers on the side that has more of it. So its number stays positive.
  const home = see(left, 'x') >= see(right, 'x') ? 'left' : 'right',
    cross = !see(left, 'x').minus(see(right, 'x')).zero,
    sides = () => (home === 'left' ? [left, right] : [right, left])
  let [mine, other] = sides()
  const away = see(other, 'x')
  if (!away.zero)
    both(
      'add',
      away.times(minusOne),
      'x',
      'x on one side',
      (away.negative ? `Add ${part(away.size, 'x')} to` : `Take ${part(away, 'x')} away from`) +
        ' both sides. ' +
        (cross
          ? 'The lines tilt, but they still cross at the same x.'
          : 'Both lines tilt by the same amount.'),
    )
  ;[mine, other] = sides()
  if (see(mine, 'x').zero) {
    const same = see(left, '').minus(see(right, '')).zero
    return { steps, result: same ? 'many' : 'none', values: {} }
  }
  const spare = see(mine, '')
  if (!spare.zero)
    both(
      'add',
      spare.times(minusOne),
      '',
      'Numbers on the other side',
      (spare.negative ? `Add ${spare.size} to` : `Take ${spare} away from`) +
        ` both sides. Both lines move ${spare.negative ? 'up' : 'down'}, and the crossing goes along.`,
    )
  ;[mine] = sides()
  const count = see(mine, 'x')
  if (!count.is(1))
    both(
      'divide',
      count,
      '',
      'One x is left',
      // To undo ½ of x, take it twice.
      (count.size.top === 1n
        ? `Multiply both sides by ${whole(1).over(count)}.`
        : `Divide both sides by ${count}.`) + ' The crossing stays at the same x.',
    )
  return { steps, result: 'one', values: { x: see(sides()[1], '') } }
}

// Two or three variables, by elimination. `rows` come from toRow.
export function solveRows(rows, letters) {
  const steps = [],
    values = {},
    two = letters.length === 2,
    name = (i) => 'equation ' + (i + 1),
    each = (row, act) => Object.fromEntries(Object.entries(row).map(([key, n]) => [key, act(n, key)])),
    now = rows.map((row) => ({ ...row }))
  const note = (step) => steps.push({ ...step, rows: now.map((row) => ({ ...row })), values: { ...values } })
  const scale = (i, by, title, text) => {
    now[i] = each(now[i], (n) => n.times(by))
    note({ change: 'scale', row: i, by, title, text })
  }
  const bottoms = (row) =>
    Object.values(row).reduce((all, { bottom }) => (all * bottom) / gcd(all, bottom), 1n)
  now.forEach((row, i) => {
    const by = bottoms(row)
    if (by > 1n)
      scale(
        i,
        new Fraction(by),
        'Whole numbers first',
        `Multiply ${name(i)} by ${by}. It is still the same ${two ? 'line' : 'plane'}.`,
      )
  })
  // Can 0 = 5 or 0 = 0 come out? Then there is no answer, or there are too many.
  const empty = (row) => letters.every((letter) => row[letter].zero)

  function find(i, letter) {
    const count = now[i][letter],
      last = steps.at(-1)
    values[letter] = now[i][''].over(count)
    const found = `So ${letter} = ${values[letter]}.`
    if (!count.is(1))
      scale(
        i,
        whole(1).over(count),
        `${letter} is alone`,
        (count.is(-1) ? 'Change every sign.' : `Divide ${name(i)} by ${count}.`) + ' ' + found,
      )
    // Often the last step has already left the letter alone.
    else if (last?.row === i) {
      last.values = { ...values }
      last.text += ' ' + found
    } else note({ change: 'read', row: i, title: `${letter} is alone`, text: found })
    steps.at(-1).found = letter
  }
  // Solve the equations in `left` for the letters in `open`. False means: no single answer.
  function finish(left, open) {
    if (open.length === 1) {
      const row = now[left[0]]
      if (empty(row)) return false
      find(left[0], open[0])
      return true
    }
    // Look for the letter and the equation that make it easiest.
    let best
    for (const letter of open.toReversed())
      for (const i of left) {
        const mine = now[i][letter]
        if (mine.zero) continue
        const plan = left
          .filter((j) => j !== i && !now[j][letter].zero)
          .map((j) => {
            const other = now[j][letter],
              shared = new Fraction(gcd(mine.top, other.top)),
              by = mine.size.over(shared)
            return { j, by, share: other.times(by).over(mine).times(minusOne) }
          })
        const work = plan.reduce((sum, { by, share }) => sum + 3 + 4 * (by - 1) + 2 * (share.size - 1), 0)
        if (!best || work < best.work) best = { letter, i, plan, work }
      }
    if (!best) return false
    const { letter, i, plan } = best
    for (const { j, by, share } of plan) {
      if (!by.is(1))
        scale(
          j,
          by,
          `Make the ${letter} parts match`,
          `Multiply ${name(j)} by ${by}. It is still the same ${two ? 'line' : 'plane'}.`,
        )
      now[j] = each(now[j], (n, key) => n.plus(now[i][key].times(share)))
      const gone = empty(now[j]),
        rest = now[j]['']
      note({
        change: 'add',
        row: j,
        from: i,
        by: share,
        letter,
        title: gone ? 'All letters disappear' : `${letter} disappears`,
        text:
          (share.negative
            ? `Take ${times(share.size)}${name(i)} away from ${name(j)}.`
            : `Add ${times(share)}${name(i)} to ${name(j)}.`) +
          (gone
            ? ` 0 = ${rest} is ${rest.zero ? 'always' : 'never'} true.`
            : two
              ? ' The line turns, but it still goes through the crossing.'
              : ' The plane turns around the line where the two meet.'),
      })
      if (gone) return false
      const shared = Object.values(now[j]).reduce((all, n) => gcd(all, n.top), 0n)
      if (shared > 1n && open.length > 2)
        scale(
          j,
          new Fraction(1n, shared),
          'Smaller numbers',
          `Divide ${name(j)} by ${shared}. It is still the same plane.`,
        )
    }
    if (
      !finish(
        left.filter((j) => j !== i),
        open.filter((other) => other !== letter),
      )
    )
      return false
    for (const other of open)
      if (other !== letter && !now[i][other].zero) {
        const count = now[i][other],
          value = values[other]
        now[i] = { ...now[i], [other]: nothing, '': now[i][''].minus(count.times(value)) }
        note({
          change: 'put',
          row: i,
          letter: other,
          by: count,
          value,
          title: `Put ${other} in`,
          text:
            `Write ${value} for ${other} in ${name(i)}` +
            (value.zero
              ? '. That part is gone.'
              : `. That makes ${count.times(value)}, which goes to the other side.`),
        })
      }
    find(i, letter)
    return true
  }
  const done = finish(
    now.map((_, i) => i),
    letters,
  )
  const impossible = now.some((row) => empty(row) && !row[''].zero)
  return { steps, result: done ? 'one' : impossible ? 'none' : 'many', values: done ? values : {} }
}
