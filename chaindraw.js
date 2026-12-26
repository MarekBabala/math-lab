// Proofs, Chain rule, the paper. A thin ruler of x at the top has the orange hand and a tiny teal step. Below it, a glass shows the
// three rulers x, u = g(x) and y = f(u) at one scale for all three, so that a piece that gets longer is longer in the picture too.
// The threads run from every x to its u and on to its y. The teal piece goes down through them, gets longer on the way to u and
// shorter on the way to y (or turns around), and the stretchings stand in the column on the left. Colors keep their meaning: teal is
// a step, orange is a stretching and everything that a hand holds, purple is the functions (the threads), ink is a name, and gray is
// a guess. A picture is a pure function of the state and the film time (`look`), so a film can be stopped, dragged and drawn again at
// any moment.
import {
  ink,
  gray,
  purple,
  marks,
  words,
  clamp,
  ease,
  fade,
  grouped,
  ctx,
  W,
  H,
  margins,
  narrow,
  setView,
  line,
  path,
  arrow,
  disc,
  text,
  textWidth,
} from './paper.js'
import { playing, choice, small, known, nice, fly } from './calculus.js'
import { reads } from './boxdraw.js'
import { steps, heads, plan, look, visits, bigStep, closest, guesses } from './chain.mjs'

const { abs, min, max, sign, round, log10, floor, ceil } = Math,
  real = Number.isFinite,
  [orange, teal] = words,
  [oMark, tMark] = marks,
  paleGray = '#aeadc4',
  // the thin ruler at the top holds x from −5 to 5
  reach = [-5, 5],
  lerp = (a, b, t) => a + (b - a) * t

// ── Numbers for people ──────────────────────────────────────────────────────
// With fewer digits while things move. = only if the text on the paper is the number itself.
const shown = (n, most) => +n.toPrecision(playing() ? 3 : most),
  raw = (n, most) => small(shown(n, most), 9)
// A number that only looks like 1, −1 or 0 says so, so that 0.9999999999998 is never a bare 1.
export const equal = (n, most = 5) => (abs(n - reads(raw(n, most))) <= 1e-11 * abs(n) + 1e-14 ? '=' : '≈')
export const num = (n, most = 5) => {
  const text = raw(n, most)
  return /^−?\d$/.test(text) && equal(n, most) === '≈' ? '≈ ' + text : text
}
export const is = (n, most = 5) =>
  num(n, most).startsWith('≈') ? num(n, most) : `${equal(n, most)} ${num(n, most)}`
// A place on a ruler: = 1.5, = π/3, ≈ 1.0472
export const place = (n, most = 4) => (nice(n, most).includes('π') ? '= ' + nice(n, most) : is(n, most))
// A number in a product: a minus sign needs brackets. It has no ≈ of its own: the sign of the product says if anything was rounded.
export const factor = (n, most = 5) => (n < 0 ? `(${raw(n, most)})` : raw(n, most))

// ── What the rulers are ─────────────────────────────────────────────────────
// The two functions: the inner one g (the first field) and the outer one f (the second). The three rulers are a pure function of
// the state, so a new function does not grow out of the old one here: the morph of the lesson is cut short by every question that
// starts, and would leave the old functions on the paper.
export const fn = (s, i) => known(s, i ? 'g' : 'text').f
export const model = (s, x = s.x, dx = s.dx) => steps(fn(s, 0), fn(s, 1), x, dx)
// What the two stretchings head for at x, or why there is nothing. The answers are kept, because a picture asks many times.
const kept = new Map()
export function limits(s, x = s.x) {
  const id = [s.text, s.g, s.a, s.b, s.c, s.k, x].join('|')
  if (!kept.has(id)) {
    if (kept.size > 30) kept.clear()
    kept.set(id, heads(fn(s, 0), fn(s, 1), x, [known(s).slope, known(s, 'g').slope]))
  }
  return kept.get(id)
}
// The film: nothing if a ruler has no value, no last two scenes if a function has no slope, and a walk only where there are
// places to walk to.
export const visitsOf = (s) => visits(s.x, reach, (c) => limits(s, c).ok && model(s, c, closest).ok)
export function planOf(s) {
  if (!model(s).ok || !model(s, s.x, closest).ok) return plan(false)
  const l = limits(s)
  return plan(
    true,
    l.ok,
    l.ok ? visitsOf(s).length : 0,
    bigStep((dx) => model(s, s.x, dx)),
  )
}
// What a chosen answer stands for in the picture, or null. Its name is the answer, or how many times as long as the step the gray
// piece is: the step falls in the film, and a length would only be right for one step.
export const guessOf = (s) => {
  const i = choice(s),
    [label, , , what] = guesses[s.ask]?.chips[i] ?? []
  return i >= 0 && label !== undefined ? { label: what.key ?? label, ...what } : null
}

