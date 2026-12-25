// Solids that turn around an axis, as plain data: slices, rings, a tube, a sheet, a ball, glass panes
// and a table. Nothing here touches a canvas or a browser. `lists` turns a scene and a camera into the
// numbers that the Rust painter reads, `project` places labels with the same camera, and the functions
// at the end give the numbers that belong to the picture (volumes, areas, the size of the sheet) from
// the very data that is painted.
//
// THE WORLD. x to the right, y up, z toward the viewer at yaw 0. A point beside the x-axis is
// (x, r cos t, r sin t): t = 0 is up, 90 degrees is toward the viewer, 180 degrees is down and 270
// degrees is away. A part can turn around the y-axis instead (`axis: 'y'`), and then the same turns
// are taken one step along: (r sin t, y, r cos t) at t = 0 is toward the viewer, 90 degrees is to the right.
// Every part says where its axis line runs with `at`: [y, z] for the x-axis, [z, x] for the y-axis.
//
// THE CAMERA. Orthographic. Yaw and pitch in degrees, `scale` in CSS pixels per unit, `center` the point
// in the middle of the picture, `width` and `height` of the picture in CSS pixels, `density` the screen
// pixels per CSS pixel (left out, `loadSolids` reads it from the canvas, and `lists` takes 1):
//   eye = (sin yaw cos pitch, sin pitch, cos yaw cos pitch)
//   right = (cos yaw, 0, -sin yaw)   up = (-sin yaw sin pitch, cos pitch, -cos yaw sin pitch)
//
// THE PARTS (each is an object; colors are '#rrggbb' or [r, g, b] from 0 to 255; alpha is 0 to 1)
//   slice   a solid between two places on its axis: { kind: 'slice', axis, at, from, to,
//             radius: [r0, r1]        the outer radius at both ends (a cylinder has two equal ones)
//             sphere: { center, radius }   instead of `radius`: the wall is a piece of a ball
//             hole: [h0, h1]          optional hole, as radii at both ends (a washer)
//             keep: [a0, a1]          optional range of the turn that is there, in radians
//             color, cut              color of the wall and of the flat faces of the missing wedge
//             seam                    how dark the thin line is where neighbors meet, 0 to 1
//             smooth, profile         0 to 1: how much of its light the wall takes from the solid that the slice is cut
//                                     from, and that solid's normal at both ends as [along, away, along, away] }
//             A range of 2 pi or more is a whole turn. A range of 0 is a flat strip without thickness.
//   skin    a surface without an inside: { kind: 'skin', axis, at, corners | sphere, keep, color, pale }
//             corners: [[a, radius, na, nr], ...] the profile with the normal at each corner as (along the
//             axis, away from the axis), or sphere: { center, radius, from, to }, a band of a ball.
//             The inside is `pale` (0.35) whiter than the outside.
//   sheet   the wall of a tube, cut along the top and rolled out: { kind: 'sheet', axis, at, from, to,
//             radius, kappa, color, pale }. P(x, s) = (x, y0 + (1 - cos(kappa s)) / kappa, z0 + sin(kappa s) / kappa)
//             for -pi r <= s <= pi r, where `at` = [y0, z0] is the bottom. kappa 0 is flat.
//   ball    { kind: 'ball', center, radius, color, alpha, rim }: solid when alpha is 1, glass otherwise.
//   tube    glass without ends: { kind: 'tube', axis, at, from, to, radius, color, alpha, rim }
//   pane    a rectangle of glass: { kind: 'pane', center, u, v, color, alpha, frame, frameAlpha }
//             with u and v the half sides as vectors.
//   table   { kind: 'table', y, x: [x0, x1], z: [z0, z1], step, color, alpha, shadow, line }
//             pale glass with grid lines on whole multiples of `step`, and a soft shadow of the solids.
//
// THE NUMBERS FOR RUST. `lists(scene, camera)` returns { camera, parts, profiles } as flat lists.
//   camera: yaw, pitch (radians), pixels per unit, the middle point (x, y, z), density.
//   parts: 32 numbers for each part:
//     0 kind (1 slice, 2 skin, 3 sheet, 4 ball, 5 tube, 6 pane, 7 table)  1 axis (0 x, 1 y)  2, 3 at
//     4 5 6 red green blue   7 alpha
//     slice:  8, 9 from, to   10, 11 outer radius at both ends (a sphere: radius, then 0)   12, 13 hole radii
//             14, 15 start and end of the turn that is there   16 17 18 color of the cut faces
//             19 shape (0 cone, 1 sphere)  20 middle of the sphere  21 seam
//             22 smooth  23 24 normal at the low end  25 26 normal at the high end
//     skin:   10, 11 first corner and number of corners in `profiles` (or a sphere band as for a slice)
//             14, 15 turn  19 shape (0 corners, 1 sphere)  20 middle of the sphere  21 seam  22 pale (0.35)
//     sheet:  8, 9 from, to   10 radius  11 kappa  12 half length of the strip   21 seam  22 pale
//     ball:   8 9 10 middle  11 radius  12 rim
//     tube:   8, 9 from, to  10 radius  11 rim
//     pane:   8 9 10 middle  11 12 13 half side u  14 15 16 half side v  17 frame width in CSS pixels
//             18 frame alpha
//     table:  8 y  9 10 x range  11 12 z range  13 step  14 shadow  15 line width in CSS pixels
//   profiles: 4 numbers for each corner of a skin: a, radius, na, nr.

