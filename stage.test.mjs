// The 3D stage without a browser: the size of things, the camera, turning, handles on an axis, lines that
// hide, and what the page says when Rust is loading or cannot run. A fake painter takes the place of Rust.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as S from './solids.mjs'
import { $, s, handles, frames, calm, wait, lesson, open, size, press, words, type } from './test-page.mjs'

const stage = await import('./stage.js'),
  paper = await import('./paper.js'),
  { begin } = await import('./calculus.js'),
  { PI, hypot } = Math
const near = (a, b, eps = 1e-9) =>
  assert.ok(Math.abs(a - b) <= eps * Math.max(1, Math.abs(b)), `${a} is not ${b}`)
const tick = () => new Promise((done) => setTimeout(done, 0))

// A tab of its own for the stage: a table, and a handle for r.
let grip,
  calls = [],
  fits = true
lesson(stage.start, {
  host: [
    (s) => {
      begin(s, {
        example: { r: 2, ball: '' },
        plain: 'Radius 2',
        label: 'Ball',
        still: true,
        title: stage.title,
        look: () => ({ picture: '', insight: '', tools: '' }),
        panel: () => '<div id="numbers"></div>' + stage.radiusDial(),
        bind: (s) => {
          stage.open(s)
          stage.bindRadius(s)
          grip = stage.radiusHandle(s)
        },
        film: () => ({ name: 'Nothing', end: 0 }),
        update: () => ({ state: '', tip: '', code: '' }),
        tasks: [{ says: () => 'Nothing to do.', done: () => false, solve: () => ({}) }],
      })
    },
    (s) => (fits = stage.paint(s, [stage.table(s.r)], { yaw: 0 })) && grip(s.r),
  ],
})
stage.use(async () => (ctx, scene, camera) => calls.push({ scene, camera }))
async function show(changes = {}, width = 800, height = 520) {
  open('host', { own: true, ...changes })
  size(width, height)
  await tick()
  paper.repaint()
  return calls.at(-1)
}
const canvas = () => {
  const el = $('#graph')
  el.setPointerCapture ??= () => {}
  return el
}
const event = (clientX, clientY, more = {}) => ({
  pointerId: 1,
  isPrimary: true,
  button: 0,
  clientX,
  clientY,
  timeStamp: 0,
  type: 'pointerdown',
  ...more,
})

