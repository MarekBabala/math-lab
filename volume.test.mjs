// The first part of the lesson Sphere, Volume, without a browser. A fake painter takes the place of Rust and
// keeps what it was asked to paint.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as S from './solids.mjs'
import * as B from './ball.mjs'
import { volume as bank } from './guesses.mjs'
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
  written,
  placed,
  rules,
} from './test-page.mjs'

const stage = await import('./stage.js'),
  { start, openVolume, drawVolume, scene, volumeCode } = await import('./volume.js'),
  { moment, plan, ladder, lasts, caption, look, reaches, lead } = await import('./slicing.js'),
  paper = await import('./paper.js')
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
const text = (what) => (words(what) ?? '').replace(/\s+/g, ' ')
// What the panel says, one piece after the other
const cells = () =>
  ['#box', '#measures']
    .flatMap((what) =>
      $(what)
        .innerHTML.replace(/<.*?>/g, '|')
        .split('|')
        .map((cell) => cell.trim()),
    )
    .filter(Boolean)
const facts = () => [text('#twice'), text('#aside'), text('#aside-value')]
const code = () => $('#snippet').innerHTML.replace(/<.*?>/g, '').replaceAll('&quot;', '"')
const pick = (i) => $('#chips').onclick({ target: { closest: () => ({ dataset: { i } }) } })
// The strings that the pen has written, since the last call
const drawn = () => written.splice(0)
// The film at a time in seconds
const at = (t) => film(t / lasts(s))

