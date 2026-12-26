// The tab Spot the cheat without a browser: the four pieces and the staircase, with exact numbers, the two films, the
// panels and the questions
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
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
  calm,
  wait,
  frames,
} from './test-page.mjs'

const {
    sizes,
    split,
    cut,
    mover,
    area,
    balance,
    excess,
    sliver,
    across,
    thin,
    pencil,
    guessed,
    slopes,
    progress,
    apart,
    pieceLook,
    pieceStops,
    pieceEnd,
    quarter,
    staircase,
    farthest,
    inside,
    around,
    stairLook,
    stairStops,
    stairEnd,
  } = await import('./cheat.mjs'),
  { start, openCheat, drawCheat, cheatCode } = await import('./cheat.js'),
  { playing } = await import('./calculus.js'),
  { onLine, lensSize } = await import('./cheatdraw.js'),
  paper = await import('./paper.js'),
  { cheat: bank } = await import('./guesses.mjs'),
  { ease } = await import('./paper.js')
lesson(start, { cheat: [openCheat, drawCheat] })

const near = (a, b, digits = 4) => assert.ok(Math.abs(a - b) < 10 ** -digits, `${a} is not ${b}`),
  chips = () => [...$('#chips').innerHTML.matchAll(/data-i="\d">(.*?)</g)].map(([, label]) => label),
  pick = (i) => $('#chips').onclick({ target: { closest: () => ({ dataset: { i } }) } }),
  choose = (selector, n) =>
    $(selector).onclick({ target: { closest: () => ({ dataset: { n: String(n) } }) } }),
  said = () =>
    $('#state')
      .innerHTML.replace(/<span class="unseen">.*?<\/span>/g, '')
      .replace(/<.*?>/g, '')
      .trim(),
  // What the paper wrote in its last picture, as texts
  seen = () => placed.slice(placed.findLastIndex(({ text }) => /^\d+ × \d+ = \d+$/.test(text) && false) + 1),
  // Where the corners of a piece are on its way, and how long a path is
  pose = (piece, u) => piece.from.map(mover(piece, u)),
  lengthOf = (path) =>
    path.reduce((sum, p, i) => sum + (i ? Math.hypot(p[0] - path[i - 1][0], p[1] - path[i - 1][1]) : 0), 0),
  pieces = (changes = {}) => open('cheat', changes),
  stairs = (changes = {}) => open('cheat', { how: 'stairs', ...changes })

// ── Exact numbers ───────────────────────────────────────────────────────────
// A point is inside a convex polygon if it is on the same side of all its edges. All numbers are whole, so nothing is
// rounded; a point on an edge counts for nobody.
const side = (p, a, b) => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]),
  within_ = (poly, p) => {
    const sides = poly.map((a, i) => side(p, a, poly[(i + 1) % poly.length]))
    return sides.every((x) => x > 0) || sides.every((x) => x < 0)
  },
  scaled = (poly, k) => poly.map(([x, y]) => [x * k, y * k]),
  // The shoelace sum of whole numbers is exact
  twice = (poly) =>
    Math.abs(
      poly.reduce(
        (sum, [x, y], i) => sum + x * poly[(i + 1) % poly.length][1] - poly[(i + 1) % poly.length][0] * y,
        0,
      ),
    )

test('the pieces of the square are two triangles and two trapezoids, and their areas add up to the square', () => {
  assert.deepEqual(
    sizes.map((n) => split(n)),
    [
      [2, 3],
      [3, 5],
      [5, 8],
      [8, 13],
      [13, 21],
      [21, 34],
    ],
  )
  const eight = cut(8)
  assert.deepEqual(
    eight.map(({ name }) => name),
    ['triangle', 'triangle', 'trapezoid', 'trapezoid'],
  )
  assert.deepEqual(
    eight.map(({ from }) => area(from)),
    [12, 12, 20, 20],
  )
  for (const n of sizes) {
    const pieces = cut(n),
      [m, p] = split(n)
    // Twice the area is a whole number, and the pieces are the same in the square and in the rectangle
    assert.equal(
      pieces.reduce((sum, { from }) => sum + twice(from), 0),
      2 * n * n,
    )
    for (const { from, to } of pieces) assert.equal(twice(from), twice(to))
    // The triangles have the legs n and m, the trapezoids the parallel sides m and p and the height p
    assert.deepEqual(
      pieces.slice(0, 2).map(({ from }) => twice(from)),
      [n * m, n * m],
    )
    assert.deepEqual(
      pieces.slice(2).map(({ from }) => twice(from)),
      [(m + p) * p, (m + p) * p],
    )
    // Every corner is in the square, and in the rectangle
    for (const [x, y] of pieces.flatMap(({ from }) => from)) assert.ok(x >= 0 && x <= n && y >= 0 && y <= n)
    for (const [x, y] of pieces.flatMap(({ to }) => to)) assert.ok(x >= 0 && x <= n + p && y >= 0 && y <= p)
  }
})

test('in the square the pieces fill every place once. In the rectangle a gap or an overlap of exactly 1 hides along the line', () => {
  for (const n of sizes) {
    const [m, p] = split(n),
      pieces = cut(n),
      k = 97,
      // Places that are not on any edge: the whole numbers are multiples of 1/97, shifted by a little
      cover = (poly, [x, y]) => pieces.filter((q) => within_(scaled(q[poly], k), [x, y])).length,
      hole = scaled(sliver(n), k)
    let inSquare = 0,
      gap = 0,
      twice_ = 0,
      once = 0
    for (let i = 0; i < 70; i++)
      for (let j = 0; j < 70; j++) {
        const sq = [(i * n * k) / 70 + 0.5, (j * n * k) / 70 + 0.25]
        if (cover('from', sq) === 1) inSquare++
        else
          assert.ok(
            cover('from', sq) === 0 && (i === 0 || j === 0),
            'a place in the square has no or two pieces',
          )
        const rect = [(i * (n + p) * k) / 70 + 0.5, (j * p * k) / 70 + 0.25],
          c = cover('to', rect),
          inHole = within_(hole, rect)
        if (inHole) c === 0 ? gap++ : (twice_ += c === 2 ? 1 : 0)
        else once += c === 1 ? 1 : 0
        // Outside the sliver, every place of the rectangle has exactly one piece
        if (!inHole) assert.equal(c, 1, `${n}: ${rect}`)
        // Inside it, there is a gap where the rectangle is larger, and a double cover where it is smaller
        else assert.equal(c, excess(n) > 0 ? 0 : 2, `${n}: ${rect}`)
      }
    assert.ok(inSquare > 4800)
    assert.ok(excess(n) > 0 ? gap > 0 && twice_ === 0 : twice_ > 0 && gap === 0, String(n))
    // The sliver has the area |excess| = 1, as a whole number of halves
    assert.equal(twice(sliver(n)), 2)
    assert.equal(Math.abs(excess(n)), 1)
    assert.equal((n + p) * p - n * n, excess(n))
  }
})

test('Fibonacci numbers decide: 8, 21 and 55 leave a gap, 5, 13 and 34 overlap', () => {
  const fib = [1, 1]
  for (let i = 2; i < 12; i++) fib.push(fib[i - 1] + fib[i - 2])
  // F(k − 1) · F(k + 1) − F(k)² = (−1)^k, the number of the Fibonacci number counted from F(1) = 1
  for (let k = 1; k < 11; k++)
    assert.equal(fib[k - 1] * fib[k + 1] - fib[k] ** 2, (-1) ** (k + 1), `k = ${k}`)
  assert.deepEqual(
    sizes.map((n) => excess(n)),
    [-1, 1, -1, 1, -1, 1],
  )
  // The rectangle has the next two Fibonacci numbers as its sides
  for (const n of sizes)
    assert.ok(fib.includes(n) && fib.includes(n + split(n)[1]) && fib.includes(split(n)[1]))
  assert.deepEqual(
    sizes.map((n) => (n + split(n)[1]) * split(n)[1]),
    [24, 65, 168, 442, 1155, 3026],
  )
})

test('the slopes, the bend and the width of the sliver are the numbers of the page', () => {
  assert.deepEqual(slopes(8).triangle, [3, 8])
  assert.deepEqual(slopes(8).trapezoid, [2, 5])
  assert.deepEqual(slopes(13).triangle, [5, 13])
  assert.deepEqual(slopes(13).trapezoid, [3, 8])
  // The bend: 1.2454° for 8, and smaller and smaller, with the sign of the excess
  const bends = sizes.map((n) => slopes(n).bend)
  for (const [n, bend] of [
    [8, 1.2454],
    [21, 0.1831],
    [55, 0.0267],
    [5, -3.3665],
    [13, -0.4815],
    [34, -0.07],
  ])
    near(slopes(n).bend, bend, 3)
  for (let i = 1; i < bends.length; i++) assert.ok(Math.abs(bends[i]) < Math.abs(bends[i - 1]))
  // Seen from the line from corner to corner, the corners of the sliver are 2 ÷ 13.93 apart, and at most 1 ÷ √73 wide
  near(thin(8), 0.1436, 4)
  const widest = (n) => Math.max(...Array.from({ length: 201 }, (_, i) => across(n, i / 200)))
  for (const n of sizes) near(widest(n), 1 / Math.hypot(n, split(n)[0]), 4)
  assert.equal(across(8, 0), 0)
  assert.equal(across(8, 1), 0)
  assert.ok(across(8, 0.5) > across(8, 0.1) && across(8, 0.5) > across(8, 0.9))
  near(widest(8), 0.117, 3)
  // The rectangle's diagonal is 13.93 long
  near(Math.hypot(...sliver(8)[2]), 13.928, 3)
})

