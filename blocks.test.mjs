// The tab Count π without a browser: the exact count of hits, the circle that the proof finds, the film, the panel, the
// questions and the words
import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  $,
  s,
  handles,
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
  wait,
} from './test-page.mjs'

const {
    hits,
    grams,
    angle,
    half,
    place,
    between,
    run,
    plan,
    look,
    places,
    wide,
    start: floorStart,
    ws,
    p0,
    ladder,
    masses,
    count,
    approach,
    speed,
  } = await import('./blocks.mjs'),
  { start, openBlocks, drawBlocks, blocksCode, examples } = await import('./blocks.js'),
  { guessOf, massAt, layout } = await import('./blocksdraw.js'),
  paper = await import('./paper.js'),
  { blocks: bank } = await import('./guesses.mjs')
lesson(start, { blocks: [openBlocks, drawBlocks] })

const { PI, abs, sqrt, ceil, atan, hypot, sin, cos, atan2 } = Math,
  near = (a, b, digits = 9) => assert.ok(abs(a - b) < 10 ** -digits, `${a} is not ${b}`),
  chips = () => [...$('#chips').innerHTML.matchAll(/data-i="\d">(.*?)</g)].map(([, label]) => label),
  pick = (i) => $('#chips').onclick({ target: { closest: () => ({ dataset: { i } }) } }),
  said = () =>
    $('#state')
      .innerHTML.replace(/<span class="unseen">.*?<\/span>/g, '')
      .replace(/<.*?>/g, '')
      .trim(),
  heard = () => words('#told') || $('#state').innerHTML.replace(/<.*?>/g, ''),
  mass = (m) => $('#mass').onclick({ target: { closest: () => ({ dataset: { n: String(m) } }) } }),
  // A state with its own mass is not replaced by the example of the tab.
  blocks = (changes = {}) => open('blocks', 'm' in changes ? { own: true, ...changes } : changes),
  ask = () => words('#ask'),
  // What the paper wrote in its last picture, as texts
  seen = () => placed.map(({ text }) => text)

// Hits that an independent program with Python's fractions found: the speeds are exact, nothing is rounded.
const python = {
  1: 3,
  1.001: 4,
  1.5: 4,
  1.894: 4,
  1.895: 5,
  2: 5,
  2.5: 5,
  3: 5,
  3.001: 6,
  4: 6,
  5: 7,
  9.472: 9,
  9.473: 10,
  10: 10,
  11.598: 10,
  11.599: 11,
  12: 11,
  50: 22,
  96.703: 30,
  96.704: 31,
  100: 31,
  103.086: 31,
  103.087: 32,
  500: 70,
  999.999: 99,
  1000: 99,
  9989.196: 313,
  9989.197: 314,
  10000: 314,
  100000: 993,
  999622: 3140,
  999623: 3141,
  999999: 3141,
  1000000: 3141,
}

// ── Exact numbers ───────────────────────────────────────────────────────────
test('the number of hits is exact: 3, 31, 314 and 3141 for 1, 100, 10,000 and 1,000,000 kg, and what Python finds for 34 masses', () => {
  for (const [m, n] of [
    [1, 3],
    [100, 31],
    [1e4, 314],
    [1e6, 3141],
  ])
    assert.equal(hits(m), n)
  for (const [m, n] of Object.entries(python)) assert.equal(hits(+m), n, m + ' kg')
})

test('the count is ⌈π ÷ α⌉ − 1, and π ÷ α is a whole number only for 1 and 3', () => {
  for (const m of [1.001, 1.5, 2, 2.5, 4, 5, 7, 10, 37, 100, 123.456, 999.999, 5000, 31415.927, 70000, 1e6]) {
    near(half(m), PI / atan(1 / sqrt(m)), 12)
    assert.equal(hits(m), ceil(half(m)) - 1, m + ' kg')
  }
  // At 1 and 3, the number is not above π ÷ α: 4 and 6 are whole, so there are 3 and 5 hits, one less than the points
  assert.deepEqual([half(1), half(3)], [4, 6])
  assert.deepEqual([hits(1), hits(3)], [3, 5])
  // tan α = 1 ÷ √m. For 100 kg that is 1/10, and α is only almost the same.
  near(sin(angle(100)) / cos(angle(100)), 0.1, 12)
  assert.ok(angle(100) < 0.1 && angle(100) > 0.0996)
  // The first digits of π, for 100^k kg
  for (const k of [0, 1, 2, 3]) assert.equal(hits(100 ** k), Math.floor(PI * 10 ** k))
  // The ranges where the number does not change: just below and above the edge
  for (const [low, high, n] of [
    [1.894, 1.895, 4],
    [9.472, 9.473, 9],
    [96.703, 96.704, 30],
    [103.086, 103.087, 31],
    [9989.196, 9989.197, 313],
    [999622, 999623, 3140],
  ])
    (assert.equal(hits(low), n), assert.equal(hits(high), n + 1))
})

test('a mass has at most three decimals and lies from 1 to 1,000,000 kg, and the heaviest block is the most that is allowed', () => {
  for (const m of [1, 2.5, 999.999, 1e6, 10000]) assert.ok(grams(m) !== null, String(m))
  for (const m of [0.999, 0, -5, 1e6 + 1, 2.5555, 1.0001, NaN]) assert.equal(grams(m), null, String(m))
  assert.equal(grams(2.5), 2500)
  assert.deepEqual(masses, [1, 100, 10000, 1e6])
  // The hand moves in steps of 1, 2, 3 and 5 for every power of ten, up to a million
  assert.deepEqual(ladder.slice(0, 9), [1, 2, 3, 5, 10, 20, 30, 50, 100])
  assert.equal(ladder.at(-1), 1e6)
  assert.equal(ladder.length, 25)
  for (const m of ladder) assert.ok(grams(m) !== null)
})

