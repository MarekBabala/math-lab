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
  placed,
  size,
} from './test-page.mjs'

const { start, openNear, drawNear, limitOf, continuity, look } = await import('./near.js'),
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
  // A hole is removable, a jump is a jump, and heights without end are infinite.
  const hole = (n, x) => `Both sides head for ${n}, although f(${x}) has no value: a removable discontinuity`
  for (const [example, answer, state] of [
    ['holes 0', '= 2', hole(2, 1)],
    ['holes 1', '= 1', hole(1, 0)],
    ['holes 2', '= 1/2 = 0.5', hole(0.5, 0)],
    ['holes 3', '= 1/4 = 0.25', hole(0.25, 0)],
    ['holes 4', '= 1', hole(1, 0)],
    ['holes 5', '= e ≈ 2.7183', hole('e', 0)],
    ['breaks 0', 'does not exist', 'x → 1− gives 1, but x → 1+ gives 3: no limit, a jump discontinuity'],
    ['breaks 1', 'does not exist', 'x → 0− gives −1, but x → 0+ gives 1: no limit, a jump discontinuity'],
    ['breaks 2', '= ∞', 'The heights grow without end. No number is the limit: an infinite discontinuity'],
    [
      'breaks 3',
      'does not exist',
      'x → 0− gives −∞, but x → 0+ gives ∞: no limit, an infinite discontinuity',
    ],
    ['breaks 4', 'does not exist', 'The heights never settle, so there is no limit'],
    ['tame 0', '= 1', 'The limit is the height that is there: f is continuous at 1'],
    ['tame 1', '= 0', hole(0, 0)],
    ['tame 2', '= 0', 'f ends here. From the right, the heights head for 0'],
    ['tame 3', '= 0', 'f ends here. From the right, the heights head for 0'],
    ['glued 0', '= 3/2 = 1.5', hole(1.5, 0)],
    ['glued 1', 'does not exist', 'x → 2− gives 4, but x → 2+ gives 2: no limit, a jump discontinuity'],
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
  assert.equal(words('#state'), 'Both sides head for 2, but f(1) is 3: a removable discontinuity')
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
  // Its buttons set the distance. The name of the last one begins with what it shows.
  assert.equal(table().at(-1).button.textContent, '→ 0')
  assert.equal(table().at(-1).button['aria-label'], '→ 0, show the limit')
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
      assert.ok(!$('#ask').textContent.includes('!'), `${example}: "${question}"`)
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
      assert.ok(why.length < 112 && !why.includes('!'), `${example}, ${label}: ${why}`)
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
    // Nobody can guess 0.8415, but a question about continuity has answers as well.
    [
      'sin(x)',
      '1',
      'Yes',
      ['Yes', 'No: f(1) has no value', 'No: there is no limit', 'No: f(1) is not the limit'],
    ],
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
test('a typed function stays until somebody chooses an example', () => {
  // Every question is solved on the way, and Another question is pressed as well.
  const go = () => {
    $('#show-me').onclick()
    if (!$('#chips').hidden) $('#show-me').onclick()
    else $('#another').onclick()
  }
  // One function is an example of its own (after the field has made x^2 into x²), and one is not.
  for (const [text, place] of [
    ['(x^3 − 27)/(x − 3)', '3'],
    ['x^2', '3'],
    ['sin(x)/x', '2'],
  ]) {
    open('near')
    type('#fx', text)
    $('#fx').onblur()
    type('#x0-text', place)
    const mine = s.text
    for (let i = 0; i < 30; i++) {
      go()
      assert.equal(s.text, mine, `${text}: ${i + 1} questions later, f is ${s.text}`)
    }
    // An example is something else: the questions lead on from there.
    choose('tame 0')
    for (let i = 0; i < 30 && s.text === 'x²'; i++) go()
    assert.equal(s.text, 'x·sin(1/x)', text)
  }
})
test('a typed function is asked the guess first and then about continuity', () => {
  for (const [text, place] of [
    ['(x^3 − 27)/(x − 3)', '3'],
    ['x² − 4', '2'],
  ]) {
    open('near')
    type('#fx', text)
    // The field writes x³ for x^3 when somebody leaves it.
    $('#fx').blur()
    type('#x0-text', place)
    assert.match($('#ask').textContent, /^As x → \d, what does f\(x\) head for\?$/)
    $('#show-me').onclick()
    $('#show-me').onclick()
    assert.equal($('#ask').textContent, `Is f continuous at ${place}?`, text)
  }
})
test('the four answers about a long place still fit next to each other', () => {
  for (const [place, name] of [
    ['1.5707963', 'x₀'],
    ['0.0000001', 'x₀'],
    ['2', '2'],
  ]) {
    open('near')
    type('#fx', 'x²')
    type('#x0-text', place)
    for (let i = 0; i < 9 && !$('#ask').textContent.startsWith('Is f continuous'); i++)
      $('#another').onclick()
    assert.deepEqual(
      [...$('#chips').innerHTML.matchAll(/data-i="\d">(.*?)</g)].map(([, label]) => label),
      ['Yes', `No: f(${name}) has no value`, 'No: there is no limit', `No: f(${name}) is not the limit`],
    )
  }
})
test('the film says nothing false where the numbers do not tell, and no heights are said at once', () => {
  for (const [text, place] of [
    ['1/x^2 - (1/x)^2', '0'],
    ['sin(e^(1/x))', '0'],
    ['1/(x - 2)^2 - (1/(x - 2))^2', '2'],
  ]) {
    open('near')
    type('#fx', text)
    type('#x0-text', place)
    assert.equal(limitOf(s).kind, 'unsure', text)
    for (let i = 1; i <= 48; i++) {
      film(i / 48)
      const said = words('#state')
      if (s.t < 10.3) assert.match(said, /^Two points come closer to x = [\d.]+\. Watch their heights$/, text)
      else assert.equal(said, 'The numbers do not tell where these heights are heading', text)
    }
    // The slip of paper at the top does not say "no limit" either.
    placed.length = 0
    film(1)
    assert.ok(
      !placed.some(({ text }) => text === 'no limit') && placed.some(({ text }) => text === '?'),
      text,
    )
  }
  // Next to a place outside the domain, f has no heights. Nobody has to make h small to learn that.
  for (const [text, place] of [
    ['sqrt(x)', '-1'],
    ['ln(x)', '-2'],
  ]) {
    open('near')
    type('#fx', text)
    type('#x0-text', place)
    assert.equal(words('#state'), `f has no heights next to x = ${place.replace('-', '−')}`, text)
    assert.match(words('#numbers'), /does not exist$/, text)
    assert.equal($('#play').disabled, true, text)
    check(text)
  }
})
test('people can say if f is continuous, and every answer tells which part fails', () => {
  const none = 'No: f(1) has no value',
    nolimit = 'No: there is no limit',
    apart = 'No: f(1) is not the limit'
  // Three things have to hold: a height, a limit, and the same number. Every case has one right answer,
  // and every other answer says what is true instead.
  for (const [changes, right, ...reasons] of [
    [
      { text: 'x²' },
      'Yes',
      [none, 'f(1) = 1, so there is a height. Nothing is missing: both sides head for 1.'],
      [nolimit, 'Both sides head for 1, so there is a limit. And f(1) = 1: the same.'],
      [apart, 'f(1) = 1 and both sides head for 1: the two are the same.'],
    ],
    [
      {},
      none,
      ['Yes', 'f(1) has no value, so f cannot be continuous at 1.'],
      [none, 'f(1) has no value. The limit is 2, so this is a removable discontinuity.'],
      [nolimit, 'Both sides head for 2, so there is a limit. The problem is that f(1) has no value.'],
      [apart, 'f(1) has no value, so there is nothing to compare with the limit.'],
    ],
    // A jump that has a height: only the limit is missing.
    [
      { text: 'x + 2step(x − 1)' },
      nolimit,
      [
        'Yes',
        'There is no limit: 1 from the left, but 3 from the right. Without a limit, f cannot be continuous.',
      ],
      [none, 'f(1) = 3, so there is a height. There is no limit: 1 from the left, but 3 from the right.'],
      [nolimit, 'There is no limit: 1 from the left, but 3 from the right. f(1) = 3 cannot fix that.'],
      [apart, 'There is no limit: 1 from the left, but 3 from the right. So f(1) has nothing to match.'],
    ],
    // No height and no limit: both are right, so only the height is asked.
    [
      { text: '|x|/x', x0: 0 },
      'No: f(0) has no value',
      ['No: f(0) has no value', 'f(0) has no value, and f needs a height there. There is no limit either.'],
    ],
    [
      { text: '1/x²', x0: 0 },
      'No: f(0) has no value',
      [
        'No: f(0) has no value',
        'f(0) has no value, and f needs a height there. No number is the limit either.',
      ],
    ],
    [{ text: 'sin(1/x)', x0: 0 }, 'No: f(0) has no value'],
    // The height of a hand
    [
      { point: true, y0: 3 },
      apart,
      ['Yes', 'f(1) = 3, but both sides head for 2. The two have to be the same.'],
      [none, 'f(1) = 3, so there is a height. But the limit is 2.'],
      [nolimit, 'Both sides head for 2, so there is a limit. The problem is that f(1) = 3.'],
      [apart, 'f(1) = 3, but both sides head for 2. The two are not the same.'],
    ],
    [{ point: true, y0: 2 }, 'Yes'],
    // The two pieces of the last example fit for k = 2 and not for k = 1.
    [{ text: 'x² + (k·x − x²)·step(x − 2)', x0: 2, k: 2 }, 'Yes'],
    [
      { text: 'x² + (k·x − x²)·step(x − 2)', x0: 2, k: 1 },
      'No: there is no limit',
      [
        'Yes',
        'There is no limit: 4 from the left, but 2 from the right. Without a limit, f cannot be continuous.',
      ],
    ],
  ]) {
    open('near', { own: true, ...changes })
    const chips = continuity(s),
      where = JSON.stringify(changes)
    assert.deepEqual(
      chips.filter(([, , good]) => good).map(([label]) => label),
      [right.replace('f(1)', `f(${changes.x0 ?? 1})`)],
      where,
    )
    for (const [label, why] of reasons) assert.equal(chips.find(([name]) => name === label)[1], why, where)
    for (const [label, why] of chips) assert.ok(why.length < 112, `${where}, ${label}: ${why.length} letters`)
    assert.equal(new Set(chips.map(([label]) => label)).size, chips.length, where)
  }
  // At the end of a curve, there is no question about continuity.
  for (const text of ['√x', 'ln(x)']) {
    open('near', { own: true, text, x0: 0 })
    assert.equal(continuity(s), null, text)
  }
  // It comes after the question about the limit, and with its answers to choose from.
  const pick = (i) => $('#chips').onclick({ target: { closest: () => ({ dataset: { i } }) } }),
    labels = () => [...$('#chips').innerHTML.matchAll(/data-i="\d">(.*?)</g)].map(([, label]) => label)
  open('near')
  assert.match($('#ask').textContent, /^As x → 1, what does f\(x\) head for\?$/)
  pick(1)
  $('#show-me').onclick()
  assert.equal($('#ask').textContent, 'Is f continuous at 1?')
  assert.deepEqual(labels(), [
    'Yes',
    'No: f(1) has no value',
    'No: there is no limit',
    'No: f(1) is not the limit',
  ])
  pick(1)
  assert.ok(solved())
  check('the question about continuity')
  pick(0)
  assert.equal($('#ask-label').textContent, 'Not quite')
  assert.equal($('#ask').textContent, 'f(1) has no value, so f cannot be continuous at 1.')
})
test('the place has all its digits, and the distance ends at →', () => {
  open('near', { own: true, text: '1/(x − 1)', x0: 1.00001 })
  assert.equal($('#x0-text').value, '1.00001')
  assert.match(words('#numbers'), /x → 1\.00001 f\(x\)/)
  assert.match(words('#state'), /^f\(1\.00001\) = 100000\. But/)
  // The film ends with x close to the place, but not at the place.
  open('near')
  assert.equal($('#h-text').value, '1')
  film(1)
  assert.equal($('#h-text').value, '→ 0')
  type('#h-text', '0.01')
  assert.equal($('#h-text').value, '0.01')
  // The two sides have their signs in the table.
  assert.equal($('#minus').innerHTML, 'x → 1<sup>−</sup>')
  assert.equal($('#plus').innerHTML, 'x → 1<sup>+</sup>')
})
test('the Waves program does not say that waves agree', () => {
  open('near', { own: true, text: 'sin(1/x)', x0: 0 })
  const code = $('#snippet').innerHTML.replace(/<.*?>/g, '').replaceAll('&quot;', '"')
  assert.match(code, /isinstance\(limit, sp\.AccumBounds\)/)
  assert.ok(code.indexOf('AccumBounds') < code.indexOf('They agree.'))
  assert.match(code, /: no limit\.\"\)\nelse:\n {4}print\(\"They agree\./)
})
test('nothing appears or vanishes in one step of the film', () => {
  // Fine steps of the film: every part changes a little at a time, and the answer comes last.
  let before = look({ ...start, t: 0.01 })
  for (let i = 2; i <= 1200; i++) {
    const t = i / 100,
      now = look({ ...start, t })
    assert.ok(Math.abs(now.keep - before.keep) < 0.12, `the points and boxes jump at ${t.toFixed(2)} s`)
    assert.ok(Math.abs(now.goal - before.goal) < 0.12, `the limit line jumps at ${t.toFixed(2)} s`)
    assert.ok(Math.abs(now.deep - before.deep) < 0.12, `the paper jumps at ${t.toFixed(2)} s`)
    // The points have faded before they arrive, and the limit line is not there before they come.
    if (!now.h) assert.equal(now.keep, 0, `${t.toFixed(2)} s: the points arrive while they are still seen`)
    if (t < 9.5) assert.equal(now.goal, 0, `${t.toFixed(2)} s`)
    if (t < 9.3) assert.equal(now.keep, 1, `${t.toFixed(2)} s`)
    assert.equal(now.sure, t >= 10.3, `${t.toFixed(2)} s: the answer is there when its number has landed`)
    before = now
  }
  assert.deepEqual([look({ ...start, t: 12 }).keep, look({ ...start, t: 12 }).goal], [0, 1])
  // The panel, the table and the caption wait for the number in the slip.
  for (const example of ['holes 0', 'breaks 0', 'breaks 2', 'tame 0']) {
    open('near')
    choose(example)
    for (const t of [9.8, 10.1, 10.25]) {
      film(t / 12)
      assert.match(words('#numbers'), /= \?$/, `${example} at ${t} s`)
      assert.match(
        words('#state'),
        /^(The closer they come|However close they come|Two points)/,
        `${example} at ${t} s`,
      )
      assert.deepEqual(cells().at(-1), ['', ''], `${example} at ${t} s`)
    }
    film(10.4 / 12)
    assert.doesNotMatch(words('#numbers'), /= \?$/, example)
    assert.doesNotMatch(words('#state'), /^(The closer they come|However close they come)/, example)
  }
  // The handles turn into dots, and come back, while the paper starts and stops coming closer.
  open('near')
  const [place] = handles
  for (const [t, hidden, faded] of [
    [1.5, false, false],
    [2.0, false, true],
    [2.6, true, undefined],
    [11.0, true, undefined],
    [11.55, false, true],
    [12, false, false],
  ]) {
    film(t / 12)
    assert.equal(place.hidden, hidden, `at ${t} s`)
    if (faded !== undefined)
      assert.equal(place.style.opacity !== '' && place.style.opacity !== undefined, faded, `at ${t} s`)
  }
})
test('the place has a label, and numbers and labels do not lie on each other', () => {
  // On a small paper, the label of h stands next to the letter x.
  const wide = ({ text, font }) => text.length * 0.56 * parseFloat(/(\d+(\.\d+)?)px/.exec(font)[1])
  const box = (item) => {
    const w = wide(item),
      left = item.align === 'left' ? item.x : item.align === 'right' ? item.x - w : item.x - w / 2
    return [left, left + w, item.y - 7, item.y + 7]
  }
  for (const [example, t] of [
    ['glued 1', 0],
    ['holes 0', 0],
    ['breaks 1', 0],
    ['breaks 3', 0],
    ['tame 1', 0],
    ['breaks 2', 0.466],
    ['breaks 2', 0.8],
    ['holes 0', 0.5],
  ]) {
    open('near')
    size(639, 498)
    choose(example)
    placed.length = 0
    film(t)
    const here = placed.filter(({ y }) => y > 0)
    assert.ok(
      here.some(({ text }) => text.startsWith('x₀ = ')),
      `${example}: the place has no label`,
    )
    // Numbers of the axes are gray 12.5 px, and nothing else is as small.
    const numbers = here.filter(({ font }) => font.startsWith('560 12.5px')),
      others = here.filter(({ font }) => !font.startsWith('560 12.5px'))
    for (const number of numbers) {
      const [a, b, c, d] = box(number)
      for (const other of others) {
        const [e, f, g, h] = box(other)
        assert.ok(
          b < e || f < a || d < g || h < c,
          `${example} at ${t}: the number ${number.text} lies on ${other.text}`,
        )
      }
    }
  }
})
test('on a phone, the label of h does not lie on the letter x', () => {
  const box = ({ text, x, y, align = 'left', font }) => {
    const w = text.length * 0.56 * parseFloat(/(\d+(\.\d+)?)px/.exec(font)[1]),
      left = align === 'left' ? x : align === 'right' ? x - w : x - w / 2
    return [left, left + w, y - 7, y + 7]
  }
  for (const example of ['tame 0', 'holes 0', 'glued 1']) {
    open('near')
    size(339, 440)
    choose(example)
    placed.length = 0
    film(0)
    const [a, b, c, d] = box(placed.find(({ text }) => text.startsWith('h = ')))
    for (const letter of placed.filter(({ text, font }) => text === 'x' && font.startsWith('800 20px'))) {
      const [e, f, g, h] = box(letter)
      assert.ok(b < e || f < a || d < g || h < c, `${example}: the label of h lies on the letter x`)
    }
  }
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
