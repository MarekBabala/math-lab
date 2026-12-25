// An exact ray caster for the parts of solids.mjs, used by solids.test.mjs to check the painter. It shares
// nothing with the Rust code: it works in the world frame, in double precision, with atan2 for the turn
// and the school formula for quadratics. It reads the same lists that the painter gets.
// For every pixel it names the face in front: (part + 1) * 256 + face. The faces are
// 1 outer wall (the outside of a skin or sheet), 2 wall of the hole (the inside), 3 and 4 the flat ends
// at the low and the high end of the axis, 5 and 6 the flat faces where the missing wedge starts and ends.
const TAU = Math.PI * 2
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]]
const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k]
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
export const FACES = { WALL: 1, HOLE: 2, CAP0: 3, CAP1: 4, CUT0: 5, CUT1: 6 }

// The camera of the painter, in radians, for a picture of width by height pixels.
export function camera(yaw, pitch, scale, center, width, height) {
  const eye = [Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)]
  const right = [Math.cos(yaw), 0, -Math.sin(yaw)]
  const up = [-Math.sin(yaw) * Math.sin(pitch), Math.cos(pitch), -Math.cos(yaw) * Math.sin(pitch)]
  return { eye, right, up, scale, center, width, height, D: mul(eye, -1) }
}
// Where the line of sight through the middle of pixel (i, j) starts. It goes on in the direction cam.D.
export function origin(cam, i, j) {
  const u = (i + 0.5 - cam.width / 2) / cam.scale,
    v = (cam.height / 2 - j - 0.5) / cam.scale
  return add(cam.center, add(mul(cam.right, u), mul(cam.up, v)))
}
// The axis of a part: along, across (p), across (q), and a point of the axis line.
function frame(r) {
  const x = [1, 0, 0],
    y = [0, 1, 0],
    z = [0, 0, 1]
  const [ea, ep, eq] = r[1] > 0.5 ? [y, z, x] : [x, y, z]
  return { ea, ep, eq, P0: add(mul(ep, r[2]), mul(eq, r[3])) }
}
const inTurn = (theta, from, to) => {
  if (to - from >= TAU - 1e-9) return true
  let d = (theta - from) % TAU
  if (d < 0) d += TAU
  return d <= Math.max(0, to - from) + 1e-9
}
function lineIn(f, O, D) {
  const w = sub(O, f.P0)
  return { o: [dot(w, f.ea), dot(w, f.ep), dot(w, f.eq)], d: [dot(D, f.ea), dot(D, f.ep), dot(D, f.eq)] }
}
function solve(c2, c1, c0) {
  if (Math.abs(c2) < 1e-14) return Math.abs(c1) < 1e-14 ? [] : [-c0 / c1]
  const disc = c1 * c1 - 4 * c2 * c0
  if (disc < 0) return []
  const s = Math.sqrt(disc)
  return [(-c1 - s) / (2 * c2), (-c1 + s) / (2 * c2)]
}
// The places where a line meets a cone or a sphere, as [t, a, p, q].
function wallHits(o, d, radius, a0, a1, sphere) {
  const out = []
  const perp = [d[1] * d[1] + d[2] * d[2], 2 * (o[1] * d[1] + o[2] * d[2]), o[1] * o[1] + o[2] * o[2]]
  const slope = a1 - a0 > 1e-12 && !sphere ? (radius[1] - radius[0]) / (a1 - a0) : 0
  let c
  if (sphere) {
    const [R, middle] = radius,
      u = o[0] - middle
    c = [perp[0] + d[0] * d[0], perp[1] + 2 * u * d[0], perp[2] + u * u - R * R]
  } else {
    const al = radius[0] + slope * (o[0] - a0),
      be = slope * d[0]
    c = [perp[0] - be * be, perp[1] - 2 * al * be, perp[2] - al * al]
  }
  for (const t of solve(c[0], c[1], c[2])) {
    const a = o[0] + t * d[0]
    if (a < a0 - 1e-9 || a > a1 + 1e-9) continue
    if (!sphere && radius[0] + slope * (a - a0) < -1e-9) continue
    out.push({ t, a, p: o[1] + t * d[1], q: o[2] + t * d[2] })
  }
  return out
}
const outerAt = (r, a, a0, a1) =>
  r[19] > 0.5
    ? Math.sqrt(Math.max(0, r[10] * r[10] - (a - r[20]) ** 2))
    : a1 - a0 > 1e-12
      ? r[10] + ((r[11] - r[10]) * (a - a0)) / (a1 - a0)
      : Math.max(r[10], r[11])
