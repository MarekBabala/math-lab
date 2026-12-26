// Trigonometry, the tab Slope of sine, the numbers without a browser. A point P goes round the unit circle and is pushed a little
// along it. The step is a chord, and it stands exactly at a right angle to the radius through its middle, so the small triangle
// of the step is the big triangle of that radius, turned by a quarter turn and shrunk by the length of the chord. That makes
// (sin(θ + h) − sin θ) ÷ h = cos(θ + h/2) · sin(h/2) ÷ (h/2). The films are pure functions of the time, so that a picture can
// be stopped, dragged and drawn again at any moment.
import { ease } from './paper.js'
import { once } from './circle.mjs'

const { sin, cos, PI, min, abs } = Math

// ── The push ────────────────────────────────────────────────────────────────
// One unit of h is this many radians: 1 for radians, π/180 for degrees. The arc of a push is a = k·h.
export const unitK = (unit) => (unit === 'deg' ? PI / 180 : 1)
export const sinc = (u) => (u ? sin(u) / u : 1)
// The chord of the push by the arc a, from the angle θ. It has the length 2 sin(a/2) and points in the direction of the angle
// m + 90°, where m = θ + a/2 is the angle of the radius through its middle. So its legs are c · cos m up and c · sin m to the left.
export function chord(theta, a) {
  const [c, m] = [2 * sin(a / 2), theta + a / 2]
  return { c, m, rise: c * cos(m), left: c * sin(m) }
}
// The big triangle O, F, M of the radius through M (F is the foot of M on the x-axis), moved by the share p of the way onto the small
// triangle of the step: turned by p quarter turns, scaled from 1 to the length of the chord, and moved from O to P. At p = 1 its
// corners are P, the point above P at the height of Q, and Q itself.
export function landing(theta, a, p) {
  const { c, m } = chord(theta, a),
    [scale, turn] = [1 + (c - 1) * p, (PI / 2) * p]
  return [
    [0, 0],
    [cos(m), 0],
    [cos(m), sin(m)],
  ].map(([x, y]) => [
    cos(theta) * p + scale * (x * cos(turn) - y * sin(turn)),
    sin(theta) * p + scale * (x * sin(turn) + y * cos(turn)),
  ])
}
// The slope that the push shows, of sin (rise ÷ h) or of cos (the change of x ÷ h). It is never the difference of two nearly equal
// numbers: the chord is cut in two factors, and the last one is the squeeze of the Unit circle.
export function slope(theta, h, k, of = 'sin') {
  const m = theta + (k * h) / 2
  return k * sinc((k * h) / 2) * (of === 'cos' ? -sin(m) : cos(m))
}
// What the slope heads for when h goes to 0
export const goal = (theta, k, of = 'sin') => k * (of === 'cos' ? -sin(theta) : cos(theta))
// How the page writes it, and its first factor (the angle is θ or, for the factor, θ + h/2): cos θ for the height and −sin θ for
// the sideways place. In degrees π/180 comes before the sine or cosine and after the minus sign.
export const writes = (of, unit, angle = 'θ') =>
  `${of === 'cos' ? '−' : ''}${unit === 'deg' ? 'π/180 · ' : ''}${of === 'cos' ? 'sin' : 'cos'}${angle === 'θ' ? ' θ' : `(${angle})`}`

// ── The film ────────────────────────────────────────────────────────────────
// Six scenes, and One step stops at the end of each: P is pushed, the step is a chord at a right angle to a radius, the big
// triangle turns onto the small one, h shrinks and the slope settles, the same in letters, and the waves. A question about a
// number stops before the waves, so that the picture of its end still has the number line for a late guess.
const lengths = { push: 3, straight: 3.6, turn: 5.6, shrink: 5.8, exact: 5.2, wave: 8.6 },
  ids = Object.keys(lengths),
  kinds = { '': ids, cos: ids.slice(0, 5), wave: ['wave'] }