export const TAU = Math.PI * 2
const deg = Math.PI / 180

// The colors of the site.
export const VIOLET = '#7757fa'
export const LIGHT_VIOLET = '#a38dfb'
export const PALE_VIOLET = '#d9d1ff'
export const ORANGE = '#fa873b'
export const TEAL = '#08b5a1'
export const GLASS = [220, 215, 250]

// How surfaces are lit. Light comes from the upper left and the front (x, y, z) and does not turn with the camera.
// `key` is the cosine between the normal (turned toward the viewer) and the direction to the light, from -1 to 1, and
// `up` the cosine with straight up. A surface keeps a round gradient a little way past where the light stops (WRAP), and
// where no light reaches, each channel loses a share that is larger for dark channels, so that violet stays violet and
// orange stays orange. What faces down gets some pale violet back from the table (BOUNCE), and a small soft spot of
// white shines where a surface faces the light (key ** 24). The constants are the same in Rust.
export const LIGHT = [-0.36, 0.75, 0.55]
// The color that the table turns toward where a shadow lies on it.
export const SHADOW = [72, 50, 175]
const WRAP = 0.35,
  SHINE = 0.55,
  BOUNCE = 0.22,
  BOUNCE_TONE = [196, 182, 255],
  DARKEN = [0.28, 0.3, 0.1],
  DEEPEN = 0.12
export function lit(color, key, up = 0) {
  const dark = 1 - Math.min(Math.max((key + WRAP) / (1 + WRAP), 0), 1),
    bounce = Math.min(Math.max(-up, 0), 1) * dark * BOUNCE,
    shine = SHINE * Math.max(key, 0) ** 24
  return rgb(color).map((c, k) => {
    // DEEPEN times -ln of the channel, by its first terms
    const w = 1 - Math.max(c / 255, 0.02)
    const shaded = c * (1 - dark * (DARKEN[k] + DEEPEN * w * (1 + w * (0.5 + w / 3))))
    const back = shaded + (BOUNCE_TONE[k] - shaded) * bounce
    return back + (255 - back) * shine
  })
}

export function rgb(color) {
  if (Array.isArray(color)) return color
  const hex = String(color).replace('#', '')
  return [0, 2, 4].map((k) => parseInt(hex.slice(k, k + 2), 16) || 0)
}
const whole = (x) => (Number.isFinite(x) ? x : 0)
// A number of things, as a whole number between `low` and `high`, whatever comes in.
const count = (n, low, high) => Math.min(Math.max(Math.floor(whole(n)), low), high)

// ---------------------------------------------------------------- the camera

// A camera for a picture of `width` by `height` CSS pixels. Without a `density`, `loadSolids` takes it
// from the canvas, and `lists` from a screen with one pixel for each CSS pixel.
export function camera({
  yaw = 24,
  pitch = 16,
  scale = 60,
  center = [0, 0, 0],
  width = 756,
  height = 430,
  density,
} = {}) {
  return { yaw, pitch, scale, center, width, height, density }
}

