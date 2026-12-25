// Circle, second part, 2πr, without a browser
import { test } from 'node:test'
import assert from 'node:assert/strict'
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
  size,
  placed,
} from './test-page.mjs'

const { start } = await import('./pie.js'),
  { start: own, openAround, drawAround, aroundCode } = await import('./around.js'),
  A = await import('./around.mjs'),
  Rope = await import('./rope.mjs'),
  Page = await import('./rope.js'),
  { rounds } = await import('./rounds.mjs'),
  { around: bank } = await import('./guesses.mjs')
lesson({ ...start, ...own }, { around: [openAround, drawAround] })
const { PI, abs, hypot, sin, cos } = Math,
  { TAU } = A,
  show = (changes = {}) => open('around', { own: true, ...changes }),
  fresh = { turns: 0, laid: 0, said: 0, scale: 1, aim: 2 },
  at = (t, more = {}) => ({ ...own, ...fresh, ...more, t }),
  examples = [
    ...[0, 1, 2].map((i) => `plain ${i}`),
    ...Object.keys(rounds).map((_, i) => `real ${i}`),
    ...[0, 1, 2].map((i) => `rope ${i}`),
  ],
  chips = () => [...$('#chips').innerHTML.matchAll(/data-i="\d">(.*?)</g)].map(([, label]) => label),
  pick = (i) => $('#chips').onclick({ target: { closest: () => ({ dataset: { i } }) } }),
  near = (a, b, words, least = 1e-9) => assert.ok(abs(a - b) <= least, `${words}: ${a} and ${b}`)

test('every moment of every film can be drawn, for every example and many numbers', () => {
  const states = [
    ...[0.5, 1, 2.5, 5, 60].map((r) => ({ r })),
    { r: 1, aim: 3 },
    { r: 1, aim: 4 },
    { r: 1, aim: 1.25 },
    // What a hand leaves behind: half a turn, a ruler that is longer than the rim, an enlarged picture
    { turns: 0.5, laid: TAU, said: 1, scale: 2.5, aim: 2.5 },
    { turns: 0.02, laid: TAU, said: 1 },
    { rope: true, more: 0.1 },
    { rope: true, more: 10 },
    { rope: true, more: 1, unrolled: 1, joined: 0.5 },
  ]
  for (const changes of states)
    for (const wide of [800, 390]) {
      const where = `${JSON.stringify(changes)} ${wide}`
      show(changes)
      size(wide, 520)
      check(where)
      for (let i = 0; i <= 24; i++) {
        film(i / 24)
        check(`${where} at ${i}/24`)
      }
    }
  for (const name of examples) {
    show()
    choose(name)
    check(name)
    for (let i = 0; i <= 12; i++) {
      film(i / 12)
      check(`${name} at ${i}/12`)
    }
  }
})

test('the wheel rolls without slipping, and its radii are as long as the radius', () => {
  for (const turns of [0, 0.1, 0.25, 0.5, 0.9, 1]) {
    const c = TAU * turns,
      { wheel, mark, c: rim } = A.picture({ ...fresh, turns }, 1)
    near(wheel[0], c, 'the wheel stands where it has rolled')
    near(hypot(mark[0] - wheel[0], mark[1] - wheel[1]), 1, 'the mark is on the rim')
    near(rim, c, 'the rim on the line is as long as the way that the wheel went')
    assert.ok(mark[1] > -1e-12, 'the mark never goes through the line')
  }
  // After one turn the mark is on the line again, at the end of the rim
  const end = A.picture({ ...fresh, turns: 1 }, 1)
  near(end.mark[0], TAU, 'one turn')
  near(end.mark[1], 0, 'one turn')
  // Every radius keeps its length while it falls and slides, and together they lie along the rim
  for (const turns of [0.3, 0.7, 1])
    for (let i = 0; i <= 200; i++) {
      const laid = (TAU * i) / 200,
        bars = A.picture({ ...fresh, turns, laid, said: 1 }, 1).bars
      for (const { a, b } of bars)
        near(hypot(b[0] - a[0], b[1] - a[1]), 1, `a radius at ${turns} and ${laid}`)
      const m = Math.min(laid, TAU * turns)
      // The radii before the last one have landed, and the last one is as far as the ruler has come.
      const lying = bars.filter(({ p }) => p === 1)
      assert.ok(lying.length >= bars.length - 1)
      near(
        lying.reduce((all, { room }) => all + room, 0) +
          (lying.length < bars.length ? bars.at(-1).p * bars.at(-1).room : 0),
        m,
        `the radii cover ${m}`,
        1e-9,
      )
    }
  // At the end of the film: 6 radii and 0.283 more, as the page says
  const ends = A.picture({ ...fresh, turns: 1, laid: TAU, said: 1 }, 1).bars
  assert.equal(ends.length, 7)
  assert.deepEqual(
    ends.map(({ room }) => room),
    [1, 1, 1, 1, 1, 1, TAU - 6],
  )
  assert.equal(String(+(TAU - 6).toFixed(3)), '0.283')
  ends.forEach(({ a, b, j, solid }) => {
    near(a[0], j - 1, 'the ruler has no gaps')
    near(b[0], j, 'the ruler has no gaps')
    near(solid, j < 7 ? 1 : TAU - 6, 'only a part of the last radius lies along the rim')
  })
})