test('a grid square is 1, 2 or 5 times a power of ten, and 1 for r = 2', () => {
  assert.equal(stage.gridStep(2), 1)
  for (let r = 0.5; r < 7000; r *= 1.07) {
    const step = stage.gridStep(r),
      power = 10 ** Math.floor(Math.log10(step))
    assert.ok(
      [1, 2, 5].some((k) => Math.abs(step / power - k) < 1e-9),
      `${r}: ${step}`,
    )
    // Between 1.5 and 4 squares per radius: the grid tells how big the ball is, and is never too fine.
    assert.ok(r / step >= 1.5 - 1e-9 && r / step < 4, `${r}: ${r / step} squares`)
  }
  for (const [r, step] of [
    [0.8, 0.5],
    [3.35, 2],
    [11, 5],
    [6371, 2000],
    [1737.4, 1000],
  ])
    assert.equal(stage.gridStep(r), step, 'r = ' + r)
})
test('the ball and its table fit on the paper for every r from 0.5 to 7,000, on a laptop and a phone', async () => {
  for (const [w, h] of [
    [800, 520],
    [640, 500],
    [390, 480],
  ])
    for (const r of [0.5, 0.8, 1.7, 2, 2.88, 4, 11, 100, 1737.4, 6371, 7000]) {
      const { camera } = await show({ r }, w, h),
        table = S.project(camera, [0, -r, 0]),
        [[x0, x1], [z0, z1]] = [stage.table(r).x, stage.table(r).z],
        corners = [x0, x1].flatMap((x) => [z0, z1].map((z) => S.project(camera, [x, -r, z]))),
        top = S.project(camera, [0, r, 0]),
        wide = camera.scale * r
      // The ball is as large as it should be: about 150 px at 800 wide, and never lost on a phone
      assert.ok(
        wide > 0.17 * Math.min(w, h * 1.3) && wide < 0.42 * w,
        `r = ${r} at ${w}: radius ${wide.toFixed(0)} px`,
      )
      for (const p of [
        ...corners,
        top,
        { x: table.x + wide, y: table.y },
        { x: table.x - wide, y: table.y },
      ]) {
        assert.ok(p.x > 0 && p.x < w, `r = ${r} at ${w}: x = ${p.x.toFixed(0)}`)
        assert.ok(p.y > 0 && p.y < h, `r = ${r} at ${w}x${h}: y = ${p.y.toFixed(0)}`)
      }
    }
  // The ball grows a little with r, not in proportion: a hundred times larger r is hardly 40 % larger on the paper
  const sizes = []
  for (const r of [0.5, 2, 4, 7000]) sizes.push((await show({ r })).camera.scale * r)
  assert.ok(sizes.every((size, k) => !k || size > sizes[k - 1]) && sizes[3] < 1.4 * sizes[0], sizes.join(' '))
})
test('turning never moves the middle of the world or changes the size', async () => {
  const first = await show(),
    middle = (c) => S.project(c, [0, 0, 0])
  for (const [yaw, pitch, zoom] of [
    [0, 5, 1],
    [90, 40, 1],
    [-170, 85, 1],
    [24, 16, 1.5],
  ]) {
    const { camera } = await show({ yaw, pitch, zoom })
    near(middle(camera).x, middle(first.camera).x, 1e-9)
    near(middle(camera).y, middle(first.camera).y, 1e-9)
    near(camera.scale, first.camera.scale * zoom, 1e-9)
  }
  // A film adds to the view of the visitor: a turn, a size, and a place that comes to the middle of the world
  const { camera } = await show({ yaw: 10, pitch: 20 })
  const added = stage.view({ ...s, r: 2 }, { yaw: 30, pitch: -5, scale: 0.5 })
  assert.equal(added.yaw, 40)
  assert.equal(added.pitch, 15)
  near(added.scale, camera.scale * 0.5)
  // The picture can move down, for a slip of paper at the top
  const lower = stage.view({ ...s, r: 2 }, { down: 30 })
  near(S.project(lower, [0, 0, 0]).y - S.project(stage.view(s), [0, 0, 0]).y, 30)
  near(S.project(lower, [0, 0, 0]).x, S.project(stage.view(s), [0, 0, 0]).x)
  const shifted = stage.view({ ...s, r: 2 }, { shift: [1, 0, 0] })
  near(S.project(shifted, [1, 0, 0]).x, middle(stage.view(s)).x)
  near(S.project(shifted, [1, 0, 0]).y, middle(stage.view(s)).y)
})
test('spot, eye and facing agree with the picture that was painted', async () => {
  const { camera } = await show({ yaw: 37, pitch: 29 })
  const [x, y] = stage.spot([1, 2, -0.5]),
    p = S.project(camera, [1, 2, -0.5])
  near(x, p.x)
  near(y, p.y)
  const eye = stage.eye()
  near(hypot(...eye), 1)
  // A point that is closer to the eye has a smaller depth.
  near(
    S.project(
      camera,
      eye.map((c) => 3 * c),
    ).depth,
    -3,
  )
  assert.ok(stage.facing(eye) && !stage.facing(eye.map((c) => -c)))
  assert.ok(!stage.facing([eye[1], -eye[0], 0]))
})
test('the painter gets the same camera as the labels, and a glass table that is finite', async () => {
  const { scene, camera } = await show({ r: 2 }),
    [table] = scene.flat(Infinity)
  assert.equal(table.kind, 'table')
  assert.equal(table.y, -2)
  assert.equal(table.step, 1)
  assert.deepEqual(table.x, [-table.x[1], table.x[1]])
  assert.ok(table.x[1] > 2.4 && table.x[1] < 4 && table.z[1] > 2.4)
  assert.equal(camera.width, paper.W)
  assert.equal(camera.height, paper.H)
  // No grid when people turn it off
  paper.showGrid(false)
  assert.equal(stage.table(2).line, 0)
  paper.showGrid(true)
  assert.equal(stage.table(2).line, 1)
})

