// Proofs, the tab Chain rule, the numbers without a browser. Three rulers stand above each other: x, u = g(x) and y = f(u). A
// tiny step on the first ruler is stretched on its way to the second, and stretched again on its way to the third, so the
// stretchings multiply: Δy ÷ Δx = (Δy ÷ Δu) · (Δu ÷ Δx). The second stretching is read at u, where the piece lands, and not at x.
// The films are pure functions of the time, so that a picture can be stopped, dragged and drawn again at any moment.
import { ease } from './paper.js'
import { slopeAt } from './numeric.mjs'

const { abs, min, max } = Math,
  real = Number.isFinite

// ── The step through two rulers ─────────────────────────────────────────────
// The pieces that a step dx at x makes on the three rulers. Differences of two values: a function is never asked for more than its
// value at the two ends of a piece. Δu can be 0 although dx is not (x² from −0.5 to 0.5). Then Δy ÷ Δu is 0 ÷ 0, which has no value,
// and the page shows no number for it. A difference that is only what rounding leaves of 0 counts as 0, too.
export function steps(g, f, x, dx) {
  const [u0, u1] = [g(x), g(x + dx)],
    [y0, y1] = [f(u0), f(u1)],
    ok = [u0, u1, y0, y1].every(real),
    [du, dy] = [u1 - u0, y1 - y0],
    flat = ok && abs(du) < 1e-14 * (1 + abs(u0) + abs(u1))
  return {
    x,
    dx,
    u0,
    u1,
    y0,
    y1,
    du: flat ? 0 : du,
    dy,
    ok,
    flat,
    first: flat ? 0 : du / dx,
    second: flat ? null : dy / du,
    whole: dy / dx,
  }
}
const trouble = {
  corner: 'has a corner',
  jump: 'jumps',
  steep: 'is infinitely steep',
  end: 'ends',
  none: 'has no value',
}
// What the two stretchings head for when dx goes to 0: the slope of g at x and the slope of f at u. Or the reason why a function
// has no slope there, and then the page claims nothing about a limit. `exact` are the formulas of the two slopes.
export function heads(g, f, x, exact = []) {
  const u = g(x),
    first = slopeAt(g, x),
    second = first.kind === 'smooth' ? slopeAt(f, u) : null,
    kinds = [first, second],
    bad = kinds.findIndex((k) => k && k.kind !== 'smooth')
  if (bad >= 0) return { ok: false, why: `${'gf'[bad]} ${trouble[kinds[bad].kind]}`, at: bad ? u : x }
  const [a, b] = kinds.map(({ slope }, i) => {
    const e = exact[i]?.(i ? u : x)
    return real(e) && abs(e - slope) < 1e-3 * (1 + abs(e)) ? e : slope
  })
  return { ok: true, first: a, second: b, whole: a * b, u }
}

// ── The film ────────────────────────────────────────────────────────────────
// Four scenes, and "One step" stops at the end of each: the piece goes down through the two rulers and gets longer and shorter,
// the step shrinks and the stretchings settle, the two threads become one, and x walks along the ruler. Where a function has no
// slope there is nothing to settle, so the film ends after the step has shrunk and claims nothing. A film has no walk where there
// is no other place with slopes to walk to.
const lengths = { pass: 7.2, smaller: 6, together: 5.2, along: 10 }
// The picture of the question dissolves into the first scene in this time, and the step falls this far.
export const opening = 0.6,
  closest = 0.001
export function plan(ok = true, slope = true, walks = 0, big = 0.5) {
  const ids = !ok
      ? []
      : !slope
        ? ['pass', 'smaller']
        : ['pass', 'smaller', 'together', ...(walks ? ['along'] : [])],
    start = {},
    stops = []
  let at = opening
  for (const id of ids) {
    start[id] = at
    stops.push((at = +(at + lengths[id]).toFixed(2)))
  }
  return { ids, start, stops, end: ids.length ? at : 0, from: big }
}
// The scene that this moment belongs to. A stop belongs to the scene that ends there.
export const sceneAt = (p, t) => p.stops.filter((stop) => stop < t - 1e-9).length
// Everything the picture needs at the film time t, each a number from 0 to 1 that says how far it has come
export function frame(p, t) {
  const at = (id, from, to) =>
    id in p.start ? ease(t, p.start[id] + from * lengths[id], p.start[id] + to * lengths[id]) : 0
  return {
    // the piece goes down to the u ruler, where its first stretching shows, and the place where f is read lights up; then it goes
    // down to the y ruler
    hop: at('pass', 0.1, 0.38),
    one: at('pass', 0.34, 0.46),
    read: at('pass', 0.46, 0.58),
    hop2: at('pass', 0.58, 0.86),
    two: at('pass', 0.82, 0.94),
    // how far the step has fallen on its way to 0.001, and what the stretchings head for
    glide: at('smaller', 0.08, 0.92),
    aim: at('smaller', 0.8, 0.98),
    // the two threads become one, and the two numbers fly into their product
    merge: at('together', 0.06, 0.5),
    fly: at('together', 0.34, 0.74),
    whole: at('together', 0.7, 0.88),
    // x walks along its ruler, and the picture does not mind: only the pieces and the numbers
    along: at('along', 0, 0.05) * (1 - at('along', 0.95, 1)),
    walk: at('along', 0.05, 0.95),
  }
}
// The step that a film starts from: the biggest of a few for which no piece is much shorter than the longest one, so that a ruler that
// stretches a lot does not push the other pieces out of the picture. A step that people have set and that is big stays.
export const bigStep = (model) =>
  [0.5, 0.2, 0.1, 0.05, 0.02, 0.01].find((dx) => {
    const { du, dy } = model(dx),
      long = [dx, du, dy].map(abs)
    return min(...long.filter((n) => n > 1e-12 * max(...long))) > max(...long) / 12
  }) ?? 0.01
