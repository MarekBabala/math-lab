// Circle, the tab Angles in a circle, the numbers without a browser. Two points A and B on a circle and a third point P that
// looks at them. P looks at the arc AB that it does not stand on, and the angle APB is half of that arc, wherever P is. The proof
// has one base case: when one side of the angle is a diameter, two radii make an isosceles triangle, and the angle outside at the
// center is twice the angle at the edge. A diameter through P cuts every other angle into two such pieces, which are added when
// the center is inside the angle and taken away when it is outside. All positions are degrees around the circle. The film is a
// pure function of the time, so a picture can be stopped, dragged and drawn again at any moment.
import { ease } from './paper.js'

const { abs, min, max, round, floor, PI, asin, acos, atan2, sqrt, sin, cos, hypot, sign } = Math

export const mod = (d) => ((d % 360) + 360) % 360,
  wrap = (d) => mod(d + 180) - 180,
  clamp = (low, x, high) => max(low, min(high, x))
// No two of the points come closer than this, so that no angle is flat or missing and no letter covers another.
export const gap = 8
// The arc is at least this long, and the other arc has room for P.
export const least = 2 * gap,
  most = 360 - 2 * gap

// ── The arc that P looks at ─────────────────────────────────────────────────
// From A to B, the way that does not pass P: its length in degrees, and the direction that it runs (1 counter-clockwise).
export function arc({ A, B, P }) {
  const ccw = mod(B - A)
  return mod(P - A) < ccw ? { len: 360 - ccw, dir: -1 } : { len: ccw, dir: 1 }
}
// The angle APB: half of the arc, so a diameter makes 90° and the other arc makes 180° minus it
export const edge = (s) => arc(s).len / 2
// The diameter through P ends in D. The angles between it and the chords PA and PB, in degrees, are halves of the arcs DA and
// DB, positive when the point lies counter-clockwise from D. The center is inside the angle APB when A and B are on different
// sides of the diameter, on a side of it when A or B is D, and outside when they are on the same side.
export function parts({ A, B, P }) {
  const D = P + 180,
    [x, y] = [A, B].map((Q) => wrap(Q - D) / 2)
  return { D, x, y, kind: abs(x) < 1e-7 || abs(y) < 1e-7 ? 'side' : x * y < 0 ? 'inside' : 'outside' }
}

// ── Where the points stand ──────────────────────────────────────────────────
// A moves to `deg`, B to `deg`, P to `deg`: whole degrees, at least `gap` away from the others. A hand that comes into the zone of
// another point is held at its edge, and goes over to the other edge when it has passed the middle. A hand that drags A or B
// snaps to a diameter; the keys do not, because they could never leave it.
export function put(s, who, deg, snap = true) {
  const at = { A: s.A, B: s.B, P: s.P },
    mate = { A: 'B', B: 'A' }[who],
    others = ['A', 'B', 'P'].filter((k) => k !== who)
  let d = round(deg),
    held = false
  if (snap && mate && abs(wrap(d - at[mate] - 180)) <= 3) d = at[mate] + 180
  for (let i = 0; i < 2; i++)
    for (const k of others) {
      const off = wrap(d - at[k])
      if (abs(off) < gap) [d, held] = [at[k] + (off < 0 ? -gap : gap), true]
    }
  d = mod(d)
  // `held` says that the point has been kept away from another one, so that the page can say why
  return others.every((k) => abs(wrap(d - at[k])) >= gap - 1e-9) ? { [who]: d, held } : { held: true }
}
// The arc that P looks at is set to `len`: B moves, and P is pushed along if the arc would come to it.
export function setArc(s, len) {
  const { dir } = arc(s),
    L = clamp(least, len, most),
    w = clamp(L + gap, mod(dir * (s.P - s.A)), 360 - gap)
  return { B: mod(s.A + dir * L), P: mod(s.A + dir * w) }
}

// ── The film ────────────────────────────────────────────────────────────────
// Five scenes, and One step stops at the end of each: P rides along its arc and the angle stays the same, the base case with a
// diameter, the center inside the angle, the center outside, and A and B on a diameter. The scene with the center outside needs
// room on the arc, so it is left out where there is none. The picture of the question dissolves into the first scene.
const lengths = { ride: 8.4, side: 9.2, inside: 8.8, outside: 8.4, half: 9.6 },
  all = Object.keys(lengths),
  kinds = { short: ['ride', 'side', 'inside'], check: ['ride', 'half'] }
