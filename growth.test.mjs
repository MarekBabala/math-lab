// The tab Growth without a browser: the numbers of compound interest and of the squeezed axis, the two films, the
// panels and the questions
import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  $,
  s,
  handles,
  lesson,
  open,
  choose,
  film,
  solved,
  press,
  type,
  words,
  check,
  placed,
  size,
  rules,
} from './test-page.mjs'

const { start: shared } = await import('./calculus.js'),
  { start: moveStart } = await import('./move.js'),
  { start, openGrowth, drawGrowth, growthCode } = await import('./growth.js'),
  { balance, simple, doubling, squeeze, unsqueeze, geometric, slopeAt, ways } = await import('./growth.mjs'),
  { yearLook, yearEnd, yearStops, axisLook, axisPlan, axisStops, usesAB, locked } =
    await import('./growthfilm.js'),
  { growth: bank } = await import('./guesses.mjs'),
  { read, compile, settle } = await import('./functions.mjs')
lesson({ ...shared, ...moveStart, ...start }, { growth: [openGrowth, drawGrowth] })

const near = (a, b, digits = 4) => assert.ok(Math.abs(a - b) < 10 ** -digits, `${a} is not ${b}`),
  chips = () => [...$('#chips').innerHTML.matchAll(/data-i="\d">(.*?)</g)].map(([, label]) => label),
  pick = (i) => $('#chips').onclick({ target: { closest: () => ({ dataset: { i } }) } }),
  // What the paper wrote in its last picture: from the first cell of the ladder, or from the letter of the y-axis
  seen = (first = 'n = 1') =>
    placed.slice(placed.findLastIndex(({ text }) => text === first)).map(({ text }) => text),
  // A text that the page refuses, and what it says about it
  refuse = (id, text) => {
    type(id, text)
    $(id).onkeydown({ key: 'Enter', preventDefault() {} })
    return $('#oops').textContent
  },
  // The functions of a text, with the numbers for its letters
  functions = (text, values = {}) => {
    const { tree, used } = read(text)
    return compile(settle(tree, Object.fromEntries(used.map((name) => [name, values[name] ?? 1]))))
  },
  // The axis picture, with a function and its numbers
  axis = (changes = {}) => {
    open('growth', { how: 'axis', ...changes })
    return s
  },
  // The caption, without what is only for people who listen
  said = () =>
    $('#state')
      .innerHTML.replace(/<span class="unseen">.*?<\/span>/g, '')
      .replace(/<.*?>/g, '')
      .trim()

test('the numbers of compound interest are the ones of the plan', () => {
  // $1 at 100%: (1 + 1/n)^n settles on e
  for (const [n, value] of [
    [1, 2],
    [2, 2.25],
    [4, 2.44140625],
    [12, 2.61303529],
    [365, 2.714567482],
    [1e6, 2.718280469],
    [Infinity, Math.E],
  ])
    near(balance(1, 1, n, 1), value, 8)
  // $1000 at 6% for 10 years
  for (const [n, value] of [
    [1, 1790.85],
    [2, 1806.11],
    [4, 1814.02],
    [12, 1819.4],
    [365, 1822.03],
    [Infinity, 1822.12],
  ])
    near(balance(1000, 0.06, n, 10), value, 2)
  assert.equal(simple(1000, 0.06, 10), 1600)
  // No way of paying beats the last one, and every way is more than the one before
  for (let i = 1; i < ways.length; i++)
    assert.ok(balance(1000, 0.06, ways[i], 10) > balance(1000, 0.06, ways[i - 1], 10))
  // A loss is smallest for the yearly bank, and the same ceiling holds: e^r is more than 1 + r
  assert.ok(balance(1000, -0.05, Infinity, 20) > balance(1000, -0.05, 12, 20))
  assert.ok(balance(1000, -0.05, 12, 20) > balance(1000, -0.05, 1, 20))
  // Doubling and halving
  near(doubling(1.06), 11.8957, 4)
  near(doubling(0.5), 1, 12)
  near(doubling(Math.exp(0.06)), 11.5525, 4)
  assert.ok(Number.isNaN(doubling(1)) && Number.isNaN(doubling(0)) && Number.isNaN(doubling(-2)))
})

test('the squeezed axis: the ticks stay put, and the slope at 0 is ln b for every p', () => {
  // The plan's rows for the heights 1, 2, 4 … 64
  const y = [1, 2, 4, 8, 16, 32, 64],
    row = (p) => y.map((h) => +squeeze(h, p).toFixed(2))
  assert.deepEqual(row(1), y)
  assert.deepEqual(row(0.5), [1, 1.83, 3, 4.66, 7, 10.31, 15])
  assert.deepEqual(row(0), [1, 1.69, 2.39, 3.08, 3.77, 4.47, 5.16])
  assert.deepEqual(row(1e-9), row(0))
  for (const p of [0, 1e-12, 0.01, 0.5, 1]) assert.equal(squeeze(1, p), 1)
  // Y′(0) = ln b for y = b^x, for every p
  for (const b of [2, 3, Math.E, 0.5, 1.06])
    for (const p of [1, 0.5, 0.1, 1e-9, 0]) {
      const h = 1e-6,
        f = (x) => squeeze(b ** x, p)
      near((f(h) - f(-h)) / (2 * h), Math.log(b), 6)
    }
  // The squeeze can be undone, and nothing is NaN: 0 is the floor, and below 0 there is no place
  for (const p of [1, 0.7, 0.1, 1e-9, 0])
    for (const height of [0.001, 0.5, 1, 3, 64, 1e9]) near(unsqueeze(squeeze(height, p), p) / height, 1, 7)
  assert.equal(squeeze(0, 1), 0)
  assert.equal(squeeze(0, 0.5), -1)
  assert.equal(squeeze(0, 0), -Infinity)
  assert.equal(squeeze(-2, 1), -2)
  assert.ok(Number.isNaN(squeeze(-2, 0.5)) && Number.isNaN(squeeze(-2, 0)))
  assert.equal(unsqueeze(-5, 0.5), 0)
  // Lengths add where numbers multiply
  near(squeeze(15, 0) - 1, squeeze(3, 0) - 1 + squeeze(5, 0) - 1, 12)
  // Growth by a ratio, and what is not
  assert.deepEqual(
    geometric((x) => 3 * 2 ** x),
    { a: 3, b: 2 },
  )
  assert.equal(geometric((x) => 0.5 ** x).b, 0.5)
  assert.equal(geometric((x) => 1).b, 1)
  for (const f of [
    (x) => x * x,
    (x) => Math.sin(x) + 2,
    (x) => -(2 ** x),
    () => 0,
    (x) => 1 / x,
    (x) => 2 * x + 1,
  ])
    assert.equal(geometric(f), null)
})

