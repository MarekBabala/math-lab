// The mathematics of the lesson Sphere against SymPy. Every reference below was computed there with exact
// arithmetic, for example (SymPy 1.14):
//   x, r = sp.symbols('x r', positive=True)
//   sp.integrate(sp.pi * (r**2 - x**2), (x, -r, r))                          # 4*pi*r**3/3
//   dx = 2*R/n; sum((R**2 - (-R + (k + s)*dx)**2) * dx for k in range(n))    # s = 0, 1/2, 1 (times pi)
//   sp.integrate(2*sp.pi*sp.sqrt(r**2 - x**2)*sp.sqrt(1 + sp.diff(sp.sqrt(r**2 - x**2), x)**2), (x, a, b))
//                                                                            # 2*pi*r*(b - a)
import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as B from './ball.mjs'
import { spheres, realBalls } from './samples.mjs'

const { PI } = Math
const near = (a, b, eps = 1e-9) =>
  assert.ok(Math.abs(a - b) <= eps * Math.max(1, Math.abs(b)), `${a} is not ${b}`)
// A fraction as SymPy writes it: 43/4, or 16 for a whole number
const text = ({ top, bottom }) => (bottom === 1n ? String(top) : `${top}/${bottom}`)
const radii = [2, 0.8, 3.35, 11, 2.5, 1737.4, 6371]

test('a ball, its can and its skin', () => {
  for (const r of radii) {
    const [V, can, S, flat] = [B.volume(r), B.can(r), B.skin(r), B.disc(r)]
    near(V.value, (4 / 3) * PI * r ** 3)
    near(V.value / can.value, 2 / 3)
    // Exactly 2/3, not only close
    assert.equal(text(V.exact.over(can.exact)), '2/3')
    near(S.value, 4 * PI * r * r)
    assert.equal(text(S.exact.over(flat.exact)), '4')
  }
  assert.equal(B.written(B.volume(2)).text, '32π/3')
  assert.equal(B.written(B.skin(2)).text, '16π')
  // SymPy: V/π and S/π
  assert.equal(text(B.volume(11).exact), '5324/3')
  assert.equal(text(B.volume(0.8).exact), '256/375')
  assert.equal(text(B.volume(3.35).exact), '300763/6000')
  assert.equal(text(B.skin(6371).exact), '162358564')
  assert.equal(text(B.skin(1737.4).exact), '301855876/25')
})