export const opening = 0.6
// The places where P can stand are measured from A, in the direction of the arc, between the arc and A itself again: from
// len + gap to 360 − gap. Here are the places of the scenes (S: the diameter ends in B, I: inside, O: outside) and the two ends
// of the ride.
export function spots({ len }) {
  const [lo, hi] = [len + gap, 360 - gap],
    u = (v) => 2 * floor(clamp(gap, v, hi - len) / 2),
    room = hi - len - 180,
    Y = floor(min(14, room / 2))
  return {
    ends: [lo + 0.06 * (hi - lo), lo + 0.94 * (hi - lo)],
    S: len <= 180 - gap ? len + 180 : (lo + hi) / 2,
    I: len + u(180 - 0.4 * len),
    O: Y >= 4 ? len + 180 + 2 * Y : null,
    top: 270,
  }
}
const route = {
  ride: (sp) => [
    ['ride1', sp.ends[0]],
    ['ride2', sp.ends[1]],
  ],
  side: (sp) => [['toS', sp.S]],
  inside: (sp) => [['toI', sp.I]],
  outside: (sp) => [['toO', sp.O]],
  half: (sp) => [
    ['toT', sp.top],
    ['hr1', 225],
    ['hr2', 315],
  ],
}
export function plan(s) {
  const { len, dir } = arc(s),
    sp = spots({ len }),
    w0 = mod(dir * (s.P - s.A)),
    // a film that a hand has taken over says which scenes it had, and where the two legs of its ride meet
    [pinned, pin, pinBig] = (s.go ?? '').split(';'),
    ids =
      pinned === ''
        ? all.filter((id) => id !== 'outside' || sp.O !== null)
        : (kinds[pinned] ?? pinned.split(',')),
    start = {},
    stops = []
  let at = opening
  for (const id of ids) {
    start[id] = at
    stops.push((at = +(at + lengths[id]).toFixed(2)))
  }
  // P's legs one after the other, each one a share of the way from the place before to the next: [name, where it ends]
  const legs = ids.flatMap((id) => route[id](sp))
  // the two legs of the ride take their time from their lengths, so that P never moves faster than in a calm film
  const [d1, d2] = [abs(sp.ends[0] - w0), abs(sp.ends[1] - sp.ends[0])],
    cut = pin === undefined ? 0.03 + (0.85 * d1) / (d1 + d2) : +pin,
    ride = [
      [0.03, cut],
      [cut + 0.05, 0.93],
    ]
  return {
    ids,
    start,
    stops,
    end: at,
    len,
    dir,
    sp,
    w0,
    legs,
    ride,
    cut,
    big: pinBig === undefined ? len > 180 : pinBig === '1',
  }
}
export const sceneAt = (p, t) =>
  p.ids[min(p.ids.length - 1, p.stops.filter((stop) => stop < t - 1e-9).length)]