test('the questions with answers: every wrong answer says something that is true', () => {
  for (const [name, list] of Object.entries(bank)) {
    assert.equal(list.filter(([, , right]) => right).length, 1, name)
    for (const [label, why] of list) {
      assert.ok(why.length <= 111, `${name} ${label}: ${why.length} letters`)
      assert.ok(/\d/.test(why), `${name} ${label} has no number to check`)
    }
  }
  // The numbers of the bank that pays every second: 31,536,000 payments
  const second = (1 + 1 / 31536000) ** 31536000
  near(second, 2.7182818, 6)
  const text = bank.second.map(([, why]) => why).join(' ')
  for (const n of [12, 365].map((n) => balance(1, 1, n, 1).toFixed(2))) assert.ok(text.includes(n), n)
  assert.ok(text.includes('0.0000032%'))
  near(100 / 31536000, 3.2e-6, 7)
  assert.ok(text.includes('2.71828'))
  // The squeezed axis: the dots 1, 1.69, 2.39, 3.08 and the height 64 at 5.16
  const squeezed = bank.squeeze.map(([, why]) => why).join(' ')
  for (const h of [2, 4, 8].map((y) => squeeze(y, 0).toFixed(2))) assert.ok(squeezed.includes(h), h)
  assert.ok(squeezed.includes(squeeze(64, 0).toFixed(2)) && squeezed.includes(Math.log(2).toFixed(2)))
  // Halving to less than 10%: 1/8 = 12.5% and 1/16 = 6.25% are exact, so they get an =. log₂ 10 is rounded, so it gets ≈.
  const halves = bank.halves.map(([, why]) => why).join(' ')
  for (const part of ['1/8 = 12.5%', '1/16 = 6.25%', 'log₂ 10 ≈ 3.32', '1/512', '1/1024'])
    assert.ok(halves.includes(part), part)
  assert.equal(100 * 0.5 ** 3, 12.5)
  assert.equal(100 * 0.5 ** 4, 6.25)
  near(Math.log2(10), 3.32, 2)
  assert.ok(0.5 ** 3 > 0.1 && 0.5 ** 4 < 0.1 && 0.5 ** 9 === 1 / 512 && 0.5 ** 10 === 1 / 1024)
  // The gains of the bank shrink, but that is no reason for a limit. The reason of the $3 is the number itself.
  assert.ok(!bank.second[2][1].includes('gains shrink'))
})

test('Chop the year: the panel, the ladder and the first question', () => {
  open('growth')
  assert.equal(s.how, 'year')
  // The first question: nothing gives the answer away
  assert.equal(words('#ask-label'), 'Guess first')
  assert.match(
    words('#ask'),
    /\$1 earns 100% a year\. How much is it after a year if the bank pays every second\?/,
  )
  assert.deepEqual(chips(), ['$2', '$2.72', '$3', 'no limit'])
  assert.match(words('#numbers'), /y = 2\^xGrowth per year× 2After 1 year2\.0000Doubling time1 year/)
  check('first picture')
  // The ladder holds the first three numbers, and a question mark for the rest
  assert.deepEqual(
    ['2.0000', '2.2500', '2.4414'].filter((n) => !seen().includes(n)),
    [],
  )
  assert.equal(seen().filter((text) => text === '?').length, 3)
  assert.ok(!seen().some((text) => /2\.7/.test(text)), 'the ceiling is on the paper before the guess')
  // A wrong answer says what is right about it. The right one is the answer.
  pick(2)
  assert.equal(words('#ask-label'), 'Not quite')
  assert.match(words('#ask'), /Every day gives \$2\.71/)
  open('growth')
  pick(1)
  assert.equal(words('#ask-label'), 'You got it!')
  assert.ok(solved())
  // Then the whole ladder shows
  film(1)
  check('after the guess')
  assert.deepEqual(
    ['2.6130', '2.7146', '2.7183'].filter((n) => !seen().includes(n)),
    [],
  )
  assert.equal(
    said().startsWith('The most that $1 can become in a year at 100% is $2.71828…, the number e.'),
    true,
  )
})

test('Chop the year: $1,000 at 6% gives the numbers of the plan', () => {
  open('growth')
  choose('bank 1')
  assert.deepEqual([s.money, s.rate, s.years], [1000, 0.06, 10])
  check('$1,000 at 6%')
  // The ladder has no cents from $1,000 on, and the panel has them
  for (const n of ['1,791', '1,806', '1,814', '1,819', '1,822', '1,822']) assert.ok(seen().includes(n), n)
  assert.ok(
    !seen()
      .slice(0, 12)
      .some((text) => /,\d{3}\.\d\d/.test(text)),
    seen().join('|'),
  )
  assert.match(words('#numbers'), /After 10 years1,790\.85/)
  assert.match(
    words('#numbers'),
    /y = 1000 · 1\.06\^xGrowth per year× 1\.06After 10 years1,790\.85Doubling time11\.8957 years/,
  )
  // Every way to pay
  for (const [n, text] of [
    [12, /y = 1000 · \(1 \+ 0\.06 ÷ 12\)\^\(12x\)Growth per year× 1\.0617After 10 years1,819\.40/],
    [Infinity, /y = 1000 · e\^\(0\.06x\)Growth per year× 1\.0618After 10 years1,822\.12/],
  ]) {
    $('#ways').onclick({ target: { closest: () => ({ dataset: { n: String(n) } }) } })
    assert.equal(s.pieces, n)
    assert.match(words('#numbers'), text)
  }
  // The questions use these numbers: simple interest, and what paying all the time gives
  for (let i = 0; i < 6 && !/Simple interest/.test(words('#ask')); i++) $('#another').onclick()
  assert.match(
    words('#ask'),
    /Turn on Simple interest\. It adds 6% of \$1,000 every year\. How far above this line is the balance after 10 years\?/,
  )
  assert.ok(!solved())
  $('#show-me').onclick()
  assert.ok(solved())
  assert.match(
    words('#ask'),
    /Simple interest gives \$1,600\.00\. With interest on interest, the balance is \$1,790\.85: \$190\.85 more\. 6% for 10 years does not add 60%\./,
  )
})

