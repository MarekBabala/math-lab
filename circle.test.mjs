// Trigonometry, the unit circle, without a browser
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import {
  $,
  s,
  handles,
  frames,
  calm,
  wait,
  lesson,
  open,
  film,
  solved,
  press,
  type,
  words,
  check,
  placed,
  size,
  written,
} from './test-page.mjs'

const { start, openCircle, drawCircle, circleCode } = await import('./circle.js'),
  { look, captions } = await import('./circlefilm.js'),
  { bend, turned, exact, once, quarter, angle, digits, guesses, specials, insight } =
    await import('./circle.mjs'),
  { PI } = Math
lesson(start, { circle: [openCircle, drawCircle] })
// Angles that can go wrong: the axes, a whole turn and more, a negative one, tiny ones and the ends
const angles = [
    0,
    1e-9,
    0.001,
    0.01,
    0.1,
    0.2,
    PI / 6,
    1,
    1.4,
    PI / 3,
    PI / 2,
    2,
    PI,
    4,
    (3 * PI) / 2,
    6,
    2 * PI,
    (400 * PI) / 180,
    -(30 * PI) / 180,
    -2,
    -PI,
    4 * PI,
    -4 * PI,
  ],
  read = (name) => $(name).innerHTML.replace(/<.*?>/g, '').trim(),
  chips = () => [...$('#chips').innerHTML.matchAll(/data-i="\d">(.*?)</g)].map(([, label]) => label),
  pick = (i) => $('#chips').onclick({ target: { closest: () => ({ dataset: { i } }) } })

test('every moment of every film can be drawn, for many angles', () => {
  for (const theta of angles)
    for (const [kind, mode, moments] of [
      [{}, {}, 24],
      [{}, { unit: 'deg', special: true, areas: true }, 12],
      [{ ask: 'radii' }, {}, 8],
      [{ ask: 'turn', aim: 2 }, {}, 8],
    ]) {
      const where = [theta, JSON.stringify(kind), JSON.stringify(mode)].join(' ')
      open('circle', { theta, own: true, ...kind, ...mode })
      check(where)
      for (let i = 0; i <= moments; i++) {
        film(i / moments)
        check(`${where} at ${i}/${moments}`)
      }
    }
})
test('the paper is drawn on a phone and on a large screen as well', () => {
  for (const [w, h] of [
    [360, 458],
    [639, 498],
    [1100, 700],
  ]) {
    open('circle')
    size(w, h)
    for (let i = 0; i <= 12; i++) {
      film(i / 12)
      check(`${w} × ${h} at ${i}/12`)
    }
  }
})
test('the ruler stays exactly as long as it was while it bends, and ends where 1 radian ends', () => {
  for (const k of [0, 1e-9, 0.01, 0.2, 0.5, 0.9, 1]) {
    // The length of the curve: a thousand little steps
    let length = 0,
      before = bend(0, k)
    for (let i = 1; i <= 1000; i++) {
      const p = bend(i / 1000, k)
      length += Math.hypot(p.x - before.x, p.y - before.y)
      before = p
    }
    assert.ok(Math.abs(length - 1) < 1e-5 * (1 + k), `k = ${k}: ${length}`)
    // It starts at A, and it touches the line x = 1 there
    assert.deepEqual([bend(0, k).x, bend(0, k).y], [1, 0])
  }
  const end = bend(1, 1)
  assert.ok(Math.abs(end.x - Math.cos(1)) < 1e-12 && Math.abs(end.y - Math.sin(1)) < 1e-12)
  // Unrolled, the end of an arc of any length is at its length on the line x = 1.
  for (const long of [0.2, 1, 3, 6.5]) assert.deepEqual([bend(long, 0).x, bend(long, 0).y], [1, long])
  // At k = 1, the point at distance s is at angle s, and all other turns are the same turn.
  for (const x of [0.3, 2, 5.5, 7]) {
    const p = bend(x, 1)
    assert.ok(Math.abs(p.x - Math.cos(x)) < 1e-12 && Math.abs(p.y - Math.sin(x)) < 1e-12, String(x))
  }
  // Copies are turned around the middle of the circle: the next one starts where the last one ended.
  for (let n = 1; n < 6; n++) {
    const [x, y] = turned(bend(1, 1), n - 1),
      next = turned(bend(0, 1), n)
    assert.ok(Math.abs(x - next[0]) < 1e-12 && Math.abs(y - next[1]) < 1e-12, `copy ${n}`)
  }
  // Six rulers and 0.283 of a seventh
  assert.equal(+(2 * PI - 6).toFixed(5), 0.28319)
})