// Everything the picture needs at the film time t, each a number from 0 to 1 that says how far it has come.
export function frame(p, t) {
  const at = (id, from, to) =>
      id in p.start ? ease(t, p.start[id] + from * lengths[id], p.start[id] + to * lengths[id]) : 0,
    // a turn at 180° or less moves P first and then B, and a larger one moves B out of the way first
    [s1, s2] = p.big
      ? [
          [0, 0.4],
          [0.42, 0.62],
        ]
      : [
          [0.22, 0.62],
          [0, 0.2],
        ]
  return {
    // what a scene has shown grows pale when the next one starts
    pale: Object.fromEntries(p.ids.map((id, i) => [id, 1 - 0.4 * at(p.ids[i + 1], 0, 0.15)])),
    // the first scene is over
    after: p.ids[1] ? at(p.ids[1], 0, 0.15) : 0,
    // P's legs
    ride1: at('ride', ...p.ride[0]),
    ride2: at('ride', ...p.ride[1]),
    toS: at('side', 0, 0.26),
    toI: at('inside', 0, 0.3),
    toO: at('outside', 0, 0.5),
    toT: at('half', ...s2),
    hr1: at('half', 0.74, 0.82),
    hr2: at('half', 0.84, 1),
    // B slides to the other end of the diameter through A
    slide: at('half', ...s1),
    // the pale copies of the angle that P leaves behind on its way along the arc, as the point comes to their places
    copies: [0.2, 0.5, 0.8].map((q) => ease(at('ride', ...p.ride[1]), q, q + 0.07)),
    hcopies: [ease(at('half', 0.84, 1), 0.02, 0.1), ease(at('half', 0.84, 1), 0.5, 0.58)],
    // the base case: the center and the radii, the diameter, the triangle, the equal angles, and the two copies that move to the
    // center, one slides along the diameter and the other turns half way round
    center: at('side', 0.08, 0.2),
    diam: at('side', 0.2, 0.3),
    triangle: at('side', 0.3, 0.42),
    equal: at('side', 0.42, 0.56),
    slideX: at('side', 0.6, 0.74),
    turnX: at('side', 0.74, 0.9),
    twice: at('side', 0.9, 0.98),
    // the second triangle and its pair of angles, and the angle in the middle that they make
    triangleB: at('inside', 0.3, 0.42),
    equalB: at('inside', 0.42, 0.54),
    twiceB: at('inside', 0.56, 0.7),
    sum: at('inside', 0.74, 0.9),
    // taken away
    away: at('outside', 0.52, 0.66),
    sumO: at('outside', 0.7, 0.84),
    // everything of the proof makes room for the angle in the middle, which is the whole of A and B on a diameter
    clear: at('half', 0, 0.12),
    middle: at('half', 0.02, 0.14),
    right: at('half', 0.66, 0.76),
  }
}
// Where P and B stand at the film time t, in degrees: from A, in the direction of the arc, a sum of eased legs
export function place(s, p, t) {
  const f = frame(p, t)
  let [w, from] = [p.w0, p.w0]
  for (const [name, to = from] of p.legs) {
    w += (to - from) * f[name]
    from = to
  }
  return { P: mod(s.A + p.dir * w), B: mod(s.A + p.dir * (p.len + (180 - p.len) * f.slide)) }
}
// What the paper shows: at rest the frame of `saw`, in a film that frame dissolves into the frame of the film time.
export function look(s, p = plan(s)) {
  const home = frame(p, min(s.saw, p.end)),
    scene = s.saw ? sceneAt(p, s.saw) : p.ids[0]
  const dist = s.free ? s.dist : 1
  if (!s.t) return { ...home, A: s.A, B: s.B, P: s.P, dist, p, film: false, rest: 1, scene }
  const w = ease(s.t, 0, opening),
    to = frame(p, s.t),
    mix = (a, b) =>
      Array.isArray(b)
        ? b.map((v, i) => mix(a[i], v))
        : typeof b === 'object'
          ? Object.fromEntries(Object.entries(b).map(([k, v]) => [k, mix(a[k] ?? 1, v)]))
          : a + (b - a) * w,
    mixed = Object.fromEntries(Object.entries(to).map(([k, v]) => [k, mix(home[k], v)]))
  return { ...mixed, A: s.A, ...place(s, p, s.t), dist, p, film: true, rest: 1 - w, scene: sceneAt(p, s.t) }
}
// What a hand takes over from the film: the moment where the picture rests, and the places of B and P at that moment. The scenes
// are kept as they are, because the places of the points change which scenes there can be.
export function adopt(s, p = plan(s)) {
  const v = look(s, p)
  return {
    saw: +s.t.toFixed(2),
    B: +v.B.toFixed(9),
    P: +v.P.toFixed(9),
    go: `${p.ids.join()};${p.cut};${+p.big}`,
  }
}

// ── Leaving the circle ──────────────────────────────────────────────────────
// P can leave the circle: `dist` is its distance from the center in radii. Then the angle APB is measured from the points. The
// circle gives the angle that a point of the circle on the same side of AB sees: half of the arc on the other side. Extend AP to
// Q on the circle: from inside, APB is the outside angle of the triangle PQB, so it is AQB + PBQ, which is more than AQB. From
// outside, AQB is the outside angle of the triangle QPB, so it is APB + QBP, which is less than APB.
const unit = (d, r = 1) => [r * cos((d * PI) / 180), r * sin((d * PI) / 180)],
  cross = ([a, b], [c, d]) => a * d - b * c,
  minus = ([a, b], [c, d]) => [a - c, b - d]