// ── Where everything stands ─────────────────────────────────────────────────
// A column of numbers on the left, the rulers on the right. The thin ruler with the hand is on top, and the three rulers are below
// it. One scale k (pixels per unit) is the same for all three, so that the pieces are as long as their numbers say. It is chosen so
// that the three pieces together fill most of the width, whatever the functions are. All three points stand at the same pixel `ax`.
export const edges = () => [(narrow() ? 100 : 124) + 6, W - 12]
export function layout(m) {
  const phone = narrow(),
    [xl, xr] = edges(),
    top = margins.top,
    bottom = H - margins.bottom,
    ys = top + (phone ? -6 : -4),
    y0 = ys + (phone ? 78 : 84),
    d = clamp(64, (bottom - 24 - y0) / 2, 100),
    pieces = [m.dx, m.du, m.dy],
    [lo, hi] = [min(0, ...pieces), max(0, ...pieces)],
    k = (0.8 * (xr - xl)) / (hi - lo),
    strip = (xr - xl) / (reach[1] - reach[0])
  return {
    phone,
    ZL: xl - 6,
    xl,
    xr,
    ys,
    rows: [y0, y0 + d, y0 + 2 * d],
    k,
    ax: (xl + xr) / 2 - (k * (lo + hi)) / 2,
    strip,
    px: (x) => xl + (x - reach[0]) * strip,
  }
}

// ── The paper ───────────────────────────────────────────────────────────────
export function paint(s, grip) {
  const p = planOf(s),
    v = look(s, p, visitsOf(s)),
    m = model(s, v.x, v.dx)
  // the hand gets pixels: this paper has no numbers of its own
  setView(
    (x) => x,
    (y) => y,
    (x) => x,
    (y) => y,
  )
  if (!m.ok) return nothing(s, grip)
  const g = {
    s,
    v,
    m,
    L: layout(m),
    own: limits(s, v.x),
    ghost: guessOf(s),
    // how far the piece is on its way down: 0 at the x ruler, 1 at the u ruler, 2 at the y ruler
    q: v.hop + v.hop2,
    base: [m.x, m.u0, m.y0],
  }
  threads(g)
  rulers(g)
  pieces(g)
  points(g)
  column(g)
  overview(g, grip, p)
}
// A ruler has no value somewhere: the picture says so and shows nothing that could be taken for an answer. The hand stays, so that
// x can be moved to a place that has values.
function nothing(s, grip) {
  const L = layout({ dx: 1, du: 0, dy: 0 })
  thin(s, L, grip, s.x, s.dx, 1)
  text('There are no three rulers here.', W / 2, (L.ys + H - margins.bottom) / 2 + 20, {
    size: narrow() ? 15 : 17,
    color: gray,
  })
}

