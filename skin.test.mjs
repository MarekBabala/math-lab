// The second part of the lesson Sphere, Skin, without a browser. A fake painter takes the place of Rust and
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
  { start, openSkin, drawSkin } = await import('./skin.js'),
  { PI, sin } = Math
const near = (a, b, eps = 1e-9) =>
  assert.ok(Math.abs(a - b) <= eps * Math.max(1, Math.abs(b)), `${a} is not ${b}`)
const painted = []
stage.use(async () => (ctx, scene, camera) => painted.push({ scene, camera }))
lesson({ ...stage.start, ...start }, { skin: [openSkin, drawSkin] })
async function show(changes = {}) {
  open('skin', { own: true, ...changes })
  size(800, 520)
  await new Promise((done) => setTimeout(done, 0))
}
const solids = () => painted.at(-1).scene.flat(Infinity)
const cells = () =>
  $('#numbers')
    .innerHTML.replace(/<.*?>/g, '|')
    .split('|')
    .map((cell) => cell.trim())
    .filter(Boolean)
const code = () => $('#snippet').innerHTML.replace(/<.*?>/g, '').replaceAll('&quot;', '"')
const grip = (label) => handles.find((b) => b['aria-label'] === label)

test('every moment of the film can be drawn, for every radius and every pair of planes', async () => {
  for (const r of [0.5, 2, 4, 6371])
    for (const [lo, hi] of [
      [-0.25, 0.5],
      [-1, 1],
      [0, 1],
      [-1, 0],
      [-0.05, 0.05],
      [0.4, 0.45],
    ])
      for (const layers of [{}, { can: false, zone: false }]) {
        await show({ r, lo, hi, ...layers })
        const where = [r, lo, hi, JSON.stringify(layers)].join(' ')
        check(where)
        for (let i = 0; i <= 16; i++) {
          film(i / 16)
          check(`${where} at ${i}/16`)
        }
      }
  await show()
  assert.deepEqual([...new Set(solids().map(({ kind }) => kind))], ['table', 'skin', 'tube', 'pane'])
})
test('the areas of the rings in the picture are the numbers in the panel', async () => {
  for (const r of [0.5, 2, 3.35, 11])
    for (const [lo, hi] of [
      [-0.25, 0.5],
      [-1, 1],
      [0, 1],
      [0.1, 0.2],
    ]) {
      await show({ r, lo, hi })
      const [ball, copy] = [
        solids().filter((p) => p.kind === 'skin' && p.alpha === 1),
        solids().filter((p) => p.kind === 'skin' && p.alpha < 1),
      ]
      // The three bands of the ball are the whole skin, and the band on the can has the area of the zone.
      near(S.area(ball), B.skin(r).value, 1e-6)
      near(S.area(copy), B.zone(r, lo * r, hi * r).area.value, 1e-3)
      near(S.area(copy), S.zone(r, lo * r, hi * r), 1e-3)
    }
})
test('the page says what the book says', async () => {
  await show()
  assert.deepEqual(cells(), [
    'S = 4πr² =',
    '16π',
    'Zone 2πr · h',
    '6π',
    'Share',
    '37.5 %',
    'Part of the label',
    '6π ≈ 18.85',
    'A flat disc: πr²',
    '4π ≈ 12.57',
  ])
  assert.equal($('#lo').value, '−0.5')
  assert.equal($('#hi').value, '1')
  await show({ r: 2.88, lo: -1, hi: 1 })
  assert.deepEqual(cells().slice(0, 6), [
    'S = 4πr² =',
    '33.1776π',
    'Zone 2πr · h',
    '33.1776π',
    'Share',
    '100 %',
  ])
  // Half the skin is as high as the radius, wherever it is
  await show({ lo: 0, hi: 1 })
  assert.equal(cells()[5], '50 %')
  await show({ lo: -0.5, hi: 0.5 })
  assert.equal(cells()[5], '50 %')
  assert.equal(cells()[3], '8π')
})
test('the Earth opens with the planes at the tropics, and a real ball has units', async () => {
  await show()
  choose('real 3')
  assert.deepEqual([s.r, s.ball], [6371, 'earth'])
  near(s.hi, sin((23.44 * PI) / 180))
  near(s.lo, -sin((23.44 * PI) / 180))
  assert.deepEqual(cells().slice(0, 6), [
    'S = 4πr² ≈',
    '5.1·10⁸ km²',
    'Zone 2πr · h',
    '≈ 2·10⁸',
    'Share',
    '≈ 39.8 %',
  ])
  assert.equal(words('#name'), 'Earth')
  check('the Earth')
  choose('real 2')
  assert.deepEqual([s.r, s.ball], [11, 'soccer'])
  assert.deepEqual(cells(), [
    'S = 4πr² =',
    '484π cm²',
    'Zone 2πr · h',
    '181.5π',
    'Share',
    '37.5 %',
    'Part of the label',
    '181.5π ≈ 570.2 cm²',
    'A flat disc: πr²',
    '121π ≈ 380.13 cm²',
  ])
  choose('plain 0')
  assert.doesNotMatch(words('#numbers'), /cm|km/)
})
test('the planes can be typed as heights, and keep their place when the ball grows', async () => {
  await show()
  for (const [id, text, key, value] of [
    ['#lo', '-1', 'lo', -0.5],
    ['#hi', '1.5', 'hi', 0.75],
    ['#lo', '−2', 'lo', -1],
    ['#hi', '2', 'hi', 1],
  ]) {
    type(id, text)
    assert.equal(s[key], value, text)
    check(text)
  }
  for (const [id, text] of [
    ['#lo', '3'],
    ['#hi', '−3'],
    ['#lo', '2'],
    ['#hi', '−2'],
    ['#hi', 'high'],
    ['#lo', ''],
  ]) {
    const before = [s.lo, s.hi]
    type(id, text)
    assert.deepEqual([s.lo, s.hi], before, text)
    assert.equal($(id)['aria-invalid'], true, text)
  }
  // A bigger ball has the same zone: the same share of its skin
  await show({ lo: -0.25, hi: 0.5 })
  type('#r-text', '3')
  assert.deepEqual([s.lo, s.hi], [-0.25, 0.5])
  assert.equal(cells()[5], '37.5 %')
  assert.equal($('#hi').value, '1.5')
})
test('every question can be solved, and none is solved before', async () => {
  for (const r of [0.5, 2, 11]) {
    await show({ r })
    assert.ok(!solved(), `${r}: solved before`)
    assert.match($('#ask').textContent, /exactly half of the skin/)
    $('#show-me').onclick()
    assert.ok(solved(), `${r}: cannot be solved`)
    assert.equal(cells()[5], '50 %')
    check('solved')
  }
  // Half of the skin anywhere: from the pole down to the equator
  await show({ lo: 0, hi: 1 })
  assert.ok(solved())
  type('#hi', '1.9')
  assert.ok(!solved())
})
test('three handles: r, and one for each plane, with arrow keys', async () => {
  await show()
  for (const label of ['Radius r', 'Lower plane', 'Upper plane'])
    assert.ok(grip(label) && !grip(label).hidden, label)
  press(grip('Upper plane'), 'ArrowUp')
  near(s.hi, 0.55)
  press(grip('Lower plane'), 'ArrowDown')
  near(s.lo, -0.3)
  press(grip('Lower plane'), 'ArrowDown')
  assert.ok(s.lo < 0)
  // They never cross: a hand that pushes one plane through the other stops at a small distance
  for (let i = 0; i < 40; i++) press(grip('Upper plane'), 'ArrowDown')
  assert.ok(s.hi - s.lo >= 0.05 - 1e-9, `${s.lo} ${s.hi}`)
  assert.ok(s.hi > s.lo)
  check('the planes together')
  // Without the zone, no handle for the planes.
  await show({ zone: false })
  assert.ok(grip('Lower plane').hidden && grip('Upper plane').hidden && !grip('Radius r').hidden)
})
test('the program has the numbers that are open', async () => {
  await show()
  assert.match(code(), /^r = sp\.Rational\("2"\) /m)
  assert.match(code(), /^a = sp\.Rational\("-0\.5"\)$/m)
  assert.match(code(), /^b = sp\.Rational\("1"\)$/m)
  await show({ r: 3, lo: -1, hi: 1 })
  assert.match(code(), /^a = sp\.Rational\("-3"\)$/m)
  assert.match(code(), /^b = sp\.Rational\("3"\)$/m)
  assert.match(code(), /sp\.integrate\(per_x, \(x, a, b\)\)/)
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
  $('#rewind').onclick()
  $('#play').onclick()
  wait(1000)
  press(grip('Upper plane'), 'ArrowUp')
  assert.equal(s.t, 0, 'it does not stop')
  $('#play').onclick()
  wait(800)
  press(
    handles.find((b) => b.className === 'turn'),
    'ArrowLeft',
  )
  wait(400)
  assert.ok(s.t > 1.1, 'turning stops the film')
  wait(4000)
  assert.equal(frames.size, 0, 'it does not come to rest')
  calm.matches = true
})
test('from every side there is something to see, and nothing strange', async () => {
  for (const [yaw, pitch] of [
    [24, 16],
    [180, 16],
    [-90, 5],
    [90, 85],
    [0, 45],
    [135, 60],
  ])
    for (const t of [0, 0.4, 1]) {
      await show({ yaw, pitch })
      film(t)
      check(`yaw ${yaw}, pitch ${pitch}, film ${t}`)
    }
})
