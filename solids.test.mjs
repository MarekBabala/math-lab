// The numbers of the solids against their formulas, the lists for Rust, and the painted picture of the compiled
// Rust code against an exact ray caster that shares nothing with it.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { initSync, Painter } from './crates/geom-kernel/pkg/geom_kernel.js'
import * as S from './solids.mjs'
import { camera as rayCamera, idPicture } from './solids.ray.test.mjs'

const wasm = readFileSync(new URL('./crates/geom-kernel/pkg/geom_kernel_bg.wasm', import.meta.url))
const { memory } = initSync({ module: wasm })
const painter = new Painter()
const { TAU } = S
const near = (a, b, eps = 1e-9) =>
  assert.ok(Math.abs(a - b) <= eps * Math.max(1, Math.abs(b)), a + ' is not ' + b)

// Paint a scene: the pixels as red, green, blue, alpha.
function paint(scene, cam) {
  const { camera, parts, profiles } = S.lists(scene, cam)
  const [w, h] = [Math.round(cam.width * (cam.density ?? 1)), Math.round(cam.height * (cam.density ?? 1))]
  const start = painter.draw_solids(w, h, camera, parts, profiles)
  return { pixels: new Uint8Array(memory.buffer, start, w * h * 4).slice(), w, h }
}
function faces(scene, cam) {
  const { camera, parts, profiles } = S.lists(scene, cam)
  const [w, h] = [cam.width, cam.height]
  const start = painter.draw_solid_faces(w, h, camera, parts, profiles)
  return { ids: new Uint32Array(memory.buffer, start, w * h).slice(), w, h }
}
const ball = (R) => (x) => Math.sqrt(Math.max(0, R * R - x * x))

test('slices of a ball add up to the formulas', () => {
  for (const R of [1, 2, 3.7])
    for (const n of [1, 2, 4, 8, 16, 64, 200]) {
      const exact = (4 / 3) * Math.PI * R ** 3
      const rule = (r) => S.volume(S.slices(ball(R), -R, R, n, { rule: r })) / exact
      near(rule('middle'), 1 + 1 / (2 * n * n))
      near(rule('left'), 1 - 1 / (n * n))
      near(rule('right'), 1 - 1 / (n * n))
    }
})

test('the volume follows a hole, a gap and a turn', () => {
  const R = 2,
    n = 8
  const whole = S.volume(S.slices(ball(R), -R, R, n))
  // A quarter of the turn missing leaves three quarters.
  near(S.volume(S.slices(ball(R), -R, R, n, { keep: [Math.PI / 2, TAU] })) / whole, 0.75)
  // A flat strip has no volume.
  assert.equal(S.volume(S.slices(ball(R), -R, R, n, { keep: [0, 0] })), 0)
  // Thinner slices hold less: the share that is left out is the share that is gone.
  near(S.volume(S.slices(ball(R), -R, R, n, { gap: 0.25 })) / whole, 0.75)
  // Pulling the slices apart changes nothing.
  near(S.volume(S.slices(ball(R), -R, R, n, { pull: 0.5 })), whole)
  // A cylinder with a cylinder taken out: pi (R^2 - r^2) h, and the washer rule puts the larger radius outside.
  near(S.volume(S.slices(() => 3, 0, 4, 5, { hole: () => 2 })), Math.PI * (9 - 4) * 4)
  near(S.volume(S.slices(() => 2, 0, 4, 5, { hole: () => 3 })), Math.PI * (9 - 4) * 4)
  // A cone is a third of its cylinder, and a cylinder with a cone taken out is two thirds.
  near(S.volume(S.slice({ from: 0, to: 2, radius: [0, 2] })), (Math.PI * 4 * 2) / 3)
  near(S.volume(S.slice({ from: 0, to: 2, radius: [2, 2], hole: [0, 2] })), (2 * Math.PI * 4 * 2) / 3)
  // Half a ball and a whole ball from the sphere.
  near(S.volume(S.ballPiece({ radius: 2, base: 0, top: 2, axis: 'y' })), (2 / 3) * Math.PI * 8)
  near(S.volume(S.ballPiece({ radius: 2 })), (4 / 3) * Math.PI * 8)
  // Cavalieri: the half ball and the cylinder with a cone taken out have the same volume.
  near(
    S.volume(S.ballPiece({ radius: 2, base: 0, top: 2, axis: 'y' })),
    S.volume(S.slice({ from: 0, to: 2, radius: [2, 2], hole: [0, 2] })),
  )
})