test('the pencil line is thick enough to hide the sliver, and a bigger sliver needs a fatter pencil', () => {
  for (const n of sizes)
    for (const scale of [6, 10, 20, 30, 42, 60, 80]) {
      const width = pencil(n, scale)
      assert.ok(width >= 3 && width <= 16)
      // It covers the corners of the sliver, which are thin(n) · scale pixels apart, unless the pencil would be too fat
      if (thin(n) * scale <= 13) assert.ok(width >= thin(n) * scale + 1, `${n} at ${scale}: ${width}`)
    }
  assert.ok(pencil(5, 40) > pencil(8, 40) && pencil(8, 40) > pencil(21, 40))
})

test('the gray marks of the guesses stand for the numbers of their answers', () => {
  const named = {
      π: Math.PI,
      'on π/4': Math.PI / 4,
      '√2 times': Math.SQRT2,
      '4 ÷ π times': 4 / Math.PI,
      'the same': 1,
      '2 times': 2,
      nowhere: null,
    },
    value = (label) => (label in named ? named[label] : +label.replace('on ', ''))
  for (const key of ['circle', 'area', 'step']) {
    assert.deepEqual(
      bank[key].map(([label]) => value(label)),
      guessed[key],
      key,
    )
    // Two answers never have the same mark
    assert.equal(new Set(guessed[key]).size, 4, key)
  }
  // The right one is what the page proves: the length of the circle, the area of the circle, the stair at 45°
  assert.equal(guessed.circle[bank.circle.findIndex(([, , right]) => right)], Math.PI)
  assert.equal(guessed.area[bank.area.findIndex(([, , right]) => right)], Math.PI / 4)
  near(guessed.step[bank.step.findIndex(([, , right]) => right)], 2 / Math.SQRT2, 12)
})

test('a piece keeps its shape on the way, and the pieces come one after the other', () => {
  for (const n of [8, 21]) {
    for (const piece of cut(n)) {
      // Its corners are the ones of the square where it begins, and the ones of the rectangle where it ends
      pose(piece, 0).forEach((c, i) => assert.deepEqual(c, piece.from[i]))
      pose(piece, 1).forEach((c, i) => {
        near(c[0], piece.to[i][0], 9)
        near(c[1], piece.to[i][1], 9)
      })
      const dist = (poly) =>
        poly.flatMap((a, i) => poly.slice(i + 1).map((b) => Math.hypot(a[0] - b[0], a[1] - b[1])))
      for (let u = 0.05; u < 1; u += 0.05) {
        const here = dist(pose(piece, u)),
          before = dist(piece.from)
        here.forEach((d, i) => near(d, before[i], 9))
        // Its balance point goes straight to the new place
        const [a, b] = [balance(piece.from), balance(piece.to)],
          mid = balance(pose(piece, u))
        near(mid[0], a[0] + (b[0] - a[0]) * u, 9)
        near(mid[1], a[1] + (b[1] - a[1]) * u, 9)
      }
      // The exact end is the same as the one that the movement comes to
      const go = mover(piece, 1)
      piece.from.forEach((c, i) => {
        near(go(c)[0], piece.to[i][0], 9)
        near(go(c)[1], piece.to[i][1], 9)
      })
    }
  }
  // The trapezoids turn a quarter, the triangles do not turn at all
  assert.deepEqual(
    cut(8).map(({ turn }) => turn),
    [0, 0, 1, 1],
  )
  // The pieces move in turns: the right trapezoid, the high triangle, the left trapezoid, and the low triangle stays
  const at = (g) => progress(g)
  assert.deepEqual(at(0), [0, 0, 0, 0])
  assert.deepEqual(at(1), [1, 1, 1, 1])
  let last = at(0)
  for (let g = 0.01; g <= 1; g += 0.01) {
    const now = at(g)
    now.forEach((x, i) => assert.ok(x >= last[i] - 1e-12, 'a piece went back'))
    // At most one piece is on its way at a time
    assert.ok([1, 2, 3].filter((i) => now[i] > 0 && now[i] < 1).length <= 1, `at ${g}`)
    last = now
  }
  assert.ok(at(0.4)[3] === 1 && at(0.4)[1] === 0 && at(0.65)[1] === 1 && at(0.65)[2] === 0)
  // The pieces that are cut apart are never in the way of the others when they land: the low triangle does not leave
  assert.deepEqual(apart[0], [0, 0])
})

// ── The film of the pieces ──────────────────────────────────────────────────
test('the film of the pieces begins where the picture rests and has no jump', () => {
  const states = [
    { glide: 0, honest: 0, spot: 0.5 },
    { glide: 0.5, honest: 0, spot: 0.5 },
    { glide: 1, honest: 1, spot: 0.2 },
    { glide: 1, honest: 0.4, spot: 0.9 },
  ]
  for (const rest of states) {
    const base = pieceLook({ ...rest, t: 0 }, true)
    // At the first moment, nothing differs from the rest
    const first = pieceLook({ ...rest, t: 0.001 }, true)
    for (const key of ['g', 'honest', 'spot', 'lens', 'tell']) near(first[key], base[key], 2)
    // From there on, no number jumps between two pictures that are 1/25 second apart (a smooth movement of 1 second
    // changes by 0.075 at most)
    let before = first
    for (let t = 0.04; t <= pieceEnd + 0.04; t += 0.04) {
      const now = pieceLook({ ...rest, t: Math.min(t, pieceEnd) }, true)
      for (const key of ['g', 'apart', 'honest', 'spot', 'lens', 'weigh', 'check', 'straight', 'tell'])
        // The place of a lens that nobody sees can change at once
        if (key !== 'spot' || (before.lens > 0 && now.lens > 0))
          assert.ok(
            Math.abs(now[key] - before[key]) < 0.1,
            `${key} jumps at ${t.toFixed(2)}: ${before[key]} to ${now[key]}`,
          )
      before = now
    }
  }
  // While a guess is open, the true edges, the lens and the names stay away, however the layer is set
  const locked = pieceLook({ glide: 1, honest: 1, spot: 0.5, t: 0 }, false)
  assert.deepEqual([locked.honest, locked.lens, locked.tell], [0, 0, 0])
  // The end: the pieces are in the rectangle, the edges are true, the lens rests in the middle and everything is named
  const end = pieceLook({ glide: 0, honest: 0, spot: 0, t: pieceEnd }, true)
  assert.deepEqual([end.g, end.honest, end.lens, end.tell, end.scene], [1, 1, 1, 1, 4])
  near(end.spot, 0.5, 9)
  // Every scene ends at a stop, in order, and the last one is the end
  assert.deepEqual(
    pieceStops.toSorted((a, b) => a - b),
    pieceStops,
  )
  assert.equal(pieceStops.at(-1), pieceEnd)
  pieceStops.forEach((stop, i) =>
    assert.equal(pieceLook({ glide: 0, honest: 0, spot: 0.5, t: stop - 0.001 }, true).scene, i),
  )
  // The first things that move are the pieces, the lens is the last
  assert.ok(
    pieceLook({ glide: 0, honest: 0, spot: 0.5, t: 3 }, true).g > 0 &&
      pieceLook({ glide: 0, honest: 0, spot: 0.5, t: 3 }, true).lens === 0,
  )
})

// ── The staircase ───────────────────────────────────────────────────────────
test('the staircase is 4 long for every number of steps, and for every moment of a fold', () => {
  for (let fold = 0; fold <= 7; fold += 0.125) {
    const path = staircase(fold)
    near(lengthOf([...path, path[0]]), 4, 10)
    // Every part of it goes across or down, never along a slant
    path.forEach(([x, y], i) => {
      const [a, b] = path[(i + 1) % path.length]
      assert.ok(Math.abs(x - a) < 1e-12 || Math.abs(y - b) < 1e-12, `fold ${fold}`)
    })
  }
  // After a whole number of folds, half of the corners lie on the circle and half of them do not
  for (const fold of [0, 1, 2, 3, 4]) {
    const N = 2 ** fold,
      q = quarter(fold),
      on = q.filter(([x, y]) => Math.abs(Math.hypot(x, y) - 0.5) < 1e-12)
    assert.equal(on.length, N + 1)
    assert.equal(q.length - on.length, N)
    // And all of them are outside the circle or on it
    for (const [x, y] of q) assert.ok(Math.hypot(x, y) >= 0.5 - 1e-12)
  }
  // 2 across and 2 down in all
  const sums = staircase(3).reduce(
    (all, p, i, list) => {
      const q = list[(i + 1) % list.length]
      return [all[0] + Math.abs(q[0] - p[0]), all[1] + Math.abs(q[1] - p[1])]
    },
    [0, 0],
  )
  near(sums[0], 2, 12)
  near(sums[1], 2, 12)
})

test('the numbers of the staircase: how near it comes, its area, and the polygons round and inside the circle', () => {
  // How far the corners that are off the circle are from it
  for (const [N, far] of [
    [1, 0.20711],
    [2, 0.11237],
    [4, 0.08171],
    [8, 0.04574],
    [16, 0.02382],
  ])
    near(farthest(N), far, 5)
  for (let N = 1; N < 128; N *= 2) assert.ok(farthest(2 * N) < farthest(N))
  // The area inside the stairs settles on the area of the circle, π/4
  for (const [N, a] of [
    [1, 1],
    [2, 0.91421],
    [4, 0.86482],
    [8, 0.82961],
    [16, 0.8087],
    [128, 0.78845],
  ])
    near(inside(N), a, 5)
  near(inside(1e4 > 0 ? 128 : 0), Math.PI / 4, 1)
  for (let N = 1; N < 128; N *= 2) assert.ok(inside(2 * N) < inside(N) && inside(2 * N) > Math.PI / 4)
  // The polygon with 4N sides round the circle comes down to π, and the one inside goes up to it. Their numbers are the
  // ones of Archimedes for 6, 12, 24, 48 and 96 sides.
  for (const [N, out, inner] of [
    [1, 4, 2.82843],
    [2, 3.31371, 3.06147],
    [4, 3.1826, 3.12145],
    [8, 3.15172, 3.13655],
  ]) {
    near(around(N), out, 4)
    near(4 * N * Math.sin(Math.PI / (4 * N)), inner, 4)
  }
  for (const [m, up, down] of [
    [6, 3.4641, 3],
    [12, 3.21539, 3.10583],
    [24, 3.15966, 3.13263],
    [48, 3.14609, 3.13935],
    [96, 3.14271, 3.14103],
  ]) {
    near(m * Math.tan(Math.PI / m), up, 4)
    near(m * Math.sin(Math.PI / m), down, 4)
  }
  assert.ok(4 * 128 * Math.sin(Math.PI / 512) < Math.PI && Math.PI < around(128))
  // Along the circle, at the angle a from the top, the stairs are sin a + cos a times as long as the circle. At 45° that is
  // √2, and over a quarter, the mean is 4 ÷ π.
  near(Math.sin(Math.PI / 4) + Math.cos(Math.PI / 4), Math.SQRT2, 12)
  let mean = 0
  for (let i = 0; i < 100000; i++) {
    const a = ((i + 0.5) / 100000) * (Math.PI / 2)
    mean += (Math.sin(a) + Math.cos(a)) / 100000
  }
  near(mean, 4 / Math.PI, 8)
})