// ── The circle ──────────────────────────────────────────────────────────────
test('every hit puts the point on the unit circle, in the mirror of the one before, and the points go round 2α apart', () => {
  for (const m of [1, 2, 3, 4, 100, 10000]) {
    const N = hits(m),
      a = angle(m),
      points = Array.from({ length: N + 1 }, (_, k) => place(m, k))
    // The start: the big block alone, straight down
    near(points[0][0], 0, 12)
    near(points[0][1], -1, 12)
    for (const [x, y] of points) near(hypot(x, y), 1, 12)
    for (let k = 1; k <= N; k++) {
      const [x, y] = points[k - 1],
        [u, w] = points[k]
      if (k % 2 === 0) {
        // A hit with the wall flips left and right: a mirror in the vertical line
        near(u, -x, 11)
        near(w, y, 11)
      } else {
        // A hit between the blocks: a mirror in the line along (√m₁, √m₂), that is, at the angle 90° − α
        const line = PI / 2 - a,
          turn = 2 * line - atan2(y, x)
        near(u, cos(turn), 11)
        near(w, sin(turn), 11)
      }
    }
    // The points go round the circle 2α apart, on both sides at once, and meet at the top: every gap is 2α, and only the last
    // one, where they meet, is not longer (it is as long for 1 and 3 kg). There are ⌈π ÷ α⌉ points.
    const angles = points.map(([x, y]) => atan2(y, x)).map((t) => (t + PI / 2 + 4 * PI) % (2 * PI)),
      sorted = angles.toSorted((p, q) => p - q),
      gaps = sorted.map((t, i) => (sorted[i + 1] ?? 2 * PI) - t)
    assert.equal(points.length, ceil(half(m) - 1e-9))
    near(
      gaps.reduce((sum, g) => sum + g, 0),
      2 * PI,
      9,
    )
    assert.ok(
      gaps.every((g) => g <= 2 * a + 1e-9),
      m + ' kg',
    )
    assert.ok(gaps.filter((g) => abs(g - 2 * a) > 1e-9).length <= 1, m + ' kg')
    // Only the last one is in the wedge from 90° − α to 90°, where both blocks go away from each other
    const inWedge = (p) => {
      const t = atan2(p[1], p[0])
      return t <= PI / 2 + 1e-9 && t >= PI / 2 - a - 1e-9
    }
    assert.deepEqual(
      points.map(inWedge).map((on, k) => on && k),
      Array.from({ length: N + 1 }, (_, k) => k === N && k),
      m + ' kg',
    )
  }
  // The jumps are not equally long: 2α, 4α, 6α … along the straight way from one point to the next
  const lengths = Array.from({ length: 8 }, (_, k) =>
    hypot(...place(100, k + 1).map((v, i) => v - place(100, k)[i])),
  )
  lengths.slice(1).forEach((l, i) => assert.ok(l > lengths[i]))
  near(lengths[0], 2 * sin(angle(100)), 12)
  // Between two hits the point is on the chord
  const [mx, my] = between(100, 3.5, 31),
    [a, b] = [place(100, 3), place(100, 4)]
  near(mx, (a[0] + b[0]) / 2, 12)
  near(my, (a[1] + b[1]) / 2, 12)
  assert.deepEqual(between(100, 31, 31), place(100, 31))
})

test('the speeds that the points give are the speeds of an elastic hit, and the energy stays', () => {
  for (const m of [1, 2, 100, 10000]) {
    const r = run(m)
    let [v1, v2] = [0, -1]
    for (let k = 1; k <= r.N; k++) {
      if (k % 2) [v1, v2] = [((1 - m) * v1 + 2 * m * v2) / (1 + m), ((m - 1) * v2 + 2 * v1) / (1 + m)]
      else v1 = -v1
      const tolerance = 1e-7 * Math.max(1, abs(v1))
      assert.ok(abs(r.u[k] - v1) < tolerance && abs(r.w[k] - v2) < 1e-7, `${m} kg, hit ${k}`)
      // The energy of both is what it was at the start, shares of it
      near((v1 * v1 + m * v2 * v2) / m, 1, 7)
    }
    // At the end, nothing can hit again: the small one does not go to the wall, and the big one is not slower
    assert.ok(r.u[r.N] >= -1e-9 && r.w[r.N] >= r.u[r.N] - 1e-9, m + ' kg')
    for (let k = 1; k < r.N; k++) assert.ok(r.u[k] < r.w[k] || r.u[k] < 0 || r.u[k] > r.w[k], 'not over yet')
  }
})

test('the blocks never pass through each other or the wall, and a hit is where the blocks touch or where the small one is at the wall', () => {
  for (const m of [1, 3, 100, 10000, 1e6]) {
    const r = run(m)
    for (let k = 1; k <= r.N; k++) {
      assert.ok(r.p[k] >= 0 && r.q[k] >= r.p[k] - 1e-9, `${m} kg, hit ${k}`)
      // Odd hits are between the blocks, even ones with the wall
      if (k % 2) near(r.q[k], r.p[k], 9)
      else near(r.p[k], 0, 9)
    }
  }
  // Python found the places of the first hits at 100 kg: the small block is at 0.33779 and 0.20818 when the blocks meet
  near(run(100).p[3], 0.33779, 5)
  near(run(100).p[5], 0.20818, 5)
  near(run(100).p[31], 1.9194, 4)
})

// ── The film ────────────────────────────────────────────────────────────────
const rest = (m, changes = {}) => ({ m, fast: 1, told: 0, t: 0, query: '', ...changes })

test('the film gives every hit its own time, counts them in order and never loses one', () => {
  for (const m of [1, 2.5, 3, 100, 1e4, 999999]) {
    const N = hits(m),
      T = plan(N),
      state = rest(m)
    let last = 0
    for (let t = 0; t <= T.end; t += 0.004) {
      const v = look(state, true, t || 1e-9)
      assert.ok(
        v.k >= last && v.k <= last + Math.ceil(0.004 / T.slot) + 1,
        `${m} kg, t=${t}: ${last} to ${v.k}`,
      )
      last = v.k
      if (t > T.landed + 0.01) assert.equal(v.k, N)
      if (t < T.lead - 1e-6) assert.equal(v.k, 0)
    }
    // Every hit lands once, at its own moment
    for (const k of [1, 2, 3, N - 1, N].filter((k) => k >= 1)) {
      assert.equal(look(state, true, T.lead + (k - 1) * T.slot + 1e-6).k, k)
      assert.equal(look(state, true, T.lead + (k - 1) * T.slot - 1e-6).k, Math.max(0, k - 1))
    }
  }
  // About 4 hits in a second for 31, and the whole count takes a few seconds, however many hits there are
  assert.ok(Math.abs(plan(31).slot - 0.244) < 0.001)
  for (const N of [3, 31, 314, 3141]) assert.ok(count(N) > 1.2 && count(N) < 10.5, String(N))
  for (let N = 3; N < 3141; N += 7) assert.ok(count(N + 1) > count(N))
})

test('the places of the blocks in the film are the true places, from the first hit on straight lines between the hits', () => {
  for (const m of [1, 100, 1e6]) {
    const r = run(m),
      T = plan(r.N)
    let before = null
    for (let t = 0; t <= T.counted + 1; t += 0.01) {
      const v = look(rest(m), true, t || 1e-9),
        [small, big] = places(m, 1, v)
      // Never through the wall, never into each other
      assert.ok(small >= -1e-9, `${m} kg, t=${t}`)
      assert.ok(big - small - ws >= -1e-9, `${m} kg, t=${t}`)
      before = [small, big]
    }
    assert.ok(before)
    // At a hit, the small block is where Python found it, and the blocks touch or the small one is at the wall
    for (const k of [1, 2, 3, 4, r.N - 1, r.N].filter((k) => k >= 1 && k <= r.N)) {
      const [small, big] = places(m, 1, look(rest(m), true, T.lead + (k - 1) * T.slot + 1e-9))
      near(small, p0 * r.p[k], 6)
      if (k % 2) near(big, small + ws, 6)
      else near(small, 0, 6)
    }
    // Halfway between two hits, both blocks are halfway, because nothing happens between them
    const [a, b] = [
        places(m, 1, look(rest(m), true, T.lead + 2 * T.slot)),
        places(m, 1, look(rest(m), true, T.lead + 3 * T.slot)),
      ],
      mid = places(m, 1, look(rest(m), true, T.lead + 2.5 * T.slot))
    near(mid[0], (a[0] + b[0]) / 2, 6)
    near(mid[1], (a[1] + b[1]) / 2, 6)
  }
  // The big block comes in with the speed that it has when they part, and it does not start with a jump
  const T = plan(31),
    big = (t) => places(100, 1, look(rest(100), true, t))[1]
  assert.ok(Math.abs(big(0.001) - big(0)) < 1e-5)
  near(big(T.lead - 0.001) - big(T.lead), speed(100, T.lead) * 0.001, 7)
  assert.equal(approach(0, T.lead), 0)
  assert.equal(approach(T.lead, T.lead), 1)
  // Twice as fast: the same blocks, in less time
  assert.ok(plan(31, 2).lead < plan(31, 1).lead && plan(31, 2).lead > 1)
  assert.equal(plan(31, 2).slot, plan(31, 1).slot)
})

