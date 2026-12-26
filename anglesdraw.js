// Circle, Angles in a circle, the paper. A circle with two points A and B and a third point P that looks at them. The arc that P
// looks at is teal, the angle at the edge is orange, and the angle in the middle stands on the same arc. Later a diameter through
// P cuts the angle into two pieces, x in orange and y in violet, and every piece has a twin at A or B and a double at the center.
// Ink is the radii, the chords and the diameter, and gray is a guess. A picture is a pure function of the state and the film time
// (`look`), so a film can be stopped, dragged and drawn again at any moment.
import {
  ink,
  gray,
  marks,
  words,
  clamp,
  ease,
  fade,
  guard,
  free,
  H,
  W,
  margins,
  narrow,
  setView,
  dots,
  line,
  path,
  disc,
  text,
  tag,
} from './paper.js'
import { choice, guessing, playing } from './calculus.js'
import { arc, parts, wrap, plan, look, guesses, shown, degrees, leave } from './angles.mjs'

const { abs, min, max, sin, cos, tan, atan2, ceil, hypot, PI } = Math,
  [orange, teal, violet] = words,
  [oMark, tMark, vMark] = marks,
  tint = { orange: '#fa873b30', violet: '#7757fa2e', teal: '#08b5a12e' },
  rad = (d) => (d * PI) / 180

export const planOf = plan
// A question that waits for a guess keeps back everything that would answer it: numbers, names and marks
export const waits = (s) => guessing(s) && !s.t && !s.saw
// What a chosen answer stands for in the picture: its words and its mark, or null
export function guessOf(s) {
  const i = choice(s),
    [label, , , mark] = guesses.find((g) => g.key === s.q)?.chips[i] ?? []
  return i >= 0 && label !== undefined ? { label, ...mark } : null
}

// ── Where everything stands ─────────────────────────────────────────────────
// The circle is as large as the paper allows: its top is just below the buttons, and its sides leave room for the letters P, A and B.
export function layout() {
  const phone = narrow(),
    // On a laptop the circle goes up beside the buttons, where it is narrow. On a phone it starts below the buttons, and below the
    // row for the name of a guess, which the letter P could cover.
    top = phone ? margins.top + 18 : 12,
    floor = H - margins.bottom + (phone ? 18 : 24) - 2,
    R = min((floor - top) / 2 - (phone ? 22 : 26), (W - 2 * margins.side) / 2 - (phone ? 16 : 36))
  return { cx: W / 2, cy: (top + floor) / 2, R, floor }
}
// How far from the center, in radii, P can stand in the direction d, with its dot and its letter on the paper above the caption.
// The circle itself is always allowed, also where it comes close to the edge.
export function reach(d) {
  const { cx, cy, R, floor } = layout(),
    [c, s] = [cos(rad(d)), sin(rad(d))],
    to = (edge, from, k) => (abs(k) < 1e-9 ? Infinity : (edge - from) / (R * k))
  return max(1, min(to(c > 0 ? W - 36 : 36, cx, c), to(s > 0 ? 36 : floor - 14, cy, -s)))
}

// ── The paper ───────────────────────────────────────────────────────────────
export function paint(s, grips) {
  const p = plan(s),
    v = look(s, p),
    { cx, cy, R } = layout(),
    pt = (d, r = 1) => [cx + r * R * cos(rad(d)), cy - r * R * sin(rad(d))],
    ar = arc(v),
    pa = parts(v),
    g = {
      s,
      v,
      p,
      R,
      O: [cx, cy],
      pt,
      A: pt(v.A),
      B: pt(v.B),
      P: pt(v.P, v.dist),
      D: pt(pa.D),
      ar,
      pa,
      // what a scene has shown grows pale while the next one runs, and everything is strong at rest
      strong: (id) => v.rest + (1 - v.rest) * (v.pale[id] ?? 1),
      ghost: guessOf(s),
      waiting: waits(s),
      // with whole degrees while things move
      num: (n) => degrees(n, playing()),
    }
  ring = { O: g.O, R }
  setView(
    (x) => cx + x * R,
    (y) => cy - y * R,
    (px) => (px - cx) / R,
    (py) => (cy - py) / R,
  )
  dots(0.2, 0.2)
  disc(g.O, R, '#a395ff1f', '#a9a6c4', 2)
  guard()
  scene(g)
  letters(g)
  // a film shows the points as dots, and the hand takes them over when it has ended
  const hand = v.film ? clamp(0, v.rest + ease(s.t, p.end - 0.3, p.end), 1) : 1
  for (const [name, point] of [
    ['A', g.A],
    ['B', g.B],
    ['P', g.P],
  ]) {
    fade(1 - hand, () => disc(point, 11.75, oMark, '#fff', 4.5))
    grips[name](point, name === 'P' ? 52 : 48, hand)
  }
  // the point that a hand moved last lies on top: where it is held next to another point, a press on it takes it again
  if (grips[s.last]) grips[s.last].button.style.zIndex = 200
}

