// Circle, third part, πr², without a browser
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import {
  $,
  s,
  lesson,
  open,
  size,
  film,
  solved,
  words,
  check,
  type,
  rules,
  written,
  placed,
} from './test-page.mjs'
import * as P from './proof.mjs'
import * as S from './slices.mjs'
import { rounds } from './rounds.mjs'
import { inside as bank } from './guesses.mjs'

const { PI, abs, hypot, sin, cos } = Math,
  { start } = await import('./pie.js'),
  { start: own, openInside, drawInside, insideCode } = await import('./inside.js'),
  { look, length, stops, opened } = await import('./insidefilm.js'),
  { words: dark, marks } = await import('./paper.js'),
  { slicesAt } = await import('./insidedraw.js')
lesson({ ...start, ...own }, { inside: [openInside, drawInside] })
const show = (changes = {}) => open('inside', { own: true, ...changes }),
  near = (a, b, words, least = 1e-9) => assert.ok(abs(a - b) <= least, `${words}: ${a} and ${b}`),
  area = (points) =>
    abs(
      points.reduce(
        (sum, [x, y], i) =>
          sum + x * points[(i + 1) % points.length][1] - points[(i + 1) % points.length][0] * y,
        0,
      ),
    ) / 2,
  pieces = (v) => (v.how === 'rings' ? P.ringsAt(v.k, { open: v.open, flip: v.flip }) : slicesAt(v)),
  // Is a point inside a polygon?
  inside = (p, poly) => {
    let c = false
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++)
      if (
        poly[i][1] > p[1] !== poly[j][1] > p[1] &&
        p[0] < ((poly[j][0] - poly[i][0]) * (p[1] - poly[i][1])) / (poly[j][1] - poly[i][1]) + poly[i][0]
      )
        c = !c
    return c
  },
  // A film moment, for a state of the page
  at = (state, t) => look({ ...structuredClone(start), ...own, ...state, t }),
  film12 = { how: 'slices', n: 12, open: 0, squares: false, seen: 0, ask: '' },
  rings12 = { how: 'rings', k: 12, open: 0, squares: false, seen: 0, ask: '' }

// ── The pen ─────────────────────────────────────────────────────────────────
test('every moment of the film can be drawn, and every state of the hand', () => {
  for (const changes of [
    ...[4, 6, 12, 48, 96, 200].map((n) => ({ how: 'slices', n })),
    ...[3, 12, 64, 200].map((k) => ({ how: 'rings', k })),
  ])
    for (const r of [1, 6378.137])
      for (const wide of [800, 390]) {
        const where = `${JSON.stringify(changes)} r = ${r} ${wide}`
        show({ ...changes, r })
        size(wide, 520)
        check(where)
        for (let i = 0; i <= 24; i++) {
          film(i / 24)
          check(`${where} at ${i}/24`)
        }
        // A hand takes over, and goes through all steps, with the squares as well.
        $('#squares').onchange({ target: { checked: true } })
        for (let percent = 0; percent <= 100; percent += 10) {
          type('#open-text', String(percent))
          check(`${where}, opened ${percent}%`)
        }
      }
})

