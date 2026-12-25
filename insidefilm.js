// Circle, third part, the film: what the two proofs show at every second, and what a hand shows when the film
// stands still. Both come from the same numbers, so that a hand can take over at any moment.
import { ease } from './paper.js'
import { guessed } from './calculus.js'
import { doublings } from './proof.mjs'

const { max } = Math
const lerp = (a, b, p) => a + (b - a) * p

// ── The steps of a proof ────────────────────────────────────────────────────
// At this place of the way, the halves have opened and each row has its bracket πr: the film stays a while to say
// why. A bit later, the rows of slices fit into each other, and the film cuts them in two.
export const opened = 0.45
export const fitted = 0.75
// `open` goes from 0 to 1 through all steps, and every step has its part of the way. The cuts in two (more and more
// slices) are the film's own business: with a hand, the number of slices stays as it is.
const steps = {
  slices: {
    sep: [0, 0.1],
    open: [0.1, opened],
    slide: [opened, 0.55],
    fit: [0.55, 0.75],
    dash: [0.75, 0.8],
    zoom: [0.96, 1],
  },
  rings: { cut: [0, 0.08], open: [0.08, 0.52], axis: [0.55, 0.6], flip: [0.62, 0.95], zoom: [0.95, 1] },
}
// The half slice needs time: it goes up, over, and down along an edge. The parts overlap a bit.
const hopping = (p) => {
  const h = (p - 0.8) / 0.16
  return { lift: ease(h, 0, 0.28), over: ease(h, 0.26, 0.74), down: ease(h, 0.72, 1) }
}
export const amounts = (how, p) => ({
  ...Object.fromEntries(Object.entries(steps[how]).map(([name, [from, to]]) => [name, ease(p, from, to)])),
  ...(how === 'slices' && { hop: hopping(p) }),
})

// ── The time ────────────────────────────────────────────────────────────────
// The film is a list of pieces, each with its time in seconds and the place of the way at its end. Between the
// ends, the way goes straight. The film starts with a rest, where the question is still on the paper: it is
// longer when somebody has chosen a shape, because that shape needs a moment to be read. In the middle are the cuts
// in two, each of them faster than the one before, and the squares come at the end.
const plans = new Map()
function plan(how, n, prelude) {
  const key = [how, n, prelude].join()
  if (plans.has(key)) return plans.get(key)
  let at = 0
  const keys = [[0, 0]],
    stops = [],
    cuts = [],
    go = (long, p, stop = false) => {
      keys.push([(at = +(at + long).toFixed(3)), p])
      if (stop) stops.push(at)
    }
  go(prelude, 0)
  let early = null
  if (how === 'rings') {
    go(0.6, 0.08)
    go(3.4, 0.52, true)
    go(2, 0.52, true)
    go(0.4, 0.6)
    go(0.3, 0.62)
    go(3, 0.95, true)
    go(0.6, 1)
  } else {
    go(0.6, 0.1, true)
    go(1.9, opened, true)
    go(1.5, opened)
    go(0.6, 0.55)
    go(0.9, fitted, true)
    // The ends lean. Here the half slice that fixes it is shown, before the cuts make it thin.
    if (doublings(n)) early = [at, at + 1.5]
    go(doublings(n) ? 1.5 : 0.6, fitted)
    for (let k = 0; k < doublings(n); k++) {
      const long = max(0.9, 1.9 * 0.64 ** k)
      cuts.push({ from: at, to: +(at + long).toFixed(3), n: n * 2 ** k })
      go(long, fitted, true)
    }
    go(0.3, fitted)
    // The paper pulls back while the first slice gets its line, and it comes closer when the half slice has arrived.
    go(0.9, 0.8)
    go(1.5, 0.96)
    go(0.6, 1, true)
  }
  // The rectangle stays alone for a moment, so that its words can be read before the squares come.
  const squares = [at + 1.6, at + 2.6],
    end = +(squares[1] + 0.6).toFixed(2),
    result = { keys, cuts, stops: [...stops, end], early, prelude, squares, end }
  plans.set(key, result)
  return result
}
const count = (s) => (s.how === 'rings' ? s.k : s.n),
  // The question is on the paper for a moment longer if a shape has been chosen.
  rest = (s) => (s.ask === 'guess' && guessed(s) >= 0 ? 1.6 : 0.7),
  planOf = (s) => plan(s.how, count(s), rest(s))