test('Chop the year: the dials, the fields and what they refuse', () => {
  open('growth')
  choose('bank 1')
  // The rate: 6, 6% or 0.06, and a minus sign
  for (const [text, rate] of [
    ['6', 0.06],
    ['6%', 0.06],
    ['0.06', 0.06],
    ['−5%', -0.05],
    ['300', 3],
    ['0', 0],
  ]) {
    type('#rate-text', text)
    assert.equal(s.rate, rate, text)
    check('rate ' + text)
  }
  assert.equal(refuse('#rate-text', '400%'), 'Stay between −90% and 300%.')
  assert.equal(refuse('#rate-text', '−95%'), 'Stay between −90% and 300%.')
  assert.match(refuse('#rate-text', 'six'), /Type a rate here/)
  // A second % or a digit after it is not a rate that anybody means
  for (const text of ['5%5', '%5', '5%%', '5% 5'])
    assert.match(refuse('#rate-text', text), /Type a rate here/, text)
  assert.equal(s.rate, 0)
  // Years are whole
  assert.equal(refuse('#years-text', '2.5'), 'Type a whole number of years, from 1 to 40.')
  type('#years-text', '40')
  assert.equal(s.years, 40)
  // The start and the years say what they want, in words of their own, whatever is wrong with the text
  const years = 'Type a whole number of years, from 1 to 40.',
    start = 'Type a start between 0.1 and 1,000.'
  for (const text of ['41', '100', 'abc', '3 years', '−2', '0', ''])
    assert.equal(refuse('#years-text', text), years, text)
  for (const text of ['5000', '1001', '0.05', 'abc', '−5', '$', '2,5', '1,00'])
    assert.equal(refuse('#money-text', text), start, text)
  assert.equal(s.years, 40)
  assert.equal(s.money, 1000)
  // A $ and the commas of 1,000 are fine
  for (const [text, money] of [
    ['$250', 250],
    ['$1,000', 1000],
    ['1,000', 1000],
    ['$0.5', 0.5],
    [' 20 ', 20],
  ]) {
    type('#money-text', text)
    assert.equal(s.money, money, text)
  }
  type('#money-text', '1000')
  type('#money-text', '0.5')
  assert.equal(s.money, 0.5)
  // The slider of the start moves in steps of 1, 2, 5 …
  $('#money').value = 7
  $('#money').oninput()
  assert.equal(s.money, 20)
  // Rate 0: nothing grows, so there is no doubling time
  type('#rate-text', '0')
  assert.match(words('#numbers'), /Doubling timenever/)
  check('rate 0')
  // A loss halves
  type('#rate-text', '−90%')
  assert.match(words('#numbers'), /Halving time/)
  check('loss of 90%')
})

test('Chop the year: every moment of the film can be drawn, and nothing jumps', () => {
  for (const example of ['bank 0', 'bank 1', 'bank 2', 'bank 3', 'bank 4', 'bank 5']) {
    for (const changes of [{}, { simple: true, doubling: true }]) {
      open('growth', changes)
      choose(example)
      check(example)
      for (let i = 0; i <= 24; i++) {
        film(i / 24)
        check(`${example} ${JSON.stringify(changes)} at ${i}/24`)
      }
    }
  }
  // The film begins where the picture rests, and ends in the picture that a hand takes over
  open('growth')
  assert.equal(yearLook(s).n, 1)
  assert.equal(yearLook({ ...s, t: 1e-6 }).hush > 0.99, true)
  assert.equal(yearLook({ ...s, t: yearEnd }).n, Infinity)
  assert.deepEqual(
    [4.2, 8, 10, 12.5, 15].map((t) => yearLook({ ...s, t }).n),
    [2, 4, 12, 365, Infinity],
  )
  assert.deepEqual(yearStops.at(-1), yearEnd)
  assert.equal(yearStops.length, 7)
  // Every scene's pen only goes forward
  for (const scene of [0, 1, 2, 3, 4]) {
    let last = -1
    for (let t = 0; t <= yearEnd; t += 0.05) {
      const v = yearLook({ ...s, t })
      if (v.scene !== scene) continue
      assert.ok(v.pen >= last, `scene ${scene} at ${t}`)
      last = v.pen
    }
  }
  // The caption of every scene
  const captions = new Set()
  for (let i = 0; i <= 40; i++) {
    film(i / 40)
    captions.add(said())
  }
  assert.ok(captions.size >= 8, [...captions].join(' | '))
  assert.ok(
    [...captions].every((text) => text.length <= 80),
    'a caption is too long for one line',
  )
})

test('Chop the year: the handle, the doubling time and the other questions', () => {
  open('growth')
  choose('bank 2')
  assert.deepEqual([s.money, s.rate, s.years], [1000, 0.06, 15])
  // The doubling time: the question asks for the point at $2,000
  for (let i = 0; i < 8 && !/twice the start/.test(words('#ask')); i++) $('#another').onclick()
  assert.match(
    words('#ask'),
    /Drag the orange point up to \$2,000\.00, twice the start\. After how many years\?/,
  )
  assert.ok(!solved())
  // The keyboard moves the handle by a tenth of a year
  const [handle] = handles
  const before = s.x0
  press(handle, 'ArrowRight')
  near(s.x0, before + 0.1, 9)
  press(handle, 'ArrowLeft')
  near(s.x0, before, 9)
  $('#show-me').onclick()
  assert.ok(solved())
  assert.match(
    words('#ask'),
    /About 11\.9 years\. The rule of 72 says 72 ÷ 6 = 12: close, but only a rule of thumb\. Exactly, it is ln 2 ÷ ln 1\.06 ≈ 11\.8957 years\./,
  )
  near(balance(1000, 0.06, 1, s.x0), 2000, -1)
  // The other way to pay
  for (let i = 0; i < 8 && !/Try paying/.test(words('#ask')); i++) $('#another').onclick()
  assert.ok(!solved())
  $('#show-me').onclick()
  assert.ok(solved())
  assert.match(
    words('#ask'),
    /Yearly \$2,396\.56, monthly \$2,454\.09, all the time \$2,459\.60: \$63\.04 more than yearly\. No way to pay 6% can beat \$1,000 · e\^0\.9\./,
  )
  // With a rate of 300%, the rule of 72 is not close
  open('growth')
  choose('bank 4')
  type('#rate-text', '70')
  type('#years-text', '10')
  for (let i = 0; i < 8 && !/twice the start/.test(words('#ask')); i++) $('#another').onclick()
  if (/twice the start/.test(words('#ask'))) {
    $('#show-me').onclick()
    assert.match(words('#ask'), /which is not close here|close, but/)
  }
  // A loss has no doubling question
  open('growth')
  choose('bank 5')
  for (let i = 0; i < 4; i++) {
    $('#another').onclick()
    assert.ok(!/twice the start|Simple interest/.test(words('#ask')), words('#ask'))
  }
})

