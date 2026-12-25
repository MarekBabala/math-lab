// The curve of a function in "To Infinity and Beyond". Far out, a wave can swing so fast that a line would be
// a block of purple. Then the curve becomes a ribbon with two firm edges. Whether it is a line or a ribbon
// does not depend on pixels but on the function and on x: it can change once, while x walks out.
import { purple, ease, clamp, ctx, W, view, margins, path, shape } from './paper.js'
import { graph } from './calculus.js'

const { abs, floor, log10 } = Math,
  real = Number.isFinite,
  // A number from 0 to 1 that looks like chance, but is always the same for the same i and seed
  chance = (i, seed = 0) => {
    const x = Math.sin(i * 12.9898 + seed * 78.233) * 43758.5453
    return x - floor(x)
  },
  // A place in the i-th of n parts, never at the same distance from its neighbors. Waves that are faster
  // than the samples then look like noise, with many turns, and not like a slow wave that is not there.
  jitter = (i, seed) => i + 0.1 + 0.8 * chance(i, seed)

// How many waves does f have between two places? Every turn of its direction counts, and a turn that
// is only rounding does not. A sampling can be unlucky for one function, so a second one counts as well.
function waves(f, from, to) {
  const n = 2400
  return Math.max(
    ...[0, 1].map((seed) => {
      const ys = Array.from({ length: n }, (_, i) => f(from + (jitter(i, seed) / n) * (to - from))).filter(
          real,
        ),
        tol = 1e-9 * (Math.max(...ys) - Math.min(...ys))
      let [turns, way] = [0, 0]
      for (let i = 1; i < ys.length; i++) {
        const by = ys[i] - ys[i - 1]
        if (abs(by) <= tol) continue
        if (way && Math.sign(by) !== way) turns++
        way = Math.sign(by)
      }
      return turns / 2
    }),
  )
}
// Between the grid places, the number of waves is a smooth function of the logarithm of x. It is kept for
// every function, so that the film does not count again at every picture. `key` names the function and
// its end, and `window` tells which places the paper shows when x is where it is.
let kept = {}
const PER_DECADE = 24
export function wavesAt(f, key, x, window) {
  if (!key) return waves(f, ...window(x))
  if (Object.keys(kept).length > 12) kept = {}
  const table = (kept[key] ??= {}),
    at = (k) => (table[k] ??= waves(f, ...window(10 ** (k / PER_DECADE)))),
    k = log10(x) * PER_DECADE,
    [a, p] = [floor(k), k - floor(k)]
  return at(a) * (1 - p) + at(a + 1) * p
}
// How much of a ribbon there is, from 0 to 1: it comes in when a wave is shorter than 16 pixels, and it
// is all there at 8 pixels.
const wide = () => W - 2 * margins.side
export const ribbonShare = (waves) => ease(waves, wide() / 16, wide() / 8)
// The lowest and the highest height around x, over a few waves: how high the swings are there
export function swingOf(f, x, period) {
  const [from, to] = [x - 2 * period, x + 2 * period]
  let [low, high] = [Infinity, -Infinity]
  for (let i = 0; i < 400; i++) {
    const y = f(from + (jitter(i, 2) / 400) * (to - from))
    if (real(y)) [low, high] = [Math.min(low, y), Math.max(high, y)]
  }
  return [low, high]
}

// The highest and the lowest place of the swings in every column of two pixels: a ribbon with two firm
// edges. A column is too narrow for a whole wave, so the edge looks a wave or two to each side, and then it
// is averaged a little. Many places in a column, but never the same ones twice, show the waves without
// steps. A part that is nearly flat does not look to the side, so that it stays what it is.
const SIDE = 2,
  PER_COLUMN = 24
function edges(f, waves) {
  const n = Math.ceil(W / 2) + 1,
    reach = clamp(1, Math.ceil((0.75 * wide()) / waves / 2), 9),
    raw = Array.from({ length: n }, (_, c) => {
      let [low, high] = [Infinity, -Infinity]
      for (let k = 0; k < PER_COLUMN; k++) {
        const y = view.sy(f(view.ix(2 * c - 1 + (2 * jitter(k, c)) / PER_COLUMN)))
        if (real(y)) [low, high] = [Math.min(low, y), Math.max(high, y)]
      }
      return [low, high]
    }),
    // The edge of a column, with its neighbors if it swings
    around = (c, which) => {
      const [low, high] = raw[c],
        k = real(low) && high - low > 3 ? reach : 1,
        near = raw.slice(Math.max(0, c - k), c + k + 1).filter(([low]) => real(low))
      return near.length ? Math[which ? 'max' : 'min'](...near.map((row) => row[which])) : NaN
    },
    wider = raw.map((_, c) => [around(c, 0), around(c, 1)]),
    mean = (c, which) => {
      const near = wider.slice(Math.max(0, c - SIDE), c + SIDE + 1).filter(([low]) => real(low))
      return near.length ? near.reduce((sum, row) => sum + row[which], 0) / near.length : NaN
    },
    smooth = raw
      .map((_, c) => [2 * c, clamp(-1e4, mean(c, 0), 1e4), clamp(-1e4, mean(c, 1), 1e4)])
      .filter(([, low]) => real(low))
  return {
    low: smooth.map(([px, low]) => [px, low]),
    high: smooth.map(([px, , high]) => [px, high]),
    // The ends of the ribbon at a place of the paper
    at: (px) => {
      const [, low, high] = smooth[clamp(0, Math.round(px / 2), smooth.length - 1)] ?? []
      return real(low) ? [low, high] : null
    },
  }
}
function ribbon(f, share, waves) {
  const found = edges(f, waves)
  ctx.save()
  ctx.globalAlpha *= share
  path([...found.low, ...found.high.toReversed()], null, 0, { fill: purple + '24' })
  shape([{ points: found.low }, { points: found.high }], purple, 2.4)
  ctx.restore()
  return found
}

// The curve, or the ribbon, or one fading into the other. `there` is false while the curve grows in.
// The result tells where the ribbon is, if there is one.
export function drawCurve(f, there, share, waves) {
  if (share < 1) {
    ctx.save()
    ctx.globalAlpha *= 1 - share
    graph(f)
    ctx.restore()
  }
  return share > 0 && there ? ribbon(f, share, waves) : null
}