export const from = (s, p) => (s.dx >= 0.25 ? s.dx : p.from)
// The step falls on a scale of powers of ten. It has two digits, so that it is a number to read.
export const stepAt = (s, p, glide) => +(from(s, p) * (closest / from(s, p)) ** glide).toPrecision(2)
// The places that the walk visits, one on each side of x, where both functions have a slope
export const visits = (x, [low, high], can) =>
  [-1, 1].map((w) => x + w).filter((c) => c >= low && c <= high && can(c))
// Where x is at the share p of the walk: from x to the first place, to the second, and home. It rests at every place.
export function walkTo(x, places, p) {
  const all = [x, ...places, x],
    moves = all.length - 1,
    go = 0.6 / moves,
    pause = moves > 1 ? 0.4 / (moves - 1) : 0,
    i = min(moves - 1, Math.floor(p / (go + pause + 1e-12)))
  const from_ = i * (go + pause)
  return all[i] + (all[i + 1] - all[i]) * ease(p, from_, from_ + go)
}
// What the paper shows: at rest the frame of `seen`, in a film that frame dissolves into the frame of the film time. Where a question
// with answers is open, 0 is the picture of the question. Otherwise the rest before any film is the picture after the first scene,
// so that the hands have pieces to move.
export function look(s, p, places = []) {
  const at = s.seen || (s.ask in guesses ? 0 : (p.start.smaller ?? 0)),
    home = frame(p, min(at, p.end)),
    scene = s.seen ? p.ids[min(p.ids.length - 1, sceneAt(p, s.seen))] : ''
  if (!s.t) return { ...home, p, x: s.x, dx: s.dx, film: false, rest: 1, scene }
  const w = ease(s.t, 0, opening),
    to = frame(p, s.t),
    mixed = Object.fromEntries(Object.keys(to).map((k) => [k, home[k] + (to[k] - home[k]) * w]))
  return {
    ...mixed,
    p,
    x: places.length && to.walk ? walkTo(s.x, places, to.walk) : s.x,
    // a step is a power of ten, so it goes from one to the other on that scale too
    dx: +(s.dx * (stepAt(s, p, to.glide) / s.dx) ** w).toPrecision(2),
    film: true,
    rest: 1 - w,
    scene: p.ids[min(p.ids.length - 1, sceneAt(p, s.t))],
  }
}
// What a hand takes over from the film: the moment where the picture rests, and the place and the step that the film has come to.
export const adopt = (s, p, places) => {
  const v = look(s, p, places)
  return { seen: +s.t.toFixed(2), x: +v.x.toPrecision(12), dx: v.dx }
}

// ── What a guess shows ──────────────────────────────────────────────────────
// Answers to choose from: [answer, why, true if right, what it stands for]. What it stands for is a stretching (the gray piece on a
// ruler is that many times as long as the step), a place on a ruler (a ring), or a number that is no place at all. Every wrong
// answer is a typical mistake, and the numbers in its reason can be checked: dx = 0.01 and the exact values are in chain.test.mjs.
const pieceOn = (row, factor, key) => ({ row, factor, key }),
  ringOn = (row) => ({ ring: row })