test('a hand and a film fit together: the picture at the end of the film is the picture that a hand has left, and a film begins where the picture is', () => {
  for (const m of [1, 3, 100, 1e6]) {
    const N = hits(m),
      T = plan(N),
      end = look(rest(m, { told: 1 }), true, T.end),
      still = look(rest(m, { told: 1 }), true, 0)
    for (const key of ['K', 'ghost', 'split', 'ring', 'J', 'wall', 'slant', 'angle', 'hops', 'floor']) {
      near(end[key], still[key], 9)
    }
    assert.equal(end.k, still.k)
    assert.equal(still.k, N)
    // From the first moment on, the film fades from that picture into its own first scene
    const first = look(rest(m, { told: 1 }), true, 1e-6)
    assert.ok(abs(first.split - 1) < 1e-3 && abs(first.ring - 1) < 1e-3)
    assert.equal(first.k, N)
    const later = look(rest(m, { told: 1 }), true, 1.3)
    assert.equal(later.split, 0)
    assert.equal(later.ring, 0)
    assert.equal(later.k, 0)
    // A film from a first screen has nothing of the circle before the hits are counted
    for (let t = 0.1; t < T.counted; t += 0.37) {
      const v = look(rest(m), true, t)
      assert.deepEqual(
        [v.split, v.ring, v.J, v.wall, v.slant, v.angle],
        [0, 0, 0, 0, 0, 0],
        `${m} kg, t=${t}`,
      )
    }
  }
  // A picture that waits for a guess is the first screen, whatever a hand has done before
  const open = look(rest(100, { told: 1 }), false, 0)
  assert.deepEqual([open.k, open.split, open.ring, open.seen], [0, 0, 0, 0])
})

test('the stops of the film come one after the other, and the scenes are named by them', () => {
  for (const N of [3, 5, 31, 314, 3141]) {
    const T = plan(N)
    assert.equal(T.stops.length, 7)
    T.stops.forEach((stop, i) => assert.ok(i === 0 || stop >= T.stops[i - 1]))
    assert.equal(T.stops.at(-1), T.end)
    assert.ok(T.lead < T.counted && T.counted < T.circle && T.circle < T.hops)
    assert.equal(T.slow, Math.min(N, 4))
    // About half a minute: long enough to follow, short enough to wait for
    assert.ok(T.end > 18 && T.end < 40, `${N}: ${T.end}`)
  }
  assert.equal(look(rest(100), true, 1).scene, 0)
  assert.equal(look(rest(100), true, plan(31).lead + 1).scene, 1)
  assert.equal(look(rest(100), true, plan(31).end - 0.1).scene, 6)
  // Hit by hit in the circle: the first four hops are one at a time, each with its mirror
  const T = plan(31)
  for (let j = 0; j < 4; j++) {
    const v = look(rest(100), true, T.circle + 1.4 * j + 1.4 * 0.9),
      other = j % 2 ? v.slant : v.wall
    assert.equal(Math.floor(v.J), j + 1)
    assert.ok(other <= 0.3 + 1e-9)
  }
  assert.ok(look(rest(100), true, T.circle + 0.5).slant > 0.9)
  assert.ok(look(rest(100), true, T.circle + 1.4 + 0.5).wall > 0.9)
})

// ── The first screen ────────────────────────────────────────────────────────
test('the first screen: the question, the blocks, and nothing that gives the number of hits away', () => {
  blocks()
  assert.equal(words('#ask-label'), 'Guess first')
  // The ideal world is said where the guess is: with real blocks, there would be 2 or 3 hits
  assert.equal(
    ask(),
    'A 1 kg block stands between a wall and a block of 100 kg that slides in. No friction, and nothing is lost in a hit. How many hits will there be?',
  )
  assert.deepEqual(chips(), ['3', '10', '31', '100'])
  assert.equal(said(), 'The heavy block slides in. No friction, and nothing is lost in a hit.')
  assert.match(words('#numbers'), /^1 kg and 100 kgHits in all\?Angle α\?α in radians\?π ÷ α\?$/)
  assert.equal(words('#tip'), 'Guess first')
  // No circle, no angle, no count, not even in the list of examples
  const page =
    $('#numbers').innerHTML + $('#state').innerHTML + $('#examples').innerHTML + $('#chips').innerHTML
  assert.ok(!/31\b(?! hits)/.test($('#numbers').innerHTML + $('#state').innerHTML))
  assert.ok(!/α|hits = /.test($('#numbers').innerHTML.replace(/Angle α|α in radians|π ÷ α/g, '')))
  assert.ok(!seen().some((t) => /α|wall|blocks|your guess|[1-9]\d* hits/.test(t)))
  assert.ok(seen().includes('0'))
  assert.equal(handles.length, 1)
  check('first screen')
  // The film is for the count of this mass
  assert.equal(words('#play span'), 'Count the hits')
  assert.equal($('#progress').disabled, false)
})

test('the examples are masses, and their names say nothing about the number of hits', () => {
  blocks()
  assert.deepEqual(
    examples.masses[1].map(({ name }) => name),
    [
      '100 kg',
      '1 kg, as heavy as the small one',
      '10,000 kg',
      '1,000,000 kg',
      '3 kg',
      '2.5 kg',
      '999,999 kg',
    ],
  )
  $('#examples').onchange({ target: { value: 'masses 1' } })
  assert.equal(s.m, 1)
  assert.equal(ask(), 'Now both blocks weigh 1 kg. How many hits will there be?')
  assert.deepEqual(chips(), ['2', '3', '4', '5'])
  $('#examples').onchange({ target: { value: 'masses 2' } })
  assert.equal(s.m, 10000)
  assert.deepEqual(chips(), ['31', '100', '314', '10,000'])
  // 3 kg has no question of its own, but a question that fits every mass
  $('#examples').onchange({ target: { value: 'masses 4' } })
  assert.equal(s.m, 3)
  assert.equal(ask(), 'In every hit, something stays the same. What?')
  check('examples')
})

