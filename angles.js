// Circle, the fifth tab Angles in a circle: why the angle at the edge is half of the angle in the middle. Two points A and B on a
// circle and a third point P that looks at them: wherever P stands on one arc, it sees A and B under the same angle, and that is
// half of the arc. A diameter through P is the whole proof. The numbers and the film are in angles.mjs, the paper in
// anglesdraw.js. This file has the tab: the panel, the hands, the questions, the words and the program.
import { marks, words, ink, handle } from './paper.js'
import { $, formulaBox, measures, facts, layer, put } from './lesson.js'
import { begin, dial, bindDial, touch, playing, equals } from './calculus.js'
import {
  arc,
  parts,
  mod,
  put as place,
  setArc,
  plan,
  look,
  adopt,
  guesses,
  triangle,
  least,
  most,
  gap,
  shown,
  degrees,
  digitsOf,
  exactly,
  leave,
  freeAt,
} from './angles.mjs'
import { paint, planOf, waits, reach } from './anglesdraw.js'

const { abs, max, min, round, PI } = Math,
  [orange, teal, violet] = words,
  bold = (string, color) => `<b style="color:${color}">${string}</b>`

// What this tab adds to the state of the lesson: the places of A, B and P on the circle in degrees, the film time at which the
// picture rests (0 is the picture of the question), the film that a question asks for ('' is the whole story, a list of scenes
// is what a hand has taken over), the question that is open, whether a hand has moved a point, which point was moved last, and
// whether P has left the circle (`free`), and how far from the center it stands in radii (`dist`).
export const start = {
  A: 220,
  B: 320,
  P: 70,
  dist: 1,
  free: false,
  held: false,
  last: 'P',
  saw: 0,
  go: '',
  q: '',
  hinted: false,
}

const examples = {
  arcs: [
    'Arcs',
    [
      { name: 'Arc AB 100°, P on the long arc', A: 220, B: 320, P: 70 },
      { name: 'A and B 100° apart, P on the short arc', A: 220, B: 320, P: 250 },
      { name: 'Arc AB 60°', A: 240, B: 300, P: 90 },
      { name: 'Arc AB 140°', A: 200, B: 340, P: 90 },
      { name: 'AB a diameter', A: 210, B: 30, P: 100 },
    ],
  ],
}
let grips

// ── The tab ─────────────────────────────────────────────────────────────────
export function openAngles(s) {
  begin(s, {
    example: { A: 220, B: 320, P: 70, dist: 1, free: false, held: false, saw: 0, go: '', q: '' },
    examples,
    plain: 'Arc AB',
    label: 'Circle',
    title: (s) => (waits(s) ? 'Arc AB' : `Arc AB ${shown(arc(lookAt(s)).len, 1)}°`),
    still: true,
    look: () => ({
      tools: layer('free', 'Leave the circle', orange, s.free),
      tip: '',
      picture:
        'A circle with three points A, B and P on it. P looks at A and B along two lines, and its angle is colored. The arc between A and B that P does not stand on is teal. Later the film adds the center O, a diameter through P, and the equal angles of two triangles in orange and violet.',
      insight,
    }),
    panel: () => `<div id="numbers" class="angles"></div>
      <div class="cases" id="cases" role="group" aria-label="Where the center is"></div>
      <div class="params moves">${dial('mid', '∠AOB', least, most, 1, 1)}</div>`,
    bind,
    // P off the circle has no film: the picture of the proof is for points on the circle
    film: (s) => ({ name: 'Prove it', end: s.free ? 0 : planOf(s).end }),
    stops: (s) => (s.free ? [] : planOf(s).stops),
    update,
    adopt: (s) => adopt(s, planOf(s)),
    // An example is only a place for the three points, and the question that stands is not about it: the picture starts clean.
    // (a film that runs is taken over first, so the points are named again)
    leave: (s) =>
      touch(s, { A: s.A, B: s.B, P: s.P, saw: 0, go: '', q: '', free: false, dist: 1, held: false }),
    // A guess starts the film from the picture of the question, with the points that it is about, also if a hand has moved them.
    reveal: (s, task) => task.start(s),
    tasks,
  })
}
export const drawAngles = (s) => paint(s, grips)