test('a zone of a ball has the area 2 pi r h wherever it is', () => {
  const R = 2.5
  for (const [a, b] of [
    [-2.5, 2.5],
    [-1, 0.5],
    [1.5, 2.5],
    [0, 0.3],
    [-0.2, 0.1],
  ]) {
    const exact = TAU * R * (b - a)
    near(S.zone(R, a, b), exact)
    near(S.area(S.ring({ radius: R, from: a, to: b })), exact)
    // A ring on the tube has the same area, and so does a ring from corners that follow the ball.
    near(S.area(S.ring({ radius: R, from: a, to: b, tau: 1 })), exact)
    const corners = S.skin((x) => ball(R)(x), a, b, { steps: 400 })
    near(S.area(corners), exact, 1e-4)
  }
  // The eight rings of a ball add up to its skin, and the four great circles are the same number.
  const eight = S.rings(2, 8)
  near(S.area(eight), 4 * Math.PI * 4)
  near(S.area(eight), 4 * (Math.PI * 4))
  for (const r of eight) near(S.area(r), 2 * Math.PI * 2 * 0.5)
})

test('the sheet is as long as the tube is round, and as high as it is long', () => {
  const sheet = S.sheet({ radius: 2, from: -2, to: 2, kappa: 0.2, stripes: 8 })
  assert.equal(sheet.length, 8)
  for (const stripe of sheet) {
    near(S.sheetSize(stripe).length, TAU * 2)
    near(S.sheetSize(stripe).height, 0.5)
  }
  near(S.area(sheet), TAU * 2 * 4)
  // It stays so while it unrolls.
  for (const kappa of [0.5, 0.25, 0.01, 0])
    near(S.area(S.sheet({ radius: 2, from: -2, to: 2, kappa })), TAU * 2 * 4)
})

test('project puts a point where the painter puts it', () => {
  // A small solid ball paints a disc around the point, and project names the middle of the disc.
  const cam = S.camera({ yaw: 37, pitch: 21, scale: 55, width: 300, height: 200, center: [0.4, -0.2, 0.7] })
  for (const point of [
    [0.4, -0.2, 0.7],
    [1.2, 0.5, -0.4],
    [-1, 1, 1],
  ]) {
    const { ids, w } = faces([S.ball({ center: point, radius: 0.12, color: '#7757fa', alpha: 1 })], cam)
    let [sx, sy, n] = [0, 0, 0]
    ids.forEach((id, k) => {
      if (id & 0xffff00) {
        sx += (k % w) + 0.5
        sy += Math.floor(k / w) + 0.5
        n++
      }
    })
    assert.ok(n > 40)
    const at = S.project(cam, point)
    assert.ok(
      Math.abs(sx / n - at.x) < 0.3 && Math.abs(sy / n - at.y) < 0.3,
      `${sx / n}, ${sy / n} against ${at.x}, ${at.y}`,
    )
  }
  // Closer is smaller.
  assert.ok(S.project(cam, [0, 0, 5]).depth < S.project(cam, [0, 0, -5]).depth)
})

