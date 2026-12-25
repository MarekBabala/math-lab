// The film of Around: 2πr, without a page, so that the tests can look at every moment of it.
// A wheel with the radius 1 rolls one turn and lays its rim on the line. A radius is laid along the rim, again
// and again, and it fits 2π times. Then the whole picture grows, and the number of radii stays the same.
// Everything is counted in radii, so the paper is the same for a coin and for the Earth: only the numbers
// have a unit.
import { ease, grouped } from './paper.js'
import { rounds } from './rounds.mjs'

const { PI, sin, cos, min, max, ceil } = Math
export const TAU = 2 * PI

// ── Numbers for people ──────────────────────────────────────────────────────
// A length with at most five digits, a comma for thousands, and the unit of the circle. A rope is counted in metres.
export const fig = (n) => grouped(+n.toPrecision(5)),
  unitOf = (s) => rounds[s.round]?.unit ?? (s.rope ? 'm' : ''),
  long = (s, n) => fig(n) + (unitOf(s) && ' ' + unitOf(s))

// ── The film ────────────────────────────────────────────────────────────────
// Four numbers make the picture: how far the wheel has rolled (`turns`, from 0 to 1), how many radii lie along the
// rim (`laid`), how much of the sum is written (`said`) and how many times the picture is enlarged (`scale`). The
// film moves them one after the other, and a hand can set them too. So a picture is a function of these four.
// A fifth number is the paper itself (`cam`): how many times as much it shows. The paper of a hand always fits the
// picture. The film zooms the paper out first and keeps it still while the picture grows, so that the wheel can
// be seen to grow out of the start of the line, as in a photo that is enlarged.
export const when = {
  // The film starts from the picture that the visitor has made, and comes back to the beginning first.
  blend: 0.5,
  roll: [0.5, 4.3],
  // The radius that stayed at the start falls flat. Then a copy of it slides out of every radius, again and again.
  fall: [4.8, 5.6],
  slide: (j) => [5.8 + 0.72 * (j - 2), 6.4 + 0.72 * (j - 2)],
  said: [10.3, 11.1],
  zoom: [11.5, 12.4],
  grow: [12.6, 16.2],
  end: 17.4,
}
// After every movement, the button One step stops once. The count has a stop of its own, just before the sum.
export const stops = [when.roll[1] + 0.2, when.said[0] - 0.1, when.said[1] + 0.2, when.grow[1] + 0.2, when.end]
const film = (t, aim) => ({
  turns: ease(t, ...when.roll),
  laid:
    ease(t, ...when.fall) +
    [2, 3, 4, 5, 6].reduce((all, j) => all + ease(t, ...when.slide(j)), 0) +
    (TAU - 6) * ease(t, ...when.slide(7)),
  said: ease(t, ...when.said),
  scale: 1 + (aim - 1) * ease(t, ...when.grow),
  cam: 1 + (aim - 1) * ease(t, ...when.zoom),
})
// The numbers of the picture at this moment: what the visitor has left standing, or the film.
export function look(s) {
  const own = { turns: s.turns, laid: s.laid, said: s.said, scale: s.scale, cam: s.scale }
  if (!s.t) return own
  const now = film(s.t, s.aim),
    b = ease(s.t, 0, when.blend)
  return Object.fromEntries(Object.keys(own).map((key) => [key, own[key] + (now[key] - own[key]) * b]))
}

// ── The picture ─────────────────────────────────────────────────────────────
// Below the line, from the top: the row of radii, the number of every radius (the piece that is only a part of
// a radius has its number lower, with a small line to it), the bracket, and the sum.
export const rows = { bars: -0.2, count: -0.62, piece: -1.0, bracket: -1.4, sum: -1.8 }
// The mark on the rim of the wheel that has rolled the distance c. It starts on the line.
export const mark = (c) => [c - sin(c), 1 - cos(c)]
// The radii along the rim. The first one is the post that stays at the start, as high as a radius: it falls flat
// onto the line. Every other one is a copy that slides out of the one before and starts right on top of it. Only a
// part of the last one is needed, and `room` is how long that part is.
export function radii({ turns, laid }) {
  const c = TAU * turns,
    m = min(laid, c)
  return Array.from({ length: max(1, ceil(m - 1e-12)) }, (_, i) => {
    const j = i + 1,
      room = min(1, c - i),
      p = room > 0 ? min(1, max(0, (m - i) / room)) : 0
    // A copy hops a little below the row while it slides, so that it can be told from the one it came from.
    if (j > 1) {
      const y = rows.bars - 0.12 * sin(PI * p)
      return { j, p, room, a: [j - 2 + p, y], b: [j - 1 + p, y] }
    }
    const foot = [0, rows.bars * p],
      turn = (PI / 2) * p
    return { j, p, room, a: foot, b: [foot[0] + sin(turn), foot[1] + cos(turn)] }
  })
}
// What the paper shows when the picture is enlarged `f` times: the wheel, the radii and the sum, all with their
// places. `solid` is the part of a radius that lies along the rim.
export function picture(s, f = 1) {
  const c = TAU * s.turns,
    on = ([x, y]) => [f * x, f * y]
  return {
    c: f * c,
    wheel: on([c, 1]),
    mark: on(mark(c)),
    bars: radii(s).map(({ j, p, room, a, b }) => ({
      j,
      p,
      room,
      a: on(a),
      b: on(b),
      solid: b[0] > a[0] ? min(1, max(0, (c - a[0]) / (b[0] - a[0]))) : +(a[0] <= c),
      // Where its number stands: in the middle of the part that lies along the rim
      count: on([(j - 1 + min(c, j)) / 2, room < 1 - 1e-9 ? rows.piece : rows.count]),
      alpha: ease(p, 0.5, 1),
    })),
    sum: { alpha: s.said, from: on([0, rows.bracket]), to: on([c, rows.bracket]), at: on([c / 2, rows.sum]) },
  }
}
// The part of the world that the paper shows, when it has room for a picture that is enlarged `f` times. A wheel
// that has not rolled yet needs room on the left.
export const frame = (f, turns = 1) => ({
  x: [-1.2 - (f - 1) * (1 - turns), f * (TAU + 1) + 0.6],
  y: [(rows.sum - 0.3) * f, 2 * f + 0.3],
})