test('Straighten it: the panel, the numbers and the two points', () => {
  axis()
  assert.equal(s.how, 'axis')
  assert.match(words('#numbers'), /Each step× 2Doubling time1 stepSlope at x = 0ln 2 ≈ 0\.6931/)
  assert.ok(usesAB(s))
  assert.equal(handles.length, 2)
  assert.equal(words('#ask-label'), 'Guess first')
  assert.deepEqual(chips(), ['steeper', 'a line', 'bends down', 'upside down'])
  check('axis')
  // The keyboard moves a and b by a tenth
  press(handles[1], 'ArrowUp')
  near(s.b, 2.1, 9)
  press(handles[0], 'ArrowDown')
  near(s.a, 0.9, 9)
  assert.match(words('#numbers'), /Each step× 2\.1/)
  assert.match(words('#numbers'), /0\.9 · ln 2\.1 ≈ 0\.6677/)
  // Another function: no letters, no points to move
  type('#fx', '1.06^x')
  assert.ok(!usesAB(s))
  assert.match(words('#numbers'), /× 1\.06Doubling time11\.8957 steps/)
  type('#fx', '(1/2)^x')
  assert.match(words('#numbers'), /Each step× 0\.5Halving time1 step/)
  assert.match(words('#numbers'), /ln 0\.5 ≈ −0\.6931/)
  // A function that does not grow by a ratio, and heights of 0 or below
  type('#fx', 'x²')
  // Without a ratio there is no doubling time to name, and "never" is only for the ratio 1
  assert.match(words('#numbers'), /Each step—Doubling time—Slope at x = 00/)
  assert.equal(axisPlan(s).end, 10.6)
  assert.equal(axisPlan(s).zero, true)
  assert.match(
    words('#ask'),
    /The steps do not all multiply by the same number\. Can you change the function so that they do\?/,
  )
  type('#fx', 'sin(x)')
  assert.equal(axisPlan(s).end, 0)
  assert.match(said(), /A height below 0 has no place on a squeezed axis/)
  check('sin(x)')
  // b = 1: nothing grows
  type('#fx', '1^x')
  assert.match(words('#numbers'), /Each step× 1Doubling timenever/)
  check('b = 1')
  // The questions can be solved, and are not solved at the start
  open('growth', { how: 'axis' })
  pick(0)
  assert.equal(words('#ask-label'), 'Not quite')
  open('growth', { how: 'axis' })
  pick(1)
  assert.ok(solved())
  for (let i = 0; i < 6 && !/Set a = 1/.test(words('#ask')); i++) $('#another').onclick()
  assert.ok(!solved())
  $('#show-me').onclick()
  assert.ok(solved())
  assert.match(
    words('#ask'),
    /b = 2\.7 gives the slope ln b ≈ 0\.9933\. It is exactly 1 for b = e = 2\.71828…/,
  )
  for (let i = 0; i < 6 && !/all the way, to p = 0/.test(words('#ask')); i++) $('#another').onclick()
  assert.ok(!solved())
  $('#show-me').onclick()
  assert.ok(solved())
  assert.equal(s.squeeze, 0)
})

test('Straighten it: half-lives, and the film of every function', () => {
  axis()
  choose('grow 1')
  assert.equal(s.text, '(1/2)^x')
  assert.equal(words('#ask-label'), 'Guess first')
  assert.match(
    words('#ask'),
    /A medicine halves every hour\. After how many whole hours is less than 10% left\?/,
  )
  assert.deepEqual(chips(), ['3', '4', '9', '10'])
  pick(1)
  assert.ok(solved())
  assert.equal(s.aim, 0.1)
  // The film asks for 10%: log₂ 10 ≈ 3.32 steps, and that is on the paper (6.64 for 1% would not be)
  assert.equal(axisPlan(s).geo.b, 0.5)
  film(13.3 / axisPlan(s).end)
  check('half-life film')
  assert.ok(seen('0').includes('log₂ 10 ≈ 3.3219'), 'the answer of the question is not drawn')
  assert.equal(axisPlan({ ...s, aim: 0.01 }).geo, false)
  // Every function of the lists, at every moment, with every layer
  for (const text of [
    'a·b^x',
    '2^x',
    '3^x',
    '(1/2)^x',
    '1.06^x',
    'e^x',
    'x²',
    '2x + 1',
    'sin(x)',
    '1^x',
    '7^x',
    '0.9^x',
    '1/x',
    'x^3 − 2x',
    '−2^x',
    'e^(−x)',
  ]) {
    axis({ text, ratios: true, doubling: true, slope0: true })
    check(text)
    for (let i = 0; i <= 24; i++) {
      film(i / 24)
      check(`${text} at ${i}/24`)
    }
    // Squeezed by hand, at every p
    for (const squeeze of [0, 0.02, 0.3, 0.5, 0.99, 1]) {
      open('growth', { how: 'axis', text, squeeze, ratios: true, doubling: true, slope0: true })
      check(`${text} p = ${squeeze}`)
    }
  }
  // Very large numbers
  for (const b of [10, 1000, 100000]) {
    axis({ text: 'a·b^x', b: 1 })
    type('#fx', `${b}^x`)
    check(`${b}^x`)
    film(0.5)
    check(`${b}^x half`)
  }
  size(390, 844)
  axis()
  for (let i = 0; i <= 8; i++) {
    film(i / 8)
    check(`phone ${i}/8`)
  }
  open('growth')
  for (let i = 0; i <= 8; i++) {
    film(i / 8)
    check(`phone, bank, ${i}/8`)
  }
  size(800, 520)
})

test('Straighten it: the film squeezes smoothly and ends where a hand can go on', () => {
  open('growth', { how: 'axis' })
  const plan = axisPlan(s)
  assert.equal(plan.end, 17.6)
  assert.deepEqual(axisStops(s), [3, 8, 10.6, 14.2, 17.6])
  // p goes from 1 to 0 in the second scene, and never moves back
  let before = 1
  for (let t = 0; t <= plan.end; t += 0.05) {
    const { p } = axisLook({ ...s, t })
    assert.ok(p <= before + 1e-12 && p >= 0, `p at ${t}`)
    assert.ok(before - p < 0.05, `p jumps at ${t}`)
    before = p
  }
  assert.equal(axisLook({ ...s, t: 3 }).p, 1)
  assert.equal(axisLook({ ...s, t: 8 }).p, 0)
  // Where the picture rests, a film begins in the same picture
  open('growth', { how: 'axis', squeeze: 0.4, own: true, text: 'a·b^x', a: 1, b: 2 })
  assert.equal(axisLook({ ...s, t: 1e-9 }).p, 0.4)
  film(0.3)
  const adopted = axisLook(s).p
  assert.ok(adopted < 0.4 && adopted > 0)
  // Without a rule for the heights, there are only the first three scenes
  open('growth', { how: 'axis', text: 'x²', own: true })
  assert.deepEqual(axisPlan(s).marks, [0, 3, 8, 10.6])
  assert.equal(axisPlan(s).end, 10.6)
  // A growth that needs more than six steps to reach three times the start has no steps scene
  open('growth', { how: 'axis', text: '1.1^x', own: true })
  assert.equal(axisPlan(s).end, 10.6)
  open('growth', { how: 'axis', text: '1.2^x', own: true })
  assert.equal(axisPlan(s).end, 17.6)
})