function basis(cam) {
  const y = whole(cam.yaw) * deg,
    p = whole(cam.pitch) * deg
  return {
    eye: [Math.sin(y) * Math.cos(p), Math.sin(p), Math.cos(y) * Math.cos(p)],
    right: [Math.cos(y), 0, -Math.sin(y)],
    up: [-Math.sin(y) * Math.sin(p), Math.cos(p), -Math.cos(y) * Math.sin(p)],
  }
}
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]

// Where a point is in the picture, in CSS pixels from the top left corner, and how far away it is
// (smaller is closer). Labels use this with the same camera as the painter.
export function project(cam, point) {
  const { right, up, eye } = basis(cam),
    c = cam.center,
    d = [point[0] - c[0], point[1] - c[1], point[2] - c[2]]
  return {
    x: cam.width / 2 + dot(d, right) * cam.scale,
    y: cam.height / 2 - dot(d, up) * cam.scale,
    depth: -dot(d, eye),
  }
}

// ---------------------------------------------------------------- slices

// The radius of a function at a place, always positive.
const radiusAt = (f, x) => {
  const r = Math.abs(f(x))
  return Number.isFinite(r) ? r : 0
}

// Slices of the solid that the function f turns around its axis, between `from` and `to`.
//   rule      'left', 'middle' or 'right': where in each strip the radius is read
//   gap       share of each strip that is left out in the middle, so that slices are thinner (0 to 0.95)
//   pull      slices slide apart by this share of a strip, one more for each, with the same thickness
//   hole      a function (or a number) for the radius of a hole; washers get the larger radius outside
//   keep      the part of the turn that is there, [start, end] in radians
//   colors    the colors of neighbors, one or two
//   smooth    0 to 1: the light on the wall of a slice goes from its own cylinder to the round solid that f makes, so that
//             many thin slices at 1 become the smooth solid without a jump
export function slices(f, from, to, n, options = {}) {
  const {
    rule = 'middle',
    gap = 0,
    pull = 0,
    hole = null,
    keep = [0, TAU],
    colors = [VIOLET, LIGHT_VIOLET],
    cut = PALE_VIOLET,
  } = options
  const { axis = 'x', at = [0, 0], seam = 0.6, alpha = 1, smooth = 0 } = options
  const total = count(n, 0, 200)
  const g = typeof hole === 'number' ? () => hole : hole
  const [a, b] = from <= to ? [from, to] : [to, from]
  const h = (b - a) / Math.max(total, 1),
    share = { left: 0, middle: 0.5, right: 1 }[rule] ?? 0.5,
    thin = Math.min(Math.max(whole(gap), 0), 0.95)
  const out = []
  const mix = Math.min(Math.max(whole(smooth), 0), 1)
  // The normal of the solid, as (along the axis, away from it), from the slope of f.
  const normal = (x) => {
    const e = h / 50 || 1e-6,
      m = (radiusAt(f, x + e) - radiusAt(f, x - e)) / (2 * e),
      length = Math.hypot(1, m)
    return [-m / length, 1 / length]
  }
  for (let k = 0; k < total; k++) {
    const x0 = a + k * h,
      x = x0 + share * h,
      shift = (k - (total - 1) / 2) * whole(pull) * h
    let outer = radiusAt(f, x),
      inner = g ? radiusAt(g, x) : 0
    if (inner > outer) [outer, inner] = [inner, outer]
    out.push({
      kind: 'slice',
      axis,
      at,
      from: x0 + (thin * h) / 2 + shift,
      to: x0 + h - (thin * h) / 2 + shift,
      radius: [outer, outer],
      hole: [inner, inner],
      keep,
      color: colors[k % colors.length],
      cut,
      seam,
      alpha,
      reading: x,
      ...(mix > 0 && {
        smooth: mix,
        profile: [...normal(x0 + (thin * h) / 2), ...normal(x0 + h - (thin * h) / 2)],
      }),
    })
  }
  return out
}

// A flat strip, a slice, a washer: one slice by hand. A hole is never wider than the wall, so that the painter and
// `volume` see the same solid.
export function slice(options) {
  const part = {
    kind: 'slice',
    axis: 'x',
    at: [0, 0],
    radius: [1, 1],
    keep: [0, TAU],
    color: VIOLET,
    cut: PALE_VIOLET,
    seam: 0.6,
    ...options,
  }
  if (part.hole) part.hole = part.hole.map((h, k) => Math.min(h, part.radius[k]))
  return part
}