const lookAt = (s) => look(s, planOf(s))
function bind(s) {
  for (const name of ['steady', 'level']) $('#state').classList.toggle(name, true)
  // the name of this tab is the longest of the bar, so on a phone, where the bar scrolls, it is brought into view
  setTimeout(() => {
    const bar = [...document.querySelectorAll('.tabs')].find((el) => el.clientWidth)
    bar?.querySelector('[aria-pressed="true"]')?.scrollIntoView?.({ block: 'nearest', inline: 'nearest' })
  }, 0)
  // the circle goes up to the top of the paper beside the buttons, so the paper needs no fade there
  $('#graph').parentElement.classList.toggle('bare', true)
  const set = (change) => touch(s, { held: false, ...change, own: true, hinted: true }),
    // the point that a hand moved lies on top of the others, so that a hand can take it again where it is held next to another
    move = (who, change) => set({ ...change, last: who }),
    // off the circle, P keeps its dot and its letter on the paper, and near the circle it is drawn to it
    fenced = (f) => {
      const dist = min(f.dist, reach(f.P))
      return { ...f, dist: abs(dist - 1) < 0.04 ? 1 : dist }
    }
  bindDial(
    s,
    'mid',
    () => arc(lookAt(s)).len,
    (n) => {
      if (n < least || n > most) return `Keep the angle between ${least}° and ${most}°.`
      set(setArc(lookAt(s), round(n * 10) / 10))
    },
    { most: 1000, text: (n) => String(shown(n, digitsOf(n))) },
  )
  // A hand takes the film over where it is, and the picture rests there while the bar says 0. The way back to the start has to
  // take the picture back as well.
  const back = $('#rewind').onclick,
    scrub = $('#progress').oninput
  $('#rewind').onclick = () => {
    s.saw = 0
    back()
  }
  $('#progress').oninput = (e) => {
    if (+e.target.value === 0) s.saw = 0
    scrub(e)
  }
  $('#free').onchange = (e) =>
    touch(s, { free: e.target.checked, dist: 1, saw: 0, held: false, own: true, hinted: true })
  // A case puts P where the center is inside the angle, on a side of it, or outside, and shows the end of that scene.
  $('#cases').onclick = (e) => {
    const id = e.target.closest('button')?.dataset.case,
      now = lookAt(s),
      { ids, stops, sp } = plan({ ...now, go: '' }),
      w = { side: sp.S, inside: sp.I, outside: sp.O }[id]
    if (ids.includes(id)) set({ go: '', P: mod(now.A + arc(now).dir * w), saw: stops[ids.indexOf(id)] })
  }
  const grip = (who, name) =>
    handle(
      `Point ${who}: ${name} Arrow keys move it by 1 degree around the circle, and with Shift by 5.`,
      marks[0],
      (x, y) => {
        if (Math.hypot(x, y) < 1e-6) return
        if (s.free && who === 'P') return move(who, fenced(freeAt(lookAt(s), x, y)))
        move(who, place(lookAt(s), who, (Math.atan2(y, x) * 180) / PI))
      },
      0.1,
    )
  grips = {
    A: grip('A', 'turn it around the circle.'),
    B: grip('B', 'turn it around the circle.'),
    P: grip('P', 'turn it around the circle.'),
  }
  for (const who of ['A', 'B', 'P'])
    grips[who].button.onkeydown = (e) => {
      const way = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key],
        now = lookAt(s)
      if (!way) return
      e.preventDefault()
      // off the circle, up and down move P away from the center and toward it
      if (s.free && who === 'P' && /Up|Down/.test(e.key)) {
        const r = now.dist + way * (e.shiftKey ? 0.2 : 0.05)
        return move(
          who,
          fenced(freeAt(now, r * Math.cos((now.P * PI) / 180), r * Math.sin((now.P * PI) / 180))),
        )
      }
      move(who, place(now, who, now[who] + way * (e.shiftKey ? 5 : 1), false))
    }
}