// The threads from every x to its u and on to its y. They are pale, the piece lies between the two bright ones, and they grow
// down as the piece goes down. Where the two stretchings have become one, a direct thread takes their place.
function threads({ m, L, v, s, base }) {
  const [g, f] = [fn(s, 0), fn(s, 1)],
    [y0, y1, y2] = L.rows,
    at = (r, value) => clamp(-1e5, L.ax + (value - base[r]) * L.k, 1e5),
    n = clamp(1, round((m.dx * L.k) / 14), 8),
    step = max(m.dx / n, 9 / L.k),
    // the ends of the piece, and the threads around them: as many as the paper has room for on both sides
    list = [0, m.dx, ...Array.from({ length: 80 }, (_, i) => ((i >> 1) + 1) * step * (i % 2 ? 1 : -1))]
  ctx.save()
  ctx.beginPath()
  ctx.rect(L.xl - 6, y0 - 8, L.xr - L.xl + 12, y2 - y0 + 16)
  ctx.clip()
  const draw = (h, special) => {
    const u = g(m.x + h),
      y = f(u)
    if (!real(u) || !real(y)) return
    const P = [at(0, m.x + h), at(1, u), at(2, y)],
      inside = h > -1e-12 && h < m.dx + 1e-12,
      strong = special ? 0.95 : inside ? 0.55 : 0.2,
      weight = special ? 2 : 1.2
    // One hop, from a ruler to the next, as far as the piece has come. A thread whose end is beyond the ruler is not drawn: it
    // would only be a hair along the edge.
    for (const [a, b, ya, yb, hop] of [
      [P[0], P[1], y0, y1, v.hop],
      [P[1], P[2], y1, y2, v.hop2],
    ])
      if (hop > 0 && b >= L.xl - 2 && b <= L.xr + 2)
        fade(strong * (1 - 0.7 * v.merge), () =>
          line([a, ya], [lerp(a, b, hop), lerp(ya, yb, hop)], special ? tMark : purple, weight),
        )
    if (v.merge > 0 && P[2] >= L.xl - 2 && P[2] <= L.xr + 2)
      fade(strong * v.merge, () =>
        line(
          [P[0], y0],
          [lerp(P[0], P[2], v.merge), lerp(y0, y2, v.merge)],
          special ? oMark : '#ffb784',
          weight,
        ),
      )
  }
  for (const h of list.slice(2)) draw(h, false)
  for (const h of list.slice(0, 2)) draw(h, true)
  ctx.restore()
  // the point itself is on all three rulers, on one thread, from the first picture on
  line([L.ax, y0], [L.ax, y2], purple + '88', 1.6)
}

// The lines of the rulers and their ticks. The ticks of a ruler are the round numbers inside it, and finer ones come when the glass
// looks closer, so that the glass never has a jump: a level of ticks fades in while its ticks are 9 to 40 pixels apart, and its
// numbers while they are 52 to 78 pixels apart. While x walks, the ticks would only flicker, so they go.
function rulers({ L, base, v }) {
  const tick = 1 - v.along
  L.rows.forEach((y, r) =>
    fade(r === 1 ? 1 - 0.55 * v.merge : 1, () => {
      line([L.xl, y], [L.xr, y], paleGray, 1.6)
      if (tick <= 0) return
      const [a, b] = [base[r] + (L.xl - L.ax) / L.k, base[r] + (L.xr - L.ax) / L.k],
        top = ceil(log10((2 * (L.xr - L.xl)) / L.k)),
        bottom = floor(log10(9 / L.k))
      for (let n = top; n >= bottom; n--) {
        const size = 10 ** n * L.k,
          digits = max(0, -n)
        // far out, a computer cannot count in these steps any more
        if (!Number.isSafeInteger(ceil(b / 10 ** n)) || !Number.isSafeInteger(ceil(a / 10 ** n))) continue
        for (let i = ceil(a / 10 ** n); i * 10 ** n <= b; i++) {
          // a tick of a coarser level is drawn there
          if (n < top && i % 10 === 0) continue
          const value = i * 10 ** n,
            x = L.ax + (value - base[r]) * L.k
          fade(ease(size, 9, 40) * tick, () => line([x, y - 4], [x, y + 4], paleGray, 1.4))
          if (x > L.xl + 14 && x < L.xr - 14 && abs(value) < 1e15)
            fade(ease(size, 52, 78) * tick, () =>
              text(value.toFixed(digits).replace('-', '−'), x, y + 17, {
                size: 12,
                weight: 560,
                color: gray,
              }),
            )
        }
      }
    }),
  )
}

// A piece on a ruler: a teal bar from the point to its end, with a head where it is long enough to hold one, so that the
// direction can be seen. A piece that is too short to see keeps a hair of width, and a piece of 0 is a dot.
function bar(L, y, n, alpha = 1, width = 6, shade) {
  const to = L.ax + n * L.k,
    end = abs(to - L.ax) < 2 ? L.ax + 2 * (sign(n) || 1) : to,
    way = sign(n)
  fade(alpha, () => {
    if (shade) line([L.ax, y], [end, y], '#ffffffcc', width + 4)
    line([L.ax, y], [end, y], tMark, width)
    if (!n) disc([L.ax, y], 4.5, tMark, '#fff', 1.6)
    else if (abs(to - L.ax) > 22)
      path(
        [
          [end - way * 11, y - width * 0.9 - 1],
          [end + way * 4, y],
          [end - way * 11, y + width * 0.9 + 1],
        ],
        tMark,
        1.5,
        { fill: tMark },
      )
  })
}
// The pieces: teal, the same scale on all three rulers. The piece that travels is the strong one.
function pieces({ m, L, q }) {
  const len = [m.dx, m.du, m.dy]
  // the places where the piece has landed
  bar(L, L.rows[0], len[0], 1 - 0.45 * ease(q, 0.05, 0.4))
  bar(L, L.rows[1], len[1], ease(q, 0.9, 1) * (1 - 0.45 * ease(q, 1.05, 1.4)))
  bar(L, L.rows[2], len[2], ease(q, 1.9, 2))
  // the piece on its way: from the one ruler to the next, with its two ends on the two bright threads
  if (q > 0 && q < 2) {
    const [from, to, t] = q < 1 ? [0, 1, q] : [1, 2, q - 1]
    bar(L, lerp(L.rows[from], L.rows[to], t), lerp(len[from], len[to], t), 1, 8, true)
  }
}