test('the lists have the documented numbers', () => {
  const scene = [
    S.slice({
      from: -1,
      to: 2,
      radius: [1, 3],
      hole: [0.5, 1],
      keep: [1, 5],
      color: '#102030',
      cut: [9, 8, 7],
      at: [0.25, -0.5],
    }),
    S.ring({ radius: 2, from: -1, to: 0, tau: 0.5 }),
    S.table({ y: -2, step: 2 }),
  ]
  const cam = S.camera({ yaw: 30, pitch: 40, scale: 80, center: [1, 2, 3], density: 2 })
  const { camera, parts, profiles } = S.lists(scene, cam)
  assert.equal(parts.length, 3 * S.RECORD)
  assert.deepEqual(
    [...camera].map((x) => +x.toFixed(6)),
    [+((30 * Math.PI) / 180).toFixed(6), +((40 * Math.PI) / 180).toFixed(6), 160, 1, 2, 3, 2],
  )
  const slice = [...parts.slice(0, S.RECORD)]
  assert.deepEqual(slice.slice(0, 16), [1, 0, 0.25, -0.5, 16, 32, 48, 1, -1, 2, 1, 3, 0.5, 1, 1, 5])
  assert.deepEqual(slice.slice(16, 19), [9, 8, 7])
  assert.equal(profiles.length % 4, 0)
  assert.ok(profiles.length >= 4 * 3)
  const skin = [...parts.slice(S.RECORD, 2 * S.RECORD)]
  assert.equal(skin[0], 2)
  assert.equal(skin[11] * 4, profiles.length)
  assert.equal(parts[2 * S.RECORD], 7)
  assert.equal(parts[2 * S.RECORD + 8], -2)
  // A part of any kind turns up once, and things that are not parts are left out.
  assert.equal(S.lists([null, [], [[S.ball({})]], { kind: 'nothing' }], cam).parts.length, S.RECORD)
  // A camera that does not say its density leaves it to kernel.js (the canvas knows), and `lists` takes 1.
  assert.equal(S.camera({ scale: 80 }).density, undefined)
  const bare = S.lists(scene, S.camera({ scale: 80 })).camera
  assert.deepEqual([bare[2], bare[6]], [80, 1])
})

// A random scene of the raw parts, in the style of the lists.
function randomScene(dice, kinds) {
  const parts = [],
    profiles = []
  const rec = (numbers) => {
    const r = new Array(S.RECORD).fill(0)
    for (const [k, v] of Object.entries(numbers)) r[+k] = v
    return r
  }
  const axis = dice.pick(0, 1),
    place = [dice.between(-1, 1), dice.between(-1, 1)]
  let x = dice.between(-3, -1)
  for (let k = 0, n = 1 + Math.floor(dice.next() * 5); k < n; k++) {
    const kind = dice.pick(...kinds),
      w = dice.between(0.2, 1.4)
    const color = { 4: dice.between(50, 250), 5: dice.between(50, 250), 6: dice.between(50, 250), 7: 1 }
    const base = { 1: axis, 2: place[0], 3: place[1], ...color, 8: x, 9: x + w, 14: 0, 15: TAU }
    if (kind === 'slice' || kind === 'washer' || kind === 'wedge' || kind === 'strip' || kind === 'sphere') {
      const o0 = dice.between(0.1, 2),
        o1 = dice.next() < 0.5 ? o0 : dice.between(0.1, 2)
      Object.assign(base, { 0: 1, 10: o0, 11: o1 })
      if (kind === 'washer' || (kind === 'wedge' && dice.next() < 0.4))
        Object.assign(base, { 12: o0 * dice.between(0, 0.9), 13: o1 * dice.between(0, 0.9) })
      if (kind === 'wedge') {
        const from = dice.between(0, TAU)
        Object.assign(base, {
          14: from,
          15: from + dice.pick(dice.between(0.3, 5.9), dice.between(6.1, 6.28)),
        })
      }
      if (kind === 'strip') Object.assign(base, { 14: 1, 15: 1 })
      if (kind === 'sphere') {
        Object.assign(base, {
          10: dice.between(1, 2.2),
          11: 0,
          19: 1,
          20: x + w / 2 + dice.between(-0.5, 0.5),
        })
        if (dice.next() < 0.5) Object.assign(base, { 14: dice.between(0, 3), 15: dice.between(3.5, 7) })
      }
      parts.push(rec(base))
    } else if (kind === 'ball')
      parts.push(
        rec({
          0: 4,
          1: 0,
          2: 0,
          3: 0,
          ...color,
          8: x,
          9: place[0],
          10: place[1],
          11: dice.between(0.5, 1.6),
        }),
      )
    else if (kind === 'skin') {
      const first = profiles.length / 4,
        count = 2 + Math.floor(dice.next() * 4)
      let a = x
      for (let c = 0; c < count; c++) {
        profiles.push(a, dice.between(0.2, 1.8), 0, 1)
        a += dice.between(0.1, 0.5)
      }
      const r = { ...base, 0: 2, 10: first, 11: count }
      delete r[8]
      delete r[9]
      parts.push(rec(r))
    } else if (kind === 'sphereskin')
      parts.push(rec({ ...base, 0: 2, 10: dice.between(1, 2), 19: 1, 20: x + w / 2 }))
    else if (kind === 'sheet')
      parts.push(
        rec({
          0: 3,
          1: axis,
          2: place[0],
          3: place[1],
          ...color,
          8: x,
          9: x + w,
          10: dice.between(0.5, 1.5),
          11: dice.pick(0, dice.between(0.05, 1.6), 1e-3, 0.01),
        }),
      )
    x += w + (dice.next() < 0.3 ? dice.between(0, 0.3) : 0)
  }
  return { parts, profiles }
}
const dice = (seed) => ({
  next: () => (seed = (seed * 16807) % 2147483647) / 2147483647,
  between(a, b) {
    return a + (b - a) * this.next()
  },
  pick(...xs) {
    return xs[Math.floor(this.next() * xs.length)]
  },
})