export const guesses = {
  u: {
    says: 'u is x squared. At x = 1.5, x moves by 0.01. About how far does u move?',
    chips: [
      [
        '0.01',
        'That is the step of x. u stretches it by 2x = 3: for the step 0.01 it moves 0.0301. Only at x = 0.5 is 2x = 1.',
        false,
        pieceOn(1, 1, '× 1'),
      ],
      [
        '0.0225',
        'That is u times 0.01, 2.25 · 0.01. The stretching is 2x = 3, not u: for the step 0.01, u moves 0.0301.',
        false,
        pieceOn(1, 2.25, '× 2.25'),
      ],
      [
        '0.03',
        'Yes: u moves 0.0301, about 3 times as far as x. The stretching of x² is 2x = 3 at x = 1.5.',
        true,
        pieceOn(1, 3, '× 3'),
      ],
      [
        '0.015',
        'That is x times 0.01, 1.5 · 0.01. The stretching is 2x = 3, so u moves about 0.03: exactly 0.0301.',
        false,
        pieceOn(1, 1.5, '× 1.5'),
      ],
    ],
  },
  slope: {
    says: 'The first stretching is 3, the second is 0.2. What is the slope of y?',
    chips: [
      [
        '3.2',
        'Stretchings multiply, they do not add: 3 · 0.2 = 0.6. For the step 0.01, y moves about 0.006, not 0.032.',
        false,
        pieceOn(2, 3.2),
      ],
      [
        '3',
        'That is only the first stretching. The second one shrinks the piece to 0.2 of it: 3 · 0.2 = 0.6.',
        false,
        pieceOn(2, 3),
      ],
      [
        '0.2',
        'That is only the second stretching. The step was stretched by 3 on its way to u: 3 · 0.2 = 0.6.',
        false,
        pieceOn(2, 0.2),
      ],
      [
        '0.6',
        'Yes: the step 0.01 becomes 0.0301 on u and about 0.006 on y. The slope is 3 · 0.2 = 0.6.',
        true,
        pieceOn(2, 0.6),
      ],
    ],
  },
  read: {
    says: 'The second stretching is f′. Where is f′ read: at x = 1.5, u = 2.25, y = 2.5 or 3?',
    chips: [
      [
        '1.5',
        'At x = 1.5, f would stretch by about 0.2132, and 3 · 0.2132 ≈ 0.6396. The piece is not at x any more.',
        false,
        ringOn(0),
      ],
      [
        '2.25',
        'Yes: the piece lands on u = 2.25, where f stretches by 1 ÷ (2√6.25) = 0.2. At x = 1.5 it would be about 0.2132.',
        true,
        ringOn(1),
      ],
      [
        '2.5',
        'y = 2.5 is where the piece ends, after f has acted. At 2.5, f would stretch by about 0.1961, not 0.2.',
        false,
        ringOn(2),
      ],
      [
        '3',
        '3 is how much g stretches. f′ is read where the piece lands, u = 2.25, not at 3: f′(3) would be about 0.189.',
        false,
        { off: 3, row: 1 },
      ],
    ],
  },
  minus: {
    says: 'The first stretching is 3. The second turns the piece around and stretches it by 2. What is the slope of y?',
    chips: [
      [
        '6',
        'That forgets the turn. The second stretching runs backwards, so it is −2, and 3 · (−2) = −6.',
        false,
        pieceOn(2, 6),
      ],
      [
        '−6',
        'Yes: the step grows to 3 times as long, then turns around and doubles: 3 · (−2) = −6.',
        true,
        pieceOn(2, -6),
      ],
      [
        '−2',
        'That is only the second stretching. The first one stretches the step by 3 before: 3 · (−2) = −6.',
        false,
        pieceOn(2, -2),
      ],
      [
        '1',
        'That adds 3 + (−2). Stretchings multiply: for the step 0.01, y moves −0.0602, not +0.01.',
        false,
        pieceOn(2, 1),
      ],
    ],
  },
  flat: {
    says: 'At x = 0 the first stretching is 0, because x² is flat there. The second, of sin u at u = 0, is 1. What is the slope of y?',
    chips: [
      [
        '0',
        'Yes: for the step 0.001, u moves 0.000001 and y about as much, so Δy ÷ Δx ≈ 0.001. It heads for 0 · 1 = 0.',
        true,
        pieceOn(2, 0),
      ],
      [
        '1',
        'That is only the second stretching. The first one squashes the step to nothing before: 0 · 1 = 0.',
        false,
        pieceOn(2, 1),
      ],
      [
        'none',
        'A slope exists: Δy ÷ Δx ≈ 0.001 for the step 0.001 and ≈ 0.0001 for 0.0001. It heads for 0.',
        false,
        { text: 'none', row: 2 },
      ],
    ],
  },
  sine: {
    says: 'u = x² and y = sin u in radians. At x = 1.5 the first stretching is 3. What is the slope of y, to two decimals?',
    chips: [
      [
        '0.21',
        'That reads cos at x = 1.5, not at u = 2.25: 3 · cos(1.5) ≈ 0.212. The second stretching is read at u.',
        false,
        pieceOn(2, 0.21221160500310873),
      ],
      [
        '−1.88',
        'Yes: 3 · cos(2.25) ≈ 3 · (−0.62817) ≈ −1.8845. It is read at u = 2.25, and its minus sign turns the piece.',
        true,
        pieceOn(2, -1.8845208681682173),
      ],
      [
        '−0.63',
        'That is cos(2.25) alone, the second stretching. The step has been stretched by 3 before: 3 · (−0.628).',
        false,
        pieceOn(2, -0.6281736227227391),
      ],
      [
        '3',
        'That is only the first stretching. The second one turns the piece around and shrinks it: cos(2.25) ≈ −0.628.',
        false,
        pieceOn(2, 3),
      ],
    ],
  },
}