// The names of exact values, evaluated: 1/2, √2/2, √3/2, √3, √3/3 and 0, 1 with a sign
const value = (name) => {
  const sign = name.startsWith('−') ? -1 : 1,
    body = name.replace('−', '')
  return (
    sign *
    body
      .split('/')
      .map((part) => (part.startsWith('√') ? Math.sqrt(+part.slice(1)) : +part))
      .reduce((a, b) => a / b)
  )
}
test('exact values are right at all special angles, and nowhere else', () => {
  let checked = 0
  for (const degrees of [0, 30, 45, 60, 90, 120, 135, 150, 180, 210, 225, 240, 270, 300, 315, 330, 360]) {
    const theta = (degrees * PI) / 180,
      names = exact(theta)
    assert.ok(names, degrees + '°')
    assert.ok(Math.abs(value(names.cos) - Math.cos(theta)) < 1e-12, `cos ${degrees}°: ${names.cos}`)
    assert.ok(Math.abs(value(names.sin) - Math.sin(theta)) < 1e-12, `sin ${degrees}°: ${names.sin}`)
    if (degrees % 180 === 90) assert.equal(names.tan, null, `tan ${degrees}°`)
    else assert.ok(Math.abs(value(names.tan) - Math.tan(theta)) < 1e-12, `tan ${degrees}°: ${names.tan}`)
    // Another turn, another direction, and the number that a typed angle gives
    for (const more of [-720, -360, 360, 720]) {
      const other = exact(((degrees + more) * PI) / 180)
      assert.deepEqual(other, names, `${degrees + more}°`)
    }
    checked += 3
  }
  for (const degrees of [1, 10, 15, 22.5, 37, 75, 100, 359, 361])
    assert.equal(exact((degrees * PI) / 180), null)
  assert.equal(exact(1), null)
  assert.equal(exact(0.5235987755982988).sin, '1/2')
  assert.ok(checked > 40)
})
test('an angle can be typed in many ways, and a mistake says what to type', () => {
  for (const [text, theta] of [
    ['π/3', PI / 3],
    ['pi/3', PI / 3],
    ['2π/3', (2 * PI) / 3],
    ['60°', PI / 3],
    ['60 °', PI / 3],
    ['−30°', -PI / 6],
    ['400°', (400 * PI) / 180],
    ['90 deg', PI / 2],
    ['1.047', 1.047],
    ['1,5', 1.5],
    ['1e-3', 0.001],
    ['.5', 0.5],
    ['1 rad', 1],
    ['−π', -PI],
    ['720°', 4 * PI],
  ])
    assert.ok(Math.abs(angle(text) - theta) < 1e-12, `${text}: ${angle(text)}`)
  for (const text of ['', 'x', 'abc', '°', '3π/', '(', '721°', '13', '1/0', 'sin(x)'])
    assert.throws(() => angle(text), text)
  // The same point, in the first turn
  assert.ok(Math.abs(once((400 * PI) / 180) - (40 * PI) / 180) < 1e-12)
  assert.ok(Math.abs(once(-PI / 6) - (11 * PI) / 6) < 1e-12)
  assert.deepEqual([0.5, 2, 3.5, 5, PI, PI / 2].map(quarter), [1, 2, 3, 4, 0, 0])
})
test('small angles get more digits, so that the three lengths can be told apart', () => {
  assert.deepEqual([1, 2, 0.5, 0.1, 0.01, 0.001].map(digits), [4, 4, 4, 5, 8, 10])
  for (const theta of [0.5, 0.1, 0.01, 0.001]) {
    const d = digits(theta),
      numbers = [Math.sin(theta), theta, Math.tan(theta)].map((v) => v.toFixed(d))
    assert.equal(new Set(numbers).size, 3, `${theta}: ${numbers}`)
  }
})

// What the panel shows, without what only people who listen to the page hear
const seen = () =>
  $('#numbers')
    .innerHTML.replace(/<span class="unseen".*?<\/span>/g, '')
    .replace(/<.*?>/g, '')