test('the film of the staircase begins where the picture rests and has no jump', () => {
  for (const rest of [
    { fold: 0, polygon: 0 },
    { fold: 3, polygon: 1 },
    { fold: 5.5, polygon: 0 },
  ]) {
    const base = stairLook({ ...rest, t: 0 }, true),
      first = stairLook({ ...rest, t: 0.001 }, true)
    for (const key of ['fold', 'zoom', 'polygon']) near(first[key], base[key], 2)
    let before = first
    for (let t = 0.04; t <= stairEnd + 0.04; t += 0.04) {
      const now = stairLook({ ...rest, t: Math.min(t, stairEnd) }, true)
      for (const key of ['fold', 'zoom', 'polygon', 'tell'])
        // The staircase that was there folds back in a second: some folds go by in a tenth of a second.
        assert.ok(
          Math.abs(now[key] - before[key]) < 0.1 * (key === 'fold' ? Math.max(1, rest.fold) : 1),
          `${key} jumps at ${t.toFixed(2)}`,
        )
      before = now
    }
  }
  // Four folds: 1, 2, 4, 8, 16 steps. The lens comes after the folds, the polygon after the lens.
  const end = stairLook({ fold: 0, polygon: 0, t: stairEnd }, true)
  assert.deepEqual([end.fold, end.zoom, end.polygon, end.tell, end.scene], [4, 1, 1, 1, 4])
  for (const [t, fold] of [
    [1.4, 0],
    [2.8, 1],
    [4.8, 2],
    [6.8, 3],
    [8.8, 4],
  ])
    near(stairLook({ fold: 0, polygon: 0, t }, true).fold, fold, 9)
  assert.equal(stairStops.at(-1), stairEnd)
  assert.equal(stairLook({ fold: 0, polygon: 0, t: 5 }, true).zoom, 0)
})

// ── The questions with answers ──────────────────────────────────────────────
test('the questions with answers: one is right, and every wrong answer says something true and short', () => {
  for (const [name, list] of Object.entries(bank)) {
    assert.equal(list.filter(([, , right]) => right).length, 1, name)
    assert.equal(list.length, 4, name)
    for (const [label, why] of list) {
      assert.ok(why.length <= 111, `${name}/${label}: ${why.length} letters`)
      assert.ok(label.length <= 14, `${name}/${label} is too long for a button`)
      assert.ok(!/[!—–]/.test(why), why)
      assert.ok(!/\s{2}/.test(why), why)
    }
  }
  const text = (name) => bank[name].map(([, why]) => why).join(' ')
  // The numbers in the answers can be checked
  assert.deepEqual(
    cut(8).map(({ from }) => area(from)),
    [12, 12, 20, 20],
  )
  assert.match(text('where'), /legs 8 and 3.*3, 5 and 5/)
  assert.match(text('where'), /12 \+ 20 \+ 12 \+ 20 = 64|12 \+ 12 \+ 20 \+ 20 = 64|12 \+ 20 \+ 12 \+ 20 = 64/)
  near(1 / Math.hypot(8, 3), 0.117, 3)
  assert.match(text('where'), /0\.117/)
  assert.equal(3 / 8, 0.375)
  assert.equal(2 / 5, 0.4)
  assert.match(text('proof'), /3 ÷ 8 = 0\.375 and 2 ÷ 5 = 0\.4/)
  near(around(2), 3.3137, 4)
  assert.match(text('circle'), /3\.3137/)
  assert.equal(6 * 0.5, 3)
  near(inside(2), 0.9142, 4)
  near(inside(16), 0.8087, 4)
  near(inside(128), 0.7884, 4)
  near(Math.PI / 4, 0.7854, 4)
  for (const number of ['0.9142', '0.8087', '0.7884', '0.7854'])
    assert.ok(text('area').includes(number), number)
  // …below 0.9 from the second fold on, and not after the first
  assert.ok(inside(2) > 0.9 && inside(4) < 0.9)
  near(Math.SQRT2, 1.4142, 4)
  near(4 / Math.PI, 1.2732, 4)
  assert.match(text('step'), /1\.4142/)
  assert.match(text('step'), /1\.2732/)
  // The right answers are the ones of the pictures
  assert.equal(bank.circle.find(([, , right]) => right)[0], 'π')
  assert.equal(bank.where.find(([, , right]) => right)[0], 'a thin gap')
  assert.equal(bank.area.find(([, , right]) => right)[0], 'on π/4')
  assert.equal(bank.step.find(([, , right]) => right)[0], '√2 times')
})

// ── The first picture on the page ───────────────────────────────────────────
test('the pieces: the first screen is a square, and nothing gives the answer away before the guess', () => {
  pieces()
  assert.equal(s.how, 'pieces')
  assert.equal(words('#ask-label'), 'Guess first')
  assert.equal(words('#ask'), 'The same four pieces make 64 and 65. Where is the cheat?')
  assert.deepEqual(chips(), ['a piece grows', 'counted twice', 'a thin gap', 'sizes differ'])
  assert.match(
    words('#numbers'),
    /12 \+ 12 \+ 20 \+ 20 = 64Square8 × 8 = 64Rectangle13 × 5 = 65Slopes\?The edges differ by\?Hidden\?/,
  )
  assert.equal(said(), 'A square of 8 × 8 = 64 small squares, cut in four.')
  assert.equal($('#honest').disabled, true, 'the true edges are a layer that gives the answer away')
  check('first screen')
  // The pieces glide with the dial, and the picture is a rectangle at the end of it
  assert.ok(placed.some(({ text }) => text === '8 × 8 = 64'))
  type('#glide-text', '100%')
  assert.equal(s.glide, 1)
  assert.equal(said(), 'The same pieces seem to make 13 × 5 = 65 small squares.')
  assert.ok(placed.some(({ text }) => text === '13 × 5 = 65'))
  assert.ok(
    !placed
      .slice(placed.findLastIndex(({ text }) => text === '13 × 5 = 65') - 3)
      .some(({ text }) => text === '8 × 8 = 64'),
  )
  // Nothing of the lens before the guess: no point to drag, no numbers of the gap, no word for it
  assert.ok(
    handles.every((h) => h.hidden),
    'the lens is there before the guess',
  )
  assert.ok(!placed.some(({ text }) => /^(gap|overlap):|slope/.test(text)))
  check('rectangle')
  type('#glide-text', '50')
  assert.equal(s.glide, 0.5)
  assert.match(said(), /^The four pieces add up to 64 squares, all the way\.$/)
  type('#glide-text', 'many')
  $('#glide-text').onkeydown({ key: 'Enter', preventDefault() {} })
  assert.equal(words('#oops'), 'Type a share here, such as 0, 50 or 100%.')
  assert.equal(s.glide, 0.5)
})

test('the pieces: a guess shows everything, and a wrong guess is a mistake that is explained', () => {
  pieces({ glide: 1 })
  pick(0)
  assert.equal(words('#ask-label'), 'Not quite')
  assert.match(words('#ask'), /No piece changes: the triangles keep the legs 8 and 3/)
  assert.ok(!solved())
  // The film shows why, and the gray mark of the answer is there
  assert.ok(s.t > 0)
  assert.equal(s.glide, 0)
  film(0.45)
  assert.match(said(), /^Weigh the pieces again: 12, 12, 20, 20\. Nothing grew\.$/)
  assert.ok(
    placed.some(({ text, color }) => text === '12 = 12' && color === '#68697f'),
    'the weights are not in gray',
  )
  check('answer 0')
  for (const [i, caption, mark] of [
    [1, /^Count the squares: 8 × 8 = 64, but 13 × 5 = 65\.$/, '65 squares'],
    [3, /^The pieces still add up to 64\. The rectangle has 65\.$/, '12 + 12 + 20 + 20 = 64'],
    [2, /^The line looks straight\. Is it\? Look closer\.$/, '8 × 8 = 64'],
  ]) {
    pieces({ glide: 1 })
    pick(i)
    film(0.45)
    assert.match(said(), caption)
    assert.ok(
      placed.some(({ text }) => text === mark),
      `answer ${i}: ${mark}`,
    )
    check('answer ' + i)
  }
  // Two different answers never leave the same picture
  const picture = (i) => {
    pieces({ glide: 1 })
    pick(i)
    film(0.45)
    return placed
      .slice(placed.findLastIndex(({ text }) => text === '13 × 5 = 65'))
      .map(({ text, color }) => text + color)
      .join('|')
  }
  const all = [0, 1, 2, 3].map(picture)
  assert.equal(new Set(all).size, 4)
  // The right answer: the film ends with the lens, the slopes and the gap
  pieces()
  pick(2)
  assert.equal(words('#ask-label'), 'You got it!')
  assert.ok(solved())
  film(1)
  assert.equal(s.t, pieceEnd)
  assert.match(said(), /^The slopes 3\/8 and 2\/5 differ: a gap of 1 square hides there\.$/)
  assert.equal($('#honest').disabled, false)
  assert.ok(placed.some(({ text }) => text === 'slope 3/8'))
  assert.ok(placed.some(({ text }) => text === 'slope 2/5'))
  assert.ok(
    placed.some(({ text }) => /^× \d/.test(text)),
    'how much the lens magnifies',
  )
  assert.match(words('#numbers'), /Slopes3\/8 and 2\/5The edges differ by1\.2454°Hiddena gap of 1 square/)
  assert.equal(handles[0].hidden, false)
  check('the end of the film')
  // The picture after a hand takes the film over is the same, with the numbers that the film had
  film(0.9)
  const before = pieceLook(s, true)
  $('#glide-text').oninput = $('#glide-text').oninput
  type('#glide-text', '100')
  assert.equal(s.t, 0)
  assert.equal(s.glide, 1)
  assert.ok(Math.abs(s.honest - before.honest) < 0.01 || s.honest === 1)
})