test('the painted faces are the faces of an exact ray cast, away from edges', () => {
  const d = dice(20261224)
  const [w, h] = [120, 84]
  let compared = 0,
    wrong = 0
  const kinds = [
    ['slice', 'washer', 'wedge', 'strip'],
    ['sphere', 'ball', 'wedge'],
    ['skin', 'sphereskin'],
    ['sheet'],
    ['slice', 'washer', 'wedge', 'strip', 'sphere', 'ball', 'skin', 'sphereskin', 'sheet'],
  ]
  for (const set of kinds)
    for (let run = 0; run < 10; run++) {
      const { parts, profiles } = randomScene(d, set)
      const yaw = d.between(-Math.PI, Math.PI),
        pitch = d.pick(d.between(-1.5, 1.5), 0, Math.PI / 2, d.between(-0.3, 0.3)),
        scale = d.between(30, 60)
      const start = painter.draw_solid_faces(
        w,
        h,
        [yaw, pitch, scale, 0, 0, 0, 1],
        Float64Array.from(parts.flat()),
        Float64Array.from(profiles),
      )
      const mine = new Uint32Array(memory.buffer, start, w * h).slice()
      const truth = idPicture(parts, profiles, rayCamera(yaw, pitch, scale, [0, 0, 0], w, h))
      for (let j = 0; j < h; j++)
        for (let i = 0; i < w; i++) {
          // An edge that lies just outside the picture cannot be seen from inside it, so the border is left out.
          if (i === 0 || j === 0 || i === w - 1 || j === h - 1) continue
          compared++
          const t = truth[j * w + i]
          if (t === (mine[j * w + i] & 0xffffff)) continue
          let edge = false
          for (let dj = -1; dj <= 1; dj++)
            for (let di = -1; di <= 1; di++) {
              const x = i + di,
                y = j + dj
              if (x >= 0 && y >= 0 && x < w && y < h && truth[y * w + x] !== t) edge = true
            }
          if (!edge) wrong++
        }
    }
  assert.equal(wrong, 0, `${wrong} of ${compared} pixels differ`)
  // The check has teeth: the same scene seen from the other side differs a lot.
  const { parts, profiles } = randomScene(dice(5), ['slice', 'washer'])
  const start = painter.draw_solid_faces(
    w,
    h,
    [0.3, 0.4, 40, 0, 0, 0, 1],
    Float64Array.from(parts.flat()),
    Float64Array.from(profiles),
  )
  const mine = new Uint32Array(memory.buffer, start, w * h).slice()
  const other = idPicture(parts, profiles, rayCamera(0.3 + 2.5, 0.4, 40, [0, 0, 0], w, h))
  assert.ok(other.filter((t, k) => t !== (mine[k] & 0xffffff)).length > 500)
})

