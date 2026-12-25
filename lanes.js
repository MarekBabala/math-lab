// What the lower half of the paper shows for "Infinity and beyond": how much every term of f counts,
// and a race of the usual functions. Both come from formulas, so they work for any x.
import { gray, purple, marks, words, clamp, ease, ctx, W, H, margins, narrow, sheet, text } from './paper.js'
import { known, small } from './calculus.js'
import { terms, whole, shares, leader, race, power } from './terms.mjs'

const { abs, max, min, log10, floor } = Math,
  real = Number.isFinite,
  stops = [10, 100, 1000, 10000],
  // The time that a round of the film takes
  round = 3
// 1,000 and 10⁷, with a minus sign for people
export const place = (n) =>
  (abs(n) < 1e7
    ? String(+n.toPrecision(12)).replace(/^-?\d+/, (whole) => whole.replace(/\B(?=(\d{3})+$)/g, ','))
    : small(n)
  ).replace('-', '−')

// The terms of f, and the order of their colors: the term that takes over far out is the darkest.
let split = {}
export function termsOf(s) {
  const { id, own } = known(s)
  if (split.id !== id) {
    const found = terms(own),
      ranks = (list) => {
        const first = leader(list),
          order = list.map((_, i) => i).sort((a, b) => (b === first) - (a === first) || a - b)
        return list.map((_, i) => order.indexOf(i))
      }
    split = { id, ...found, ranks: [found.top, found.bottom].map((list) => list && ranks(list)) }
  }
  return split
}
const shades = [purple, purple + 'a0', purple + '60', purple + '34']
// 99.9 %, and 99.99 % when it is even closer. A part never says 100 % before it is.
export function percent(p) {
  const decimals = p >= 1 ? 0 : max(1, floor(-log10(1 - p)) - 2),
    n = +(p * 100).toFixed(decimals)
  return (n >= 100 && p < 1 ? floor(p * 100 * 10 ** decimals) / 10 ** decimals : n) + ' %'
}