// ── Guesses: every answer has its own gray mark ─────────────────────────────
const lastPicture = (work) => {
    placed.length = 0
    work()
    return [...placed]
  },
  // The gray words that say what somebody has guessed, and where they stand
  guessWords = (list) => list.filter(({ text }) => /^your guess: /.test(text)),
  gray = '#68697f'

test('every answer has its own gray mark in the picture, and the picture shows how far off it was', () => {
  const marks = []
  for (const [i, label] of ['3', '10', '31', '100'].entries()) {
    blocks()
    pick(i)
    assert.equal(words('#ask-label'), i === 2 ? 'You got it!' : 'Not quite')
    const picture = lastPicture(() => film(1)),
      [mark] = guessWords(picture)
    assert.equal(mark.text, `your guess: ${label}`)
    assert.equal(mark.color, gray)
    marks.push(mark.x)
    // The film has counted all 31
    assert.equal(s.t, plan(31).end)
    assert.equal(words('#numbers').match(/Hits in all(\d+)/)[1], '31')
    check('guess ' + label)
  }
  // The bar is as long as the largest answer, 100. The hits fill a third of it, and the ticks stand at 3, 10, 31 and 100, so two
  // wrong answers never look the same.
  assert.ok(
    marks.every((x, i) => !i || x > marks[i - 1]),
    marks.join(),
  )
  // The same at rest, after a hand has taken the film over, and for a second answer or a late one
  blocks()
  pick(1)
  film(1)
  const first = guessWords(
    lastPicture(() => $('#chips').onclick({ target: { closest: () => ({ dataset: { i: 1 } }) } })),
  )
  assert.equal(first[0].text, 'your guess: 10')
  const second = guessWords(lastPicture(() => pick(3)))
  assert.equal(second[0].text, 'your guess: 100')
  assert.equal(words('#ask-label'), 'Not quite')
  const rested = guessWords(lastPicture(() => $('#rewind').onclick()))
  assert.equal(s.t, 0)
  assert.equal(rested[0].text, 'your guess: 100')
  // A picture that waits for an answer has no mark, and no count
  blocks()
  assert.equal(guessWords(lastPicture(() => film(0))).length, 0)
  // When the mass is another one, the guess is not about the picture any more
  blocks()
  pick(1)
  film(1)
  mass(10000)
  assert.equal(guessWords(lastPicture(() => film(0))).length, 0)
})

test('the bar of a guess has a violet part for the hits so far, and the tick is where the guess is', () => {
  blocks()
  pick(1)
  const at = (share) => guessOf(s, 31) && lastPicture(() => film(share))
  assert.deepEqual(guessOf(s, 31), { n: 10, label: '10', scale: 100 })
  const early = at(0.2),
    late = at(0.35)
  assert.ok(guessWords(early).length === 1 && guessWords(late).length === 1)
  // The counter is in violet, with the digits of the hits so far
  const digits = (list) =>
    list
      .filter(({ color }) => color === '#6343dc')
      .map(({ text }) => text)
      .join('')
  assert.ok(Number(digits(early)) < Number(digits(late)))
  assert.equal(digits(late), '31')
})

test('what stays the same: every answer shows its own gray number, and the energy stays at 100 %', () => {
  blocks()
  pick(2)
  $('#show-me').onclick()
  assert.equal(ask(), 'In every hit, something stays the same. What?')
  assert.deepEqual(chips(), ['big block', 'small block', 'energy', 'mass × speed'])
  assert.equal(s.query, 'same')
  const tagAt = (i, share) => {
    pick(i)
    return lastPicture(() => film(share)).find(({ text }) => /: [−\d.]+ %$/.test(text))?.text
  }
  // A late answer, a second answer and every film time have a number
  // At rest, before the film has shown anything, the numbers are the ones of the start, not of the end
  assert.deepEqual(
    [0, 1, 2, 3].map((i) => tagAt(i, 0)),
    ['big block: 100 %', 'small block: 0 %', 'energy: 100 %', 'mass × speed: −100 %'],
  )
  const energy = [0.05, 0.2, 0.3, 0.6, 1].map((share) => tagAt(2, share))
  assert.ok(
    energy.every((t) => t === 'energy: 100 %'),
    energy.join(),
  )
  const big = [0.05, 0.2, 0.3, 1].map((share) => tagAt(0, share))
  assert.equal(big[0], 'big block: 100 %')
  assert.ok(big.at(-1) !== big[0])
  const small = [0.05, 0.2, 1].map((share) => tagAt(1, share))
  assert.equal(new Set(small).size, 3, small.join())
  const momentum = [0.05, 0.2, 1].map((share) => tagAt(3, share))
  assert.equal(momentum[0], 'mass × speed: −100 %')
  assert.match(momentum.at(-1), /^mass × speed: 1\d\d %$|^mass × speed: 100 %$/)
  check('same')
})

test('a big block that comes in twice as fast: the same hits, a circle twice as big, and both circles have a name', () => {
  blocks()
  pick(2)
  $('#show-me').onclick()
  pick(2)
  $('#show-me').onclick()
  assert.equal(ask(), 'The big block comes in twice as fast. Compared with before, how many hits are there?')
  assert.equal(s.fast, 2)
  assert.deepEqual(chips(), ['twice', 'the same', 'half', 'four times'])
  assert.equal(plan(31, 2).slot, plan(31).slot)
  const marks = []
  for (const [i, n] of [62, 31, 15.5, 124].entries()) {
    pick(i)
    assert.equal(hits(s.m), 31)
    const picture = lastPicture(() => film(1)),
      [mark] = guessWords(picture)
    assert.equal(mark.text, `your guess: ${chips()[i]}`)
    assert.deepEqual(guessOf(s, 31), { n, label: chips()[i], scale: 124 })
    marks.push(mark.x)
    assert.ok(seen().includes('speed 1') && seen().includes('speed 2'), 'both circles need a name')
  }
  assert.equal(new Set(marks).size, 4)
  assert.equal(words('#numbers').match(/Hits in all(\d+)/)[1], '31')
  // The next question starts again with the usual speed
  $('#show-me').onclick()
  assert.equal(s.fast, 1)
  check('fast')
})