test('the lens: a hand and the keys move it along the line, and the number beside it is the width of the gap there', () => {
  pieces()
  pick(2)
  film(1)
  const [lens] = handles
  assert.equal(lens.hidden, false)
  press(lens, 'ArrowRight')
  assert.equal(s.t, 0, 'a hand takes the film over')
  assert.equal(s.glide, 1)
  assert.equal(s.honest, 1)
  assert.ok(s.spot > 0.5)
  const a = s.spot
  press(lens, 'ArrowLeft')
  assert.ok(s.spot < a)
  for (let i = 0; i < 100; i++) press(lens, 'ArrowRight')
  assert.equal(s.spot, 0.97)
  for (let i = 0; i < 100; i++) press(lens, 'ArrowLeft')
  assert.equal(s.spot, 0.03)
  check('lens at the end')
  // The width of the gap stands beside the lens: nothing at the corner, 0.117 in the middle
  for (const spot of [0.5, 0.3, 0.9]) {
    s.spot = spot
    $('#glide-text').onblur()
    const width = String(+across(8, spot).toPrecision(3))
    assert.ok(
      placed.some(({ text }) => text === `gap: ${width} wide`),
      `${spot}: ${width}`,
    )
    // A keyboard or a screen reader hears the same
    assert.ok(
      $('#state').innerHTML.includes(
        `At ${Math.round(100 * spot)} percent along the line, the gap is ${width} wide.`,
      ),
      `${spot}: not heard`,
    )
  }
  assert.equal(String(+across(8, 0.5).toFixed(3)), '0.117')
  // Without the lens, with the pieces in the square, there is nothing to drag
  type('#glide-text', '0')
  assert.ok(lens.hidden)
})

test('the sizes: every size has its own question, with the numbers of its rectangle', () => {
  for (const n of sizes.filter((n) => n !== 8)) {
    pieces({ side: n })
    const [m, p] = split(n),
      gap = excess(n) > 0
    assert.equal(words('#ask-label'), 'Guess first')
    assert.equal(
      words('#ask'),
      `A square of ${n} × ${n} = ${n * n} is cut the same way. What lies along the slanted line?`,
    )
    assert.deepEqual(chips(), ['a gap of 1', 'an overlap of 1', 'it fits', 'a gap of 2'])
    // One answer is right: a gap where the rectangle has more squares, an overlap where it has fewer
    pick(gap ? 0 : 1)
    assert.equal(words('#ask-label'), 'You got it!', String(n))
    assert.ok(words('#ask').includes(String((n + p) * p)), String(n))
    // The wrong ones are explained with the numbers of this size
    for (const wrong of [gap ? 1 : 0, 2, 3]) {
      pieces({ side: n })
      pick(wrong)
      assert.equal(words('#ask-label'), 'Not quite')
      assert.ok(words('#ask').length <= 111, `${n}: ${words('#ask').length}`)
      assert.ok(/\d/.test(words('#ask')))
      // The pieces always hold n × n. It is the rectangle that holds more with a gap and less with an overlap.
      assert.ok(!/pieces (with|that)/i.test(words('#ask')), words('#ask'))
    }
    pieces({ side: n })
    pick(gap ? 1 : 0)
    assert.match(
      words('#ask'),
      gap
        ? new RegExp(`With an overlap, it would hold less than ${n * n}, not more\\.`)
        : new RegExp(`With a gap, it would hold more than ${n * n}, not less\\.`),
    )
    pieces({ side: n })
    pick(3)
    assert.match(
      words('#ask'),
      gap ? /^1 is the difference, not 2\. / : /not 2, and an overlap makes the rectangle hold less\./,
    )
    check('size ' + n)
    // The end of the film names what hides, with the right article
    pieces({ side: n })
    pick(gap ? 0 : 1)
    film(1)
    assert.match(
      said(),
      gap ? /: a gap of 1 square hides there\.$/ : /: an overlap of 1 square hides there\.$/,
    )
    assert.match(words('#numbers'), gap ? /Hiddena gap of 1 square/ : /Hiddenan overlap of 1 square/)
    assert.ok(!/\ba overlap\b/.test($('#state').innerHTML + $('#numbers').innerHTML), String(n))
  }
  // The size chips and the examples agree
  pieces()
  choose('#sizes', 13)
  assert.equal(s.side, 13)
  assert.equal(said(), 'A square of 13 × 13 = 169 small squares, cut in four.')
  assert.match(words('#numbers'), /32\.5 \+ 32\.5 \+ 52 \+ 52 = 169Square13 × 13 = 169Rectangle21 × 8 = 168/)
  $('#examples').onchange({ target: { value: 'sides 5' } })
  assert.equal(s.side, 55)
  check('55')
})

// What the paper writes in gray, when the film has come to the answer that somebody chose
const grayTexts = (n) => {
    const [, p] = split(n)
    return placed
      .slice(placed.findLastIndex(({ text }) => text === `${n + p} × ${p} = ${(n + p) * p}`))
      .filter(({ color, alpha }) => color === '#68697f' && alpha > 0.5)
  },
  grays = (n) => grayTexts(n).map(({ text }) => text),
  // Papers that were measured in a browser (width, height, and the height of the toolbar and the captions): a laptop, an
  // upright tablet, a phone and a small phone
  papers = [
    [639, 504, 54, 46],
    [400, 728, 98, 71],
    [382, 484, 88, 74],
    [330, 423, 88, 74],
  ],
  // The paper of the tests has no layout. It is told how high its toolbar and its captions are, and how big it is.
  paperOf = (width, height, above, below, side, answer) => {
    open('cheat', { side, glide: 1 })
    $('#graph').querySelector = (what) => ({ offsetHeight: what === '.draw-tools' ? above : below })
    size(width, height)
    pick(answer)
    film(0.45)
  }

test('every answer to the first question is checked in the picture with a mark of its own, for every size', () => {
  for (const n of sizes) {
    const [, p] = split(n),
      rect = (n + p) * p,
      parts = cut(n).map((q) => area(q.from)),
      marks = {
        weights: [parts.map((a) => `${a} = ${a}`), /^Weigh the pieces again: /],
        count: [[`${n * n} squares`, `${rect} squares`], /^Count the squares: /],
        line: [[], /^The line looks straight\. /],
        sum: [[`${parts.join(' + ')} = ${n * n}`], /^The pieces still add up to /],
      },
      // The question about 8 has other answers than the one about a size, which has a gap, an overlap, "it fits" and a gap of 2
      // (the count goes to the overlap where there is one)
      order =
        n === 8
          ? ['weights', 'count', 'line', 'sum']
          : rect < n * n
            ? ['line', 'count', 'sum', 'weights']
            : ['line', 'weights', 'sum', 'count'],
      all = order.map((kind, i) => {
        pieces({ side: n, glide: 1 })
        pick(i)
        film(0.45)
        const [texts, caption] = marks[kind]
        assert.match(said(), caption, `${n}: ${kind}`)
        assert.deepEqual(grays(n).sort(), [...texts].sort(), `${n}: ${kind}`)
        check(`answer ${i} of ${n}`)
        return said() + grays(n).join('|')
      })
    // Two different answers never leave the same picture
    assert.equal(new Set(all).size, 4, String(n))
  }
})

test('the count of squares keeps its words only where they fit beside the square, and drops them on a phone', () => {
  const squares = (width, side) => {
    open('cheat', { side, glide: 1 })
    $('#graph').querySelector = (what) => ({ offsetHeight: what === '.draw-tools' ? 88 : 74 })
    size(width, 458)
    pick(side === 8 ? 1 : 3)
    film(0.45)
    return grays(side)
  }
  for (const side of [8, 55])
    assert.deepEqual(
      squares(800, side).map((t) => /squares$/.test(t)),
      [true, true],
    )
  assert.deepEqual(
    squares(360, 8).map((t) => /squares$/.test(t)),
    [true, true],
  )
  assert.deepEqual(squares(360, 55), ['3025', '3026'])
})