test('a drag turns the view: half a degree for every pixel, to the right turns it to the right', async () => {
  await show({ yaw: 24, pitch: 16 })
  const el = canvas()
  el.onpointerdown(event(100, 100))
  el.onpointermove(event(140, 120, { type: 'pointermove', timeStamp: 16 }))
  assert.equal(s.yaw, 24 - 20)
  assert.equal(s.pitch, 16 + 10)
  // The paper shows it at once, with the camera of the new view
  assert.equal(calls.at(-1).camera.yaw, 4)
  // Far enough, the view stops at 5° and 85°, and the yaw goes around.
  el.onpointermove(event(100, 1000, { type: 'pointermove', timeStamp: 32 }))
  assert.equal(s.pitch, 85)
  el.onpointermove(event(100, -1000, { type: 'pointermove', timeStamp: 48 }))
  assert.equal(s.pitch, 5)
  el.onpointermove(event(-100, 100, { type: 'pointermove', timeStamp: 64 }))
  assert.equal(s.yaw, 24 + 100)
  el.onpointermove(event(-1000, 100, { type: 'pointermove', timeStamp: 80 }))
  assert.ok(s.yaw > -180 && s.yaw <= 180, s.yaw)
  el.onpointerup(event(-1000, 100, { type: 'pointerup', timeStamp: 400 }))
  // A hand that is not on the paper does nothing.
  const yaw = s.yaw
  el.onpointermove(event(0, 0, { type: 'pointermove', timeStamp: 500 }))
  assert.equal(s.yaw, yaw)
  // A second finger on its own (not the first one) does not turn the view either.
  el.onpointerdown(event(100, 100, { pointerId: 2, isPrimary: false }))
  el.onpointermove(event(300, 100, { pointerId: 2, type: 'pointermove', timeStamp: 600 }))
  assert.equal(s.yaw, yaw)
  el.onpointerup(event(300, 100, { pointerId: 2, type: 'pointerup', timeStamp: 700 }))
})
test('a quick flick goes on turning for a moment and then stops softly', async () => {
  calm.matches = false
  await show({ yaw: 0, pitch: 40 })
  const el = canvas()
  el.onpointerdown(event(100, 100, { timeStamp: 0 }))
  for (let i = 1; i <= 5; i++)
    el.onpointermove(event(100 + i * 20, 100, { type: 'pointermove', timeStamp: i * 16 }))
  el.onpointerup(event(200, 100, { type: 'pointerup', timeStamp: 90 }))
  const yaw = s.yaw
  wait(200)
  const early = s.yaw
  assert.ok(early < yaw - 3, 'it does not go on: ' + [yaw, early])
  wait(3000)
  const end = s.yaw
  assert.ok(end < early, 'it stops at once')
  wait(1000)
  assert.equal(s.yaw, end, 'it never stops')
  assert.equal(frames.size, 0, 'it still asks for pictures')
  // A hand that stood still before it let go has no speed
  el.onpointerdown(event(100, 100, { timeStamp: 5000 }))
  el.onpointermove(event(200, 100, { type: 'pointermove', timeStamp: 5016 }))
  el.onpointerup(event(200, 100, { type: 'pointerup', timeStamp: 5500 }))
  const still = s.yaw
  wait(500)
  assert.equal(s.yaw, still)
  // A hand that comes down stops it
  el.onpointerdown(event(100, 100, { timeStamp: 6000 }))
  for (let i = 1; i <= 5; i++)
    el.onpointermove(event(100 - i * 20, 100, { type: 'pointermove', timeStamp: 6000 + i * 16 }))
  el.onpointerup(event(0, 100, { type: 'pointerup', timeStamp: 6090 }))
  wait(80)
  el.onpointerdown(event(50, 50, { timeStamp: 6200 }))
  const caught = s.yaw
  wait(400)
  assert.equal(s.yaw, caught)
  el.onpointerup(event(50, 50, { type: 'pointerup', timeStamp: 6700 }))
  calm.matches = true
})
test('two fingers come closer or go apart: zoom between 0.6 and 1.8', async () => {
  await show({ zoom: 1 })
  const el = canvas()
  el.onpointerdown(event(100, 200, { pointerId: 1 }))
  el.onpointerdown(event(200, 200, { pointerId: 2, isPrimary: false }))
  el.onpointermove(event(50, 200, { pointerId: 1, type: 'pointermove' }))
  el.onpointermove(event(250, 200, { pointerId: 2, type: 'pointermove', isPrimary: false }))
  near(s.zoom, 1.8)
  el.onpointermove(event(140, 200, { pointerId: 1, type: 'pointermove' }))
  el.onpointermove(event(160, 200, { pointerId: 2, type: 'pointermove', isPrimary: false }))
  near(s.zoom, 0.6)
  near(
    calls.at(-1).camera.scale,
    S.project(calls.at(-1).camera, [1, 0, 0]).x - S.project(calls.at(-1).camera, [0, 0, 0]).x < 0
      ? 0
      : calls.at(-1).camera.scale,
  )
  el.onpointerup(event(140, 200, { pointerId: 1, type: 'pointerup' }))
  el.onpointerup(event(160, 200, { pointerId: 2, type: 'pointerup' }))
  // A pinch on a touch pad comes as a wheel with the Ctrl key. A plain wheel scrolls the page, as always.
  s.zoom = 1
  let stopped = 0
  el.onwheel({ ctrlKey: false, deltaY: -100, preventDefault: () => stopped++ })
  assert.equal(s.zoom, 1)
  el.onwheel({ ctrlKey: true, deltaY: -100, preventDefault: () => stopped++ })
  assert.ok(s.zoom > 1 && stopped === 1)
})
test('the round handle in the corner: a click turns by 45°, the arrow keys by 5°, plus and minus zoom', async () => {
  await show({ yaw: 24, pitch: 16 })
  const button = handles.find((b) => b.className === 'turn')
  assert.ok(button, 'there is no turn handle')
  assert.equal(button.hidden, false)
  assert.equal(button.type, 'button')
  assert.match(button['aria-label'], /Turn/)
  // With reduced motion the turn is made at once.
  button.onclick()
  assert.equal(s.yaw, -21)
  calm.matches = false
  button.onclick()
  assert.equal(s.yaw, -21)
  wait(80)
  assert.ok(s.yaw < -21 && s.yaw > -66, 'it does not move smoothly: ' + s.yaw)
  button.onclick()
  wait(2000)
  assert.equal(s.yaw, -111)
  assert.equal(frames.size, 0)
  calm.matches = true
  press(button, 'ArrowLeft')
  assert.equal(s.yaw, -106)
  press(button, 'ArrowRight')
  press(button, 'ArrowRight')
  assert.equal(s.yaw, -116)
  const keys = { preventDefault() {}, shiftKey: true }
  button.onkeydown({ ...keys, key: 'ArrowDown' })
  assert.equal(s.pitch, 31)
  for (let i = 0; i < 20; i++) press(button, 'ArrowUp')
  assert.equal(s.pitch, 5)
  button.onkeydown({ key: '+', preventDefault() {} })
  near(s.zoom, 1.1)
  button.onkeydown({ key: '-', preventDefault() {} })
  near(s.zoom, 1)
  // The yaw goes around: past 180° it comes back from −180°.
  s.yaw = 175
  press(button, 'ArrowLeft')
  assert.equal(s.yaw, -180)
})