test('every moment of the film can be drawn, for every rule, number of coins and radius', async () => {
  for (const r of [0.5, 2, 4, 11, 6371])
    for (const rule of B.RULES)
      for (const n of [1, 2, 3, 8, 17, 64, 200])
        for (const layers of [{}, { cut: false, glass: false }]) {
          await show({ r, rule, n, ...layers })
          const where = [r, rule, n, JSON.stringify(layers)].join(' ')
          check(where)
          for (let i = 0; i <= 24; i++) {
            film(i / 24)
            check(`${where} at ${i}/24`)
          }
        }
  // The painter has had a table, the coins and the glass ball
  await show()
  const kinds = solids().map(({ kind }) => kind)
  assert.deepEqual([...new Set(kinds)], ['table', 'slice', 'ball'])
  assert.equal(kinds.filter((kind) => kind === 'slice').length, 8)
})
test('a phone has room for every moment as well, and the long slips break into two rows', async () => {
  for (const [r, ball] of [
    [2, ''],
    [11, 'soccer'],
    [1737.4, 'moon'],
  ]) {
    await show({ r, ball })
    size(390, 480)
    for (let i = 0; i <= 40; i++) {
      film(i / 40)
      check(`phone ${r} at ${i}/40`)
    }
  }
})
test('the layers decide what is painted: the glass ball, the cut, the knife', async () => {
  const kinds = () => solids().map(({ kind }) => kind)
  await show()
  assert.ok(kinds().includes('ball'))
  await show({ glass: false })
  assert.ok(!kinds().includes('ball'), 'glass is off, but the ball is painted')
  for (const t of [0.5, 3, 5, 9.5, 12, 14.5]) {
    s.t = t
    scene(s)
    assert.ok(
      !scene(s)
        .flat(Infinity)
        .some(({ kind }) => kind === 'ball'),
      'glass is off at ' + t,
    )
  }
  // Cut open: a quarter of every coin is missing, and none if the layer is off. The exact ball at the end is cut the same way.
  for (const cut of [true, false]) {
    await show({ cut })
    const [coin] = solids().filter(({ kind }) => kind === 'slice')
    near(coin.keep[1] - coin.keep[0], cut ? 1.5 * Math.PI : 2 * Math.PI)
    s.t = lasts(s)
    const [end] = scene(s)
      .flat(Infinity)
      .filter(({ kind }) => kind === 'slice')
    near(end.keep[1] - end.keep[0], cut ? 1.5 * Math.PI : 2 * Math.PI)
  }
})
test('the words under the table leave with the table, when the film looks at the strips from the front', async () => {
  await show()
  assert.ok(
    drawn().some((word) => /^1 square = 1/.test(word)),
    'no words at rest',
  )
  at(1.9)
  assert.ok(!drawn().some((word) => /^1 square/.test(word)), 'the words hang in the air')
  at(8)
  assert.ok(
    drawn().some((word) => /^1 square = 1/.test(word)),
    'no words with the coins',
  )
})
test('the eight numbers stand in one row on a laptop and in two rows on a phone, at a size that can be read', async () => {
  for (const [width, height, rows] of [
    [800, 520, 1],
    [390, 480, 2],
  ]) {
    await show()
    size(width, height)
    placed.splice(0)
    at(plan(8).weighs.at(-1).land + 0.05)
    const terms = placed.filter(({ text }) => /^\d+(\.\d+)?π$/.test(text))
    assert.equal(terms.length, 8, 'not all numbers are there')
    assert.equal(new Set(terms.map(({ y }) => Math.round(y))).size, rows, `${width}`)
    // 14 pixels or more, in the font that the pen has: "720 17px DM, ..."
    for (const { font } of terms) assert.ok(parseFloat(/(\d+(\.\d+)?)px/.exec(font)[1]) >= 14, font)
  }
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
})
test('in the film, the coins keep their volume while they spin, move apart and double', async () => {
  for (const rule of B.RULES)
    for (const n of [1, 3, 8]) {
      await show({ rule, n, cut: false })
      const m = Math.min(n, 8),
        p = plan(m, lead(s)),
        [from, to] = p.more,
        long = (to - from) / (ladder(m).length - 1)
      // Apart and together again: the sum of m coins
      for (const t of [5.1, 5.5, p.weighs[0].start + 0.2, p.add[0] + 0.2, p.add[1] + 0.1]) {
        s.t = t
        near(S.volume(scene(s).flat(Infinity)), B.coins(s.r, m, rule).sum.value, 1e-12)
      }
      // After every doubling, the sum of that many coins
      ladder(m)
        .slice(1)
        .forEach((count, j) => {
          s.t = from + (j + 1) * long
          near(S.volume(scene(s).flat(Infinity)), B.coins(s.r, count, rule).sum.value, 1e-12)
          near(moment(s).sum, count)
        })
      // Spinning fills the whole turn
      s.t = 2.3
      near(S.volume(scene(s).flat(Infinity)), 0, 1e-12)
      s.t = 5
      near(S.volume(scene(s).flat(Infinity)), B.coins(s.r, m, rule).sum.value, 1e-12)
      // At the end the coins are the ball
      s.t = lasts(s)
      near(S.volume(scene(s).flat(Infinity)), B.volume(s.r).value, 1e-12)
    }
})
test('the numbers on the slip are the volumes of the coins, and they add up to the sum', async () => {
  await show()
  const p = plan(8),
    { list, sum } = B.coins(2, 8, 'mid')
  at(p.weighs.at(-1).land + 0.05)
  const pen = drawn().join(' ')
  for (const coin of list) assert.ok(pen.includes(+coin.of.toFixed(3) + 'π'), String(coin.of))
  // The terms are rounded, so the slip says ≈, and the sum is written after they have left. The terms add up to
  // the sum that is written next (10.76 would be the sum of terms with two decimals).
  assert.match(pen, /V ≈/)
  // The pen has written the slip in more than one picture: the last eight numbers are the last picture.
  const shown = [...pen.matchAll(/(\d+\.\d+)π/g)].map(([, number]) => +number).slice(-8)
  assert.equal(shown.reduce((all, number) => all + number, 0).toFixed(2), '10.75')
  assert.deepEqual(
    list.map(({ of }) => Math.round(of * 32)),
    [15, 39, 55, 63, 63, 55, 39, 15],
  )
  at(p.total + 0.5)
  assert.match(drawn().join(''), /8 coins: V = 10\.75π ≈ 33\.77/)
  near(sum.of, 10.75)
  // Twice as many coins: the error is four times smaller
  const errors = [8, 16, 32, 64].map((n) => B.coins(2, n, 'mid').error)
  near(errors[0] / errors[1], 4, 1e-3)
  near(errors[1] / errors[2], 4, 1e-3)
  near(errors[2] / errors[3], 4, 1e-3)
  at(plan(8).integral + 1)
  assert.match(drawn().join(''), /\(4 − x²\) dx/)
  at(lasts(s))
  assert.match(drawn().join(''), /= 32π\/3 = 4\/3 πr³/)
})
test('the film and the text say where r² − x² comes from, and the text names what V is and what is not exact', async () => {
  await show()
  // The integrand of the slip is explained while it is written.
  at(plan(8).integral + 0.5)
  assert.match(text('#state'), /^R² = r² − x² by Pythagoras, so the sum is an integral$/)
  assert.match(drawn().join(''), /\(4 − x²\) dx/)
  const insight = $('#insight').innerHTML.replace(/<.*?>/g, '')
  assert.match(insight, /By the Pythagorean theorem, the round cut at x has the radius √\(r² − x²\)/)
  assert.match(insight, /Let V be the exact volume of the ball/)
  assert.match(insight, /\(topic 8\.9\)/)
  // Real balls are only about as big as the rules and the measurements say, and the text says so.
  for (const { source } of Object.values(B.balls)) if (source) assert.ok(insight.includes(source), source)
  assert.match(insight, /not exactly as big as the menu says/)
})
test('a very large number is a power of ten with two digits, in the panel and in the picture', async () => {
  // The Moon, with 64 coins: the error is 2.7 million cubic kilometers, not 2681625.44.
  await show({ r: 1737.4, ball: 'moon', n: 64 })
  pick(0)
  $('#rewind').onclick()
  assert.deepEqual(cells(), ['V₆₄ ≈', '2.2·10¹⁰ km³', 'Exact', '≈ 2.2·10¹⁰ km³', 'Error', '+2.7·10⁶ km³'])
  // A typed radius of 100 has a sum of 4 million, and a knife near the edge of a big ball a small cut.
  await show({ r: 100, n: 8 })
  assert.equal(cells()[1], '4.2·10⁶')
  await show({ r: 7000, knife: true, cutAt: 0.99 })
  assert.equal(facts()[2], 'area ≈ 3.1·10⁶')
  check('big numbers')
})
test('a cell of the panel stays readable for a real ball: the long exact form gives way to the rounded number', async () => {
  for (const ball of ['marble', 'tennis', 'soccer', 'earth', 'moon']) {
    await show({ r: B.balls[ball].r, ball })
    pick(0)
    $('#rewind').onclick()
    const [, , , exact] = cells()
    assert.ok(exact.length <= 14, `${ball}: ${exact}`)
  }
})
test('the last doubling stays on the slip long enough to be read', async () => {
  for (const n of [1, 2, 3, 8, 100]) {
    await show({ n })
    const p = plan(Math.min(n, 8)),
      count = ladder(Math.min(n, 8)).at(-1)
    // Half a second before the slip leaves, the coins have doubled to the last number, and the slip says so.
    at(p.integral - 0.25 - 0.5)
    assert.match(
      drawn().join(''),
      new RegExp(`${count} coins: V ≈ 33\\.5\\d · error \\+0\\.00\\d`),
      `n = ${n}`,
    )
  }
})
test('the calculation of the first coins comes out on a calculator, and says = only when it is exact', async () => {
  // The numbers in the pill: π · R² · thickness, and the result. Every rule, and every number of coins.
  const calculation = (rule, n, j) => {
    const p = plan(Math.min(n, 8), lead(s)),
      w = p.weighs[lead(s) + j]
    at(w.start + 0.5 * w.long)
    const pen = drawn(),
      [R, , thick, sign, result] = pen.slice(pen.indexOf('π · ') + 1)
    return { R: parseFloat(R), thick: parseFloat(thick), sign: sign.trim(), result, pen }
  }
  let off = 0,
    lines = 0
  for (const rule of B.RULES)
    for (const n of [2, 3, 4, 5, 6, 7, 8])
      for (const j of [0, 1]) {
        await show({ rule, n })
        // With the Left rule and 2 coins, only one coin is explained, and a coin without a radius is not.
        if (lead(s) + j >= n || !B.coins(2, n, rule).list[lead(s) + j].radius) continue
        const { R, thick, sign, result } = calculation(rule, n, j),
          decimals = /\.(\d+)/.exec(result)?.[1].length ?? 0,
          coin = B.coins(2, n, rule).list[lead(s) + j],
          // Nothing is rounded if the numbers on the slip are the numbers of the coin.
          exact = [R - coin.radius, thick - (coin.b - coin.a), parseFloat(result) - coin.of].every(
            (off) => Math.abs(off) < 1e-12,
          )
        // A calculator gives the result, or a result that is one digit away, if the number is at a rounding edge.
        assert.ok(
          Math.abs(R * R * thick - parseFloat(result)) < 1.01 * 10 ** -decimals,
          `${rule} ${n} coins, coin ${j + 1}: ${R}² · ${thick} is not ${result}`,
        )
        off += +(R * R * thick).toFixed(decimals) !== parseFloat(result)
        lines++
        assert.equal(sign, exact ? '=' : '≈', `${rule} ${n} ${j}`)
      }
  assert.ok(off <= 0.05 * lines, `${off} of ${lines} calculations do not come out on a calculator`)
  // A coin of the can is exact: π · 2² · 4 = 16π, and with the Left rule there is no coin to explain.
  await show({ n: 1 })
  const can = calculation('mid', 1, 0)
  assert.deepEqual([can.R, can.thick, can.sign, can.result], [2, 4, '=', '16π'])
})
test('with the Left rule the first coin has no radius, so the film explains the second one', async () => {
  await show({ rule: 'left' })
  const p = plan(8, lead(s))
  assert.equal(lead(s), 1)
  assert.ok(p.weighs[0].long < p.weighs[1].long)
  at(p.weighs[0].start + 0.5 * p.weighs[0].long)
  assert.doesNotMatch(
    drawn().join(' '),
    /thickness|radius|π · /,
    'the film explains a coin that does not exist',
  )
  at(p.weighs[1].start + 0.5 * p.weighs[1].long)
  assert.match(drawn().join(' '), /thickness 0\.5.*radius 1\.32/)
  assert.match(text('#state'), /A coin is π · R² · thickness/)
  // The same for the Right rule at its last coin: nothing to show, only the number flies.
  await show({ rule: 'right' })
  assert.equal(lead(s), 0)
  const last = plan(8).weighs.at(-1)
  at(last.start + 0.5 * last.long)
  assert.doesNotMatch(drawn().join(' '), /thickness|radius|π · /)
  // The sum of nothing is 0, and the caption does not say about 0.
  await show({ rule: 'left', n: 1 })
  const one = plan(1)
  at(one.total + 0.5)
  assert.match(drawn().join(''), /The coin: V = 0$|The coin: V = 0[^.π]/)
  assert.doesNotMatch(drawn().join(''), /0π/)
  at(one.total - 0.2)
  assert.equal(text('#state'), 'The coin hands its volume to the sum')
  s.t = one.total + 0.2
  assert.equal(caption(s, moment(s)), 'The coins add up to 0')
})
test('the film has the same length for every radius, and a short one for few coins', async () => {
  await show()
  near(lasts(s), 16.5, 0.01)
  for (const r of [0.5, 11, 6371]) {
    await show({ r })
    near(lasts(s), 16.5, 0.01)
  }
  // Few coins are counted faster, and many coins are counted as eight
  for (const [n, shorter] of [
    [1, true],
    [2, true],
    [8, false],
    [9, false],
    [200, false],
  ]) {
    await show({ n })
    assert.equal(lasts(s) < 16.5 - 0.01, shorter, String(n))
    near(moment({ ...s, t: 1 }).m, Math.min(n, 8))
  }
  // The coins that the film shows at its start are the ones that the visitor has, up to eight.
  await show({ n: 5 })
  s.t = 3
  assert.equal(
    scene(s)
      .flat(Infinity)
      .filter(({ kind }) => kind === 'slice').length,
    5,
  )
})
test('the page says what the book says, and nothing gives the answer away before a guess', async () => {
  await show()
  assert.deepEqual(cells(), ['V₈ ≈', '33.77', 'Exact', '?', 'Error', '?'])
  assert.deepEqual(facts(), ['error ÷ 4', 'The can around the ball', 'ball ÷ can = ?'])
  assert.equal(text('#state'), 'Midpoint sum is too high: the area of a cut bends down')
  // A guess shows the numbers, a right one or a wrong one. The film that explains it can be wound back.
  pick(0)
  $('#rewind').onclick()
  assert.deepEqual(cells(), ['V₈ ≈', '33.77', 'Exact', '32π/3 ≈ 33.51', 'Error', '+0.26'])
  // The share of the can is the answer to the next question: it waits until the can is there (n = 1, Midpoint).
  assert.equal(facts()[2], 'ball ÷ can = ?')
  type('#n-text', '1')
  assert.equal(facts()[2], 'ball ÷ can = 2/3')
  type('#n-text', '8')
  assert.equal(facts()[2], 'ball ÷ can = 2/3', 'it is forgotten')
  for (const [rule, n, box, error] of [
    ['left', 8, ['V₈ ≈', '32.99'], '−0.52'],
    ['right', 8, ['V₈ ≈', '32.99'], '−0.52'],
    ['mid', 1, ['V₁ ≈', '50.27'], '+16.76'],
    ['left', 1, ['V₁ =', '0'], '−33.51'],
    ['mid', 16, ['V₁₆ ≈', '33.58'], '+0.065'],
    ['mid', 64, ['V₆₄ ≈', '33.51'], '+0.0041'],
  ]) {
    await show({ rule, n })
    pick(0)
    $('#rewind').onclick()
    assert.deepEqual(cells().slice(0, 2), box, `${rule} ${n}`)
    assert.equal(cells()[5], error, `${rule} ${n}`)
    assert.equal(facts()[0], 'error ÷ 4', `${rule} ${n}`)
  }
  for (const rule of ['left', 'right']) {
    await show({ rule })
    assert.equal(text('#state'), `${rule === 'left' ? 'Left' : 'Right'} sum is too low`)
  }
  // Only the Midpoint rule has a reason, and the can is not shown for Left with n = 1.
  await show({ rule: 'left', n: 1 })
  assert.equal(facts()[2], 'ball ÷ can = ?')
  // A radius that is not a short decimal has no fraction of π.
  await show({ r: 2.88 })
  pick(0)
  $('#rewind').onclick()
  assert.equal(cells()[3], '≈ 100.06')
  // The three rules are buttons
  assert.deepEqual(
    [...$('#tools').innerHTML.matchAll(/data-rule="(\w+)"/g)].map(([, rule]) => rule),
    B.RULES,
  )
  assert.deepEqual(
    [...$('#tools').innerHTML.matchAll(/id="(\w+)" type="checkbox"/g)].map(([, id]) => id),
    ['cut', 'glass', 'knife'],
  )
})
test('the film shows the exact volume and the error when it has them, and not before', async () => {
  await show()
  const p = plan(8)
  for (const [t, known, open] of [
    [1, false, false],
    [p.weighs[0].start + 0.2, false, false],
    [p.total - 0.1, false, false],
    [p.total + 0.2, true, false],
    [p.more[0] + 0.1, true, true],
  ]) {
    at(t)
    assert.equal(cells()[1] !== '?', known, `V at ${t}`)
    assert.equal(cells()[3] !== '?', open, `exact at ${t}`)
  }
  // The film counts 8, 16, 32 and 64 coins, and the dial for n follows it.
  const dial = $('#n-text')
  for (const [share, count] of [
    [0.55, 8],
    [0.8, 16],
    [0.88, 64],
  ]) {
    film(share)
    assert.ok([8, 16, 32, 64].includes(+dial.value), `${share}: ${dial.value}`)
    near(+dial.value, moment(s).sum)
    assert.ok(moment(s).sum >= (share > 0.7 ? count / 2 : 8))
  }
  film(1)
  assert.equal(+dial.value, 64)
  assert.deepEqual(cells().slice(0, 2), ['V₆₄ ≈', '33.51'])
})
test('a real ball has units, and a plain radius has none', async () => {
  await show({ r: 11, ball: 'soccer' })
  pick(0)
  $('#rewind').onclick()
  // The exact volume is short in a cell of the panel, and the name says that the radius is about 11 cm.
  assert.deepEqual(cells(), ['V₈ ≈', '5618.84 cm³', 'Exact', '≈ 5575.28 cm³', 'Error', '+43.56 cm³'])
  assert.equal(text('#name'), 'Soccer ball r ≈ 11 cm')
  at(plan(8).total + 0.5)
  assert.match(drawn().join(''), /8 coins: V = 57233π\/32 ≈ 5618\.84 cm³/)
  await show({ r: 6371, ball: 'earth' })
  pick(0)
  $('#rewind').onclick()
  assert.equal(cells()[1], '1.1·10¹² km³')
  check('the Earth')
  await show({ r: 2, ball: '' })
  assert.doesNotMatch(words('#box') + words('#measures'), /cm|km/)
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
  // A ball that has been made smaller is no longer the real one.
  await show({ r: 9, ball: 'soccer' })
  assert.equal(text('#name'), 'Radius 9 cm')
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
test('the knife cuts a round face with the radius √(r² − c²), and it can be typed and dragged', async () => {
  await show()
  assert.ok(!solids().some(({ kind }) => kind === 'pane'))
  // Turning the knife on is not the answer to the question about the radius 1.6.
  $('#knife').onchange({ target: { checked: true } })
  assert.equal(s.knife, true)
  const pane = solids().find(({ kind }) => kind === 'pane')
  near(pane.center[0], 1)
  assert.deepEqual(facts().slice(1), ['Cut at x =', 'area 3π ≈ 9.42'])
  assert.equal(solved(), false)
  // The field is typed: x = 1.2 has the round face with the radius 1.6, a right triangle with 1.2, 1.6 and 2.
  type('#cutx', '1.2')
  near(s.cutAt, 0.6)
  assert.equal(facts()[2], 'area 2.56π ≈ 8.04')
  near(B.cut(2, 1.2).radius, 1.6)
  type('#cutx', '2.5')
  near(s.cutAt, 0.6)
  assert.equal($('#cutx')['aria-invalid'], true)
  // The knife goes along with the radius, and there is a handle for it with arrow keys.
  type('#r-text', '3')
  near(solids().find(({ kind }) => kind === 'pane').center[0], 1.8)
  const blade = handles.find((b) => b['aria-label'] === 'Knife')
  assert.ok(blade)
  press(blade, 'ArrowLeft')
  near(s.cutAt * s.r, 1.7)
  press(blade, 'ArrowRight')
  press(blade, 'ArrowRight')
  near(s.cutAt * s.r, 1.9)
  // With the real soccer ball, the knife is in centimeters.
  await show({ r: 11, ball: 'soccer', knife: true })
  assert.match(facts()[2], /^area ≈ [\d.]+ cm²$/)
  // The film puts the knife away.
  film(0.3)
  assert.ok(!solids().some(({ kind }) => kind === 'pane'))
  check('knife')
})
test('every question can be solved, and none is solved before', async () => {
  // The first one has four answers to choose from, and one is right.
  await show()
  assert.match($('#ask').textContent, /volume of a ball with radius r/)
  assert.equal($('#chips').hidden, false)
  assert.equal(bank.first.filter(([, , right]) => right).length, 1)
  for (const list of [bank.first, bank.liters]) {
    assert.equal(list.filter(([, , right]) => right).length, 1)
    for (const [label, why] of list) assert.ok(why.length <= 111 && label, why)
  }
  assert.deepEqual(
    [...$('#chips').innerHTML.matchAll(/data-i="\d">(.*?)</g)].map(([, label]) => label),
    ['πr³', '4πr²', '4/3 πr³', '4πr³'],
  )
  assert.ok(!solved())
  pick(0)
  assert.ok(!solved())
  assert.match(text('#ask'), /can as wide as the ball, but only half as high/)
  pick(2)
  assert.ok(solved())
  assert.match(text('#ask'), /1\/3/)
  $('#show-me').onclick()
  // Then the others, one after the other.
  const seen = new Set()
  for (const [changes, wanted] of [
    [{}, /Use Midpoint and set n to 1/],
    [{ n: 1 }, /Make the Left sum less than 1 %/],
    [{ n: 1, rule: 'left' }, /rule gives a sum that is too high/],
  ]) {
    await show(changes)
    pick(2)
    for (let i = 0; i < 8 && !wanted.test($('#ask').textContent); i++) $('#another').onclick?.()
    assert.match($('#ask').textContent, wanted)
    seen.add(wanted.source)
  }
  // Every one of them is solved by `Show me`, and none is solved at the start.
  for (const [changes, wanted, after, reply] of [
    [{}, /set n to 1/, { n: 1, rule: 'mid' }, /Exactly 2\/3/],
    [
      {},
      /Left sum less than 1 %/,
      { n: 11, rule: 'left' },
      /sum of n coins is V · \(1 − 1\/n²\), where V is the volume of the ball/,
    ],
    [{ rule: 'right' }, /rule gives a sum that is too high/, { rule: 'mid' }, /^Midpoint\./],
    [{}, /Turn on the knife/, { knife: true, cutAt: 0.6 }, /a right triangle with the sides/],
    [{}, /radius so that the ball holds 100 cubic units/, { r: 2.88 }, /For exactly 100, r ≈ 2\.8794\./],
  ])
    for (const r of [0.5, 2, 11]) {
      await show({ ...changes, r, ball: '' })
      pick(2)
      for (let i = 0; i < 12 && !wanted.test($('#ask').textContent); i++) $('#another').onclick()
      assert.match($('#ask').textContent, wanted, `${wanted} ${r}`)
      assert.ok(!solved(), `${wanted} ${r}: solved before`)
      $('#show-me').onclick()
      assert.ok(solved(), `${wanted} ${r}: cannot be solved`)
      assert.match(text('#ask'), reply, `${wanted} ${r}`)
      for (const [key, value] of Object.entries(after))
        if (typeof value === 'number') near(s[key], value, 1e-9)
        else assert.equal(s[key], value, key)
      check('solved')
    }
  // With the Left rule, one coin is an empty ball, and the question says which rule it needs.
  await show({ rule: 'left' })
  pick(2)
  for (let i = 0; i < 12 && !/set n to 1/.test($('#ask').textContent); i++) $('#another').onclick()
  type('#n-text', '1')
  assert.ok(!solved(), 'the empty ball is not the can')
  rules()
    .find((b) => b.dataset.rule === 'mid')
    .onclick()
  assert.ok(solved())
  // 10 coins are off by exactly 1 %, which is not less.
  await show({ rule: 'left', n: 10 })
  pick(2)
  for (let i = 0; i < 12 && !/Left sum/.test($('#ask').textContent); i++) $('#another').onclick()
  assert.ok(!solved())
  type('#n-text', '11')
  assert.ok(solved())
  // The soccer ball has its own question, with liters.
  await show({ r: 11, ball: 'soccer' })
  pick(2)
  for (let i = 0; i < 12 && !/liters of air/.test($('#ask').textContent); i++) $('#another').onclick()
  assert.match($('#ask').textContent, /liters of air are in a soccer ball/)
  assert.deepEqual(
    [...$('#chips').innerHTML.matchAll(/data-i="\d">(.*?)</g)].map(([, label]) => label),
    ['0.56 L', '5.6 L', '56 L', '560 L'],
  )
  pick(1)
  assert.ok(solved())
})
test('with the knife in the middle, its handle does not lie on the handle of r, and r keeps to the side away from the knife', async () => {
  // A handle is placed with `translate: calc(Xpx - 50%) calc(Ypx - 50%)`.
  const where = (label) => {
    const [, x, y] = /calc\((-?[\d.]+)px - 50%\) calc\((-?[\d.]+)px - 50%\)/.exec(
      handles.find((b) => b['aria-label'] === label).style.translate,
    )
    return [+x, +y]
  }
  for (const cutAt of [-0.5, -0.05, 0, 0.05, 0.5, 1]) {
    await show({ knife: true, cutAt })
    const [radius, knife] = ['Radius r', 'Knife'].map(where)
    // Every handle has a field of 48 pixels that feels the hand: they must not share one.
    assert.ok(Math.hypot(radius[0] - knife[0], radius[1] - knife[1]) >= 48, `knife at ${cutAt}`)
    drawn()
    drawVolume(s)
    const tag = placed.filter(({ text }) => text === 'r = 2').at(-1),
      spoke = stage.spot([0, 1, 0])[0]
    assert.ok(tag, `no r at ${cutAt}`)
    assert.equal(tag.x < spoke, cutAt >= 0, `the number of r is on the wrong side for a knife at ${cutAt}`)
  }
  // Without the knife, r stays where it was, to the right of its spoke.
  await show()
  drawVolume(s)
  assert.ok(placed.filter(({ text }) => text === 'r = 2').at(-1).x > stage.spot([0, 1, 0])[0])
})
test('the knife question can be solved with the handle, for every ball, and it says the unit', async () => {
  for (const [r, ball] of [
    ...Array.from({ length: 36 }, (_, i) => [+(0.5 + i / 10).toFixed(1), '']),
    ...Object.entries(B.balls).map(([ball, { r }]) => [r, ball]),
  ]) {
    await show({ r, ball, knife: true })
    pick(2)
    for (let i = 0; i < 12 && !/Turn on the knife/.test($('#ask').textContent); i++) $('#another').onclick()
    assert.match($('#ask').textContent, /radius [\d.]+( cm| km)?\.$/)
    assert.equal(/ cm\.| km\./.test($('#ask').textContent), !!ball, ball)
    const blade = handles.find((b) => b['aria-label'] === 'Knife')
    // The handle goes in its steps from the middle to the right end, and then to the left end.
    for (const [key, end] of [
      ['ArrowRight', (cutAt) => cutAt >= 1],
      ['ArrowLeft', (cutAt) => cutAt <= -1],
    ])
      for (let i = 0; i < 400 && !solved() && !end(s.cutAt); i++) press(blade, key)
    assert.ok(solved(), `no step of the handle has the radius 0.8 r, r = ${r} ${ball}`)
  }
})
test('the program has the numbers that are open, and the numbers that the page shows', async () => {
  for (const [changes, wanted] of [
    [{}, [/^r = sp\.Rational\("2"\) /m, /^n = 8 /m, /^shift = sp\.Rational\(1, 2\)$/m]],
    [{ rule: 'left', n: 11 }, [/^n = 11 /m, /^shift = 0$/m]],
    [{ rule: 'right', r: 3.35, ball: 'tennis' }, [/^r = sp\.Rational\("3\.35"\) /m, /^shift = 1$/m]],
  ]) {
    await show(changes)
    for (const line of wanted) assert.match(code(), line)
    assert.match(code(), /^import sympy as sp/)
    assert.match(code(), /sp\.integrate\(area, \(x, -r, r\)\)/)
    assert.doesNotMatch(code(), /round cut at x =/)
    assert.equal(code(), volumeCode(s))
  }
})
test('with the knife on, the program cuts the ball as well', async () => {
  await show({ knife: true, cutAt: 0.6 })
  assert.match(code(), /^c = sp\.Rational\("1\.2"\)$/m)
  assert.match(code(), /sp\.sqrt\(r\*\*2 - c\*\*2\)/)
  assert.match(code(), /twice as many coins|Twice as many coins/)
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
  const end = lasts(s)
  $('#play').onclick()
  wait(400)
  assert.ok(s.t > 0.3 && s.t < 0.5, 'it has not started')
  wait(end * 1000 + 500)
  assert.equal($('#play span').textContent, 'Play again')
  assert.equal(s.t, end)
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
  wait(end * 1000)
  assert.equal(s.t, end)
  assert.equal(frames.size, 0, 'it does not come to rest')
  calm.matches = true
})
test('with reduced motion the film jumps to its last picture, and every caption is short', async () => {
  calm.matches = true
  await show()
  $('#play').onclick()
  assert.equal(s.t, lasts(s))
  assert.match(text('#state'), /1\/3 comes from the integral of x²/)
  const captions = new Set()
  for (const n of [1, 3, 8])
    for (let i = 0; i <= 60; i++) {
      await show({ n })
      const t = (i / 60) * lasts(s)
      s.t = t
      captions.add(caption(s, moment(s)))
    }
  for (const words of captions) assert.ok(words.length <= 60, words)
  assert.ok(captions.size >= 7)
})
test('turned to any side, the coins that are apart stay on the paper', async () => {
  for (const yaw of [0, 45, 90, 135, 180, 225, 270, -100])
    for (const t of [4.7, 6.2, 8, 10]) {
      await show({ yaw })
      s.t = t
      const mo = moment(s),
        film = look(s, mo),
        camera = stage.view(s, film),
        ends = [-1, 1].map((side) => S.project(camera, [side * reaches(s, mo), 0, 0]).x)
      assert.ok(film.scale > 0, `no picture at yaw ${yaw}, ${t} s: the scale is ${film.scale}`)
      for (const x of ends) assert.ok(x >= 8 && x <= paper.W - 8, `yaw ${yaw}, ${t} s: an end is at ${x}`)
    }
})
test('the calculation of a coin stays on the paper and above the caption, however the view is turned', async () => {
  for (const yaw of [0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330])
    for (const [width, height] of [
      [800, 520],
      [390, 480],
    ]) {
      await show({ yaw })
      size(width, height)
      s.t = 6.2
      drawn()
      placed.splice(0)
      drawVolume(s)
      const pill = placed.find(({ text }) => text === 'π · ')
      assert.ok(pill, `no calculation at yaw ${yaw}`)
      assert.ok(pill.y <= paper.H - paper.margins.bottom - 18, `yaw ${yaw}: the calculation is at ${pill.y}`)
      // The round turn button is in the corner at the right: the slip stops in front of it. The pen has 8 px a letter.
      const row = placed.filter(({ y }) => y === pill.y),
        end = Math.max(...row.map(({ x, text }) => x + 8 * text.length))
      assert.ok(end <= paper.W - 60, `yaw ${yaw}: the calculation reaches ${end} of ${paper.W}`)
    }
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
    for (let i = 0; i <= 8; i++) {
      film(i / 8)
      check(`yaw ${yaw}, pitch ${pitch} at ${i}/8`)
    }
  }
})
test('the words for people who cannot see the picture follow the numbers', async () => {
  const said = () => $('#graph')['aria-label']
  await show({ n: 16, r: 3 })
  // The exact volume stays secret, as it does in the panel, until somebody has guessed.
  assert.equal(said(), 'A ball of radius 3 made of 16 coins. The coins add up to about 113.32.')
  pick(0)
  $('#rewind').onclick()
  assert.equal(
    said(),
    'A ball of radius 3 made of 16 coins. The coins add up to about 113.32. The exact volume is about 113.1.',
  )
  at(1)
  assert.equal(said(), 'A ball of radius 3 made of 8 coins. The film is counting the coins.')
  at(plan(8).total + 0.5)
  assert.match(said(), /made of 8 coins\. The coins add up to about 113\.98\.( The exact|$)/)
  at(lasts(s))
  assert.match(
    said(),
    /made of 64 coins\. The coins add up to about 113\.1\d\. The exact volume is about 113\.1\./,
  )
  // One coin, a real ball with units, and a sum that is exactly nothing
  await show({ n: 1, r: 11, ball: 'soccer' })
  assert.equal(said(), 'A ball of radius 11 cm made of 1 coin. The coins add up to about 8362.92 cm³.')
  await show({ n: 1, rule: 'left' })
  assert.equal(said(), 'A ball of radius 2 made of 1 coin. The coins add up to 0.')
  assert.equal($('#state').innerHTML.length > 0, true)
  const knife = handles.find((b) => b['aria-label'] === 'Knife')
  assert.ok(knife)
  // Every handle is a real button with a name.
  for (const b of handles) assert.ok(b['aria-label'] || b.className === 'turn', b.className)
  assert.ok(placed.length > 0)
})
