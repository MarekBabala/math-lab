// The first part of the lesson Sphere, Volume, without a browser. A fake painter takes the place of Rust and
// keeps what it was asked to paint.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as S from './solids.mjs'
import * as B from './ball.mjs'
import {
  $,
  s,
  handles,
  frames,
  calm,
  wait,
  lesson,
  open,
  size,
  choose,
  film,
  solved,
  press,
  type,
  words,
  check,
} from './test-page.mjs'

const stage = await import('./stage.js'),
  { start, openVolume, drawVolume } = await import('./volume.js')
const near = (a, b, eps = 1e-9) =>
  assert.ok(Math.abs(a - b) <= eps * Math.max(1, Math.abs(b)), `${a} is not ${b}`)
const painted = []
stage.use(async () => (ctx, scene, camera) => painted.push({ scene, camera }))
lesson({ ...stage.start, ...start }, { volume: [openVolume, drawVolume] })
// Open the tab, and wait until the painter has come
async function show(changes = {}) {
  open('volume', { own: true, ...changes })
  size(800, 520)
  await new Promise((done) => setTimeout(done, 0))
}
const solids = () => painted.at(-1).scene.flat(Infinity)
// What the panel says, cell by cell
const cells = () =>
  $('#numbers')
    .innerHTML.replace(/<.*?>/g, '|')
    .split('|')
    .map((cell) => cell.trim())
    .filter(Boolean)
const code = () => $('#snippet').innerHTML.replace(/<.*?>/g, '').replaceAll('&quot;', '"')