test('a ball is lit the way solids.mjs says, on its lit and on its dark side', () => {
  const color = [119, 87, 250],
    R = 1.5
  const cam = S.camera({ yaw: 24, pitch: 16, scale: 80, width: 300, height: 300 })
  const { pixels, w } = paint([S.ball({ radius: R, color, alpha: 1 })], cam)
  const eye = [Math.sin(0.4189) * Math.cos(0.2793), Math.sin(0.2793), Math.cos(0.4189) * Math.cos(0.2793)]
  const right = [Math.cos(0.4189), 0, -Math.sin(0.4189)],
    up = [-Math.sin(0.4189) * Math.sin(0.2793), Math.cos(0.2793), -Math.cos(0.4189) * Math.sin(0.2793)]
  const length = Math.hypot(...S.LIGHT)
  // Pixels at several places inside the ball, from the lit upper left to the dark lower right and the bottom.
  for (const [u, v] of [
    [-0.5, 0.6],
    [0, 0],
    [0.5, -0.1],
    [0.7, -0.5],
    [-0.1, -0.85],
    [0.3, 0.8],
  ]) {
    const z = Math.sqrt(1 - u * u - v * v)
    const n = [0, 1, 2].map((k) => u * right[k] + v * up[k] + z * eye[k])
    const key = n.reduce((sum, c, k) => sum + (c * S.LIGHT[k]) / length, 0)
    const want = S.lit(color, key, n[1])
    const [i, j] = [Math.floor(150 + u * R * 80), Math.floor(150 - v * R * 80)]
    const got = [0, 1, 2].map((k) => pixels[(j * w + i) * 4 + k])
    want.forEach((c, k) => assert.ok(Math.abs(c - got[k]) < 3, `at ${u}, ${v}: ${got} against ${want}`))
  }
  // Shade makes violet darker and more violet, and orange stays orange: its red stays far above its blue.
  const [r, g, b] = S.lit(S.ORANGE, -1, 0)
  assert.ok(r > 150 && r > 2.5 * b && g < r, `${r}, ${g}, ${b}`)
})

test('flat faces are lit the way solids.mjs says', () => {
  const color = [119, 87, 250]
  // Looking along the axis from the left, the flat end that faces the viewer faces away from the light by the x of the light.
  const cylinder = S.slice({ from: -1, to: 1, radius: [1, 1], color, seam: 0 })
  const cam = (yaw, pitch) => S.camera({ yaw, pitch, scale: 40, width: 100, height: 100 })
  const length = Math.hypot(...S.LIGHT)
  const at = (scene, c, i = 50, j = 50) => {
    const { pixels, w } = paint(scene, c)
    return [0, 1, 2].map((k) => pixels[(j * w + i) * 4 + k])
  }
  const end = at([cylinder], cam(-90, 0))
  S.lit(color, Math.abs(S.LIGHT[0]) / length).forEach((v, k) =>
    assert.ok(
      Math.abs(v - end[k]) < 1.6,
      `end ${end} against ${S.lit(color, Math.abs(S.LIGHT[0]) / length)}`,
    ),
  )
  // From above, the top of the round wall faces the light by the y of the light.
  const top = at([cylinder], cam(0, 90))
  S.lit(color, S.LIGHT[1] / length, 1).forEach((v, k) => assert.ok(Math.abs(v - top[k]) < 1.6, `top ${top}`))
  // A wedge shows flat faces in the color of the cut.
  const cut = S.slice({
    from: -1,
    to: 1,
    radius: [1, 1],
    keep: [Math.PI / 2, TAU],
    color,
    cut: [250, 135, 59],
    seam: 0,
  })
  const inside = at([cut], cam(0, 0), 60, 40)
  assert.ok(inside[0] > 150 && inside[2] < 120, `cut face ${inside}`)
})