test('enlarged, everything is longer by the same factor, and the same number of radii fit', () => {
  for (const f of [1, 1.5, 2, 3, 4])
    for (const turns of [0.4, 1]) {
      const state = { ...fresh, turns, laid: TAU, said: 1 },
        small = A.picture(state, 1),
        large = A.picture(state, f)
      near(large.c, f * small.c, `C at ${f}`)
      near(large.wheel[1], f, 'the radius')
      for (const key of ['wheel', 'mark'])
        small[key].forEach((v, i) => near(large[key][i], f * v, `${key} at ${f}`))
      assert.equal(large.bars.length, small.bars.length, 'the number of radii stays the same')
      large.bars.forEach((bar, k) => {
        near(hypot(bar.b[0] - bar.a[0], bar.b[1] - bar.a[1]), f, 'a radius')
        near(bar.room, small.bars[k].room, 'the part of the last radius')
      })
      // The way around, divided by the radius, is 2π for every size.
      near(large.c / large.wheel[1], TAU * turns, `C ÷ r at ${f}`)
    }
  // The paper always has room for the whole picture
  for (const f of [1, 2, 4]) {
    const { x, y } = A.frame(f),
      { c, wheel } = A.picture({ ...fresh, turns: 1, laid: TAU, said: 1 }, f)
    assert.ok(x[0] <= 0 && x[1] >= wheel[0] + f, `${f}: the wheel fits on the right`)
    assert.ok(y[1] >= 2 * f && y[0] <= (A.rows.sum - 0.2) * f, `${f}: the sum fits below`)
    assert.ok(c <= x[1])
  }
  assert.ok(A.frame(2, 0).x[0] <= -2 - 1.2 + 1, 'a large wheel at the start has room on the left')
})

test('nothing jumps between two moments of the film, and nothing is there before its time', () => {
  const dt = 0.01
  for (const aim of [1.5, 2, 3, 4]) {
    // Everything that can be seen, with how much of it is seen: the numbers of the radii only count while they are there.
    const spots = (t) => {
      const L = A.look({ ...at(t), aim }),
        p = A.picture(L, L.scale)
      return [
        [p.wheel, 1],
        [p.mark, 1],
        [[L.said, 0], 1],
        ...p.bars.flatMap(({ a, b, count, alpha }) => [
          [a, 1],
          [b, 1],
          [count, alpha],
        ]),
      ]
    }
    let before = spots(dt)
    for (let t = 2 * dt; t <= A.when.end; t += dt) {
      const now = spots(t)
      for (let i = 0; i < Math.min(now.length, before.length); i++) {
        const [[x, y], alpha] = now[i],
          [[u, v], was] = before[i]
        if (alpha > 0.01 && was > 0.01)
          assert.ok(hypot(x - u, y - v) < 0.09, `aim ${aim}: something jumps at ${t.toFixed(2)} s`)
        assert.ok(abs(alpha - was) < 0.1, `aim ${aim}: something flashes at ${t.toFixed(2)} s`)
      }
      // A new radius comes in exactly on top of the last one.
      if (now.length > before.length)
        assert.ok(
          hypot(now.at(-3)[0][0] - before.at(-3)[0][0], now.at(-3)[0][1] - before.at(-3)[0][1]) < 0.1,
          'a new radius',
        )
      before = now
    }
    // One thing after the other: the ruler waits for the rim, the sum for the ruler, the enlargement for the sum.
    for (let t = 0; t <= A.when.end; t += 0.05) {
      const { turns, laid, said, scale } = A.look({ ...at(t), aim })
      if (laid) assert.ok(turns > 0.999, `${t}: the radii are laid on a rim that is not there`)
      if (said) assert.ok(laid > TAU - 1e-6, `${t}: the sum comes before the ruler is done`)
      if (scale > 1) assert.ok(said > 0.999, `${t}: the picture grows before the sum is written`)
    }
    const last = A.look({ ...at(A.when.end), aim })
    assert.deepEqual([last.turns, last.said, last.scale], [1, 1, aim])
    near(last.laid, TAU, 'the ruler')
  }
  // Every stop is a moment of rest
  for (const stop of A.stops) {
    const [a, b] = [stop - 0.01, stop + 0.01].map((t) => A.look(at(t)))
    for (const key of ['turns', 'laid', 'said', 'scale'])
      assert.ok(abs(a[key] - b[key]) < 1e-3, `${key} moves at ${stop}`)
  }
  assert.equal(A.stops.at(-1), A.when.end)
  // A hand takes over in the middle of the film, and the picture stays as it is.
  for (const t of [1, 3, 5.2, 6.1, 8, 10.5, 12, 14, 16]) {
    show()
    film(t / A.when.end)
    const here = A.look(s)
    type('#r-text', '2')
    assert.equal(s.t, 0)
    for (const key of ['turns', 'laid', 'said', 'scale']) near(s[key], here[key], `${key} at ${t}`, 1e-9)
  }
  // The film starts from what the visitor has made, and comes back to the beginning.
  const made = { turns: 0.5, laid: TAU, said: 1, scale: 3, aim: 3 }
  near(
    A.look({ ...own, ...made, t: 1e-9 }).scale,
    3,
    'the start of the film is the picture that was there',
    1e-6,
  )
  assert.deepEqual(A.look({ ...own, ...made, t: 0.6 }).turns > 0, true)
  assert.ok(A.look({ ...own, ...made, t: A.when.blend + 0.01 }).laid < 1e-9, 'the beginning is clean')
})