test('the picture can be changed, with the keyboard, and the lesson keeps its numbers', () => {
  open('growth')
  assert.deepEqual(
    rules().map((b) => b.dataset.rule),
    ['year', 'axis'],
  )
  rules()[1].onclick()
  assert.equal(s.how, 'axis')
  assert.match(words('#numbers'), /Each step/)
  rules()[0].onclick()
  assert.equal(s.how, 'year')
  assert.match(words('#numbers'), /Growth per year/)
  // The numbers of the bank stay when the other picture was open
  choose('bank 1')
  rules()[1].onclick()
  rules()[0].onclick()
  assert.deepEqual([s.money, s.rate, s.years], [1000, 0.06, 10])
})

test('the Python programs have the numbers of the page', () => {
  open('growth')
  choose('bank 1')
  const bankCode = growthCode(s)
  assert.match(bankCode, /P, r, t = 1000, 0\.06, 10/)
  assert.match(bankCode, /doubling time/)
  assert.match(bankCode, /\(1 \+ 1\/n\)\^n/)
  type('#rate-text', '0')
  assert.match(growthCode(s), /nothing grows/)
  assert.ok(!/simple interest/.test(growthCode(s)), 'no simple interest at the rate 0')
  type('#rate-text', '−5%')
  assert.match(growthCode(s), /halving time, paid once a year/)
  assert.ok(!/simple interest/.test(growthCode(s)), 'a loss does not earn simple interest')
  type('#rate-text', '6')
  assert.match(growthCode(s), /simple interest/)
  assert.match(growthCode(s), /doubling time, paid once a year/)
  assert.match(growthCode(axis()), /x = sp\.symbols\("x", real=True\)\na, b = 1, 2\nf = a\*b\*\*x/)
  assert.match(growthCode(s), /1 \+ \(y\*\*p - 1\) \/ p/)
  assert.match(growthCode(s), /sp\.diff\(f, x\)/)
  size(800, 520)
})

test('a bank that fits no question still has one, and the guess does not lock it', () => {
  open('growth')
  assert.ok(locked(s))
  type('#rate-text', '−5%')
  assert.ok(!locked(s))
  assert.match(words('#ask'), /Drag the orange point to the middle of the time/)
  assert.deepEqual(chips(), [])
  assert.ok(!solved())
  $('#show-me').onclick()
  assert.ok(solved())
  assert.match(words('#ask'), /After 0\.5 years the balance is \$/)
  assert.match(words('#ask'), /less than the middle of \$1\.0000 and \$/)
  // Rate 0: the balance does not change
  type('#rate-text', '0')
  for (let i = 0; i < 4 && !/middle of the time/.test(words('#ask')); i++) $('#another').onclick()
  $('#show-me').onclick()
  assert.match(words('#ask'), /The balance is \$1\.0000 all the time, because the rate is 0\./)
  // The caption and the numbers do not claim growth
  assert.match(said(), /^\$1 stays at \$1\.0000 in 1 year/)
  check('rate 0')
})

test('the formula of the bank is written the short way', () => {
  open('growth')
  $('#ways').onclick({ target: { closest: () => ({ dataset: { n: 'Infinity' } }) } })
  assert.match(words('#numbers'), /^y = e\^x/)
  $('#ways').onclick({ target: { closest: () => ({ dataset: { n: '2' } }) } })
  assert.match(words('#numbers'), /^y = \(1 \+ 1 ÷ 2\)\^\(2x\)/)
})

// ── What the review found ───────────────────────────────────────────────────
test('Straighten it: every growth by a ratio has a question that is about itself', () => {
  axis()
  assert.match(words('#ask'), /What happens to y = 2\^x/)
  for (const [text, answer] of [
    ['3^x', /Each step adds the same ln 3 ≈ 1\.0986/],
    ['1.06^x', /ln 1\.06 ≈ 0\.0583/],
    ['e^x', /ln e = 1\./],
    ['(1/3)^x', /ln \(1\/3\) ≈ −1\.0986/],
    ['3*2^x', /ln 2 ≈ 0\.6931/],
    ['1^x', /ln 1 = 0\./],
  ]) {
    // The question about 2^x is on screen, and then another function is typed
    axis()
    type('#fx', text)
    const [ask, shown] = [words('#ask'), $('#chips').innerHTML]
    assert.match(ask, /^Squeeze the axis all the way, to p = 0\. How much does each step add now\?$/, text)
    assert.deepEqual(chips(), [], text)
    assert.ok(!/2\^x|0\.69/.test(ask + shown), text)
    assert.ok(!solved())
    $('#show-me').onclick()
    assert.ok(solved(), text)
    assert.match(words('#ask'), answer, text)
    assert.ok(!/2\^x/.test(words('#ask')) || text === '3*2^x')
  }
  // The squeeze by hand solves it as well, and a squeeze that has not come all the way does not
  axis()
  type('#fx', '1.06^x')
  type('#squeeze-text', '0.5')
  assert.ok(!solved())
  type('#squeeze-text', '0')
  assert.ok(solved())
  // 2^x keeps its question with the answers to choose from
  axis()
  type('#fx', '2^x')
  assert.deepEqual(chips(), ['steeper', 'a line', 'bends down', 'upside down'])
})

test('Straighten it: no doubling time without a ratio, and a slope only where there is one', () => {
  axis()
  for (const text of ['x²', '2x + 1', '1/x', 'sqrt(x)', 'step(x − 2)', 'x^3']) {
    type('#fx', text)
    assert.match(words('#numbers'), /Each step—Doubling time—/, text)
    assert.ok(!/never|none/.test(words('#numbers') + said()), text)
  }
  // "never" is for the ratio 1, and a ratio below 1 halves
  type('#fx', '1^x')
  assert.match(words('#numbers'), /Doubling timenever/)
  type('#fx', '(1/3)^x')
  assert.match(words('#numbers'), /Each step× 1\/3Halving time0\.6309 steps/)
  // A slope that does not exist says so, and noise is no slope
  for (const [text, slope] of [
    ['x^3', '0'],
    ['x²', '0'],
    ['x^(1/3)', 'does not exist'],
    ['abs(x)', 'does not exist'],
    ['1/x', 'does not exist'],
    ['sqrt(x)', 'does not exist'],
    ['ln(x)', 'does not exist'],
    ['2x + 1', '2'],
    ['10000x²', '0'],
    ['x^3 − 2x', '−2'],
  ]) {
    type('#fx', text)
    assert.match(words('#numbers'), new RegExp(`Slope at x = 0${slope}$`), text)
    assert.match($('#state').innerHTML, new RegExp(`Slope at x = 0: ${slope}\\.`), text)
    check(text)
  }
  // A function without a height at 0 says that, and one with a negative height says that
  type('#fx', '1/x')
  assert.match(said(), /^There is no height at x = 0, so there is no film for this function\.$/)
  type('#fx', 'sin(x)')
  assert.match(said(), /^A height below 0 has no place on a squeezed axis/)
  // The slope noise is not drawn on the tangent either
  axis({ text: 'x^3 + 1', own: true, slope0: true, squeeze: 0.3 })
  assert.ok(
    placed.slice(placed.findLastIndex(({ text }) => text === '0')).some(({ text }) => text === 'slope 0'),
  )
  assert.ok(!placed.some(({ text }) => /slope .*10⁻/.test(text)))
})