test('a handle on an axis follows the hand along the picture of the axis, and the arrow keys', async () => {
  await show({ r: 2, yaw: 24, pitch: 16 })
  const button = handles.find((b) => b['aria-label'] === 'Radius r'),
    [x0, y0] = stage.spot([0, 2, 0])
  assert.ok(button && !button.hidden)
  button.setPointerCapture = () => {}
  // The hand picks it up and moves it up by the length of 1 unit on the screen: r grows by 1.
  const unit = stage.spot([0, 3, 0])[1] - y0,
    [x1, y1] = [0, 1].map((k) => (k ? y0 : x0))
  button.onpointerdown(event(x1, y1))
  button.onpointermove(event(x1, y1 + unit * 0.5, { type: 'pointermove' }))
  near(s.r, 2.5, 0.05)
  assert.equal(s.own, true, 'the radius belongs to the visitor now')
  button.onlostpointercapture()
  // Keys: up and right make it larger, down and left smaller. Shift makes four times as much.
  const r = s.r
  press(button, 'ArrowUp')
  near(s.r, r + 0.1, 1e-9)
  press(button, 'ArrowDown')
  press(button, 'ArrowLeft')
  near(s.r, r - 0.1, 1e-9)
  button.onkeydown({ key: 'ArrowRight', shiftKey: true, preventDefault() {} })
  near(s.r, r + 0.3, 1e-9)
  // A hand keeps a plain ball between 0.5 and 4, and a real one between a quarter and twice its size
  for (const [ball, way, wanted] of [
    ['', 1, 0.5],
    ['', -1, 4],
    ['earth', 1, 6371 / 4],
    ['earth', -1, 6371 * 2],
  ]) {
    await show({ r: ball ? 6371 : 2, ball })
    const hand = handles.find((b) => b['aria-label'] === 'Radius r'),
      [x, y] = stage.spot([0, s.r, 0])
    hand.setPointerCapture = () => {}
    hand.onpointerdown(event(x, y))
    hand.onpointermove(event(x, y + way * 5000, { type: 'pointermove' }))
    hand.onlostpointercapture()
    near(s.r, wanted, 1e-9)
  }
  // It makes r round: two digits, or three for a large ball
  await show({ r: 2 })
  const hand = handles.find((b) => b['aria-label'] === 'Radius r'),
    [x, y] = stage.spot([0, 2, 0])
  hand.setPointerCapture = () => {}
  hand.onpointerdown(event(x, y))
  hand.onpointermove(event(x, y - 33.3, { type: 'pointermove' }))
  assert.ok(String(s.r).length <= 4, String(s.r))
  hand.onlostpointercapture()
})
test('a handle hides where the view looks along its axis, and the typed number still works', async () => {
  await show({ r: 2, pitch: 16 })
  const button = handles.find((b) => b['aria-label'] === 'Radius r')
  assert.equal(button.hidden, false)
  // From straight above, the y-axis is a point.
  s.pitch = 90
  paper.repaint()
  assert.equal(button.hidden, true)
  type('#r-text', '3')
  assert.equal(s.r, 3)
  s.pitch = 85
  paper.repaint()
  // 1 − cos(85°) of a unit is about 6 px: still too short
  assert.equal(button.hidden, true)
  s.pitch = 60
  paper.repaint()
  assert.equal(button.hidden, false)
})
test('the handle for r is there for every ball, however large, and hides from straight above', async () => {
  // The stage makes every ball fit, so a unit is 14 px for r = 11 and a speck for the Earth. What counts is r.
  for (const [r, ball] of [
    [0.5, ''],
    [4, ''],
    [8, ''],
    [11, 'soccer'],
    [100, ''],
    [1737.4, 'moon'],
    [6371, 'earth'],
    [7000, ''],
  ]) {
    await show({ r, ball })
    const button = handles.find((b) => b['aria-label'] === 'Radius r')
    assert.equal(button.hidden, false, `r = ${r}`)
    s.pitch = 90
    paper.repaint()
    assert.equal(button.hidden, true, `r = ${r} from above`)
  }
})
test('r by typing: from 0.5 to 7,000, and a friendly word for the rest', async () => {
  await show({ r: 2 })
  for (const [text, r] of [
    ['3.5', 3.5],
    ['0.5', 0.5],
    ['7000', 7000],
    ['6,371', 6371],
    ['π', PI],
  ]) {
    type('#r-text', text)
    assert.equal(s.r, r, text)
    assert.equal($('#r-text')['aria-invalid'], false)
  }
  for (const text of ['0.4', '0', '-3', '8000', 'x', '']) {
    const before = s.r
    type('#r-text', text)
    assert.equal(s.r, before, text)
    assert.equal($('#r-text')['aria-invalid'], true, text)
  }
  // A radius is never negative, so the word about the range does not offer the numbers below zero
  for (const [text, word] of [
    ['99999', 'Stay between 0.5 and 7000.'],
    ['0.2', 'Make the radius at least 0.5.'],
  ]) {
    type('#r-text', text)
    await new Promise((done) => setTimeout(done, 750))
    assert.equal($('#oops').textContent, word, text)
  }
})
test('the name of the ball: a real one by its name, any other by its radius', () => {
  assert.equal(stage.title({ r: 2, ball: '' }), 'Radius 2')
  assert.equal(stage.title({ r: 2.88, ball: '' }), 'Radius 2.88')
  assert.equal(stage.title({ r: 11, ball: 'soccer' }), 'Soccer ball')
  assert.equal(stage.title({ r: 9, ball: 'soccer' }), 'Radius 9 cm')
  assert.equal(stage.title({ r: 6371, ball: 'earth' }), 'Earth')
})
test('numbers as the panels write them', () => {
  assert.equal(stage.tidy(33.7721), '33.77')
  assert.equal(stage.tidy(0.2618), '0.26')
  assert.equal(stage.tidy(0.00409), '0.0041')
  assert.equal(stage.tidy(1.08e12), '1.1·10¹²')
  assert.equal(stage.pi({ of: 32 / 3, exact: null, value: (32 / 3) * PI }), '≈ 33.51')
  assert.equal(stage.same(2), '=')
  assert.equal(stage.same(33.5103), '≈')
  // From 100,000 on, two digits and a power of ten, never cents: the cents of a million are only noise.
  assert.equal(stage.tidy(99999.5), '99999.5')
  assert.equal(stage.tidy(2681625.44), '2.7·10⁶')
  assert.equal(stage.tidy(-2196787.56), '−2.2·10⁶')
  assert.equal(stage.tidy(1e5), '10⁵')
  assert.equal(stage.tidy(3063367), '3.1·10⁶')
  assert.equal(stage.tidy(1.08e12), '1.1·10¹²')
  assert.equal(stage.same(1e6), '=')
  assert.equal(stage.same(2681625.44), '≈')
  assert.equal(stage.tidy(Infinity), '—')
  // Nothing is 0, and not 0π = 0
  assert.equal(stage.pi({ of: 0, exact: null, value: 0 }), '0')
  assert.equal(stage.pi({ of: 0, exact: null, value: 0 }, 'cm²'), '0 cm²')
})