// ── Pieces ──────────────────────────────────────────────────────────────────
// The direction from one point to another, in degrees counter-clockwise on the screen
const heading = (a, b) => (atan2(a[1] - b[1], b[0] - a[0]) * 180) / PI,
  polar = ([x, y], d, r) => [x + r * cos(rad(d)), y - r * sin(rad(d))],
  lerp = (a, b, q) => [a[0] + (b[0] - a[0]) * q, a[1] + (b[1] - a[1]) * q],
  sample = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n)),
  // the points of an arc around V, from the direction a0, turning by `sweep` degrees
  arcPoints = (V, a0, sweep, r) => sample(ceil(abs(sweep) / 3) || 1, (q) => polar(V, a0 + sweep * q, r))
// A piece of an angle: a pie between two directions with a mark at its edge, one line or two. A right angle changes into a corner
// as it comes to 90°, so nothing jumps. Where a question waits for a guess, the corner would say that the angle is 90°: it stays round.
function pie(V, a0, sweep, r, color, fill, { lines = 1, alpha = 1, corner = true } = {}) {
  if (abs(sweep) < 0.05 || alpha <= 0) return
  const square = corner ? clamp(0, 1 - abs(abs(sweep) - 90) / 1.5, 1) : 0
  fade(alpha, () => {
    path([V, ...arcPoints(V, a0, sweep, r)], null, 1, { fill })
    for (let i = 0; i < lines; i++) {
      const edge = r - 4.5 * i,
        [u, w] = [a0, a0 + sweep].map((d) => polar([0, 0], d, edge * 0.78))
      fade(1 - square, () => path(arcPoints(V, a0, sweep, edge), color, 2.6))
      fade(square, () =>
        path(
          [
            [V[0] + u[0], V[1] + u[1]],
            [V[0] + u[0] + w[0], V[1] + u[1] + w[1]],
            [V[0] + w[0], V[1] + w[1]],
          ],
          color,
          2.6,
        ),
      )
    }
  })
}
// A small stroke across a radius, from the center a to its end b: the sign for two equal lengths. It stands outside the arcs and
// the letters at the center, and inside those at the other end.
function tick(a, b, alpha) {
  const [m, d] = [lerp(a, b, 0.62), heading(a, b) + 90]
  fade(alpha, () => line(polar(m, d, 6), polar(m, d, -6), ink, 2.2))
}
let ring = { O: [0, 0], R: 1 }
// A letter or a number beside a pie, on its bisector: as far out as it needs to be clear of the two sides. Its place is a smooth
// function of the angle, so it never hops.
function mark(string, color, V, a0, sweep, r, { slip = false, far = 16, alpha = 1, spare = false } = {}) {
  if (abs(sweep) < 0.05 || alpha <= 0) return
  const wide = slip ? 24 : string.length * 5.5 + 5,
    half = clamp(4, abs(sweep) / 2, 85),
    d = min(max(r + far, (wide + 5) / tan(rad(half))), r + far + 40),
    // where the angle is too narrow for the label at that distance, the label moves out beside it, a little more for a narrower angle
    fit = ease(2 * d * tan(rad(half)), 1.2 * wide, 2.6 * wide),
    [px, py] = polar(V, a0 + sweep / 2 - Math.sign(sweep) * (1 - fit) * (half + 22), d),
    // the labels of angles stay inside the circle: outside it are the letters and the name of a guess
    [dx, dy] = [px - ring.O[0], py - ring.O[1]],
    pull = min(1, (ring.R - 14) / (hypot(dx, dy) || 1)),
    [x, y] = [ring.O[0] + dx * pull, ring.O[1] + dy * pull]
  // a letter that has no free place is left out: the colors and the sentence name its angle
  if (!slip && !free(x, y, wide / 2, 9)) return
  fade(alpha, () =>
    slip ? tag(string, x, y, color, 'center', spare) : text(string, x, y, { size: 16, weight: 800, color }),
  )
}