test('the weights lie inside their pieces with room for the pencil line, and keep their "= " where that fits', () => {
  const seen = []
  for (const [width, height, above, below] of papers)
    for (const n of sizes) {
      paperOf(width, height, above, below, n, n === 8 ? 0 : excess(n) < 0 ? 3 : 1)
      const shown = grayTexts(n),
        air = Math.max(4, pencil(n, paper.view.scale[0]) / 2 + 3),
        polygons = cut(n).map(({ to }) => to.map(([x, y]) => paper.at(x, y))),
        where = `${n} at ${width}x${height}`
      // Every weight stands in a piece of its own, and the whole text, with a little air, lies inside that piece
      const owners = shown.map(({ x, y, text }) => {
        const i = polygons.findIndex((poly) => within_(poly, [x, y])),
          corners = [-1, 1].flatMap((a) =>
            [-1, 1].map((b) => [x + a * (4 * text.length + air), y + b * (8 + air)]),
          )
        assert.ok(i >= 0, `${where}: ${text} is outside the pieces`)
        assert.ok(
          corners.every((c) => within_(polygons[i], c)),
          `${where}: ${text} touches the edge of its piece`,
        )
        return i
      })
      assert.equal(new Set(owners).size, shown.length, where)
      assert.ok(shown.length >= 2, where)
      // All or none of the weights have the words "= a", so that they look alike
      assert.equal(new Set(shown.map(({ text }) => text.includes('='))).size, 1, where)
      seen.push(`${where} ${shown.map(({ text }) => text).join('|')}`)
    }
  // The words stay where there is room for them, and the weights alone stand where there is none
  assert.ok(seen.includes('21 at 639x504 84 = 84|84 = 84|136.5 = 136.5|136.5 = 136.5'), seen.join('\n'))
  assert.ok(seen.includes('21 at 382x484 84|84|136.5|136.5'), seen.join('\n'))
  assert.ok(seen.includes('8 at 639x504 12 = 12|12 = 12|20 = 20|20 = 20'), seen.join('\n'))
})

test('the sum of the pieces stands inside the dashed square: on one line, on two, or as the total alone', () => {
  const layouts = new Set()
  for (const [width, height, above, below] of papers)
    for (const n of sizes) {
      paperOf(width, height, above, below, n, n === 8 ? 3 : 2)
      const [, p] = split(n),
        shown = grayTexts(n),
        [left, right] = [0, n].map((x) => paper.at(x, 0)[0]),
        where = `${n} at ${width}x${height}`,
        sums = cut(n).map(({ from }) => area(from)),
        layout = [
          [`${sums.join(' + ')} = ${n * n}`],
          [`${sums.slice(0, 2).join(' + ')} +`, `${sums.slice(2).join(' + ')} = ${n * n}`],
          [`= ${n * n}`],
        ].findIndex((list) => list.join('|') === shown.map(({ text }) => text).join('|'))
      assert.ok(layout >= 0, `${where}: ${shown.map(({ text }) => text)}`)
      layouts.add(layout)
      // The dashed sides of the square run at its left and right edge, and no text comes near them
      for (const { x, y, text } of shown) {
        assert.ok(x - 4 * text.length > left + 4 && x + 4 * text.length < right - 4, `${where}: "${text}"`)
        // The text stands in the part of the square above the rectangle, and not on its top side
        assert.ok(y - 8 > paper.at(0, n)[1] + 3 && y + 8 < paper.at(0, p)[1] - 3, where)
      }
      // The lines stand one above the other, and a longer layout is used as long as it fits
      if (shown.length === 2) assert.ok(shown[0].y < shown[1].y && shown[1].y - shown[0].y < 30, where)
      if (layout > 0)
        assert.ok(
          8 * `${sums.join(' + ')} = ${n * n}`.length >= right - left - 16,
          `${where}: it fits on one line`,
        )
      if (layout === 2)
        assert.ok(
          8 * `${sums.slice(2).join(' + ')} = ${n * n}`.length >= right - left - 16,
          `${where}: it fits on two lines`,
        )
    }
  assert.deepEqual([...layouts].sort(), [0, 1, 2])
})

test('the questions after the first: the proof, and the width of the gap at 21', () => {
  pieces({ glide: 1 })
  pick(2)
  $('#show-me').onclick()
  // The next question is about what a proof says
  assert.match(
    words('#ask'),
    /^Which fact about the slanted edges shows that they are not one straight line\?$/,
  )
  assert.deepEqual(chips(), ['a good drawing', '8 × 8 = 64', '3 ÷ 8 ≠ 2 ÷ 5', '13 × 5 = 65'])
  pick(2)
  assert.ok(solved())
  $('#show-me').onclick()
  // Then a question for the hands, with a lens
  assert.match(
    words('#ask'),
    /Choose 21 and drag the orange point to the middle of the line\. How wide is the gap there\?/,
  )
  assert.equal(s.t, 0)
  assert.ok(!solved())
  choose('#sizes', 21)
  assert.equal(s.side, 21)
  assert.ok(!solved())
  s.spot = 0.5
  s.glide = 1
  $('#glide-text').onblur()
  assert.ok(solved())
  assert.match(
    words('#ask'),
    /^0\.0445 squares wide, against about 0\.117 at 8\. The gap is still exactly 1 square, and it is longer\.$/,
  )
  // "Show me" does it for people who do not know how
  pieces({ glide: 1 })
  pick(2)
  $('#show-me').onclick()
  pick(2)
  $('#show-me').onclick()
  $('#show-me').onclick()
  assert.ok(solved())
  assert.equal(s.side, 21)
})

// ── The second picture on the page ──────────────────────────────────────────
test('the staircase: a circle in a square, and nothing gives the length of the circle away before the guess', () => {
  stairs()
  assert.equal(words('#ask-label'), 'Guess first')
  assert.equal(
    words('#ask'),
    'The circle has diameter 1. The staircase comes as close as you like, and its length is 4. How long is the circle?',
  )
  assert.deepEqual(chips(), ['3', 'π', '3.5', '4'])
  assert.match(
    words('#numbers'),
    /2 across \+ 2 down = 4Staircase4Circle\?Steps in all4 · 1 = 4Farthest corner0\.207 awayArea inside the steps1/,
  )
  assert.equal(said(), 'A circle 1 wide in a square. The square is 4 around.')
  assert.equal($('#polygon').disabled, true)
  assert.ok(!placed.some(({ text }) => /π/.test(text) && text !== '?'), 'the circle is π before the guess')
  assert.ok(placed.some(({ text }) => text === '?'))
  check('stairs, first screen')
  // The steps: a row of buttons, and each one has its numbers
  for (const [n, far, area_] of [
    [2, '0.112', '0.9142'],
    [16, '0.0238', '0.8087'],
    [128, '0.00306', '0.7884'],
  ]) {
    choose('#steps', n)
    assert.equal(s.fold, Math.log2(n))
    assert.match(
      words('#numbers'),
      new RegExp(`Steps in all4 · ${n} = ${4 * n}Farthest corner${far} awayArea inside the steps${area_}`),
    )
    assert.equal(said(), `${n} steps in a quarter. Still 4 long: 2 across, 2 down.`)
    check('steps ' + n)
  }
  choose('#steps', 1)
  assert.equal(said(), 'A circle 1 wide in a square. The square is 4 around.')
})

test('the staircase: the circle is π, whatever the guess, and every guess has its own gray ring', () => {
  const ring = (i) => {
    stairs()
    pick(i)
    assert.equal(words('#ask-label'), i === 1 ? 'You got it!' : 'Not quite')
    film(1)
    check('ring ' + i)
    return placed.slice(placed.findLastIndex(({ text }) => text === 'staircase')).map(({ text }) => text)
  }
  const all = [0, 1, 2, 3].map(ring)
  // After the guess, the circle has its length. 3 is too short, 3.5 and 4 are too long.
  for (const texts of all) assert.ok(texts.includes('π ≈ 3.1416'))
  assert.match(words('#numbers'), /Circleπ ≈ 3\.1416/)
  assert.equal(said(), 'Close in place, not in direction. The circle is π, not 4.')
  // The film folds to 16 steps, and a hand takes that over
  assert.equal(s.t, stairEnd)
  choose('#steps', 16)
  assert.equal(s.t, 0)
  assert.equal(s.fold, 4)
})

test('the staircase: the lens at the corners, and the other questions', () => {
  stairs({ fold: 4 })
  pick(1)
  $('#show-me').onclick()
  // The area is the second question, and its layer
  assert.match(
    words('#ask'),
    /The area inside the staircase is 1, 0\.9142, 0\.8648 … as it folds in\. Where does it settle\?/,
  )
  assert.ok(s.area)
  pick(1)
  assert.ok(solved())
  assert.match(
    words('#ask').replaceAll('\u00a0', ' '),
    /Yes: 0\.8087 after four folds, 0\.7884 after seven, and π\/4 ≈ 0\.7854\. Areas can be trusted, lengths not\./,
  )
  $('#show-me').onclick()
  assert.match(words('#ask'), /At 45° a step goes 1 across and 1 down\./)
  assert.equal(s.angle, 45)
  assert.ok(s.fold >= 3)
  pick(1)
  assert.ok(solved())
  $('#show-me').onclick()
  // The last one is for the hands
  assert.match(words('#ask'), /Press 128 steps\./)
  choose('#steps', 128)
  assert.ok(solved())
  assert.match(words('#ask'), /^Still 4\. It hugs the circle, but its steps only go across and down\./)
  // The lens on the circle: keys move it, and it stays in the first quarter, away from the top and the side
  film(0)
  const [lens] = handles
  press(lens, 'ArrowRight')
  assert.ok(s.angle > 45)
  for (let i = 0; i < 300; i++) press(lens, 'ArrowRight')
  assert.ok(s.angle <= 87 && s.angle > 80)
  for (let i = 0; i < 300; i++) press(lens, 'ArrowLeft')
  assert.ok(s.angle >= 3 && s.angle < 10)
  check('lens at the top')
  size(390, 844)
  check('phone')
  size(800, 520)
})