test('glass tints and the table has a grid, a shadow and no seam', () => {
  const cam = S.camera({ yaw: 20, pitch: 35, scale: 40, width: 360, height: 260 })
  const solid = S.ball({ center: [0, 0, 0], radius: 1, color: '#7757fa', alpha: 1 })
  const floor = (shadow) => S.table({ y: -1, x: [-5, 5], z: [-5, 5], step: 1, shadow })
  const { pixels: shadowed } = paint([floor(1), solid], cam)
  const { pixels: bare } = paint([floor(0), solid], cam)
  let darker = 0
  for (let k = 0; k < shadowed.length; k += 4) darker += shadowed[k] < bare[k] - 2
  assert.ok(darker > 1500, `${darker} pixels in the shadow`)
  // The table lies behind the solid, so the solid is not tinted by it.
  const middle = (360 * 130 + 180) * 4
  assert.deepEqual(
    [...shadowed.slice(middle, middle + 3)].map((c) => c > 0),
    [true, true, true],
  )
  assert.equal(shadowed[middle + 3], 255)
})

test('the camera helpers keep everything in the picture', () => {
  const R = 2
  const scene = [S.slices(ball(R), -R, R, 8, { axis: 'x' }), S.ball({ radius: R })]
  for (const [yaw, pitch] of [
    [24, 16],
    [90, 0],
    [0, 90],
    [-130, -30],
  ]) {
    const cam = S.fit(scene, { yaw, pitch, width: 400, height: 300, margin: 20 })
    for (const x of [-R, R])
      for (const y of [-R, R])
        for (const z of [-R, R]) {
          const p = S.project(cam, [x, y, z])
          assert.ok(
            p.x >= 19.9 && p.x <= 380.1 && p.y >= 19.9 && p.y <= 280.1,
            `${yaw} ${pitch}: ${p.x}, ${p.y}`,
          )
        }
  }
  assert.equal(S.bounds([]), null)
})

test('numbers that make no sense never stop the painter', () => {
  const R = 2
  const wild = [NaN, Infinity, -Infinity, 1e300, -1e300, 0, -0, 1e-300, 90, 180, -1]
  for (const bad of wild) {
    const scene = [
      S.slices(() => bad, bad, 2, 4),
      S.slices(ball(R), bad, bad, bad),
      S.slices(ball(R), 3, -3, 5, { keep: [bad, bad], gap: bad, pull: bad }),
      S.rings(R, bad, { tau: bad }),
      S.ring({ radius: bad, from: bad, to: bad, tau: bad }),
      S.sheet({ radius: bad, from: bad, to: 1, kappa: bad, stripes: bad }),
      S.sheet({ radius: R, from: -1, to: 1, kappa: bad }),
      S.ball({ center: [bad, 0, bad], radius: bad, alpha: bad }),
      S.tube({ from: bad, to: 1, radius: bad }),
      S.pane({ value: bad, size: [bad, 1] }),
      S.table({ y: bad, step: bad, x: [bad, 1], z: [1, bad] }),
    ]
    for (const cam of [
      S.camera({ yaw: bad }),
      S.camera({ pitch: bad }),
      S.camera({ scale: bad }),
      S.camera({ center: [bad, 0, 0] }),
      S.camera({ density: bad }),
      S.camera({ width: 3, height: 3 }),
    ]) {
      const { camera, parts, profiles } = S.lists(scene, cam)
      const [w, h] = [40, 30]
      const start = painter.draw_solids(w, h, camera, parts, profiles)
      const pixels = new Uint8Array(memory.buffer, start, w * h * 4)
      for (let k = 3; k < pixels.length; k += 4) assert.equal(pixels[k], 255)
    }
  }
  // The edge cases of the camera in the brief: exact quarter turns, and pictures of one pixel.
  const scene = [S.slices(ball(R), -R, R, 8, { keep: [1, TAU] }), S.ball({ radius: R }), S.table({ y: -R })]
  for (const [yaw, pitch] of [
    [0, 0],
    [90, 0],
    [0, 90],
    [90, 90],
    [180, -90],
    [-90, 0],
  ])
    for (const [w, h] of [
      [1, 1],
      [64, 48],
      [1, 30],
      [30, 1],
    ]) {
      const { camera, parts, profiles } = S.lists(
        scene,
        S.camera({ yaw, pitch, scale: 30, width: w, height: h }),
      )
      painter.draw_solids(w, h, camera, parts, profiles)
    }
  // No slices at all.
  const { camera, parts } = S.lists([S.slices(ball(R), -R, R, 0)], S.camera())
  assert.equal(parts.length, 0)
  painter.draw_solids(20, 20, camera, parts, new Float64Array())
})

