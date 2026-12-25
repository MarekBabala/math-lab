// The slices of a circle, and the bounds for π
import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as S from './slices.mjs'
import { rounds, hunters } from './rounds.mjs'
const { PI, abs, sin, cos, tan, hypot } = Math,
  near = (a, b, words, least = 1e-9) => assert.ok(abs(a - b) <= least, `${words}: ${a} and ${b}`),
  counts = [3, 4, 5, 6, 7, 8, 12, 24, 48, 96, 100]
// The first 60 digits of π, from the lesson Point
const pi = '3.14159265358979323846264338327950288419716939937510582097494'

test('the way around a circle lies between the two shapes, and doubling finds the digits of π', () => {
  for (const n of [...counts, 192, 384, 3072, 24576]) {
    const { inside, outside, known } = S.bounds(n),
      { share, gap } = S.between(n)
    near(inside, n * sin(PI / n), n + ' inside', 1e-13)
    near(outside, n * tan(PI / n), n + ' outside', 1e-12)
    assert.ok(inside < PI && PI < outside, n + ' slices')
    assert.ok(pi.startsWith(known), `${n}: ${known}`)
    near(inside + share * gap, PI, n + ' between', 1e-12)
  }
  // Without any help from π, down to digits that no ordinary number has
  for (let k = 0; k <= 100; k++) {
    const { known } = S.bounds(3 * 2 ** k)
    assert.ok(pi.startsWith(known), `3·2^${k}: ${known}`)
    if (k) assert.ok(known.length >= S.bounds(3 * 2 ** (k - 1)).known.length, 'digits get lost at 3·2^' + k)
  }
  // What people have found by hand: 3.14 with 96 slices, and 35 decimals with 2^62
  assert.equal(S.bounds(96).known, '3.14')
  assert.equal(S.bounds(6).inside, 3)
  assert.equal(S.bounds(4).outside, 4)
  assert.equal(S.bounds(2 ** 62).known, pi.slice(0, 37))
  near(S.between(3 * 2 ** 14).share, 1 / 3, 'π is one third of the way', 1e-6)
  assert.deepEqual(
    ['3.1410', '3.1427', '3.1', '4'].map((x) => S.shared('3.1410', x)),
    ['3.1410', '3.14', '3.1', ''],
  )
})

test('rounded bounds are still bounds', () => {
  assert.deepEqual(S.certain(96), { low: '3.1410', high: '3.1428' })
  assert.deepEqual(S.certain(48), { low: '3.1393', high: '3.1461' })
  assert.deepEqual(S.certain(6), { low: '3.0000', high: '3.4642' })
  assert.deepEqual(S.certain(4), { low: '2.8284', high: '4.0000' })
  for (const n of [...counts, 3072, 24576, 2 ** 62])
    for (const digits of [2, 4, 8]) {
      const { low, high } = S.certain(n, digits),
        { inside, outside } = S.bounds(n)
      assert.ok(+low <= inside + 1e-13 && +high >= outside - 1e-13, `${n} slices: ${low} and ${high}`)
      assert.ok(+low > inside - 1.01 * 10 ** -digits && +high < outside + 1.01 * 10 ** -digits)
      assert.ok(low.length === digits + 2 && high.length === digits + 2)
    }
})

test('the people in the lesson could find these digits, and the real circles are as large as they say', () => {
  const by = Object.fromEntries(hunters.map((h) => [h.name, S.bounds(h.sides)]))
  assert.ok(by.Archimedes.inside > 223 / 71 && by.Archimedes.outside < 22 / 7)
  assert.equal(by['Liu Hui'].known, '3.14159')
  assert.ok(by['Zu Chongzhi'].inside > 3.1415926 && by['Zu Chongzhi'].outside < 3.1415927)
  assert.equal(by['al-Kashi'].known, pi.slice(0, 18))
  assert.equal(by['Ludolph van Ceulen'].known, pi.slice(0, 37))
  assert.equal(3 * 2 ** 28, 805306368)
  // The equator is 40,075 km long.
  assert.equal(Math.round(2 * PI * rounds.earth.r), 40075)
  for (const { name, r, unit, says } of Object.values(rounds))
    assert.ok(name && r > 0 && unit && says.endsWith('.'))
})

test('a slice keeps its shape wherever it is', () => {
  for (const n of counts)
    for (const slice of [
      ...S.roll(n, 1.3, 2),
      ...S.chain(n, n, 1.3, 0.4),
      ...S.upsideDown(S.chain(2, n, 1.3, 1)),
    ]) {
      const [tip, ...rim] = S.outline(slice, 1.3, n)
      for (const p of rim) near(hypot(p[0] - tip[0], p[1] - tip[1]), 1.3, 'the rim')
      near(hypot(rim[0][0] - rim.at(-1)[0], rim[0][1] - rim.at(-1)[1]), S.chord(1.3, n), 'the straight edge')
      const [a, b] = [rim[0], rim.at(-1)],
        middle = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]
      near(hypot(middle[0] - tip[0], middle[1] - tip[1]), S.height(1.3, n), 'the height')
    }
})