// ── The scenes ──────────────────────────────────────────────────────────────
function scene(g) {
  if (g.s.free) return freeScene(g)
  const { v, s, pt, O, R, A, B, P, D, ar, pa, p, strong, waiting, num } = g,
    [hA, hB, hD] = [A, B, D].map((Q) => heading(P, Q)),
    reach = 0.34 * R,
    small = 0.27 * R,
    sweepP = wrap(hB - hA),
    // the angles of the two triangles are small letters when they are added and capitals when one is taken away
    [lx, ly] = pa.kind === 'outside' ? ['X', 'Y'] : ['x', 'y'],
    // a question that is about the center shows it from the start
    intro = ['short', 'thales', 'check'].includes(s.q) ? 1 : 0,
    keep = 1 - v.clear,
    // a piece that is taken away lies inside the one that it is taken from
    ry = pa.kind === 'outside' ? 0.7 * reach : reach,
    [sRide, sSide, sInside] = ['ride', 'side', 'inside'].map(strong),
    at = (w) => pt(v.A + p.dir * w),
    // the letters and numbers of the angles come last, with their white edge, so that no line lies over them
    labels = [],
    name = (...list) => labels.push(list)
  ghost(g)
  // the sides of the triangle in the question about it
  if (s.q === 'check' && !v.film && !s.saw)
    for (const [a, b, c, string] of [
      [P, A, B, '8'],
      [P, B, A, '15'],
      [A, B, P, '16'],
    ]) {
      const m = lerp(a, b, 0.5)
      tag(string, ...polar(m, heading(c, m), 22), ink)
    }
  // the angle in the middle, as a sector on the same arc
  fade(max(intro * (1 - v.diam), v.middle), () => {
    pie(O, v.A, ar.dir * ar.len, 0.46 * R, tMark, tint.teal)
    line(O, A, ink, 1.8)
    line(O, B, ink, 1.8)
  })
  // the arc that P looks at
  path(
    sample(ceil(ar.len / 3), (q) => pt(v.A + ar.dir * ar.len * q)),
    tMark,
    6,
  )
  // the copies that P leaves behind on its way: the same angle at other places
  const copy = (w, alpha) => {
    const V = at(w)
    pie(V, heading(V, A), wrap(heading(V, B) - heading(V, A)), 0.8 * reach, oMark, tint.orange, {
      alpha: 0.5 * alpha,
    })
    fade(0.3 * alpha, () => {
      line(V, polar(V, heading(V, A), 0.5 * R), ink, 1.5)
      line(V, polar(V, heading(V, B), 0.5 * R), ink, 1.5)
    })
  }
  const [e1, e2] = p.sp.ends
  v.copies.forEach((a, i) => copy(e1 + [0.2, 0.5, 0.8][i] * (e2 - e1), a * (v.pale.ride ?? 1) * keep))
  v.hcopies.forEach((a, i) => copy([240, 270][i], a))
  // the whole angle at P, until the diameter cuts it
  const whole = sRide * (1 - v.diam * keep)
  pie(P, hA, sweepP, reach, oMark, tint.orange, { alpha: whole, corner: !waiting })
  if (!waiting) name(num(ar.len / 2), orange, P, hA, sweepP, reach, { slip: true, far: 30, alpha: whole })
  // the base case: the center, the diameter, the triangle and its equal angles
  fade(v.center * keep, () => disc(O, 4.5, ink, '#fff', 1.5))
  fade(v.diam * keep, () => {
    line(P, lerp(P, D, v.diam), ink, 1.8, { dash: [7, 6] })
    if (v.diam > 0.97) disc(D, 4, ink, '#fff', 1.5)
  })
  // the names of the center and of the end of the diameter, before the letters of the angles, which give way to them
  fade(v.center * keep, () =>
    text('O', ...polar(O, openest([v.A, v.B, v.P, pa.D]), 17), { size: 16, weight: 800 }),
  )
  // D is a name of its own only where it does not stand on B or A
  const near = min(abs(wrap(pa.D - v.A)), abs(wrap(pa.D - v.B)))
  fade(v.diam * keep * ease(near, 6, 16), () => text('D', ...pt(pa.D, 1 + 24 / R), { size: 16, weight: 800 }))
  fade(v.triangle * keep * sSide, () => {
    path([O, P, A], null, 1, { fill: '#fa873b14' })
    line(O, lerp(O, A, v.triangle), ink, 2)
    tick(O, P, v.triangle)
    tick(O, A, v.triangle)
  })
  const [x, y] = [pa.x, pa.y],
    atA = wrap(heading(A, O) - heading(A, P)),
    atB = wrap(heading(B, O) - heading(B, P)),
    side = sSide * keep
  pie(P, hD, x * v.equal, reach, oMark, tint.orange, { alpha: side })
  pie(A, heading(A, P), atA * v.equal, small, oMark, tint.orange, { alpha: side })
  name(lx, orange, P, hD, x * v.equal, reach, { alpha: side * v.equal })
  name(lx, orange, A, heading(A, P), atA * v.equal, small, { alpha: side * v.equal })
  // two copies of the angle at P and at A move to the center and lie next to each other there, as the angle outside
  const lifted = v.slideX * (1 - v.twice) * keep
  if (lifted > 0) {
    pie(lerp(P, O, v.slideX), hD, x, reach, oMark, tint.orange, { alpha: lifted })
    // the copy from A turns half way round the middle of AO, on the side away from P
    const M = lerp(A, O, 0.5),
      u = [A[0] - M[0], M[1] - A[1]],
      toP = [P[0] - M[0], M[1] - P[1]],
      turn = 180 * v.turnX * (-u[1] * toP[0] + u[0] * toP[1] > 0 ? -1 : 1),
      apex = polar(M, heading(M, A) + turn, hypot(u[0], u[1]))
    pie(apex, heading(A, P) + turn, atA, reach, oMark, tint.orange, { alpha: lifted * v.slideX })
  }
  pie(O, pa.D, 2 * x, reach, oMark, tint.orange, { alpha: v.twice * side })
  name(`2${lx}`, orange, O, pa.D, 2 * x, reach, { alpha: v.twice * side })
  // the second triangle with its pair of equal angles, and the angle that they make in the middle
  const b = sInside * keep
  fade(v.triangleB * b, () => {
    path([O, P, B], null, 1, { fill: '#7757fa12' })
    line(O, lerp(O, B, v.triangleB), ink, 2)
    tick(O, B, v.triangleB)
  })
  pie(P, hD, y * v.equalB, ry, vMark, tint.violet, { lines: 2, alpha: b })
  pie(B, heading(B, P), atB * v.equalB, small, vMark, tint.violet, { lines: 2, alpha: b })
  name(ly, violet, P, hD, y * v.equalB, ry, { alpha: b * v.equalB })
  name(ly, violet, B, heading(B, P), atB * v.equalB, small, { alpha: b * v.equalB })
  pie(O, pa.D, 2 * y * v.twiceB, ry, vMark, tint.violet, { lines: 2, alpha: b })
  name(`2${ly}`, violet, O, pa.D, 2 * y * v.twiceB, ry, { alpha: b * v.twiceB })
  // the sums: the whole angle at P and the whole angle at O, with their arcs outside the letters of the parts
  const sum = max(v.sum, v.sumO) * keep
  if (sum > 0) {
    path(arcPoints(P, hA, sweepP, reach + 26), ink, 2.2)
    path(arcPoints(O, v.A, ar.dir * ar.len, reach + 26), tMark, 3)
  }
  // the chords from P and the radius to it
  line(P, A, ink, 2.4)
  line(P, B, ink, 2.4)
  fade(v.center * keep, () => line(O, P, ink, 1.8))
  // (the numbers of the sums are first: where a letter would lie on them, the letter is left out)
  if (sum > 0 && !waiting)
    labels.unshift(
      [num(ar.len / 2), ink, P, hA, sweepP, reach + 26, { slip: true, far: 24, alpha: sum }],
      [num(ar.len), teal, O, v.A, ar.dir * ar.len, reach + 26, { slip: true, far: 24, alpha: sum }],
    )
  for (const list of labels) mark(...list)
}

