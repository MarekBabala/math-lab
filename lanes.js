// What the lower half of the paper shows for "To Infinity and Beyond": how much every term of f counts,
// and a race of the usual functions. Both come from formulas, so they work for any x.
import {
  gray,
  purple,
  marks,
  words,
  clamp,
  ease,
  ctx,
  W,
  H,
  margins,
  narrow,
  sheet,
  text,
  grouped,
} from './paper.js'
import { known } from './calculus.js'
import { terms, whole, shares, leader, race, power } from './terms.mjs'

const { abs, max, min, log10, floor } = Math,
  real = Number.isFinite,
  stops = [10, 100, 1000, 10000],
  // The time that a round of the film takes
  round = 3
// 1,000 and 10⁶, with a minus sign for people
export const place = (n) => grouped(+n.toPrecision(12))

// The terms of f, and the order of their colors: the term that takes over far out is the darkest. At the
// left end, e^(−x) can be the one that takes over.
let split = {}
export function termsOf(s) {
  const { id, own } = known(s),
    key = id + '|' + s.way
  if (split.id !== key) {
    const found = terms(own),
      ranks = (list) => {
        const first = leader(list, s.way),
          order = list.map((_, i) => i).sort((a, b) => (b === first) - (a === first) || a - b)
        return list.map((_, i) => order.indexOf(i))
      }
    split = { id: key, ...found, ranks: [found.top, found.bottom].map((list) => list && ranks(list)) }
  }
  return split
}
const shades = [purple, purple + 'a0', purple + '60', purple + '34']
// 93.5 %, 99.95 % and so on: as many digits as it takes to see the rest, but at most four behind the
// point. Nothing is ever 100 %, so what is closer than that is more than 99.9999 %.
export function percent(p, long = false) {
  if (p * 100 > 99.9999) return (long ? 'more than ' : '> ') + '99.9999 %'
  const decimals = p > 0.99 ? clamp(1, floor(-log10(1 - p)) - 1, 4) : 1
  return +(p * 100).toFixed(decimals) + ' %'
}

// ── Text with raised exponents ──────────────────────────────────────────────
// 10⁴³ and x¹⁰ come with small raised signs. At 15 pixels, those would be 9 pixels high, so they are
// written as digits of their own, which are 12 pixels at least.
const raised = { '⁻': '−', ˣ: 'x', ...Object.fromEntries([...'⁰¹²³⁴⁵⁶⁷⁸⁹'].map((c, i) => [c, String(i)])) }
export function rich(string, x, y, { size = 15, weight = 720, color = gray, align = 'left' } = {}) {
  const pieces = [...string.matchAll(/([⁻ˣ⁰¹²³⁴⁵⁶⁷⁸⁹]+)|([^⁻ˣ⁰¹²³⁴⁵⁶⁷⁸⁹]+)/g)].map(([piece, up]) => ({
      up: !!up,
      string: up ? [...up].map((c) => raised[c]).join('') : piece,
      size: up ? max(12, size * 0.75) : size,
    })),
    wide = pieces.map(({ string, size }) => {
      ctx.font = `${weight} ${size}px DM, Greek, sans-serif`
      return ctx.measureText(string).width
    })
  let at = x - (align === 'right' ? 1 : align === 'center' ? 0.5 : 0) * wide.reduce((a, b) => a + b, 0)
  pieces.forEach((piece, i) => {
    text(piece.string, at, y - (piece.up ? size * 0.34 : 0), {
      size: piece.size,
      weight,
      color,
      align: 'left',
    })
    at += wide[i]
  })
}

// The paper below has its own dots, and a title.
function frame(title, side, top, bottom, more = '') {
  sheet([0, (W - 2 * side) / 28], [0, (bottom - top) / 28], { axes: false })
  text(title, side, top + 6, { size: 15, weight: 760, align: 'left' })
  if (more) text(more, W - side, top + 6, { size: 13, weight: 600, color: gray, align: 'right' })
}