test('lines in the world hide where a solid is in front of them and come back', async () => {
  await show({ yaw: 0, pitch: 30 })
  const pen = $('#graph').getContext(),
    strokes = []
  const begin = pen.beginPath
  pen.beginPath = () => strokes.push(0)
  pen.lineTo = () => strokes.length && strokes[strokes.length - 1]++
  const points = Array.from({ length: 11 }, (_, i) => [i - 5, 0, 0])
  stage.trace(points, ([x]) => x !== 0, '#000')
  // Two runs of five points: four lines in each
  assert.deepEqual(strokes, [4, 4])
  strokes.length = 0
  stage.trace(points, () => true, '#000')
  assert.deepEqual(strokes, [10])
  strokes.length = 0
  stage.trace(points, () => false, '#000')
  assert.deepEqual(strokes, [])
  delete pen.lineTo
  pen.beginPath = begin
})
test('a place behind a solid ball is hidden, in front of it or next to it it is not', async () => {
  await show({ yaw: 0, pitch: 0 })
  const centre = [0, 0, 0]
  // The eye is at +z
  for (const [point, hidden] of [
    [[0, 0, -2], true],
    [[0.5, 0.5, -1], true],
    [[0, 0, 2], false],
    [[3, 0, -2], false],
    [[0, 0, 1], false],
    [[0, 0, -1], true],
    [[1, 0, 0], false],
    [[0, 0, 0], true],
    [[0, 2, -5], false],
  ])
    assert.equal(stage.behind(point, centre, 1), hidden, point.join(', '))
  // The same from above: a point under the ball is hidden by it
  await show({ yaw: 0, pitch: 90 })
  assert.equal(stage.behind([0, -2, 0], centre, 1), true)
  assert.equal(stage.behind([0, 2, 0], centre, 1), false)
  assert.equal(stage.behind([0, -2, 3], centre, 1), false)
})