// Half a ball standing on its flat face, or a whole ball made of one piece: the part of a ball between
// two planes. `base` and `top` are places on the axis.
export function ballPiece({
  center = [0, 0, 0],
  radius = 1,
  base,
  top,
  axis = 'x',
  color = VIOLET,
  keep = [0, TAU],
  cut = PALE_VIOLET,
  alpha = 1,
} = {}) {
  const k = axis === 'y' ? 1 : 0,
    c = center[k],
    [from, to] = [base ?? c - radius, top ?? c + radius]
  const at = axis === 'y' ? [center[2], center[0]] : [center[1], center[2]]
  return {
    kind: 'slice',
    axis,
    at,
    from,
    to,
    sphere: { center: c, radius },
    keep,
    color,
    cut,
    seam: 0.6,
    alpha,
  }
}

// ---------------------------------------------------------------- skins

// A smooth skin from a curve: radius(a) between `from` and `to`, with `steps` corners. The normal at each
// corner comes from the slope, so the light is smooth.
export function skin(
  radius,
  from,
  to,
  {
    steps = 24,
    axis = 'x',
    at = [0, 0],
    color = VIOLET,
    keep = [0, TAU],
    pale = 0.35,
    seam = 0.6,
    alpha = 1,
    slope,
  } = {},
) {
  const corners = []
  const n = count(steps, 1, 400)
  for (let k = 0; k <= n; k++) {
    const a = from + ((to - from) * k) / n
    const r = Math.max(0, whole(radius(a)))
    // The slope of the radius, by a small step if the caller gives none.
    const e = (to - from) / n / 50 || 1e-6
    const m = slope ? slope(a) : (radius(a + e) - radius(a - e)) / (2 * e)
    const length = Math.hypot(1, whole(m))
    corners.push([a, r, -whole(m) / length, 1 / length])
  }
  return { kind: 'skin', axis, at, corners, keep, color, pale, seam, alpha }
}

// A ring of a ball of radius `r` with its middle at `center` on the axis, between the planes a and b, on its
// way to the tube around the ball: R(x) = (1 - tau) sqrt(r^2 - x^2) + tau r. tau 0 is on the ball, tau 1 on the tube.
// Between the two the profile is a smooth curve of corners `step` degrees apart (3), with the exact normal at each.
export function ring({
  radius = 1,
  center = 0,
  from,
  to,
  tau = 0,
  axis = 'x',
  at = [0, 0],
  color = VIOLET,
  keep = [0, TAU],
  pale = 0.35,
  seam = 0.6,
  alpha = 1,
  step = 3,
} = {}) {
  const t = Math.min(Math.max(whole(tau), 0), 1)
  const [a, b] = from <= to ? [from, to] : [to, from]
  const lo = Math.max(a, center - radius),
    hi = Math.min(b, center + radius)
  if (t === 0)
    return {
      kind: 'skin',
      axis,
      at,
      sphere: { center, radius, from: lo, to: hi },
      keep,
      color,
      pale,
      seam,
      alpha,
    }
  // The ellipse (u, R) = r (sin f, t + (1 - t) cos f) is the profile. Corners are evenly spaced in the angle f.
  const f0 = Math.asin(Math.min(Math.max((lo - center) / radius, -1), 1)),
    f1 = Math.asin(Math.min(Math.max((hi - center) / radius, -1), 1))
  const steps = Math.max(2, Math.ceil(Math.abs(f1 - f0) / (Math.max(whole(step), 0.25) * deg)))
  const corners = []
  for (let k = 0; k <= steps; k++) {
    const f = f0 + ((f1 - f0) * k) / steps,
      na = (1 - t) * Math.sin(f),
      nr = Math.cos(f),
      length = Math.hypot(na, nr) || 1
    corners.push([
      center + radius * Math.sin(f),
      radius * (t + (1 - t) * Math.cos(f)),
      na / length,
      nr / length,
    ])
  }
  return { kind: 'skin', axis, at, corners, keep, color, pale, seam, alpha }
}