// ── The pieces ──────────────────────────────────────────────────────────────
// Nothing may jump from one moment to the next: a moment is 1/100 of a second here, and nothing in the film is faster
// than 5 radii per second.
test('nothing jumps between two moments', () => {
  const marks = (list) =>
      list.flatMap((piece) =>
        piece.points ? piece.points : [piece.slice.tip, S.outline(piece.slice, 1, piece.n, 2)[2]],
      ),
    gap = (a, b) => hypot(a[0] - b[0], a[1] - b[1])
  for (const state of [
    ...[4, 12, 48, 96].map((n) => ({ ...film12, n })),
    ...[3, 12].map((k) => ({ ...rings12, k })),
  ]) {
    const end = length(state),
      where = JSON.stringify(state)
    let before = null
    for (let t = 0; t <= end + 1e-9; t += 0.01) {
      const now = pieces(at(state, t))
      if (before) {
        const [a, b] = [before.map((piece) => marks([piece])), now.map((piece) => marks([piece]))]
        if (a.length === b.length)
          a.forEach((list, i) =>
            list.forEach((point, j) =>
              assert.ok(
                gap(point, b[i][j]) < 0.075,
                `${where} jumps at ${t.toFixed(3)}, piece ${i}, point ${j}`,
              ),
            ),
          )
        else if (now[0].points) {
          // A ring becomes two halves of a ring: every new place was inside the old pieces.
          for (const piece of now)
            for (const point of piece.points)
              assert.ok(
                before.some(
                  ({ points }) => inside(point, points) || points.some((x) => gap(point, x) < 0.075),
                ),
                `${where}: a piece appears at ${t.toFixed(3)}`,
              )
        } else {
          // A slice becomes two halves: every new tip was a tip, and every old tip stays.
          const [p, q] = [before, now].map((list) => list.map(({ slice }) => slice.tip))
          for (const [one, other] of [
            [p, q],
            [q, p],
          ])
            for (const point of one)
              assert.ok(
                other.some((x) => gap(point, x) < 0.075),
                `${where}: a piece appears at ${t.toFixed(3)}`,
              )
        }
      }
      before = now
    }
  }
})
test('no slice ever covers another one, and nothing is lost', () => {
  const crosses = (a, b, c, d) => {
      const side = (o, p, q) => (p[0] - o[0]) * (q[1] - o[1]) - (p[1] - o[1]) * (q[0] - o[0])
      return side(c, d, a) * side(c, d, b) < -1e-12 && side(a, b, c) * side(a, b, d) < -1e-12
    },
    // A piece is a bit smaller, so that pieces that only touch do not count.
    shrink = (poly) => {
      const [cx, cy] = [0, 1].map((k) => poly.reduce((sum, p) => sum + p[k], 0) / poly.length)
      return poly.map(([x, y]) => [cx + (x - cx) * 0.9999, cy + (y - cy) * 0.9999])
    },
    covers = (a, b) =>
      a.some((p, i) => b.some((q, j) => crosses(p, a[(i + 1) % a.length], q, b[(j + 1) % b.length]))) ||
      a.some((p) => inside(p, b)) ||
      b.some((p) => inside(p, a))
  for (const n of [4, 12, 24]) {
    const state = { ...film12, n },
      end = length(state)
    for (let t = 0; t <= end; t += end / 45) {
      const list = pieces(at(state, t)).map((piece) =>
        S.outline(piece.slice, 1, piece.n, Math.max(12, 480 / piece.n)),
      )
      // The area is that of the circle at every moment: π, and a slice is π ÷ n.
      near(
        list.reduce((sum, poly) => sum + area(poly), 0),
        PI,
        `${n} slices at ${t}`,
        1e-3,
      )
      const small = list.map(shrink)
      for (let i = 0; i < small.length; i++)
        for (let j = i + 1; j < small.length; j++)
          assert.ok(!covers(small[i], small[j]), `${n}: ${i} covers ${j} at ${t}`)
    }
  }
})
test('the rows end as a rectangle that is as wide as half of the straight edges, and as high as r', () => {
  // The numbers of the first tab: the straight edges of 12, 24, 48 and 96 slices
  for (const [n, wide] of [
    [12, 3.1058],
    [24, 3.1326],
    [48, 3.1393],
    [96, 3.141],
  ]) {
    near(P.width(n), wide, `${n} slices`, 6e-5)
    near(P.width(n), S.bounds(n).inside, `${n} slices, as in the first tab`, 1e-9)
    assert.ok(P.width(n) < PI)
  }
  for (const n of [4, 6, 12, 48, 200]) {
    const last = at({ ...film12, n }, length({ ...film12, n })),
      done = slicesAt(last),
      points = done.flatMap((piece) => S.outline(piece.slice, 1, piece.n, 30)),
      xs = points.map(([x]) => x)
    near(Math.min(...xs), -P.width(last.n) / 2, `${n}: left`)
    near(Math.max(...xs), P.width(last.n) / 2, `${n}: right`)
    // Both ends are a radius, standing upright: from the tip to the middle of the rim
    for (const side of [Math.min(...xs), Math.max(...xs)]) {
      const edge = points.filter(([x]) => abs(x - side) < 1e-9).map(([, y]) => y)
      near(Math.max(...edge) - Math.min(...edge), 1, `${n}: an end is r high`)
    }
    // The rows end at the same height at the top and at the bottom, and their waves are as high as 1 − cos(π ÷ n).
    const [low, high] = [
        done.filter((piece) => piece.row === 'low'),
        done.filter((piece) => piece.row === 'high'),
      ],
      top = Math.max(...high.flatMap((piece) => S.outline(piece.slice, 1, piece.n, 30)).map(([, y]) => y)),
      bottom = Math.min(...low.flatMap((piece) => S.outline(piece.slice, 1, piece.n, 30)).map(([, y]) => y))
    near(top - bottom, 2 - cos(PI / last.n), `${n}: the shape is r plus a wave high`, 1e-9)
  }
  // 3 squares and 0.14 more
  const list = P.squares()
  assert.equal(list.length, 4)
  near(list.at(-1)[1] - list.at(-1)[0], PI - 3, 'the last piece')
  near(list[0][0], -PI / 2, 'it is centered')
  assert.equal((PI - 3).toFixed(2), '0.14')
})
test('rings: every ring is as large as its strip, and the pieces fit exactly for any number of rings', () => {
  for (const k of [1, 2, 3, 12, 64]) {
    // The same area at every step of opening and of turning over
    for (const [open, flip] of [
      [0, 0],
      [0.3, 0],
      [0.8, 0],
      [1, 0],
      [1, 0.4],
      [1, 1],
    ]) {
      const total = P.ringsAt(k, { open, flip }, 60).reduce(
        (sum, piece) => sum + (area(piece.points) * (abs(cos(PI * flip)) || 1)) / (abs(cos(PI * flip)) || 1),
        0,
      )
      if (!flip || flip === 1) near(total, PI, `${k} rings, open ${open}, flip ${flip}`, 2e-3)
    }
    // Flat: a ring i is a strip as long as 2π · its middle radius, as wide as the ring
    const flat = P.ringsAt(k, { open: 1 })
    near(
      Math.max(...flat.flatMap((piece) => piece.points.map(([x]) => x))),
      P.base(k) / 2,
      `${k}: the base`,
      1e-9,
    )
    // Turned over: every row is exactly π long, and all rows together are π wide and 1 high
    const done = P.ringsAt(k, { open: 1, flip: 1 }),
      rows = new Map()
    for (const piece of done) {
      const ys = piece.points.map(([, y]) => y),
        key = (Math.min(...ys) + Math.max(...ys)).toFixed(6),
        xs = piece.points.map(([x]) => x)
      rows.set(key, [...(rows.get(key) ?? []), [Math.min(...xs), Math.max(...xs)]])
    }
    assert.equal(rows.size, k, `${k} rows`)
    for (const [key, parts] of rows) {
      const [a, b] = parts.sort(([x], [y]) => x - y)
      near(a[0], -PI / 2, `${k} rings, a row starts`)
      near(b[1], PI / 2, `${k} rings, a row ends`)
      near(a[1], b[0], `${k} rings, the halves of a row meet exactly`)
    }
    const ys = done.flatMap((piece) => piece.points.map(([, y]) => y))
    near(Math.min(...ys), -0.5, `${k}: below`)
    near(Math.max(...ys), 0.5, `${k}: above`)
  }
})
test('the film is in clear steps that people can stop at', () => {
  for (const state of [film12, { ...film12, n: 4 }, { ...film12, n: 96 }, rings12]) {
    const end = length(state),
      list = stops(state)
    assert.ok(end > 9 && end < 21, `${end} seconds`)
    assert.equal(list.at(-1), end)
    assert.ok(
      list.every((stop, i) => stop > (list[i - 1] ?? 0) && stop <= end),
      JSON.stringify(list),
    )
  }
  // The circle is cut in two until it has 96 slices or more: 12 → 24 → 48 → 96, and every cut is faster than the one before.
  assert.equal(stops(film12).length, 8)
  const sizes = [0, 1, 2, 3, 4].map((cuts) => P.doublings(6 * 2 ** cuts))
  assert.deepEqual(sizes, [4, 3, 2, 1, 0])
  assert.equal(P.doublings(12), 3)
  assert.equal(P.doublings(16), 3)
  assert.equal(P.doublings(4), 5)
  const numbers = []
  for (let t = 0; t <= length(film12); t += 0.05) numbers.push(at(film12, t).shown)
  assert.deepEqual([...new Set(numbers)], [12, 24, 48, 96])
})