// The place on the paper of a point of the unit circle, if there is one
const spot = ({ O, R }, Q) => Q && [O[0] + Q[0] * R, O[1] - Q[1] * R]

// P off the circle: the angle that it sees, and the angle that a point of the circle on the same side would see. The line from A
// through P goes on to Q on the circle, and the angle at B between P and Q is the difference of the two.
function freeScene(g) {
  const { v, pt, O, R, A, B, P } = g,
    l = leave(v),
    Q = spot(g, l.Q),
    [V, W] = l.from === 'B' ? [B, A] : [A, B],
    reach = 0.34 * R,
    sweep = wrap(heading(P, B) - heading(P, A))
  path(
    sample(ceil(l.arc.len / 3), (q) => pt(v.A + l.arc.dir * l.arc.len * q)),
    tMark,
    6,
  )
  if (Q && l.inside) {
    const far = hypot(Q[0] - V[0], Q[1] - V[1]) > hypot(P[0] - V[0], P[1] - V[1]) ? Q : P
    line(V, far, ink, 1.8, { dash: [7, 6] })
    line(Q, W, ink, 1.8)
    pie(Q, heading(Q, V), wrap(heading(Q, W) - heading(Q, V)), 0.8 * reach, tMark, tint.teal)
    pie(W, heading(W, P), wrap(heading(W, Q) - heading(W, P)), 0.16 * R, vMark, tint.violet, { lines: 2 })
    disc(Q, 4.5, ink, '#fff', 1.5)
  }
  pie(P, heading(P, A), sweep, reach, oMark, tint.orange)
  line(P, A, ink, 2.4)
  line(P, B, ink, 2.4)
  mark(`${shown(l.angle, 1)}°`, orange, P, heading(P, A), sweep, reach, { slip: true, far: 30 })
  if (Q && l.inside) {
    mark(`${shown(l.ref, 2)}°`, teal, Q, heading(Q, V), wrap(heading(Q, W) - heading(Q, V)), 0.8 * reach, {
      slip: true,
      far: 30,
      spare: true,
    })
    mark(
      `${shown(abs(l.angle - l.ref), 1)}°`,
      violet,
      W,
      heading(W, P),
      wrap(heading(W, Q) - heading(W, P)),
      0.16 * R,
      { slip: true, far: 34, spare: true },
    )
    text('Q', ...polar(Q, heading(O, Q), 20), { size: 16, weight: 800 })
  }
}

