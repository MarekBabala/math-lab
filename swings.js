// The curve of a function in "Infinity and beyond". Far out, a wave can swing so fast that a line would be
// a block of purple. Then the curve becomes a ribbon with two firm edges.
import { purple, ease, ctx, W, view, path, shape } from './paper.js'
import { graph } from './calculus.js'

const { abs, max, min, sign } = Math,
  real = Number.isFinite

// A curve that swings faster than the eye can follow would be a block of purple. The share of paper
// where its direction turns over and over tells when to draw a ribbon instead.
function busy(f) {
  let [turns, before, way] = [0, NaN, 0]
  for (let px = 0; px <= W; px++) {
    const y = view.sy(f(view.ix(px)))
    if (!real(y)) continue
    if (abs(y - before) > 1) {
      if (way && sign(y - before) !== way) turns++
      way = sign(y - before)
    }
    before = y
  }
  return ease(turns, W / 18, W / 10)
}
// The highest and the lowest place of the swings, smoothed: a ribbon with two firm edges
function ribbon(f, share) {
  const columns = Array.from({ length: Math.ceil(W / 2) + 1 }, (_, i) => {
      let [low, high] = [Infinity, -Infinity]
      for (let k = 0; k < 5; k++) {
        const y = view.sy(f(view.ix(2 * i + k * 0.4 - 0.8)))
        if (real(y)) [low, high] = [min(low, y), max(high, y)]
      }
      return [2 * i, low, high]
    }),
    smooth = columns.map(([px], i) => {
      const near = columns.slice(max(0, i - 6), i + 7).filter(([, low]) => real(low))
      return near.length ? [px, min(...near.map((c) => c[1])), max(...near.map((c) => c[2]))] : null
    }),
    edge = (k) => smooth.filter(Boolean).map((c) => [c[0], c[k]])
  ctx.save()
  ctx.globalAlpha *= share
  path([...edge(1), ...edge(2).reverse()], null, 0, { fill: purple + '24' })
  shape([{ points: edge(1) }, { points: edge(2) }], purple, 2.4)
  ctx.restore()
}

// The curve, or the ribbon, or one fading into the other. `there` is false while the curve grows in.
export function drawCurve(f, there) {
  const share = busy(f)
  if (share < 1) {
    ctx.save()
    ctx.globalAlpha *= 1 - share
    graph(f)
    ctx.restore()
  }
  if (share > 0 && there) ribbon(f, share)
}