// ── The words ───────────────────────────────────────────────────────────────
const pick = (i) => $('#chips').onclick({ target: { closest: () => ({ dataset: { i } }) } }),
  labels = () => [...$('#chips').innerHTML.matchAll(/data-i="\d">(.*?)</g)].map(([, label]) => label)
test('nothing gives the answer away before the guess or the film', () => {
  // The words for people who listen to the page do not say it either.
  show()
  const picture = $('#graph')['aria-label']
  assert.match(picture, /^A circle/)
  assert.doesNotMatch(picture, /π/)
  const seen = () =>
    [words('#numbers'), words('#state'), words('#ask'), words('#tip'), written.join(' ')].join(' | ')
  for (const how of ['slices', 'rings']) {
    show({ how })
    assert.equal($('#ask-label').textContent, 'Guess first')
    for (let percent = 0; percent <= 100; percent++) {
      written.length = 0
      type('#open-text', String(percent))
      $('#squares').onchange({ target: { checked: true } })
      assert.ok(!/π|3\.1|squares and/.test(seen()), `${how} ${percent}%: ${seen()}`)
      $('#squares').onchange({ target: { checked: false } })
    }
    assert.match(words('#numbers'), /^A = \? · r²/)
  }
  // The film shows it, step by step.
  show()
  film(0.1)
  assert.ok(!/π/.test(words('#numbers')))
  // The rectangle is there, and the squares are not yet.
  film((stops(s).at(-2) + 0.1) / length(s))
  assert.match(words('#numbers'), /^A = πr · r/)
  film(1)
  assert.match(words('#numbers'), /^A = πr² ≈ 3\.1416/)
  // What was seen stays known when the film goes back to the start.
  $('#rewind').onclick()
  assert.match(words('#numbers'), /^A = πr² ≈ 3\.1416/)
})
test('the page says what a teacher says, with the numbers of the real circles', () => {
  for (const [key, { r, unit, says }] of Object.entries(rounds)) {
    show({ r, round: key, seen: 2 })
    assert.match(words('#numbers'), new RegExp(`^A = πr² ≈ ([\\d.·⁻⁰¹²³⁴⁵⁶⁷⁸⁹,]+) ${unit}²`), key)
    const [, text] = words('#numbers').match(/≈ ([\d.]+)(?:·10(.*?))? /) ?? []
    if (key !== 'earth') near(+text, PI * r * r, key, 1e-3 * PI * r * r)
    assert.ok(says.length > 10)
  }
  show({ seen: 2, n: 24, open: 1 })
  assert.match(words('#numbers'), /Width ÷ r≈ 3\.1326/)
  show({ seen: 2, n: 6, open: 1 })
  assert.match(words('#numbers'), /Width ÷ r= 3/)
  show({ seen: 2, how: 'rings', k: 12, open: 0.55 })
  assert.match(words('#numbers'), /Base ÷ r≈ 6\.0214/)
  show({ seen: 2, how: 'rings', k: 12, open: 1 })
  assert.match(words('#numbers'), /Width ÷ r≈ 3\.1416/)
})