// The coin sums as SymPy gives them, as fractions of π: radius, number of coins, rule.
const reference = {
  '2 1 mid': '16',
  '2 1 left': '0',
  '2 2 mid': '12',
  '2 3 left': '256/27',
  '2 3 mid': '304/27',
  '2 4 mid': '11',
  '2 4 left': '10',
  '2 8 left': '21/2',
  '2 8 mid': '43/4',
  '2 8 right': '21/2',
  '2 16 left': '85/8',
  '2 16 mid': '171/16',
  '2 100 left': '6666/625',
  '2 100 mid': '6667/625',
  '0.8 1 mid': '128/125',
  '0.8 3 mid': '2432/3375',
  '0.8 8 mid': '86/125',
  '0.8 100 right': '53328/78125',
  '3.35 1 mid': '300763/4000',
  '3.35 4 left': '300763/6400',
  '3.35 16 mid': '51430473/1024000',
  '11 2 mid': '3993/2',
  '11 3 right': '42592/27',
  '11 8 mid': '57233/32',
  '2.5 4 mid': '1375/64',
  '2.5 100 mid': '6667/320',
  '1737.4 3 mid': '24911108950714/3375',
  '1737.4 16 left': '11144443477951/1600',
  '6371 1 mid': '517193205622',
  '6371 8 right': '5430528659031/16',
  '6371 100 mid': '1724063550940937/5000',
}
test('the sum of coins is an exact fraction of π, as in SymPy', () => {
  for (const [key, fraction] of Object.entries(reference)) {
    const [r, n, rule] = key.split(' '),
      { sum } = B.coins(+r, +n, rule)
    assert.equal(text(sum.exact), fraction, key)
    // The numbers that the picture uses are the same ones.
    near(sum.of, +sum.exact, 1e-12)
    near(sum.value, sum.of * PI)
  }
})
test('the closed forms: left and right V(1 − 1/n²), middle V(1 + 1/(2n²)), for every r and n', () => {
  for (const r of radii)
    for (const n of [1, 2, 3, 4, 5, 7, 8, 10, 11, 16, 22, 23, 32, 64, 100, 200]) {
      const V = B.volume(r)
      for (const rule of B.RULES) {
        const { sum } = B.coins(r, n, rule),
          f = B.factor(rule, n)
        // With fractions the sum is exactly V times the factor.
        assert.equal(text(sum.exact), text(V.exact.times(f)), `${r} ${n} ${rule}`)
        near(sum.value, V.value * +f, 1e-10)
      }
      near(+B.factor('mid', n), 1 + 1 / (2 * n * n), 1e-14)
      near(+B.factor('left', n), 1 - 1 / (n * n), 1e-14)
      assert.equal(text(B.factor('left', n)), text(B.factor('right', n)))
    }
  // One coin is the can around the ball (middle) or nothing at all (left and right).
  near(B.coins(2, 1, 'mid').sum.value, B.can(2).value)
  assert.equal(B.coins(2, 1, 'left').sum.value, 0)
})
test('a sum without fractions is still a number: for any radius that is not a short decimal', () => {
  const r = Math.SQRT2,
    { sum, volume } = B.coins(r, 8, 'mid')
  assert.equal(sum.exact, null)
  near(sum.value, volume.value * (1 + 1 / 128), 1e-12)
  assert.equal(B.written(sum).exact, false)
  assert.equal(B.written(sum).sign, '≈')
  assert.equal(B.exactly(0.1 + 0.2), null)
  assert.equal(B.exactly(1e21), null)
  assert.equal(B.exactly(1e-7), null)
  assert.equal(text(B.exactly(6371.0)), '6371')
  assert.equal(text(B.exactly(-0.8)), '-4/5')
})
test('the eight coins of the film: 15/32, 39/32, 55/32, 63/32 and back', () => {
  const { list, sum, thick, error } = B.coins(2, 8, 'mid')
  assert.deepEqual(
    list.map(({ exact }) => text(exact)),
    ['15/32', '39/32', '55/32', '63/32', '63/32', '55/32', '39/32', '15/32'],
  )
  assert.deepEqual(
    list.map(({ radius }) => +radius.toFixed(2)),
    [0.97, 1.56, 1.85, 1.98, 1.98, 1.85, 1.56, 0.97],
  )
  assert.equal(thick, 0.5)
  // Where each coin starts, and where its radius is read
  assert.deepEqual(
    list.map(({ x }) => x),
    [-1.75, -1.25, -0.75, -0.25, 0.25, 0.75, 1.25, 1.75],
  )
  near(sum.value, 33.7721, 1e-6)
  near(error, 0.2618, 1e-3)
  assert.equal(B.written(sum, (n) => n.toFixed(2)).rounded, '33.77')
  // The coins lie next to each other and fill the width of the ball.
  list.forEach(({ a, b }, k) => near(b - a, thick) && (k ? near(a, list[k - 1].b) : near(a, -2)))
  near(list.at(-1).b, 2)
  // Left and right read the radius at the ends: a point at a pole, then the same coins the other way round
  const left = B.coins(2, 8, 'left').list.map(({ radius }) => radius),
    right = B.coins(2, 8, 'right').list.map(({ radius }) => radius)
  assert.equal(left[0], 0)
  assert.deepEqual(left.toReversed(), right)
})
test('the volume of a coin is (r² − x²) · thickness, without the noise of a square root that is squared again', () => {
  // r = 1 with 4 coins on the left: 3/4 · 1/2 = 3/8 exactly, and so is every coin that is a dyadic fraction.
  assert.deepEqual(
    B.coins(1, 4, 'left').list.map(({ of }) => of),
    [0, 0.375, 0.5, 0.375],
  )
  assert.deepEqual(
    B.coins(2, 8, 'mid').list.map(({ of }) => of * 32),
    [15, 39, 55, 63, 63, 55, 39, 15],
  )
})
test('twice as many coins: the error is four times smaller, for every rule', () => {
  for (const rule of B.RULES)
    for (const n of [1, 2, 3, 8, 20, 50, 100]) {
      const [one, two] = [B.coins(2, n, rule).error, B.coins(2, 2 * n, rule).error]
      near(one / two, 4, 1e-9)
    }
  // The panel says +0.065, +0.016, +0.004 for 16, 32 and 64 middle coins (r = 2).
  assert.deepEqual(
    [16, 32, 64].map((n) => +B.coins(2, n, 'mid').error.toFixed(3)),
    [0.065, 0.016, 0.004],
  )
  // Left is too low, middle too high, for every n
  for (const n of [2, 5, 30]) {
    assert.ok(B.coins(2, n, 'left').error < 0)
    assert.ok(B.coins(2, n, 'mid').error > 0)
  }
})
test('how many coins make a sum less than 1 % off', () => {
  // 1 − 1/n² with n = 10 is off by exactly 1 %, which is not less than 1 %.
  assert.equal(B.fewest('left', 0.01), 11)
  assert.equal(B.fewest('right', 0.01), 11)
  assert.equal(B.fewest('mid', 0.001), 23)
  assert.equal(B.fewest('left', 0.05), 5)
  assert.equal(B.fewest('mid', 0.01), 8)
  for (const [rule, tolerance] of [
    ['left', 0.01],
    ['mid', 0.001],
    ['left', 0.1],
    ['mid', 0.05],
  ]) {
    const n = B.fewest(rule, tolerance)
    assert.ok(Math.abs(B.coins(2, n, rule).error / B.volume(2).value) < tolerance)
    assert.ok(Math.abs(B.coins(2, n - 1, rule).error / B.volume(2).value) >= tolerance)
  }
})
test('the way a sum is written: 10.75π, 32π/3, π, a rounded number', () => {
  for (const [top, bottom, written] of [
    [43n, 4n, '10.75π'],
    [32n, 3n, '32π/3'],
    [8n, 1n, '8π'],
    [1n, 1n, 'π'],
    [5n, 2n, '2.5π'],
    [15n, 32n, '15π/32'],
    [63n, 32n, '63π/32'],
    [1n, 2n, 'π/2'],
    [3n, 4n, '3π/4'],
    [256n, 375n, '256π/375'],
    [33177n, 1000n, '33.177π'],
    [11943936n, 375000n, null],
    [99999n, 1n, '99999π'],
    [100000n, 1n, null],
    [162358564n, 1n, null],
    [1234567n, 4n, null],
    [300763n, 6000n, null],
  ])
    assert.equal(B.piText({ exact: { top, bottom, negative: false } }), written, `${top}/${bottom}`)
  assert.equal(B.piText({ exact: null }), null)
  // The sign belongs in front of the first number: = for an exact one, ≈ for a rounded one.
  assert.deepEqual(
    B.written(B.volume(2), (n) => n.toFixed(2)),
    { text: '32π/3', exact: true, sign: '=', rounded: '33.51' },
  )
  assert.deepEqual(
    B.written(B.volume(2.88), (n) => n.toFixed(2)),
    { text: '100.06', exact: false, sign: '≈', rounded: '100.06' },
  )
})
test('a cut through the ball is a right triangle: c, the radius of the cut and r', () => {
  const { radius, area } = B.cut(2, 1.2)
  near(radius, 1.6)
  assert.equal(text(area.exact), '64/25')
  near(area.value, 8.042477193189871)
  assert.equal(B.written(area, (n) => n.toFixed(2)).rounded, '8.04')
  for (const r of [0.5, 2, 3.35, 11])
    for (const c of [-r, -0.7 * r, 0, 0.3 * r, r]) near(Math.hypot(c, B.cut(r, c).radius), r)
  assert.equal(B.cut(2, 2).radius, 0)
  // Beyond the ball there is no cut
  assert.equal(B.cut(2, 3).radius, 0)
  assert.equal(B.cut(2, 3).area.value, 0)
})
test('the radius for a wanted volume', () => {
  near(B.radiusFor(100), 2.879411911484861)
  for (const v of [1, 100, 5575.28, 1.08e12]) near(B.volume(B.radiusFor(v)).value, v, 1e-12)
  assert.equal(B.radiusFor(0), 0)
  assert.equal(B.radiusFor(-5), 0)
})