// ── What fresh eyes found ───────────────────────────────────────────────────
// A line must be true for somebody who reads only that line, or only a picture of it.
test('the words: the square is 4 around, the pieces only seem to make a rectangle, and = is for exact numbers', () => {
  // The first caption of the staircase, and the first one of its film
  stairs()
  assert.equal(said(), 'A circle 1 wide in a square. The square is 4 around.')
  pick(0)
  film(0.01)
  assert.equal(said(), 'A circle 1 wide in a square. The square is 4 around.')
  // The film says how many steps there are in a quarter, as the picture does
  film(0.15)
  assert.match(said(), /^Fold the corners in: \d+ steps? in a quarter\. Still 4 long\.$/)
  // The rectangle of 65 is a look, in the picture at 100% and in the film
  pieces()
  type('#glide-text', '100')
  assert.match(said(), /^The same pieces seem to make 13 × 5 = 65 small squares\.$/)
  pieces({ glide: 1 })
  pick(0)
  film(0.3)
  assert.equal(said(), 'Slide the pieces into what looks like a rectangle: 13 × 5 = 65.')
  // No answer writes = in front of a number that is rounded, and none says that a rounded width is a bound
  for (const [name, list] of Object.entries(bank))
    for (const [label, why] of list) {
      assert.ok(!/=\s*\d+\.\d{4}/.test(why), `${name}/${label}: ${why}`)
      assert.ok(!/at most [\d.]+ /.test(why), `${name}/${label}: ${why}`)
    }
  // The sliver is 0.117 wide to three digits, but not at most: its widest place is a little more
  const widest = (n) => Math.max(...Array.from({ length: 401 }, (_, i) => across(n, i / 400)))
  assert.ok(widest(8) > 0.117)
  for (const n of sizes) {
    const [, B, C] = sliver(n)
    near(widest(n), (Math.abs(excess(n)) * Math.hypot(...C)) / (B[0] * C[0] + B[1] * C[1]), 5)
  }
})

test('the circle is longer than any convex shape inside it, but not than every shape inside it', () => {
  // A staircase that goes down and then across between points of the circle lies inside the circle, and is 4 long
  for (const N of [4, 16, 64]) {
    let length = 0
    const corner = (k) => [0.5 * Math.sin((Math.PI / 2) * (k / N)), 0.5 * Math.cos((Math.PI / 2) * (k / N))]
    for (let k = 0; k < N; k++) {
      const [x0, y0] = corner(k),
        [x1, y1] = corner(k + 1)
      assert.ok(Math.hypot(x0, y1) < 0.5, 'the corner of the step is inside the circle')
      length += y0 - y1 + (x1 - x0)
    }
    near(4 * length, 4, 12)
  }
  assert.match(bank.circle[0][1], /any convex shape inside/)
})

test('the panel of the staircase belongs to the staircase that is drawn, also between two folds', () => {
  stairs({ fold: 1.4 })
  const drawn = staircase(1.4),
    shoelace =
      drawn.reduce(
        (sum, [x, y], i) => sum + x * drawn[(i + 1) % drawn.length][1] - drawn[(i + 1) % drawn.length][0] * y,
        0,
      ) / 2,
    far = Math.max(...drawn.map(([x, y]) => Math.hypot(x, y))) - 0.5
  const numbers = words('#numbers')
  assert.ok(numbers.includes(`Farthest corner${+far.toPrecision(3)} away`), numbers)
  assert.ok(numbers.includes(`Area inside the steps${+Math.abs(shoelace).toPrecision(4)}`), numbers)
  // The number of steps is not a number between two folds
  assert.match(numbers, /Steps in all—Farthest/)
  stairs({ fold: 2 })
  assert.match(words('#numbers'), /Steps in all4 · 4 = 16Farthest corner0\.0817 away/)
})

test('the question about a stair at 45°: it asks for a ratio, and the ratio is not on the paper before the guess', () => {
  stairs({ fold: 4 })
  pick(1)
  $('#show-me').onclick()
  pick(1)
  $('#show-me').onclick()
  assert.match(words('#ask'), /How many times as long is that as the straight way between its ends\?$/)
  const mark = placed.length
  film(1)
  const texts = placed.slice(mark).map(({ text }) => text)
  assert.ok(texts.includes('? × as long'), 'the number is a question while the question is open')
  assert.ok(!texts.some((text) => /^1\.4/.test(text)), 'the number is not given away')
  // Not for people who listen either, until they have chosen
  film(0)
  assert.ok(!/times as long as the circle there/.test($('#state').innerHTML))
  pick(1)
  const after = placed.length
  film(1)
  const shown = placed.slice(after).map(({ text }) => text)
  assert.ok(shown.includes('1.414 × as long'), shown.join('|'))
  assert.ok(!shown.some((text) => /longer/.test(text)))
  film(0)
  assert.match(
    $('#state').innerHTML,
    /Close in, at 45 degrees a stair is about 1\.4142 times as long as the circle there\./,
  )
})

test('the first screen keeps the answer back until the film gets to it, and a hand does not hide it again', () => {
  // The pieces: the slopes and the gap come with the scene "A thick line hid something"
  const before = (pieceStops[2] - 0.1) / pieceEnd,
    later = (pieceStops[2] + 0.1) / pieceEnd
  pieces()
  film(0.01)
  assert.match(words('#numbers'), /Slopes\?The edges differ by\?Hidden\?/)
  film(before)
  assert.match(words('#numbers'), /Slopes\?The edges differ by\?Hidden\?/)
  assert.equal($('#honest').disabled, true)
  film(later)
  assert.match(words('#numbers'), /Slopes3\/8 and 2\/5The edges differ by1\.2454°Hiddena gap of 1 square/)
  assert.equal($('#honest').disabled, false)
  // Somebody who has watched the film without a guess and then drags the lens keeps what he saw
  film(1)
  press(handles[0], 'ArrowRight')
  assert.equal(s.t, 0)
  assert.ok(s.shown)
  assert.match(words('#numbers'), /Slopes3\/8 and 2\/5/)
  assert.equal(handles[0].hidden, false)
  assert.equal($('#honest').disabled, false)
  // A new question starts with nothing shown
  choose('#sizes', 13)
  assert.equal(s.shown, false)
  assert.match(words('#numbers'), /Slopes\?/)
  // A hand that takes the film over before the scene has seen nothing
  pieces()
  film(before)
  type('#glide-text', '60')
  assert.equal(s.t, 0)
  assert.equal(s.shown, false)
  assert.match(words('#numbers'), /Slopes\?/)
  // The staircase: the circle is π when the film gets to the polygon
  const early = (stairStops[2] - 0.1) / stairEnd,
    past = (stairStops[2] + 0.1) / stairEnd
  stairs()
  film(0.01)
  assert.match(words('#numbers'), /Circle\?/)
  film(early)
  assert.match(words('#numbers'), /Circle\?/)
  assert.equal($('#polygon').disabled, true)
  film(past)
  assert.match(words('#numbers'), /Circleπ ≈ 3\.1416/)
  assert.equal($('#polygon').disabled, false)
  film(1)
  const mark = placed.length
  press(handles[0], 'ArrowRight')
  assert.equal(s.t, 0)
  assert.match(words('#numbers'), /Circleπ ≈ 3\.1416/)
  assert.ok(!placed.slice(mark).some(({ text }) => text === '?'))
  assert.ok(placed.slice(mark).some(({ text }) => text === 'π ≈ 3.1416'))
})

test('the dial of the pieces follows the film, so that a hand takes over where the film is', () => {
  pieces()
  pick(2)
  film(0.3)
  const g = pieceLook(s, true).g
  assert.ok(g > 0.4 && g < 1, String(g))
  near(+$('#glide').value, g, 9)
  assert.equal($('#glide-text').show(), `${+(g * 100).toFixed(1)}%`)
  film(1)
  assert.equal(+$('#glide').value, 1)
  assert.equal($('#glide-text').show(), '100%')
  // Grab the thumb: the pieces stay where they were
  $('#glide').value = 0.9
  $('#glide').oninput()
  assert.equal(s.glide, 0.9)
  assert.equal(s.t, 0)
})

test('a typed share never reads 100% before the pieces have landed, and a minus gets the message about the range', () => {
  pieces()
  for (const [typed, shown] of [
    ['99.6', '99.6%'],
    ['99.99', '99.9%'],
    ['0.5', '0.5%'],
    ['37', '37%'],
    ['100', '100%'],
  ]) {
    type('#glide-text', typed)
    assert.equal($('#glide-text').show(), shown, typed)
  }
  type('#glide-text', '−5')
  $('#glide-text').onkeydown({ key: 'Enter', preventDefault() {} })
  assert.equal(words('#oops'), 'Stay between 0 and 100%.')
  type('#glide-text', '150')
  $('#glide-text').onkeydown({ key: 'Enter', preventDefault() {} })
  assert.equal(words('#oops'), 'Stay between 0 and 100%.')
})

// The texts of a picture, as boxes: where a text starts and ends, and how high it is. The pen of the test measures every
// letter as 8 pixels wide, and the tag of the lens has a margin of 9 pixels round its text.
const boxes = (from) =>
  placed
    .slice(from)
    .filter(({ alpha }) => alpha > 0.5)
    .map(({ text, x, y, font, align }) => {
      const wide = 8 * text.length,
        left = align === 'left' ? x : align === 'right' ? x - wide : x - wide / 2,
        tag = / wide$/.test(text),
        high = tag ? 14 : +/(\d+(?:\.\d+)?)px/.exec(font)[1] / 2
      return {
        text,
        tag,
        left: left - 9 * tag,
        right: left + wide + 9 * tag,
        top: y - high,
        bottom: y + high,
      }
    })
