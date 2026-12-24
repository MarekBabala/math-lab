// Pencil drawings of real things, from a ladybug down to a proton. They pass by on the
// way to a point, at their true size if 1 is 1 cm. Each one is drawn around its middle
// and is 1 unit long. `u` is the length of that unit in pixels.
import { ctx, H, W, clamp, ease, text, gray } from './paper.js'

const pencil = '#8e8bab',
  shade = '#efedf8',
  dark = '#c9c6df'
let u = 1

// Lines keep their width, however large the thing gets.
const line = (points, width = 1.5, color = pencil) => {
  ctx.beginPath()
  points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)))
  stroke(width, color)
}
const stroke = (width = 1.5, color = pencil) => {
  ctx.lineWidth = width / u
  ctx.strokeStyle = color
  ctx.lineCap = ctx.lineJoin = 'round'
  ctx.stroke()
}
const fill = (color) => {
  ctx.fillStyle = color
  ctx.fill()
}
const round = (x, y, rx, ry = rx, color = 'white', width = 1.5, turn = 0) => {
  ctx.beginPath()
  ctx.ellipse(x, y, rx, ry, turn, 0, 7)
  if (color) fill(color)
  if (width) stroke(width)
}
const bend = (x, y, cx, cy, X, Y, width) => {
  ctx.beginPath()
  ctx.moveTo(x, y)
  ctx.quadraticCurveTo(cx, cy, X, Y)
  stroke(width)
}
const both = (draw) => [-1, 1].forEach(draw)
const many = (count, value) => Array.from({ length: count }, (_, i) => value(i))
// The same scattered numbers every time.
const scatter = (i) => {
  const x = Math.sin(i * 127.1 + 11.7) * 43758.5453
  return x - Math.floor(x)
}
const around = (r, a, x = 0, y = 0) => [x + r * Math.cos(a), y + r * Math.sin(a)]