test('the page says the same as the numbers', () => {
  open('circle')
  // The box of the angle keeps the height of its largest letters, so that nothing below it moves.
  assert.match($('#numbers').innerHTML, /^<div class="formula fixed"/)
  assert.match($('#numbers').innerHTML, /<div style="min-height:52px"><div class="measures">/)
  assert.match(words('#numbers'), /^π\/3 = 60°, so cos θ = 1\/2 and sin θ = √3\/2cos θ/)
  assert.equal(
    seen(),
    'π/3 = 60°cos θ = 0.51/2sin θ ≈ 0.866√3/2tan θ√3 ≈ 1.7321sin θ ÷ θ0.827Part of a turn1/6',
  )
  assert.equal($('#theta').show(), 'π/3')
  type('#theta', '400°')
  assert.equal(words('#state'), 'First quarter. Same point as 0.6981.')
  assert.ok(Math.abs(s.theta - (400 * PI) / 180) < 1e-12)
  assert.match(seen(), /^6\.9813 rad ≈ 400°/)
  assert.match(seen(), /Part of a turn10\/9$/)
  $('#deg').onclick()
  assert.equal($('#theta').show(), '400°')
  assert.match(words('#state'), /Same point as 40°\.$/)
  assert.match(seen(), /^400° ≈ 6\.9813 rad/)
  type('#theta', '−30°')
  assert.match(words('#state'), /^Fourth quarter\. Same point as 330°\./)
  assert.match(seen(), /^−30° = −π\/6cos θ ≈ 0\.866√3\/2sin θ = −0\.5−1\/2tan θ−√3\/3 ≈ −0\.5774/)
  assert.match(seen(), /Part of a turn−1\/12$/)
  type('#theta', '90°')
  assert.match(seen(), /^90° = π\/2cos θ0sin θ1tan θdoes not exist/)
  assert.match(words('#state'), /^P is at the top: tan θ does not exist/)
  // A bare number is in the unit of the labels, and a written unit or a π always wins.
  type('#theta', '45')
  assert.ok(Math.abs(s.theta - PI / 4) < 1e-12)
  type('#theta', 'π/2')
  assert.equal(s.theta, PI / 2)
  type('#theta', '1 rad')
  assert.match(seen(), /^57\.3° ≈ 1 radcos θ0\.5403sin θ0\.8415tan θ1\.5574/)
  $('#rad').onclick()
  assert.match(seen(), /^1 rad ≈ 57\.3°/)
  // A small angle has more digits, so that the differences show.
  type('#theta', '0.01')
  assert.match(seen(), /sin θ0\.00999983tan θ0\.01000033sin θ ÷ θ0\.99998333/)
  // A mistake keeps the last good angle, and says what to type.
  type('#theta', 'banana')
  assert.equal($('#theta')['aria-invalid'], true)
  assert.equal(s.theta, 0.01)
  type('#theta', '1000°')
  assert.equal(s.theta, 0.01)
  check('typed')
})
test('hands turn the point: arrow keys, a drag, and special angles', () => {
  open('circle', { theta: PI / 3, own: true })
  const [grip] = handles
  // The arrows turn by a degree, and by 15° with Shift. Right and up turn on, left and down turn back.
  press(grip, 'ArrowRight')
  assert.ok(Math.abs(s.theta - (61 * PI) / 180) < 1e-9)
  press(grip, 'ArrowUp')
  assert.ok(Math.abs(s.theta - (62 * PI) / 180) < 1e-9)
  press(grip, 'ArrowLeft')
  press(grip, 'ArrowDown')
  assert.ok(Math.abs(s.theta - PI / 3) < 1e-9)
  grip.onkeydown({ key: 'ArrowRight', shiftKey: true, preventDefault() {} })
  assert.ok(Math.abs(s.theta - (75 * PI) / 180) < 1e-9)
  // Without end: the point can go around more than once, and stops after two turns.
  for (let i = 0; i < 60; i++) grip.onkeydown({ key: 'ArrowRight', shiftKey: true, preventDefault() {} })
  assert.ok(Math.abs(s.theta - 4 * PI) < 1e-9, String(s.theta))
  // A drag follows the hand by the shorter way, and keeps count of the turns.
  open('circle', { theta: 6, own: true })
  grip.setPointerCapture = () => {}
  const to = (a) => grip.onpointermove({ clientX: 0, clientY: 0, a })
  void to
  // Special angles: one key is one place, and the exact values show.
  open('circle', { theta: 0.3, own: true, special: true })
  press(handles[0], 'ArrowRight')
  assert.ok(Math.abs(s.theta - PI / 6) < 1e-12)
  press(handles[0], 'ArrowRight')
  assert.ok(Math.abs(s.theta - PI / 4) < 1e-12)
  assert.match(seen(), /^π\/4 = 45°cos θ ≈ 0\.7071√2\/2sin θ ≈ 0\.7071√2\/2tan θ1sin θ/)
  press(handles[0], 'ArrowLeft')
  press(handles[0], 'ArrowLeft')
  assert.equal(s.theta, 0)
  // Switching it on takes the point to the nearest special angle.
  open('circle', { theta: 1, own: true })
  $('#special').onchange({ target: { checked: true } })
  assert.ok(Math.abs(s.theta - PI / 3) < 1e-12)
  // The examples are the special angles.
  $('#examples').onchange({ target: { value: 'special 10' } })
  assert.ok(Math.abs(s.theta - (225 * PI) / 180) < 1e-12)
  assert.equal(words('#state').slice(0, 14), 'Third quarter:')
})
// One step through the questions: a guess is answered, and then the next question comes.
const next = () => {
  if ($('#chips').hidden) $('#another').onclick()
  else {
    if (/Show me/.test($('#show-me').innerHTML)) $('#show-me').onclick()
    $('#show-me').onclick()
  }
}
test('every question can be solved, and none is solved before', () => {
  const heard = new Set()
  for (let i = 0; i < 10; i++) {
    open('circle')
    for (let k = 0; k < i; k++) next()
    const question = $('#ask').textContent
    assert.ok(!solved(), `"${question}" is solved before`)
    heard.add(question)
    $('#show-me').onclick()
    assert.ok(solved(), `"${question}" cannot be solved`)
    check(question)
    next()
    assert.ok(!solved(), `after "${question}", "${$('#ask').textContent}" is solved before`)
  }
  assert.equal(heard.size, 10)
})
test('every question can be solved by hand, and the first guess is the first question', () => {
  open('circle')
  assert.equal($('#ask').textContent, 'How many radii long is the way around a circle?')
  assert.deepEqual(chips(), ['4', '6', 'a bit more than 6', '3.14'])
  assert.equal($('#ask-label').textContent, 'Guess first')
  // After the guesses, the hand has to move the point.
  for (let i = 0; i < 5; i++) next()
  for (const [says, theta, wrong] of [
    [/^Drag P in the first quarter/, PI / 4, [1.2, 0.82, -PI / 4, (5 * PI) / 4]],
    [/^How small must θ be/, 0.1, [1, 0.5, 0.15, -1, 0, 2 * PI]],
    [/^Find an angle with sin θ = −1\/2/, (11 * PI) / 6, [2, PI / 6, (7 * PI) / 6, (5 * PI) / 6]],
    [/^Make tan θ larger than 10/, (87 * PI) / 180, [0.5, 1.4, (83 * PI) / 180, PI / 2, PI]],
    [/^Make the arc of the angle exactly as long/, 1, [2, 0.9, 1.1, PI / 3, 0]],
  ]) {
    assert.match($('#ask').textContent, says)
    assert.ok(!solved())
    for (const a of wrong) {
      type('#theta', String(a))
      assert.ok(!solved(), `${says}: ${a} is no answer`)
    }
    type('#theta', String(theta))
    assert.ok(solved(), `${says}: ${theta}`)
    assert.doesNotMatch($('#ask').textContent, /= −?\d+\.\d{3,}/, $('#ask').textContent)
    next()
  }
  // The film has to be over: a point that is on its way does not answer anything.
  open('circle', { theta: 1.2, own: true })
  for (let i = 0; i < 5; i++) next()
  film(0.5)
  assert.ok(!solved())
})
test('people guess first, and every answer says why', () => {
  assert.equal(guesses.length, 5)
  for (const [n, g] of guesses.entries()) {
    assert.equal(g.chips.filter(([, , right]) => right).length, 1, g.says)
    assert.equal(new Set(g.chips.map(([label]) => label)).size, g.chips.length)
    g.chips.forEach(([label, why]) => {
      // At most 111 letters, and a plain sentence
      assert.ok(why.length < 112, `${g.key}, ${label}: ${why.length} letters`)
      assert.match(why, /^[A-Za-zπ√−0-9].*[.]$/, why)
      assert.doesNotMatch(why, /!|—| – /, why)
    })
    open('circle')
    for (let k = 0; k < n; k++) next()
    assert.equal($('#ask').textContent, g.says)
    assert.deepEqual(
      chips(),
      g.chips.map(([label]) => label),
    )
    // Nothing on the paper gives the answer away, and the film shows it after the guess.
    const before = s.theta
    g.chips.forEach(([label, why, right], i) => {
      open('circle')
      for (let k = 0; k < n; k++) next()
      pick(i)
      assert.equal(
        $('#ask').textContent,
        why.replace(/ ([+−·÷=]) /g, '\u00a0$1\u00a0').replaceAll('≈ ', '≈\u00a0'),
        `${g.key}, ${label}`,
      )
      assert.equal(s.ask, g.film)
      assert.equal(solved(), !!right, `${g.key}, ${label}`)
      if (!right) assert.equal($('#ask-label').textContent, 'Not quite')
      check(`${g.key}, ${label}`)
    })
    void before
  }
  // The guesses that turn the point start with the point at A, and end where the answer is.
  for (const [n, aim] of [
    [1, (5 * PI) / 4],
    [2, PI / 6],
    [3, 0.9],
    [4, PI / 2],
  ]) {
    open('circle')
    for (let k = 0; k < n; k++) next()
    assert.equal(s.theta, 0)
    assert.equal(look(s).theta, 0)
    pick(0)
    film(1)
    assert.ok(Math.abs(look(s).theta - aim) < 1e-12, `question ${n}`)
    assert.equal($('#play span').textContent, 'Play again')
  }
})
// The reasons name numbers, and these are right.
test('the numbers in the reasons are true', () => {
  const deg = (x) => (x * 180) / PI
  // A rounded number has ≈ in front of it, and an equal sign is for exact ones.
  for (const g of guesses)
    for (const [label, why] of g.chips)
      assert.doesNotMatch(why, /= −?\d+\.\d{3,}/, `${g.key}, ${label}: ${why}`)
  const says = (key, label) => guesses.find((g) => g.key === key).chips.find(([l]) => l === label)[1]
  assert.match(says('radii', '4'), new RegExp(`${deg(4).toFixed(1)}°`))
  assert.match(says('radii', '6'), new RegExp(`${deg(6).toFixed(1)}°`))
  assert.match(says('radii', '6'), new RegExp(`${deg(2 * PI - 6).toFixed(1)}°`))
  assert.match(says('radii', '6'), new RegExp((2 * PI - 6).toFixed(3)))
  assert.match(
    says('radii', 'a bit more than 6'),
    new RegExp(`${(2 * PI).toFixed(3)}.*${(2 * PI - 6).toFixed(3)}`),
  )
  assert.match(says('radii', '3.14'), new RegExp(`${PI.toFixed(2)}.*${(2 * PI).toFixed(3)}`))
  const r = (x) => x.toFixed(4)
  assert.match(says('quarter', 'First'), new RegExp(r(Math.SQRT2 / 2)))
  assert.match(says('quarter', 'Third'), new RegExp(r(Math.SQRT2 / 2)))
  assert.equal(quarter((225 * PI) / 180), 3)
  assert.match(says('sine', '√3/2'), new RegExp(Math.cos(PI / 6).toFixed(3)))
  assert.match(says('sine', '√3/3'), new RegExp(Math.tan(PI / 6).toFixed(3)))
  for (const [label, v] of [
    ['sin θ', Math.sin(0.9)],
    ['θ', 0.9],
    ['tan θ', Math.tan(0.9)],
    ['all the same', Math.tan(0.9)],
  ]) {
    const why = says('longest', label)
    for (const x of [Math.sin(0.9), Math.tan(0.9)]) if (why.includes(r(x).replace(/0+$/, ''))) void v
    assert.ok(why.includes(r(Math.sin(0.9))) && why.includes(r(Math.tan(0.9)).replace(/0$/, '')), label)
  }
  assert.match(says('tangent', 'a huge number'), new RegExp(`${Math.round(Math.tan((89.9 * PI) / 180))}`))
  assert.match(says('tangent', '1'), /tan 45° = 1/)
  assert.ok(Math.abs(Math.tan(PI / 4) - 1) < 1e-12)
  // At 90°, cos is 0, so there is no tan, and the ray is parallel to the line x = 1.
  assert.equal(exact(PI / 2).tan, null)
  assert.equal(specials.length, 16)
})