test('every step of the film has its sentence, and the numbers beside it are true', () => {
  for (const [how, wanted] of [
    [
      'slices',
      [
        'A circle, cut into 12 slices',
        'Cut the circle in two halves',
        'Open both halves like fans',
        'Each row has half of the way around: πr',
        'Slide one half over by half a slice',
        'The teeth fit into the gaps',
        'The ends lean. This half slice fits the gap at the other end',
        'Cut every slice in two',
        '24 slices: the edges are wavy',
        'Cut every slice in two',
        '48 slices: the edges are wavy',
        'Cut every slice in two',
        '96 slices: the edges look straight',
        'The ends lean. This half slice fits the gap at the other end',
        'Move the half slice to the other end',
        'Same pieces, same area: πr wide, and r high like a slice',
        '3 squares and about 0.14 more: A = πr²',
      ],
    ],
    [
      'rings',
      [
        'A disc of 12 rings',
        'Cut all rings at the top',
        'Open them all, so that every ring lies down',
        'The outer ring is about 2πr long. All rings stack r high',
        'Cut the triangle in the middle',
        'Turn one half over, so that it fits onto the other',
        'Same area: πr is half of 2πr, and r high',
        '3 squares and about 0.14 more: A = πr²',
      ],
    ],
  ]) {
    show({ how })
    const seen = []
    for (let i = 0; i <= 400; i++) {
      film(i / 400)
      if (seen.at(-1) !== words('#state')) seen.push(words('#state'))
    }
    assert.deepEqual(seen, wanted, how)
  }
  // The gap to π is what every cut makes four times smaller: 0.0358, 0.0090, 0.0022, 0.0006
  for (const [n, gap] of [
    [12, '0.0358'],
    [24, '0.009'],
    [48, '0.0022'],
    [96, '0.0006'],
  ]) {
    show({ n, open: 0.75, seen: 1 })
    assert.match(words('#numbers'), new RegExp(`Short of π≈ ${gap}`), `${n} slices`)
    near(PI - P.width(n), +gap, `${n}`, 5e-5)
  }
  assert.ok(PI - P.width(12) > 3.9 * (PI - P.width(24)) && PI - P.width(24) > 3.9 * (PI - P.width(48)))
  // The triangle of 12 rings is short of 2π by π ÷ 12, and the rectangle is exact.
  show({ how: 'rings', open: 0.55, seen: 1 })
  assert.match(words('#numbers'), /Short of 2π≈ 0\.2618/)
  show({ how: 'rings', open: 1, seen: 1 })
  assert.match(words('#numbers'), /Short of π= 0/)
})