function ladybug() {
  both((d) => {
    bend(0.22 * d, -0.14, 0.42 * d, -0.26, 0.46 * d, -0.36, 2)
    bend(0.3 * d, 0.06, 0.48 * d, 0.03, 0.55 * d, 0.1, 2)
    bend(0.24 * d, 0.26, 0.42 * d, 0.32, 0.45 * d, 0.46, 2)
    bend(0.06 * d, -0.42, 0.1 * d, -0.52, 0.2 * d, -0.53, 1.5)
  })
  round(0, -0.33, 0.17, 0.14, dark)
  round(0, 0.08, 0.35, 0.38, 'white')
  line([
    [0, -0.28],
    [0, 0.46],
  ])
  round(0, -0.17, 0.07, 0.07, dark, 1)
  both((d) => {
    round(0.17 * d, -0.04, 0.075, 0.075, dark, 1)
    round(0.21 * d, 0.17, 0.07, 0.07, dark, 1)
    round(0.11 * d, 0.32, 0.055, 0.055, dark, 1)
  })
}
function ant() {
  both((d) => {
    for (const [x, kx, ky, X, Y] of [
      [-0.1, -0.2, 0.16, -0.32, 0.3],
      [-0.04, -0.02, 0.2, 0.02, 0.33],
      [0.03, 0.17, 0.17, 0.34, 0.31],
    ])
      line(
        [
          [x, 0.03 * d],
          [kx, ky * d],
          [X, Y * d],
        ],
        1.8,
      )
    line(
      [
        [-0.37, 0.04 * d],
        [-0.44, 0.13 * d],
        [-0.55, 0.11 * d],
      ],
      1.6,
    )
  })
  round(0.26, 0, 0.19, 0.125, 'white')
  for (const x of [0.2, 0.28, 0.36]) bend(x, -0.11, x + 0.03, 0, x, 0.11, 1)
  round(0.03, 0, 0.045, 0.045, shade)
  round(-0.09, 0, 0.115, 0.07, 'white')
  round(-0.3, 0, 0.105, 0.09, shade)
  both((d) => round(-0.34, 0.05 * d, 0.018, 0.018, pencil, 0))
}
function sand() {
  const rim = many(9, (i) => around(0.4 + 0.1 * scatter(i), (i / 9) * 2 * Math.PI))
  const core = many(5, (i) => around(0.17 + 0.07 * scatter(i + 20), (i / 5) * 2 * Math.PI + 0.3))
  ctx.beginPath()
  rim.forEach(([x, y]) => ctx.lineTo(x, y))
  ctx.closePath()
  fill('white')
  stroke(1.8)
  ctx.beginPath()
  core.forEach(([x, y]) => ctx.lineTo(x, y))
  ctx.closePath()
  fill(shade)
  stroke(1)
  for (const [i, j] of [
    [0, 0],
    [2, 1],
    [4, 2],
    [5, 3],
    [7, 4],
  ])
    line([core[j], rim[i]], 1)
}
// Hair and DNA run across the whole paper. One unit is their width.
const long = () => (1.2 * Math.hypot(W, H)) / u
function hair() {
  const far = long()
  ctx.beginPath()
  ctx.rect(-far, -0.5, 2 * far, 1)
  fill('white')
  for (let x = -Math.ceil(far / 0.55) * 0.55; x < far; x += 0.55)
    line(
      many(9, (i) => {
        const y = i / 8 - 0.5
        return [x + 0.17 * Math.cos(y * 3) + 0.05 * Math.sin(9 * y + x * 7), y]
      }),
      1,
      dark,
    )
  both((d) =>
    line(
      [
        [-far, 0.5 * d],
        [far, 0.5 * d],
      ],
      1.8,
    ),
  )
}
function pollen(turn) {
  ctx.rotate(turn * 0.5)
  for (const a of many(20, (i) => (i / 20) * 2 * Math.PI))
    line([around(0.39, a - 0.07), around(0.5, a), around(0.39, a + 0.07)], 1.6)
  round(0, 0, 0.4, 0.4, 'white', 1.8)
  round(-0.02, -0.02, 0.31, 0.31, shade, 0)
  for (const [r, count] of [
    [0, 1],
    [0.13, 6],
    [0.27, 12],
  ])
    for (let i = 0; i < count; i++) round(...around(r, (i / count) * 2 * Math.PI), 0.032, 0.032, 'white', 1.1)
}
function blood() {
  round(0, 0, 0.5, 0.43, 'white', 1.8, 0.3)
  const dip = ctx.createRadialGradient(0.02, 0.01, 0.03, 0, 0, 0.32)
  dip.addColorStop(0, dark)
  dip.addColorStop(1, '#efedf800')
  round(0, 0, 0.32, 0.27, dip, 0, 0.3)
}
function bacterium(turn) {
  // The tail turns like a screw.
  for (const [y, w] of [
    [-0.05, 0],
    [0.03, 1.7],
    [0.1, 3.1],
  ])
    line(
      many(41, (i) => {
        const t = i / 40
        return [0.44 + 0.62 * t, y + 0.055 * t ** 0.5 * Math.sin(16 * t + w - turn * 9) + y * t]
      }),
      1.4,
    )
  for (const [i, x] of many(15, (i) => -0.36 + i * 0.045).entries())
    both((d) =>
      line(
        [
          [x, 0.17 * d],
          [x - 0.012, (0.215 + 0.03 * scatter(i + d)) * d],
        ],
        1.1,
      ),
    )
  const shell = (inset, color, width) => {
    ctx.beginPath()
    ctx.roundRect(-0.5 + inset, -0.18 + inset, 1 - 2 * inset, 0.36 - 2 * inset, 0.18 - inset)
    fill(color)
    stroke(width)
  }
  shell(0, 'white', 1.8)
  shell(0.035, shade, 1)
  line(
    many(61, (i) => {
      const a = (i / 60) * 2 * Math.PI
      return [0.25 * Math.cos(a) + 0.04 * Math.sin(5 * a), 0.055 * Math.sin(a) + 0.035 * Math.sin(7 * a + 1)]
    }),
    1.5,
  )
  for (let i = 0; i < 22; i++)
    round(-0.4 + 0.8 * scatter(i), -0.12 + 0.24 * scatter(i + 50), 0.008, 0.008, pencil, 0)
}
function virus() {
  // A phage: a virus that lands on bacteria.
  both((d) => {
    for (const [kx, X] of [
      [0.13, 0.17],
      [0.22, 0.3],
      [0.3, 0.42],
    ])
      line(
        [
          [0.05 * d, 0.29],
          [kx * d, 0.12],
          [X * d, 0.5],
        ],
        1.6,
      )
  })
  ctx.beginPath()
  ctx.rect(-0.05, -0.06, 0.1, 0.34)
  fill('white')
  stroke(1.5)
  for (let y = -0.02; y < 0.28; y += 0.04)
    line(
      [
        [-0.05, y],
        [0.05, y + 0.02],
      ],
      1,
    )
  ctx.beginPath()
  ctx.roundRect(-0.09, 0.27, 0.18, 0.045, 0.01)
  fill(dark)
  stroke(1.5)
  ctx.beginPath()
  ctx.roundRect(-0.075, -0.1, 0.15, 0.035, 0.01)
  fill(dark)
  stroke(1.5)
  const rim = [
      [0, -0.5],
      [0.18, -0.4],
      [0.18, -0.2],
      [0, -0.1],
      [-0.18, -0.2],
      [-0.18, -0.4],
    ],
    face = [
      [0, -0.4],
      [0.115, -0.21],
      [-0.115, -0.21],
    ]
  ctx.beginPath()
  rim.forEach(([x, y]) => ctx.lineTo(x, y))
  ctx.closePath()
  fill('white')
  stroke(1.8)
  ctx.beginPath()
  face.forEach(([x, y]) => ctx.lineTo(x, y))
  ctx.closePath()
  fill(shade)
  stroke(1.1)
  for (const [i, j] of [
    [0, 0],
    [0, 1],
    [0, 5],
    [1, 1],
    [1, 2],
    [1, 3],
    [2, 3],
    [2, 4],
    [2, 5],
  ])
    line([face[i], rim[j]], 1.1)
}
function antibody() {
  const bar = (x, y, X, Y, color) => {
    ctx.lineCap = 'round'
    for (const [width, ink] of [
      [0.115, pencil],
      [0.115 - 3 / u, color],
    ]) {
      ctx.beginPath()
      ctx.moveTo(x, y)
      ctx.lineTo(X, Y)
      ctx.lineWidth = Math.max(0, width)
      ctx.strokeStyle = ink
      ctx.stroke()
    }
  }
  both((d) => {
    bar(0.075 * d, 0.42, 0.075 * d, 0.05, 'white')
    bar(0.11 * d, -0.05, 0.36 * d, -0.36, 'white')
    bar(0.25 * d, -0.02, 0.47 * d, -0.29, shade)
    line(
      [
        [0.075 * d, 0.05],
        [0.11 * d, -0.05],
      ],
      1.8,
    )
  })
  line([
    [-0.02, 0.1],
    [0.02, 0.1],
  ])
  line([
    [-0.02, 0.17],
    [0.02, 0.17],
  ])
}
function dna(turn) {
  // One full turn is 3.4 nm long and the helix is 2 nm wide.
  const far = long(),
    fine = Math.max(0.05, 3 / u),
    wave = (x, phase) => 0.5 * Math.cos((x / 1.7) * 2 * Math.PI + phase - turn * 5)
  for (let x = -Math.ceil(far / 0.17) * 0.17; x < far; x += 0.17) {
    const [a, b] = [wave(x, 0), wave(x, 2.4)]
    line(
      [
        [x, a],
        [x, b],
      ],
      1.6,
      dark,
    )
  }
  const strand = (phase, front) => {
    for (const [width, color] of [
      [0.13, pencil],
      [0.13 - 3 / u, front ? 'white' : shade],
    ]) {
      ctx.beginPath()
      let on = false
      for (let x = -far; x < far; x += fine) {
        const near = Math.sin((x / 1.7) * 2 * Math.PI + phase - turn * 5) < 0.04 === front
        if (near) on ? ctx.lineTo(x, wave(x, phase)) : ctx.moveTo(x, wave(x, phase))
        on = near
      }
      ctx.lineCap = 'butt'
      ctx.lineJoin = 'round'
      ctx.lineWidth = Math.max(0, width)
      ctx.strokeStyle = color
      ctx.stroke()
    }
  }
  strand(0, false)
  strand(2.4, false)
  strand(2.4, true)
  strand(0, true)
}
function water() {
  const half = (104.5 * Math.PI) / 360
  both((d) => {
    const [x, y] = [0.33 * Math.sin(half) * d, 0.33 * Math.cos(half)]
    round(x, y - 0.08, 0.2, 0.2, 'white', 1.8)
    sign('H', x + 0.04 * d, y - 0.05, 0.15)
  })
  round(0, -0.08, 0.29, 0.29, shade, 1.8)
  sign('O', 0, -0.08, 0.22)
}
const sign = (letter, x, y, size) => {
  ctx.save()
  ctx.scale(1 / u, 1 / u)
  ctx.font = `700 ${size * u}px DM, sans-serif`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillStyle = pencil
  ctx.fillText(letter, x * u, (y + size * 0.04) * u)
  ctx.restore()
}
// An electron can be anywhere in its cloud. Most of the time it is not far out.
const cloud = many(520, (i) => {
  const r = 0.5 * Math.min(1, 0.09 + 0.36 * (-Math.log(1 - 0.94 * scatter(i))) ** 0.8),
    a = scatter(i + 700) * 2 * Math.PI
  return around(r, a)
})
function atom(turn) {
  ctx.rotate(turn * 0.35)
  const mist = ctx.createRadialGradient(0, 0, 0, 0, 0, 0.5)
  mist.addColorStop(0, '#8e8bab38')
  mist.addColorStop(1, '#8e8bab00')
  round(0, 0, 0.5, 0.5, mist, 0)
  ctx.beginPath()
  const r = Math.min(1.5, 0.35 + u / 260) / u
  for (const [x, y] of cloud) {
    ctx.moveTo(x + r, y)
    ctx.arc(x, y, r, 0, 7)
  }
  fill(pencil)
}
// Balls packed into a ball, the closest ones last.
const balls = many(118, (i) => {
  const z = 1 - (2 * (i % 59) + 1) / 59,
    size = i < 59 ? 0.41 : 0.27,
    a = i * 2.39996 + (i < 59 ? 0 : 1),
    r = Math.sqrt(1 - z * z)
  return [size * r * Math.cos(a), size * r * Math.sin(a), size * z, i % 5 < 2]
}).sort((a, b) => a[2] - b[2])
function nucleus() {
  for (const [x, y, z, plus] of balls) if (z > -0.1) round(x, y, 0.082, 0.082, plus ? dark : 'white', 1.4)
}
function proton(turn) {
  round(0, 0, 0.5, 0.5, 'white', 1.8)
  round(0, 0, 0.45, 0.45, shade, 0)
  ctx.rotate(turn * 1.4)
  const three = many(3, (i) => around(0.24, (i * 2 * Math.PI) / 3))
  three.forEach(([x, y], i) => {
    const [X, Y] = three[(i + 1) % 3],
      [dx, dy] = [X - x, Y - y]
    line(
      many(49, (j) => {
        const t = j / 48,
          sway = 0.035 * Math.sin(t * 6 * 2 * Math.PI)
        return [x + dx * t - dy * sway * 2.4, y + dy * t + dx * sway * 2.4]
      }),
      1.3,
    )
  })
  for (const [x, y] of three) round(x, y, 0.09, 0.09, dark, 1.6)
}
function planck() {
  line(
    [
      [-0.5, 0],
      [0.5, 0],
    ],
    2,
  )
  both((d) =>
    line(
      [
        [0.5 * d, -10 / u],
        [0.5 * d, 10 / u],
      ],
      2,
    ),
  )
}