test('every moment of the film can be drawn, for every rule, number of coins and radius', async () => {
  for (const r of [0.5, 2, 4, 11, 6371])
    for (const rule of B.RULES)
      for (const n of [1, 2, 8, 17, 64, 200])
        for (const layers of [{}, { cut: false, glass: false }]) {
          await show({ r, rule, n, ...layers })
          const where = [r, rule, n, JSON.stringify(layers)].join(' ')
          check(where)
          for (let i = 0; i <= 16; i++) {
            film(i / 16)
            check(`${where} at ${i}/16`)
          }
        }
  // The painter has had a table, the coins and the glass ball
  await show()
  const kinds = solids().map(({ kind }) => kind)
  assert.deepEqual([...new Set(kinds)], ['table', 'slice', 'ball'])
  assert.equal(kinds.filter((kind) => kind === 'slice').length, 8)
})
test('the volumes of the coins in the picture are the numbers in the panel', async () => {
  for (const r of [0.5, 2, 3.35, 11])
    for (const rule of B.RULES)
      for (const n of [1, 3, 8, 33]) {
        const { sum } = B.coins(r, n, rule)
        await show({ r, rule, n, cut: false })
        near(S.volume(solids()), sum.value, 1e-12)
        // A quarter of every coin is cut away.
        await show({ r, rule, n, cut: true })
        near(S.volume(solids()), 0.75 * sum.value, 1e-12)
      }
  // The coins slide apart in the film, and keep their volume.
  await show({ cut: false })
  const whole = S.volume(solids())
  for (const share of [0.2, 0.5, 0.8]) {
    film(share)
    near(S.volume(solids()), whole, 1e-12)
  }
})
test('the page says what the book says', async () => {
  await show()
  assert.deepEqual(cells(), [
    'V₈ ≈',
    '33.77',
    'Exact',
    '32π/3 ≈ 33.51',
    'Error',
    '+0.26',
    'Twice as many coins',
    'error ÷ 4',
    'The can around the ball',
    'ball ÷ can = 2/3',
  ])
  assert.equal(words('#state'), 'Too high: the area of a cut bends down')
  for (const [rule, n, box, error] of [
    ['left', 8, ['V₈ ≈', '32.99'], '−0.52'],
    ['right', 8, ['V₈ ≈', '32.99'], '−0.52'],
    ['mid', 1, ['V₁ ≈', '50.27'], '+16.76'],
    ['left', 1, ['V₁ =', '0'], '−33.51'],
    ['mid', 16, ['V₁₆ ≈', '33.58'], '+0.065'],
    ['mid', 64, ['V₆₄ ≈', '33.51'], '+0.0041'],
  ]) {
    await show({ rule, n })
    assert.deepEqual(cells().slice(0, 2), box, `${rule} ${n}`)
    assert.equal(cells()[5], error, `${rule} ${n}`)
    assert.equal(cells()[7], 'error ÷ 4', `${rule} ${n}`)
  }
  await show({ rule: 'left' })
  assert.equal(words('#state'), 'Too low: the area of a cut bends down')
  // A radius that is not a short decimal has no fraction of π.
  await show({ r: 2.88 })
  assert.equal(cells()[3], '≈ 100.06')
  // The three rules are buttons
  assert.deepEqual(
    [...$('#tools').innerHTML.matchAll(/data-rule="(\w+)"/g)].map(([, rule]) => rule),
    B.RULES,
  )
})
test('a real ball has units, and a plain radius has none', async () => {
  await show({ r: 11, ball: 'soccer' })
  assert.deepEqual(cells().slice(0, 6), [
    'V₈ ≈',
    '5618.84 cm³',
    'Exact',
    '5324π/3 ≈ 5575.28 cm³',
    'Error',
    '+43.56 cm³',
  ])
  assert.equal(words('#name'), 'Soccer ball')
  await show({ r: 6371, ball: 'earth' })
  assert.equal(cells()[1], '1.1·10¹² km³')
  check('the Earth')
  await show({ r: 2, ball: '' })
  assert.doesNotMatch(words('#numbers'), /cm|km/)
  // The example that is open is the one in the list, and the list has plain balls and real ones.
  await show()
  assert.equal($('#examples').value, 'plain 0')
  choose('real 2')
  assert.deepEqual([s.r, s.ball, s.own], [11, 'soccer', true])
  assert.equal($('#examples').value, 'real 2')
  choose('real 3')
  assert.equal(s.r, 6371)
  choose('plain 0')
  assert.deepEqual([s.r, s.ball], [2, ''])
})
test('numbers can be typed: the radius from 0.5 to 7,000, the coins from 1 to 200', async () => {
  await show()
  for (const [id, text, key, value] of [
    ['#n-text', '16', 'n', 16],
    ['#n-text', '200', 'n', 200],
    ['#n-text', '1', 'n', 1],
    ['#r-text', '2.88', 'r', 2.88],
    ['#r-text', '7000', 'r', 7000],
  ]) {
    type(id, text)
    assert.equal(s[key], value, text)
    check(text)
  }
  for (const [id, text, key] of [
    ['#n-text', '0', 'n'],
    ['#n-text', '2.5', 'n'],
    ['#n-text', '201', 'n'],
    ['#n-text', 'many', 'n'],
    ['#r-text', '0.1', 'r'],
    ['#r-text', '9000', 'r'],
  ]) {
    const before = s[key]
    type(id, text)
    assert.equal(s[key], before, text)
    assert.equal($(id)['aria-invalid'], true, text)
  }
})
test('every question can be solved, and none is solved before', async () => {
  for (const rule of B.RULES)
    for (const r of [0.5, 2, 11]) {
      await show({ rule, r, n: 8 })
      assert.ok(!solved(), `${rule} ${r}: solved before`)
      assert.match($('#ask').textContent, /Left sum less than 1 %/)
      $('#show-me').onclick()
      assert.ok(solved(), `${rule} ${r}: cannot be solved`)
      assert.deepEqual([s.rule, s.n], ['left', 11])
      check('solved')
    }
  // 10 coins are off by exactly 1 %, which is not less.
  await show({ rule: 'left', n: 10 })
  assert.ok(!solved())
  type('#n-text', '11')
  assert.ok(solved())
})
test('the program has the numbers that are open', async () => {
  for (const [changes, wanted] of [
    [{}, [/^r = sp\.Rational\("2"\) /m, /^n = 8 /m, /^shift = sp\.Rational\(1, 2\)$/m]],
    [{ rule: 'left', n: 11 }, [/^n = 11 /m, /^shift = 0$/m]],
    [{ rule: 'right', r: 3.35, ball: 'tennis' }, [/^r = sp\.Rational\("3\.35"\) /m, /^shift = 1$/m]],
  ]) {
    await show(changes)
    for (const line of wanted) assert.match(code(), line)
    assert.match(code(), /^import sympy as sp/)
    assert.match(code(), /sp\.integrate\(area, \(x, -r, r\)\)/)
  }
})
test('there is a handle for r with arrow keys, and the round handle that turns the view', async () => {
  await show()
  const radius = handles.find((b) => b['aria-label'] === 'Radius r')
  assert.ok(radius && handles.some((b) => b.className === 'turn'))
  press(radius, 'ArrowUp')
  near(s.r, 2.1)
  assert.equal(s.own, true)
  check('after a key')
})
test('the film plays by itself, and a hand can stop it, but turning the view does not', async () => {
  calm.matches = false
  await show()
  $('#play').onclick()
  wait(400)
  assert.ok(s.t > 0.3 && s.t < 0.5, 'it has not started')
  wait(5000)
  assert.equal($('#play span').textContent, 'Play again')
  assert.equal(s.t, 4)
  check('the end')
  // A hand on a handle stops it, and it does not start again.
  $('#rewind').onclick()
  $('#play').onclick()
  wait(1000)
  assert.ok(s.t > 0.9)
  press(
    handles.find((b) => b['aria-label'] === 'Radius r'),
    'ArrowUp',
  )
  assert.equal(s.t, 0, 'it does not stop')
  wait(2000)
  assert.equal(s.t, 0, 'it starts again')
  // Turning the view goes on while the film plays.
  $('#play').onclick()
  wait(800)
  press(
    handles.find((b) => b.className === 'turn'),
    'ArrowLeft',
  )
  wait(400)
  assert.ok(s.t > 1.1, 'turning stops the film')
  wait(4000)
  assert.equal(s.t, 4)
  assert.equal(frames.size, 0, 'it does not come to rest')
  calm.matches = true
})
test('seen from every side, the axis and the curve have a rule', async () => {
  // From the front and above, the eye looks into the missing quarter. From behind it does not.
  for (const [yaw, pitch, into] of [
    [24, 16, true],
    [-80, 40, true],
    [180, 16, false],
    [100, 85, false],
  ]) {
    await show({ yaw, pitch })
    check(`yaw ${yaw}, pitch ${pitch}`)
    const eye = stage.eye()
    assert.equal(eye[1] > 0 && eye[2] > 0, into, `yaw ${yaw}, pitch ${pitch}`)
  }
})