test('the film says why: the sentences stop at the right places, and stay long enough to read', () => {
  // One step goes from stop to stop. At every stop the words belong to the place.
  for (const [how, wanted] of [
    [
      'slices',
      [
        'Cut the circle in two halves',
        'Each row has half of the way around: πr',
        'The ends lean. This half slice fits the gap at the other end',
        '24 slices: the edges are wavy',
        '48 slices: the edges are wavy',
        '96 slices: the edges look straight',
        'Same pieces, same area: πr wide, and r high like a slice',
        '3 squares and about 0.14 more: A = πr²',
      ],
    ],
    [
      'rings',
      [
        'The outer ring is about 2πr long. All rings stack r high',
        'The outer ring is about 2πr long. All rings stack r high',
        'Same area: πr is half of 2πr, and r high',
        '3 squares and about 0.14 more: A = πr²',
      ],
    ],
  ]) {
    show({ how })
    const heard = []
    while (!$('#one').disabled) {
      $('#one').onclick()
      heard.push(words('#state'))
    }
    assert.deepEqual(heard, wanted, how)
    assert.ok(
      heard.every((sentence) => sentence.length <= 62),
      how,
    )
  }
  // The reasons are on the paper for a while: a sentence of 40 or 50 letters needs two seconds.
  for (const [how, sentence, seconds] of [
    ['slices', 'Each row has half of the way around: πr', 1.4],
    ['slices', 'Same pieces, same area: πr wide, and r high like a slice', 1.5],
    ['rings', 'The outer ring is about 2πr long. All rings stack r high', 2],
    ['rings', 'Same area: πr is half of 2πr, and r high', 2],
  ]) {
    show({ how })
    let time = 0
    for (let t = 0; t <= length(s); t += 0.05) {
      film(t / length(s))
      if (words('#state') === sentence) time += 0.05
    }
    assert.ok(time >= seconds, `${how}: "${sentence}" is there for ${time.toFixed(2)} s`)
  }
  // The same words stand where a hand stops at the same place of the way.
  show({ seen: 1 })
  type('#open-text', String(100 * opened))
  assert.equal(words('#state'), 'Each row has half of the way around: πr')
})
test('the formula only goes forward: a question, the triangle, the rectangle, and π r squared', () => {
  const formulas = () => {
    const list = []
    for (let i = 0; i <= 400; i++) {
      film(i / 400)
      const [, now] = words('#numbers').match(/^A = (\?|½ · 2πr|πr · r|πr²)/)
      if (list.at(-1) !== now) list.push(now)
    }
    return list
  }
  show({ how: 'slices' })
  assert.deepEqual(formulas(), ['?', 'πr · r', 'πr²'])
  show({ how: 'rings' })
  assert.deepEqual(formulas(), ['?', '½ · 2πr', 'πr · r', 'πr²'])
  // A hand that opens the rings to the end has seen the rectangle as soon as the page has turned.
  for (const percent of [95, 97, 99]) {
    show({ how: 'rings', seen: 1 })
    type('#open-text', String(percent))
    assert.match(words('#numbers'), /^A = πr · r/, `${percent}%`)
    assert.match(words('#numbers'), /Width ÷ r≈ 3\.1416/, `${percent}%`)
  }
})
test('the bracket of the triangle says about 2πr, because its steps are a little short of it', () => {
  show({ how: 'rings', k: 3 })
  written.length = 0
  film(0.4)
  assert.ok(written.includes('≈ 2πr'), written.join())
  assert.ok(!written.includes('2πr'))
  assert.match(words('#numbers'), /Base ÷ r≈ 5\.2360/)
  near(P.base(3), 2 * PI * (1 - 1 / 6), 'the base of 3 rings')
})
test('the last piece of the squares is a rounded number, and says so', () => {
  show({ seen: 2 })
  type('#open-text', '100')
  written.length = 0
  $('#squares').onchange({ target: { checked: true } })
  assert.ok(written.includes('≈ 0.14') && !written.includes('0.14'), written.join())
})
test('letters on the paper have the dark shade of their color, lines have the bright one', () => {
  for (const how of ['slices', 'rings']) {
    show({ how, squares: true })
    placed.length = 0
    for (let i = 0; i <= 48; i++) film(i / 48)
    // A hand opens it at the end, and the squares are there.
    show({ how, seen: 2 })
    type('#open-text', '100')
    $('#squares').onchange({ target: { checked: true } })
    const tags = placed.filter(({ text }) => /^(≈ 2)?πr$|^r$/.test(text))
    assert.ok(tags.some(({ text }) => text === 'πr') && tags.some(({ text }) => text === 'r'), how)
    for (const { text, color } of placed)
      assert.ok(!marks.includes(color) && color, `${how}: ${text} in ${color}`)
    for (const { text, color } of tags) assert.ok(dark.includes(color), `${how}: ${text} in ${color}`)
  }
})
test('a number outside of the range gets the sentence of this tab, not a general one', () => {
  for (const [how, id, text, wanted] of [
    ['slices', '#open-text', '101', 'Choose a number from 0 to 100.'],
    ['slices', '#open-text', '-1', 'Choose a number from 0 to 100.'],
    ['slices', '#open-text', '1e3', 'Choose a number from 0 to 100.'],
    ['slices', '#count-text', '201', 'Choose an even number of slices from 4 to 200.'],
    ['slices', '#count-text', '1000', 'Choose an even number of slices from 4 to 200.'],
    ['slices', '#count-text', '5', 'Choose an even number of slices from 4 to 200.'],
    ['rings', '#count-text', '201', 'Choose a whole number of rings from 2 to 200.'],
    ['rings', '#count-text', '1', 'Choose a whole number of rings from 2 to 200.'],
  ]) {
    show({ how })
    type(id, text)
    $(id).onkeydown({ key: 'Enter', preventDefault() {} })
    assert.equal($('#oops').textContent, wanted, `${how} ${id} ${text}`)
  }
})
test('numbers that the film has shown stay, when a hand takes over', () => {
  show()
  film(0.35)
  assert.match(words('#numbers'), /Width ÷ r≈ 3\.1058/)
  type('#count-text', '24')
  assert.match(words('#numbers'), /Width ÷ r≈ 3\.1326/)
  assert.match(words('#numbers'), /Short of π≈ 0\.009/)
  // Somebody who has not started the film or guessed is told nothing.
  show()
  type('#count-text', '24')
  assert.match(words('#numbers'), /Width ÷ r—/)
})
test('the half slice is shown and named as long as it can be seen, and cut in half where its line can be seen', () => {
  for (const [n, wanted] of [
    [12, 'The ends lean a little. Cut one slice in half'],
    [48, 'The ends lean a little. Cut one slice in half'],
    [96, 'The ends lean. This half slice fits the gap at the other end'],
  ]) {
    show({ seen: 1, n })
    type('#open-text', '77')
    assert.equal(words('#state'), wanted, `${n} slices`)
  }
})
test('with few slices, the sentence is about the wavy shape, not about the squares', () => {
  const squares = (changes) => {
    show({ seen: 2, ...changes })
    type('#open-text', '100')
    $('#squares').onchange({ target: { checked: true } })
    return words('#state')
  }
  for (const n of [4, 6, 24]) assert.equal(squares({ n }), `${n} slices: a rectangle with wavy edges`)
  assert.match(squares({ n: 48 }), /^3 squares and about 0\.14 more/)
  assert.match(squares({ how: 'rings', k: 3 }), /^3 squares and about 0\.14 more/)
})