export function angleAt(P, A, B) {
  const [u, v] = [minus(A, P), minus(B, P)]
  return (abs(atan2(cross(u, v), u[0] * v[0] + u[1] * v[1])) * 180) / PI
}
export function leave(s) {
  const [A, B, P] = [unit(s.A), unit(s.B), unit(s.P, s.dist)],
    ccw = mod(s.B - s.A),
    chord = minus(B, A),
    // the arc of the circle on the side of P, and the other one, which is the one that the circle looks at
    onSide =
      sign(cross(chord, minus(unit(s.A + ccw / 2), A))) === sign(cross(chord, minus(P, A))) ? ccw : 360 - ccw,
    // The line from A (or from B) through P goes on into the circle and meets it in Q. For a few places outside the circle that
    // is true for neither of them: then there is no Q, and the numbers are all that the picture shows.
    through = (V) => {
      const d = minus(P, V),
        k = (-2 * (V[0] * d[0] + V[1] * d[1])) / (d[0] ** 2 + d[1] ** 2)
      return k > 1e-9 ? { Q: [V[0] + k * d[0], V[1] + k * d[1]] } : null
    },
    [fromA, fromB] = [through(A), through(B)],
    found = fromA
      ? { ...fromA, from: 'A', other: 'B' }
      : fromB
        ? { ...fromB, from: 'B', other: 'A' }
        : { Q: null }
  return {
    ref: (360 - onSide) / 2,
    arc: onSide === ccw ? { len: 360 - ccw, dir: -1 } : { len: ccw, dir: 1 },
    angle: angleAt(P, A, B),
    inside: sign(1 - s.dist),
    ...found,
  }
}
// A hand holds P at (x, y), in radii. It is drawn to the circle when it is close, and keeps away from A and B.
export function freeAt(s, x, y) {
  let [px, py] = [x, y]
  for (const Q of [unit(s.A), unit(s.B)]) {
    const [dx, dy] = [px - Q[0], py - Q[1]],
      far = hypot(dx, dy)
    if (far < 0.14)
      [px, py] = far ? [Q[0] + (dx / far) * 0.14, Q[1] + (dy / far) * 0.14] : [Q[0] * 1.14, Q[1] * 1.14]
  }
  const r = clamp(0.3, hypot(px, py), 1.55)
  return { P: mod((atan2(py, px) * 180) / PI), dist: abs(r - 1) < 0.04 ? 1 : +r.toFixed(3) }
}

// ── Numbers for people ──────────────────────────────────────────────────────
// Degrees with up to two decimals, and whether they are exact: a number with more digits is only close.
export const shown = (v, digits = 2) => +v.toFixed(digits)
export const exactly = (v, digits = 2) => abs(v - shown(v, digits)) < 1e-9
// Whole degrees while things move, and otherwise two decimals where the number has them and one where it is only close
export const digitsOf = (v, moving = false) => (moving ? 0 : exactly(v, 2) ? 2 : 1)
export const degrees = (v, moving = false) => `${shown(v, digitsOf(v, moving))}°`

// ── The triangle with the sides 8, 15 and 16 ────────────────────────────────
// The circle through its three corners has the radius R = abc ÷ 4·area = 8.0767, not 8. The arc AB that P looks at is
// 2·acos(33/240) ≈ 164.19°, so the angle at P is ≈ 82.1°. A is at the left of the bottom and B at the right.
export function triangle(a = 8, b = 15, c = 16) {
  const C = acos((a * a + b * b - c * c) / (2 * a * b)) * (180 / PI),
    R =
      (a * b * c) /
      (4 * sqrt(((a + b + c) / 2) * ((a + b - c) / 2) * ((a - b + c) / 2) * ((-a + b + c) / 2))),
    // the arcs of the sides, from the angles at the other two corners
    [arcA, arcB] = [a, b].map((side) => 2 * asin(side / (2 * R)) * (180 / PI))
  return { R, angle: C, A: 270 - C, B: 270 + C, P: 270 + C + arcB, arcs: [arcA, arcB, 2 * C] }
}