// The rings of a ball between planes that are `n` equal steps apart. `tau` is a number or a function of
// the number of the ring, so that rings can slide one after the other.
export function rings(
  radius,
  n,
  {
    tau = 0,
    colors = [VIOLET, LIGHT_VIOLET],
    center = 0,
    axis = 'x',
    at = [0, 0],
    keep = [0, TAU],
    alpha = 1,
    step,
  } = {},
) {
  const total = count(n, 1, 200)
  const h = (2 * radius) / total
  return Array.from({ length: total }, (_, k) =>
    ring({
      radius,
      center,
      from: center - radius + k * h,
      to: center - radius + (k + 1) * h,
      tau: typeof tau === 'function' ? tau(k) : tau,
      alpha: typeof alpha === 'function' ? alpha(k) : alpha,
      color: colors[k % colors.length],
      axis,
      at,
      keep,
      step,
    }),
  )
}

// ---------------------------------------------------------------- the sheet

// The wall of a tube between `from` and `to`, cut along the top and rolled out. `kappa` is the curvature, from 1 / radius
// (still a tube) to 0 (flat on the table). `stripes` are places on the axis, with a color for each stripe.
export function sheet({
  radius = 1,
  kappa = 1 / radius,
  from,
  to,
  axis = 'x',
  at,
  colors = [VIOLET, LIGHT_VIOLET],
  stripes = 1,
  pale = 0.35,
  seam = 0.6,
  alpha = 1,
} = {}) {
  const [a, b] = from <= to ? [from, to] : [to, from]
  const total = count(stripes, 1, 200)
  const edges = Array.isArray(stripes)
    ? stripes
    : Array.from({ length: total + 1 }, (_, k) => a + ((b - a) * k) / total)
  const bottom = at ?? [-radius, 0]
  return edges.slice(0, -1).map((x, k) => ({
    kind: 'sheet',
    axis,
    at: bottom,
    from: x,
    to: edges[k + 1],
    radius,
    kappa: Math.min(Math.max(whole(kappa), 0), 1 / radius),
    color: colors[k % colors.length],
    pale,
    seam,
    alpha,
  }))
}

// ---------------------------------------------------------------- glass and the table

export function ball({ center = [0, 0, 0], radius = 1, color = GLASS, alpha = 0.05, rim = 1.2 } = {}) {
  return { kind: 'ball', center, radius, color, alpha, rim }
}
export function tube({
  from,
  to,
  radius,
  axis = 'x',
  at = [0, 0],
  color = GLASS,
  alpha = 0.09,
  rim = 1.2,
} = {}) {
  return { kind: 'tube', axis, at, from, to, radius, color, alpha, rim }
}
// A pane that stands across the axis at the place `value` of axis x, y or z, with `size` half sides.
export function pane({
  plane = 'x',
  value = 0,
  around = [0, 0],
  size = [2, 2],
  color = TEAL,
  alpha = 0.18,
  frame = 1.2,
  frameAlpha = 0.9,
} = {}) {
  const [a, b] = size
  const [center, u, v] = {
    x: [
      [value, around[0], around[1]],
      [0, 0, b],
      [0, a, 0],
    ],
    y: [
      [around[0], value, around[1]],
      [a, 0, 0],
      [0, 0, b],
    ],
    z: [
      [around[0], around[1], value],
      [a, 0, 0],
      [0, b, 0],
    ],
  }[plane]
  return { kind: 'pane', center, u, v, color, alpha, frame, frameAlpha }
}
export function table({
  y = 0,
  x = [-6, 6],
  z = [-4, 4],
  step = 1,
  color = GLASS,
  alpha = 0.45,
  shadow = 1,
  line = 1,
} = {}) {
  return { kind: 'table', y, x, z, step, color, alpha, shadow, line }
}

// ---------------------------------------------------------------- the lists for Rust

const KINDS = { slice: 1, skin: 2, sheet: 3, ball: 4, tube: 5, pane: 6, table: 7 }
export const RECORD = 32