// ── Hands ───────────────────────────────────────────────────────────────────
test('the mass: four buttons, a field for any mass from 1 to 1,000,000 kg, and notes for what does not work', () => {
  blocks()
  mass(10000)
  assert.equal(s.m, 10000)
  assert.equal(s.own, true)
  assert.match(words('#numbers'), /^1 kg and 10,000 kg/)
  assert.equal(
    ask(),
    'The big block weighs 10,000 kg now, 100 times as heavy as 100 kg. How many hits will there be?',
  )
  // The row at the top of the panel is short enough for 1,000,000 kg: "Big block 1,000,000 kg", as the group of the examples
  assert.match($('#panel').innerHTML, /<span>Big block<\/span><b id="name">/)
  assert.equal(words('#name'), '10,000 kg')
  mass(1000000)
  assert.equal(words('#name'), '1,000,000 kg')
  assert.equal(s.m, 1e6)
  const pressed = () => [1, 100, 10000, 1000000].map((n) => $('#m').value !== undefined && n)
  assert.ok(pressed())
  for (const [text, m] of [
    ['2.5', 2.5],
    ['3', 3],
    ['999,999', 999999],
    ['999.999', 999.999],
    ['1,000,000', 1e6],
    ['1e3', 1000],
    ['2,5', 2.5],
    ['1 000', 1000],
    ['2 500.5', 2500.5],
  ]) {
    type('#m', text)
    assert.equal(s.m, m, text)
    assert.equal($('#oops').hidden, true, text)
    $('#m').blur()
    assert.equal($('#m').value, m.toLocaleString('en-US'), text + ' as written')
    check('typed ' + text)
  }
  for (const [text, note] of [
    ['0.5', /at least 1 kg, as much as the small one/],
    ['0', /at least 1 kg/],
    ['1000001', /at most 1,000,000 kg/],
    ['2.5555', /at most 3 decimals/],
    ['five', /Type a number/],
  ]) {
    const before = s.m
    type('#m', text)
    assert.equal(s.m, before, text + ' must not change the mass')
    $('#m').blur()
    assert.equal($('#m').value, before.toLocaleString('en-US'), text + ' goes back')
  }
  for (const [text, note] of [
    ['0.5', 'The big block weighs at least 1 kg, as much as the small one.'],
    ['1000001', 'The big block weighs at most 1,000,000 kg.'],
    ['2.5555', 'Use at most 3 decimals, such as 2.5 or 999.999.'],
    ['1,000,000.5', 'The big block weighs at most 1,000,000 kg.'],
    // A weight is a plain number: the reader of formulas would ask for a sign, or for π/2, which this field does not take
    ['five', 'Type the weight in kg, such as 2.5 or 10,000.'],
    ['', 'Type the weight in kg, such as 2.5 or 10,000.'],
    ['Infinity', 'Type the weight in kg, such as 2.5 or 10,000.'],
    ['1,000,00', 'Type the weight in kg, such as 2.5 or 10,000.'],
    ['1.2.3', 'Type the weight in kg, such as 2.5 or 10,000.'],
    ['2 kg', 'Type the weight in kg, such as 2.5 or 10,000.'],
  ]) {
    type('#m', text)
    $('#m').onkeydown({ key: 'Enter', preventDefault() {} })
    assert.equal(words('#oops'), note, text)
  }
})

test('the hand on the big block: arrow keys go up and down the steps of 1, 2, 3 and 5, and the mass comes from where the hand is', () => {
  blocks()
  assert.equal(handles.length, 1)
  for (const [from, key, to] of [
    [100, 'ArrowUp', 200],
    [200, 'ArrowUp', 300],
    [300, 'ArrowUp', 500],
    [500, 'ArrowUp', 1000],
    [1000, 'ArrowDown', 500],
    [100, 'ArrowDown', 50],
    [2.5, 'ArrowUp', 3],
    [2.5, 'ArrowDown', 2],
    [1e6, 'ArrowUp', 1e6],
    [1, 'ArrowDown', 1],
    [999999, 'ArrowUp', 1e6],
    [1.5, 'ArrowDown', 1],
  ]) {
    blocks({ m: from })
    press(handles[0], key)
    assert.equal(s.m, to, `${from} ${key}`)
  }
  // Home and End go to the ends, and the page keys by a power of ten: four steps of 1, 2, 3 and 5
  for (const [from, key, to] of [
    [100, 'PageUp', 1000],
    [100, 'PageDown', 10],
    [3, 'PageUp', 30],
    [2000, 'PageUp', 20000],
    [500000, 'PageUp', 1e6],
    [5, 'PageDown', 1],
    [100, 'Home', 1],
    [100, 'End', 1e6],
  ]) {
    blocks({ m: from })
    press(handles[0], key)
    assert.equal(s.m, to, `${from} ${key}`)
  }
  // The first thing to drag says so, but nothing is heavier than the heaviest block
  for (const [m, said] of [
    [100, true],
    [999999, true],
    [1e6, false],
  ]) {
    placed.length = 0
    blocks({ m })
    assert.equal(seen().includes('heavier ↑'), said, m + ' kg')
  }
  // An arrow shows which way the heavy block comes from, until there is an answer
  for (const m of [1, 100, 1e6]) {
    blocks({ m })
    const gray = (picture) => picture.lines.some(({ color }) => color === '#9a99b3')
    assert.ok(gray(drawn(() => film(0))), m + ' kg has no arrow')
    pick(2)
    assert.ok(!gray(drawn(() => film(0.5))), m + ' kg: the arrow stays during the film')
  }
  // Where the hand is gives the mass: the block is as high as it is wide, and its width grows with the mass. The hand sits on the
  // top of the block, and the numbers of a hand have y upwards.
  for (const m of [1, 5, 100, 3000, 1e6])
    for (const [width, height] of [
      [639, 504],
      [390, 500],
    ]) {
      blocks({ m })
      size(width, height)
      const { floor } = layout(0)
      near(Math.log10(massAt(s, paper.H - (floor.base - wide(m) * floor.F)) / m), 0, 6)
    }
  size(800, 520)
})

test('a hand that takes the film over keeps what it has shown, and a new mass or the next question starts from a clean sheet', () => {
  // The film is still counting: nothing is shown yet when a hand moves the mass. The new mass has a question of its own.
  const tenThousand =
    'The big block weighs 10,000 kg now, 100 times as heavy as 100 kg. How many hits will there be?'
  blocks()
  film(0.2)
  mass(10000)
  assert.equal(s.t, 0)
  assert.equal(s.told, 0)
  assert.equal(ask(), tenThousand)
  assert.match(words('#numbers'), /Hits in all\?Angle α\?/)
  // An answer belongs to its mass: with another one, the card of the old answer is gone, and the new mass asks its own question
  // from a clean sheet (a card for 100 kg under a picture of 3 kg says 31.5 above a caption that says 6)
  for (const [hand, query] of [
    [() => mass(10000), 'heavy'],
    [() => type('#m', '3'), 'same'],
    [() => type('#m', '2.5'), 'same'],
    [() => press(handles[0], 'ArrowUp'), 'same'],
  ]) {
    blocks()
    pick(2)
    film(1)
    assert.equal(words('#ask-label'), 'You got it!')
    hand()
    assert.equal(words('#ask-label'), 'Guess first')
    assert.equal(s.query, query)
    assert.equal(s.told, 0)
    assert.ok(!/α ≈ 0\.0997/.test(words('#ask')))
    assert.equal(guessWords(lastPicture(() => film(0))).length, 0)
  }
  // After the count, a hand takes over, and what the film has shown stays, for a question that fits every mass
  blocks({ m: 2 })
  pick(2)
  film(0.8)
  press(handles[0], 'ArrowUp')
  assert.equal(s.m, 3)
  assert.equal(s.told, 1)
  assert.match(words('#numbers'), /^hits = ⌈π ÷ α⌉ − 1 = 5Hits in all5/)
  mass(1e6)
  assert.match(words('#numbers'), /Hits in all3141/)
  // Next while a film is half done: the next question starts from a clean sheet
  blocks()
  pick(2)
  film(0.4)
  $('#show-me').onclick()
  assert.equal(s.t, 0)
  assert.equal(s.told, 0)
  assert.equal(s.query, 'same')
  assert.match(words('#numbers'), /Hits in all\?/)
  assert.equal(guessWords(lastPicture(() => film(0))).length, 0)
  assert.ok(seen().includes('0'))
  // "Show me" with no answer chosen does the work of choosing
  blocks()
  $('#show-me').onclick()
  assert.equal(words('#ask-label'), 'You got it!')
  assert.equal(s.t, plan(31).end)
})

