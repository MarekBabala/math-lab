// The simple painter for solids, for browsers where Rust cannot run (an old tablet, or index.html opened from a
// folder). It draws the same scene as the Rust painter from the same lists of numbers, with the 2D canvas
// only: flat shapes, gradients and a little alpha. Nothing is worked out for each pixel.
//
// How the order is always right:
//   - A part is cut into bands (a cylinder, a cone, a bit of a ball) that lie one after another along its axis,
//     so a line of sight meets them in that order. In a band, a surface is seen from outside where it faces the
//     eye and from inside where it faces away. The inside is farther, so it goes first.
//   - Parts are put in order with one rule: when a plane x = c, y = c or z = c has one part on each side, the part
//     on the eye's side is nearer. A pane or the table that stands across a part cuts it in two first.
//   - Glass is painted before the solids in it. A solid that lies inside the glass gets the tint of the glass front
//     over its own pieces, and one that lies on the glass does not, as in the Rust painter.
// The pictures are plainer than those of Rust (shapes with gradients, not exact light on every pixel), but never
// differ in what is seen in front of what.
import { lists, lit, RECORD, SHADOW, LIGHT, TAU } from './solids.mjs'

const PI = Math.PI
const EPS = 1e-9
const clamp = (x, lo, hi) => Math.min(Math.max(x, lo), hi)
const tame = (x, d = 0) => (Number.isFinite(x) ? clamp(x, -1e6, 1e6) : d)
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const light = LIGHT.map((c) => c / Math.hypot(...LIGHT))
const css = (c, a = 1) => `rgba(${c.map(Math.round)},${a})`
const white = (c, k) => c.map((x) => x + (255 - x) * k)

// The camera of the Rust painter: yaw, pitch, pixels per unit, the middle of the picture (x, y, z), density.
function look([yaw, pitch, scale, ...center], width, height) {
  const [sy, cy, sp, cp] = [Math.sin(tame(yaw)), Math.cos(tame(yaw)), Math.sin(tame(pitch)), Math.cos(tame(pitch))]
  const c = center.slice(0, 3).map((x) => tame(x))
  const v = { eye: [sy * cp, sp, cy * cp], right: [cy, 0, -sy], up: [-sy * sp, cp, -cy * sp], c }
  v.scale = scale > 1e-6 ? Math.min(scale, 1e6) : 1
  v.at = (p) => {
    const d = [p[0] - c[0], p[1] - c[1], p[2] - c[2]]
    return [width / 2 + dot(d, v.right) * v.scale, height / 2 - dot(d, v.up) * v.scale]
  }
  return v
}

// The angles of the turn at which a surface with the normal (na, nr cos t, nr sin t) faces the eye (s = 1) or
// away from it (s = -1), as the middle of a stretch and half its width.
function facing(f, na, nr, s) {
  const [a, b] = [s * nr * f.rho, s * na * f.e[0]]
  if (Math.abs(a) < 1e-12) return [0, b > 0 ? PI : 0]
  const t = -b / Math.abs(a)
  return [f.phi + (a < 0 ? PI : 0), t >= 1 ? 0 : t <= -1 ? PI : Math.acos(t)]
}
// The pieces of the stretch [mid - half, mid + half] that lie in the turn [k0, k0 + span].
function meet(mid, half, k0, span) {
  if (half < 1e-9) return []
  if (span >= TAU - 1e-9) return [[mid - half, mid + half]]
  const u = k0 - mid - TAU * Math.round((k0 - mid) / TAU)
  return [-TAU, 0, TAU]
    .map((s) => [mid + Math.max(-half, u + s), mid + Math.min(half, u + s + span)])
    .filter(([lo, hi]) => hi - lo > 1e-9)
}
// A stretch of angles cut where the position across a band stops growing, so that a gradient can follow it.
function monotone(lo, hi, phi) {
  const out = []
  let at = lo
  for (let k = Math.floor((lo - phi) / PI) + 1; phi + k * PI < hi - 1e-9; k++) {
    out.push([at, phi + k * PI])
    at = phi + k * PI
  }
  return [...out, [at, hi]]
}

