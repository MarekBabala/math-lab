// Formulas as in a printed textbook. A tree (as functions.mjs and steps.mjs make them) becomes a list of
// parts: pieces of text, fraction bars, roots, brackets that grow with what they hold. Every part has
// a key, so that a part of one line can fly to the same part of the next line. Everything is measured
// once, in em, and `place` turns it into pixels. This file knows nothing about limits.
import { ctx } from './paper.js'

const { max, min } = Math,
  FONT = 'DM, Greek, sans-serif',
  WEIGHT = 600,
  // The middle of the signs + and −, above the line of writing
  AXIS = 0.29,
  // How tightly the parts of a sum, a product and an exponent hold together
  holds = (t) =>
    t.op === 'num'
      ? t.v < 0 || (t.q && !t.dec)
        ? 2
        : 5
      : ({ '+': 1, '-': 1, neg: 1.5, '*': 2, '/': 2, '^': 4 }[t.op] ?? 5),
  names = { asin: 'arcsin', acos: 'arccos', atan: 'arctan' }

// ── Boxes ───────────────────────────────────────────────────────────────────
// A box has a width, a height above and a depth below the line of writing, its parts, and where
// every node of the tree stands (`spans`: left, right, top, bottom).
const box = (w, up, down, parts = [], spans = {}) => ({ w, up, down, parts, spans })
const wide = (s, z, weight = WEIGHT) => {
  ctx.font = `${weight} 100px ${FONT}`
  return (ctx.measureText(s).width / 100) * z
}
const ascends = /[\dA-Zbdfhklt|(]/,
  hangs = /[gjpqy,]/
// A piece of text. Digits and tall letters reach higher than small ones.
export function word(s, z, key, id = key, weight = WEIGHT) {
  const w = wide(s, z, weight),
    up = (ascends.test(s) ? 0.72 : 0.52) * z,
    down = (hangs.test(s) ? 0.2 : 0) * z
  return box(w, up, down, [{ key, id, k: 'text', s, z, weight, x: 0, y: 0, w }], {
    [id]: [0, w, -up, down],
  })
}
export const gap = (w) => box(w, 0, 0)
export function shift(part, dx, dy) {
  const q = { ...part, x: part.x + dx }
  if ('y' in q) q.y += dy
  if ('y0' in q) ((q.y0 += dy), (q.y1 += dy))
  return q
}
// Put a box into another one, `dx` to the right and `dy` down.
function put(into, b, dx, dy = 0) {
  for (const p of b.parts) into.parts.push(shift(p, dx, dy))
  for (const [id, [l, r, top, bottom]] of Object.entries(b.spans)) {
    const old = into.spans[id]
    into.spans[id] = old
      ? [min(old[0], l + dx), max(old[1], r + dx), min(old[2], top + dy), max(old[3], bottom + dy)]
      : [l + dx, r + dx, top + dy, bottom + dy]
  }
}
// Boxes next to each other on one line of writing
export function row(...list) {
  const out = box(0, 0, 0)
  for (const b of list.filter(Boolean)) {
    put(out, b, out.w)
    out.w += b.w
    out.up = max(out.up, b.up)
    out.down = max(out.down, b.down)
  }
  return out
}
// One box above the other, both in the middle, like the small x → 1 below lim
export function stack(top, below, space, z = 1) {
  const w = max(top.w, below.w),
    out = box(w, top.up, 0),
    y = top.down + space * z + below.up
  put(out, top, (w - top.w) / 2)
  put(out, below, (w - below.w) / 2, y)
  out.down = y + below.down
  return out
}
export const raise = (b, dy) => {
  const out = box(b.w, b.up + dy, b.down - dy)
  put(out, b, 0, -dy)
  return out
}

// ── Signs that are drawn, so that no font has to have them ──────────────────
const sign = (k, key, id, z, w, extra = {}) => box(w, 0, 0, [{ key, id, k, z, x: 0, y: 0, w, ...extra }], {})
export const arrow = (z, key) => sign('arrow', key, key, z, 0.75 * z)
export const infinity = (z, key) => {
  const w = 0.95 * z
  return box(w, 0.5 * z, 0, [{ key, id: key, k: 'inf', z, x: 0, y: 0, w }], { [key]: [0, w, -0.5 * z, 0] })
}
// A bracket or a bar that is as high as what it holds. Its height is balanced around the middle.
function bracket(inner, z, key, id, kind = 'par') {
  const half = max(0.5 * z, max(inner.up - AXIS * z, inner.down + AXIS * z) + 0.09 * z),
    w = (kind === 'abs' ? 0.22 : 0.27 + 0.025 * min(4, half / z)) * z,
    top = -AXIS * z - half,
    bottom = -AXIS * z + half
  return [0, 1].map((side) => {
    return box(w, -top, bottom, [
      { key: key + '.' + '()'[side], id, k: kind, side, z, x: 0, w, y0: top, y1: bottom },
    ])
  })
}
const wrap = (inner, z, id, kind) => {
  const [l, r] = bracket(inner, z, id, id, kind)
  return row(l, gap(0.02 * z), inner, gap(0.02 * z), r)
}

// ── The layout ──────────────────────────────────────────────────────────────
// Digits for a number. Very small and very large ones get a power of ten.
function figure(t) {
  if (t.name) return t.name
  const text = String(+Math.abs(t.v).toPrecision(10))
  return text
}
function number(t, z, depth) {
  const id = t.id
  if (t.name === '∞') return infinity(z, id)
  const negative = t.v < 0 && !t.name
  let body
  if (t.q && !t.dec && z < 1) body = word(`${Math.abs(t.p)}/${t.q}`, z, id)
  else if (t.q && !t.dec)
    body = fraction(
      word(String(Math.abs(t.p)), z, id + '.p', id),
      word(String(t.q), z, id + '.q', id),
      z,
      id,
      depth,
    )
  else {
    const [m, e] = figure(t).split('e')
    body = e
      ? row(
          word(m + ' × 10', z, id, id),
          raise(word(e.replace('-', '−').replace('+', ''), z * 0.7, id + '.e', id), 0.4 * z),
        )
      : word(figure(t), z, id)
  }
  return negative ? row(word('−', z, id + '.sign', id), gap(0.05 * z), body) : body
}
// A fraction: the top and the bottom are in the middle of the bar, which lies on the axis.
function fraction(top, bottom, z, id, depth) {
  const room = 0.13 * z,
    w = max(top.w, bottom.w) + 2 * room,
    axis = AXIS * z,
    clear = 0.2 * z,
    out = box(w, 0, 0, [{ key: id + '.bar', id, k: 'bar', z, x: 0, y: -axis, w }]),
    topY = -axis - clear - top.down,
    bottomY = -axis + clear + bottom.up
  put(out, top, (w - top.w) / 2, topY)
  put(out, bottom, (w - bottom.w) / 2, bottomY)
  out.up = -topY + top.up
  out.down = bottomY + bottom.down
  out.spans[id] = [0, w, -out.up, out.down]
  return out
}
// Does a part of a product begin or end with a letter, a number, a root or a fraction?
const first = (t) => (t.a && t.op !== '/' && !(t.op === 'f' && t.name) ? first(t.a) : t)
const last = (t) => (t.b && !['f', '^'].includes(t.op) ? last(t.b) : t.op === 'neg' ? last(t.a) : t)
const isLetter = (t) => t.op === 'x' || t.op === 'k' || (t.op === 'num' && t.name === 'e')
const isRoot = (t) => t.op === 'f' && t.name === 'sqrt'

// z is the size of the letters (1 on the line, 0.7 in an exponent), and depth tells how many
// exponents or fractions deep we are.
export function typeset(t, z = 1, depth = 0, least = 0) {
  const out = layout(t, z, depth),
    // A part that is looser than its neighbor needs brackets. The brackets belong to its node.
    b = holds(t) >= least ? out : wrap(out, z, t.id)
  b.spans[t.id] = [0, b.w, -b.up, b.down]
  return b
}
function layout(t, z, depth) {
  const id = t.id,
    on = (u, least, d = depth) => typeset(u, z, d, least)
  if (t.op === 'num') return number(t, z, depth)
  if (t.op === 'x' || t.op === 'k') return word(t.name ?? 'x', z, id)
  if (t.op === 'text') return word(t.text, z, id, id, 560)
  if (t.op === 'neg') return row(word('−', z, id), gap(0.05 * z), on(t.a, 2))
  if (t.op === 'range') {
    const [lo, mid, hi] = [t.lo, t.a, t.hi].map((u) => typeset(u, z, depth)),
      le = (n) => sign('le', id + '.le' + n, id, z, 0.6 * z)
    return row(lo, gap(0.3 * z), le(0), gap(0.3 * z), mid, gap(0.3 * z), le(1), gap(0.3 * z), hi)
  }
  if (t.op === '+' || t.op === '-') {
    // x + −2 is x − 2, and x − −2 is x − (−2). A fraction with a minus on top has it in front.
    const negative = startsNegative(t.b),
      minus = t.op === '-' || negative,
      right =
        negative && t.op === '-'
          ? typeset(t.b, z, depth, 2)
          : typeset(negative ? flip(t.b) : t.b, z, depth, 1.1)
    return row(typeset(t.a, z, depth), gap(0.2 * z), word(minus ? '−' : '+', z, id), gap(0.2 * z), right)
  }
  if (t.op === '/') {
    if (z < 1) return row(on(t.a, 2), word('/', z, id), on(t.b, 2.1))
    const small = z * (depth ? 0.78 : 1)
    return fraction(typeset(t.a, small, depth + 1), typeset(t.b, small, depth + 1), small, id, depth)
  }
  if (t.op === '*') return product(t, z, depth)
  if (t.op === '^') return power(t, z, depth)
  return call(t, z, depth)
}
// Does a part begin with a minus, and what is it without it?
const startsNegative = (t) =>
  t.op === 'neg' ||
  (t.op === 'num' && t.v < 0 && !t.name) ||
  (['/', '*'].includes(t.op) && startsNegative(t.a))
const flip = (t) =>
  t.op === 'neg'
    ? t.a
    : t.op === 'num'
      ? { ...t, v: -t.v, p: t.p === undefined ? undefined : -t.p }
      : { ...t, a: flip(t.a) }
// A product: 2x, 3 sin(x), (x − 1)(x + 1), but 2 · 3 and x · eˣ.
function product(t, z, depth) {
  const [a, b] = [t.a, t.b],
    [left, right] = [
      typeset(a, z, depth, a.op === '/' ? 0 : 2),
      typeset(b, z, depth, b.op === '/' ? 0 : 2.1),
    ],
    id = t.id,
    // What the eye meets at the edges: a bracket hides what is inside it.
    ends = holds(a) < 2 ? { op: '(' } : last(a),
    starts = holds(b) < 2.1 && b.op !== '/' ? { op: '(' } : first(b),
    dotted =
      (starts.op === 'num' && !starts.name && starts.v >= 0) ||
      (isLetter(ends) && isLetter(starts)) ||
      isRoot(ends) ||
      a.op === '/' ||
      b.op === '/',
    // Between a bracket and a bracket there is hardly any room, between a letter and a word more.
    between = starts.op === 'f' ? (starts.name === 'abs' ? 0.1 : 0.17) : 0.05
  if (!dotted) return row(left, gap(between * z), right)
  return row(left, gap(0.2 * z), word('·', z, id), gap(0.2 * z), right)
}
// Exponents: x², eˣ, and a power of a power at a smaller size still.
function power(t, z, depth) {
  const id = t.id,
    { a, b } = t,
    whole = b.op === 'num' && !b.name && Number.isInteger(b.v) && b.v > 1 && b.v < 100
  // sin²(x) has its exponent after the name.
  if (whole && a.op === 'f' && !['sqrt', 'abs', 'cbrt'].includes(a.name)) return call(a, z, depth, b)
  if (b.op === 'num' && b.p === 1 && b.q === 2 && !b.dec)
    return call({ ...a, op: 'f', name: 'sqrt', a, id: a.id + '.r' }, z, depth, null, id)
  const base = isRoot(a) ? wrap(layout(a, z, depth), z, a.id) : typeset(a, z, depth, 5),
    small = z * (z > 0.8 ? 0.7 : 0.72),
    top = typeset(b, small, depth + 1),
    out = box(0, 0, 0),
    up = max(0.4 * z, base.up - 0.3 * small)
  put(out, base, 0)
  put(out, top, base.w + 0.02 * z, -up)
  out.w = base.w + top.w + 0.04 * z
  out.up = max(base.up, up + top.up)
  out.down = base.down
  return out
}
// Functions: sin(x), ln|x|, √x and the like
function call(t, z, depth, exponent, owner = t.id) {
  const id = t.id,
    inside = typeset(t.a, z, depth),
    name = t.name
  if (name === 'sqrt' || name === 'cbrt') {
    const up = max(inside.up + 0.15 * z, 0.84 * z),
      down = max(inside.down, 0) + 0.06 * z,
      lead = (name === 'cbrt' ? 0.9 : 0.74) * z,
      w = lead + inside.w + 0.12 * z,
      out = box(w, up + 0.04 * z, down)
    out.parts.push({
      key: owner + '.rad',
      id: owner,
      k: 'rad',
      z,
      x: 0,
      w,
      y0: -up,
      y1: down,
      root: name === 'cbrt' ? 3 : 0,
    })
    put(out, inside, lead + 0.04 * z)
    out.spans[owner] = [0, w, -up, down]
    return out
  }
  if (name === 'abs') {
    const [l, r] = bracket(inside, z, id, id, 'abs')
    return row(l, gap(0.03 * z), inside, gap(0.03 * z), r)
  }
  const title = word(names[name] ?? name, z, id),
    power = exponent && typeset(exponent, z * 0.7, depth + 1),
    head = power ? row(title, gap(0.02 * z), raise(power, max(0.4 * z, title.up - 0.3 * z * 0.7))) : title
  if (name === 'ln' && t.a.op === 'f' && t.a.name === 'abs') return row(head, gap(0.04 * z), inside)
  return row(head, gap(0.03 * z), wrap(inside, z, id))
}

// ── Pixels ──────────────────────────────────────────────────────────────────
// The layout of a whole tree, measured in em: the parts, the width, the height above and the depth
// below the line of writing, and the place of every node.
export const set = (t, z = 1) => typeset(t, z)
// The parts at their place on the paper. (x, y) is the left end of the line of writing, and k is the
// number of pixels of one em.
export function place({ parts }, x, y, k) {
  return parts.map((p) => {
    const q = { ...p, x: x + p.x * k, z: p.z * k, w: p.w * k }
    if ('y' in p) q.y = y + p.y * k
    if ('y0' in p) ((q.y0 = y + p.y0 * k), (q.y1 = y + p.y1 * k))
    return q
  })
}
// Where a node of the tree stands on the paper: left, right, top, bottom
export const spot = ({ spans }, id, x, y, k) => {
  const s = spans[id]
  return s && [x + s[0] * k, x + s[1] * k, y + s[2] * k, y + s[3] * k]
}
const fields = ['x', 'y', 'y0', 'y1', 'w', 'z']
// A part on its way from one place (and one size) to another
export function blend(a, b, p) {
  const out = { ...b }
  for (const f of fields) if (f in b) out[f] = a[f] + (b[f] - a[f]) * p
  return out
}
// Draw a part. `color` and `alpha` come from whoever knows what the part means.
export function draw(p, color = '#211f3c', alpha = 1) {
  if (alpha <= 0.004) return
  ctx.save()
  ctx.globalAlpha *= alpha
  ctx.fillStyle = ctx.strokeStyle = color
  ctx.lineCap = ctx.lineJoin = 'round'
  const px = max(1.4, 0.062 * p.z)
  if (p.k === 'text') {
    ctx.font = `${p.weight} ${p.z}px ${FONT}`
    ctx.textAlign = 'left'
    ctx.textBaseline = 'alphabetic'
    ctx.fillText(p.s, p.x, p.y)
  } else if (p.k === 'bar') ctx.fillRect(p.x, p.y - px / 2, p.w, px)
  else if (p.k === 'par') crescent(p, px)
  else if (p.k === 'abs') {
    const x = p.x + p.w / 2
    ctx.lineWidth = px * 0.95
    ctx.beginPath()
    ctx.moveTo(x, p.y0)
    ctx.lineTo(x, p.y1)
    ctx.stroke()
  } else if (p.k === 'rad') radical(p, px)
  else if (p.k === 'inf') loop(p, px)
  else if (p.k === 'arrow') pointer(p, px)
  else if (p.k === 'le') lessEqual(p, px)
  ctx.restore()
}
// A bracket: a thin crescent, thickest in the middle, with sharp ends
function crescent(p, th) {
  const { x, w, y0, y1, side } = p,
    dir = side ? 1 : -1,
    end = x + w * (side ? 0.16 : 0.84),
    bow = (w * 0.7) / 0.75,
    thick = Math.min(th * 1.9, w * 0.4) / 0.75,
    [a, b] = [y0 + (y1 - y0) * 0.27, y1 - (y1 - y0) * 0.27]
  ctx.beginPath()
  ctx.moveTo(end, y0)
  ctx.bezierCurveTo(end + dir * bow, a, end + dir * bow, b, end, y1)
  ctx.bezierCurveTo(end + dir * (bow - thick), b, end + dir * (bow - thick), a, end, y0)
  ctx.fill()
}
// The root sign: a small tick, a long stroke down and up, and a line over everything inside
function radical(p, th) {
  const { x, w, y0, y1, z, root } = p,
    left = x + 0.04 * z,
    tick = [left, y1 - (y1 - y0) * 0.38],
    foot = [x + 0.3 * z, y1],
    knee = [x + 0.17 * z, y1 - (y1 - y0) * 0.43],
    top = [x + 0.66 * z, y0]
  ctx.lineWidth = th
  ctx.beginPath()
  ctx.moveTo(...tick)
  ctx.lineTo(...knee)
  ctx.stroke()
  // The stroke down is heavy, and the one up is light.
  ctx.beginPath()
  ctx.moveTo(...knee)
  ctx.lineTo(...foot)
  ctx.lineWidth = th * 2.1
  ctx.stroke()
  ctx.lineWidth = th
  ctx.beginPath()
  ctx.moveTo(...foot)
  ctx.lineTo(...top)
  ctx.lineTo(x + w, y0)
  ctx.stroke()
  if (root) {
    ctx.font = `${WEIGHT} ${0.5 * z}px ${FONT}`
    ctx.textBaseline = 'alphabetic'
    ctx.textAlign = 'center'
    ctx.fillText(String(root), x + 0.14 * z, y0 + 0.5 * z)
  }
}
// ∞ as a loop that crosses itself
function loop(p, th) {
  const { x, y, w, z } = p,
    [cx, a, b] = [x + w / 2, w * 0.42, z * 0.22]
  ctx.lineWidth = th * 1.15
  ctx.beginPath()
  for (let i = 0; i <= 40; i++) {
    const u = (i / 40) * 2 * Math.PI,
      d = 1 + Math.sin(u) ** 2,
      [px, py] = [cx + (a * Math.cos(u)) / d, y - z * 0.26 - (b * 2 * Math.sin(u) * Math.cos(u)) / d]
    i ? ctx.lineTo(px, py) : ctx.moveTo(px, py)
  }
  ctx.stroke()
}
function pointer(p, th) {
  const { x, y, w, z } = p,
    mid = y - AXIS * z
  ctx.lineWidth = th
  ctx.beginPath()
  ctx.moveTo(x + 0.08 * z, mid)
  ctx.lineTo(x + w - 0.08 * z, mid)
  ctx.moveTo(x + w - 0.26 * z, mid - 0.17 * z)
  ctx.lineTo(x + w - 0.08 * z, mid)
  ctx.lineTo(x + w - 0.26 * z, mid + 0.17 * z)
  ctx.stroke()
}
function lessEqual(p, th) {
  const { x, y, w, z } = p,
    [l, r, mid] = [x + 0.1 * z, x + w - 0.1 * z, y - AXIS * z]
  ctx.lineWidth = th
  ctx.beginPath()
  ctx.moveTo(r, mid - 0.2 * z)
  ctx.lineTo(l, mid)
  ctx.lineTo(r, mid + 0.2 * z)
  ctx.moveTo(l, mid + 0.32 * z)
  ctx.lineTo(r, mid + 0.32 * z)
  ctx.stroke()
}