test('a zone of the skin is 2πr·h, wherever it is', () => {
  for (const r of [0.5, 2, 3.35, 6371])
    for (const [a, b] of [
      [-1, 1],
      [-0.5, 0.3],
      [0.2, 0.9],
      [-0.9, -0.2],
    ]) {
      const [x, y] = [a * r, b * r],
        { area, h } = B.zone(r, x, y)
      near(h, y - x)
      near(area.value, 2 * PI * r * (y - x))
      // The same number by adding up thin slanted ribbons: the circle around the middle of the ribbon, 2π r cos φ,
      // times its width along the ball
      let sum = 0
      const steps = 2000,
        angle = (u) => Math.asin(u / r)
      for (let k = 0; k < steps; k++) {
        const [u0, u1] = [x + ((y - x) * k) / steps, x + ((y - x) * (k + 1)) / steps]
        sum += 2 * PI * r * Math.cos((angle(u0) + angle(u1)) / 2) * B.slant(r, u0, u1)
      }
      near(sum, area.value, 1e-6)
    }
  // r = 2, from −0.5 to 1: 6π, 3/8 of the skin
  const { area } = B.zone(2, -0.5, 1)
  assert.equal(text(area.exact), '6')
  assert.equal(B.written(area).text, '6π')
  assert.equal(B.part(2, -0.5, 1), 3 / 8)
  assert.equal(B.part(2, -1, 1), 0.5)
  assert.equal(B.part(2, -2, 2), 1)
  // The order of the planes does not matter, and a plane beyond the pole cuts nothing more.
  assert.deepEqual(B.zone(2, 1, -0.5).area, B.zone(2, -0.5, 1).area)
  near(B.zone(2, -5, 1).area.value, 2 * PI * 2 * 3)
  assert.equal(B.zone(2, 3, 5).area.value, 0)
  // A zone 2.5 high on a ball of radius 2 is 10π.
  assert.equal(text(B.zone(2, -1.25, 1.25).area.exact), '10')
})
test('eight rings of the same height: the same area, but not the same width along the ball', () => {
  const list = B.rings(2, 8)
  assert.deepEqual(
    list.map(({ area }) => text(area.exact)),
    Array(8).fill('2'),
  )
  assert.deepEqual(
    list.map(({ slant }) => +slant.toFixed(4)),
    [1.4455, 0.6489, 0.5418, 0.5054, 0.5054, 0.5418, 0.6489, 1.4455],
  )
  assert.deepEqual(
    list.map(({ radius }) => +radius.toFixed(4)),
    [0.9682, 1.5612, 1.854, 1.9843, 1.9843, 1.854, 1.5612, 0.9682],
  )
  // Wide along the ball means short around: the width times the circle in the middle is 2π times the
  // distance from the axis of the ball to the ring ... for thin rings. The small right triangle: h / s = m / r.
  const thin = B.rings(2, 2000)
  for (const ring of thin.slice(100, -100).filter((_, k) => k % 97 === 0))
    near(ring.h / ring.slant, ring.radius / 2, 1e-5)
  // The slants add up to half the circle around the ball, and the areas to the whole skin.
  near(
    list.reduce((all, { slant }) => all + slant, 0),
    PI * 2,
  )
  near(
    list.reduce((all, { area }) => all + area.value, 0),
    B.skin(2).value,
  )
  // A ring that hits the pole: wide along the ball for the same height.
  assert.ok(list[0].slant > 2 * list[3].slant)
})
test('the label of the can, and the four triangles that are the skin', () => {
  for (const r of radii) {
    const { length, height, area } = B.label(r)
    near(length * height, 4 * PI * r * r)
    near(area.value, B.skin(r).value)
    // A rectangle 2πr by 2r, cut along its middle and the diagonals of both halves: four right triangles
    // with the legs 2πr and r, each as big as a flat disc.
    near(4 * (0.5 * length * r), B.skin(r).value)
    near(0.5 * length * r, B.disc(r).value)
    // The strips of one triangle, at the distance d from its tip, are 2πd long. Added up, they are the disc.
    const steps = 500
    let sum = 0
    for (let k = 0; k < steps; k++) sum += B.strip(((k + 0.5) * r) / steps) * (r / steps)
    near(sum, B.disc(r).value, 1e-12)
  }
  // The skin is four great circles, but not four flat discs laid on it: the numbers are only the same.
  assert.equal(text(B.skin(2).exact.over(B.disc(2).exact)), '4')
})
test('latitudes: the belt between ±23.44° holds 39.8 % of the skin of the Earth', () => {
  const { height, part } = B.latitude(6371, 23.44)
  near(part, 0.3977885073979497)
  near(height, 2534.3105806323374)
  // The zone between the two planes has that share, and it is as big as that part of the skin.
  near(B.part(6371, -height, height), part)
  near(B.zone(6371, -height, height).area.value, part * B.skin(6371).value)
  // Thirty degrees north and south is half of the skin, and the pole is all of it.
  near(B.latitude(2, 30).part, 0.5)
  near(B.latitude(2, 90).part, 1)
  near(B.latitude(2, 0).height, 0)
})