// Its name and length in cm, and the ruler on which it has a good size. There its middle
// is so many pixels from the point. Then how it lies, the drawing, and how far below its
// middle the name goes. A hair and DNA cross the paper, so their number is the width, and
// their name runs along with them.
const things = [
  ['a ladybug', 0.8, 0, [-215, -118], -0.7, ladybug, 0.56],
  ['an ant', 0.4, 1, [205, -150], 0.3, ant, 0.36],
  ['a grain of sand', 0.028, 2, [-225, -158], 0.2, sand, 0.5],
  ['a hair', 0.007, 2, [170, 145], -0.62, hair, 0.5],
  ['a grain of pollen', 0.0025, 3, [225, -148], 0, pollen, 0.52],
  ['a red blood cell', 0.00075, 3, [-240, 118], 0, blood, 0.5],
  ['a bacterium', 2e-4, 4, [-240, -135], 0.42, bacterium, 0.42],
  ['a virus', 2e-5, 5, [225, -120], 0.3, virus, 0.56],
  ['an antibody', 1.5e-6, 6, [-225, -120], -0.25, antibody, 0.52],
  ['DNA', 2e-7, 7, [185, 165], -0.75, dna, 0.5],
  ['a water molecule', 2.8e-8, 8, [-225, -125], 0.25, water, 0.42],
  ['a hydrogen atom', 1.06e-8, 9, [-330, -190], 0, atom, 0.1],
  ['the core of a gold atom', 1.4e-12, 12, [220, -120], 0, nucleus, 0.52],
  ['a proton', 1.7e-13, 13, [-225, -120], 0, proton, 0.52],
  ['the Planck length', 1.6e-33, 33, [215, -110], 0, planck, 0],
]