test('the wheel rolls without slipping and leaves its slices standing on its rim', () => {
  for (const n of counts)
    for (const r of [0.5, 2]) {
      const around = 2 * PI * r,
        start = S.roll(n, r, 0)
      assert.ok(
        start.every((s) => !s.stands && hypot(s.tip[0], s.tip[1] - r) < 1e-12),
        'one whole circle',
      )
      near(start.at(-1).turn - start[0].turn, 2 * PI - 2 * S.half(n), 'the slices fill it')
      const end = S.roll(n, r, around)
      assert.ok(end.every((s, k) => s.stands && !s.turn && abs(s.tip[0] - ((k + 0.5) * around) / n) < 1e-9))
      for (let i = 0; i <= 200; i++) {
        const x = (around * i) / 200,
          now = S.roll(n, r, x),
          later = S.roll(n, r, x + 1e-6)
        for (const [k, slice] of now.entries()) {
          near(hypot(slice.tip[0] - later[k].tip[0], slice.tip[1] - later[k].tip[1]), 0, 'no jump', 2e-6)
          near(slice.turn, later[k].turn, 'no jerk', 2e-6 / r)
          // Nothing goes through the ground.
          assert.ok(S.outline(slice, r, n).every(([, y]) => y > -1e-9))
        }
      }
    }
})

test('the chain opens without a gap or a tear, and two rows fit into each other', () => {
  for (const n of [4, 6, 8, 12, 24, 48, 100]) {
    const r = 1.7,
      m = n / 2,
      c = S.chord(r, n),
      h = S.height(r, n)
    assert.ok(
      S.chain(m, n, r, 0).every((s) => hypot(...s.tip) < 1e-9),
      'closed: all tips in the middle',
    )
    for (const open of [0, 0.2, 0.5, 0.9, 1]) {
      const slices = S.chain(m, n, r, open)
      for (let j = 1; j < m; j++) {
        const [a, b] = [S.onRim(slices[j - 1], r, S.half(n)), S.onRim(slices[j], r, -S.half(n))]
        near(hypot(a[0] - b[0], a[1] - b[1]), 0, `${n} slices hang together at ${open}`)
        // Neighbors never turn into each other.
        const turn = slices[j].turn - slices[j - 1].turn
        assert.ok(turn > -1e-12 && turn <= 2 * S.half(n) + 1e-12)
      }
    }
    // The second row, upside down, moves half an edge to the side and down to the first one. Then every tip
    // of it touches a corner of the first row, and every tip of the first row touches a corner of it.
    const low = S.chain(m, n, r, 1),
      high = S.shifted(S.upsideDown(low), c / 2, -h),
      ends = (s) => [S.onRim(s, r, -S.half(n)), S.onRim(s, r, S.half(n))],
      meets = (p, list) => list.some((q) => hypot(p[0] - q[0], p[1] - q[1]) < 1e-9)
    assert.ok(
      high.every((s) => meets(s.tip, low.flatMap(ends))),
      n + ' slices from above',
    )
    assert.ok(
      low.slice(1).every((s) => meets(s.tip, high.flatMap(ends))),
      n + ' slices from below',
    )
    // This shape is as wide as half of the straight edges, and with many slices that is πr.
    near(m * c, PI * r, 'the width', (PI * r * (PI / n) ** 2) / 5.9)
  }
})

test('a row can be cut again: every slice falls apart into two', () => {
  for (const n of [4, 6, 12, 48]) {
    const r = 1.3,
      m = n / 2,
      row = S.chain(m, n, r, 1),
      closed = S.split(m, n, r, 0),
      open = S.split(m, n, r, 1)
    // At first, the two halves lie where the whole slice was.
    for (const [j, slice] of row.entries())
      for (const k of [0, 1]) {
        const part = closed[2 * j + k]
        near(hypot(part.tip[0] - slice.tip[0], part.tip[1] - slice.tip[1]), 0, `${n} slices, tip ${j}`)
        const corner = S.onRim(part, r, (k ? 1 : -1) * S.half(2 * n)),
          before = S.onRim(slice, r, (k ? 1 : -1) * S.half(n))
        near(hypot(corner[0] - before[0], corner[1] - before[1]), 0, `${n} slices, corner ${j}`)
      }
    // In the end, they are the row of a circle that was cut twice as often.
    for (const [j, slice] of S.chain(n, 2 * n, r, 1).entries()) {
      near(open[j].tip[0], slice.tip[0], 'place')
      near(open[j].turn, 0, 'upright')
    }
    for (const at of [0.3, 0.8]) {
      const slices = S.split(m, n, r, at)
      for (let j = 1; j < 2 * m; j++) {
        const [a, b] = [S.onRim(slices[j - 1], r, S.half(2 * n)), S.onRim(slices[j], r, -S.half(2 * n))]
        near(hypot(a[0] - b[0], a[1] - b[1]), 0, 'they hang together')
      }
    }
  }
})

test('every ring keeps its length while it opens, and all of them fill a triangle', () => {
  for (const r of [0.2, 1, 3])
    for (const open of [0, 0.3, 0.7, 0.999999, 1]) {
      const points = S.ring(r, open, 400)
      let long = 0
      for (let i = 1; i < points.length; i++)
        long += hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1])
      near(long, 2 * PI * r, 'the length at ' + open, 1e-3 * r)
      if (open === 1) assert.ok(points.every(([, y]) => abs(y + r) < 1e-12))
      if (!open) assert.ok(points.every(([x, y]) => abs(hypot(x, y) - r) < 1e-9))
    }
  // The ends of the flat rings lie on one straight line from the middle of the disc.
  for (const r of [0.5, 1, 2]) near(S.ring(r, 1).at(-1)[0] / r, PI, 'on one line')
  // Strips instead of rings have the same area, one by one and all together.
  for (const count of [1, 3, 12, 100]) {
    let area = 0
    for (const { radius, width } of S.rings(count, 1.4)) {
      const [low, high] = [radius - width / 2, radius + width / 2]
      near(2 * PI * radius * width, PI * (high ** 2 - low ** 2), 'one strip')
      area += 2 * PI * radius * width
    }
    near(area, PI * 1.4 ** 2, count + ' strips')
  }
})