test('the picture grows on the paper: the paper zooms out first, and then keeps still', () => {
  const [z0, z1] = A.when.zoom,
    [g0, g1] = A.when.grow
  // The width of the wheel as a share of the width of the paper: what a pupil sees growing
  const share = (L) => A.picture(L, L.scale).wheel[1] / A.frame(L.cam, L.turns).x.reduce((a, b) => b - a)
  for (const aim of [1.5, 2, 3, 4]) {
    const look = (t) => A.look({ ...at(t), aim })
    // The sum is written before the paper moves, and the picture does not change while the paper zooms out.
    assert.ok(z0 >= A.when.said[1] && z1 <= g0)
    for (let t = z0; t <= z1; t += 0.02) {
      const L = look(t)
      assert.deepEqual([L.scale, L.said, L.turns], [1, 1, 1], `${aim}: the picture is still at ${t}`)
      assert.ok(L.cam >= look(t - 0.02).cam - 1e-12, `${aim}: the paper only zooms out`)
    }
    // The paper keeps still while the picture grows
    for (let t = z1; t <= A.when.end; t += 0.05) near(look(t).cam, aim, `${aim}: the paper at ${t}`)
    let before = share(look(g0))
    for (let t = g0 + 0.05; t <= g1; t += 0.05) {
      const now = share(look(t))
      assert.ok(now >= before - 1e-12, `${aim}: the wheel shrinks at ${t}`)
      before = now
    }
    // The wheel grows by the whole enlargement, out of the start of the line
    near(share(look(g1)) / share(look(g0)), aim, `${aim}: how much the wheel grows`)
    near(A.picture(look(g0), look(g0).scale).wheel[1], 1, 'the wheel starts as large as the small one')
    // At the end, the paper is full again: the large wheel is as large on the paper as the small one was
    assert.ok(share(look(A.when.end)) > 0.85 * share(A.look({ ...at(0.01), t: 0 })), `${aim}: the end`)
  }
  // The film ends where a hand takes over, with the same paper
  show({ aim: 3 })
  film(1)
  near(A.look(s).cam, 3, 'the paper of the hand is the paper of the film')
  // The paper of a hand fits the picture, whatever the size
  for (const f of [1, 1.5, 2.5, 4]) near(A.look({ ...own, ...fresh, scale: f }).cam, f, 'a hand')
  // Everything is on the paper at every moment, and nothing is cut off at the end
  for (const aim of [2, 4])
    for (let t = 0; t <= A.when.end; t += 0.1) {
      const L = A.look({ ...at(t), aim }),
        { x, y } = A.frame(L.cam, L.turns),
        { wheel, bars, c } = A.picture(L, L.scale)
      assert.ok(
        wheel[0] + L.scale <= x[1] + 1e-9 && wheel[0] - L.scale >= x[0] - 1e-9,
        `${aim} at ${t}: the wheel`,
      )
      assert.ok(
        wheel[1] + L.scale <= y[1] + 1e-9 && c <= x[1] && bars.every(({ b }) => b[0] <= x[1]),
        `${aim}: ${t}`,
      )
    }
})

test('no letters lie on other letters at any moment of the film, however far the paper zooms out', () => {
  // The letters keep their size, so a small picture has to leave them out. The pen of the test measures 8 per letter,
  // and the digits of the text are about 11 high.
  const boxes = () =>
    placed.map(({ text, x, y, align }) => {
      const w = 8 * text.length
      return { text, x0: align === 'left' ? x : align === 'right' ? x - w : x - w / 2, w, y }
    })
  let drawn = 0
  for (const wide of [800, 390])
    for (const aim of [2, 3, 4]) {
      show({ aim })
      size(wide, 520)
      for (let t = 0; t <= A.when.end; t += 0.1) {
        placed.length = 0
        film(t / A.when.end)
        const list = boxes()
        drawn += list.length
        for (const a of list)
          for (const b of list)
            if (a !== b && a.text < b.text)
              assert.ok(
                a.x0 + a.w <= b.x0 || b.x0 + b.w <= a.x0 || Math.abs(a.y - b.y) >= 11,
                `${wide} wide, aim ${aim}, ${t.toFixed(1)} s: "${a.text}" lies on "${b.text}"`,
              )
      }
    }
  assert.ok(drawn > 2000, 'the pen has written the numbers')
  // The numbers are all there when the picture is large, and gone when it is small
  show({ aim: 4 })
  size(800, 520)
  for (const [t, there] of [
    [A.when.zoom[1] - 0.1, false],
    [A.when.end, true],
  ]) {
    placed.length = 0
    film(t / A.when.end)
    assert.equal(
      placed.some(({ text }) => text === '2π ≈ 6.283 radii'),
      there,
      `${t} s`,
    )
  }
})

test('the count has a stop of its own, and the sum says why it is 2π', () => {
  // One step: the turn, the count, the sum, the growth, the end
  assert.equal(A.stops.length, 5)
  const [turn, count, sum] = A.stops
  assert.ok(turn < A.when.fall[0] && A.when.roll[1] < turn)
  assert.ok(
    count > A.when.slide(7)[1] && count < A.when.said[0],
    'the stop is after the count and before the sum',
  )
  assert.ok(sum > A.when.said[1] && sum < A.when.zoom[0])
  calm.matches = true
  show()
  const seen = []
  for (let i = 0; i < A.stops.length; i++) {
    $('#one').onclick()
    seen.push([words('#state'), A.look(s).said, /^C = \?/.test(words('#numbers'))])
  }
  assert.deepEqual(seen[1], ['It fits 6 times, and 0.283 of a radius more.', 0, true])
  assert.deepEqual(seen[2].slice(0, 2), ['A width is 2 radii, and π widths fit around: 2π radii.', 1])
  assert.equal(seen[3][0], 'Twice as wide, twice as far: C = 2π · r.')
  // The counting says what is measured
  film((A.when.slide(4)[0] + 0.3) / A.when.end)
  assert.equal(words('#state'), 'Lay the radius along the rim again and again.')
})