test('Rust and JavaScript light the solids the same way', () => {
  const rust = readFileSync(new URL('./crates/geom-kernel/src/solids.rs', import.meta.url), 'utf8'),
    glass = readFileSync(new URL('./crates/geom-kernel/src/solids/glass.rs', import.meta.url), 'utf8')
  const numbers = (text) => text.match(/-?\d+\.\d+/g).map(Number)
  assert.deepEqual(numbers(rust.match(/const LIGHT: \[f64; 3\] = \[([^\]]*)\]/)[1]), S.LIGHT)
  assert.deepEqual(numbers(glass.match(/SHADOW: Color = \[([^\]]*)\]/)[1]), S.SHADOW)
  const record = readFileSync(
    new URL('./crates/geom-kernel/src/solids/parts.rs', import.meta.url),
    'utf8',
  ).match(/pub const RECORD: usize = (\d+)/)[1]
  assert.equal(S.RECORD, Number(record))
})

test('many slices with a smooth wall become the ball, with no jump', () => {
  const R = 2,
    cam = S.camera({ yaw: 24, pitch: 16, scale: 77.5, width: 400, height: 300 })
  const ballPicture = paint([S.ball({ radius: R, color: S.VIOLET, alpha: 1 })], cam)
  const coins = (n, smooth) => paint([S.slices(ball(R), -R, R, n, { colors: [S.VIOLET], smooth })], cam)
  // Inside the outline, 200 coins painted like the ball are the ball, to a few levels.
  const inside = (a) => {
    let worst = 0
    for (let j = 0; j < a.h; j++)
      for (let i = 0; i < a.w; i++)
        if (Math.hypot(i - 200, j - 150) < R * 77.5 * 0.9)
          for (let k = 0; k < 3; k++)
            worst = Math.max(
              worst,
              Math.abs(a.pixels[(j * a.w + i) * 4 + k] - ballPicture.pixels[(j * a.w + i) * 4 + k]),
            )
    return worst
  }
  assert.ok(inside(coins(200, 1)) <= 4, `${inside(coins(200, 1))}`)
  // Without it, the coins are steps whose flat ends are dark, and the picture is far from the ball.
  assert.ok(inside(coins(200, 0)) > 10)
  // Half of it is half the way, and the numbers are the same: the volume does not depend on the light.
  const [flat, round] = [S.slices(ball(R), -R, R, 8), S.slices(ball(R), -R, R, 8, { smooth: 1 })]
  assert.equal(S.volume(flat), S.volume(round))
})