// ── Numbers and words ───────────────────────────────────────────────────────
// With whole degrees while things move, and the sign that says whether the number is exact
const num = (n, digits) => (digits ? shown(n, playing() ? 0 : digits) + '°' : degrees(n, playing())),
  sign = (...numbers) => equals(...numbers.map((n) => [n, digitsOf(n, playing())])),
  // a number of a tile or a row that is only close says so, as the formula does
  rough = (n) => (exactly(n, digitsOf(n, playing())) ? '' : '≈ ') + num(n)
function update(s) {
  const v = lookAt(s),
    { len } = arc(v),
    pa = parts(v),
    // P off the circle: the angle is measured, and the circle gives the one to compare it with
    off = s.free && v.dist !== 1 ? leave(v) : null,
    edge = off ? off.angle : len / 2,
    // a question that waits for a guess keeps back every number that would answer it
    waiting = waits(s),
    hold = (text) => (waiting ? '?' : text),
    center = { side: 'on a side of the angle', inside: 'inside the angle', outside: 'outside the angle' }[
      pa.kind
    ],
    place = off ? (off.inside > 0 ? 'inside the circle' : 'outside the circle') : 'on the circle',
    colored = (text, color) => `<span style="color:${color}">${text}</span>`
  let [formula, left, right, rows] = [
    `${colored(num(edge), orange)} ${sign(len, edge)} ½ · ${colored(num(len), teal)}`,
    ['At the edge ∠APB', rough(edge), orange],
    ['In the middle ∠AOB', rough(len), teal],
    [
      ['The center O is', center],
      ['Seen from the other arc', rough(180 - edge)],
    ],
  ]
  if (s.free) {
    const ref = off?.ref ?? len / 2
    formula = `${colored((off ? '≈ ' : '') + num(edge, off ? 1 : 2), orange)} ${off ? (off.inside > 0 ? '>' : '&lt;') : '='} ${colored(num(ref), teal)}`
    left = ['At the edge ∠APB', (off ? '≈ ' : '') + num(edge, off ? 1 : 2), orange]
    right = ['On the circle', num(ref), teal]
    rows = [
      ['P is', place],
      ['Difference', off ? '≈ ' + num(abs(edge - ref), 1) : '—'],
    ]
  }
  put(
    '#numbers',
    formulaBox(
      // the formula says what the angle is half of, and that is the answer of the first question: only the guess says half
      waiting ? colored('?', orange) : formula,
      // the letters get smaller for a long formula, so that it stays in its box
      Math.max(12, formula.replace(/<.*?>/g, '').replace(/&lt;/g, '<').length),
      'fixed',
    ) +
      `<div style="min-height:52px">${measures([left[0], hold(left[1]), left[2]], [right[0], hold(right[1]), right[2]])}</div>` +
      facts(...rows.map(([name, value]) => [name, hold(value)])) +
      `<span class="unseen" style="width:1px;height:1px;overflow:hidden;white-space:normal">${waiting ? '' : `${left[1]} at the edge, ${right[1]} ${s.free ? 'on the circle' : 'in the middle'}.`}</span>`,
  )
  // The slider and the circle switch come with the first guess, without moving anything: they would show the answer of the
  // open question.
  $('.moves').style.visibility = $('#tools').style.visibility = waiting ? 'hidden' : ''
  const full = plan({ ...v, go: '' }),
    // a button that cannot be pressed says why
    why = (id) =>
      waiting
        ? 'Comes after the guess'
        : s.free
          ? 'Only for P on the circle'
          : !full.ids.includes(id) || (id === 'side' && full.len > 180 - gap)
            ? 'Needs a shorter arc'
            : ''
  put(
    '#cases',
    [
      ['side', 'On a side'],
      ['inside', 'Inside'],
      ['outside', 'Outside'],
    ]
      .map(
        ([id, name]) =>
          `<button class="tool" data-case="${id}" aria-pressed="${!s.free && !waiting && pa.kind === id}"${why(id) ? ` disabled title="${why(id)}"` : ''}>${name}</button>`,
      )
      .join(''),
  )
  $('#free').checked = s.free
  return { state: caption(s, v, waiting, off), tip: '', code: anglesCode(s) }
}
// What the film says, in short sentences. A word that names a part of the picture has the color of that part, and every number
// is the one of the picture at this moment. The words follow the numbers: after a hand has taken the film over and moved P or B,
// the picture shows the case that the numbers make, which can be another one than the scene where the film stopped.
function caption(s, v, waiting, off) {
  const { len } = arc(v),
    edge = len / 2,
    pa = parts(v),
    [x, y] = [abs(pa.x), abs(pa.y)],
    [big, small] = [max(x, y), min(x, y)],
    n = (z) => degrees(z, playing()),
    eq = sign,
    // the diameter ends in B or A when the center is on a side of the angle
    name = y < 1e-7 ? 'PB' : x < 1e-7 ? 'PA' : 'PD',
    angle = bold('angle', orange),
    arcWord = bold('arc AB', teal),
    one = (z, color) => bold(n(z), color),
    say = (text) => `<span>${text}</span>`,
    // the angle is half of the arc, and 'about' half where the whole degrees of a film are a little off
    half = `${eq(len, edge) === '=' ? 'half' : 'about half'} of`,
    plain = say(
      `P looks at the ${arcWord}, ${n(len)}, and the ${angle} at P is ${half} it: ${one(edge, orange)}.`,
    )
  if (waiting) return say(`P looks at the ${arcWord}. Drag P along the circle and watch the ${angle}.`)
  if (s.held && !s.t)
    return say(
      `${gap}° apart at least: P cannot stand on A or on B, where the angle has no size, and A cannot stand on B.`,
    )
  if (s.free) {
    const [a1, r1, d1] = off
      ? [shown(off.angle, 1), shown(off.ref, 2), shown(abs(off.angle - off.ref), 1)]
      : []
    if (!off)
      return say(`P is on the circle: the angle is exactly ${one(edge, orange)}. Drag P inside or outside.`)
    const [V, W] = [off.from ?? 'A', off.other ?? 'B']
    if (!off.Q)
      return say(
        `Outside the circle the angle is smaller: ${bold(a1 + '°', orange)} against ${bold(r1 + '°', teal)} on the circle. No triangle here: AP and BP do not meet the circle again.`,
      )
    return say(
      off.inside > 0
        ? `Inside the circle. ${V}P goes on to Q on the circle, and ${bold('APB', orange)} is the outside angle of triangle PQ${W}: ${bold(a1 + '°', orange)} ≈ ${bold(r1 + '°', teal)} + ${bold(d1 + '°', violet)}, so it is larger.`
        : `Outside the circle. ${bold('AQB', teal)} is the outside angle of triangle QP${W}: ${bold(r1 + '°', teal)} ≈ ${bold(a1 + '°', orange)} + ${bold(d1 + '°', violet)}, so the angle at P is smaller.`,
    )
  }
  if (s.q === 'check' && !s.t && !s.saw)
    return say(
      `The sides 8, 15 and 16 in their circle. The side 16 cuts off the ${arcWord}, and P is the opposite corner.`,
    )
  const { scene } = v,
    // a hand has the film: the sentences are for what is on the paper now, and nobody rides or slides
    rest = !v.film,
    kind = pa.kind
  if (rest && !s.saw) return plain
  if (scene === 'ride') {
    if (rest) return plain
    return say(
      `P rides along the circle. The ${angle} stays ${one(edge, orange)}, ${half} the ${arcWord}, ${n(len)}.`,
    )
  }
  // the angle in the middle that two equal angles make, and the sums of a whole picture, in the words of the case of the numbers
  const twice = (a, which) =>
      `The ${bold('angle outside', orange)} at O is ${one(a, orange)} + ${one(a, orange)} ${eq(a, 2 * a)} ${one(2 * a, orange)}: twice the ${angle} ${which}.`,
    sums = {
      side: () => twice(big, 'at P'),
      inside: () =>
        `${one(x, orange)} + ${one(y, violet)} ${eq(x, y, edge)} ${one(edge, ink)} at P, and ${one(2 * x, orange)} + ${one(2 * y, violet)} ${eq(2 * x, 2 * y, len)} ${one(len, teal)} at O: twice.`,
      outside: () =>
        `This picture shows one case: the center is outside, so ${one(big, orange)} − ${one(small, violet)} ${eq(big, small, edge)} ${one(edge, ink)}.`,
    }
  if (scene === 'side' && x > 1e-7) {
    // the pieces of this scene are the angle APD and its twins: they are the angle at P only where the center is on a side of it
    const which = kind === 'side' ? 'at P' : 'APD'
    if (v.twice > 0.5) return say(twice(x, which))
    if (v.slideX > 0)
      return say(
        `The angles at P and at A fly to O and lie side by side: ${bold('twice', orange)} the angle ${which}.`,
      )
    if (v.equal > 0.3) return say(`Two equal radii make two equal angles: ${one(x, orange)} at P and at A.`)
    if (v.center < 0.5)
      return say(planOf(s).len < 172 ? 'P moves to where PB is a diameter.' : 'Draw the diameter through P.')
    return say(
      `${name} is a ${bold('diameter', ink)}, and O is its middle. OP and OA are radii: two equal sides.`,
    )
  }
  if (scene === 'inside' || scene === 'outside') {
    if ((scene === 'inside' ? v.sum : v.sumO) > 0.5) return say(sums[kind]())
    // a hand has moved P away from the case of this scene before the sums were there: only the whole is true
    if (rest && kind !== scene) return plain
    if (scene === 'inside')
      return say(
        v.equalB > 0.3
          ? `The same for B: ${one(y, violet)} at P and at B, and ${one(2 * y, violet)} at O.`
          : `The diameter through P cuts the ${angle} in two. Each part is the first case.`,
      )
    return say(
      v.away > 0.3
        ? `X and Y are the first case again: ${one(big, orange)} − ${one(small, violet)} ${eq(big, small, big - small)} ${one(big - small, ink)} at P, and ${one(2 * big, orange)} − ${one(2 * small, violet)} ${eq(2 * big, 2 * small, 2 * big - 2 * small)} ${one(2 * big - 2 * small, teal)} at O.`
        : `P moves on, and the center leaves the ${angle}.`,
    )
  }
  if (scene === 'half' && abs(len - 180) < 1e-6 && (v.right > 0.5 || v.middle > 0.5)) {
    // after 8, 15 and 16: why the angle was not 90°
    if (s.q === 'check' && v.right > 0.5 && !rest) {
      const t = triangle()
      return say(
        `A diameter makes ${one(90, orange)}. This circle has 2R ≈ ${shown(2 * t.R, 2)}, more than 16, so the side 16 gives ${shown(t.angle, 1)}°.`,
      )
    }
    return say(`AB is a diameter: ${one(180, teal)} in the middle, so ${one(90, orange)} at P, for every P.`)
  }
  if (scene === 'half' && !rest)
    return say(
      `Slide B to the end of the diameter through A: the ${arcWord} ${planOf(s).len > 180 ? 'shrinks' : 'grows'} to 180°.`,
    )
  return plain
}