// ── The questions that follow ───────────────────────────────────────────────
test('the questions come one after the other: what stays the same, twice as fast, and two for the hands', () => {
  blocks()
  pick(2)
  assert.ok(solved())
  const order = []
  for (let i = 0; i < 4; i++) {
    $('#show-me').onclick()
    order.push(ask())
    if (chips().length) pick(chips().length === 4 && s.query === 'same' ? 2 : 1)
    if (s.query === 'fast') assert.equal(s.fast, 2)
  }
  assert.deepEqual(order.slice(0, 2), [
    'In every hit, something stays the same. What?',
    'The big block comes in twice as fast. Compared with before, how many hits are there?',
  ])
  assert.equal(order[2], 'Find a mass for the big block that gives exactly 5 hits.')
  // The first of the two for the hands: the picture shows everything, and a mass finds the answer
  blocks()
  pick(2)
  for (let i = 0; i < 2; i++) {
    $('#show-me').onclick()
    pick(2)
  }
  $('#show-me').onclick()
  assert.equal(ask(), 'Find a mass for the big block that gives exactly 5 hits.')
  assert.equal(s.told, 1)
  assert.equal(s.t, 0)
  assert.equal(s.fast, 1)
  assert.ok(!solved())
  assert.equal(words('#ask-label'), 'Try it yourself')
  for (const [m, hit] of [
    [1.894, false],
    [1.895, true],
    [2, true],
    [3, true],
    [3.001, false],
  ]) {
    type('#m', String(m))
    assert.equal(solved(), hit, String(m))
  }
  type('#m', '2')
  assert.equal(
    ask(),
    '5 hits for every mass from 1.9 kg up to 3 kg. With exactly 3 kg, π ÷ α = 6, a whole number.',
  )
  // "Show me" does it for people who do not know how
  blocks()
  pick(2)
  for (let i = 0; i < 2; i++) {
    $('#show-me').onclick()
    pick(2)
  }
  $('#show-me').onclick()
  assert.equal(ask(), 'Find a mass for the big block that gives exactly 5 hits.')
  $('#show-me').onclick()
  assert.equal(s.m, 2)
  assert.ok(solved())
  // The last one: the first digits of π
  $('#another').onclick()
  assert.equal(ask(), 'Which mass gives exactly 3141 hits, the first digits of π?')
  mass(1000000)
  assert.ok(solved())
  assert.equal(
    ask(),
    '3141 hits. For 1, 100, 10,000 and 1,000,000 kg: 3, 31, 314 and 3141, one more digit of π each time.',
  )
  // Then the next mass: 1 kg, with its own guess
  $('#another').onclick()
  assert.equal(ask(), 'Now both blocks weigh 1 kg. How many hits will there be?')
  assert.equal(s.m, 1)
  assert.equal(s.told, 0)
  check('questions')
})

test('every wrong answer says something true that can be checked, in at most 111 letters, and never scolds', () => {
  for (const [key, list] of Object.entries(bank)) {
    assert.equal(list.length, 4, key)
    assert.equal(list.filter(([, , right]) => right).length, 1, key)
    for (const [label, why, right] of list) {
      assert.ok(why.length <= 111, `${key} ${label}: ${why.length}`)
      assert.ok(!/!|never|stupid|wrong/i.test(why), why)
      assert.ok(!/ — | – /.test(why), why)
      if (!right) assert.ok(!/^(No|Not)\b/.test(why), why)
    }
  }
  // The reasons have numbers in them, and those numbers are true
  assert.match(bank.hits[2][1], /π ÷ α ≈ 31\.5/)
  near(half(100), 31.52, 2)
  near(angle(100), 0.0997, 4)
  assert.match(bank.heavy[2][1], /π ÷ α ≈ 314\.2/)
  near(half(1e4), 314.17, 2)
  assert.match(bank.hits[1][1], /π × 10 ≈ 31\.4\./)
  assert.equal(hits(100 ** 2), Math.floor(PI * 100))
})

// ── Words ───────────────────────────────────────────────────────────────────
test('the words: = only for exact numbers, ≈ for the others, and every scene of the film has its sentence', () => {
  const sentence = (m, share) => {
    blocks({ m, told: 0 })
    film(share)
    return said()
  }
  // 1 kg and 3 kg are the two masses with a whole π ÷ α
  const finished = (m) => {
    blocks({ m })
    film(1)
  }
  finished(1)
  assert.match(words('#numbers'), /^hits = ⌈π ÷ α⌉ − 1 = 3Hits in all3Angle α45°α in radians= π\/4π ÷ α= 4$/)
  assert.equal(said(), '3 hops of 2α fit round the circle, 4 do not, since π ÷ α = 4.')
  finished(3)
  assert.match(words('#numbers'), /Angle α30°α in radians= π\/6π ÷ α= 6$/)
  finished(100)
  assert.match(
    words('#numbers'),
    /^hits = ⌈π ÷ α⌉ − 1 = 31Hits in all31Angle α≈ 5\.71°α in radians≈ 0\.09967π ÷ α≈ 31\.52$/,
  )
  assert.equal(said(), '31 hops of 2α fit round the circle, 32 do not, since π ÷ α ≈ 31.52.')
  finished(2.5)
  assert.match(words('#numbers'), /≈ 0\.5\d+π ÷ α≈ 5\.57/)
  // The film, scene by scene
  const T = plan(31),
    scenes = [
      1,
      T.lead + 1,
      T.counted + 0.5,
      T.read + 0.5,
      T.circle + 0.7,
      T.circle + 1.4 + 0.7,
      T.hops + 1,
      T.fill + 2,
      T.angled + 2,
    ]
  assert.deepEqual(
    scenes.map((t) => sentence(100, t / T.end)),
    [
      'The heavy block slides in, and nothing slows it down.',
      'Count every hit: against the wall, and between the blocks.',
      'Forget the floor: each speed times the square root of its mass is a point on a circle.',
      'Left is negative. The big block goes left, the small one rests: the start is at the bottom.',
      'Hit 1, between the blocks: the point flips in a slanted mirror.',
      'Hit 2, against the wall: the point flips from left to right.',
      'Every hit keeps the energy, half the squared distance from the middle.',
      'The mirrors meet at α, the width of the wedge. A wall hit and a blocks hit turn the point by 2α.',
      '31 hops of 2α fit round the circle, 32 do not, since π ÷ α ≈ 31.52.',
    ],
  )
  assert.equal(sentence(100, (T.landed + 0.5) / T.end), '31 hits. Then the blocks part for good.')
  // Nothing says "hits" for one hit
  assert.equal(seen().includes('hit'), false)
  film(0)
  check('words')
})

