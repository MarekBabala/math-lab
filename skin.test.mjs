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
  placed,
} from './test-page.mjs'

const paper = await import('./paper.js'),
  stage = await import('./stage.js'),
  { start, openSkin, drawSkin } = await import('./skin.js'),
  { moment, caption, end, stops, BELTS, heights, WALL } = await import('./peel.js'),
  F = await import('./flat.js'),
  { skin: answers } = await import('./guesses.mjs'),
  { PI, sin, abs } = Math
const sum = (list) => list.reduce((a, b) => a + b, 0)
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
        for (let i = 0; i <= 36; i++) {
          film(i / 36)
          check(`${where} at ${i}/36`)
        }
      }
  // Every tenth of a second, and every real ball
  for (const ball of ['plain 0', 'real 0', 'real 1', 'real 2', 'real 3', 'real 4']) {
    await show()
    choose(ball)
    for (let t = 0; t <= end; t += 0.1) {
      film(t / end)
      check(`${ball} at ${t.toFixed(1)} s`)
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
      const ball = solids().filter((p) => p.kind === 'skin' && p.alpha === 1),
        band = solids().filter((p) => p.kind === 'tube' && p.alpha > 0.2)
      // The three bands of the ball are the whole skin, and the belt on the can is as high as the zone.
      near(S.area(ball), B.skin(r).value, 1e-6)
      assert.equal(band.length, 1)
      near(S.zone(r, band[0].from, band[0].to), B.zone(r, lo * r, hi * r).area.value, 1e-6)
      near(S.zone(r, band[0].from, band[0].to), S.zone(r, lo * r, hi * r), 1e-6)
    }
})
// The areas of the skins that are painted at a moment of the film: the parts of the ball and the can that have
// a body, and the label that is a sheet
const skins = () => solids().filter((p) => (p.kind === 'skin' && p.alpha === 1) || p.kind === 'sheet')
test('the film never loses skin, and never says that a belt on its way has the same area', async () => {
  for (const r of [0.5, 2, 3.35, 11, 6371]) {
    await show({ r })
    const whole = B.skin(r).value,
      belt = B.zone(r, 0, r / 4).area.value
    for (let t = 0; t <= end; t += 0.05) {
      film(t / end)
      const m = moment({ t }),
        moving = m.tau.filter((tau) => tau > 1e-9 && tau < 1 - 1e-9)
      if (m.flat) continue
      // Every moment where no belt is on its way, the skin is all there: 4πr², in belts, in the label, as it is
      if (!moving.length) near(S.area(skins()), whole, 1e-6)
      // Between the ball and the can, the top belt has not the area 2πr · h. Only at the start and at the end.
      const top = m.tau[7]
      if (top > 0.2 && top < 0.8 && !m.wall) {
        const [ring] = skins()
          .filter((p) => p.kind === 'skin')
          .slice(7)
        assert.ok(abs(S.area(ring) / belt - 1) > 0.01, `r = ${r}, t = ${t}: the top belt at ${top}`)
      }
    }
    // The ends: every belt has its 2πr · h, on the ball and on the can
    for (const t of [3, 9]) {
      film(t / end)
      const parts = solids().filter((p) => p.kind === 'skin' || p.kind === 'sheet')
      for (const part of parts.filter((p) => p.alpha === 1)) near(S.area(part), belt, 1e-6)
    }
  }
})
test('the label is the can, cut open and rolled out: the same skin, 2πr long and 2r high', async () => {
  await show()
  for (const t of [9.5, 10.2, 11, 12]) {
    film(t / end)
    const sheets = solids().filter((p) => p.kind === 'sheet')
    assert.equal(sheets.length, BELTS)
    near(sum(sheets.map(S.area)), B.skin(2).value, 1e-6)
    for (const sheet of sheets) near(S.sheetSize(sheet).length, 2 * PI * 2)
  }
  // At the end of the roll it is flat
  film(12.1 / end)
  for (const sheet of solids().filter((p) => p.kind === 'sheet')) assert.equal(sheet.kappa, 0)
  // And the can that it came from is the same: eight belts of the same height, cut at the front
  film(9.4 / end)
  assert.equal(solids().filter((p) => p.kind === 'sheet').length, 8)
})
test('the four triangles tile the label, and the strip at the distance d is 2πd long', () => {
  // The area of a polygon, from the places of its corners
  const area = (points) =>
      abs(
        points.reduce(
          (all, [x, y], i) =>
            all + x * points[(i + 1) % points.length][1] - points[(i + 1) % points.length][0] * y,
          0,
        ),
      ) / 2,
    length = (points) =>
      points.slice(1).reduce((all, [x, y], i) => all + Math.hypot(x - points[i][0], y - points[i][1]), 0)
  let all = 0
  for (const tri of F.triangles) {
    let one = 0
    for (let j = 0; j < F.STRIPS; j++) {
      const points = F.strip(tri, j),
        half = points.length / 2,
        [d0, d1] = [j / F.STRIPS, (j + 1) / F.STRIPS]
      one += area(points)
      near(length(points.slice(0, half)), 2 * PI * d0, 1e-9)
      near(length(points.slice(half).reverse()), 2 * PI * d1, 1e-9)
    }
    // A triangle with the legs 2π and 1 has half of 2π · 1: the same as a disc with the radius 1
    near(one, PI, 1e-9)
    near(area(F.outline(tri, 0)), PI, 1e-9)
    all += one
  }
  near(all, 4 * PI, 1e-9)
  // Rolled up, the strips are the rings of a disc: the same area, around the same middle
  for (const tri of F.triangles) {
    let one = 0
    for (let j = 0; j < F.STRIPS; j++) {
      const points = F.strip(tri, j, { apart: 1, center: 1, curl: 1 }),
        half = points.length / 2,
        [d0, d1] = [j / F.STRIPS, (j + 1) / F.STRIPS]
      // A polygon of 36 corners is 0.5 % smaller than its circle
      one += area(points.slice(half)) - area(points.slice(0, half))
      for (const [x, y] of points) {
        const d = Math.hypot(x - tri.disc[0], y - tri.disc[1])
        assert.ok(d >= d0 - 1e-9 && d <= d1 + 1e-9, `the strip ${j} reaches ${d}`)
      }
    }
    near(one, PI, 6e-3)
  }
})
test('the label on the screen has the colors of the label that the painter shows', () => {
  // Measured in the picture of the painter: 148, 128, 243 and 175, 160, 244
  for (const [i, color] of [
    [0, [148, 128, 243]],
    [1, [175, 160, 244]],
    [2, [148, 128, 243]],
  ])
    F.paperColor(i).forEach((c, k) => assert.ok(abs(c - color[k]) < 1, `belt ${i}: ${F.paperColor(i)}`))
  // And from the other side, in a view that is turned around: 75, 51, 224 and 109, 89, 225
  for (const [i, color] of [
    [0, [75, 51, 224]],
    [1, [109, 89, 225]],
  ])
    F.paperColor(i, true).forEach((c, k) => assert.ok(abs(c - color[k]) < 1, `outside, belt ${i}`))
})
test('the film says what it is doing, in a line that fits, with numbers that are true', async () => {
  for (const [width, most] of [
    [800, 60],
    [390, 46],
  ])
    for (const ball of ['plain 0', 'real 0', 'real 1', 'real 2', 'real 3', 'real 4']) {
      await show()
      size(width, 800)
      choose(ball)
      const heard = new Set()
      for (let t = 0; t <= end; t += 0.05) {
        film(t / end)
        const line = caption(s)
        assert.ok(line, `${ball} at ${t}: no words`)
        assert.ok(
          line.length <= most,
          `${width} px, ${ball} at ${t.toFixed(2)}: "${line}" has ${line.length} letters`,
        )
        assert.equal(words('#state'), line)
        heard.add(line)
      }
      assert.ok(heard.size >= 13, `${ball}: only ${heard.size} captions`)
    }
  await show()
  assert.equal(caption({ ...s, t: 6.5 }), 'A belt on the can has the area 2πr · h = 2π')
  assert.equal(caption({ ...s, t: 9 }), 'All the skin is on the can: 8 · 2π = 16π')
  choose('real 3')
  assert.equal(caption({ ...s, t: 6.5 }), 'A belt on the can has the area 2πr · h ≈ 6.4·10⁷ km²')
  assert.equal(caption({ ...s, t: 9 }), 'All the skin is on the can: 8 · 6.4·10⁷ ≈ 5.1·10⁸ km²')
})
test('the slip at the top and the brackets say the numbers of the panel', async () => {
  await show()
  // What the pen has written that somebody can see
  const said = (t) => {
    placed.length = 0
    film(t / end)
    return placed
      .filter(({ alpha }) => alpha > 0.5)
      .map(({ text }) => text)
      .join('|')
  }
  assert.match(said(1), /S = \|\?/)
  assert.match(said(8.7), /^S = \|(2π\| \+ \|){7}2π$/)
  assert.match(said(9.6), /S = \|8 · 2π = 16π/)
  assert.match(said(12.8), /S = 2πr · 2r = 4πr² \|= 16π/)
  assert.match(said(12.8), /2πr = 4π ≈ 12\.57/)
  assert.match(said(12.8), /\|2r = 4$/)
  assert.match(said(18), /S = 4 · πr² \|= 16π/)
  // The Earth
  choose('real 3')
  assert.match(said(9.6), /8 · 6\.4·10⁷ ≈ 5\.1·10⁸ km²/)
  assert.match(said(12.8), /2πr = 12742π ≈ 40030 km/)
  assert.match(said(12.8), /2r = 12742 km/)
  assert.match(said(18), /S = 4 · πr² \|≈ 5\.1·10⁸ km²/)
  // The panel has the same number
  assert.match(words('#numbers'), /5\.1·10⁸ km²/)
})
test('the page says what the book says', async () => {
  // The formula is the answer to the first question, so it waits for the guess, and it stays.
  await show()
  assert.deepEqual(cells().slice(0, 2), ['S =', '?'])
  $('#show-me').onclick()
  assert.deepEqual(cells(), [
    'S = 4πr² =',
    '16π',
    'Zone 2πr · h',
    '6π',
    'Share of the skin',
    '37.5 %',
    'Its belt on the can',
    '6π ≈ 18.85',
    'One flat disc: πr²',
    '4π ≈ 12.57',
  ])
  assert.equal($('#lo').value, '−0.5')
  assert.equal($('#hi').value, '1')
  $('#show-me').onclick()
  assert.equal(cells()[1], '16π')
  // The film gives it away, too.
  await show()
  film(8.9 / 18)
  assert.equal(cells()[1], '?')
  film(9.4 / 18)
  assert.deepEqual(cells().slice(0, 2), ['S =', '16π'])
  film(12.7 / 18)
  assert.deepEqual(cells().slice(0, 2), ['S = 4πr² =', '16π'])
  // It does so when somebody jumps to its end, too.
  await show()
  film(1)
  assert.deepEqual(cells().slice(0, 2), ['S = 4πr² =', '16π'])
  await show({ r: 2.88, lo: -1, hi: 1 })
  $('#show-me').onclick()
  assert.deepEqual(cells().slice(0, 6), [
    'S = 4πr² =',
    '33.1776π',
    'Zone 2πr · h',
    '33.1776π',
    'Share of the skin',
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
  // The share is the answer to the question about the tropics, so it waits for the guess.
  assert.deepEqual(cells().slice(0, 6), ['S =', '?', 'Zone 2πr · h', '≈ 2·10⁸ km²', 'Share of the skin', '?'])
  $('#show-me').onclick()
  assert.deepEqual(cells().slice(0, 2), ['S = 4πr² ≈', '5.1·10⁸ km²'])
  assert.equal(cells()[5], '≈ 39.8 %')
  assert.equal(words('#name'), 'Earth')
  check('the Earth')
  choose('real 2')
  assert.deepEqual([s.r, s.ball], [11, 'soccer'])
  assert.deepEqual(cells(), [
    'S = 4πr² =',
    '484π cm²',
    'Zone 2πr · h',
    '181.5π cm²',
    'Share of the skin',
    '37.5 %',
    'Its belt on the can',
    '181.5π ≈ 570.2 cm²',
    'One flat disc: πr²',
    '121π ≈ 380.13 cm²',
  ])
  // 13467π/800 is no number for a cell: it is rounded, and so is the fact below it
  choose('real 1')
  assert.deepEqual(cells().slice(2, 4), ['Zone 2πr · h', '≈ 52.88 cm²'])
  assert.deepEqual(cells().slice(6, 8), ['Its belt on the can', '≈ 52.88 cm²'])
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
// Open the tab and ask the next question: the first is the one with answers to choose from.
const pick = (i) => $('#chips').onclick({ target: { closest: () => ({ dataset: { i } }) } }),
  labels = () => [...$('#chips').innerHTML.matchAll(/data-i="\d">(.*?)</g)].map(([, label]) => label)
const questions = async (changes) => {
  await show(changes)
  const list = []
  for (let k = 0; k < 9; k++) {
    const says = $('#ask').textContent
    if (list.includes(says)) break
    list.push(says)
    assert.ok(!solved(), `${JSON.stringify(changes)}: "${says}" is solved before`)
    $('#show-me').onclick()
    // A question with answers has its right answer picked, and then the next question follows.
    if (!$('#chips').hidden) {
      assert.ok(solved(), `"${says}" has no right answer`)
      $('#show-me').onclick()
    } else {
      assert.ok(solved(), `${JSON.stringify(changes)}: "${says}" cannot be solved`)
      check(says)
      $('#another').onclick()
    }
  }
  return list
}
test('every question can be solved, and none is solved before', async () => {
  const heard = new Set()
  for (const changes of [{}, { r: 0.5 }, { r: 1.6 }, { r: 3.9 }, { r: 2.88 }, { r: 5000 }])
    for (const says of await questions(changes)) heard.add(says)
  for (const ball of ['plain 0', 'real 0', 'real 1', 'real 2', 'real 3', 'real 4']) {
    await show()
    choose(ball)
    for (const says of await questions({ ...s, own: true })) heard.add(says)
  }
  assert.ok(heard.size >= 7, 'only ' + heard.size + ' questions: ' + [...heard].join(' | '))
  for (const says of heard) assert.ok(says.length < 130, says)
})
test('the questions are about this ball', async () => {
  // The first question is the one with answers: 4 discs, or the share between the tropics for the Earth
  await show()
  assert.equal($('#ask-label').textContent, 'Guess first')
  assert.match($('#ask').textContent, /How many flat discs/)
  assert.deepEqual(labels(), ['2', '3', '4', 'π'])
  choose('real 3')
  assert.match($('#ask').textContent, /How much of the Earth lies between the tropics/)
  assert.deepEqual(labels(), ['20 %', '26 %', '40 %', '50 %'])
  // 10π needs a ball with so much skin, and a ball with a real size has no square units to ask for
  const listed = (changes, ball) => {
    const found = []
    return show(changes).then(() => {
      if (ball) choose(ball)
      for (let k = 0; k < 9; k++) {
        found.push($('#ask').textContent)
        $('#another').onclick()
      }
      return found
    })
  }
  const small = await listed({ r: 1 })
  assert.ok(!small.some((says) => /10π/.test(says)), 'r = 1 has 4π of skin')
  assert.ok(small.some((says) => /100 square units/.test(says)))
  const real = await listed({}, 'real 2')
  assert.ok(!real.some((says) => /10π|square units/.test(says)), real.join(' | '))
  assert.ok(
    real.some((says) => /cap at the top/.test(says) && /5\.5 cm/.test(says)),
    real.join(' | '),
  )
})
test('every answer has its words, and exactly one is right', async () => {
  for (const [name, right] of [
    ['discs', '4'],
    ['tropics', '40 %'],
  ]) {
    const list = answers[name]
    assert.deepEqual(
      list.filter(([, , good]) => good).map(([label]) => label),
      [right],
    )
    assert.equal(new Set(list.map(([label]) => label)).size, list.length)
    for (const [label, why] of list) assert.ok(why.length < 112, `${name}, ${label}: ${why.length} letters`)
  }
  // Guess wrong, and the film shows why. Guess right, and the question is solved.
  for (const [ball, right] of [
    ['plain 0', 2],
    ['real 3', 2],
  ]) {
    await show()
    choose(ball)
    const all = labels()
    all.forEach((label, i) => {
      pick(i)
      assert.equal(s.t, end, `${ball}: the film shows why`)
      assert.equal(solved(), i === right, `${ball}: ${label}`)
      assert.equal($('#ask-label').textContent, i === right ? 'You got it!' : 'Not quite')
      check(`${ball}, answer ${label}`)
    })
  }
  // The tropics: sin 23.44° is the share of the skin, 39.8 %. It is not in the panel before the guess, and it is after
  // any answer, a wrong one as well.
  for (const i of [0, 2]) {
    await show()
    choose('real 3')
    assert.equal(cells()[5], '?')
    pick(i)
    assert.equal(cells()[5], '≈ 39.8 %')
  }
  // The other balls have no question that the share would give away
  await show()
  assert.equal(cells()[5], '37.5 %')
})
test('the cap and the belt: solved when both have been seen', async () => {
  const ask = async (changes) => {
    await show(changes)
    for (let k = 0; k < 9 && !/cap at the top/.test($('#ask').textContent); k++) $('#another').onclick()
    assert.match($('#ask').textContent, /A cap at the top and a belt at the equator are both 1 high\./)
    assert.ok(!solved())
  }
  await ask({ lo: -0.25, hi: 0.5 })
  type('#hi', '2')
  type('#lo', '1')
  assert.ok(!solved(), 'only the cap')
  type('#lo', '−0.5')
  type('#hi', '0.5')
  assert.ok(solved(), 'both')
  assert.match($('#ask').textContent, /^The same: 4π ≈ 12\.57\./)
  // The other way round, and a cap at the bottom
  await ask({ lo: -0.25, hi: 0.5 })
  type('#lo', '−0.5')
  type('#hi', '0.5')
  assert.ok(!solved())
  type('#lo', '−2')
  type('#hi', '−1')
  assert.ok(solved())
  // A cap that is already there when the question comes counts
  await ask({ lo: 0.5, hi: 1 })
  type('#lo', '−0.5')
  type('#hi', '0.5')
  assert.ok(solved())
})
test('double the radius, and the skin is four times as large', async () => {
  await show({ r: 3 })
  $('#show-me').onclick()
  $('#show-me').onclick()
  while (!/Double the radius/.test($('#ask').textContent)) $('#another').onclick()
  assert.ok(!solved())
  type('#r-text', '5')
  assert.ok(!solved())
  type('#r-text', '6')
  assert.ok(solved())
  assert.match($('#ask').textContent, /^36π ≈ 113\.1 grows to 144π ≈ 452\.39: 4 times as large/)
  // Never more than the dial can type
  await show({ r: 4000 })
  const heard = []
  for (let k = 0; k < 8; k++) {
    heard.push($('#ask').textContent)
    if (!$('#chips').hidden) $('#show-me').onclick()
    $('#another').onclick()
  }
  assert.ok(!heard.some((says) => /Double the radius/.test(says)), 'r = 4000 cannot be doubled')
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
  wait(19000)
  assert.equal($('#play span').textContent, 'Play again')
  assert.equal(s.t, end)
  check('the end')
  // One step goes on to the next stop, and the next click to the one after it
  $('#rewind').onclick()
  for (const stop of stops.slice(0, 3)) {
    $('#one').onclick()
    wait(20000)
    assert.equal(s.t, stop, 'one step')
    assert.equal($('#play span').textContent, 'Continue')
  }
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
  wait(20000)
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

// ── The repairs after the review ───────────────────────────────────────────
// What the pen has written at a moment of the film that somebody can see
const said = (t) => {
  placed.length = 0
  film(t / end)
  return placed
    .filter(({ alpha }) => alpha > 0.5)
    .map(({ text }) => text)
    .join('|')
}
test('a length has a "=" only if it is exact: 2r of the Moon is 3474.8, not 3475', async () => {
  await show()
  for (const [ball, chip] of [
    ['real 0', '2r = 1.6 cm'],
    ['real 1', '2r = 6.7 cm'],
    ['real 2', '2r = 22 cm'],
    ['real 3', '2r = 12742 km'],
    ['real 4', '2r ≈ 3475 km'],
  ]) {
    choose(ball)
    assert.ok(said(12.8).includes('|' + chip), `${ball}: ${chip} in ${said(12.8)}`)
  }
  // A radius that somebody types has the same rule
  await show({ r: 2.3456 })
  assert.match(said(12.8), /\|2r ≈ 4\.69$/)
  await show({ r: 2.5 })
  assert.match(said(12.8), /\|2r = 5$/)
})
test('a belt has its exact area wherever the planes are, and a rounded sum is never written next to a π', async () => {
  // 0.8 · 0.45 is 0.36000000000000004: the planes of a handle are heights with float noise, and the area is still exact
  for (const r of [0.8, 1.6, 2.88, 3.35, 11])
    for (let a = -20; a < 20; a++)
      for (let b = a + 1; b <= 20; b++) {
        const [lo, hi] = [a / 20, b / 20]
        assert.ok(B.zone(r, ...heights({ r, lo, hi })).area.exact, `r = ${r}, from ${lo} to ${hi}`)
      }
  await show()
  // The belt is πr²/2: 18π/25 for r = 1.2, wherever the float arithmetic ends
  for (const [r, belt, all] of [
    [0.6, '9π/50', '1.44π'],
    [0.8, '8π/25', '2.56π'],
    [1.2, '18π/25', '5.76π'],
    [1.3, '169π/200', '6.76π'],
    [3.8, '7.22π', '57.76π'],
  ]) {
    assert.equal(caption({ ...s, r, t: 6.5 }), `A belt on the can has the area 2πr · h = ${belt}`, r)
    assert.equal(caption({ ...s, r, t: 9 }), `All the skin is on the can: 8 · ${belt} = ${all}`, r)
  }
  // 4489π/800 is too long for a slip: the rounded belt has a rounded sum, and nothing mixes the two
  choose('real 1')
  assert.equal(caption({ ...s, t: 6.5 }), 'A belt on the can has the area 2πr · h ≈ 17.63 cm²')
  assert.equal(caption({ ...s, t: 9 }), 'All the skin is on the can: 8 · 17.63 ≈ 141.03 cm²')
  assert.match(said(9.6), /8 · 17\.63 ≈ 141\.03 cm²/)
  assert.doesNotMatch(said(8.5), /4489/)
})
test('a number of a million or more is a power of ten: the Moon has no nine digits', async () => {
  await show()
  choose('real 4')
  assert.equal(caption({ ...s, t: 6.5 }), 'A belt on the can has the area 2πr · h ≈ 4.7·10⁶ km²')
  assert.equal(caption({ ...s, t: 9 }), 'All the skin is on the can: 8 · 4.7·10⁶ ≈ 3.8·10⁷ km²')
  assert.match(words('#numbers'), /One flat disc: πr²≈ 9\.5·10⁶ km²/)
  for (const text of [words('#numbers'), said(6.5), said(9.6), said(12.8), said(18)])
    assert.doesNotMatch(text, /\d{6}/, text)
  // The same for a radius that somebody types: 4πr² for r = 1000 is 12566370.61, and πr² is 3141592.65
  await show({ r: 1000 })
  assert.doesNotMatch(words('#numbers'), /\d{7}/)
  assert.match(words('#numbers'), /3\.1·10⁶/)
})
// Open the question that asks for a zone of 10π
const askTenPi = async (changes) => {
  await show(changes)
  for (let k = 0; k < 9 && !/10π/.test($('#ask').textContent); k++) {
    if (!$('#chips').hidden) $('#show-me').onclick()
    $('#another').onclick()
  }
  assert.match($('#ask').textContent, /Make a zone with the area 10π/)
}
const tenPi = async (changes) => {
  await askTenPi(changes)
  $('#show-me').onclick()
  assert.ok(solved())
  return $('#ask').textContent
}
test('"Make a zone with the area 10π" says "=" only if its numbers multiply to exactly 10', async () => {
  for (const [r, text] of [
    [2, '2.5 high: 2π · 2 · 2.5 = 10π.'],
    [2.5, '2 high: 2π · 2.5 · 2 = 10π.'],
    [100, '0.05 high: 2π · 100 · 0.05 = 10π.'],
    [3, '1.67 high: 2π · 3 · 1.67 ≈ 10π.'],
    [7000, '0.00071 high: 2π · 7000 · 0.00071 ≈ 10π.'],
  ])
    assert.ok((await tenPi({ r })).startsWith(text + ' For any radius, h = 5 ÷ r.'), `r = ${r}`)
  // A zone made by hand that is near enough is accepted, and is not said to be exact
  await askTenPi({ r: 3 })
  type('#lo', '-0.83')
  type('#hi', '0.84')
  assert.ok(solved())
  assert.match($('#ask').textContent, /^1\.67 high: 2π · 3 · 1\.67 ≈ 10π/)
})
test('the captions say what the film shows, for the layers that are there', async () => {
  await show()
  // The question of 4.15 s is answered when both belts have landed
  assert.equal(caption({ ...s, t: 4.5 }), 'Which of the two has more skin?')
  assert.match(caption({ ...s, t: 7 }), /have the same skin/)
  assert.doesNotMatch(caption({ ...s, t: 6.5 }), /same/)
  assert.equal(caption({ ...s, t: 14.9 }).slice(0, 12), 'Center every')
  assert.match(caption({ ...s, t: 16 }), /A strip d from the tip is 2πd long/)
  // Before the film starts the words are about what is there
  assert.equal(caption(s), 'The zone and its belt on the can have the same area')
  assert.equal(caption({ ...s, zone: false }), 'A ball fits its can exactly')
  assert.equal(caption({ ...s, zone: false, can: false }), 'The skin of a ball')
  assert.equal(caption({ ...s, can: false }), 'The zone and its belt on the can have the same area')
  await show({ zone: false })
  assert.equal(words('#state'), 'A ball fits its can exactly')
})
test('the picture is described in words that fit the ball and the moment', async () => {
  await show()
  assert.equal(
    $('#graph')['aria-label'],
    'A ball of radius 2 in a glass can. Between two planes, a zone of the ball has the area 6π, about 18.85, which is 37.5 percent of its skin.',
  )
  choose('real 3')
  assert.match($('#graph')['aria-label'], /^A ball of radius 6371 km in a glass can\./)
  assert.match($('#graph')['aria-label'], /has the area about 2·10⁸ km², which is about 39\.8 percent/)
  // A question mark ends the sentence, a full stop after it would be a second mark
  await show()
  film(4.5 / end)
  assert.equal($('#graph')['aria-label'], 'The film Peel the ball. Which of the two has more skin?')
  film(6.5 / end)
  assert.match(
    $('#graph')['aria-label'],
    /^The film Peel the ball\. A belt on the can has the area 2πr · h = 2π\.$/,
  )
  // The two fields for the planes say what they are
  assert.equal($('#lo')['aria-label'], 'Height of the lower plane (from)')
  assert.equal($('#hi')['aria-label'], 'Height of the upper plane (to)')
})
test('the glass of the can is a little wider than the ball, so that the painter tints it everywhere', async () => {
  // The painter takes glass within 3/4 of a pixel of a solid for a part of it. A can of the radius of the ball
  // would lose its tint along the equator.
  for (const r of [0.5, 2, 6371])
    for (const t of [0, 1, 5.5, 8]) {
      await show({ r })
      film(t / end)
      const tubes = solids().filter((p) => p.kind === 'tube')
      assert.ok(tubes.length >= 1)
      for (const tube of tubes)
        assert.ok(tube.radius >= 1.01 * r && tube.radius <= 1.03 * r, `r = ${r}: ${tube.radius}`)
      assert.equal(tubes[0].radius, WALL * r)
    }
})
test('every handle is there for a large ball as well: the soccer ball, the Moon and the Earth', async () => {
  for (const [r, ball] of [
    [8, ''],
    [11, 'soccer'],
    [1737.4, 'moon'],
    [6371, 'earth'],
    [7000, ''],
  ]) {
    await show({ r, ball })
    for (const label of ['Radius r', 'Lower plane', 'Upper plane'])
      assert.ok(grip(label) && !grip(label).hidden, `r = ${r}: ${label}`)
  }
})
// Where on the paper the label and the figure of the finale are
const plane =
  (r) =>
  ([x, y]) =>
    stage.spot([x * r, y * r, -r])
test('the figure never runs out of the paper: the curling strips on a narrow tablet', async () => {
  for (const [width, height] of [
    [400, 900],
    [330, 800],
    [800, 520],
  ])
    for (const r of [2, 6371]) {
      await show({ r, ball: r === 2 ? '' : 'earth' })
      size(width, height)
      for (let t = 13.5; t <= end; t += 0.1) {
        film(t / end)
        const m = moment({ t }),
          place = plane(r),
          xs = F.triangles
            .flatMap((tri) =>
              Array.from({ length: F.STRIPS }, (_, j) =>
                F.strip(tri, j, { apart: m.apart, center: m.center, curl: tri.late ? m.curl[1] : m.curl[0] }),
              ),
            )
            .flatMap((points) => points.map((p) => place(p)[0]))
        assert.ok(
          Math.min(...xs) >= 8 && Math.max(...xs) <= paper.W - 8,
          `${width} px, t = ${t.toFixed(1)}: ${Math.min(...xs).toFixed(0)} to ${Math.max(...xs).toFixed(0)} of ${paper.W}`,
        )
      }
    }
})
test('the number of the height of the label has room: it stays left of its bracket', async () => {
  for (const width of [800, 390])
    for (const ball of ['plain 0', 'real 0', 'real 1', 'real 2', 'real 3', 'real 4']) {
      await show()
      size(width, 800)
      choose(ball)
      for (const t of [12.5, 12.8, 13.05]) {
        film(t / end)
        const r = s.r,
          chip = placed.findLast(({ text }) => text.startsWith('2r ')),
          // The label is 2πr long: its left end is where the world has its smallest x
          left = Math.min(...[-PI, PI].map((x) => stage.spot([x * r, 0, -r])[0])),
          wide = 8 * chip.text.length + 18,
          [from, to] = [chip.x - 9, chip.x - 9 + wide]
        assert.ok(from >= 8 - 1e-6, `${ball}, ${width} px at ${t} s: the chip starts at ${from}`)
        assert.ok(
          to <= left - 14 + 1e-6,
          `${ball}, ${width} px at ${t} s: the chip ends at ${to}, the bracket is at ${left - 14}`,
        )
      }
    }
})
test('the slip says S = 4 · πr² only when the discs are there, not when the triangles are cut', async () => {
  await show()
  for (const at of [13.6, 14.6, 16.5, 16.9]) {
    assert.match(said(at), /S = 2πr · 2r = 4πr² \|= 16π/, `${at} s`)
    assert.doesNotMatch(said(at), /S = 4 · πr²/, `${at} s`)
  }
  for (const at of [17.6, 18]) {
    assert.match(said(at), /S = 4 · πr² \|= 16π/, `${at} s`)
    assert.doesNotMatch(said(at), /2πr · 2r/, `${at} s`)
  }
})