// The gray mark of a chosen answer: two dashed rays and an arc, with a name, drawn under everything else. A mark `far` away stands
// where the first pale copy of the angle is that P leaves behind on its ride, so the two can be compared. That place is far from
// the places that the proof uses, so the mark does not lie under the angles of the base case.
function ghost(g) {
  const { v, s, ghost: gs, pt, A, B, P, p, R } = g
  if (!gs) return
  const alpha = (v.film ? ease(s.t, 0, 1.2) : 1) * (1 - 0.65 * v.after),
    [e1, e2] = p.sp.ends,
    at = (q) => pt(v.A + p.dir * (e1 + q * (e2 - e1))),
    places = {
      here: [[P, gs.open]],
      far: [[at(0.2), gs.open]],
      both: gs.open?.map?.((o, i) => [at([0.2, 0.8][i]), o]),
    }[gs.at]
  fade(alpha, () => {
    // its name stands in the corner, like the key of a map
    tag(
      `Your guess: ${gs.label}`,
      narrow() ? 8 : 12,
      narrow() ? margins.top - 6 : g.O[1] + R - 8,
      gray,
      'left',
    )
    places?.forEach(([V, open]) => {
      const [a, b] = [A, B].map((Q) => heading(V, Q)),
        mid = a + wrap(b - a) / 2
      for (const way of [-1, 1])
        line(V, polar(V, mid + (way * open) / 2, 0.55 * R), gray, 2, { dash: [3, 6] })
      path(arcPoints(V, mid - open / 2, open, 0.3 * R), gray, 2.4, { dash: [2, 5] })
    })
  })
}

// The direction in the middle of the largest gap between some directions: where a letter next to their meeting point is clear
function openest(list) {
  const a = list.map((d) => ((d % 360) + 360) % 360).sort((x, y) => x - y)
  let best = [0, 0]
  a.forEach((x, i) => {
    const next = i + 1 < a.length ? a[i + 1] : a[0] + 360
    if (next - x > best[0]) best = [next - x, x + (next - x) / 2]
  })
  return best[1]
}

function letters(g) {
  const { v, pt, R } = g,
    // off the circle, the third line of the picture goes to Q, if the lines from A and from B meet the circle again
    Q = g.s.free && v.dist !== 1 ? spot(g, leave(v).Q) : null
  for (const [name, d] of [
    ['A', v.A],
    ['B', v.B],
    ['P', v.P],
  ]) {
    // off the circle, P stands where its lines leave the most room
    const [x, y] =
      name === 'P' && g.s.free
        ? polar(g.P, openest([heading(g.P, g.A), heading(g.P, g.B), ...(Q ? [heading(g.P, Q)] : [])]), 26)
        : pt(d, 1 + 26 / R)
    text(name, x, y, { size: 17, weight: 800 })
  }
  // The first thing to drag says so, beside its letter, until a hand has moved something.
  if (!g.s.hinted && !v.film && !g.s.t) {
    const [x, y] = pt(v.P, 1 + 26 / R),
      along = v.P + (Math.cos(rad(v.P)) > 0 ? 1 : -1) * -90,
      beside = polar([x, y], along, 54)
    tag('Drag P', ...beside, orange, 'center')
  }
}