test('the program is exact, and it prints what the tab says for 1, 100, 10,000 and the mass that is open', async () => {
  const { spawnSync } = await import('node:child_process')
  for (const m of [100, 3141, 2.5, 999999]) {
    blocks({ m })
    const code = blocksCode(s),
      run_ = spawnSync('python3', ['-I', '-c', code], { encoding: 'utf8' })
    assert.equal(run_.status, 0, run_.stderr)
    const lines = run_.stdout.trim().split('\n')
    assert.equal(lines.length, 4)
    for (const [i, big] of [1, 100, 10000, m === 100 ? 1000000 : m].entries()) {
      assert.match(
        lines[i],
        new RegExp(`^ *${big.toLocaleString('en-US')} kg: +${hits(big)} hits,`),
        lines[i],
      )
      assert.match(lines[i], new RegExp(`ceil\\(pi / alpha\\) - 1 = ${hits(big)}$`))
    }
  }
  assert.match(blocksCode({ m: 100 }), /def hits\(small, big\)/)
})

// ── What the words say is true ─────────────────────────────────────────────
// What the pen drew: lines (with the color that they were stroked in) and the small discs of the dots, while `work` runs
const drawn = (work) => {
  const { ctx } = paper,
    out = { lines: [], dots: [] }
  let now = [],
    at
  Object.assign(ctx, {
    beginPath: () => (now = []),
    moveTo: (x, y) => (at = [x, y]),
    lineTo: (x, y) => {
      now.push([...at, x, y])
      at = [x, y]
    },
    stroke: () => out.lines.push({ color: ctx.strokeStyle, width: ctx.lineWidth, segments: now }),
    arc: (x, y, r) => out.dots.push([x, y, r]),
  })
  work()
  for (const name of ['beginPath', 'moveTo', 'lineTo', 'stroke', 'arc']) delete ctx[name]
  return out
}

test('a mass just over 1 or 3 kg has π ÷ α just over a whole number, and the page does not write ≈ 6 and then round it up to 7', () => {
  for (const [m, n] of [
    [3.001, 6],
    [1.001, 4],
    [1.895, 5],
  ]) {
    assert.ok(half(m) > n && half(m) < n + 0.01, `${m}: ${half(m)}`)
    assert.equal(hits(m), n)
    blocks({ m })
    film(1)
    assert.match(words('#numbers'), new RegExp(`π ÷ α> ${n}$`), m + ' in the panel')
    assert.equal(said(), `${n} hops of 2α fit round the circle, ${n + 1} do not, since π ÷ α > ${n}.`)
    // At rest, after the film has been seen, the numbers are said aloud as well
    blocks({ m: 2 })
    pick(2)
    film(1)
    type('#m', String(m))
    assert.match(heard(), new RegExp(`π ÷ α is a little more than ${n}\\.`), m + ' said aloud')
  }
  // Other masses keep ≈ and two decimals, and 1 and 3 kg keep =
  blocks({ m: 3.01 })
  film(1)
  assert.match(words('#numbers'), /π ÷ α≈ 6\.01$/)
  blocks({ m: 3 })
  film(1)
  assert.match(words('#numbers'), /π ÷ α= 6$/)
})

test('what the wrong answers say about the speeds is true for every mass, 3 kg too', () => {
  // The small block starts at rest and the first hit gives it speed. The big block slows at the first hit, and a hit with the wall
  // leaves it alone. For 3 kg, the third hit is a pure turn round: no speed changes in it, so "in every hit" is never true.
  const speeds = (m, k) => {
    const [x, y] = place(m, k)
    return [Math.abs(sqrt(m) * x), Math.abs(y)]
  }
  for (const m of [1, 2, 2.5, 3, 4, 7, 100, 10000]) {
    const [small0, big0] = speeds(m, 0),
      [small1, big1] = speeds(m, 1)
    near(small0, 0, 12)
    assert.ok(small1 > 0, m + ' kg: the first hit gives the small block speed')
    assert.ok(big1 < big0, m + ' kg: the first hit slows the big block')
    for (let k = 2; k <= hits(m); k += 2) near(speeds(m, k)[1], speeds(m, k - 1)[1], 12)
  }
  const [a, b] = [speeds(3, 2), speeds(3, 3)]
  near(a[0], b[0], 12)
  near(a[1], b[1], 12)
  const [big, small] = bank.same
  for (const [, why] of [big, small]) assert.ok(!/every hit|only a hit with the wall/i.test(why), why)
})

test('in real time the hits crowd together in the middle, and the last gap is the longest', () => {
  // The big block goes from q[k] to q[k + 1] with the speed that it has after hit k (the speed at the start is 1)
  for (const m of [100, 10000]) {
    const r = run(m),
      gaps = Array.from({ length: r.N - 1 }, (_, i) => abs((r.q[i + 2] - r.q[i + 1]) / r.w[i + 1])),
      smallest = gaps.indexOf(Math.min(...gaps))
    assert.ok(
      smallest > r.N / 3 && smallest < (2 * r.N) / 3,
      `${m} kg: the smallest gap is hit ${smallest + 1}`,
    )
    assert.ok(gaps.at(-1) > 20 * Math.min(...gaps) && gaps.at(-1) > gaps[0], m + ' kg')
  }
})

test('the proof says why the count is ⌈π ÷ α⌉ − 1 and where the digits come from, and only what has been checked', () => {
  blocks()
  const page = $('#insight').innerHTML.replace(/<.*?>/g, ''),
    text = page.replaceAll('&lt;', '<')
  // The last step: N hops of 2α fit round the circle and N + 1 do not, and the last gap is not longer than 2α
  assert.match(text, /N hops of 2α fit round the circle and N \+ 1 do not: 2α · N < 2π ≤ 2α · \(N \+ 1\)/)
  assert.match(text, /The last gap, at the top, is not longer than 2α/)
  for (const m of [1, 3, 100, 10000]) {
    const N = hits(m),
      a = angle(m)
    assert.ok(2 * a * N < 2 * PI + 1e-9 && 2 * PI <= 2 * a * (N + 1) + 1e-9, m + ' kg')
  }
  // The mirrors: tan α from the direction of the slanted line, and the step to the digits
  assert.match(text, /across by the square root of the small mass and up by the square root of the big mass/)
  assert.match(text, /tan α = √\(small mass ÷ big mass\)/)
  assert.match(text, /For 100k kg, the square root of the mass is 10k, so tan α = 1\/10k/)
  assert.match(text, /The hits take turns for as long as the blocks meet/)
  // The reading of the circle, and the ideal world, are said before the guess
  assert.match(text, /A block that goes left counts as negative/)
  assert.match(text, /half of its squared distance from the middle/)
  // Nothing is said about more than was checked, and nothing wrong about real time
  assert.ok(
    !/Points 2α apart|closer and closer|real world|for ever[^y]|Each time the mass is 100 times larger/.test(
      text,
    ),
  )
  assert.match(text, /Nobody has proved that the digits of π go on like this for every k/)
  assert.match(text, /for k from 0 to 400/)
  assert.match(text, /all 9s, or very nearly/)
  assert.match(text, /If the heavy block weighs 1 kg, there are 3 hits. For 100 kg there are 31/)
  assert.match(text, /π × 10 ≈ 31\.42|10π ≈ 31\.42/)
  // The numbers in it: 31.4, 314.2 and 3141.6 are π · 10k, and the formula is the whole part of it
  near(PI * 10, 31.4, 1)
  near(PI * 100, 314.2, 1)
  near(PI * 1000, 3141.6, 1)
  for (const k of [1, 2, 3]) assert.equal(hits(100 ** k), Math.floor(PI * 10 ** k))
  near(PI * 10, 31.42, 2)
})