// The paper below has its own dots, and a title.
function frame(title, side, top, bottom) {
  sheet([0, (W - 2 * side) / 28], [0, (bottom - top) / 28], { axes: false })
  text(title, side, top + 6, { size: 15, weight: 760, align: 'left' })
}
// One bar for every place that x has reached: cut into the shares of the terms. `st` tells where x
// is, and `list` has the places that x has visited.
export function drawTerms(s, st) {
  const { top, side } = margins,
    bottom = H - margins.bottom,
    found = termsOf(s),
    groups = [
      [found.bottom ? 'The top' : 'f(x)', found.top, found.ranks[0]],
      ...(found.bottom ? [['The bottom', found.bottom, found.ranks[1]]] : []),
    ]
  frame('How much each term counts', side, top, bottom)
  if (whole(found)) {
    const mid = (top + bottom) / 2
    text('Nothing to split here.', W / 2, mid - 12, { size: 16, weight: 700, color: gray })
    const one = found.bottom ? 'The top and the bottom are one term each.' : 'f is one term.'
    return text(`${one} Try Race.`, W / 2, mid + 12, { size: 14, weight: 600, color: gray })
  }
  // One bar for each of the places, and for x itself, if that is another place. Every bar has its
  // room from the start, and it grows when x arrives, so nothing moves when one is added.
  const start = st.list[0],
    rows = [...stops, ...(stops.some((x) => abs(x / start - 1) < 1e-3) ? [] : [start])].sort((a, b) => a - b),
    reached = (value) => st.x >= value * 0.9995,
    note = groups.some(([, list]) => max(...shares(list, rows.findLast(reached))) < 0.8) && st.x >= 1000,
    height = clamp(11, ((bottom - top - 36) / groups.length - 33) / rows.length, 19),
    left = side + (narrow() ? 52 : 70),
    right = W - side - (narrow() ? 52 : 68)
  let y = top + 36
  for (const [name, list, ranks] of groups) {
    text(name, side, y, { size: 14, weight: 720, color: gray, align: 'left' })
    // The names of the terms tell what the colors are.
    ctx.font = '720 14px DM, Greek, sans-serif'
    let x = side + ctx.measureText(name).width + 14
    ctx.font = '700 14px DM, Greek, sans-serif'
    list.forEach(({ label }, i) => {
      ctx.beginPath()
      ctx.roundRect(x, y - 6, 12, 12, 3)
      ctx.fillStyle = shades[min(ranks[i], 3)]
      ctx.fill()
      text(label, x + 17, y, { size: 14, weight: 700, align: 'left' })
      x += 29 + ctx.measureText(label).width + 12
    })
    y += 18
    for (const value of rows) {
      const j = st.list.findIndex((v) => abs(v / value - 1) < 1e-3),
        // In the film, a bar grows when x arrives. At rest, it is there when x has been there.
        grown = s.t && value > start * 1.001 ? ease(s.t, round * j - 0.5, round * j + 0.4) : +reached(value),
        parts = shares(list, value),
        now = abs(st.x / value - 1) < 1e-3,
        wide = (right - left) * grown
      if (grown) {
        ctx.save()
        ctx.globalAlpha *= grown
        text(place(s.way * value), left - 8, y + height / 2, {
          size: 12.5,
          weight: now ? 760 : 600,
          color: now ? words[1] : gray,
          align: 'right',
        })
        ctx.restore()
        ctx.save()
        ctx.beginPath()
        ctx.roundRect(left, y, wide, height - 2, 4)
        ctx.clip()
        let at = left
        parts.forEach((part, i) => {
          if (!real(part)) return
          ctx.fillStyle = shades[min(ranks[i], 3)]
          ctx.fillRect(at, y, part * (right - left) + 1, height - 2)
          at += part * (right - left)
        })
        ctx.restore()
        if (now) {
          ctx.beginPath()
          ctx.roundRect(left - 2, y - 2, wide + 4, height + 2, 5)
          ctx.strokeStyle = marks[1]
          ctx.lineWidth = 2
          ctx.stroke()
        }
        ctx.save()
        ctx.globalAlpha *= ease(grown, 0.6, 1)
        text(percent(parts[ranks.indexOf(0)]), right + 8, y + height / 2, {
          size: 12.5,
          weight: 700,
          color: now ? words[1] : gray,
          align: 'left',
        })
        ctx.restore()
      }
      y += height
    }
    y += 16
  }
  if (note)
    text('No term takes over. The trick fails here.', W / 2, bottom - 6, {
      size: 14,
      weight: 700,
      color: words[0],
    })
}
// How big is each runner at this x? A bar is the number of zeros, so the longest one comes first. Where
// two cross, they change places.
export function drawRace(s, st, mine) {
  const { top, side } = margins,
    bottom = H - margins.bottom,
    runners = race(st.exact, real(mine) || abs(mine) === Infinity ? mine : null)
      .map((runner, i) => ({ ...runner, i }))
      .sort((a, b) => b.digits - a.digits || !!b.mine - !!a.mine || a.i - b.i),
    most = max(1, ...runners.map(({ digits }) => (real(digits) ? digits : 0))),
    left = side + (narrow() ? 40 : 52),
    right = W - side - (narrow() ? 54 : 70),
    height = min(26, (bottom - top - 44) / runners.length),
    thick = clamp(6, height - 5, 12)
  frame(
    s.way > 0
      ? `How big is each one at x = ${place(st.x)}?`
      : `How big is each one, ${place(st.x)} away from 0?`,
    side,
    top,
    bottom,
  )
  runners.forEach(({ name, digits, mine }, k) => {
    const y = top + 38 + k * height,
      wide = max(3, (right - left) * (digits === Infinity ? 1 : max(0, digits) / most)),
      color = mine ? purple : gray
    text(name, left - 10, y, { size: 15, weight: mine ? 800 : 700, color, align: 'right' })
    ctx.beginPath()
    ctx.roundRect(left, y - thick / 2, wide, thick, thick / 2)
    ctx.fillStyle = mine ? purple : gray + '44'
    ctx.fill()
    text(digits === Infinity ? '> 10³⁰⁸' : digits === -Infinity ? '0' : power(digits), left + wide + 8, y, {
      size: 13,
      weight: 700,
      color,
      align: 'left',
    })
  })
}