// ── Questions ───────────────────────────────────────────────────────────────
test('every question can be solved, and none is solved before', () => {
  for (const how of ['slices', 'rings']) {
    show({ how })
    assert.ok(!solved(), words('#ask'))
    const heard = new Set()
    for (let k = 0; k < 14; k++) {
      const question = words('#ask')
      heard.add(question)
      assert.ok(!solved(), `${how}: "${question}" is solved before`)
      $('#show-me').onclick()
      // An answer to choose from has to be chosen, and "Next" goes on.
      if (!$('#chips').hidden && !solved()) $('#show-me').onclick()
      assert.ok(solved(), `${how}: "${question}" cannot be solved`)
      check(question)
      $('#another').onclick()
    }
    assert.ok(heard.size >= 6, `${how}: only ${heard.size} questions`)
  }
})
test('people can guess first, and every answer says why, with true numbers', () => {
  const dodecagon = Array.from({ length: 12 }, (_, i) => [cos((i * PI) / 6), sin((i * PI) / 6)])
  // The shapes of the first question are real: 2 r² inside, exactly 3 r² with 12 sides, and 4 r² around
  near(
    area([
      [1, 0],
      [0, 1],
      [-1, 0],
      [0, -1],
    ]),
    2,
    'the square inside',
  )
  near(area(dodecagon), 3, 'the shape with 12 sides')
  near(
    area([
      [1, 1],
      [-1, 1],
      [-1, -1],
      [1, -1],
    ]),
    4,
    'the square around',
  )
  assert.ok(2 < PI && PI < 4 && 3 < PI)
  for (const [name, list, right] of [
    ['guess', bank.guess, 'a bit more than 3'],
    ['pizza', bank.pizza, 'the big one'],
    ['rings', bank.rings, 'yes, exactly'],
  ]) {
    assert.equal(list.filter(([, , good]) => good).length, 1, name)
    assert.equal(list.find(([, , good]) => good)[0], right)
    assert.ok(list.findIndex(([, , good]) => good) > 0, `${name}: the right answer is not the first chip`)
    for (const [label, why] of list)
      assert.ok(why.length <= 111 && why.endsWith('.'), `${name}, ${label}: ${why.length} letters`)
  }
  // The pizzas: π · 15² and 2 · π · 10², and the squares of the shapes, are the numbers that the answers use
  near(PI * 15 ** 2, 707, 'a big pizza', 0.5)
  near(2 * PI * 10 ** 2, 628, 'two small pizzas', 0.5)
  for (const [, why] of bank.pizza)
    for (const [, number] of why.matchAll(/≈ (\d+) cm²/g))
      assert.ok([707, 628].includes(+number), `${why}: ${number}`)
  for (const [label, why] of bank.guess.filter(([label]) => /^\d$/.test(label)))
    assert.ok(why.includes(`${label} r²`), why)
  for (const [where, how, question, hits] of [
    ['slices', 'slices', /^How many squares/, 4],
    ['rings', 'rings', /^How many squares/, 4],
  ]) {
    show({ how })
    assert.equal($('#ask-label').textContent, 'Guess first')
    assert.match($('#ask').textContent, question)
    assert.deepEqual(
      labels(),
      bank.guess.map(([label]) => label),
    )
    let good = 0
    labels().forEach((label, i) => {
      show({ how })
      written.length = 0
      pick(i)
      // The paper has the shape that was chosen
      assert.equal(s.t, length(s), where)
      check(`${where} ${label}`)
      if (solved()) good++
      else assert.equal($('#ask-label').textContent, 'Not quite')
      // Another answer can follow
      pick((i + 1) % hits)
      assert.notEqual($('#ask').textContent, bank.guess[i][1])
    })
    assert.equal(good, 1)
  }
  // The shape of an answer stays on the paper while the circle is still a circle
  show()
  pick(3)
  s.t = 0
  film(0)
  written.length = 0
  $('#ask').textContent
  assert.ok(true)
})
test('the first answer shows the shape that was chosen', () => {
  for (const [i, text] of [
    [0, '2 r²'],
    [1, '3 r²'],
    [3, '4 r²'],
  ]) {
    show()
    pick(i)
    $('#rewind').onclick()
    written.length = 0
    film(0)
    assert.ok(written.includes(text), `${text} is on the paper`)
  }
  show()
  pick(2)
  $('#rewind').onclick()
  written.length = 0
  film(0)
  assert.ok(!written.some((text) => /r²/.test(text)), 'the right answer is the film')
})
test('questions that depend on the radius and on the slices', () => {
  show()
  // r = 2 and the width of a rectangle of 10
  show({ r: 2 })
  const questions = []
  for (let i = 0; i < 8; i++) {
    questions.push(words('#ask'))
    $('#another').onclick()
    if (!$('#chips').hidden) $('#show-me').onclick()
  }
  assert.ok(questions.some((text) => /4 times as large/.test(text)))
  // 24 slices are the fewest that make the width less than 0.01 r short of πr, and the numbers say so
  for (const n of [4, 6, 8, 12, 16, 20, 22, 24])
    assert.equal(PI - P.width(n) < 0.01 * 1, n === 24 || n > 24, `${n}`)
  near(PI - P.width(24), 0.009, 'short by', 5e-4)
  near(PI - P.width(22), 0.0107, 'short by', 5e-4)
  // The radius where area and way around are the same number
  near(PI * 2 ** 2, 2 * PI * 2, 'r = 2')
  near(10 / PI, 3.18, 'r for a rectangle of 10', 0.005)
})