// Draw everything in sight. `one` is the length of 1 cm on ruler 0, `depth` says how many
// times we went ten times closer, and `light` fades all of it.
export function drawThings(x, y, one, depth, light) {
  for (const [name, size, home, [dx, dy], turn, draw, below] of things) {
    // It is `near` times as large as on its own ruler.
    const near = 10 ** (depth - home),
      across = draw === hair || draw === dna
    u = size * one * 10 ** depth
    if (u < 5 || near > 12) continue
    // On a phone they come closer to the middle.
    const [X, Y] = [dx * clamp(0.6, (W / 2 - 62) / 220, 1), dy].map((far) => (far * one * near) / 70)
    ctx.save()
    ctx.globalAlpha = light * ease(Math.log10(u), 0.75, 1.5) * (1 - ease(Math.log10(near), 0.35, 1))
    // From far away, a hair would run right through the point.
    if (across) ctx.globalAlpha *= ease(near, 0.2, 0.6)
    if (ctx.globalAlpha < 0.02) {
      ctx.restore()
      continue
    }
    ctx.translate(x + X, y + Y)
    ctx.save()
    ctx.rotate(turn)
    ctx.scale(u, u)
    draw(depth - home)
    ctx.restore()
    ctx.globalAlpha *= ease(near, 0.45, 0.8) * (1 - ease(near, 1.4, 2.4))
    if (across) ctx.rotate(turn)
    if (ctx.globalAlpha > 0.02) text(name, 0, below * u + 17, { size: 13, weight: 600, color: gray })
    ctx.restore()
  }
}