// ── Questions ───────────────────────────────────────────────────────────────
// A question starts from a clean sheet: the picture of the question, with the points that it is about.
const asks = (change) => (s) =>
    touch(s, { saw: 0, go: '', q: '', free: false, dist: 1, held: false, ...change }),
  // a task says itself what to drag, so the picture does not have to
  home = { A: 220, B: 320, P: 70, hinted: true },
  hands = (s) => !s.t,
  tasks = [
    ...guesses.map((g) => ({
      key: g.key,
      says: () => g.says,
      chips: () => g.chips.map(([label, why, right]) => [label, why, right]),
      start: asks({
        go: g.go,
        q: g.key,
        ...(g.key === 'check' ? (({ A, B, P }) => ({ A, B, P }))(triangle()) : { A: g.A, B: g.B, P: g.P }),
      }),
    })),
    {
      says: () => 'Drag B until the angle at P is exactly 90°. Where does B stand?',
      start: asks(home),
      done: (s) =>
        hands(s) &&
        arc(s).len === 180 &&
        'AB is a diameter: 180° in the middle, so 90° at P, wherever P is. B is at the other end of the diameter from A.',
      solve: (s) => ({ ...setArc(s, 180), own: true }),
    },
    {
      says: () => 'Drag P across A or B, to the other arc. How does the angle at P change?',
      start: asks(home),
      done: (s) => {
        const { len } = arc(s)
        return (
          hands(s) &&
          len > 180 &&
          `P looks at the other arc now, ${shown(len)}°, and half of it is ${shown(len / 2)}°. Together: ${shown(180 - len / 2)}° + ${shown(len / 2)}° = 180°.`
        )
      },
      solve: (s) => {
        const { len, dir } = arc(s)
        return { P: mod(s.A + dir * (len / 2)), own: true }
      },
    },
    ...[1, -1].map((inside) => ({
      says: () =>
        `Press Leave the circle and drag P ${inside > 0 ? 'inside' : 'outside'} the circle. Is the angle at P larger or smaller than on the circle?`,
      // P starts at the side of the paper, where there is room outside the circle
      start: asks({ ...home, P: 20 }),
      done: (s) => {
        const off = s.free && leave(s)
        return (
          hands(s) &&
          off &&
          off.inside === inside &&
          (inside > 0
            ? `Inside the circle the angle is larger: ≈ ${shown(off.angle, 1)}° against ${shown(off.ref)}° on the circle. APB is the outside angle of the triangle PQ${off.other}.`
            : `Outside the circle the angle is smaller: ≈ ${shown(off.angle, 1)}° against ${shown(off.ref)}° on the circle.`)
        )
      },
      solve: () => ({ free: true, dist: inside > 0 ? 0.7 : 1.3, own: true }),
    })),
    {
      says: () => 'Make the angle at P exactly 35°. How large is the angle in the middle?',
      start: asks(home),
      done: (s) =>
        hands(s) &&
        arc(s).len === 70 &&
        '35° at the edge, 70° in the middle: the angle at the edge is half of it.',
      solve: (s) => ({ ...setArc(s, 70), own: true }),
    },
  ]