test('the shadow is darkest where the ball touches the table, and glass has a rim', () => {
  const R = 1,
    cam = S.camera({ yaw: 0, pitch: 40, scale: 60, width: 300, height: 260 })
  const table = S.table({ y: -R, x: [-4, 4], z: [-4, 4], step: 1 })
  const bare = paint([table], cam).pixels,
    lit = paint([table, S.ball({ radius: R, color: S.VIOLET, alpha: 1 })], cam)
  const darkness = (x, y) => {
    const at = S.project(cam, [x, -R, y])
    const k = (Math.floor(at.y) * lit.w + Math.floor(at.x)) * 4
    return bare[k] - lit.pixels[k]
  }
  // Close to where the ball touches the table, and out along the shadow, where what throws it is high above the table.
  const near = darkness(0.3, 0.3),
    far = darkness(1.5, -1)
  assert.ok(near > 40 && far > 10 && near > 1.4 * far, `${near} against ${far}`)
  // A glass ball on white paper is clear in the middle and has an outline.
  const glass = paint(
    [S.ball({ radius: 1.5 })],
    S.camera({ yaw: 0, pitch: 0, scale: 80, width: 300, height: 300 }),
  )
  const at = (i) => glass.pixels[(150 * glass.w + i) * 4]
  assert.ok(at(150) >= 248, `middle ${at(150)}`)
  assert.ok(at(150 - 119) < 238, `rim ${at(150 - 119)}`)
})

test('grid lines that come too close together fade away', () => {
  const column = (pitch) => {
    const { pixels, w, h } = paint(
      [S.table({ y: 0, x: [-6, 6], z: [-6, 6], step: 1, shadow: 0 })],
      S.camera({ yaw: 0, pitch, scale: 40, width: 200, height: 200 }),
    )
    // The red of the pixels of a column through the middle of the table, without its far and near borders.
    return Array.from({ length: h }, (_, j) => pixels[(j * w + 100) * 4])
      .filter((r) => r < 250)
      .slice(4, -4)
  }
  const spread = (a) => Math.max(...a) - Math.min(...a)
  // At 3 degrees the lines are 2 pixels apart, at 40 degrees 26 pixels.
  assert.ok(spread(column(3)) < 1, `${spread(column(3))}`)
  assert.ok(spread(column(40)) > 8, `${spread(column(40))}`)
})

test('lists that are too long or too short and pictures of no pixels stop nothing', () => {
  const { camera, parts, profiles } = S.lists(
    [S.ball({ radius: 1, alpha: 1 })],
    S.camera({ width: 20, height: 20 }),
  )
  for (const extra of [1, 7, 33])
    painter.draw_solids(20, 20, camera, Float64Array.from([...parts, ...new Array(extra).fill(1)]), profiles)
  painter.draw_solids(20, 20, camera.slice(0, 3), parts, new Float64Array())
  painter.draw_solids(0, 20, camera, parts, profiles)
  painter.draw_solids(20, 0, camera, parts, profiles)
  painter.draw_solids(2 ** 31, 2 ** 31, camera, parts, profiles)
  // The painter of 3D mathematics shares the object, and a camera that is too short does not end its life either.
  painter.draw(20, 20, [1, 2], [0, 1, 0, 1, 1], [], [])
  painter.draw(20, 20, [0, 0, 20, 0, 0, 1], [], [], [])
  const start = painter.draw_solids(20, 20, camera, parts, profiles)
  const pixels = new Uint8Array(memory.buffer, start, 20 * 20 * 4)
  assert.equal(pixels[3], 255)
  assert.ok(pixels[(10 * 20 + 10) * 4] < 200, 'the ball is painted')
})

test('a hole is never wider than the wall, in the picture and in the volume', () => {
  const washer = S.slice({ from: 0, to: 2, radius: [1, 0.5], hole: [3, 0.25] })
  assert.deepEqual(washer.hole, [1, 0.25])
  const cone = (a, b) => (Math.PI * 2 * (a * a + a * b + b * b)) / 3
  near(S.volume(washer), cone(1, 0.5) - cone(1, 0.25))
})