test('the words stay short and true at every moment', () => {
  for (const aim of [2, 3, 1.5])
    for (let i = 0; i <= 200; i++) {
      show({ aim })
      film(i / 200)
      const say = words('#state'),
        { turns, laid, said, scale } = A.look(s)
      assert.ok(say.length <= 56, `${aim} at ${i}/200: ${say}`)
      assert.ok(!/!| — |\bNaN\b/.test(say), say)
      if (scale >= aim - 1e-6 && scale > 1)
        assert.match(say, /^(Twice|[\d.]+ times) as wide, (twice|[\d.]+ times) as far: C = 2π · r\.$/)
      if (said > 0.5 && scale === 1)
        assert.equal(say, 'A width is 2 radii, and π widths fit around: 2π radii.')
      // The picture says 6 radii and 0.283 only when they are there
      if (/fits 6 times/.test(say)) assert.ok(laid >= TAU - 1e-6 && turns === 1, say)
    }
  show({ aim: 3 })
  film(1)
  assert.equal(words('#state'), '3 times as wide, 3 times as far: C = 2π · r.')
  show()
  film(1)
  assert.equal(words('#state'), 'Twice as wide, twice as far: C = 2π · r.')
  assert.equal(words('#state').length <= 56, true)
  // A hand rolls the wheel back, and the words follow the picture.
  show({ turns: 0.5, laid: TAU, said: 1 })
  assert.equal(words('#state'), '3.142 radii fit along this rim.')
  show({ turns: 0.5, laid: 2, said: 0 })
  assert.equal(words('#state'), 'Lay the radius along the rim again and again.')
  show({ turns: 0.5, laid: TAU })
  assert.equal(words('#state'), 'It fits 3 times, and 0.142 of a radius more.')
  show({ turns: 0.1, laid: 1 })
  assert.equal(words('#state'), 'Less than one radius fits.')
})

test('the words give nothing away before the guess, and say only what is on the paper', () => {
  // "As far" and 2π are for a wheel that has rolled its turn, after the film or the guess
  const claims = /2π|\bfar\b|C =/,
    quiet = (where) => {
      assert.ok(!claims.test(words('#state')), `${where}: ${words('#state')}`)
      assert.ok(!claims.test(words('#ask')), `${where}: ${words('#ask')}`)
    }
  for (const f of ['1.25', '2', '3', '4']) {
    show()
    type('#scale-text', f)
    assert.equal(s.scale, +f)
    quiet(`dial ${f}`)
    assert.match(words('#state'), /Guess first/, `dial ${f}`)
    assert.match(words('#numbers'), /^C = \?/, `dial ${f}`)
  }
  // The same with the orange handle on the rim
  show()
  for (let i = 0; i < 4; i++) press(handles[1], 'ArrowUp')
  assert.ok(s.scale > 1)
  quiet('handle')
  // The wheel has not rolled, or only a part of the way, and the picture is enlarged
  for (const turns of [0, 0.3, 0.66, 0.99]) {
    show({ turns, scale: 2, aim: 2 })
    quiet(`${turns} of a turn`)
    show({ turns, laid: TAU, said: 1, scale: 3, aim: 3 })
    quiet(`${turns} of a turn, counted`)
  }
  // A dial in the middle of the film, before the sum: the wheel has rolled, but nothing is told yet
  for (const t of [5, 6.5, 8, 10]) {
    show()
    film(t / A.when.end)
    type('#scale-text', '3')
    quiet(`dial at ${t} s`)
    assert.match(words('#numbers'), /^C = \?/, `dial at ${t} s`)
  }
  // After the film, a hand rolls the wheel back: the words follow the picture
  show()
  film(1)
  assert.equal(words('#state'), 'Twice as wide, twice as far: C = 2π · r.')
  press(handles[0], 'ArrowLeft')
  assert.ok(s.turns < 1 && s.scale === 2)
  assert.ok(!/far/.test(words('#state')), words('#state'))
  assert.match(words('#state'), /radii fit along this rim/)
  // Once the number is told, a wheel that has rolled its turn can say it for any size
  show({ turns: 1, scale: 3, aim: 3, knows: true })
  assert.equal(words('#state'), '3 times as wide, 3 times as far: C = 2π · r.')
})

test('the panel does not tell the answer before the guess or the film, and then it keeps it', () => {
  show()
  assert.equal(words('#numbers'), 'C = ?Radius r1Around C?C ÷ r?C ÷ d?')
  assert.match(words('#state'), /Guess first/)
  // The film gets to the sum, and not before
  for (const t of [4, 8, 10, 10.35]) {
    film(t / A.when.end)
    assert.match(words('#numbers'), /^C = \?/, `${t} s`)
  }
  film(11.2 / A.when.end)
  assert.match(words('#numbers'), /^C = 2πr ≈ 6\.2832/)
  assert.ok(words('#numbers').includes('2π ≈ 6.2832') && words('#numbers').includes('π ≈ 3.1416'))
  // Rewind: what has been seen stays seen
  $('#rewind').onclick()
  assert.match(words('#numbers'), /^C = 2πr ≈ 6\.2832/)
  // Nothing else gives it away at rest: not the caption, not the question, not the picture
  show()
  for (const text of [words('#state'), words('#ask'), $('#graph')['aria-label'] ?? '', ...chips()])
    assert.ok(!/2π|6\.28|3\.14|6\.2832/.test(text), text)
  // Real circles come with their unit
  show({ r: 1.213, round: 'quarter', knows: true })
  // The way around a real circle is the answer of its question, so it waits for the answer
  assert.match(words('#numbers'), /^C = 2πr ≈ \?Radius r1\.213 cmAround C\?C ÷ r2π ≈ 6\.2832/)
  show({ r: 1.213, round: 'quarter', knows: true, guessed: ['way quarter'] })
  assert.match(words('#numbers'), /^C = 2πr ≈ 7\.6215 cmRadius r1\.213 cmAround C≈ 7\.6215 cm/)
  show({ r: 6378.137, round: 'earth', knows: true, guessed: ['way earth'] })
  assert.match(words('#numbers'), /^C = 2πr ≈ 40,075 kmRadius r6,378\.1 kmAround C≈ 40,075 km/)
  assert.equal(words('#name'), 'r = 6,378.1 km')
})