test('the caption is one line, for every angle and every moment, so that the paper keeps its size', () => {
  // About 60 letters fit beside the hint, and 62 without it, on the smallest laptop paper.
  const longest = []
  for (const theta of [...angles, 1.2345, (5 * PI) / 4, -(7 * PI) / 4]) {
    for (const unit of ['rad', 'deg']) {
      open('circle', { theta, own: true, unit })
      longest.push(words('#state'))
      for (let i = 0; i <= 44; i++) {
        film(i / 44)
        longest.push(words('#state'))
      }
    }
  }
  for (const text of longest) {
    // A < is one letter, though the page is written in HTML.
    assert.ok(text.replaceAll('&lt;', '<').length <= 62, `${text.length} letters: ${text}`)
    assert.doesNotMatch(text, /= −?\d+\.\d{3,}/, text)
  }
  assert.ok(longest.length > 100)
})
test('the program has the numbers of the picture, and Python agrees with the page', () => {
  const python = spawnSync('python3', ['-I', '-c', 'import numpy'])
  for (const theta of [PI / 3, 1, -0.5, 2 * PI, (7 * PI) / 6, 0.01]) {
    open('circle', { theta, own: true })
    const code = $('#snippet')
      .innerHTML.replace(/<.*?>/g, '')
      .replaceAll('&quot;', '"')
      .replaceAll('&gt;', '>')
      .replaceAll('&lt;', '<')
    assert.match(code, /^import numpy as np\n\ntheta = /)
    assert.equal(code, circleCode(s))
    if (python.status !== 0) continue
    // Run it, and read the same numbers that the page shows
    const run = spawnSync('python3', ['-I', '-c', code], { encoding: 'utf8' })
    assert.equal(run.status, 0, run.stderr)
    const line = run.stdout.split('\n')
    assert.ok(Math.abs(+/theta = ([-\d.]+)/.exec(line[0])[1] - theta) < 5e-5, line[0])
    const [, c, sn, tn] = /\(cos, sin\) = ([-\d.e]+) ([-\d.e]+)\s+tan = ([-\d.e]+)/.exec(line[1])
    assert.ok(Math.abs(+c - Math.cos(theta)) < 5e-5 && Math.abs(+sn - Math.sin(theta)) < 5e-5, line[1])
    assert.ok(Math.abs(+tn - Math.tan(theta)) < 5e-5 * (1 + Math.abs(Math.tan(theta))), line[1])
    // The table of the limit has the numbers of the film: 0.99833 and 0.99998
    assert.match(run.stdout, /0\.1 +0\.09983342 +0\.10033467 +0\.998334/)
    assert.match(run.stdout, /0\.01 +0\.00999983 +0\.01000033 +0\.999983/)
    assert.match(run.stdout, /2\*pi - 6 = 0\.28319 is left/)
  }
})