// ── Terms ───────────────────────────────────────────────────────────────────
// One bar for every place that x has reached: cut into the shares of the terms. `st` tells where x
// is, and `list` has the places that x has visited. A fraction has two groups of bars next to each
// other, or below each other on a phone.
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
    row = (value) => ({ value, at: st.list.findIndex((v) => abs(v / value - 1) < 1e-3) }),
    cancels =
      st.x >= 1000 && groups.map(([, list]) => cancel(list, s.way * rows.findLast(reached))).find(Boolean),
    // Next to each other, if every group has 250 pixels or more
    across = groups.length > 1 && (W - 2 * side - 30) / groups.length >= 250,
    width = across ? (W - 2 * side - 30) / groups.length : W - 2 * side,
    area = bottom - top - 34 - (cancels ? 22 : 0),
    pitch = clamp(15, (across ? area - 26 : area / groups.length - 30) / rows.length, across ? 32 : 24),
    thick = clamp(10, pitch - 6, 20)
  groups.forEach(([name, list, ranks], g) => {
    const x0 = side + (across ? g * (width + 30) : 0),
      left = x0 + 54,
      right = x0 + width - (narrow() ? 58 : 68)
    let y = top + 38 + (across ? 0 : g * (area / groups.length + 4))
    text(name, x0, y, { size: 14, weight: 720, color: gray, align: 'left' })
    // The names of the terms tell what the colors are.
    ctx.font = '720 14px DM, Greek, sans-serif'
    let x = x0 + ctx.measureText(name).width + 14
    for (const [i, { label }] of list.entries()) {
      ctx.font = '700 14px DM, Greek, sans-serif'
      const more = x + 17 + ctx.measureText(label).width + 12 > x0 + width
      if (more) {
        text('…', x, y, { size: 14, weight: 700, color: gray, align: 'left' })
        break
      }
      ctx.beginPath()
      ctx.roundRect(x, y - 6, 12, 12, 3)
      ctx.fillStyle = shades[min(ranks[i], 3)]
      ctx.fill()
      text(label, x + 17, y, { size: 14, weight: 700, align: 'left' })
      x += 29 + ctx.measureText(label).width + 12
    }
    y += 20
    for (const value of rows) {
      const { at } = row(value),
        // In the film, a bar grows when x arrives. At rest, it is there when x has been there.
        grown =
          s.t && value > start * 1.001 ? ease(s.t, round * at - 0.5, round * at + 0.4) : +reached(value),
        parts = shares(list, s.way * value),
        now = abs(st.x / value - 1) < 1e-3,
        wide = (right - left) * grown,
        mid = y + thick / 2
      if (grown) {
        ctx.save()
        ctx.globalAlpha *= grown
        text(place(s.way * value), left - 8, mid, {
          size: 13,
          weight: now ? 760 : 600,
          color: now ? words[1] : gray,
          align: 'right',
        })
        ctx.restore()
        ctx.save()
        ctx.beginPath()
        ctx.roundRect(left, y, wide, thick, 4)
        ctx.clip()
        let from = left
        parts.forEach((part, i) => {
          if (!real(part)) return
          ctx.fillStyle = shades[min(ranks[i], 3)]
          ctx.fillRect(from, y, part * (right - left) + 1, thick)
          from += part * (right - left)
        })
        ctx.restore()
        if (now) {
          ctx.beginPath()
          ctx.roundRect(left - 2, y - 2, wide + 4, thick + 4, 5)
          ctx.strokeStyle = marks[1]
          ctx.lineWidth = 2
          ctx.stroke()
        }
        ctx.save()
        ctx.globalAlpha *= ease(grown, 0.6, 1)
        text(list.length === 1 ? '100 %' : percent(parts[ranks.indexOf(0)]), right + 9, mid, {
          size: 13,
          weight: 700,
          color: now ? words[1] : gray,
          align: 'left',
        })
        ctx.restore()
      }
      y += pitch
    }
  })
  if (cancels)
    text(
      'No term takes over.' + (cancels === 'opposite' ? ' The trick fails here.' : ''),
      W / 2,
      bottom - 8,
      { size: 14, weight: 700, color: words[0] },
    )
}
// Nobody wins: no term has 80 %. If the two largest terms have opposite signs, they take each other
// away, and "divide by the highest power" gives a wrong answer. The same signs only add up.
function cancel(list, x) {
  const all = shares(list, x),
    [first, second] = all
      .map((share, i) => [share, i])
      .filter(([share]) => real(share))
      .sort(([a], [b]) => b - a)
  if (!first || first[0] >= 0.8 || !second) return false
  const [a, b] = [first, second].map(([, i]) => list[i].f(x))
  return a * b < 0 ? 'opposite' : 'same'
}