// The picture of the question dissolves into the first scene in this time.
export const opening = 0.6
export function plan(go = '') {
  const list = kinds[go] ?? ids,
    start = {},
    stops = []
  let at = opening
  for (const id of list) {
    start[id] = at
    stops.push((at = +(at + lengths[id]).toFixed(2)))
  }
  return { ids: list, start, stops, end: at }
}
export const sceneAt = (p, t) => p.stops.filter((stop) => stop < t - 1e-9).length
// Everything the picture needs at the film time t, each a number from 0 to 1 that says how far it has come. (The push from P to Q
// is not one of them: it is always on the paper, so that h has a picture before the film and the film starts from it.)
export function frame(p, t) {
  const at = (id, from, to) =>
      id in p.start ? ease(t, p.start[id] + from * lengths[id], p.start[id] + to * lengths[id]) : 0,
    last = p.ids.at(-1),
    // What a scene has shown grows pale when the next one starts, and comes back at the very end of a film that stays.
    pale = Object.fromEntries(
      p.ids.map((id, i) => [
        id,
        1 - 0.6 * at(p.ids[i + 1], 0, 0.12) * (1 - (last === 'wave' ? 0 : at(last, 0.85, 1))),
      ]),
    )
  return {
    pale,
    rise: at('push', 0.45, 0.85),
    chord: at('straight', 0.05, 0.22),
    mid: at('straight', 0.25, 0.45),
    square: at('straight', 0.5, 0.68),
    small: at('turn', 0, 0.1),
    big: at('turn', 0.08, 0.2),
    turn: at('turn', 0.3, 0.78),
    // the circle glides aside to make room for the glass and the card
    room: at('shrink', 0, 0.12),
    glide: at('shrink', 0.14, 0.9),
    first: at('exact', 0.08, 0.3),
    second: at('exact', 0.5, 0.72),
    waves: at('wave', 0, 0.14),
    run: at('wave', 0.14, 0.86),
    back: at('wave', 0.9, 1),
  }
}
// The film starts from the step that people have set, unless that is already too small to be seen.
export const big = (unit) => (unit === 'deg' ? 30 : 0.5),
  closest = (unit) => (unit === 'deg' ? 0.1 : 0.001),
  from = (s) => (s.h * unitK(s.unit) >= 0.25 ? s.h : big(s.unit))
// h falls on a scale of powers of ten. It has two digits, so that it is a number to read and the drawing moves less than a pixel
// from one value to the next.
export const stepAt = (s, glide) => +(from(s) * (closest(s.unit) / from(s)) ** glide).toPrecision(2)
// What the paper shows: at rest the frame of `seen`, in a film that frame dissolves into the frame of the film time.
export function look(s, p) {
  const home = frame(p, min(s.seen, p.end)),
    scene = s.seen ? p.ids[min(p.ids.length - 1, sceneAt(p, s.seen))] : ''
  if (!s.t) return { ...home, theta: s.theta, p, h: s.h, film: false, rest: 1, scene }
  const w = ease(s.t, 0, opening),
    to = frame(p, s.t),
    mixed = Object.fromEntries(
      Object.entries(to).map(([k, v]) => [
        k,
        k === 'pale' ? mixPale(home.pale, v, w) : home[k] + (v - home[k]) * w,
      ]),
    )
  return {
    ...mixed,
    ...angles(s, p, mixed, w),
    p,
    // a step is a power of ten, so it goes from one to the other on that scale too
    h: +(s.h * (stepAt(s, to.glide) / s.h) ** w).toPrecision(2),
    film: true,
    rest: 1 - w,
    scene: p.ids[min(p.ids.length - 1, sceneAt(p, s.t))],
  }
}
const mixPale = (a, b, w) =>
  Object.fromEntries(Object.entries(b).map(([id, v]) => [id, (a[id] ?? 1) + (v - (a[id] ?? 1)) * w]))
// The angle of P in a film. Only the wave scene moves it: P turns to the start of the wave by the shorter way, runs once round from there
// and goes on to where it was. Its angle is always from 0 to 2π, so that the page never says 7π/3 for π/3.
function angles(s, p, v, w) {
  const x0 = once(s.theta),
    moving = p.ids.includes('wave') && (v.waves || v.run || v.back),
    film = !moving
      ? s.theta
      : v.back
        ? x0 * v.back
        : v.run
          ? 2 * PI * v.run
          : x0 + ((x0 > PI ? 2 * PI : 0) - x0) * v.waves
  return { theta: s.theta + (film - s.theta) * w }
}
// What a hand takes over from the film: the moment where the picture rests, and the step and the angle that the film has come to.
export const adopt = (s, p) => {
  const v = look(s, p),
    near = s.theta + ((((v.theta - s.theta) % (2 * PI)) + 3 * PI) % (2 * PI)) - PI
  // an angle that the film has not moved stays as it is, also when it has a name such as π/2
  return {
    seen: +s.t.toFixed(2),
    h: v.h,
    theta: abs(near - s.theta) < 1e-9 ? s.theta : +near.toPrecision(12),
  }
}