// ── Questions ───────────────────────────────────────────────────────────────
// Guesses with answers to choose from: [answer, why, true if right, what it stands for]. The last is the gray mark that the
// answer leaves in the picture: the angle at P that it would make (`open`, in degrees) and where (`at`: here, or the far end of
// the ride), or a list of such angles. Every wrong answer is a typical mistake, and the numbers in the reasons can be checked.
const here = (open) => ({ at: 'here', open }),
  far = (open) => ({ at: 'far', open })
export const guesses = [
  {
    key: 'stay',
    go: '',
    A: 220,
    B: 320,
    P: 70,
    says: 'A and B stay. P slides along the long arc. What does the angle at P do?',
    chips: [
      [
        'grows',
        'P looks at the same arc AB (100°) from every place on it. So the angle is 50° each time.',
        false,
        far(75),
      ],
      [
        'shrinks',
        'Farther away looks smaller, but the arc AB is still 100°. So it is 50° on the whole arc.',
        false,
        far(30),
      ],
      [
        'stays the same',
        'Yes: the angle is half of the arc AB, which is 100°. So it is 50° at every place of P.',
        true,
        far(50),
      ],
      [
        'is 90°',
        '90° is for a diameter (arc 180°). Here the arc AB is 100°, so the angle is 50°.',
        false,
        here(90),
      ],
    ],
  },
  {
    key: 'short',
    go: 'short',
    A: 220,
    B: 320,
    P: 250,
    says: 'A and B cut off an arc of 100°. Now P stands on that short arc. What is the angle at P?',
    chips: [
      [
        '50°',
        '50° is from the long arc. From the short arc, P looks at 260°, and half of that is 130°.',
        false,
        here(50),
      ],
      [
        '100°',
        '100° is the arc between A and B. P looks at the other arc, 260°, and the angle is 130°.',
        false,
        here(100),
      ],
      [
        '130°',
        'Yes: P looks at the arc of 260°, and half of that is 130°. Check: 50° + 130° = 180°.',
        true,
        here(130),
      ],
      [
        '230°',
        '260° ÷ 2 = 130°. An angle of 230° would be wider than a straight line, which is 180°.',
        false,
        here(230),
      ],
    ],
  },
  {
    key: 'thales',
    go: 'ride',
    A: 210,
    B: 30,
    P: 100,
    says: 'AB is a diameter. P is somewhere else on the circle. How large is the angle at P?',
    chips: [
      [
        '45°',
        '45° is half of 90°. The arc AB is a half circle, 180°, and half of 180° is 90°.',
        false,
        here(45),
      ],
      [
        '90°',
        'Yes: a diameter cuts off 180°, and half of that, 90°, is the angle at every P.',
        true,
        here(90),
      ],
      [
        '180°',
        '180° is the arc AB, the angle in the middle. At the edge, the angle is half of it: 90°.',
        false,
        here(180),
      ],
      [
        'depends on P',
        'The arc AB is 180° wherever P is, so the angle is 90° wherever P is.',
        false,
        { at: 'both', open: [60, 120] },
      ],
    ],
  },
  {
    key: 'check',
    go: 'check',
    says: 'A triangle has the sides 8, 15 and 16. How large is its angle opposite the side 16?',
    chips: [
      [
        '68.2°',
        '68.2° is the angle opposite the side 15. The side 16 gives cos C = 33 ÷ 240: C ≈ 82.1°.',
        false,
        here(68.2),
      ],
      [
        '82.1°',
        'Yes: cos C = 33 ÷ 240 = 0.1375, so C ≈ 82.1°. Its circle has R ≈ 8.0767, not 8.',
        true,
        here(82.1),
      ],
      [
        '90°',
        'A right angle needs R = 8, with 16 as the diameter. Its circle has R ≈ 8.0767: C ≈ 82.1°.',
        false,
        here(90),
      ],
      [
        '97.9°',
        '97.9° is 180° − C, the other two angles together. C is under 90°: 8² + 15² > 16².',
        false,
        here(97.9),
      ],
    ],
  },
]