function record(part, profiles) {
  const r = new Array(RECORD).fill(0)
  const set = (k, ...values) => values.forEach((v, i) => (r[k + i] = whole(v)))
  const [red, green, blue] = rgb(part.color ?? VIOLET)
  r[0] = KINDS[part.kind] ?? 0
  r[1] = part.axis === 'y' ? 1 : 0
  set(2, ...(part.at ?? [0, 0]))
  set(4, red, green, blue, part.alpha ?? 1)
  const [cr, cg, cb] = rgb(part.cut ?? part.color ?? VIOLET)
  switch (part.kind) {
    case 'slice': {
      set(8, part.from, part.to)
      if (part.sphere) (set(10, part.sphere.radius, 0, 0, 0), set(19, 1, part.sphere.center))
      else set(10, ...(part.radius ?? [1, 1]))
      set(12, ...(part.hole ?? [0, 0]))
      set(14, ...(part.keep ?? [0, TAU]))
      set(16, cr, cg, cb)
      r[21] = part.seam ?? 0.6
      set(22, part.smooth ?? 0, ...(part.profile ?? [0, 0, 0, 0]))
      break
    }
    case 'skin': {
      set(14, ...(part.keep ?? [0, TAU]))
      if (part.sphere) {
        set(8, part.sphere.from, part.sphere.to)
        set(10, part.sphere.radius)
        set(19, 1, part.sphere.center)
      } else {
        set(10, profiles.length / 4, part.corners.length)
        for (const c of part.corners) profiles.push(...c.map(whole))
      }
      r[21] = part.seam ?? 0.6
      r[22] = part.pale ?? 0.35
      break
    }
    case 'sheet':
      set(8, part.from, part.to, part.radius, part.kappa, Math.PI * part.radius)
      r[21] = part.seam ?? 0.6
      r[22] = part.pale ?? 0.35
      break
    case 'ball':
      set(8, ...part.center, part.radius, part.rim ?? 0.5)
      break
    case 'tube':
      set(8, part.from, part.to, part.radius, part.rim ?? 0.5)
      break
    case 'pane':
      set(8, ...part.center, ...part.u, ...part.v, part.frame ?? 1.2, part.frameAlpha ?? 0.9)
      break
    case 'table':
      set(8, part.y, ...part.x, ...part.z, part.step ?? 1, part.shadow ?? 1, part.line ?? 1)
      break
  }
  return r
}

// The lists for `Painter.draw_solids`. `scene` is a list of parts, or lists of parts.
export function lists(scene, cam) {
  const parts = [],
    profiles = []
  for (const part of scene.flat(Infinity)) if (part && KINDS[part.kind]) parts.push(...record(part, profiles))
  const d = cam.density ?? 1
  return {
    camera: [
      whole(cam.yaw) * deg,
      whole(cam.pitch) * deg,
      cam.scale * d,
      ...(cam.center ?? [0, 0, 0]).map(whole),
      d,
    ],
    parts: Float64Array.from(parts),
    profiles: Float64Array.from(profiles),
  }
}

// ---------------------------------------------------------------- the numbers of the picture

const share = (keep) => {
  const [a, b] = keep ?? [0, TAU]
  return Math.min(Math.max((b - a) / TAU, 0), 1)
}

// The volume of a slice, from the numbers that are painted: the cone or sphere outside minus the hole,
// times the share of the turn that is there.
export function volume(part) {
  if (Array.isArray(part)) return part.reduce((sum, p) => sum + volume(p), 0)
  if (part.kind !== 'slice') return 0
  const w = part.to - part.from
  const cone = (r0, r1) => (Math.PI * w * (r0 * r0 + r0 * r1 + r1 * r1)) / 3
  let outer
  if (part.sphere) {
    const { center: c, radius: R } = part.sphere
    // The radius of the solid never goes below 0 inside the ball.
    const [a, b] = [Math.min(Math.max(part.from, c - R), c + R), Math.min(Math.max(part.to, c - R), c + R)]
    outer = Math.PI * (R * R * (b - a) - ((b - c) ** 3 - (a - c) ** 3) / 3)
  } else outer = cone(...part.radius)
  const inner = part.hole ? cone(...part.hole) : 0
  return (outer - inner) * share(part.keep)
}

// The area of a skin or a ring: the zone of a ball between two planes is 2 pi r h, exactly. A skin from
// corners adds up the bands between them.
export function area(part) {
  if (Array.isArray(part)) return part.reduce((sum, p) => sum + area(p), 0)
  if (part.kind === 'sheet') return sheetSize(part).length * sheetSize(part).height
  if (part.kind !== 'skin') return 0
  if (part.sphere)
    return TAU * part.sphere.radius * Math.max(0, part.sphere.to - part.sphere.from) * share(part.keep)
  let sum = 0
  const c = part.corners
  for (let k = 0; k + 1 < c.length; k++) {
    const [a0, r0] = c[k],
      [a1, r1] = c[k + 1]
    sum += Math.PI * (r0 + r1) * Math.hypot(a1 - a0, r1 - r0)
  }
  return sum * share(part.keep)
}