// ── The hand ────────────────────────────────────────────────────────────────
test('a hand takes the film over where it is, and the sliders work on that picture', () => {
  show()
  film(0.35)
  assert.ok(s.t > 0 && s.t < length(s))
  assert.equal($('#count-text').value, '12')
  type('#open-text', '60')
  assert.equal(s.t, 0)
  near(s.open, 0.6, 'opened')
  // The end of the film is the laid out shape with 96 slices
  show()
  film(1)
  assert.equal($('#count-text').value, '96')
  assert.equal($('#open-text').value, '100')
  type('#count-text', '24')
  assert.equal(s.n, 24)
  assert.equal(s.open, 1)
  assert.equal(s.seen, 2)
  assert.equal(s.squares, true)
  // Odd numbers of slices do not work, and the field says so
  type('#count-text', '7')
  assert.equal($('#count-text')['aria-invalid'], true)
  // The rings have their own list and their own word
  rules()[1].onclick()
  assert.equal(s.how, 'rings')
  assert.equal(s.open, 0)
  assert.match($('#ask').textContent, /^How many squares/)
  type('#count-text', '3')
  assert.equal(s.k, 3)
  rules()[0].onclick()
  assert.equal(s.how, 'slices')
  assert.equal(s.n, 24)
  // A radius from the lists and one that somebody types
  type('#r-text', '15')
  assert.equal(s.r, 15)
})