test('every question can be solved, and none is solved at the start', () => {
  for (const name of ['', ...examples]) {
    show({ own: false })
    if (name) choose(name)
    assert.ok(!solved(), `${name}: ${words('#ask')}`)
    const seen = new Set()
    for (let k = 0; k < 9; k++) {
      const question = words('#ask')
      seen.add(question)
      assert.ok(!/NaN|undefined/.test(question), question)
      $('#show-me').onclick()
      assert.ok(solved(), `${name}: ${question}`)
      check(question)
      // A question with answers goes on with Next, and the others with Another question.
      $($('#chips').hidden ? '#another' : '#show-me').onclick()
    }
    assert.ok(seen.size >= 3, `${name} has more than ${seen.size} questions`)
  }
})

test('the guess has one right answer, and a real reason for every other one', () => {
  const list = bank.twice
  assert.equal(list.filter(([, , right]) => right).length, 1)
  assert.deepEqual(
    list.map(([label]) => label),
    ['the same', '2 times', '3 times', '4 times'],
  )
  assert.equal(list[1][2], true)
  show()
  // "Twice as large" can mean twice the area, so the question says what is doubled
  assert.equal(words('#ask'), 'How much farther does a wheel twice as wide roll in one turn?')
  assert.ok(!/twice as large/.test(list.flat().join(' ')))
  assert.equal(
    list[0][1],
    'A wheel twice as wide has a rim twice as long. The small one rolls only half as far.',
  )
  assert.deepEqual(
    chips(),
    list.map(([label]) => label),
  )
  // A wheel that is twice as large has a rim that is twice as long, and an area that is four times as large.
  const [small, large] = [1, 2].map((f) => A.picture({ ...fresh, turns: 1 }, f).c)
  near(large / small, 2, 'twice as far')
  near((PI * 2 ** 2) / (PI * 1 ** 2), 4, 'the area')
  // Picking a wrong answer is never scolded
  pick(0)
  assert.match(words('#ask'), /^A wheel twice as wide has a rim/)
  assert.equal($('#ask-label').textContent, 'Not quite')
  pick(1)
  assert.equal(solved(), true)
  // The film shows why: it starts when the first answer is chosen
  show()
  calm.matches = true
  pick(2)
  assert.equal(A.look(s).scale, 2, 'the film has run to its end')
  assert.equal(s.aim, 2)
})

test('a guess is made once, and every answer is short enough for the strip below the paper', () => {
  show({ own: false })
  $('#show-me').onclick()
  assert.ok(solved())
  $('#show-me').onclick()
  for (const example of ['real 0', 'plain 2', 'real 7']) {
    choose(example)
    assert.ok(!/twice as wide/.test(words('#ask')), example)
  }
  // The rope has its guess once as well
  show({ own: false })
  choose('rope 0')
  assert.match(words('#ask'), /^A rope around the equator is 1 m longer, and floats evenly\. How high\?/)
  $('#show-me').onclick()
  $('#show-me').onclick()
  choose('rope 1')
  assert.ok(!/How high\?$/.test(words('#ask')), words('#ask'))
  // The labels of the answers are short, so that the question has room
  for (const label of [
    ...bank.twice.map(([label]) => label),
    ...Page.height({ more: 10 }).map(([label]) => label),
  ])
    assert.ok(label.length <= 16, label)
  for (const [, why] of [...bank.twice, ...Page.height({ more: 1 })]) assert.ok(why.length <= 85, why)
})