test('the real balls: radius, unit and what they hold', () => {
  const sums = {
    marble: [2.1446605848506324, 8.042477193189871],
    tennis: [157.47913854527116, 141.0260942196458],
    soccer: [5575.279762570686, 1520.53084433746],
    earth: [1083206916845.7537, 510064471.90978825],
    moon: [21967875613.287872, 37932328.09938046],
  }
  assert.deepEqual(Object.keys(B.balls), ['marble', 'tennis', 'soccer', 'earth', 'moon'])
  for (const [id, [v, s]] of Object.entries(sums)) {
    near(B.volume(B.balls[id].r).value, v, 1e-12)
    near(B.skin(B.balls[id].r).value, s, 1e-12)
  }
  assert.deepEqual(
    Object.values(B.balls).map(({ r, unit }) => [r, unit]),
    [
      [0.8, 'cm'],
      [3.35, 'cm'],
      [11, 'cm'],
      [6371, 'km'],
      [1737.4, 'km'],
    ],
  )
  assert.deepEqual(B.unitsOf('earth'), { length: 'km', area: 'km²', volume: 'km³' })
  assert.deepEqual(B.unitsOf('soccer'), { length: 'cm', area: 'cm²', volume: 'cm³' })
  assert.equal(B.unitsOf(''), null)
  assert.equal(B.unitsOf('radius'), null)
  // 5,575 cm³ is about 5.6 liters
  near(B.liters(B.volume(11).value), 5.575279762570687)
  assert.equal(B.liters(B.volume(11).value).toFixed(1), '5.6')
  // The radius agrees with what the rules say: 68 to 70 cm around a soccer ball, 6.54 to 6.86 cm across a tennis ball.
  const around = 2 * PI * B.balls.soccer.r,
    across = 2 * B.balls.tennis.r
  assert.ok(around > 68 && around < 70, around)
  assert.ok(across > 6.54 && across < 6.86, across)
  assert.equal(B.balls.earth.tilt, 23.44)
  for (const ball of Object.values(B.balls)) assert.ok(ball.name && ball.r > 0)
})
test('the lists of examples use the real balls', () => {
  assert.deepEqual(
    spheres.map(({ name, r }) => [name, r]),
    [['Radius 2', 2]],
  )
  assert.deepEqual(
    realBalls.map(({ ball }) => ball),
    Object.keys(B.balls),
  )
  for (const { r, ball, name } of realBalls) {
    assert.equal(r, B.balls[ball].r)
    assert.ok(name.includes(B.balls[ball].name))
  }
})
test('strange numbers give numbers, never NaN', () => {
  for (const r of [0, -3, NaN, Infinity, undefined, 1e-9, 7000, 1e12])
    for (const n of [0, -2, NaN, 1.4, 1e7, 5]) {
      for (const rule of [...B.RULES, 'other']) {
        const { sum, list, error } = B.coins(r, n, rule)
        assert.ok(
          Number.isFinite(sum.value) && Number.isFinite(error) && list.length >= 1,
          `${r} ${n} ${rule}`,
        )
      }
      assert.ok(B.rings(r, n).length >= 1)
    }
  for (const r of [0, -3, NaN, Infinity])
    for (const f of [B.volume, B.can, B.skin, B.disc]) assert.equal(f(r).value, 0)
  assert.equal(B.cut(0, 1).radius, 0)
  assert.equal(B.part(0, -1, 1), 0)
  assert.equal(B.slant(0, -1, 1), 0)
})