const innerAt = (r, a, a0, a1) =>
  a1 - a0 > 1e-12 ? r[12] + ((r[13] - r[12]) * (a - a0)) / (a1 - a0) : Math.max(r[12], r[13])

function sliceHit(r, O, D) {
  const f = frame(r),
    { o, d } = lineIn(f, O, D)
  const a0 = Math.min(r[8], r[9]),
    a1 = Math.max(r[8], r[9])
  const [from, to] = [r[14], r[15]],
    sphere = r[19] > 0.5,
    wedge = to - from < TAU - 1e-9,
    hole = r[12] > 0 || r[13] > 0
  const hits = [],
    kept = (p, q) => !wedge || inTurn(Math.atan2(q, p), from, to)
  for (const h of wallHits(o, d, sphere ? [r[10], r[20]] : [r[10], r[11]], a0, a1, sphere))
    if (kept(h.p, h.q)) hits.push({ t: h.t, face: FACES.WALL })
  if (hole) {
    const inner = [Math.min(r[12], outerAt(r, a0, a0, a1)), Math.min(r[13], outerAt(r, a1, a0, a1))]
    for (const h of wallHits(o, d, inner, a0, a1, false))
      if (kept(h.p, h.q)) hits.push({ t: h.t, face: FACES.HOLE })
  }
  if (Math.abs(d[0]) > 1e-12)
    for (const [x, face] of [
      [a0, FACES.CAP0],
      [a1, FACES.CAP1],
    ]) {
      const t = (x - o[0]) / d[0],
        p = o[1] + t * d[1],
        q = o[2] + t * d[2],
        rho = Math.hypot(p, q)
      const high = outerAt(r, x, a0, a1),
        low = Math.min(hole ? innerAt(r, x, a0, a1) : 0, high)
      if (rho <= high + 1e-9 && rho >= low - 1e-9 && kept(p, q)) hits.push({ t, face })
    }
  if (wedge) {
    const flat = to - from < 1e-7
    for (const [th, face] of flat
      ? [[from, FACES.CUT0]]
      : [
          [from, FACES.CUT0],
          [to, FACES.CUT1],
        ]) {
      const u = [0, Math.cos(th), Math.sin(th)],
        n = cross([1, 0, 0], u),
        den = dot(n, d)
      if (Math.abs(den) < 1e-12) continue
      const t = -dot(n, o) / den,
        a = o[0] + t * d[0]
      if (a < a0 - 1e-9 || a > a1 + 1e-9) continue
      const radial = (o[1] + t * d[1]) * u[1] + (o[2] + t * d[2]) * u[2]
      const high = outerAt(r, a, a0, a1),
        low = Math.min(hole ? innerAt(r, a, a0, a1) : 0, high)
      if (radial >= low - 1e-9 && radial <= high + 1e-9) hits.push({ t, face })
    }
  }
  return hits.length ? hits.reduce((x, y) => (y.t < x.t ? y : x)) : null
}
// A band without an inside: the face is 1 on the side that faces away from the axis, 2 on the other.
function bandHit(r, a0, a1, radius, sphere, O, D) {
  const f = frame(r),
    { o, d } = lineIn(f, O, D)
  const [from, to] = [r[14], r[15]],
    wedge = to - from < TAU - 1e-9
  let best = null
  for (const h of wallHits(o, d, radius, a0, a1, sphere)) {
    if (wedge && !inTurn(Math.atan2(h.q, h.p), from, to)) continue
    if (best && h.t >= best.t) continue
    let n
    if (sphere) n = [h.a - radius[1], h.p, h.q]
    else {
      const m = a1 - a0 > 1e-12 ? (radius[1] - radius[0]) / (a1 - a0) : 0,
        rho = Math.hypot(h.p, h.q)
      n = [-m, h.p / rho, h.q / rho]
    }
    best = { t: h.t, face: dot(n, d) < 0 ? 1 : 2 }
  }
  return best
}
function sheetHit(r, O, D) {
  const f = frame(r),
    { o, d } = lineIn(f, O, D)
  const a0 = Math.min(r[8], r[9]),
    a1 = Math.max(r[8], r[9]),
    radius = r[10],
    k = r[11],
    half = r[12] > 0 ? r[12] : Math.PI * radius
  let best = null
  const consider = (t, p, q, n) => {
    const a = o[0] + t * d[0]
    if (a < a0 - 1e-9 || a > a1 + 1e-9) return
    const s = Math.abs(k) < 1e-9 ? q : Math.atan2(q, 1 / k - p) / k
    if (!(Math.abs(s) <= half + 1e-9)) return
    if (!best || t < best.t) best = { t, face: n[1] * d[1] + n[2] * d[2] < 0 ? 1 : 2 }
  }
  if (Math.abs(k) < 1e-9) {
    if (Math.abs(d[1]) < 1e-12) return null
    const t = -o[1] / d[1]
    consider(t, 0, o[2] + t * d[2], [0, -1, 0])
  } else {
    const R = 1 / k
    const c2 = d[1] * d[1] + d[2] * d[2],
      c1 = 2 * ((o[1] - R) * d[1] + o[2] * d[2]),
      c0 = (o[1] - R) ** 2 + o[2] ** 2 - R * R
    for (const t of solve(c2, c1, c0)) {
      const p = o[1] + t * d[1],
        q = o[2] + t * d[2]
      consider(t, p, q, [0, (p - R) * Math.sign(k), q * Math.sign(k)])
    }
  }
  return best
}
// The face in front of a line of sight, over all the parts that have a body.
export function firstFace(parts, profiles, O, D) {
  let best = null
  parts.forEach((r, number) => {
    let h = null
    if (r[0] === 1) h = sliceHit(r, O, D)
    else if (r[0] === 4 && r[7] >= 0.999) {
      // A solid ball is a slice with a sphere for a wall.
      const s = new Array(32).fill(0)
      Object.assign(s, {
        0: 1,
        1: 0,
        2: r[9],
        3: r[10],
        8: r[8] - r[11],
        9: r[8] + r[11],
        10: r[11],
        15: TAU,
        19: 1,
        20: r[8],
      })
      h = sliceHit(s, O, D)
    } else if (r[0] === 2) {
      if (r[19] > 0.5) h = bandHit(r, Math.min(r[8], r[9]), Math.max(r[8], r[9]), [r[10], r[20]], true, O, D)
      else {
        const [first, count] = [r[10], r[11]]
        for (let k = 0; k + 1 < count; k++) {
          const c0 = profiles.slice((first + k) * 4, (first + k) * 4 + 4),
            c1 = profiles.slice((first + k + 1) * 4, (first + k + 1) * 4 + 4)
          if (c0[0] === c1[0] && c0[1] === c1[1]) continue
          const [lo, hi] = c0[0] <= c1[0] ? [c0, c1] : [c1, c0]
          const g = bandHit(r, lo[0], hi[0], [lo[1], hi[1]], false, O, D)
          if (g && (!h || g.t < h.t)) h = g
        }
      }
    } else if (r[0] === 3) h = sheetHit(r, O, D)
    if (h && (!best || h.t < best.t)) best = { t: h.t, id: (number + 1) * 256 + h.face }
  })
  return best ? best.id : 0
}
export function idPicture(parts, profiles, cam) {
  const out = new Int32Array(cam.width * cam.height)
  for (let j = 0; j < cam.height; j++)
    for (let i = 0; i < cam.width; i++)
      out[j * cam.width + i] = firstFace(parts, profiles, origin(cam, i, j), cam.D)
  return out
}