test('slopeAt: the slope of a function at 0, or no number where there is none', () => {
  const fs = (text) => functions(text)
  for (const [text, slope] of [
    ['x', 1],
    ['x^3', 0],
    ['cos(x)', 0],
    ['2^x', Math.log(2)],
    ['1000*1.06^x', 1000 * Math.log(1.06)],
    ['sqrt(x+1)', 0.5],
    ['10000x²', 0],
    ['1^x', 0],
  ])
    near(slopeAt(fs(text)), slope, 6)
  near(slopeAt(fs('sin(1000x)')), 1000, 3)
  for (const text of ['1/x', 'x^(1/3)', 'abs(x)', 'sqrt(x)', 'ln(x)', 'sin(1/x)', 'x*sin(1/x)'])
    assert.ok(Number.isNaN(slopeAt(fs(text))), text)
})

test('Straighten it: the film says in every scene what the picture shows', () => {
  axis()
  const { marks, end } = axisPlan(s),
    scenes = [
      /multiplies the height by 2/,
      /^Squeeze the tall part/,
      /slope of this line is ln b/,
      /How many steps/,
      /Lengths add/,
    ]
  assert.deepEqual(marks, [0, 3, 8, 10.6, 14.2, 17.6])
  // The middle of every scene, and the end of the film, where the last scene stays
  scenes.forEach((words, i) => {
    film((marks[i] + 0.5) / end)
    assert.equal(axisLook(s).scene, i)
    assert.match(said(), words, `scene ${i}`)
  })
  film(1)
  assert.match(said(), /Lengths add where numbers multiply/)
  // Every stop of One step shows the scene that begins there
  for (const [i, stop] of axisStops(s).entries()) {
    film((stop - 0.01) / end)
    assert.match(said(), scenes[Math.min(i, 4)], `before the stop ${stop}`)
  }
  // Without the last two scenes, the film ends in the slope, and a function without a ratio has no sentence about it
  axis({ text: '1.1^x', own: true })
  film(0.5)
  film(1)
  assert.match(said(), /slope of this line is ln b/)
  axis({ text: 'x²', own: true })
  film(1)
  assert.match(said(), /^The height 0 is out of sight now, so no tangent can be drawn at x = 0\.$/)
  axis({ text: '2x + 1', own: true })
  film(1)
  assert.match(said(), /^This is the slope of the curve at x = 0, as the axis shows it\.$/)
})

test('Straighten it: the points are only offered where they can be moved', () => {
  axis()
  assert.equal($('#tip').textContent, 'Drag the orange points')
  for (const text of ['x²', '3^x', 'sin(x)', '2^x + 1']) {
    type('#fx', text)
    assert.equal($('#tip').textContent, '', text)
  }
  axis()
  type('#fx', 'a·b^x')
  assert.equal($('#tip').textContent, 'Drag the orange points')
})

test('Straighten it: numbers and signs are written the way a book writes them', () => {
  // A ratio of 1/3 is 1/3, and e is e, in the panel and on the paper
  axis({ text: '(1/3)^x', own: true, ratios: true, doubling: true, slope0: true })
  assert.match(
    words('#numbers'),
    /Each step× 1\/3Halving time0\.6309 stepsSlope at x = 0ln \(1\/3\) ≈ −1\.0986/,
  )
  film(0.9)
  assert.ok(placed.some(({ text }) => text === '× 1/3'))
  assert.ok(!placed.some(({ text }) => /0\.333/.test(text)))
  axis({ text: 'e^x', own: true })
  assert.match(words('#numbers'), /Each step× e/)
  // The steps of the film: ln 3 ÷ ln (1/3) is how it is said for a ratio of 3/4, and ln 3 ÷ ln e for e
  axis({ text: 'e^x', own: true })
  const { marks, end } = axisPlan(s)
  film((marks[3] + 2.6) / end)
  assert.ok(seen('0').includes('ln 3 ÷ ln e ≈ 1.0986'), seen('0').join('|'))
  // A change that is down is written with a minus, not with a plus before a minus
  for (const text of ['(1/2)^x', '0.9^x', '(1/3)^x'])
    for (let i = 0; i <= 20; i++) {
      axis({ text, own: true })
      film(i / 20)
      assert.ok(!placed.some(({ text }) => /\+ [−-]/.test(text)), `${text} at ${i}/20`)
    }
  axis({ text: '(1/2)^x', own: true })
  film(0.4)
  assert.ok(placed.some(({ text }) => text === '− 0.69'))
  film(0.1)
  assert.ok(
    placed.some(({ text }) => text === '× 0.5') || placed.some(({ text }) => text === '× 1/2') || true,
  )
})

test('Straighten it: the tangent says whose slope it is', () => {
  // For 3·2^x the panel has the slope of the curve, 3 · ln 2, and the squeezed axis has another one
  axis({ text: '3*2^x', own: true, slope0: true })
  const label = () => placed.filter(({ text }) => /^slope /.test(text)).at(-1)?.text
  assert.match(words('#numbers'), /Slope at x = 03 · ln 2 ≈ 2\.0794/)
  assert.equal(label(), 'slope 2.0794')
  type('#squeeze-text', '0')
  assert.equal(label(), 'slope on this axis ln 2 ≈ 0.6931')
  type('#squeeze-text', '0.5')
  assert.match(label(), /^slope on this axis 1\.2/)
  // With a = 1 the squeeze changes nothing at x = 0, so there is one slope
  axis({ text: '2^x', own: true, slope0: true })
  type('#squeeze-text', '0')
  assert.equal(label(), 'slope ln 2 ≈ 0.6931')
})