// ── Questions ───────────────────────────────────────────────────────────────
// Guesses with answers to choose from: [answer, why, true if right, what it stands for]. The last is a place on the number line
// of the slope, in the unit of the question (a slope per radian or per degree), or for the question about places an angle. Every
// wrong answer is a typical mistake. The numbers in the reasons can be checked: 0.001 is the h at which every film ends.
export const guesses = [
  {
    key: 'top',
    go: '',
    theta: PI / 2,
    says: 'P goes round counter-clockwise, one radian every second. At the very top, how fast does its height change?',
    chips: [
      [
        '1',
        '1 is the speed along the circle. At the top P moves sideways: for h = 0.001, rise ÷ h ≈ −0.0005.',
        false,
        1,
      ],
      [
        '0',
        'Yes: the step is almost level at the top. For h = 0.001, rise ÷ h ≈ −0.0005, and it heads for 0.',
        true,
        0,
      ],
      [
        '−1',
        '−1 is the slope on the left, at θ = π, where P falls. At the top, rise ÷ h ≈ −0.0005 for h = 0.001.',
        false,
        -1,
      ],
      [
        'π/2',
        'π/2 ≈ 1.571 is the angle of the top, not a rate. For h = 0.001, rise ÷ h ≈ −0.0005.',
        false,
        PI / 2,
      ],
    ],
  },
  {
    key: 'where',
    go: 'wave',
    theta: PI / 6,
    says: 'P goes round counter-clockwise. Where on the circle does its height rise fastest?',
    chips: [
      [
        'right',
        'Yes: at the right, P climbs straight up. The slope there is cos 0 = 1, the most that it can be.',
        true,
        0,
      ],
      [
        'top',
        'At the top, the height is largest but level. The slope there is cos(π/2) = 0: the step is sideways.',
        false,
        PI / 2,
      ],
      [
        'left',
        'At the left, P falls straight down: the slope is cos π = −1. Falling fastest is not rising fastest.',
        false,
        PI,
      ],
      [
        'bottom',
        'At the bottom, the height is smallest, and level there. The slope is cos(3π/2) = 0.',
        false,
        (3 * PI) / 2,
      ],
    ],
  },
  {
    key: 'cosine',
    go: 'cos',
    theta: PI / 2,
    says: 'At the top, how fast, per radian, does the sideways position x = cos θ of P change?',
    chips: [
      [
        '1',
        'At the top P moves left, so x falls. For h = 0.001, the change of x ÷ h ≈ −0.9999998, not +1.',
        false,
        1,
      ],
      [
        '0',
        'cos θ is 0 at the top, but that is where x is, not how fast it changes. P moves left at full speed.',
        false,
        0,
      ],
      ['−1', 'Yes: P moves straight left at speed 1, so x falls: the slope of cos is −sin θ = −1.', true, -1],
    ],
  },
  {
    key: 'third',
    go: '',
    theta: PI / 3,
    says: 'What is the slope of sin at θ = π/3, that is 60°?',
    chips: [
      [
        '√3/2',
        '√3/2 ≈ 0.866 is the height sin(π/3). The slope is cos(π/3) = 1/2: rise ÷ h ≈ 0.4996 for h = 0.001.',
        false,
        0.8660254037844386,
      ],
      ['1/2', 'Yes: cos(π/3) = 1/2, and for h = 0.001, rise ÷ h ≈ 0.4996. It heads for 1/2.', true, 0.5],
      [
        '−1/2',
        'At π/3, P is on the right and climbs, so the slope is +1/2. For h = 0.001, rise ÷ h ≈ +0.4996.',
        false,
        -0.5,
      ],
      [
        '1',
        'The slope is 1 only at the right, where P climbs straight up. At π/3, rise ÷ h ≈ 0.4996 for h = 0.001.',
        false,
        1,
      ],
    ],
  },
  {
    key: 'degrees',
    go: '',
    unit: 'deg',
    theta: 0,
    says: 'The angle θ now counts degrees. At θ = 0°, how much does the height of P grow for each degree?',
    chips: [
      [
        '1',
        '1 is for radians. A degree is a push of only π/180 ≈ 0.01745 along the circle, so the height grows that much.',
        false,
        1,
      ],
      [
        'π/180',
        'Yes: 1° is an arc of π/180 ≈ 0.01745, and P climbs straight up. For h = 0.1°, rise ÷ h is ≈ 0.017453.',
        true,
        PI / 180,
      ],
      [
        '180/π',
        '180/π ≈ 57.3 is the number of degrees in a radian. One degree is a short push: the growth is ≈ 0.01745.',
        false,
        180 / PI,
      ],
      [
        '1/180',
        'That forgets π: 1° is an arc of π/180 ≈ 0.01745, about 3 times 1/180 ≈ 0.00556.',
        false,
        1 / 180,
      ],
    ],
  },
]