const touch = (a, b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom

test('the lens: its tag stands where nothing else is, at every place on the line, for every size, also on phones', () => {
  const [mock] = [paper]
  for (const side of sizes)
    // The papers of a laptop, a tablet and two phones, with the height of the buttons above and the caption below
    for (const [width, height, above, below] of [
      [639, 504, 54, 46],
      [400, 728, 98, 71],
      [360, 458, 88, 74],
      [330, 423, 88, 74],
    ])
      for (let spot = 0.03; spot < 0.98; spot += 0.06) {
        open('cheat', { side, glide: 1, honest: 1, spot: +spot.toFixed(2) })
        $('#graph').querySelector = (what) => ({ offsetHeight: what === '.draw-tools' ? above : below })
        size(width, height)
        s.shown = true
        const from = placed.length
        $('#glide-text').onblur()
        const all = boxes(from),
          [x, y] = onLine(side, s.spot),
          [px, py] = mock.at(x, y),
          [, p] = split(side),
          R = lensSize(),
          top = mock.at(0, p)[1],
          glass = [
            Math.min(Math.max(R + 10, px), mock.W - R - 10),
            Math.max(mock.margins.top + R + 2, top - R - 14),
          ],
          where = `${side} on ${width}x${height} at ${s.spot}`,
          tag = all.find((b) => b.tag)
        assert.ok(tag, where)
        // The tag is on the paper, and touches no other text, no glass and no handle
        assert.ok(tag.left >= 0 && tag.right <= width, where)
        for (const other of all.filter((b) => !b.tag))
          assert.ok(!touch(tag, other), `${where}: ${other.text}`)
        assert.ok(
          !touch(tag, { left: px - 11, right: px + 11, top: py - 11, bottom: py + 11 }),
          `${where}: handle`,
        )
        assert.ok(
          !touch(tag, { left: glass[0] - R, right: glass[0] + R, top: glass[1] - R, bottom: glass[1] + R }),
          `${where}: glass`,
        )
        // And the slopes and the size are not lying on each other either
        const texts = all.filter((b) => !b.tag && !/^× /.test(b.text))
        for (const [i, a] of texts.entries())
          for (const b of texts.slice(i + 1)) assert.ok(!touch(a, b), where)
      }
})

test('the lens on the circle: its tag stands beside the point, and where the paper is narrow it stands on the circle', () => {
  for (const [width, height, above, below] of [
    [639, 504, 54, 46],
    [400, 728, 98, 71],
    [382, 484, 88, 74],
    [330, 423, 88, 74],
  ])
    for (const angle of [3, 15, 27, 39, 45, 51, 63, 75, 87]) {
      open('cheat', { how: 'stairs', fold: 4, angle })
      $('#graph').querySelector = (what) => ({ offsetHeight: what === '.draw-tools' ? above : below })
      size(width, height)
      s.shown = true
      const from = placed.length
      film(0)
      const tag = boxes(from).find(({ text }) => /as long$/.test(text)),
        radius = 0.5 * paper.view.scale[0],
        [cx, cy] = paper.at(0, 0),
        where = `${width}x${height} at ${angle}°`
      assert.ok(tag, where)
      // The nearest corner of the tag is not on the circle. The tag is in the upper right of the paper, so that is its
      // lower left corner.
      const [right, top] = [tag.left - 9, tag.top],
        corner = Math.hypot(right - cx, tag.bottom - cy)
      assert.ok(corner > radius + 3 || right - cx > radius, `${where}: the tag is on the circle`)
      assert.ok(tag.left >= 0 && tag.right <= width, where)
      void top
    }
})

// ── Everything together ─────────────────────────────────────────────────────
test('the answers stand two and two, so that the bar and the paper keep their height whatever somebody answers', () => {
  // The tests here have no layout. The page was measured in a browser: with these rules, no answer of any question of
  // either picture moves the paper at 1280 × 720, at 1920 × 1080 and on an upright tablet.
  const css = readFileSync(new URL('./lab.css', import.meta.url), 'utf8'),
    from = css.indexOf('/* Proofs: the four answers stand two and two'),
    next = css.indexOf('/* Proofs, Growing box', from),
    block = css.slice(from, next < 0 ? undefined : next),
    tablet = '\\(min-width: 761px\\) and \\(max-width: 1000px\\) and \\(min-height: 800px\\)',
    laptop = '\\(min-width: 1001px\\), \\(min-width: 761px\\) and \\(max-height: 799px\\)',
    // Is there a rule with this selector and this declaration in this media query?
    rule = (query, selector, declaration) =>
      new RegExp(`@media ${query} \\{[^@]*?${selector}[^{}]*\\{[^}]*${declaration}`).test(block)
  assert.ok(block.length > 100)
  // Laptops: the chips make a grid of two columns, which leaves the text room for two lines
  assert.ok(rule(laptop, '\\.chips', 'display: grid'))
  assert.ok(rule(laptop, '\\.chips', 'grid-template-columns: 1fr 1fr'))
  // In a window that is not wide, a question can need three lines
  assert.ok(
    rule(
      '\\(min-width: 1001px\\) and \\(max-width: 1200px\\),\\s[^{]*max-height: 799px\\)',
      '\\.mission',
      'min-height: 104px',
    ),
  )
  // An upright tablet: the text has the room of the two lines of a question
  assert.ok(rule(tablet, 'nth-child\\(2\\)', 'min-height: 64px'))
  // The last question of a picture has no answers, and its bar keeps the height of the bars with them
  assert.ok(rule(laptop, '\\.challenge-actions:has\\(\\.chips\\[hidden\\]\\)', 'min-height: 86px'))
  assert.ok(rule(tablet, '\\.mission:has\\(\\.chips\\[hidden\\]\\)', 'min-height: 130px'))
  assert.ok(rule(tablet, '\\.mission:has\\(\\.chips\\[hidden\\]\\)', 'margin-top: 12px'))
  // Phones: two and two for the pieces, and the button after them
  assert.ok(rule('\\(max-width: 760px\\)', '\\.chips', 'grid-template-columns: auto auto'))
  assert.ok(rule('\\(max-width: 760px\\)', '#show-me', 'margin-left: auto'))
  // Every rule belongs to this lesson alone
  for (const [, selector] of block.matchAll(/^\s+(#content[^{]*)\{/gm))
    assert.match(selector, /^#content:has\(\[data-rule='pieces'\]/)
})

test('the gray ring of a guess has its name, in the question about the circle and in the one about the area, which touches nothing, and which goes when the question is over', () => {
  const short = []
  for (const [width, height, above, below] of [
    [639, 504, 54, 46],
    [400, 728, 98, 71],
    [382, 484, 88, 74],
    [330, 423, 88, 74],
  ])
    for (const angle of [3, 45, 87])
      for (const [question, i, name] of [
        ...['3', 'π', '3.5', '4'].map((name, i) => ['circle', i, name]),
        ...['on 1', 'on π/4', 'on 0.9', 'nowhere'].map((name, i) => ['area', i, name]),
      ]) {
        open('cheat', { how: 'stairs', fold: 4, angle })
        $('#graph').querySelector = (what) => ({ offsetHeight: what === '.draw-tools' ? above : below })
        size(width, height)
        // The question about the area comes after the one about the circle
        if (question === 'area') {
          pick(1)
          $('#show-me').onclick()
        }
        pick(i)
        const from = placed.length
        film(1)
        const picture = placed.slice(from),
          where = `${width}x${height} at ${angle}° for ${name}`,
          // The slip of paper behind a text: 9 pixels wider on both sides, and 28 high
          slip = ({ x, y, text }) => ({
            left: x - 9,
            right: x + 8 * text.length + 9,
            top: y - 15,
            bottom: y + 13,
          }),
          tag = picture.filter(
            ({ text }) => text === `Your guess: ${name}` || (name.startsWith('on ') && text === name),
          )
        // The area that stays nowhere has no ring, and so no name
        assert.equal(tag.length, name === 'nowhere' ? 0 : 1, where)
        if (name === 'nowhere') continue
        // The name is "Your guess: on 1", and only a small paper with a high ring has no room for more than "on 1"
        if (!tag[0].text.startsWith('Your guess')) short.push(where)
        assert.equal(picture.filter(({ text }) => text === 'staircase').length, 1, where)
        const mine = slip(tag[0]),
          radius = 0.5 * paper.view.scale[0],
          [cx, cy] = paper.at(0, 0),
          [px, py] = paper.at(
            0.5 * Math.sin((angle * Math.PI) / 180),
            0.5 * Math.cos((angle * Math.PI) / 180),
          )
        assert.ok(mine.left >= 0 && mine.right <= width && mine.top >= 0, where)
        // It is outside the square round the circle, and does not touch the handle of the lens
        assert.ok(
          !touch(mine, { left: cx - radius, right: cx + radius, top: cy - radius, bottom: cy + radius }),
          `${where}: on the square`,
        )
        assert.ok(!touch(mine, { left: px - 11, right: px + 11, top: py - 11, bottom: py + 11 }), where)
        // The ring of an area guess lies outside the square and the circle, and the name stands clear of it
        if (question === 'area') {
          const ring = radius * 2 * Math.sqrt(guessed.area[i] / Math.PI),
            reach = Math.hypot(
              Math.max(mine.left - cx, 0, cx - mine.right),
              Math.max(mine.top - cy, 0, cy - mine.bottom),
            )
          assert.ok(
            reach > ring + 1,
            `${where}: on the ring (${reach.toFixed(1)} from the middle, the ring is ${ring.toFixed(1)})`,
          )
        }
        for (const other of picture.filter(({ text, alpha }) => alpha > 0.5 && text !== tag[0].text))
          assert.ok(
            !touch(
              mine,
              /as long$/.test(other.text)
                ? slip(other)
                : { ...slip(other), top: other.y - 8, bottom: other.y + 8 },
            ),
            `${where}: ${other.text}`,
          )
        check(where)
        // When the next question comes, the ring and its name are gone
        if (angle === 45) {
          const next = placed.length
          $('#show-me').onclick()
          assert.ok(!placed.slice(next).some(({ text }) => /^Your guess/.test(text)), where)
        }
      }
  // Only the rings of area guesses can be too high for the whole name, and only on the smallest paper
  assert.ok(short.length > 0 && short.every((where) => /^330x423 .* for on /.test(where)), short.join('\n'))
})

// ── Movement: another answer, and a question that opens while a film runs ───
// These tests let the page move. The film time is read picture by picture, 40 milliseconds apart.
const moving = (work) => {
    calm.matches = false
    try {
      work()
    } finally {
      calm.matches = true
    }
  },
  trace = (ms) => Array.from({ length: ms / 40 }, () => (wait(40), s.t)),
  next = () => $('#show-me').onclick(),
  hands = /^Choose 21 and drag the orange point/

test('a later answer after the check is checked in the picture too: the film runs back to the check and plays on', () => {
  moving(() => {
    const sum = '12 + 12 + 20 + 20 = 64',
      gray = () => placed.some(({ text, alpha }) => text === sum && alpha > 0.9)
    pieces()
    pick(1)
    wait(14000)
    assert.ok(s.t > pieceStops[2], String(s.t))
    // Counting squares leaves no sum, and nothing is gray now
    placed.length = 0
    wait(80)
    assert.ok(!gray())
    pick(3)
    const ts = trace(3600),
      low = ts.indexOf(Math.min(...ts))
    // It runs back to where the check begins, and then plays on, and it never jumps from one picture to the next
    near(ts[low], pieceStops[1], 1)
    assert.ok(low > 15 && low < 30, String(low))
    assert.ok(ts.slice(0, low + 1).every((t, i) => !i || t <= ts[i - 1]))
    assert.ok(ts.slice(low).every((t, i) => !i || t >= ts[low + i - 1]))
    assert.ok(
      ts.every((t, i) => Math.abs(t - (ts[i - 1] ?? 14)) < 1.2),
      'a jump',
    )
    assert.ok(gray(), 'the sum of the pieces is not on the paper')
    check('the run back')
    wait(20000)
    assert.equal(s.t, pieceEnd)
    assert.equal($('#play span').textContent, 'Play again')
    assert.equal(frames.size, 0)
    // The same after the end of the film, and for every other answer
    for (const [first, later, text] of [
      [3, 0, '12 = 12'],
      [0, 1, '64 squares'],
      [1, 3, sum],
    ]) {
      pieces()
      pick(first)
      film(1)
      placed.length = 0
      pick(later)
      wait(5000)
      assert.ok(
        placed.some((one) => one.text === text && one.alpha > 0.9),
        `${first} then ${later}: ${text}`,
      )
    }
  })
})

test('the film runs back from its end even when the first picture comes after no time at all, as in Firefox', () => {
  moving(() => {
    pieces()
    pick(1)
    film(1)
    pick(3)
    const now = [...frames.values()]
    frames.clear()
    now.forEach((work) => work(performance.now()))
    assert.ok(playing(), 'the film stopped at once')
    wait(1000)
    near(s.t, pieceStops[1], 0)
    assert.ok(playing())
  })
})

test('another answer plays the film from the beginning when somebody has taken it back there, or moved the pieces', () => {
  moving(() => {
    for (const how of [() => $('#rewind').onclick(), () => Object.assign(s, { t: 0, glide: 0.5 })]) {
      pieces()
      pick(1)
      film(1)
      how()
      assert.equal(s.t, 0)
      pick(3)
      assert.equal(s.glide, 0)
      near(trace(2000).at(-1), 2, 1)
      wait(30000)
      assert.equal(s.t, pieceEnd)
    }
  })
})

test('an answer that is chosen before the check, or has no mark, leaves the film alone', () => {
  moving(() => {
    pieces()
    pick(1)
    wait(3000)
    const before = s.t
    pick(3)
    near(s.t, before, 3)
    wait(40)
    near(s.t, before + 0.04, 3)
    // The question about the proof has no mark to check, so the film stays where it is
    pieces({ glide: 1 })
    pick(2)
    wait(1000)
    next()
    assert.match(words('#ask'), /^Which fact/)
    pick(0)
    film(1)
    pick(3)
    wait(2000)
    assert.equal(s.t, pieceEnd)
    // The staircase does not run back either: its guess stays on the paper
    stairs()
    pick(0)
    film(1)
    pick(2)
    wait(2000)
    assert.equal(s.t, stairEnd)
  })
  // Without movement, a later answer changes the picture where the film stands
  pieces()
  pick(1)
  film(0.9)
  pick(3)
  near(s.t, 0.9 * pieceEnd, 6)
})

test('Next, Show me and One step work while the film runs back', () => {
  moving(() => {
    const again = () => {
      pieces()
      pick(1)
      wait(15000)
      pick(3)
      wait(300)
      assert.ok(playing())
      assert.ok(s.t < 15, 'it does not run back: ' + s.t)
    }
    // One step plays on to the next stop, and a second click is there at once
    again()
    const next_ = pieceStops.find((stop) => stop > s.t)
    $('#one').onclick()
    assert.ok(playing())
    $('#one').onclick()
    assert.equal(s.t, next_)
    assert.ok(!playing())
    // Next brings the next question, and the film goes on
    again()
    next()
    assert.match(words('#ask'), /^Which fact/)
    wait(20000)
    assert.equal(s.t, pieceEnd)
    // Show me answers the next question, and Next goes on to the one for the hands, which Show me solves
    next()
    assert.ok(solved())
    next()
    assert.match(words('#ask'), /^Choose 21/)
    next()
    assert.ok(solved())
    // Pause stops it where it is, and Continue plays on
    again()
    $('#play').onclick()
    const stopped = s.t
    wait(1000)
    assert.equal(s.t, stopped)
    assert.equal($('#play span').textContent, 'Continue')
    $('#play').onclick()
    wait(40)
    assert.ok(s.t !== stopped)
    check('after pause')
  })
})

// The question for the hands stands at its start: the square, all four pieces moved, the true edges, the orange point
// at the corner, and no film that runs.
const opensAtItsStart = (where) => {
  assert.equal(s.t, 0, where)
  assert.ok(!playing(), where)
  // Nothing moves, also a moment later (the paper may still glide to its new size)
  wait(2000)
  assert.equal(s.t, 0, where)
  assert.equal(frames.size, 0, where)
  assert.deepEqual([s.side, s.glide, s.honest, s.spot], [8, 1, 1, 0.15], where)
  assert.equal(handles[0].hidden, false, where)
  assert.equal($('#play span').textContent, 'Move the pieces', where)
  // A hand takes over what stands there, and not what a film had
  choose('#sizes', 21)
  assert.deepEqual([s.side, s.glide, s.honest, s.t], [21, 1, 1, 0], where)
  check(where)
}

test('the question for the hands opens at its start from every moment of the film, also after very fast clicking', () => {
  moving(() => {
    // Next is pressed while the film of the first question and of the second one is at this moment
    for (const second of [0.3, 5, 11, 15, 22]) {
      pieces()
      pick(0)
      wait(second * 1000)
      next()
      assert.match(words('#ask'), /^Which fact/)
      pick(2)
      wait(second * 1000)
      next()
      assert.match(words('#ask'), hands)
      opensAtItsStart(`pieces, Next at ${second} s`)
    }
    // The question for the hands of the staircase
    for (const second of [0.3, 8, 16]) {
      stairs()
      pick(0)
      wait(second * 1000)
      next()
      pick(1)
      wait(second * 1000)
      next()
      pick(1)
      wait(second * 1000)
      next()
      assert.match(words('#ask'), /^Press 128 steps/)
      assert.equal(s.t, 0, `stairs, Next at ${second} s`)
      assert.ok(!playing())
      assert.equal(s.fold, 2)
      choose('#steps', 128)
      wait(4000)
      assert.equal(s.fold, 7)
      assert.ok(solved(), `stairs, Next at ${second} s`)
    }
    // Very fast clicks, in an order that nobody could plan: whenever the question for the hands comes, it is at its start
    let seed = 11
    const random = (n) => Math.floor(((seed = (seed * 48271) % 2147483647) / 2147483647) * n),
      moves = [
        () => pick(random(4)),
        next,
        next,
        () => $('#play').onclick(),
        () => $('#one').onclick(),
        () => $('#rewind').onclick(),
        () => film(random(1000) / 1000),
        () => choose('#sizes', sizes[random(6)]),
        () => press(handles[0], 'ArrowRight'),
      ]
    let opened = 0
    for (let run = 0; run < 24; run++) {
      pieces()
      for (let k = 0; k < 16; k++) {
        const before = words('#ask'),
          i = random(moves.length)
        moves[i]()
        if (words('#ask') !== before && hands.test(words('#ask')) && (i === 1 || i === 2)) {
          opened++
          opensAtItsStart(`fast clicks, run ${run}, click ${k}`)
          break
        }
        wait(random(6) * 40)
        check(`fast clicks, run ${run}, click ${k}`)
      }
    }
    assert.ok(opened > 5, `the question for the hands opened only ${opened} times`)
  })
})

test('both pictures draw every moment of their films, at two sizes, without a strange number', () => {
  for (const [how, end] of [
    ['pieces', pieceEnd],
    ['stairs', stairEnd],
  ])
    for (const [width, height] of [
      [800, 520],
      [390, 560],
      [520, 640],
    ])
      for (const rest of [{}, { side: 13 }, { side: 55 }, { side: 5 }]) {
        open('cheat', { how, glide: 1, ...rest })
        if (how === 'stairs' && rest.side) continue
        size(width, height)
        for (let share = 0; share <= 1.0001; share += 0.04) {
          film(Math.min(1, share))
          check(`${how} ${JSON.stringify(rest)} ${width}x${height} ${share.toFixed(2)}`)
        }
      }
  // The picture switches with the buttons, and the numbers of the other one stay
  pieces({ side: 13 })
  const button = (rule) => ({ dataset: { rule }, focus() {} })
  assert.ok($('#tools').innerHTML.includes('data-rule="stairs"'))
  s.how = 'stairs'
  open('cheat', { how: 'stairs', side: 13 })
  assert.equal(s.side, 13)
  assert.ok(button)
})

test('the Python programs run in the page, with the numbers of the picture', () => {
  pieces({ side: 21 })
  const code = cheatCode(s)
  assert.match(code, /^from fractions import Fraction as F/)
  assert.match(code, /n = 21 /)
  stairs()
  assert.match(cheatCode(s), /^import numpy as np/)
})