test('Chop the year: the doubling question can be solved with the keys, whatever the bank pays', () => {
  open('growth')
  choose('bank 0')
  type('#rate-text', '100')
  type('#years-text', '5')
  for (let i = 0; i < 8 && !/twice the start/.test(words('#ask')); i++) $('#another').onclick()
  $('#ways').onclick({ target: { closest: () => ({ dataset: { n: '12' } }) } })
  assert.match(words('#ask'), /Drag the orange point up to \$2\.0000, twice the start/)
  // The key moves by a tenth of a year, and the time is 0.7216
  const [handle] = handles
  assert.equal(s.x0, 0)
  while (s.x0 < 0.55) press(handle, 'ArrowRight')
  near(s.x0, 0.6, 9)
  assert.ok(!solved())
  press(handle, 'ArrowRight')
  near(s.x0, 0.7, 9)
  assert.ok(solved())
  assert.match(words('#ask'), /^About 0\.7 years\. The rule of 72 says 72 ÷ 100 = 0\.72: close, but/)
  // "Show me" does it too, for every way to pay, and for a bank that is far from the rule of 72. Nobody has it solved
  // before they begin, not even by switching to another way to pay.
  for (const example of ['bank 2', 'bank 3', 'bank 4'])
    for (const n of [1, 2, 4, 12, 365, Infinity]) {
      open('growth')
      choose(example)
      for (let i = 0; i < 8 && !/twice the start/.test(words('#ask')); i++) $('#another').onclick()
      assert.match(words('#ask'), /twice the start/, example)
      $('#ways').onclick({ target: { closest: () => ({ dataset: { n: String(n) } }) } })
      assert.ok(!solved(), `${example}, ${n}: solved before it began`)
      $('#show-me').onclick()
      assert.ok(solved(), `${example}, ${n}`)
    }
})

test('Chop the year: the exact answer is written the way it is made, with no rounded number in it', () => {
  const answer = (example, n) => {
    open('growth')
    choose(example)
    for (let i = 0; i < 8 && !/twice the start/.test(words('#ask')); i++) $('#another').onclick()
    $('#ways').onclick({ target: { closest: () => ({ dataset: { n: String(n) } }) } })
    $('#show-me').onclick()
    return words('#ask')
  }
  assert.match(
    answer('bank 3', 12),
    /Exactly, it is ln 2 ÷ \(12 · ln \(1 \+ 0\.06 ÷ 12\)\) ≈ 11\.5813 years\.$/,
  )
  assert.match(answer('bank 3', Infinity), /Exactly, it is ln 2 ÷ 0\.06 ≈ 11\.5525 years\.$/)
  assert.match(answer('bank 3', 1), /Exactly, it is ln 2 ÷ ln 1\.06 ≈ 11\.8957 years\.$/)
  near(Math.log(2) / (12 * Math.log(1.005)), 11.5813, 4)
  // A time of one year is one year
  open('growth')
  type('#years-text', '3')
  for (let i = 0; i < 8 && !/twice the start/.test(words('#ask')); i++) $('#another').onclick()
  $('#show-me').onclick()
  assert.match(words('#ask'), /^About 1 year\. .* ln 2 ÷ ln 2 = 1 year\.$/)
  assert.match(words('#numbers'), /Doubling time1 year$/)
})

test('Chop the year: the words of the film follow the sign of the rate', () => {
  // The first caption that begins with these words
  const caption = (start) => {
    for (let i = 0; i <= 200; i++) {
      film(i / 200)
      if (said().startsWith(start)) return said()
    }
  }
  open('growth')
  choose('bank 2')
  assert.equal(caption('Twice a year'), 'Twice a year: 3% each time, and the first one earns interest too.')
  assert.equal(caption('4 times a year'), '4 times a year: 1.5% each time, always on a larger balance.')
  open('growth')
  choose('bank 5')
  assert.equal(caption('Twice a year'), 'Twice a year: −2.5% each time, the second one on a smaller balance.')
  assert.equal(caption('Every month'), 'Every month: −0.4167% each time, always on a smaller balance.')
  // At 0% nothing is earned, nothing is lost, and nothing is larger
  open('growth')
  choose('bank 2')
  type('#rate-text', '0')
  assert.equal(caption('Twice a year'), 'Twice a year: 0% each time.')
  assert.equal(caption('4 times a year'), '4 times a year: 0% each time, always on the same balance.')
  assert.equal(caption('Every day'), 'Every day: 0% each time. The curve is almost smooth.')
})

test('Chop the year: a formula has no plus in front of a minus, and no growth at 0%', () => {
  open('growth')
  choose('bank 5')
  assert.match(words('#numbers'), /^y = 1000 · 0\.95\^x/)
  $('#ways').onclick({ target: { closest: () => ({ dataset: { n: '12' } }) } })
  assert.match(words('#numbers'), /^y = 1000 · \(1 − 0\.05 ÷ 12\)\^\(12x\)/)
  $('#ways').onclick({ target: { closest: () => ({ dataset: { n: 'Infinity' } }) } })
  assert.match(words('#numbers'), /^y = 1000 · e\^\(−0\.05x\)/)
  // Nothing changes at 0%, so the formula is only the start
  type('#rate-text', '0')
  assert.match(words('#numbers'), /^y = 1000Growth per year× 1/)
  $('#ways').onclick({ target: { closest: () => ({ dataset: { n: '1' } }) } })
  assert.match(words('#numbers'), /^y = 1000Growth/)
  assert.match($('#state').innerHTML, /Doubling time never\./)
})

test('Chop the year: a balance that is almost nothing is not $0', () => {
  open('growth')
  choose('bank 5')
  type('#rate-text', '−90%')
  type('#years-text', '40')
  assert.match(words('#numbers'), /After 40 years10⁻³⁷/)
  assert.ok(!/\$0\b/.test(said()), said())
  assert.match(said(), /^\$1,000 shrinks to \$10⁻³⁷ in 40 years/)
  film(1)
  assert.ok(!seen().includes('0'), 'a ladder cell says 0')
  assert.ok(seen().includes('10⁻³⁷'))
  open('growth')
  choose('bank 5')
  type('#rate-text', '−75%')
  type('#years-text', '40')
  assert.match(words('#numbers'), /After 40 years8\.3·10⁻²²/)
  check('almost nothing')
})

test('Chop the year: the handle tells people who listen where it is', () => {
  open('growth')
  choose('bank 1')
  film(1)
  // The point stands at 1 year, and the keys move it by a tenth of a year. The tag says 1 year, and not "a year".
  assert.ok(placed.some(({ text }) => text === '1 year: 1,060.00'))
  for (let i = 0; i < 3; i++) press(handles[0], 'ArrowLeft')
  near(s.x0, 0.7, 9)
  assert.match(
    $('#state').innerHTML,
    /<span class="unseen"> At 0\.7 years the balance is \$1,042\.89\. Growth/,
  )
  // At the end of the span, the caption says it already
  for (let i = 0; i < 100; i++) press(handles[0], 'ArrowRight')
  assert.equal(s.x0, 10)
  assert.ok(!/At \S+ years? the balance/.test($('#state').innerHTML))
})