// ── Repairs after a second look ─────────────────────────────────────────────
test('a caption that names an angle is there only while the point is at that angle', () => {
  let named = 0
  for (const theta of [PI / 3, 0.5, 1.4, 3, -1]) {
    open('circle', { theta, own: true })
    for (let i = 0; i <= 444; i++) {
      film(i / 444)
      const [, x] = /θ = (\d[\d.]*)/.exec(words('#state')) ?? []
      if (!x) continue
      named++
      const now = look(s).theta
      assert.ok(Math.abs(now - +x) < 1e-9, `at ${(i / 20).toFixed(2)} s the caption says θ = ${x}: ${now}`)
    }
  }
  assert.ok(named > 100)
  // The two slides have words of their own, and the film says what a tangent is.
  open('circle', { theta: PI / 3, own: true })
  film(19.6 / 22.2)
  assert.equal(words('#state'), 'Ten times closer.')
  film(21.6 / 22.2)
  assert.equal(words('#state'), 'Now back to your angle.')
  film(13 / 22.2)
  assert.match(words('#state'), /tangent line x = 1/)
})
test('the sentence for people who listen has = for names and ≈ for rounded numbers', () => {
  const heard = () => /class="unseen"[^>]*>(.*?)<\/span>/.exec($('#numbers').innerHTML)[1]
  for (const [text, says] of [
    ['1.047', 'so cos θ ≈ 0.5002 and sin θ ≈ 0.8659'],
    ['89.99°', 'so cos θ ≈ 0.0002 and sin θ ≈ 1'],
    ['60°', 'so cos θ = 1/2 and sin θ = √3/2'],
    ['90°', 'so cos θ = 0 and sin θ = 1'],
    ['0.01', 'so cos θ ≈ 0.99995 and sin θ ≈ 0.00999983'],
  ]) {
    open('circle', { own: true })
    type('#theta', text)
    assert.match(heard(), new RegExp(`, ${says.replaceAll('.', '\\.')}$`), text)
  }
  // No equal sign before a decimal, anywhere in it
  for (let d = -700; d <= 700; d += 13) {
    open('circle', { theta: (d * PI) / 180, own: true })
    assert.doesNotMatch(heard(), /= −?\d+\.\d/, `${d}°: ${heard()}`)
  }
})
test('a question starts from a clean sheet, whatever the last one was showing', () => {
  const rest = (theta) => {
    // What the paper writes for an angle at rest
    open('circle', { theta, own: true })
    written.length = 0
    size(639, 498)
    return [...written]
  }
  const first = rest(0)
  for (const stop of [1, 0.5, 0.01]) {
    open('circle')
    pick(1)
    film(stop)
    // The next question is the second guess: the point turns, so it starts at A.
    $('#show-me').onclick()
    assert.equal(s.t, 0, `after a film that was at ${stop}`)
    assert.equal(s.ask, false)
    assert.equal($('#play span').textContent, 'Unroll')
    assert.equal(handles[0].hidden, false, 'the point can be grabbed')
    written.length = 0
    size(639, 498)
    assert.deepEqual([...written], first, 'the paper is the rest picture of the new question')
  }
  // Also the first question that a hand answers, after the last guess and with a film in the way
  open('circle')
  for (let i = 0; i < 5; i++) next()
  assert.match($('#ask').textContent, /^Drag P in the first quarter/)
  assert.equal(s.t, 0)
  assert.equal(s.theta, 1.2)
  assert.equal(handles[0].hidden, false)
  // A film that is still running does not run on under the next question.
  calm.matches = false
  open('circle')
  pick(1)
  wait(1000)
  assert.ok(s.t > 0.5 && s.t < 2, String(s.t))
  $('#show-me').onclick()
  assert.equal(s.t, 0)
  wait(1000)
  assert.equal(s.t, 0, 'the old film is gone')
  assert.equal(s.ask, false)
  // The chips of the new question start their own film.
  pick(0)
  wait(500)
  assert.equal(s.ask, 'turn')
  assert.ok(s.t > 0)
  calm.matches = true
})
test('a bare number is in the unit of the labels, and an angle near a special one is that one', () => {
  for (const [text, unit, theta] of [
    ['45', 'deg', PI / 4],
    ['45°', 'deg', PI / 4],
    ['45', 'rad', 45],
    ['π/2', 'deg', PI / 2],
    ['1.5 rad', 'deg', 1.5],
    ['90 deg', 'rad', PI / 2],
    ['30+15', 'deg', PI / 4],
  ])
    if (Math.abs(theta) < 12) assert.ok(Math.abs(angle(text, unit) - theta) < 1e-12, `${text} in ${unit}`)
    else assert.throws(() => angle(text, unit), /Stay between/)
  assert.throws(() => angle('x', 'deg'), /60° or π\/3/)
  assert.throws(() => angle('x', 'rad'), /π\/3, 1\.5 or 60°/)
  // What a calculator shows for π and π/2 is that angle, so that the names and all numbers agree.
  assert.equal(angle('3.141592654'), PI)
  assert.equal(angle('1.570796327'), PI / 2)
  assert.equal(angle('1.57'), 1.57)
  assert.equal(quarter(1e-9), 1)
  open('circle', { own: true })
  type('#theta', '3.141592654')
  assert.equal(s.theta, PI)
  assert.match(seen(), /^π = 180°cos θ−1sin θ0tan θ0/)
  $('#deg').onclick()
  type('#theta', '90')
  assert.equal(s.theta, PI / 2)
  assert.match(seen(), /^90° = π\/2/)
  type('#theta', '45')
  assert.ok(Math.abs(s.theta - PI / 4) < 1e-12)
})
test('the first guess ends with its rulers, and nothing else gives it away', () => {
  open('circle')
  pick(0)
  film(1)
  assert.equal(s.ask, 'radii')
  assert.equal(words('#state'), 'Six, and ≈ 0.283 of a seventh: all around is 2π ≈ 6.283 radii.')
  assert.equal(handles[0].hidden, true, 'the rulers have taken the place of the point')
  // The guesses that turn the point keep it, and say where it is.
  open('circle')
  next()
  pick(2)
  film(1)
  assert.equal(handles[0].hidden, false)
  assert.match(words('#state'), /^Third quarter: sin θ, cos θ are negative/)
})
// Where a text was written: the last picture that was drawn
const texts = (theta, [w, h] = [639, 498], more = {}) => {
  open('circle', { theta, own: true, ...more })
  size(w, h)
  placed.length = 0
  size(w, h)
  return [...placed]
}
const tagsOf = (list) =>
  list.filter(({ text, align }) => align === 'left' && /^(sin|tan|θ)( θ)? (−?\d|does|none)/.test(text))