export const length = (s) => planOf(s).end
// Where "One step" stops: when the halves lie apart, when the fans are open, when the rows fit, after every cut, when
// the half slice has arrived, and at the end. The rings stop when they lie flat, when the triangle has been seen, and
// when the page has turned.
export const stops = (s) => planOf(s).stops
// How far along the way the film is
function way({ keys }, t) {
  const i = keys.findIndex(([at]) => at >= t)
  if (i < 0) return keys.at(-1)[1]
  if (!i) return keys[0][1]
  const [[a, p], [b, q]] = [keys[i - 1], keys[i]]
  // A stop is exactly where the way says, so that the words for that place are the ones that people read.
  return t === b ? q : p + ((q - p) * (t - a)) / (b - a)
}

// ── Everything that the picture needs ───────────────────────────────────────
// At rest, it comes from the hand: `open`, and the number of slices or rings. In the film, a circle with n slices is cut
// in two until it has 96 or more. `shown` is the number that people read: a slice counts as cut when its halves stand.
// `guess` is how much of the question is still on the paper, `squares` how much of the squares is there, and `seen`
// says what people know by now: 0 nothing, 1 the rectangle, 2 the squares. Nothing on the page gives the answer
// away until the guess is made or the film has shown it: that is what `told` says.
export function look(s) {
  const { how, t } = s,
    film = planOf(s),
    p = t ? way(film, t) : s.open,
    now = film.cuts.find(({ from, to }) => t > from && t < to),
    done = t ? film.cuts.filter(({ to }) => t >= to).length : 0,
    told = !!t || s.seen > 0 || (s.ask === 'guess' && guessed(s) >= 0),
    squares = t ? ease(t, ...film.squares) : s.squares && told ? ease(p, 0.96, 1) : 0,
    v = {
      how,
      t,
      p,
      ...amounts(how, p),
      squares,
      guess: t ? 1 - ease(t, film.prelude - 0.6, film.prelude) : 1 - ease(p, 0, 0.04),
      told,
    }
  if (how === 'rings') {
    // The disc is small. The triangle is 2π wide, so the paper has to come away, and when the page has turned, closer.
    return {
      ...v,
      seen: told ? max(s.seen, squares > 0.5 ? 2 : p >= 0.95 ? 1 : 0) : 0,
      k: s.k,
      shown: s.k,
      wide: lerp(lerp(1.9, 3.5, v.open), 2.1, v.zoom),
      tall: 1.3,
    }
  }
  // The part of a cut that has gone by, from 0 to 1
  const u = now ? (t - now.from) / (now.to - now.from) : 0,
    fit = now ? 1 - ease(u, 0, 0.22) + ease(u, 0.7, 1) : v.fit,
    n = now ? now.n : s.n * 2 ** done,
    cut = ease(u, 0.3, 0.66),
    // The half slice and its place at the other end, shown before the cuts, and again while it travels
    early =
      t && film.early
        ? ease(t, film.early[0], film.early[0] + 0.3) * (1 - ease(t, film.early[1] - 0.3, film.early[1]))
        : 0,
    ghost = max(early, ease(p, 0.75, 0.78) * (1 - ease(p, 0.97, 1)))
  return {
    ...v,
    n,
    // With few slices the shape is not a rectangle yet, so the film has not shown the rectangle.
    seen: told ? max(s.seen, squares > 0.5 ? 2 : p >= 1 && n >= 48 ? 1 : 0) : 0,
    cut,
    ghost,
    cutting: !!now,
    // The words about the leaning ends stay for the whole time that the half slice is shown before the cuts.
    leaning: !!(t && film.early && t >= film.early[0] && t < film.early[1]),
    // While the rows are cut, they part, and they close again. They do not have to part far.
    sep: now ? 0.4 : v.sep,
    fit,
    parted: now ? 1 - fit : 0,
    lines: now ? ease(u, 0.14, 0.26) * (1 - ease(u, 0.3, 0.38)) : 0,
    shown: now && cut === 1 ? 2 * n : n,
    wide: 1.85,
    // The paper pulls back while the halves open, comes close when the rows fit, and goes back for the half slice
    // that has to pass over the top.
    tall: lerp(
      lerp(lerp(lerp(1.3, 1.75, ease(p, 0, 0.45)), 1.3, ease(p, 0.55, 0.75)), 1.75, ease(p, 0.75, 0.8)),
      1.3,
      v.zoom,
    ),
  }
}