test('the answers about real circles are true, with the number of every mistake', () => {
  // The guess comes first. After it, an example brings its own question.
  const ask = (example) => {
    show({ own: false })
    $('#show-me').onclick()
    choose(example)
  }
  for (const [name, { r, unit, says }] of Object.entries(rounds)) {
    // The words of the real thing have the number of the panel, so that a calculator agrees: 6,378.1 and not 6,378
    for (const number of says.match(/\d[\d,]*(\.\d+)?/g))
      if (abs(+number.replaceAll(',', '') / r - 1) < 0.01) assert.equal(number, A.fig(r), `${name}: ${says}`)
    ask(`real ${Object.keys(rounds).indexOf(name)}`)
    const C = TAU * r,
      list = [...$('#chips').innerHTML.matchAll(/data-i="\d">(.*?)</g)].map(([, label]) => label),
      right = list.indexOf(`${A.fig(C)} ${unit}`)
    assert.equal(list.length, 4, name)
    assert.match(words('#ask'), /^How long is the way around /, name)
    // The number waits for the answer
    assert.match(words('#numbers'), /Around C\?/, name)
    assert.ok(!words('#numbers').includes(A.fig(C)), name)
    pick(right)
    // The reason shares the strip under the paper with the four answers. Measured at 1280 × 720: the equator fits
    // in two lines with 61 letters and 40 in the answers, and needs three lines and runs over the window with 66.
    assert.ok(words('#ask').length + list.join('').length <= 104, `${name}: ${words('#ask')}`)
    assert.ok(words('#numbers').includes(`≈ ${A.fig(C)} ${unit}`), `${name}: ${words('#numbers')}`)
    assert.ok(solved(), `${name}: ${list}`)
    assert.ok(words('#ask').includes(says), name)
    assert.ok(words('#ask').includes(`${A.fig(C)} ${unit}`), `${name}: ${words('#ask')}`)
    for (let i = 0; i < 4; i++) {
      ask(`real ${Object.keys(rounds).indexOf(name)}`)
      pick(i)
      assert.ok(words('#ask').length <= 85, `${name} ${i}: ${words('#ask')}`)
    }
    // The three wrong numbers are 2r, π·r and π·r², and they stand in the order of their size
    assert.deepEqual(
      list,
      [
        [2 * r, `${A.fig(2 * r)} ${unit}`],
        [PI * r, `${A.fig(PI * r)} ${unit}`],
        [PI * r * r, `${A.fig(PI * r * r)} ${unit}²`],
        [C, `${A.fig(C)} ${unit}`],
      ]
        .sort(([a], [b]) => a - b)
        .map(([, label]) => label),
      name,
    )
  }
  // 1 km on a bicycle wheel with r = 35 cm
  ask('real 4')
  assert.match(words('#ask'), /^How long is the way around a bicycle wheel\?/)
  pick(2)
  $('#show-me').onclick()
  assert.match(words('#ask'), /^A bicycle wheel \(r = 35 cm\) rolls 1 km\. How many turns is that\?/)
  assert.deepEqual(chips(), ['about 26', 'about 227', 'about 455', 'about 909'])
  assert.ok(abs(1e5 / (TAU * 35) - 454.7) < 0.1)
  $('#show-me').onclick()
  assert.match(
    words('#ask').replaceAll('\u00a0', ' '),
    /One turn is 2π · 35 cm ≈ 219\.91 cm, and 1 km is 100,000 cm: about 455 turns\./,
  )
  for (let i = 0; i < 4; i++) {
    pick(i)
    assert.ok(words('#ask').length <= 85, words('#ask'))
  }
})

test('the questions for the hand are what the page says', () => {
  show()
  film(1)
  $('#show-me').onclick()
  $('#show-me').onclick()
  // C = 10 is r = 10 ÷ 2π, and a slider with steps of 0.1 gets close
  const wanted = (text) => {
    for (let k = 0; k < 8 && !words('#ask').startsWith(text); k++) $('#another').onclick()
    return words('#ask').startsWith(text)
  }
  assert.ok(wanted('Make a wheel that rolls exactly 10'))
  type('#r-text', '1.6')
  assert.equal(solved(), true)
  type('#r-text', '1.3')
  assert.equal(solved(), false)
  assert.ok(wanted('Which radius makes the way around exactly 3π'))
  type('#r-text', '1.5')
  assert.match(words('#ask'), /C = 2π · 1\.5 = 3π ≈ 9\.4248/)
  assert.ok(wanted('Enlarge the picture so that the large wheel rolls 3 times'))
  type('#scale-text', '3')
  assert.equal(solved(), true)
  assert.equal(s.scale, 3)
  assert.equal(words('#state'), '3 times as wide, 3 times as far: C = 2π · r.')
  type('#scale-text', '5')
  assert.equal(s.scale, 3, 'too large an enlargement is refused')
  type('#scale-text', '1')
  assert.equal(s.scale, 1)
  assert.equal(words('#state').includes('Guess'), false)
})

test('a hand rolls the wheel, and the numbers follow the picture', () => {
  show()
  const [roll] = handles
  assert.equal(roll.hidden, false)
  press(roll, 'ArrowRight')
  assert.ok(s.turns > 0 && s.turns < 0.05, 'a step moves it a bit')
  for (let i = 0; i < 200; i++) press(roll, 'ArrowRight')
  assert.equal(s.turns, 1, 'one turn is the end')
  assert.equal(A.look(s).laid, 0, 'the ruler is the film')
  assert.match(words('#state'), /^One turn lays the rim flat/)
  press(roll, 'ArrowLeft')
  assert.ok(s.turns < 1)
  // The enlargement keeps the picture, and a hand can pull it
  show({ turns: 1, laid: TAU, said: 1 })
  assert.equal(handles.length, 2)
  press(handles[1], 'ArrowUp')
  assert.ok(s.scale > 1, 'the picture is larger')
  assert.equal(s.aim, s.scale, 'and the film goes to this size now')
  // The ruler never goes beyond the rim, however far the wheel is rolled back
  show({ turns: 1, laid: TAU, said: 1 })
  type('#scale-text', '2')
  for (let i = 0; i < 20; i++) {
    press(handles[0], 'ArrowLeft')
    const { bars, c } = A.picture(A.look(s), A.look(s).scale)
    assert.ok(
      bars.every(({ a }) => a[0] <= c + 1e-9),
      'every radius starts on the rim',
    )
  }
  check('rolled back')
})