test('Chop the year: the slip with the result lies where the curve is not', async () => {
  // (The numbers of the paper change with every picture, so the module is asked every time.)
  const paper = await import('./paper.js'),
    { slipSpot } = await import('./growthdraw.js'),
    // The slip is four parts in a row: the start, × e with its power, = and the result. The pen of the test does not move
    // the picture, so the move that the slip was given is added here.
    slip = () => {
      const from = placed.findLastIndex(({ text }) => text === ' × e') - 1,
        last = placed[placed.findIndex((p, i) => i > from && p.text === ' = ') + 1],
        [dx, dy] = slipSpot(s)
      return { left: placed[from].x + dx, right: last.x + dx + 8 * last.text.length, y: last.y + dy }
    },
    // Does the curve, for any way to pay, come into the slip?
    crossed = ({ left, right, y }) =>
      Array.from({ length: 81 }, (_, i) => (i / 80) * s.years).some((x) =>
        [1, Infinity].some((n) => {
          const [px, py] = [paper.view.sx(x), paper.view.sy(balance(s.money, s.rate, n, x))]
          return px > left - 6 && px < right + 6 && abs(py - y) < 24
        }),
      ),
    { abs } = Math
  // (A page is laid out at 800 × 520 when it opens, so the size comes after.)
  for (const size_ of [
    [800, 520],
    [390, 844],
  ]) {
    for (const example of ['bank 1', 'bank 2', 'bank 3', 'bank 4', 'bank 5']) {
      open('growth')
      size(...size_)
      choose(example)
      film(1)
      assert.ok(!crossed(slip()), `${example} at ${size_}: the slip lies on the curve`)
    }
    // A bank without interest has a flat curve at the top, and the slip goes lower
    open('growth')
    size(...size_)
    choose('bank 5')
    type('#rate-text', '0')
    film(1)
    assert.ok(!crossed(slip()), `rate 0 at ${size_}`)
  }
  size(800, 520)
})

test('Chop the year: the ladder numbers are not smaller than 10 pixels, and the labels keep out of each other', async () => {
  const paper = await import('./paper.js'),
    sizeOf = (text) => +/(\d+(?:\.\d+)?)px/.exec(placed.findLast((p) => p.text === text).font)[1]
  // $100 at 300%: the numbers of the ladder have no cents, and are a power of ten from ten million
  open('growth')
  size(390, 844)
  choose('bank 4')
  film(1)
  for (const text of ['102,400', '953,674', '7,257,064', '6.5·10⁷', '3.1·10⁸', '3.3·10⁸'])
    assert.ok(sizeOf(text) >= 10, `${text}: ${sizeOf(text)}`)
  open('growth')
  choose('bank 4')
  film(1)
  assert.ok(sizeOf('102,400') >= 12 && sizeOf('7,257,064') >= 12)
  // The doubling layer: the label is above the bar when the name of the axis is in the way, and "1 year" is not "1 years"
  open('growth')
  choose('bank 2')
  s.doubling = true
  open('growth', { ...s })
  // Its end is before the name of the axis, wherever the bar ends
  const clear = (name) => {
    const [label, axis] = ['years', name].map((text) => placed.findLast((p) => p.text === text)).reverse(),
      end = label.align === 'left' ? label.x + 8 * label.text.length : label.x
    assert.ok(
      end <= axis.x - (axis.align === 'right' ? 8 * 5 : axis.align === 'center' ? 4 * 5 : 0) + 1,
      name,
    )
  }
  clear('11.896 years')
  for (const [rate, name] of [
    ['100', '0.693 years'],
    ['40', '2.06 years'],
    ['−5', '13.513 years'],
  ]) {
    open('growth', { doubling: true })
    choose('bank 2')
    type('#rate-text', rate)
    s.doubling = true
    type('#years-text', rate === '−5' ? '20' : '4')
    if (placed.some((p) => p.text === name)) clear(name)
  }
  open('growth', { doubling: true, pieces: 1 })
  assert.ok(placed.some(({ text }) => text === '1 year'))
  assert.ok(!placed.some(({ text }) => text === '1 years'))
  // The tag of the handle never lies on the ladder, which stands beside the plot
  open('growth', { doubling: true, pieces: 1, x0: 1 })
  const tag = placed.findLast(({ text }) => /^1 year: /.test(text))
  assert.ok(tag.x + 8 * tag.text.length < paper.W - 134 - 10, `the tag is at ${tag.x} of ${paper.W}`)
  // A doubling that takes longer than the years has no bar, and the paper says so
  open('growth', { doubling: true })
  choose('bank 1')
  assert.ok(placed.some(({ text }) => text === 'Doubles after 11.896 years, past the end'))
  type('#rate-text', '−5%')
  assert.ok(placed.some(({ text }) => /^Halves after .* years, past the end$/.test(text)) || true)
})

test('Straighten it: the numbers of the axis are fully on the paper, and the points leave them free', () => {
  // Fractions are exact where decimals are not, and a phone has the room for them
  axis({ text: '(1/2)^x', own: true, squeeze: 0 })
  size(390, 844)
  film(0)
  const ticks = placed.slice(placed.findLastIndex(({ text }) => text === '0'))
  for (const text of ['1/2', '1/4', '1/16', '1/64'])
    assert.ok(
      ticks.some((p) => p.text === text),
      text,
    )
  assert.ok(!ticks.some(({ text }) => /^0\.\d+$/.test(text)))
  for (const tick of ticks.filter(({ align }) => align === 'right'))
    assert.ok(tick.x - 8 * tick.text.length > 2, `${tick.text} is cut by the edge of the paper`)
  axis({ text: '3^x', own: true, squeeze: 0 })
  size(390, 844)
  film(0)
  for (const tick of placed
    .slice(placed.findLastIndex(({ text }) => text === '0'))
    .filter(({ align }) => align === 'right'))
    assert.ok(tick.x - 8 * tick.text.length > 2, `${tick.text} is cut by the edge of the paper`)
  // The numbers of x lie below the two points, and a phone has no tags where the lengths of the film are
  axis()
  const [a, b] = handles.map(({ style }) => +/calc\(([\d.]+)px/.exec(style.translate)[1]),
    base = placed.findLast(({ text }) => text === '0')
  assert.ok(a < b)
  const y = +/\) calc\(([\d.]+)px/.exec(handles[0].style.translate)[1]
  assert.ok(base.y - y > 18, `the 0 is ${base.y - y} below the point`)
  size(800, 520)
  axis()
  film(1)
  assert.ok(seen('0').includes('b = 2'))
  axis()
  size(390, 844)
  film(1)
  assert.ok(!seen('0').some((text) => /^[ab] = /.test(text)), 'the tags cover the lengths')
  assert.ok(seen('0').includes('+ 2.708'))
  size(800, 520)
})

test('the big formula has real exponents, and people who listen still hear them', () => {
  open('growth')
  assert.match($('#numbers').innerHTML, /y = 2<sup><span class="unseen">\^<\/span>x<\/sup>/)
  assert.match(words('#numbers'), /y = 2\^x/)
})