// The length (around the tube) and the height (along the axis) of a sheet, whatever its curvature.
export function sheetSize(part) {
  return { length: TAU * part.radius, height: Math.abs(part.to - part.from) }
}

// The area of the zone of a ball between two planes: 2 pi r h, wherever the planes are.
export const zone = (radius, from, to) => TAU * Math.abs(radius) * Math.abs(to - from)

// The box around the solids of a scene: { min: [x, y, z], max: [x, y, z] }, or null for an empty scene.
// Glass, panes and the table do not count, only what has a body.
export function bounds(scene) {
  const min = [Infinity, Infinity, Infinity],
    max = [-Infinity, -Infinity, -Infinity]
  const add = (p) =>
    p.forEach(
      (c, k) => Number.isFinite(c) && ((min[k] = Math.min(min[k], c)), (max[k] = Math.max(max[k], c))),
    )
  for (const part of scene.flat(Infinity)) {
    if (!part) continue
    if (part.kind === 'ball') {
      for (const k of [0, 1, 2]) {
        const [a, b] = [part.center.slice(), part.center.slice()]
        a[k] -= part.radius
        b[k] += part.radius
        add(a)
        add(b)
      }
      continue
    }
    if (!['slice', 'skin', 'sheet', 'tube'].includes(part.kind)) continue
    const y = part.axis === 'y',
      [p, q] = part.at ?? [0, 0]
    // The axis is x or y. `at` holds the other two places, in the order of the world: y, z for x and z, x for y.
    const place = (a, r, s) => (y ? [q + s, a, p + r] : [a, p + r, q + s])
    let [from, to, reach] = [part.from, part.to, 0]
    if (part.kind === 'slice') {
      reach = part.sphere ? part.sphere.radius : Math.max(...part.radius)
      if (part.sphere)
        [from, to] = [Math.max(from, part.sphere.center - reach), Math.min(to, part.sphere.center + reach)]
    } else if (part.kind === 'tube') reach = part.radius
    else if (part.kind === 'skin') {
      if (part.sphere) [from, to, reach] = [part.sphere.from, part.sphere.to, part.sphere.radius]
      else {
        from = Math.min(...part.corners.map((c) => c[0]))
        to = Math.max(...part.corners.map((c) => c[0]))
        reach = Math.max(...part.corners.map((c) => c[1]))
      }
    } else if (part.kind === 'sheet') {
      // The strip lies between the table and 2 / kappa above it, and is at most pi r wide to both sides.
      const k = part.kappa || 0
      const high = k > 1e-9 ? 2 / k : 0
      for (const a of [part.from, part.to]) {
        add(place(a, 0, -Math.PI * part.radius))
        add(place(a, high, Math.PI * part.radius))
      }
      continue
    }
    for (const a of [from, to])
      for (const s of [-1, 1]) for (const t of [-1, 1]) add(place(a, s * reach, t * reach))
  }
  return Number.isFinite(min[0]) ? { min, max } : null
}

// A camera that shows everything in the box of the scene, with `margin` CSS pixels around it.
export function fit(scene, { yaw = 24, pitch = 16, width = 756, height = 430, margin = 24, density } = {}) {
  const box = bounds(scene) ?? { min: [-1, -1, -1], max: [1, 1, 1] }
  const center = box.min.map((c, k) => (c + box.max[k]) / 2)
  const probe = camera({ yaw, pitch, scale: 1, center, width, height })
  let [wide, high] = [0, 0]
  for (const x of [box.min[0], box.max[0]])
    for (const y of [box.min[1], box.max[1]])
      for (const z of [box.min[2], box.max[2]]) {
        const p = project(probe, [x, y, z])
        wide = Math.max(wide, Math.abs(p.x - width / 2))
        high = Math.max(high, Math.abs(p.y - height / 2))
      }
  const scale = Math.min((width / 2 - margin) / (wide || 1), (height / 2 - margin) / (high || 1))
  return camera({ yaw, pitch, scale: Math.max(scale, 1e-3), center, width, height, density })
}
