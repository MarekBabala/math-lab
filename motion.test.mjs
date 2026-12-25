// The tab Motion without a browser: the car, its three graphs, the film and the questions
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { smooth, sliders, trouble } from './samples.mjs'
import {
  $,
  s,
  handles,
  frames,
  calm,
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

const { start: shared } = await import('./calculus.js'),
  { start, openMotion, drawMotion, motionCode } = await import('./motion.js'),
  { events, legs, figures, verdict } = await import('./motion.mjs'),
  { model, plan, look, stops, problemOf, outro } = await import('./motionfilm.js'),
  { motion: bank } = await import('./guesses.mjs'),
  { read, compile, derive, settle } = await import('./functions.mjs')
lesson({ ...shared, ...start }, { motion: [openMotion, drawMotion] })
const examples = [
    'position 0',
    'position 1',
    'position 2',
    'position 3',
    'sliders 0',
    'velocity 0',
    'velocity 1',
    'trouble 0',
    'trouble 1',
    'trouble 2',
  ],
  chips = () => [...$('#chips').innerHTML.matchAll(/data-i="\d">(.*?)</g)].map(([, label]) => label),
  pick = (i) => $('#chips').onclick({ target: { closest: () => ({ dataset: { i } }) } }),
  // The functions of a text, with the numbers for its letters
  functions = (text, values = {}) => {
    const { tree, used } = read(text),
      own = settle(tree, Object.fromEntries(used.map((name) => [name, values[name] ?? 1])))
    return [compile(own), compile(derive(own)), compile(derive(derive(own)))]
  }

// A tab that is opened again starts without an answer that somebody has chosen on an earlier visit.
function fresh(example, changes) {
  open('motion', changes)
  $('#another').onclick()
  choose(example)
  for (
    let i = 0;
    i < 12 && $('#chips').hidden && /^(position [0-3]|sliders|velocity|trouble [02])/.test(example);
    i++
  )
    $('#another').onclick()
}

// The caption, without what is only for people who listen
const said = () =>
  $('#state')
    .innerHTML.replace(/<span class="unseen">.*?<\/span>/g, '')
    .replace(/<.*?>/g, '')
    .trim()

test('every moment of every film can be drawn', () => {
  for (const example of examples)
    for (const mode of [{}, { accel: true }, { areas: false, tangent: false }]) {
      open('motion', mode)
      choose(example)
      const where = [example, JSON.stringify(mode)].join(' ')
      check(where)
      for (let i = 0; i <= 24; i++) {
        film(i / 24)
        check(`${where} at ${i}/24`)
      }
    }
  // The end of the film, where the legs go into the slip, in small steps
  for (const mode of [{}, { accel: true }]) {
    open('motion', mode)
    const { driven, end } = plan(s)
    for (let t = driven - 0.5; t <= end; t += 0.1) {
      film(t / end)
      check(`the slip at ${t.toFixed(1)} s`)
    }
  }
  // Every function of the other tabs, as a position and as a velocity, on its own interval
  for (const { text, from, to } of [...smooth, ...sliders, ...trouble])
    for (const typing of ['position', 'velocity']) {
      open('motion', { text, from, to, own: true, typing, x0: from, s0: 1, accel: true })
      check(`${text} typed as ${typing}`)
      for (let i = 0; i <= 8; i++) {
        film(i / 8)
        check(`${text} typed as ${typing} at ${i}/8`)
      }
      for (const t of [from, (from + to) / 2, to]) {
        type('#when-text', String(t))
        check(`${text} typed as ${typing} at t = ${t}`)
      }
    }
})

test('the page says what a textbook says', () => {
  open('motion')
  // t³ − 6t² + 9t: v = 3t² − 12t + 9 and a = 6t − 12
  assert.match(words('#numbers'), /v\(t\) = 3t² − 12t \+ 9.*a\(t\) = 6t − 12/)
  for (const [t, numbers, state] of [
    [
      2,
      's = 2 m.*v = −3 m\/s.*a = 0 m\/s²',
      'v is − and a is 0, so the speed is not changing at this moment',
    ],
    [0.5, 's = 3.125 m.*v = 3.75 m\/s.*a = −9 m\/s²', 'Slowing down: v is + and a is −'],
    [4, 's = 4 m.*v = 9 m\/s.*a = 12 m\/s²', 'Speeding up: v and a are both +'],
    [1, 's = 4 m.*v = 0 m\/s.*a = −6 m\/s²', 'v = 0: at rest for a moment, and the car turns around'],
    [2.5, 'v = −2.25 m/s.*a = 3 m/s²', 'Slowing down: v is − and a is +'],
  ]) {
    type('#when-text', String(t))
    assert.match(
      words('#numbers').replace(/\u00a0/g, ' '),
      new RegExp(numbers.replace('/', '\\/')),
      `t = ${t}`,
    )
    assert.equal(said(), state, `t = ${t}`)
  }
  // Displacement and distance, from the start to the time of the cursor
  for (const [t, displacement, distance] of [
    [1, '4 m', '4 m'],
    [2, '2 m', '6 m'],
    [3, '0 m', '8 m'],
    [5, '20 m', '28 m'],
  ]) {
    type('#when-text', String(t))
    assert.match(words('#numbers'), new RegExp(`Displacement${displacement}Distance${distance}`), `t = ${t}`)
  }
  // The film ends in the same place
  film(1)
  assert.match(words('#numbers'), /Displacement20 mDistance28 m/)
  assert.equal(said(), 'Displacement counts direction. Distance does not.')
  // The velocity first: v = t² − 4t + 3 and s(0) = 2. The pieces are 4/3, −4/3 and 4/3.
  open('motion')
  choose('velocity 0')
  type('#when-text', '4')
  assert.match(words('#numbers'), /s ≈ 3\.333 m/)
  assert.match(words('#numbers'), /Displacement1\.3333 mDistance4 m/)
  type('#when-text', '1')
  assert.match(words('#numbers'), /s ≈ 3\.333 m/)
  type('#when-text', '3')
  assert.match(words('#numbers'), /s = 2 m/)
})

test('stops, legs, displacement and distance are right for every kind of drive', () => {
  const run = (text, from, to, values) => {
    const [pos, vel, acc] = functions(text, values),
      list = events(vel, acc, from, to),
      parts = legs(pos, list, from, to)
    return { list, parts, total: figures(pos, parts, from, to) }
  }
  let { list, parts, total } = run('t³ − 6t² + 9t', 0, 5)
  assert.deepEqual(
    list.map(({ at, kind }) => [+at.toFixed(9), kind]),
    [
      [1, 'turn'],
      [3, 'turn'],
    ],
  )
  assert.deepEqual(
    parts.map(({ d }) => +d.toFixed(9)),
    [4, -4, 20],
  )
  assert.deepEqual(
    [total.displacement, total.distance].map((n) => +n.toFixed(9)),
    [20, 28],
  )
  // A stop without a turn: v = 3(t − 1)² touches 0. The car stops for a moment and drives on.
  ;({ list, parts, total } = run('(t − 1)³', 0, 3))
  assert.deepEqual(
    list.map(({ kind }) => kind),
    ['rest'],
  )
  assert.equal(parts.length, 1)
  assert.equal(+total.distance.toFixed(9), 9)
  // A corner: the car turns around at once, and v has no value there.
  ;({ list, parts, total } = run('|t − 2|', 0, 4))
  assert.deepEqual(
    list.map(({ kind }) => kind),
    ['corner'],
  )
  assert.deepEqual(
    [total.displacement, total.distance].map((n) => +n.toFixed(9)),
    [0, 4],
  )
  // A car that does not move has no stops and drives 0 m
  ;({ list, total } = run('3', 0, 4))
  assert.equal(list.length, 0)
  assert.deepEqual([total.displacement, total.distance], [0, 0])
  // Fast waves: every turn is found, and the distance is the area under |v|
  ;({ list, total } = run('sin(5t)', 0, 20))
  assert.equal(list.length, 32)
  assert.ok(Math.abs(total.distance - 63.4936) < 1e-3, String(total.distance))
  // 4 sin(t) from 0 to 2π: 4 + 8 + 4
  ;({ list, parts, total } = run('4sin(t)', 0, 2 * Math.PI))
  assert.deepEqual(
    parts.map(({ d }) => +d.toFixed(9)),
    [4, -8, 4],
  )
  assert.equal(+total.distance.toFixed(9), 16)
  // The speed |v| has the slope sign(v)·a
  assert.equal(verdict(3.75, -9), 'slower')
  assert.equal(verdict(-3, 2), 'slower')
  assert.equal(verdict(9, 12), 'faster')
  assert.equal(verdict(-1, -2), 'faster')
  assert.equal(verdict(-3, 0), 'steady')
  assert.equal(verdict(0, 6), 'rest')
  assert.equal(verdict(NaN, 1), 'unknown')
})

test('the film waits at every stop, and nothing jumps', () => {
  open('motion')
  const p = plan(s)
  assert.equal(p.legs.length, 3)
  // 1.2 s of rewinding, then 1.5 s, a wait of 0.9 s, 3 s, a wait of 0.9 s, and 3 s
  assert.deepEqual(
    p.legs.map(({ t0, t1 }) => [t0, t1].map((n) => +n.toFixed(3))),
    [
      [1.2, 2.7],
      [3.6, 6.6],
      [7.5, 10.5],
    ],
  )
  assert.equal(p.end, +(10.5 + outro.end).toFixed(3))
  assert.deepEqual(stops(s), [3.1, 7, p.end])
  // Between two moments, the car never goes farther than the film allows: no jump, in the intro, the legs and the waits.
  let before = look({ ...s, t: 0.001 })
  for (let t = 0.02; t <= p.end; t += 0.02) {
    const now = look({ ...s, t })
    // The rewind at the start is fast, and the drive is slow.
    assert.ok(
      Math.abs(now.tau - before.tau) < (t < 1.3 ? 0.2 : 0.04),
      `at ${t.toFixed(2)} s: ${before.tau} to ${now.tau}`,
    )
    assert.ok(Math.abs(now.reach - before.reach) < 0.2, `at ${t.toFixed(2)} s the curves jump`)
    before = now
  }
  // The film starts where the visitor is, and the clock stands still at the stops.
  assert.equal(look({ ...s, t: 0 }).tau, 2)
  assert.equal(look({ ...s, t: 1e-6 }).tau, 2)
  assert.equal(look({ ...s, t: 3 }).tau, 1)
  assert.equal(look({ ...s, t: 3 }).stop, 0)
  assert.equal(look({ ...s, t: 7 }).tau, 3)
  assert.equal(look({ ...s, t: p.end }).tau, 5)
  // The words at the stops
  for (const [t, words_] of [
    [0.5, 'A car drives on a straight road. Its position is s(t).'],
    [1.6, 'Position is the height of the top graph. Velocity is its slope.'],
    [3, 'v = 0: the car stops and turns around.'],
    [5, 'Backwards: v is negative, so the area below the axis is negative.'],
    [9, 'Forwards: v is positive, so the area above the axis is positive.'],
    [11, 'Displacement adds the legs, with their signs.'],
    [14.5, 'Distance adds the sizes of the legs.'],
    [p.end, 'Displacement counts direction. Distance does not.'],
  ]) {
    film(t / p.end)
    assert.equal(said(), words_, `at ${t} s`)
  }
  // A hand takes the film over where it is, and the numbers stay.
  film(3 / p.end)
  press(handles[0], 'ArrowRight')
  assert.equal(s.t, 0)
  assert.equal(s.x0, 1.05)
  // At the stop of a corner and of a rest
  open('motion', { text: '|t − 2|', from: 0, to: 4, own: true })
  film(plan(s).legs[0].t1 / plan(s).end + 0.01)
  assert.equal(said(), 'The car turns around at once. v jumps, so there is no v here.')
  open('motion', { text: '(t − 1)³', from: 0, to: 3, own: true })
  film(plan(s).legs[0].t1 / plan(s).end + 0.01)
  assert.equal(said(), 'v = 0: the car stops for a moment and drives on.')
})

test('the first question has answers to choose from, and every wrong answer says why', () => {
  const rights = {
    cubic: 't = 1 and t = 3',
    sine: '16 m',
    parabola: '13 m',
    decay: 'after t = 1',
    throw: 't = 3',
    corner: 'none',
    still: '0 m',
    area: '10/3 m',
    back: '0 m',
  }
  assert.deepEqual(Object.keys(bank).toSorted(), Object.keys(rights).toSorted())
  for (const [name, { says, chips: list }] of Object.entries(bank)) {
    assert.ok(says.endsWith('?'), name)
    assert.equal(list.filter(([, , right]) => right).length, 1, name)
    assert.equal(list.find(([, , right]) => right)[0], rights[name], name)
    assert.ok(list.findIndex(([, , right]) => right) > 0, `${name}: the right answer is not the first chip`)
    for (const [label, why] of list) {
      // At most 111 letters, plain sentences, nothing scolds
      assert.ok(why.length <= 111 && why.endsWith('.'), `${name}, ${label}: ${why.length} letters`)
      assert.ok(!/!|—|–/.test(why + label), `${name}, ${label}`)
      assert.ok(label.length <= 17, `${name}, ${label}: the chips have to fit in a row`)
    }
  }
  for (const [example, name] of [
    ['position 0', 'cubic'],
    ['position 1', 'sine'],
    ['position 2', 'parabola'],
    ['position 3', 'decay'],
    ['sliders 0', 'throw'],
    ['velocity 0', 'area'],
    ['velocity 1', 'back'],
    ['trouble 0', 'corner'],
    ['trouble 2', 'still'],
  ]) {
    fresh(example)
    assert.equal($('#ask-label').textContent, 'Guess first', example)
    assert.equal($('#ask').textContent, bank[name].says, example)
    assert.deepEqual(
      chips(),
      bank[name].chips.map(([label]) => label),
      example,
    )
    assert.ok(!solved())
    // A wrong answer is not scolded; the right one is
    bank[name].chips.forEach(([, why, right], i) => {
      fresh(example)
      pick(i)
      assert.equal(solved(), !!right, `${name} ${i}`)
      assert.equal($('#ask-label').textContent, right ? 'You got it!' : 'Not quite')
      // The film runs after a guess, and ends with the sentence of the answer
      assert.equal(s.t, plan(s).end)
      assert.equal($('#ask').textContent.replaceAll('\u00a0', ' '), why)
    })
  }
  // The numbers in the answers are the numbers of the drives: the legs, the stops, the positions.
  const check_ = (example, ...fits) => {
    open('motion')
    choose(example)
    const m = model(s)
    for (const fit of fits) assert.ok(fit(m), example)
  }
  const near = (a, b) => Math.abs(a - b) < 1e-9
  check_('position 0', (m) => near(m.pos(1), 4) && near(m.pos(3), 0) && near(m.vel(0), 9))
  check_('position 1', (m) => m.legs.map(({ d }) => Math.round(d)).join() === '4,-8,4')
  check_(
    'position 2',
    (m) => near(m.pos(5), 5) && near(m.pos(2), -4) && m.legs.map(({ d }) => d).join() === '-4,9',
  )
  check_(
    'position 3',
    (m) =>
      Math.abs(m.pos(1) - 0.37) < 0.005 &&
      Math.abs(m.pos(6) - 0.0149) < 1e-4 &&
      Math.abs(m.vel(2) + 0.14) < 0.005,
  )
  check_('sliders 0', (m) => near(m.pos(3), 9) && near(m.vel(6), -6) && near(m.vel(0), 6))
  check_('velocity 0', (m) => near(m.pos(4), 10 / 3) && m.legs.every(({ d }) => near(Math.abs(d), 4 / 3)))
  check_('velocity 1', (m) => near(m.pos(3), 9) && near(m.pos(6), 0))
})

test('every question can be solved, and none is solved at the start', () => {
  for (const example of examples) {
    fresh(example)
    const seen = new Set()
    for (let i = 0; i < 10; i++) {
      const question = $('#ask').textContent
      if (seen.has(question)) break
      seen.add(question)
      assert.ok(!solved(), `${example}: "${question}" is solved at the start`)
      $('#show-me').onclick()
      // A question with answers waits for the next click
      if (!$('#chips').hidden && !solved()) $('#show-me').onclick()
      assert.ok(solved(), `${example}: "${question}" cannot be solved`)
      assert.ok(!/NaN|undefined|Infinity/.test($('#ask').textContent), example)
      $('#another').onclick()
    }
    assert.ok(seen.size >= (example === 'trouble 2' ? 2 : 3), `${example}: only ${seen.size} questions`)
  }
})

test('a question that was asked can still be judged when the car cannot be there, and the other way round', () => {
  for (const from of ['position 0', 'position 2', 'velocity 0', 'trouble 0']) {
    fresh(from)
    for (let i = 0; i < 9; i++) {
      $('#another').onclick()
      choose('trouble 1')
      assert.equal(
        $('#ask').textContent,
        'The car cannot be there. Can you change the times, so that it can?',
      )
      choose(from)
      check(`${from} after a problem`)
    }
  }
})

test('the questions say what is true for the function on the page', () => {
  // The first function: a stop at 1 and 3, slowing down on (0, 1) and (2, 3)
  open('motion')
  const ask = (text) => {
    for (let i = 0; i < 12 && !$('#ask').textContent.startsWith(text); i++) {
      if ($('#chips').hidden) $('#another').onclick()
      else $('#show-me').onclick()
    }
    assert.ok($('#ask').textContent.startsWith(text), `no question "${text}"`)
  }
  ask('Find a moment when the car is slowing down')
  type('#when-text', '4')
  assert.ok(!solved())
  type('#when-text', '0.5')
  assert.ok(solved())
  assert.equal(
    $('#ask').textContent,
    'At t = 0.5, v = 3.75 is positive and a = −9 is negative. The car still moves forwards, but it loses speed.',
  )
  ask('At which times is the car at rest?')
  type('#when-text', '2')
  assert.ok(!solved())
  type('#when-text', '3')
  assert.ok(solved())
  assert.match($('#ask').textContent, /flat\. Here the car also turns around, because v changes sign\.$/)
  ask('A negative a does not always mean slowing down')
  type('#when-text', '1.5')
  assert.ok(solved())
  assert.match($('#ask').textContent, /^a = −3 is negative, but v = −2\.25 is negative too/)
  ask('Find a moment when the velocity is negative')
  type('#when-text', '2')
  assert.equal(
    $('#ask').textContent,
    'v = −3 m/s means 3 m/s backwards. The speed is |v| = 3 m/s, and a speed is never negative.',
  )
  ask('Drag the time as late as you can')
  type('#when-text', '2')
  assert.ok(!solved())
  type('#when-text', '1')
  assert.ok(solved())
  assert.match(
    $('#ask').textContent,
    /^Until t = 1, the car only drives forwards, so the distance and the displacement are the same\./,
  )
  // The Mean Value Theorem: v = 4 at t = 2 ∓ √21 ÷ 3, and 4 is the average velocity 20 ÷ 5
  ask('The average velocity from t = 0 to t = 5 is 4 m/s.')
  type('#when-text', '2')
  assert.ok(!solved())
  type('#when-text', '0.47')
  assert.ok(solved())
  assert.match(
    $('#ask').textContent,
    /^At t = 0\.47, v = 4\.023 m\/s is the average velocity 4 m\/s, or very close\. That is the Mean Value Theorem/,
  )
  $('#show-me').onclick()
  assert.ok(Math.abs(s.x0 - (2 - Math.sqrt(21) / 3)) < 0.006)
  // The corner: v jumps, and the car is never at rest
  open('motion')
  choose('trouble 0')
  pick(3)
  ask('The car turns around at once')
  type('#when-text', '2')
  assert.equal(
    $('#ask').textContent,
    'v jumps from −1 to 1 at t = 2, so there is no velocity there. The car turns around without being at rest.',
  )
  assert.equal(said(), 's has a corner at t = 2, so there is no velocity here')
  // A car that stands still: the film tells where it ends up
  open('motion')
  choose('trouble 2')
  pick(1)
  ask('Drag the time to the end')
  type('#when-text', '4')
  assert.equal(
    $('#ask').textContent,
    'Its displacement is 0 m and the distance is 0 m. The car never turned around, so the two are the same.',
  )
})

test('a car cannot be where there is no position', () => {
  const trouble_ = (text, from, to, message, typing = 'position') => {
    open('motion', { text, from, to, own: true, typing, x0: from })
    assert.equal(model(s).problem, message, text)
    assert.equal(said(), message)
    assert.ok($('#state').signs.has('alert'))
    assert.ok($('#play').disabled, 'nothing to play')
    check(text)
    film(0.5)
    check(text + ' in the film')
  }
  trouble_('1/t', -1, 2, 'The car cannot be there: s(t) shoots up or down without end at t = 0.')
  trouble_('sqrt(t)', -1, 2, 'The car cannot be there: s(t) has no value from t = −1 to t = 0.')
  trouble_('sin(t)/t', -4, 5, 'The car cannot be there: s(t) has no value at t = 0.')
  trouble_('1/t', -1, 2, 'The car cannot be there: v(t) shoots up or down without end at t = 0.', 'velocity')
  trouble_('step(t − 1)·t', 0, 3, 'The car cannot be there: s(t) jumps at t = 1.')
  // The same jump is fine as a velocity: the car has the same place before and after it.
  open('motion', { text: 'step(t − 1)', from: 0, to: 3, own: true, typing: 'velocity', x0: 2 })
  assert.equal(model(s).problem, '')
  // A vertical tangent is an endless velocity
  trouble_(
    'cbrt(t − 1)',
    0,
    3,
    'The car cannot be there: its velocity shoots up or down without end at t = 1.',
  )
  // The question for a problem helps, and solves it
  open('motion')
  choose('trouble 1')
  assert.equal($('#ask').textContent, 'The car cannot be there. Can you change the times, so that it can?')
  $('#show-me').onclick()
  assert.ok(solved())
  assert.equal(model(s).problem, '')
  assert.ok(problemOf({ ...s, from: 0.5, to: 2 }) === '')
})

test('the fields, the switch and the layers', () => {
  open('motion')
  // The start has to be smaller than the end, and there is room between them
  const typed = (id, text) => {
    type(id, text)
    $(id).onkeydown({ key: 'Enter', preventDefault() {} })
  }
  typed('#from', '6')
  assert.equal(words('#oops'), 'The start has to be smaller than the end.')
  type('#to', '5.1')
  typed('#from', '5')
  assert.equal(words('#oops'), 'Leave some room between the start and the end.')
  typed('#to', '500')
  assert.equal(words('#oops'), 'A drive can last up to 100 seconds.')
  type('#to', '2π')
  assert.equal(s.to, 2 * Math.PI)
  type('#from', '1')
  assert.equal(s.from, 1)
  // The switch turns the same text into a velocity, and brings the field for s(0)
  assert.equal(words('#typing'), 'Type v(t)')
  assert.ok($('#start').hidden)
  $('#typing').onclick()
  assert.equal(s.typing, 'velocity')
  assert.equal(words('#typing'), 'Type s(t)')
  assert.ok(!$('#start').hidden)
  assert.equal(words('#fname'), 'v(t) =')
  type('#s0', '2')
  assert.equal(s.s0, 2)
  check('velocity typed')
  // The layers are checkboxes
  for (const id of ['accel', 'areas', 'tangent']) {
    $('#' + id).onchange({ target: { checked: !s[id] } })
    check(id)
  }
  // The time can be typed, dragged and stepped, and stays between the ends
  open('motion')
  typed('#when-text', '99')
  assert.equal(words('#oops'), 'Stay between 0 and 5.')
  type('#when-text', '3.5')
  assert.equal(s.x0, 3.5)
  const before = s.x0
  press(handles[0], 'ArrowRight')
  assert.equal(s.x0, +(before + 0.05).toFixed(2))
  press(handles[0], 'ArrowLeft')
  assert.equal(s.x0, before)
  for (let i = 0; i < 200; i++) press(handles[0], 'ArrowRight')
  assert.equal(s.x0, 5)
  // A new example puts the time into the new interval
  choose('position 1')
  assert.equal(s.to, 2 * Math.PI)
  assert.ok(s.x0 >= 0 && s.x0 <= s.to)
})

test('a phone has room for everything', () => {
  for (const example of ['position 0', 'velocity 0', 'trouble 0']) {
    open('motion', { accel: true })
    choose(example)
    size(358, 380)
    check(example + ' on a phone')
    for (const part of [0, 0.1, 0.25, 0.4, 0.6, 0.75, 0.85, 0.95, 1]) {
      film(part)
      check(`${example} on a phone at ${part}`)
    }
    // No letter is drawn outside of the paper, or on top of a line of the road lane
    for (const { text, x } of placed) assert.ok(Number.isFinite(x), text)
  }
})

test('the Python program says what the page says', () => {
  open('motion')
  const code = motionCode(s)
  assert.match(code, /position = sp\.sympify\(t\*\*3 - 6\*t\*\*2 \+ 9\*t\)/)
  assert.match(code, /velocity = sp\.diff\(position, t\)/)
  assert.match(code, /turns = \[1, 3\]/)
  assert.match(code, /start, end = 0, 5/)
  assert.match(code, /now = 2\n/)
  choose('velocity 0')
  assert.match(motionCode(s), /s0 = 2 /)
  assert.match(motionCode(s), /position = s0 \+ sp\.integrate\(velocity, \(t, start, t\)\)/)
  choose('sliders 0')
  assert.match(
    motionCode(s),
    /^import sympy as sp\n\nt = sp\.symbols\("t", real=True\)\na, b, c = -1, 6, 0\n/,
  )
  choose('trouble 0')
  type('#when-text', '2')
  assert.match(motionCode(s), /There is no velocity here/)
  choose('trouble 1')
  assert.equal(
    motionCode(s),
    'print("The car cannot be there: s(t) shoots up or down without end at t = 0.")',
  )
  // Corners and roots are added up in thin strips
  open('motion', { text: '|t − 2| − 1', from: 0, to: 4, own: true, typing: 'velocity', x0: 1 })
  assert.match(motionCode(s), /np\.arange\(10\*\*6\)/)
  assert.match(motionCode(s), /turns = \[1, 3\]/)
})

test('people who listen to the page hear the numbers, and the picture has words', () => {
  open('motion')
  assert.match(
    $('#graph')['aria-label'],
    /A road with a car, and below it the graphs of position, velocity and acceleration/,
  )
  assert.match(
    $('#state').innerHTML,
    /<span class="unseen">\. s\(2\) = 2 meters, v\(2\) = −3 meters per second, a\(2\) = 0 meters per second squared\. Displacement 2 m, distance 6 m<\/span>$/,
  )
  choose('trouble 0')
  type('#when-text', '2')
  assert.match($('#state').innerHTML, /v\(2\) does not exist/)
  // The handle has a name
  assert.equal(handles[0]['aria-label'], 'Time')
})