// ── Python ──────────────────────────────────────────────────────────────────
export function anglesCode(s) {
  const { len, dir } = arc(s),
    // four places on the arc that P stands on
    places = [0.1, 0.35, 0.65, 0.9].map((f) =>
      round(mod(s.A + dir * (len + gap + f * (360 - len - 2 * gap)))),
    ),
    list = places.join(', ')
  return `import sympy as sp

def point(d):
    return sp.Matrix([sp.cos(sp.rad(d)), sp.sin(sp.rad(d))])

def angle(P, A, B):  # the angle APB in degrees
    u, v = A - P, B - P
    return sp.N(sp.deg(sp.acos(u.dot(v) / (u.norm() * v.norm()))), 8)

# the places of A, B and P on the circle, in degrees (P is on it)
a, b, p = ${round(s.A * 1e6) / 1e6}, ${round(s.B * 1e6) / 1e6}, ${round(s.P * 1e6) / 1e6}
A, B, P = point(a), point(b), point(p)
arc = (b - a) % 360  # counter-clockwise from A to B
if (p - a) % 360 < arc:  # P stands on it,
    arc = 360 - arc  # so it looks at the other arc
print("the arc that P looks at:", round(arc, 6),
      " half of it:", round(arc / 2, 6))
print("the angle at P:", angle(P, A, B))

# P can stand anywhere on its arc, and the angle does not change
for place in [${list}]:
    print(place, angle(point(place), A, B))

# Why: wherever A, B and P stand on the circle, the angle in the
# middle is twice the angle at the edge. In cosines, that is
# cos AOB = 2 cos² APB − 1, and SymPy finds that for symbols
a1, b1, p1 = sp.symbols("a1 b1 p1", real=True)
u, v = point(a1) - point(p1), point(b1) - point(p1)
miss = 2 * u.dot(v) ** 2 / (u.dot(u) * v.dot(v)) - 1 - sp.cos(sp.rad(b1 - a1))
print("middle = 2 · edge, every place:", sp.trigsimp(sp.expand_trig(miss)) == 0)

# Thales: A and B at the ends of a diameter, and for every P
# the vectors PA and PB are at a right angle
t = sp.symbols("t", real=True)
P = sp.Matrix([sp.cos(t), sp.sin(t)])
A, B = sp.Matrix([-1, 0]), sp.Matrix([1, 0])
print("right angle:", sp.simplify((A - P).dot(B - P)) == 0)

# A triangle with the sides 8, 15 and 16 is not half of a rectangle
# in a circle with 16 as the diameter
K = sp.sqrt(sp.Rational(39 * 23 * 9 * 7, 16))  # Heron's formula
print("radius of its circle:", sp.N(8 * 15 * 16 / (4 * K), 5))
print("the angle opposite 16:", sp.N(sp.deg(sp.acos(sp.Rational(33, 240))), 5))`
}