test('while Rust loads there is nothing, and after half a second one friendly sentence', async () => {
  const before = words('#numbers')
  stage.use(() => new Promise(() => {}))
  open('host')
  size(800, 520)
  assert.equal(fits, false)
  assert.equal(handles.find((b) => b['aria-label'] === 'Radius r')?.hidden ?? true, true)
  assert.ok(!paper.ctx.written?.length)
  const { written } = await import('./test-page.mjs')
  written.length = 0
  paper.repaint()
  assert.deepEqual(written, [], 'it talks at once: ' + before)
  await new Promise((done) => setTimeout(done, 600))
  assert.deepEqual(written, ['Getting the 3D picture ready…'])
  stage.use(async () => (ctx, scene, camera) => calls.push({ scene, camera }))
})
test('when Rust cannot run, one friendly sentence stands on the paper, and nothing else is drawn', async () => {
  const { written } = await import('./test-page.mjs')
  stage.use(async () => null)
  open('host')
  size(800, 520)
  await tick()
  written.length = 0
  paper.repaint()
  assert.equal(fits, false)
  assert.deepEqual(written, [
    'This browser cannot draw the 3D picture.',
    'The numbers and the questions still work.',
  ])
  assert.equal(handles.find((b) => b['aria-label'] === 'Radius r').hidden, true)
  // The panel still works
  type('#r-text', '3')
  assert.equal(s.r, 3)
  // A browser that can run it later: the next lesson that asks tries again.
  stage.use(async () => (ctx, scene, camera) => calls.push({ scene, camera }))
  open('host')
  size(800, 520)
  await tick()
  assert.equal(fits, true)
})
test('a painter that stops in the middle of a picture is the same as no painter', async () => {
  const { written } = await import('./test-page.mjs'),
    log = console.error
  console.error = () => {}
  stage.use(async () => () => {
    throw new Error('wasm trap')
  })
  open('host')
  size(800, 520)
  await tick()
  console.error = log
  written.length = 0
  paper.repaint()
  assert.equal(fits, false)
  assert.equal(written.length, 2)
  stage.use(async () => (ctx, scene, camera) => calls.push({ scene, camera }))
})