test('the ideal world is said on the first screen and in the first question, and the numbers of hits are written as 3141 everywhere', () => {
  blocks()
  assert.match(ask(), /No friction, and nothing is lost in a hit\./)
  assert.match(said(), /No friction, and nothing is lost in a hit\.$/)
  film(0.05)
  assert.equal(said(), 'The heavy block slides in, and nothing slows it down.')
  // 3141, not 3,141: the digits of π are not hidden by a comma
  const everything = [...Object.values(bank)].flat().flat().join(' ') + $('#insight').innerHTML
  assert.ok(!/3,141/.test(everything))
  blocks({ m: 1e6 })
  film(1)
  assert.match(words('#numbers'), /Hits in all3141/)
})

test('the pictures of 10,000 and 1,000,000 kg show the hops in a lens, and the lens says how much it magnifies', () => {
  for (const m of [10000, 1e6]) {
    blocks({ m, told: 1 })
    placed.length = 0
    const list = drawn(() => film(1)).dots.filter(([, , r]) => r === 3.6)
    assert.ok(list.length >= 8, `${m} kg: ${list.length} dots in the lenses`)
    // The dots of the first hops, in the lens at the bottom, are far enough apart to be seen: a hop of 2α is about 18 pixels in it
    // (the last gap, in the lens at the top, can be as short as it likes)
    const bottom = list.filter(([, y]) => y > layout(1).ring.cy),
      gaps = bottom.flatMap((a, i) => bottom.slice(i + 1).map((b) => hypot(a[0] - b[0], a[1] - b[1])))
    assert.ok(bottom.length >= 4 && Math.min(...gaps) > 10, `${m} kg: ${Math.min(...gaps)}`)
    const label = seen().find((t) => /^× \d/.test(t)),
      pixels = +label?.slice(2) * 2 * angle(m) * layout(1).ring.R
    assert.ok(pixels > 14 && pixels < 24, `${m} kg: ${label} makes a hop ${pixels} pixels long`)
  }
  // 100 kg is as before: a hop is 20 pixels, there is no lens
  blocks({ m: 100, told: 1 })
  placed.length = 0
  assert.equal(drawn(() => film(1)).dots.filter(([, , r]) => r === 3.6).length, 0)
  assert.ok(!seen().some((t) => /^× \d/.test(t)))
  // The lens comes in with the first hops, and the one at the top with the angle
  const T = plan(3141),
    at = (t) => look({ m: 1e6, fast: 1, told: 0 }, true, t)
  assert.equal(at(T.counted + 1).lens, 0)
  assert.equal(at(T.circle + 1).lens, 1)
  assert.equal(at(T.fill + 0.2).angle, 0)
})

test('the line of the floor stops before the number and its bar on a narrow paper, so that no text lies on it', () => {
  for (const [width, height] of [
    [330, 423],
    [360, 440],
    [400, 460],
  ]) {
    blocks()
    pick(1)
    size(width, height)
    for (const share of [0.8, 1]) {
      const { lines } = drawn(() => film(share)),
        [, , end] = lines.find(({ color, width }) => color === '#aeadc4' && width === 1.8).segments[0],
        L = layout(1)
      assert.ok(!L.row && look(s, true, share * plan(31).end).split === 1)
      assert.ok(
        end < L.floor.count[0],
        `${width}: the floor goes to ${end}, the number starts at ${L.floor.count[0]}`,
      )
    }
  }
  size(800, 520)
})

// ── Nothing touches ─────────────────────────────────────────────────────────
// The texts of a picture, as boxes. The pen of the test measures every letter as 8 pixels, so the width comes from the size.
const boxes = (from) =>
    placed
      .slice(from)
      .filter(({ alpha, font }) => alpha > 0.5 && +/(\d+(?:\.\d+)?)px/.exec(font)[1] < 30)
      .map(({ text, x, y, font, align }) => {
        const size = +/(\d+(?:\.\d+)?)px/.exec(font)[1],
          wide = 0.52 * size * text.length,
          left = align === 'left' ? x : align === 'right' ? x - wide : x - wide / 2
        return { text, left, right: left + wide, top: y - size / 2, bottom: y + size / 2 }
      }),
  touch = (a, b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom

test('no two words on the paper touch, at every moment of the film, for a laptop, a tablet and two phones', () => {
  for (const [width, height, above, below] of [
    [639, 498, 54, 62],
    [400, 460, 54, 62],
    [360, 440, 88, 74],
    [330, 423, 88, 74],
  ])
    for (const m of [1, 3, 100, 1e4, 1e6]) {
      blocks({ m })
      pick(m === 100 ? 1 : 0)
      $('#graph').querySelector = (what) => ({ offsetHeight: what === '.draw-tools' ? above : below })
      size(width, height)
      for (let share = 0; share <= 1.0001; share += 0.02) {
        const from = placed.length
        film(Math.min(1, share))
        const list = boxes(from).filter((b) => !/^[0-9]$/.test(b.text))
        for (const [i, a] of list.entries()) {
          assert.ok(
            a.left >= -1 && a.right <= width + 1 && a.top >= 0 && a.bottom <= height,
            `${a.text} is off the paper`,
          )
          for (const b of list.slice(i + 1))
            assert.ok(
              !touch(a, b),
              `${m} kg on ${width}x${height} at ${share.toFixed(2)}: "${a.text}" touches "${b.text}"`,
            )
        }
      }
    }
  size(800, 520)
})

test('the page fits a phone and the pen gets no strange number, at every moment of every film', () => {
  for (const [width, height] of [
    [390, 500],
    [330, 423],
    [639, 498],
    [1100, 700],
  ]) {
    for (const m of [1, 2.5, 100, 1e6]) {
      blocks({ m })
      size(width, height)
      for (const share of [0, 0.05, 0.1, 0.2, 0.3, 0.34, 0.4, 0.5, 0.7, 0.8, 0.9, 1]) {
        film(share)
        check(`${m} kg at ${share} on ${width}`)
      }
      film(0)
    }
  }
  size(800, 520)
})