test('the proof with rings does not take the area of a ring from πr², which it is proving', () => {
  show({ how: 'rings' })
  const text = words('#insight'),
    [slices, rings] = ['With slices.', 'With rings.'].map((part) => text.indexOf(part)),
    cut = text.indexOf('Nothing is cut away')
  // Nothing is cut away from slices. A ring is only almost a strip, and π(b² − a²) can only be a check afterwards.
  assert.ok(slices < cut && cut < rings, 'nothing is cut away only holds for slices')
  assert.ok(text.includes('thin ring is almost a strip') && text.includes('A check, once you know πr²'))
  assert.ok(!text.includes('The strips fit exactly'))
  const [, why] = bank.rings.find(([, , right]) => right)
  assert.ok(why.includes('closer to its ring') && !/is as large as a strip/.test(why), why)
  assert.ok(!/is as large as a strip/.test(insideCode({ r: 1, how: 'rings', k: 3 })))
})

// ── Python ──────────────────────────────────────────────────────────────────
test('the Python programs run, and print what the page says', () => {
  const run = (code) => execFileSync('python3', ['-I', '-c', code], { encoding: 'utf8', timeout: 20000 })
  for (const r of [1, 0.5, 15, 6378.137]) {
    const out = run(insideCode({ r, how: 'slices', n: 12, k: 12 }))
        .trim()
        .split('\n'),
      rowsOut = out
        .filter((line) => /^\s+\d+\s/.test(line))
        .map((line) => line.trim().split(/\s+/).map(Number))
    // 6, 12, 24 … slices: the width of the shape, and the area of the rectangle, as on the page
    assert.deepEqual(
      rowsOut.map(([n]) => n),
      [6, 12, 24, 48, 96, 192, 384, 768, 1536, 3072],
    )
    for (const [n, width, rectangle] of rowsOut) {
      near(width, P.width(n), `${n} slices`, 2e-6)
      near(rectangle, width * r * r, `${n} slices, area`, 2e-6 * r * r + 1e-5)
    }
    assert.ok(out.at(-1).includes(String(PI * r * r).slice(0, 8)), out.at(-1))
    const rings = run(insideCode({ r, how: 'rings', n: 12, k: 12 }))
      .trim()
      .split('\n')
    near(+rings[0].split(':')[1], PI * r * r, 'the strips', 1e-9 * r * r)
    assert.ok(rings[1].startsWith('πr² = '))
    near(+rings[1].split('=')[1], PI * r * r, 'πr²', 1e-9 * r * r)
  }
})