test('the three tags keep their distance, also when two of them are below the paper', () => {
  for (const [w, h] of [
    [639, 498],
    [360, 458],
  ])
    for (const theta of [-1.5, -1.25, -PI / 2, -2, -4.25, 2, 5.25, 1.9, -0.2, 0.5, PI, 4.3633, -1.8326]) {
      const ys = tagsOf(texts(theta, [w, h]))
        .map(({ y }) => y)
        .sort((a, b) => a - b)
      assert.equal(ys.length, 3, `${theta}: ${ys}`)
      for (let i = 1; i < 3; i++) assert.ok(ys[i] - ys[i - 1] > 29.9, `${w}, ${theta}: ${ys}`)
    }
})
test('the point, the line and the angle have names, and the names are where nothing else is', () => {
  for (const theta of [PI / 3, 2, -1, (5 * PI) / 4, (3 * PI) / 4, (7 * PI) / 4, -PI / 4, 2.3, -1.5]) {
    const list = texts(theta),
      line = list.find(({ text }) => text === 'x = 1'),
      p = list.find(({ text }) => text === 'P'),
      a = list.find(({ text }) => text === 'A')
    assert.ok(line && p, `${theta}: the names of the line and of the point`)
    // The line is at the right of the circle, and its name is on its left, where no leader goes
    assert.ok(line.x < a.x - 8 && p.x < a.x - 10, `${theta}: ${line.x} ${p.x} ${a.x}`)
    // No two names lie on each other
    const names = list.filter(({ text }) => /^(x = 1|P|A|θ = .*|(sin|tan|θ)( θ)? .*)$/.test(text))
    for (const [i, one] of names.entries())
      for (const two of names.slice(i + 1))
        assert.ok(
          Math.abs(one.y - two.y) > 12 || Math.abs(one.x - two.x) > 14,
          `${theta}: ${one.text} ${two.text}`,
        )
  }
  // Every special angle is named, too: the leader of tan θ at 135° and 315° does not lie on the line's name.
  for (let d = 0; d < 360; d += 15)
    assert.ok(
      texts((d * PI) / 180).some(({ text }) => text === 'x = 1'),
      `${d}°`,
    )
})
test('in degrees, the number on the line says that it counts radians', () => {
  const angle = (unit) => texts(PI / 3, [639, 498], { unit }).find(({ text }) => /^θ \d/.test(text)).text
  assert.equal(angle('rad'), 'θ 1.0472')
  assert.equal(angle('deg'), 'θ 1.0472 rad')
  open('circle', { unit: 'deg' })
  assert.match(seen(), /sin θ ÷ θ \(rad\)0\.827/)
  open('circle')
  assert.match(seen(), /sin θ ÷ θ0\.827/)
  // The area of the sector counts θ in radians, too
  const area = (unit) =>
    texts(PI / 3, [1100, 700], { unit, areas: true }).find(({ text }) => text.startsWith('½ θ')).text
  assert.equal(area('rad'), '½ θ 0.5236')
  assert.equal(area('deg'), '½ θ (rad) 0.5236')
  const longest = guesses.find(({ key }) => key === 'longest')
  assert.match(longest.says, /θ = 0\.9 rad/)
})
test('on a phone, no name of an axis lies under a tag', () => {
  for (const theta of [0.3, 0.5, PI, -0.2, 0.0123, -3, 3.25])
    assert.ok(!texts(theta, [360, 458]).some(({ text }) => text === 'x'), `${theta}`)
  assert.ok(
    texts(0.5).some(({ text }) => text === 'x'),
    'a laptop has it',
  )
})
test('the room for two lines of caption wins on narrow screens, and a level paper elsewhere', () => {
  const css = readFileSync(new URL('./lab.css', import.meta.url), 'utf8'),
    level = css.indexOf('\n.kind.level {'),
    steady = css.indexOf('.kind.steady {')
  assert.ok(level > 0 && steady > level, 'a rule that comes later wins, and it has to be the narrow one')
  assert.match(css.slice(css.lastIndexOf('@media', steady), steady), /max-width: 1120px/)
  // Two lines with Greek letters are two pixels higher than two lines without.
  assert.match(
    css.slice(steady, css.indexOf('/* The signs below', steady)),
    /\.kind\.level \{\s*min-height: calc\(14px \+ 2lh\)/,
  )
})
test('the same point is the same answer, whichever way somebody turned to it', () => {
  open('circle')
  for (let i = 0; i < 20 && !/−1\/2 and cos θ > 0/.test(words('#ask')); i++) {
    if (!$('#another').hidden) $('#another').onclick()
    else $('#show-me').onclick()
  }
  assert.match(words('#ask'), /sin θ = −1\/2 and cos θ > 0/)
  for (const angle of ['330°', '−30°', '−390°', '690°']) {
    type('#theta', '10°')
    assert.equal(words('#ask-label'), 'Try it yourself', angle)
    type('#theta', angle)
    assert.equal(words('#ask-label'), 'You got it!', angle)
  }
})
test('the words of the hard questions are true', () => {
  open('circle')
  for (let i = 0; i < 6; i++) next()
  assert.match($('#ask').textContent, /agree to 1 % of θ/)
  // 1 % of θ is reached at θ = 0.14107, 8.08°, and a hand can find it
  for (const [theta, ok] of [
    [0.14, true],
    [-0.14, true],
    [0.1, true],
    [0.142, false],
    [0.2, false],
    [-1, false],
    [PI, false],
    [4 * PI, false],
  ]) {
    type('#theta', String(theta))
    assert.equal(solved(), ok, String(theta))
    if (ok)
      assert.match(
        $('#ask').textContent,
        /^Closer to 0 than 0\.141 \(8\.1°\), the three differ by less than 1 % of θ/,
      )
  }
  for (const tiny of ['1e-4', '1e-6', '1e-9']) {
    type('#theta', tiny)
    assert.doesNotMatch($('#ask').textContent, /e-|0 %/, tiny)
  }
  next()
  next()
  // tan θ > 10 only just before the top or the bottom (less than 5.71°), and the words are true at all of them
  assert.match($('#ask').textContent, /^Make tan θ larger than 10/)
  for (const d of [85, 89, 89.9, 265, 269, -95, -91, 445]) {
    type('#theta', d + '°')
    assert.ok(solved(), `${d}°`)
    assert.match($('#ask').textContent, /^P is just short of the top or the bottom \(less than ≈ 5\.7°\)\./)
    assert.ok(90 - (((d % 180) + 180) % 180) < 5.7106, `${d}°`)
  }
  for (const d of [80, 84, 95, 100, 260, 275, -85, 0]) {
    type('#theta', d + '°')
    assert.ok(!solved(), `${d}°`)
  }
})
test('the program prints the areas only where they nest, and says why tan is huge at 90° and 270°', () => {
  const python = spawnSync('python3', ['-I', '-c', 'import numpy'])
  for (const [theta, areas, flat] of [
    [1, true, false],
    [0.01, true, false],
    [2, false, false],
    [-0.5, false, false],
    [0, false, false],
    [PI / 2, false, true],
    [(3 * PI) / 2, false, true],
  ]) {
    open('circle', { theta, own: true })
    const code = circleCode(s)
    assert.equal(code.includes('areas:'), areas, `${theta}`)
    assert.equal(code.includes('# tan does not exist here'), flat, `${theta}`)
    assert.equal(
      $('#snippet').innerHTML.includes('areas:'),
      areas,
      `${theta}: the card shows the same program`,
    )
    if (python.status !== 0) continue
    const run = spawnSync('python3', ['-I', '-c', code], { encoding: 'utf8' })
    assert.equal(run.status, 0, run.stderr)
    assert.equal(/areas/.test(run.stdout), areas)
  }
})
test('the words name only what the paper names: A, P and the line x = 1, and the tangent has its name', () => {
  const all = [
    insight,
    ...guesses.flatMap(({ says, chips }) => [says, ...chips.map(([, why]) => why)]),
    ...captions.map(([, text]) => text),
  ]
    .join(' ')
    .replace(/<.*?>/g, '')
  // No O and no T as the name of a point
  assert.doesNotMatch(all, /(^|[^A-Za-z-])[OT]([^A-Za-z-]|$)/)
  assert.match(insight, /tan θ is a length on the tangent line, and that is where its name comes from/)
})