// ── Race ────────────────────────────────────────────────────────────────────
// How big is each runner at this x? A bar is the number of digits, so the longest one is the biggest.
// Where two cross, they change places smoothly: the row of a runner counts how many runners are ahead
// of it, and one that is almost level is half ahead.
export function drawRace(s, st, mine) {
  const { top, side } = margins,
    bottom = H - margins.bottom,
    // A phone has no room for the two slowest runners.
    runners = race(st.exact, mine, s.way)
      .filter(({ name }) => !narrow() || !/^(√|ln)/.test(name))
      .map((runner, i) => ({ ...runner, i })),
    digits = runners.map(({ digits }) => (digits === null ? -Infinity : digits)),
    most = max(1, ...digits.filter(real)),
    // Level is a tie, and a tie goes by the order of the list. Two runners change places over a part of
    // their size, so that the small ones, which are always close to each other, never lie on each other.
    ahead = (i, j) => {
      const by = digits[j] === digits[i] ? 0 : digits[j] - digits[i],
        glide = clamp(0.05, 0.04 * max(0, digits[i], digits[j]), 0.8)
      return abs(by) < 1e-6 * (1 + abs(digits[i])) ? +(j < i) : ease(by, -glide, glide)
    },
    rank = runners.map((_, i) => runners.reduce((sum, _, j) => sum + (j === i ? 0 : ahead(i, j)), 0)),
    left = side + (narrow() ? 46 : 62),
    right = W - side - (narrow() ? 58 : 78),
    // On a phone, the hint has a row of its own.
    first = top + (narrow() ? 62 : 44),
    height = clamp(14, (bottom - first - 6) / (runners.length - 0.4), 26),
    thick = clamp(7, height - 6, 14),
    // A faint mark for every 5 digits, or 10, or 20, and so on: at most five of them
    step = [1, 2, 5, 10].map((k) => k * 10 ** floor(log10(most / 5))).find((n) => most / n <= 5),
    marksAt = Array.from({ length: floor(most / step) }, (_, i) => (i + 1) * step)
  frame(
    `How big is each one at x = ${place(s.way * st.x)}?`,
    side,
    top,
    bottom,
    narrow() ? '' : 'A longer bar has more digits',
  )
  if (narrow())
    text('A longer bar has more digits', side, top + 26, {
      size: 13,
      weight: 600,
      color: gray,
      align: 'left',
    })
  for (const n of marksAt) {
    const x = left + (right - left) * (n / most)
    ctx.beginPath()
    ctx.moveTo(x, first - 10)
    ctx.lineTo(x, first + height * (runners.length - 0.4))
    ctx.strokeStyle = '#d3d3e3'
    ctx.lineWidth = 1
    ctx.stroke()
    rich(power(n), x, first - 18, { size: 13, weight: 600, color: gray, align: 'center' })
  }
  runners
    .map((runner, i) => ({ ...runner, row: rank[i] }))
    .sort((a, b) => b.row - a.row)
    .forEach(({ name, digits: d, mine, row }) => {
      const y = first + row * height,
        wide = max(3, (right - left) * (d === Infinity ? 1 : max(0, d) / most)),
        color = mine ? purple : gray
      rich(name, left - 10, y, {
        size: height < 18 ? 14 : 16,
        weight: mine ? 800 : 700,
        color,
        align: 'right',
      })
      ctx.beginPath()
      ctx.roundRect(left, y - thick / 2, wide, thick, thick / 2)
      ctx.fillStyle = mine ? purple : gray + '44'
      ctx.fill()
      rich(d === -Infinity ? '0' : power(d), left + wide + 9, y, {
        size: height < 18 ? 14 : 15,
        weight: 700,
        color,
        align: 'left',
      })
    })
}