test('the film plays by itself, and a hand can stop it', () => {
  calm.matches = false
  for (const example of ['', 'real 4', 'rope 0']) {
    show()
    wait(1000)
    if (example) choose(example)
    wait(1000)
    assert.equal(frames.size, 0, example + ' does not come to rest')
    $('#play').onclick()
    wait(400)
    assert.ok(s.t > 0.3 && s.t < 0.5, example + ' has not started')
    wait(20000)
    assert.equal($('#play span').textContent, 'Play again', example)
    assert.equal(frames.size, 0, example + ' does not come to rest')
    check(example)
    // A hand takes over in the middle, and what is there stays
    $('#rewind').onclick()
    $('#play').onclick()
    wait(5000)
    const before = s.rope ? Rope.look(s) : A.look(s)
    assert.ok(s.t > 4.8, example)
    type(s.rope ? '#more-text' : '#r-text', '2')
    assert.equal(s.t, 0, example + ' does not stop')
    for (const key of Object.keys(before)) near(s[key], before[key], `${example} ${key}`, 1e-9)
    wait(2000)
    assert.equal(s.t, 0)
    check(example)
  }
  calm.matches = true
})

test('Next in the middle of the film goes on: the film ends, and the next question can be answered', () => {
  // The questions for the hand need the numbers that the film is about to show.
  for (const [example, i] of [
    ['plain 0', 1],
    ['plain 1', 0],
    ['rope 0', 1],
    ['rope 1', 3],
  ])
    for (const part of [0.05, 0.3]) {
      show()
      choose(example)
      const before = words('#ask')
      pick(i)
      film(part)
      assert.notEqual(words('#ask'), before)
      $('#show-me').onclick()
      check(`${example}, Next at ${part}`)
      assert.equal(words('#ask-label'), 'Try it yourself', example)
      assert.match(words('#ask'), example.startsWith('rope') ? /^Set More rope/ : /^Make a wheel/)
      assert.doesNotMatch(words('#numbers'), /\?/)
    }
})
test('with less movement, One step goes from rest to rest, and everything is there at once', () => {
  calm.matches = true
  for (const [name, stops, end] of [
    ['', A.stops, A.when.end],
    ['rope 0', Rope.stops, Rope.when.end],
  ]) {
    show()
    if (name) choose(name)
    const seen = []
    for (let i = 0; i < stops.length; i++) {
      $('#one').onclick()
      seen.push(s.t)
      check(name + ' step ' + i)
    }
    assert.deepEqual(seen, stops, name)
    assert.equal(s.t, end)
    assert.equal($('#one').disabled, true)
    // The last picture has what the film has shown
    assert.ok(words('#numbers').includes('?') === false, words('#numbers'))
  }
})

test('the rope floats the same height around every circle, whatever its size', () => {
  for (const more of [0.1, 1, 2.5, 10]) {
    const g = Rope.gapOf(more)
    near(g, more / TAU, 'h = more ÷ 2π')
    // 2π(r + h) = C + more for the ball of the picture, and for every other circle
    for (const r of [1, 0.01213, 6378137])
      near((TAU * (r + more / TAU)) / (TAU * r + more), 1, `r = ${r}`, 1e-12)
    for (const unrolled of [0, 0.3, 1])
      for (const joined of unrolled === 1 ? [0, 0.5, 1] : [0])
        for (const rolled of joined === 1 ? [0, 0.4, 0.9, 1] : [0]) {
          const { old, added } = Rope.rope({ more }, { unrolled, joined, rolled }),
            length = (points) =>
              points.reduce(
                (all, p, i) => (i ? all + hypot(p[0] - points[i - 1][0], p[1] - points[i - 1][1]) : 0),
                0,
              )
          // The old rope never changes its length, and the piece has the length that was added.
          near(length(old), TAU, `old rope at ${unrolled} ${joined} ${rolled}`, 1e-2)
          if (joined) near(length(added), more * joined, `the piece at ${joined}`, 1e-2)
        }
    // In the end it is a ring around the ball, with the same gap all the way round
    const { old, added } = Rope.rope({ more }, { unrolled: 1, joined: 1, rolled: 1 })
    for (const [x, y] of [...old, ...added]) near(hypot(x, y), 1 + g, 'the rope is on one circle', 1e-9)
    near(hypot(old[0][0] - added.at(-1)[0], old[0][1] - added.at(-1)[1]), 0, 'the ring is closed', 1e-9)
    for (const [[x0, y0], [x1, y1]] of Rope.spokes(more))
      near(hypot(x1, y1) - hypot(x0, y0), g, 'a spoke is as long as the gap', 1e-12)
  }
  // The rope in the numbers of the page: 16 cm for 1 m, around the Earth and around a coin
  for (const [name, { r }] of Object.entries(rounds)) {
    show({ rope: true, r, round: name, learned: true, more: 1 })
    assert.match(words('#numbers'), /^h = 1 m ÷ 2π ≈ 15\.9 cm/, name)
    assert.match(words('#numbers'), /Gap h≈ 15\.9 cm/, name)
  }
  show({ rope: true, r: 1, round: '', learned: true, more: 10 })
  assert.match(words('#numbers'), /^h = 10 m ÷ 2π ≈ 1\.59 m/)
})