// The points of the three rulers, the questions where a piece has not come yet, the ring where f′ is read, and the guess
function points({ m, L, q, v, ghost }) {
  const [y0, y1, y2] = L.rows
  disc([L.ax, y0], 5.5, oMark, '#fff', 2)
  disc([L.ax, y1], 5.5, purple, '#fff', 2)
  disc([L.ax, y2], 5.5, purple, '#fff', 2)
  for (const [y, on] of [
    [y1, 1 - ease(q, 0, 0.5)],
    [y2, 1 - ease(q, 1, 1.5)],
  ])
    fade(on, () => text('?', L.ax + 34, y, { size: 20, weight: 800, color: words[2] }))
  // f′ is read where the piece lands on the u ruler
  fade(v.read * (1 - ease(v.merge, 0, 0.3)), () => disc([L.ax, y1], 12, null, oMark, 3))
  // A guess is about the place where the film starts, so it goes while x walks on.
  fade(1 - v.along, () => guess(m, L, ghost))
}
function guess(m, L, ghost) {
  if (!ghost) return
  const row = ghost.row ?? ghost.ring ?? 1,
    y = L.rows[row]
  if (ghost.factor !== undefined) {
    // a gray piece as many times as long as the step as the guess says, just above its ruler
    const to = L.ax + ghost.factor * m.dx * L.k,
      end = clamp(L.xl, to, L.xr)
    line([L.ax, y - 11], [end, y - 11], gray, 4, { dash: [3, 6] })
    if (to > L.xr || to < L.xl) arrow([end - sign(to - L.ax) * 26, y - 11], [end, y - 11], gray, 2.4)
    else line([end, y - 17], [end, y - 5], gray, 2)
  } else if (ghost.ring !== undefined) disc([L.ax, y], 17, null, gray, 2.6)
  else if (ghost.off !== undefined) arrow([L.xr - 48, L.rows[1]], [L.xr - 8, L.rows[1]], gray, 2.6)
}

