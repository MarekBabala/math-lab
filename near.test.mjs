// The first part of the Limits lesson without a browser
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { holes, breaks, tame, glued } from './samples.mjs'
import {
  $,
  s,
  handles,
  frames,
  calm,
  table,
  wait,
  lesson,
  open,
  choose,
  film,
  solved,
  press,
  type,
  words,
  check,
} from './test-page.mjs'

const { start, openNear, drawNear, limitOf } = await import('./near.js'),
  { read, compile } = await import('./functions.mjs')
lesson(start, { near: [openNear, drawNear] })
const examples = Object.entries({ holes, breaks, tame, glued }).flatMap(([group, list]) =>
    list.map((_, i) => `${group} ${i}`),
  ),
  // The table as text. A row is empty until h is that small.
  cells = () =>
    table().map((row) => row.children.slice(1).map((cell) => cell.innerHTML.replace(/<.*?>/g, '')))

test('every moment of the film can be drawn, and every distance', () => {
  for (const example of examples)
    for (const mode of [{}, { boxes: false }]) {
      open('near', mode)
      choose(example)
      for (const point of [false, true]) {
        $('#point').onchange({ target: { checked: point } })
        const where = [example, JSON.stringify(mode), point].join(' ')
        check(where)
        for (let i = 0; i <= 48; i++) {
          film(i / 48)
          check(`${where} at ${i}/48`)
        }
        film(0)
        for (const h of [1, 0.5, 0.03, 0.001, 1e-6]) {
          type('#h-text', String(h))
          check(`${where}, h = ${h}`)
        }
      }
      // And all other places
      for (let x = -40; x <= 40; x++) {
        type('#x0-text', String(x / 10))
        check(`${example} at ${x / 10}`)
      }
    }
})
test('the page says what a textbook says', () => {
  for (const [example, answer, state] of [
    ['holes 0', '= 2', 'Both sides head for 2, although f(1) has no value'],
    ['holes 1', '= 1', 'Both sides head for 1, although f(0) has no value'],
    ['holes 2', '= 1/2 = 0.5', 'Both sides head for 0.5, although f(0) has no value'],
    ['holes 3', '= 1/4 = 0.25', 'Both sides head for 0.25, although f(0) has no value'],
    ['holes 4', '= 1', 'Both sides head for 1, although f(0) has no value'],
    ['holes 5', '= e ≈ 2.7183', 'Both sides head for e, although f(0) has no value'],
    ['breaks 0', 'does not exist', '1 from the left, but 3 from the right: no limit'],
    ['breaks 1', 'does not exist', '−1 from the left, but 1 from the right: no limit'],
    ['breaks 2', '= ∞', 'The heights grow without end. No number is the limit'],
    ['breaks 3', 'does not exist', '−∞ from the left, but ∞ from the right: no limit'],
    ['breaks 4', 'does not exist', 'The heights never settle, so there is no limit'],
    ['tame 0', '= 1', 'The limit is the height that is there: f is continuous at 1'],
    ['tame 1', '= 0', 'Both sides head for 0, although f(0) has no value'],
    ['tame 2', '= 0', 'f ends here. From the right, the heights head for 0'],
    ['tame 3', '= 0', 'f ends here. From the right, the heights head for 0'],
    ['glued 0', '= 3/2 = 1.5', 'Both sides head for 1.5, although f(0) has no value'],
    ['glued 1', 'does not exist', '4 from the left, but 2 from the right: no limit'],
  ]) {
    open('near')
    choose(example)
    // First, the page only asks.
    assert.match(words('#numbers'), /= \?$/, example)
    assert.match(words('#state'), /But what happens next to it\?$/, example)
    type('#h-text', '0.01')
    assert.ok(words('#numbers').endsWith(' f(x) ' + answer), `${example}: ${words('#numbers')}`)
    assert.equal(words('#state'), state, example)
    // The film ends with the same words.
    film(1)
    assert.ok(words('#numbers').endsWith(' f(x) ' + answer), example)
    assert.equal(words('#state'), state, example)
  }
  // A limit does not care about the height at the place.
  open('near', { point: true, y0: 3, h: 0.01 })
  assert.equal(words('#state'), 'Both sides head for 2. It does not matter that f(1) is 3')
  // One side only: x → 0 with a small plus
  choose('tame 2')
  assert.match($('#numbers').innerHTML, /Limit for x to 0 from the right.*x → 0<sup>\+<\/sup>/)
})
test('the table fills up on the way to the limit', () => {
  open('near')
  assert.deepEqual(cells(), [
    ['1', '3'],
    ['', ''],
    ['', ''],
    ['', ''],
    ['', ''],
  ])
  type('#h-text', '0.01')
  assert.deepEqual(cells(), [
    ['1', '3'],
    ['1.9', '2.1'],
    ['1.99', '2.01'],
    ['', ''],
    ['2', '2'],
  ])
  type('#h-text', '0.001')
  assert.deepEqual(cells()[3], ['1.999', '2.001'])
  // Its buttons set the distance.
  table()[1].button.onclick()
  assert.equal(s.h, 0.1)
  assert.equal(cells().filter(([left]) => left).length, 2)
  // Without a height, there is no number.
  choose('tame 2')
  type('#h-text', '0.01')
  assert.deepEqual(cells(), [
    ['—', '1'],
    ['—', '0.3162278'],
    ['—', '0.1'],
    ['', ''],
    ['—', '0'],
  ])
  // Another example starts far away again.
  choose('breaks 3')
  assert.equal(s.h, 1)
  type('#h-text', '0.01')
  assert.deepEqual(cells().at(-1), ['−∞', '∞'])
  // In the film, too, no row comes before its distance.
  open('near')
  for (const [share, rows] of [
    [0, 1],
    [0.05, 1],
    [0.12, 2],
    [0.37, 3],
    [0.62, 4],
    [1, 5],
  ]) {
    film(share)
    assert.equal(cells().filter(([left]) => left).length, rows, 'at ' + share)
  }
})
test('every question can be solved, and none is solved before', () => {
  const heard = new Set()
  for (const example of examples)
    for (let i = 0; i < 6; i++) {
      open('near')
      choose(example)
      for (let k = 0; k < i; k++) $('#another').onclick()
      const question = $('#ask').textContent
      assert.ok(!solved(), `${example}: "${question}" is solved before`)
      heard.add(question)
      $('#show-me').onclick()
      assert.ok(solved(), `${example}: "${question}" cannot be solved`)
      check(example + ', ' + question)
      $('#another').onclick()
      assert.ok(!solved(), `${example}: after "${question}", "${$('#ask').textContent}" is solved before`)
    }
  assert.ok(heard.size > 6, 'only ' + heard.size + ' questions')
})
test('people can guess first, and every answer says why', () => {
  const pick = (i) => $('#chips').onclick({ target: { closest: () => ({ dataset: { i } }) } }),
    labels = () => [...$('#chips').innerHTML.matchAll(/data-i="\d">(.*?)</g)].map(([, label]) => label),
    numbers = new Set()
  for (const example of examples) {
    open('near')
    choose(example)
    if ($('#chips').hidden) continue
    assert.equal($('#ask-label').textContent, 'Guess first')
    assert.match($('#ask').textContent, /^As x → .*, what does f\(x\) head for\?$/)
    const found = limitOf(s),
      right = {
        up: '∞',
        down: '−∞',
        jump: 'no limit',
        split: 'no limit',
        wiggles: 'no limit',
      }[found.kind],
      all = labels(),
      f = compile(read(s.text).tree, s)
    assert.ok(all.length > 2 && all.length < 5 && new Set(all).size === all.length, example)
    let good = 0
    all.forEach((label, i) => {
      open('near')
      choose(example)
      pick(i)
      const why = $('#ask').textContent
      assert.ok(why.length < 112, `${example}, ${label}: ${why.length} letters`)
      // The film has shown why, and the paper has the guess.
      assert.equal(s.t, 12)
      check(`${example}, guess ${label}`)
      if (solved()) {
        good++
        if (right) assert.equal(label, right, example)
        else {
          const value = compile(read(label).tree)(0)
          assert.ok(Math.abs(value - found.limit) < 1e-9, `${example}: ${label} is not ${found.limit}`)
        }
      } else assert.equal($('#ask-label').textContent, 'Not quite')
      // Every height in an answer is right.
      for (const [, x, y] of why.matchAll(/at x\s=\s([−\d.]+) (?:the height|it) is ([−\d.,]*\d)/gi)) {
        const [place, height] = [x, y].map((n) => +n.replace('−', '-').replace(',', '')),
          digits = y.split('.')[1]?.length ?? 0
        assert.ok(
          Math.abs(f(place) - height) <= 0.5001 * 10 ** -digits,
          `${example}, ${label}: f(${x}) is ${f(place)}`,
        )
        numbers.add(example + x)
      }
      // Another answer can follow, and the next question as well.
      pick((i + 1) % all.length)
      assert.notEqual($('#ask').textContent, why, example)
      $('#show-me').onclick()
      assert.ok(!solved() && s.t === 0, example)
    })
    assert.equal(good, 1, example + ' has one right answer')
  }
  assert.ok(numbers.size > 15, 'only ' + numbers.size + ' heights')
  // A function that somebody has typed gets answers as well.
  for (const [text, place, wanted, chips] of [
    ['(x² − 4)/(x − 2)', '2', '4', ['0', '4', '∞', 'no limit']],
    ['x²', '3', '9', ['0', '9', '∞', 'no limit']],
    ['1/(x − 1)²', '1', '∞', ['0', '∞', '−∞']],
    ['ln(x)', '0', '−∞', ['0', '∞', '−∞']],
    ['e^(1/x)', '0', 'no limit', ['0', '∞', 'no limit']],
    ['atan(1/x)', '0', 'no limit', ['−π/2', 'π/2', 'no limit']],
    ['cos(1/x)', '0', 'no limit', ['0', 'no limit']],
    // Nobody can guess 0.8415.
    ['sin(x)', '1', null, []],
  ]) {
    open('near')
    type('#fx', text)
    type('#x0-text', place)
    assert.equal($('#chips').hidden, !wanted, text)
    if (!wanted) continue
    assert.deepEqual(labels(), chips, text)
    chips.forEach((label, i) => {
      open('near', { text, x0: s.x0, own: true })
      pick(i)
      assert.equal(solved(), label === wanted, `${text}: ${label}`)
      check(`${text}, guess ${label}`)
    })
  }
  // Questions lead from one example to the next one, but a typed function stays.
  open('near')
  const seen = new Set()
  for (let i = 0; i < 40; i++) {
    $('#show-me').onclick()
    if (!$('#chips').hidden) $('#show-me').onclick()
    else $('#another').onclick()
    seen.add(s.text)
  }
  assert.equal(seen.size, examples.length)
  type('#fx', 'x³')
  for (let i = 0; i < 6; i++) $('#another').onclick()
  assert.equal(s.text, 'x³')
})
test('people can type a place and a distance', () => {
  open('near')
  for (const [text, place] of [
    ['1/2', 0.5],
    ['π', Math.PI],
    ['−3', -3],
    ['25', 25],
  ]) {
    type('#x0-text', text)
    assert.equal(s.x0, place, text)
    check(text)
  }
  for (const text of ['0', '-0.1', '2', 'x', '', '1e-9']) {
    type('#h-text', text)
    assert.equal(s.h, 1, text)
    assert.equal($('#h-text')['aria-invalid'], true, text)
  }
  type('#h-text', '0.05')
  assert.equal(s.h, 0.05)
  // Any function has its limits.
  for (const [text, place, wanted] of [
    ['(x^3 - 8)/(x - 2)', '2', 12],
    ['tan(x)/x', '0', 1],
    ['(ln(x) - 1)/(x - e)', 'e', 1 / Math.E],
  ]) {
    type('#fx', text)
    type('#x0-text', place)
    assert.ok(Math.abs(limitOf(s).limit - wanted) < 1e-9, text)
    check(text)
  }
})
test('the program asks for the same place', () => {
  for (const [changes, place, sides] of [
    [{}, /^x0 = 1 /m, 2],
    [{ x0: Math.PI / 2, text: 'cos(x)/(x − π/2)', own: true }, /^x0 = sp\.pi ?\/ ?2 /m, 2],
    [{ x0: 0.1, own: true }, /^x0 = sp\.Rational\("0\.1"\) /m, 2],
    [{ x0: 0, text: '√x', own: true }, /^x0 = 0 /m, 1],
  ]) {
    open('near', changes)
    const code = $('#snippet').innerHTML.replace(/<.*?>/g, '').replaceAll('&quot;', '"')
    assert.match(code, place)
    assert.equal(code.match(/sp\.limit\(/g).length, sides)
  }
})
test('the film plays by itself, and a hand can stop it', () => {
  calm.matches = false
  for (const example of ['holes 0', 'breaks 2', 'breaks 4', 'tame 2']) {
    open('near')
    wait(1000)
    choose(example)
    wait(3000)
    assert.equal(frames.size, 0, example + ' does not come to rest')
    $('#play').onclick()
    wait(400)
    assert.ok(s.t > 0.3 && s.t < 0.5, example + ' has not started')
    wait(20000)
    assert.equal($('#play span').textContent, 'Play again', example)
    assert.equal(frames.size, 0, example + ' does not come to rest')
    check(example)
    // An arrow key moves a handle while the film is running. The distance stays what people see.
    $('#rewind').onclick()
    $('#play').onclick()
    wait(4600)
    assert.ok(s.t > 4.4, example)
    const place = handles.find((button) => !button.hidden)
    if (place) press(place, 'ArrowRight')
    else $('#h').oninput({ target: { value: '-1' } })
    assert.equal(s.t, 0, example + ' does not stop')
    wait(2000)
    assert.equal(s.t, 0, example + ' starts again')
    check(example)
  }
  // One function turns into another one, and nothing on the way is wrong.
  for (const example of examples) {
    choose(example)
    for (let i = 0; i < 20; i++) {
      wait(40)
      check('on the way to ' + example)
    }
  }
  calm.matches = true
})