test('the rope film does not jump, and the height comes last', () => {
  const dt = 0.01,
    points = (t) => {
      const { old, added } = Rope.rope({ more: 1 }, Rope.look({ ...own, t, more: 1 }))
      return [...old, ...added]
    }
  let before = points(dt)
  for (let t = 2 * dt; t <= Rope.when.end; t += dt) {
    const now = points(t)
    // The same places on the rope (the ends of the old rope) move less than a tenth of a ball radius at a time.
    assert.ok(
      hypot(now[0][0] - before[0][0], now[0][1] - before[0][1]) < 0.09,
      `the rope jumps at ${t.toFixed(2)} s`,
    )
    assert.ok(
      hypot(now[60][0] - before[60][0], now[60][1] - before[60][1]) < 0.09,
      `the rope jumps at ${t.toFixed(2)} s`,
    )
    before = now
    const { unrolled, joined, rolled } = Rope.look({ ...own, t })
    if (joined) assert.ok(unrolled > 0.999, `${t}: the piece comes before the line`)
    if (rolled) assert.ok(joined > 0.999, `${t}: the rope closes before the piece is there`)
  }
  show({ rope: true, r: 6378.137, round: 'earth' })
  assert.match(words('#numbers'), /^h = \?/)
  assert.match(words('#state'), /Guess first/)
  assert.ok(!/16|15\.9|2π/.test(words('#ask')), 'the question does not give the height away')
  for (let i = 0; i <= 40; i++) {
    film(i / 40)
    const say = words('#state')
    assert.ok(say.length <= 56, say)
    if (Rope.look(s).rolled < 0.5) assert.match(words('#numbers'), /^h = \?/, `${i}/40`)
  }
  assert.match(words('#state'), /^15\.9 cm high all the way round, for any circle\.$/)
  // The guess, with its reasons
  show({ rope: true, r: 6378.137, round: 'earth' })
  assert.deepEqual(chips(), ['a hair', '15.9 cm', '1 m', '100 m'])
  for (let i = 0; i < 4; i++) {
    show({ rope: true, r: 6378.137, round: 'earth' })
    pick(i)
    assert.ok(words('#ask').length <= 85, words('#ask'))
    assert.equal(solved(), i === 1)
  }
  // The question is about the rope that the dial says
  show({ rope: true, r: 1.213, round: 'quarter', more: 10 })
  assert.deepEqual(chips(), ['a hair', '1.59 m', '10 m', '1 km'])
})

test('the height of the rope is written only when the ring is closed, and not across the rope', () => {
  for (const [round, r] of [
    ['earth', 6378.137],
    ['quarter', 1.213],
  ]) {
    show({ rope: true, r, round })
    let seen = 0
    for (let i = 0; i <= 400; i++) {
      placed.length = 0
      film(i / 400)
      const label = placed.some(({ text }) => text === '15.9 cm')
      // While the ring closes, it is still a little to the right of the ball, and the label would lie on it
      if (label) assert.ok(Rope.look(s).rolled > 0.95, `${round} at ${i}/400: the ring is still closing`)
      seen += label
    }
    assert.ok(seen > 5, 'the height is written in the end')
  }
})

test('the Python programs say what the page says', () => {
  const code = (changes) => (
    show(changes),
    $('#snippet').innerHTML.replace(/<.*?>/g, '').replaceAll('&quot;', '"')
  )
  assert.match(code({}), /^import sympy as sp\n\nr = sp\.Rational\("1"\)/)
  assert.match(code({ r: 1.213 }), /r = sp\.Rational\("1\.213"\)/)
  assert.match(code({ r: 1 }), /sp\.simplify\(2 \* sp\.pi \* \(k \* r\) \/ C\)/)
  const rope = code({ rope: true, r: 6378.137, round: 'earth' })
  assert.match(rope, /r = sp\.Rational\("6378\.137"\)  # the radius, in km/)
  assert.match(rope, /more = sp\.Rational\("0\.001"\)  # more rope, in km: 1 m/)
  assert.match(rope, /sp\.N\(height \* 100000, 4\), "cm"/)
  assert.match(code({ rope: true, r: 1.213, round: 'quarter', more: 2.5 }), /more = sp\.Rational\("250"\)/)
  assert.equal(
    aroundCode(s),
    $('#snippet').innerHTML.replace(/<.*?>/g, '').replaceAll('&quot;', '"').replaceAll('&amp;', '&'),
  )
})

test('a long walk through the tab with the mouse, the keys and the film never breaks it', () => {
  // The same walk every time: a small generator of numbers
  let seed = 7
  const random = (n) => (
      (seed = (seed * 1103515245 + 12345) % 2147483648),
      Math.floor((seed / 2147483648) * n)
    ),
    from = (list) => list[random(list.length)]
  show({ own: false })
  for (let i = 0; i < 600; i++) {
    const act = random(12)
    if (act === 0) choose(from(examples))
    else if (act === 1) type('#r-text', from(['0.1', '1', '35', '6378.137', '10000', 'abc', '-2', '1,5']))
    else if (act === 2) type('#scale-text', from(['1', '2', '2.5', '4', '5', 'x']))
    else if (act === 3) type('#more-text', from(['0.1', '1', '6.3', '10', '11']))
    else if (act === 4) film(random(101) / 100)
    else if (act === 5) $('#another').onclick()
    else if (act === 6) $('#show-me').onclick()
    else if (act === 7 && !$('#chips').hidden) pick(random(4))
    else if (act === 8)
      press(
        from(handles.filter((button) => !button.hidden)) ?? { onkeydown() {} },
        from(['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown']),
      )
    else if (act === 9) $('#one').onclick()
    else if (act === 10) $('#rewind').onclick()
    else if (act === 11 && random(4) === 0) show({ ...fresh, rope: random(2) === 1, own: random(2) === 1 })
    const where = `step ${i}, action ${act}`
    check(where)
    const say = words('#state')
    assert.ok(say.length > 8 && say.length <= 56 && !/NaN|undefined/.test(say), `${where}: ${say}`)
    assert.ok(words('#ask').length > 8 && !/NaN|undefined/.test(words('#ask')), `${where}: ${words('#ask')}`)
  }
})