// The column on the left: for every ruler its place and its piece, for every pair its stretching, the stretching of the whole, and
// the guess with a small key
function column({ m, L, v, own, ghost, q }) {
  const [, y1] = L.rows,
    size = L.phone ? 15 : 16,
    big = L.phone ? 16 : 18,
    fit = (string, wide, most, weight) =>
      min(most, (most * wide) / textWidth(string, { size: most, weight })),
    write = (string, y, color, most, weight = 760, x = 12) =>
      text(string, x, y, { size: fit(string, L.ZL - x - 2, most, weight), weight, color, align: 'left' }),
    names = ['x', 'u', 'y'],
    // what the film has not shown yet is a question
    hidden = [false, q < 0.98, q < 1.98],
    lens = [m.dx, m.du, m.dy],
    values = [m.x, m.u0, m.y0],
    // the u ruler steps back when the two stretchings become one
    dim = (r) => (r === 1 ? 1 - ease(v.merge, 0.15, 0.55) : 1),
    named = (r) => ghost && (ghost.row ?? ghost.ring) === r
  L.rows.forEach((y, r) => {
    fade(dim(r), () => {
      write(`${names[r]} ${place(values[r])}`, y - 10, ink, size)
      write(`Δ${names[r]} ${hidden[r] ? '= ?' : is(lens[r], 5)}`, y + 8, teal, size - 1.5)
    })
    if (named(r))
      fade(1 - v.along, () => {
        line([12, y + 26], [30, y + 26], gray, 3, { dash: [3, 4] })
        write(ghost.label, y + 27, gray, 13, 700, 36)
      })
  })
  // The stretchings between the rulers: the numbers, and what they are. They stand in the middle of the room between two rulers,
  // below the lines of the ruler above (and below its guess, if the guess is there).
  const tags = [
      [`× ${num(m.first, 5)}`, 'Δu ÷ Δx', v.one, 0, own.first],
      [m.second === null ? '× ?' : `× ${num(m.second, 5)}`, 'Δy ÷ Δu', v.two, 1, own.second],
    ],
    spot = (i) => {
      const [a, b] = [L.rows[i], L.rows[i + 1]]
      return clamp(a + (named(i) ? 36 : 20) + 15, (a + b) / 2, b - 38)
    },
    whole = `× ${num(m.whole, 5)}`
  tags.forEach(([label, name, on, i, aim]) => {
    fade(on * (1 - ease(v.fly, 0, 0.12)), () => {
      text(label, 26, spot(i) - 4, { size: big, weight: 800, color: orange, align: 'left' })
      const settling = v.aim > 0 && own.ok && m.second !== null
      write(settling ? `${name} → ${num(aim, 4)}` : name, spot(i) + 13, orange, 11.5, 700, 26)
    })
    // the two numbers fly into their product, one above the other, and the product comes between them
    const wide = textWidth(label, { size: big, weight: 800 }) / 2
    fly(label, [26 + wide, spot(i) - 4], [26 + wide, y1 - 12 + (i ? 11 : -11)], v.fly, orange)
  })
  fade(v.whole, () => {
    text(whole, 26, y1 - 12, { size: 20, weight: 800, color: orange, align: 'left' })
    write('Δy ÷ Δx', y1 + 6, orange, 11.5, 700, 26)
  })
}

// The thin ruler with the hand, and the zoom lines down to the glass
function overview({ s, m, L, v }, grip, p) {
  const { px, ys } = L,
    [here, end] = [px(m.x), px(m.x + m.dx)],
    open = L.k / L.strip,
    [a, b] = [L.ax + m.dx * L.k, L.rows[0] - 14]
  // the glass: two lines from the step to the ends of the same step in the rulers below, and how many times larger they are
  fade(ease(open, 1.5, 3), () => {
    path(
      [
        [here, ys + 6],
        [end, ys + 6],
        [a, b],
        [L.ax, b],
      ],
      null,
      1,
      { fill: '#a395ff22' },
    )
    line([here, ys + 6], [L.ax, b], paleGray, 1.2, { dash: [4, 4] })
    line([end, ys + 6], [a, b], paleGray, 1.2, { dash: [4, 4] })
    text(`Glass × ${grouped(+open.toPrecision(2))}`, 12, (ys + L.rows[0]) / 2 + 4, {
      size: L.phone ? 13 : 14,
      weight: 760,
      color: ink,
      align: 'left',
    })
  })
  // a film shows the hand as a dot, and the hand takes it over when the film has ended
  thin(s, L, grip, m.x, m.dx, v.film ? clamp(0, v.rest + ease(s.t, p.end - 0.3, p.end), 1) : 1)
}
// The thin ruler of x with its step, its numbers, and the hand
function thin(s, L, grip, x, dx, hand) {
  const { px, ys } = L,
    [here, end] = [px(x), px(x + dx)],
    every = L.strip < 26 ? 2 : 1
  line([L.xl, ys], [L.xr, ys], paleGray, 1.6)
  for (let t = reach[0]; t <= reach[1]; t++) {
    line([px(t), ys - 4], [px(t), ys + 4], paleGray, 1.4)
    if (t % every === 0 && abs(px(t) - here) > (s.hinted ? 24 : 56))
      text(String(t).replace('-', '−'), px(t), ys + 22, { size: 12, weight: 560, color: gray })
  }
  line([here, ys], [max(end, here + 3), ys], tMark, 5)
  // The first thing to drag says that it can be dragged, where the eye is. Not while a guess is open, because the guess is the first
  // thing to do (a hand moves the place that the question is about), and not while the hand is a dot in a film.
  if (!s.hinted && hand === 1 && !(s.ask in guesses && choice(s) < 0))
    text('← drag →', here, ys + 24, { size: 13, weight: 760, color: orange })
  fade(1 - hand, () => disc([here, ys], 11.75, oMark, '#fff', 4.5))
  grip([here, ys], 48, hand)
}