export function paintLists(ctx, camera, parts, profiles = [], { faces = false } = {}) {
  const { width, height } = ctx.canvas
  const v = look(camera, width, height)
  const density = camera[6] > 0 ? camera[6] : 1
  const hair = 0.7 * density
  const trace = (rings, open) => {
    ctx.beginPath()
    for (const ring of rings) {
      ring.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)))
      if (!open) ctx.closePath()
    }
  }
  const round = (x, y, r) => {
    const n = clamp(Math.ceil(TAU / (0.9 / Math.sqrt(Math.max(r, 1)))), 12, 200)
    return Array.from({ length: n }, (_, i) => [x + r * Math.cos((TAU * i) / n), y + r * Math.sin((TAU * i) / n)])
  }

  // ---------------------------------------------------------------- the axis of a part
  // Local coordinates: a along the axis, p and q across it. The x-axis has (a, p, q) = (x, y, z), the y-axis
  // (y, z, x). A point beside the axis is a e_a + r (cos t e_p + sin t e_q).
  function frame(axis, p0, q0) {
    const local = (u) => (axis ? [u[1], u[2], u[0]] : u)
    const [r, u, e] = [local(v.right), local(v.up), local(v.eye)]
    const [x0, y0] = v.at(axis ? [q0, 0, p0] : [0, p0, q0])
    const f = {
      axis,
      scale: v.scale,
      e,
      l: local(light),
      rho: Math.hypot(e[1], e[2]),
      phi: Math.atan2(e[2], e[1]),
      to: (a, p, q) => [x0 + v.scale * (a * r[0] + p * r[1] + q * r[2]), y0 - v.scale * (a * u[0] + p * u[1] + q * u[2])],
      world: (a, p, q) => (axis ? [q0 + q, a, p0 + p] : [a, p0 + p, q0 + q]),
      local: (w) => (axis ? [w[1], w[2] - p0, w[0] - q0] : [w[0], w[1] - p0, w[2] - q0]),
    }
    // A gradient across a band runs along g, which is perpendicular to the axis on the screen. The point of
    // the circle at the turn t lies 0.5 + 0.5 cos(t - phiG) of the way along it.
    const g = f.rho > EPS ? [0, -e[2] / f.rho, e[1] / f.rho] : [0, 1, 0]
    f.g = [dot(g, r), -dot(g, u)]
    f.phiG = Math.atan2(g[2], g[1])
    return f
  }

  // ---------------------------------------------------------------- reading the lists
  const count = Math.min(Math.floor(parts.length / RECORD), 1500)
  const rec = (n) => parts.subarray(n * RECORD, (n + 1) * RECORD)
  const colorOf = (r, k) => [0, 1, 2].map((c) => clamp(tame(r[k + c]), 0, 255))
  const sorted = (x, y) => [tame(x), tame(y)].sort((a, b) => a - b)
  const sideways = (r, k) => [k, k + 1, k + 2].map((i) => tame(r[i]))
  // Where panes and the table cut: the axis (0 for x, 1 for y) and the place.
  const planes = []
  for (let n = 0; n < count; n++) {
    const r = rec(n)
    if (r[0] === 7 && r[1] === 0) planes.push([1, tame(r[8])])
    if (r[0] === 6) {
      const [u, w] = [sideways(r, 11), sideways(r, 14)]
      const m = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]
      const k = m.findIndex((c) => Math.abs(c) > 0.9999 * Math.hypot(...m))
      if (k >= 0 && k < 2) planes.push([k, tame(r[8 + k])])
    }
  }

  // The corners of a profile: [a, radius, normal along the axis, normal away from it].
  const cone = (a0, a1, r0, r1) => {
    const m = a1 - a0 > 1e-12 ? (r1 - r0) / (a1 - a0) : 0,
      s = Math.hypot(1, m)
    return [[a0, r0, -m / s, 1 / s], [a1, r1, -m / s, 1 / s]]
  }
  const ball = (c, R, lo, hi) => {
    const [f0, f1] = [lo, hi].map((a) => Math.asin(clamp((a - c) / R, -1, 1)))
    const n = clamp(Math.ceil(Math.abs(f1 - f0) / ((3 * PI) / 180)), 1, 64)
    return Array.from({ length: n + 1 }, (_, k) => {
      const t = f0 + ((f1 - f0) * k) / n
      return [k === 0 ? lo : k === n ? hi : c + R * Math.sin(t), R * Math.cos(t), Math.sin(t), Math.cos(t)]
    })
  }
  // The box around points, for putting bodies in order.
  const boxOf = (points) => [Math.min, Math.max].map((f) => [0, 1, 2].map((k) => f(...points.map((p) => p[k]))))
  const solids = [],
    glass = [],
    flats = []
  const body = (o) => {
    const b = {
      kind: 'solid',
      edge: [true, true],
      caps: [true, true],
      solid: true,
      seam: 0.6,
      pale: 0.35,
      alpha: 1,
      hole: null,
      span: TAU,
      k0: 0,
      ...o,
    }
    b.a = [b.corners[0][0], b.corners.at(-1)[0]]
    b.box = boxOf(
      (o.points ?? b.corners.flatMap(([a, r]) => [[a, r, r], [a, r, -r], [a, -r, r], [a, -r, -r]])).map(([a, p, q]) => b.f.world(a, p, q)),
    )
    return b
  }
  // A body cut in two at the place `at` on its axis. The cut faces are no faces, and carry no line.
  const slit = (b, at) => {
    const [a0, a1] = b.a
    if (!(a0 + EPS < at && at < a1 - EPS) || b.corners.some((c, i) => i && c[0] < b.corners[i - 1][0])) return [b]
    const i = b.corners.findIndex((c) => c[0] > at),
      [c0, c1] = [b.corners[i - 1], b.corners[i]],
      k = (at - c0[0]) / (c1[0] - c0[0]),
      mix = [1, 2, 3].map((j) => c0[j] + (c1[j] - c0[j]) * k),
      s = Math.hypot(mix[2], mix[3]) || 1,
      middle = [at, mix[0], mix[1] / s, mix[2] / s],
      h = b.hole && b.hole[0] + ((b.hole[1] - b.hole[0]) * (at - a0)) / (a1 - a0)
    return [
      body({ ...b, corners: [...b.corners.slice(0, i), middle], hole: b.hole && [b.hole[0], h], edge: [b.edge[0], false], caps: [b.caps[0], false], points: null }),
      body({ ...b, corners: [middle, ...b.corners.slice(i)], hole: b.hole && [h, b.hole[1]], edge: [false, b.edge[1]], caps: [false, b.caps[1]], points: null }),
    ]
  }
  const add = (b) => {
    let pieces = [b]
    for (const [k, at] of planes) if (k === b.f.axis) pieces = pieces.flatMap((p) => slit(p, at))
    solids.push(...pieces)
  }

  for (let n = 0; n < count; n++) {
    const r = rec(n),
      kind = r[0],
      alpha = clamp(tame(r[7], 1), 0, 1),
      color = colorOf(r, 4),
      axis = r[1] > 0.5 ? 1 : 0,
      [p0, q0] = [tame(r[2]), tame(r[3])]
    const turn = (k) => {
      const [k0, k1] = [tame(r[k]), tame(r[k + 1], TAU)]
      return k1 - k0 < TAU - EPS ? { k0, span: Math.max(0, k1 - k0) } : {}
    }
    const common = { n, color, alpha, seam: clamp(tame(r[21]), 0, 1), pale: clamp(tame(r[22], 0.35), 0, 1) }
    if (kind === 1 || (kind === 4 && alpha >= 0.999)) {
      let o
      if (kind === 4) {
        // A solid ball turns around the axis of a pane or the table that cuts it, or else around x.
        const c = sideways(r, 8),
          R = Math.max(tame(r[11]), 0),
          cut = planes.find(([k, at]) => Math.abs(c[k] - at) < R - EPS),
          k = cut ? cut[0] : 0
        if (!(R > 0)) continue
        o = { f: frame(k, ...(k ? [c[2], c[0]] : [c[1], c[2]])), corners: ball(c[k], R, c[k] - R, c[k] + R) }
      } else {
        const [lo, hi] = sorted(r[8], r[9])
        if (r[19] > 0.5) {
          const [c, R] = [tame(r[20]), Math.max(tame(r[10]), 0)]
          if (!(R > 0)) continue
          o = { corners: ball(c, R, Math.max(lo, c - R), Math.min(hi, c + R)) }
        } else o = { corners: cone(lo, hi, Math.max(tame(r[10]), 0), Math.max(tame(r[11]), 0)) }
        o.f = frame(axis, p0, q0)
        const [h0, h1] = [Math.max(tame(r[12]), 0), Math.max(tame(r[13]), 0)]
        if (h0 > 0 || h1 > 0) o.hole = [Math.min(h0, o.corners[0][1]), Math.min(h1, o.corners.at(-1)[1])]
      }
      add(body({ ...common, cut: r[16] + r[17] + r[18] > 0 ? colorOf(r, 16) : color, ...o, ...(kind === 1 && turn(14)) }))
    } else if (kind === 2) {
      let corners
      if (r[19] > 0.5) {
        const [c, R] = [tame(r[20]), Math.max(tame(r[10]), 0)]
        const [lo, hi] = sorted(r[8], r[9])
        if (!(R > 0)) continue
        corners = ball(c, R, Math.max(lo, c - R), Math.min(hi, c + R))
      } else {
        const [first, total] = [Math.floor(tame(r[10])), Math.floor(tame(r[11]))]
        corners = []
        for (let k = first; k < first + total && k < 2000 + first; k++) {
          const c = [0, 1, 2, 3].map((j) => tame(profiles[k * 4 + j]))
          const last = corners.at(-1)
          if (!last || last[0] !== c[0] || last[1] !== c[1]) corners.push([c[0], Math.max(c[1], 0), c[2], c[3]])
        }
      }
      if (corners.length > 1) add(body({ ...common, f: frame(axis, p0, q0), corners, solid: false, caps: [false, false], ...turn(14) }))
    } else if (kind === 3) {
      // The wall of a tube, cut open and rolled out, is a piece of a cylinder with the radius 1 / kappa around a
      // line above its bottom. For a kappa near 0 the radius is huge and the piece is flat.
      const R = 1 / Math.max(tame(r[11]), 1e-6),
        reach = Math.min((r[12] > 0 ? tame(r[12]) : PI * tame(r[10])) / R, PI),
        [lo, hi] = sorted(r[8], r[9]),
        f = frame(axis, p0 + R, q0)
      const edge = Array.from({ length: 25 }, (_, i) => PI + reach * (i / 12 - 1)).map((t) => [R * Math.cos(t), R * Math.sin(t)])
      add(
        body({
          ...common,
          f,
          corners: cone(lo, hi, R, R),
          solid: false,
          caps: [false, false],
          points: edge.flatMap(([p, q]) => [[lo, p, q], [hi, p, q]]),
          ...(reach >= PI - EPS ? {} : { k0: PI - reach, span: 2 * reach }),
        }),
      )
    } else if (kind === 4 && Math.max(tame(r[11]), 0) > 0) {
      const [c, R] = [sideways(r, 8), tame(r[11])]
      glass.push({ kind: 'ball', c, R, color, alpha, rim: tame(r[12]), box: [c.map((x) => x - R), c.map((x) => x + R)] })
    } else if (kind === 5 && Math.max(tame(r[10]), 0) > 0) {
      const [R, f, [a0, a1]] = [tame(r[10]), frame(axis, p0, q0), sorted(r[8], r[9])]
      glass.push({ ...body({ f, corners: cone(a0, a1, R, R) }), kind: 'tube', R, color, alpha, rim: tame(r[11]) })
    } else if (kind === 6 || kind === 7) {
      let c = sideways(r, 8),
        u = sideways(r, 11),
        w = sideways(r, 14)
      if (kind === 7) {
        const [x0, x1, z0, z1] = [9, 10, 11, 12].map((k) => tame(r[k]))
        c = [(x0 + x1) / 2, tame(r[8]), (z0 + z1) / 2]
        u = [(x1 - x0) / 2, 0, 0]
        w = [0, 0, (z1 - z0) / 2]
      }
      const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([s, t]) => c.map((x, k) => x + s * u[k] + t * w[k]))
      flats.push({ kind: kind === 6 ? 'pane' : 'table', r, color, alpha, corners, box: boxOf(corners) })
    }
  }
  const [shown, tints] = [Math.max(0, ...solids.map((b) => b.alpha)), (b) => glass.filter((g) => !faces && overlap(g, b))]

  // ---------------------------------------------------------------- the order of everything
  function overlap(a, b) {
    return [0, 1, 2].every((k) => a.box[0][k] < b.box[1][k] - EPS && b.box[0][k] < a.box[1][k] - EPS)
  }
  // Which of two bodies is farther away: 1 if a is, -1 if b is, 0 if that does not matter or is not known. A plane
  // x = c, y = c or z = c with a on one side and b on the other puts the one on the far side from the eye behind.
  const behind = (a, b) => {
    let verdict = 0
    for (let k = 0; k < 3; k++) {
      const s = a.box[1][k] <= b.box[0][k] + EPS ? 1 : b.box[1][k] <= a.box[0][k] + EPS ? -1 : 0
      const one = s * Math.sign(v.eye[k])
      if (one && verdict && one !== verdict) return 0
      verdict = one || verdict
    }
    return verdict
  }
  const nodes = faces ? solids : [...flats, ...glass, ...solids]
  for (const b of solids) b.glass = tints(b)
  const waits = nodes.map(() => new Set())
  nodes.forEach((a, i) =>
    nodes.slice(i + 1).forEach((b, j) => {
      let s = behind(a, b)
      // Glass is painted before what stands in it.
      if (!s && (a.kind === 'ball' || a.kind === 'tube') && b.kind === 'solid' && overlap(a, b)) s = 1
      if (!s && (b.kind === 'ball' || b.kind === 'tube') && a.kind === 'solid' && overlap(a, b)) s = -1
      if (s > 0) waits[i + 1 + j].add(i)
      if (s < 0) waits[i].add(i + 1 + j)
    }),
  )
  const sequence = []
  const done = new Set()
  while (sequence.length < nodes.length) {
    let k = nodes.findIndex((_, i) => !done.has(i) && [...waits[i]].every((j) => done.has(j)))
    // The rule cannot go round in a circle, but whatever happens, the picture gets finished.
    if (k < 0) k = nodes.findIndex((_, i) => !done.has(i))
    done.add(k)
    sequence.push(nodes[k])
  }

  // ---------------------------------------------------------------- one body
  const flat = (b, face) => {
    const id = (b.n + 1) * 256 + face
    return `rgb(${id & 255},${(id >> 8) & 255},${id >> 16})`
  }
  // Fill what is traced, then close the thin gap that anti-aliasing leaves between pieces that touch, and tint
  // it with the glass that the piece lies in.
  function fill(b, style, probe, rule) {
    ctx.fillStyle = style
    ctx.fill(rule)
    if (faces) return
    if (b.alpha === 1) {
      ctx.strokeStyle = style
      ctx.lineWidth = hair
      ctx.stroke()
    }
    for (const g of b.glass) if (g.has(probe)) g.over(rule)
  }
  // The thin dark line where parts meet: one CSS pixel wide, fainter where the circle is small.
  function seam(b, ring, radius, k = 1) {
    const dark = 0.42 * b.seam * Math.min((radius * v.scale) / 6, 1) * k
    if (faces || !(dark > 0.005)) return
    trace([ring], true)
    ctx.strokeStyle = `rgba(0,0,0,${dark * b.alpha})`
    ctx.lineWidth = density
    ctx.stroke()
  }
  const arc = (f, a, r, t0, t1) => {
    const n = Math.max(1, Math.ceil((t1 - t0) / (0.9 / Math.sqrt(Math.max(r * f.scale, 1)))))
    return Array.from({ length: n + 1 }, (_, i) => {
      const t = t0 + ((t1 - t0) * i) / n
      return f.to(a, r * Math.cos(t), r * Math.sin(t))
    })
  }
  // A gradient across a band for the turns t0 to t1; `at` gives the color at a turn.
  function ramp(f, a, r, t0, t1, at) {
    const [x, y] = f.to(a, 0, 0),
      R = r * f.scale
    if (!(R > 0.5) || t1 - t0 < 0.01) return at((t0 + t1) / 2)
    const g = ctx.createLinearGradient(x - f.g[0] * R, y - f.g[1] * R, x + f.g[0] * R, y + f.g[1] * R)
    const n = Math.ceil((t1 - t0) / 0.12) + 1
    for (let k = 0; k <= n; k++) {
      const t = t0 + ((t1 - t0) * k) / n
      g.addColorStop(clamp(0.5 + 0.5 * Math.cos(t - f.phiG), 0, 1), at(t))
    }
    return g
  }
  const shade = (f, base, na, nr, s) => (t) =>
    css(lit(base, s * (na * f.l[0] + nr * (f.l[1] * Math.cos(t) + f.l[2] * Math.sin(t)))))

  // The pieces of one band that face the eye (s = 1) or face away from it (s = -1), painted.
  function band(b, k, s, base, face, ends) {
    const f = b.f
    const [mid, half] = facing(f, k.ga ?? k.na, k.gr ?? k.nr, s)
    for (const [lo, hi] of meet(mid, half, b.k0, b.span))
      for (const [t0, t1] of monotone(lo, hi, f.phiG)) {
        // A cone needs a gradient for each narrow sector, because the light is the same along a straight
        // line through its tip, which a gradient across the band does not follow.
        const sectors = faces ? 1 : clamp(Math.ceil(((t1 - t0) * Math.abs(k.r1 - k.r0) * f.scale) / 6), 1, 40)
        for (let i = 0; i < sectors; i++) {
          const [u0, u1] = [t0 + ((t1 - t0) * i) / sectors, t0 + ((t1 - t0) * (i + 1)) / sectors]
          const rings = [arc(f, k.a0, k.r0, u0, u1), arc(f, k.a1, k.r1, u0, u1)]
          trace([rings[0].concat([...rings[1]].reverse())])
          const [am, rm, um] = [(k.a0 + k.a1) / 2, (k.r0 + k.r1) / 2, (u0 + u1) / 2]
          const style = faces ? flat(b, face) : ramp(f, am, rm, u0, u1, shade(f, base, k.na, k.nr, s))
          fill(b, style, f.world(am, rm * Math.cos(um), rm * Math.sin(um)))
          if (ends[0]) seam(b, rings[0], k.r0)
          if (ends[1]) seam(b, rings[1], k.r1)
        }
      }
  }
  // The flat end of a slice, where it faces the eye: a disc or ring, or a sector of one.
  function cap(b, end) {
    const f = b.f,
      s = end ? 1 : -1,
      [a, ro] = b.corners[end ? b.corners.length - 1 : 0],
      ri = b.hole ? b.hole[end] : 0
    if (s * f.e[0] <= 0 || !b.caps[end] || !(ro > 1e-9) || b.span < 1e-7) return
    const rings = []
    const whole = b.span >= TAU - 1e-9
    if (whole) rings.push(arc(f, a, ro, 0, TAU), ...(ri > 1e-9 ? [arc(f, a, ri, 0, TAU)] : []))
    else rings.push(arc(f, a, ro, b.k0, b.k0 + b.span).concat(ri > 1e-9 ? arc(f, a, ri, b.k0, b.k0 + b.span).reverse() : [f.to(a, 0, 0)]))
    trace(rings)
    const t = b.k0 + b.span / 2
    fill(b, faces ? flat(b, 3 + end) : css(lit(b.color, s * f.l[0])), f.world(a, ((ro + ri) / 2) * Math.cos(t), ((ro + ri) / 2) * Math.sin(t)), 'evenodd')
    if (b.edge[end]) {
      seam(b, rings[0], ro, 0.6)
      if (ri > 1e-9) seam(b, arc(f, a, ri, b.k0, b.k0 + b.span), ri, 0.6)
    }
  }
  // The flat faces where a wedge is missing.
  function wedge(b) {
    const f = b.f,
      strip = b.span < 1e-7
    if (b.span >= TAU - 1e-9) return
    for (const end of strip ? [0] : [0, 1]) {
      const t = b.k0 + end * b.span
      const n = end ? [-Math.sin(t), Math.cos(t)] : [Math.sin(t), -Math.cos(t)]
      let d = n[0] * f.e[1] + n[1] * f.e[2]
      // A strip has no inside: it is seen from both sides.
      if (strip && d < 0) (n[0] *= -1, n[1] *= -1, (d = -d))
      if (d <= 0) continue
      const [h0, h1] = b.hole ?? [0, 0],
        [lo, hi] = [b.corners[0], b.corners.at(-1)]
      const put = (a, r) => f.to(a, r * Math.cos(t), r * Math.sin(t))
      trace([[...b.corners.map(([a, r]) => put(a, r)), put(hi[0], h1), put(lo[0], h0)]])
      const mid = b.corners[Math.floor(b.corners.length / 2)]
      fill(b, faces ? flat(b, 5 + end) : css(lit(b.cut, n[0] * f.l[1] + n[1] * f.l[2])), f.world(mid[0], (mid[1] / 2) * Math.cos(t), (mid[1] / 2) * Math.sin(t)))
      for (const [e, [a, r], h] of [[0, lo, h0], [1, hi, h1]])
        if (b.edge[e]) seam(b, [put(a, h), put(a, r)], r, 1)
    }
  }
  function paintSolid(b) {
    const f = b.f
    ctx.globalAlpha = b.alpha
    const bands = []
    for (let i = 0; i + 1 < b.corners.length; i++) {
      const [c0, c1] = [b.corners[i], b.corners[i + 1]]
      if (c0[0] === c1[0] && c0[1] === c1[1]) continue
      // The light follows the normals of the corners, but what is seen depends on where the band really leans.
      const [na, nr] = [c0[2] + c1[2], c0[3] + c1[3]],
        s = Math.hypot(na, nr) || 1,
        slope = c1[0] - c0[0] > 1e-12 ? (c1[1] - c0[1]) / (c1[0] - c0[0]) : 0,
        lean = Math.hypot(1, slope)
      bands.push({ a0: c0[0], r0: c0[1], a1: c1[0], r1: c1[1], na: na / s, nr: nr / s, ga: -slope / lean, gr: 1 / lean, ends: [i === 0 && b.edge[0], i + 2 === b.corners.length && b.edge[1]] })
    }
    // Farther bands first.
    if (f.e[0] <= 0) bands.reverse()
    const colors = [b.color, white(b.color, b.pale)]
    if (b.solid) {
      if (b.hole) {
        const [h0, h1] = b.hole,
          [a0, a1] = b.a,
          m = a1 - a0 > 1e-12 ? (h1 - h0) / (a1 - a0) : 0,
          s = Math.hypot(1, m)
        band(b, { a0, r0: h0, a1, r1: h1, na: m / s, nr: -1 / s }, 1, b.color, 2, b.edge)
      }
      wedge(b)
      for (const k of bands) band(b, k, 1, b.color, 1, k.ends)
      cap(b, 0)
      cap(b, 1)
    } else
      for (const k of bands) {
        band(b, k, -1, colors[1], 2, k.ends)
        band(b, k, 1, colors[0], 1, k.ends)
      }
    ctx.globalAlpha = 1
  }

  // ---------------------------------------------------------------- glass and the table
  for (const g of glass) {
    ctx.fillStyle = '#000'
    const c = g.kind === 'ball' ? v.at(g.c) : null
    if (g.kind === 'ball') {
      const R = g.R * v.scale,
        cover = (t) => css(g.color, clamp(g.alpha + g.rim * (1 - Math.cos(t)) ** 3, 0, 1))
      const fade = ctx.createRadialGradient(c[0], c[1], 0, c[0], c[1], R)
      for (let k = 0; k <= 16; k++) fade.addColorStop(Math.sin((PI / 2) * (k / 16)), cover((PI / 2) * (k / 16)))
      // A soft spot where the front faces the light.
      const [hx, hy] = [dot(light, v.right), -dot(light, v.up)]
      const spot = ctx.createRadialGradient(c[0] + hx * R, c[1] + hy * R, 0, c[0] + hx * R, c[1] + hy * R, R)
      for (let k = 0; k <= 8; k++) spot.addColorStop(k / 8, css(white(g.color, 0.55), 0.3 * Math.exp(-((k / 8 / 0.41) ** 2))))
      g.styles = { fade, spot }
      g.disc = round(c[0], c[1], R)
      g.has = (p) => Math.hypot(p[0] - g.c[0], p[1] - g.c[1], p[2] - g.c[2]) < g.R - 1.5 / v.scale
      g.over = (rule) => {
        for (const s of [fade, spot]) (ctx.fillStyle = s), ctx.fill(rule)
      }
    } else {
      const f = g.f
      const at = (t) => css(g.color, clamp(g.alpha + g.rim * (1 - Math.abs(f.rho * Math.cos(t - f.phi))) ** 3, 0, 1))
      g.fade = ramp(f, (g.a[0] + g.a[1]) / 2, g.R, f.phi - PI / 2, f.phi + PI / 2, at)
      g.has = (p) => {
        const [a, p1, q1] = f.local(p)
        return a > g.a[0] - EPS && a < g.a[1] + EPS && Math.hypot(p1, q1) < g.R - 1.5 / v.scale
      }
      g.over = (rule) => ((ctx.fillStyle = g.fade), ctx.fill(rule))
    }
  }
  void SHADOW
  void shown
  void paintSolid

  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, width, height)
  for (const node of sequence) if (node.kind === 'solid') paintSolid(node)
}

// The painter for a scene of solids.mjs and a camera, with the same arguments as the painter of Rust
// (kernel.js, loadSolids): `paint(ctx, scene, camera)` fills the whole canvas. The canvas must be
// camera.width * density by camera.height * density pixels, and the density is read from it unless the camera has one.
export function paintSolids(ctx, scene, camera) {
  const { camera: numbers, parts, profiles } = lists(scene, { ...camera, density: camera.density ?? ctx.canvas.width / camera.width })
  paintLists(ctx, numbers, parts, profiles)
}