// ── Reading ─────────────────────────────────────────────────────────────────
const insight = `<h2>Half of the arc</h2>
<p>Two points A and B cut a circle into two arcs. A third point P on the circle looks at A and B, and the angle APB is the same wherever P stands on one arc. It is <strong>half of the arc AB</strong> that P does not stand on. If that arc is 100°, the angle is 50°. The angle in the middle, AOB, is as large as the arc, so the angle at the edge is half of the angle in the middle. In books the angle at the edge is called the <strong>inscribed angle</strong> and the one in the middle the <strong>central angle</strong>, and this is the Inscribed Angle Theorem.</p>
<h2>Why: two radii</h2>
<p>Start with one side of the angle as a diameter, say PB. Then O is on PB, and OP and OA are radii, so they are equal. A triangle with two equal sides has two equal angles: x at P and x at A. The three angles of a triangle make 180°, and so do the inside angle at O and the angle outside it on the straight line PB. So the angle outside at O (the exterior angle of the triangle) is x + x = 2x, twice the angle at P. In the film, the angle at P slides along the diameter to O, and the angle at A turns half way round the middle of AO. They lie next to each other there.</p>
<h2>The center inside, the center outside</h2>
<p>Every other angle APB is cut by the diameter PD through P. If D is between A and B, the center is inside the angle. The base case for A and for B gives x + y at P and 2x + 2y at O, so the angle in the middle is twice the angle at the edge. If D is not between A and B, the center is outside the angle, and one piece is taken from the other: X − Y at P and 2X − 2Y at O, and again the angle in the middle is twice the angle at the edge. Both cases stand on the first one. Euclid proved all three in Book III of his Elements.</p>
<h2>The other arc</h2>
<p>From the short arc, P looks at the long way round. If A and B cut off 100°, the angle from the long arc is 50°, and from the short arc it is half of 260°, which is 130°. The two angles make 180°. The proof is the same, with an angle at O that is larger than 180°, and the center is then always inside the angle.</p>
<h2>A diameter</h2>
<p>If AB is a diameter, the arc is a half circle: 180° in the middle, and so 90° at the edge, wherever P is. That is Thales' theorem, which the puzzle uses in <a href="#pythagoras/puzzle" data-module="pythagoras/puzzle">Pythagorean theorem</a>. Its way back is also true, as the part on leaving the circle below shows: a corner that makes a right angle between two points A and B lies on the circle with the diameter AB, on both sides of AB. A triangle with the sides 8, 15 and 16 is not half of a rectangle in a circle with 16 as the diameter: its circle has a radius of about 8.0767, not 8, and its angle opposite 16 is about 82.1°, not 90°. With 8, 15 and 17 it works, because 8² + 15² = 17².</p>
<h2>Inside the circle, outside the circle</h2>
<p>Press Leave the circle and drag P off the circle. On the same side of AB, a point inside the circle sees A and B under a larger angle than the circle does, and a point outside sees a smaller one. The line AP meets the circle again in Q. From inside, the angle APB is the outside angle of the triangle PQB, so it is the angle AQB plus the angle at B. From outside, the angle AQB is the outside angle of the triangle QPB, so it is the angle APB plus the angle at B. So on that side of AB only the points of the circle see exactly half of the arc, and that is the way back of the theorem. For a few places far outside, neither AP nor BP meets the circle again. There the same idea works with another line, but the picture shows only the numbers. A carpenter's square works like that: slide its right angle between two nails, and the corner draws the half circle that has the two nails at the ends of its diameter.</p>
<h2>Where could this picture lie?</h2>
<p>One picture shows only one of the three cases. The center is inside the angle, on a side of it, or outside it, and each case needs its own step: add in one, take away in the other. The base case is the diameter, and the other two stand on it. A proof that looked at one picture only would not be a proof. Another thing that a picture hides: P cannot stand on A or on B, because there is no angle there, and the angle jumps from 50° to 130° (for an arc of 100°) when P goes across.</p>`