test('while something moves a picture has fewer pixels if it takes long, and at rest every pixel', async () => {
  const real = globalThis.performance
  let now = 1000,
    cost = 40
  globalThis.performance = { now: () => now }
  stage.use(async () => () => (now += cost))
  try {
    await show({}, 1000, 700)
    const pixels = () => $('#graph').width * $('#graph').height
    // At rest: every pixel (1000 × 700 at one pixel per CSS pixel)
    now += 500
    paper.repaint()
    assert.equal(pixels(), 700000)
    // A movement of slow pictures: fewer and fewer pixels, down to what can be done in 12 ms
    const seen = []
    for (let i = 0; i < 30; i++) {
      now += 20
      s.yaw += 1
      paper.repaint()
      seen.push(pixels())
    }
    assert.ok(seen.at(-1) < 250000 && seen.at(-1) >= 160000 * 0.99, 'pixels: ' + seen.at(-1))
    assert.ok(
      seen.every((n, i) => !i || n <= seen[i - 1]),
      'it gets sharper while it moves',
    )
    // Quick pictures bring the pixels back
    cost = 2
    for (let i = 0; i < 30; i++) {
      now += 20
      s.yaw += 1
      paper.repaint()
    }
    assert.equal(pixels(), 700000)
    // And when everything has rested for a moment, the picture is sharp again
    cost = 40
    for (let i = 0; i < 12; i++) {
      now += 20
      s.yaw += 1
      paper.repaint()
    }
    assert.ok(pixels() < 700000)
    await new Promise((done) => setTimeout(done, 250))
    assert.equal(pixels(), 700000, 'the picture stays blurry at rest')
  } finally {
    globalThis.performance = real
    stage.use(async () => (ctx, scene, camera) => calls.push({ scene, camera }))
  }
})
test('one slow picture costs no pixels, and a slow moment does not blur the rest of a film', async () => {
  const real = globalThis.performance
  let now = 1000,
    count = 0,
    cost = () => 8
  globalThis.performance = { now: () => now }
  stage.use(async () => () => (now += cost(count++)))
  try {
    await show({}, 1000, 700)
    const pixels = () => $('#graph').width * $('#graph').height,
      move = (n) => {
        for (let i = 0; i < n; i++) {
          now += 20
          s.yaw += 1
          paper.repaint()
        }
      }
    // The level of the stage is kept from the pictures before: quick pictures bring every pixel back first.
    cost = () => 8
    move(40)
    assert.equal(pixels(), 700000)
    // Pictures of 8 ms, and every tenth one takes 30 ms (a garbage collection): always every pixel
    cost = (i) => (i % 10 === 9 ? 30 : 8)
    for (let i = 0; i < 12; i++) {
      move(10)
      assert.equal(pixels(), 700000, 'a slow picture among quick ones costs pixels')
    }
    // A slow moment of 30 pictures takes pixels away, and the quick pictures of 8 ms bring them back
    cost = () => 40
    move(30)
    assert.ok(pixels() < 300000, 'pixels: ' + pixels())
    cost = () => 8
    move(40)
    assert.equal(pixels(), 700000, 'the film stays blurry')
  } finally {
    globalThis.performance = real
    stage.use(async () => (ctx, scene, camera) => calls.push({ scene, camera }))
  }
})
test('a new radius glides to its size, and holds still while a handle is held', async () => {
  calm.matches = false
  await show({ r: 2 })
  const before = calls.at(-1).camera.scale
  type('#r-text', '4')
  const first = calls.at(-1).camera.scale
  wait(1500)
  const end = calls.at(-1).camera.scale
  assert.ok(first > end * 1.05 && first <= before * 1.001, 'it jumps: ' + [before, first, end])
  assert.ok(end < before * 0.7, 'it does not settle at the size for 4: ' + [before, end])
  assert.equal(frames.size, 0, 'it still asks for pictures')
  // A hand on the handle: the size stays, so that the handle stays under the hand. After it lets go, the size glides.
  await show({ r: 2 })
  const hand = handles.find((b) => b['aria-label'] === 'Radius r'),
    [x, y] = stage.spot([0, 2, 0]),
    held = calls.at(-1).camera.scale
  hand.setPointerCapture = () => {}
  hand.onpointerdown(event(x, y))
  hand.onpointermove(event(x, y - 40, { type: 'pointermove' }))
  wait(400)
  assert.ok(s.r > 2.4)
  assert.equal(calls.at(-1).camera.scale, held)
  hand.onlostpointercapture()
  const letGo = calls.at(-1).camera.scale
  wait(1500)
  assert.ok(calls.at(-1).camera.scale < letGo * 0.99, 'it does not settle')
  calm.matches = true
})
