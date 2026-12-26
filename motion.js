// Calculus, the tab Motion: a car drives on a straight road while the graphs of its position, its velocity and its
// acceleration draw themselves. Velocity is the slope of the position graph, and the area under the velocity is how far
// the car is from where it started. The model and the film are in motionfilm.js, the paper in motiondraw.js, the
// numbers without a browser in motion.mjs.
import { marks, words, clamp, handle, narrow, calm } from './paper.js'
import { $, layer, measures, facts, put } from './lesson.js'
import { derive, write, python } from './functions.mjs'
import { slopeAt } from './numeric.mjs'
import { motion as bank } from './guesses.mjs'
import { drawMotion, useGrips } from './motiondraw.js'
import { figures, verdict, way } from './motion.mjs'
import { model, problemOf, plan, look, stops, adopted, intro, outro } from './motionfilm.js'
import {
  known,
  field,
  dial,
  bindField,
  bindDial,
  bindLayer,
  begin,
  touch,
  turn,
  nice,
  small,
  equals,
  playing,
  guessing,
  pythonNumber,
  rugged,
} from './calculus.js'

export { drawMotion }
const { abs, max, PI } = Math,
  real = Number.isFinite

// `typing` is what people type: the position s(t), or the velocity v(t) together with the position s(0) at the start.
// The time of the cursor is `x0`, between `from` and `to`.
export const start = { typing: 'position', s0: 0, accel: false, areas: true, tangent: true }

// ── Examples ────────────────────────────────────────────────────────────────
// Every example that has a question with answers to choose from has the name of its bank in guesses.mjs.
const car = (name, text, to, x0, more = {}) => ({
    name,
    text,
    from: 0,
    to,
    x0,
    typing: 'position',
    s0: 0,
    ...more,
  }),
  examples = {
    position: [
      'Type the position s(t)',
      [
        car('t³ − 6t² + 9t', 't³ − 6t² + 9t', 5, 1.5),
        car('4 sin(t)', '4sin(t)', 2 * PI, 1),
        car('t² − 4t', 't² − 4t', 5, 1),
        car('t·e^(−t)', 't·e^(−t)', 6, 0.5),
      ],
    ],
    sliders: ['With sliders', [car('a·t² + b·t + c', 'a·t² + b·t + c', 6, 1, { a: -1, b: 6, c: 0 })]],
    velocity: [
      'Type the velocity v(t)',
      [
        car('t² − 4t + 3, s(0) = 2', 't² − 4t + 3', 4, 2, { typing: 'velocity', s0: 2 }),
        car('6 − 2t, s(0) = 0', '6 − 2t', 6, 1, { typing: 'velocity', s0: 0 }),
      ],
    ],
    trouble: [
      'Special cases',
      [
        car('Corner: |t − 2|', '|t − 2|', 4, 1),
        car('No position: 1/t', '1/t', 2, 1, { from: -1 }),
        car('Standing still: 3', '3', 4, 1),
      ],
    ],
  },
  asks = {
    't³ − 6t² + 9t': 'cubic',
    '4sin(t)': 'sine',
    't² − 4t': 'parabola',
    't·e^(−t)': 'decay',
    'a·t² + b·t + c': 'throw',
    '|t − 2|': 'corner',
    3: 'still',
    't² − 4t + 3': 'area',
    '6 − 2t': 'back',
  },
  listed = Object.values(examples).flatMap(([, list]) => list),
  same = ['text', 'typing', 'from', 'to', 's0', 'a', 'b', 'c']
// The question with answers to choose from that belongs to this example, as long as nothing has been changed
const bankOf = (s) => {
    const example = listed.find((e) => same.every((key) => !(key in e) || e[key] === s[key]))
    return example && asks[example.text]
  },
  asked = (s) => bank[bankOf(s)],
  // What a question wants to know, and the numbers of the panel that would tell it before anybody has guessed
  hides = { sine: 'distance', parabola: 'distance', still: 'distance', area: 'place', back: 'place' }

// ── Words ───────────────────────────────────────────────────────────────────
// The formulas of this lesson are in t.
const inT = (text) => text.replace(/(?<![a-z])x(?![a-z])/g, 't'),
  sign = (n) => (n > 0 ? 'positive' : 'negative'),
  // A number and its sign: = if the digits are all of it, ≈ if not. What the digits leave of 0 is written as 0, not as a
  // power of ten that a film would flash, and big numbers have no decimals.
  figure = (n, digits) => {
    const d = abs(n) >= 1e5 ? 0 : digits,
      least = 10 ** -d
    return [abs(n) >= 1e-12 && abs(n) < least ? '≈' : equals([n, d]), small(n, d, least)]
  },
  say = (name, n, digits = 2) => `${name} ${figure(n, digits).join(' ')}`,
  // Only a rounded number has a sign in front of it.
  plain = (n, digits) => {
    const [eq, text] = figure(n, digits)
    return (eq === '≈' ? '≈ ' : '') + text
  },
  meters = (n, digits = 3) => plain(n, digits) + ' m'

// What v and a are at the time t, with the reason when one of them does not exist
function reading(s, m, t) {
  const velocity = s.typing === 'velocity',
    first = velocity ? { kind: real(m.vel(t)) ? 'smooth' : 'none' } : slopeAt(m.pos, t),
    second = slopeAt(m.vel, t)
  return {
    position: m.pos(t),
    // At a point where the formula of v has no value, such as t·|t| at 0, the slope of the numbers still says what v is.
    v: first.kind === 'smooth' ? { kind: 'smooth', value: real(m.vel(t)) ? m.vel(t) : first.slope } : first,
    a: second.kind === 'smooth' && real(m.acc(t)) ? { kind: 'smooth', value: m.acc(t) } : second,
  }
}
const why = {
  corner: 'has a corner',
  jump: 'jumps',
  steep: 'is vertical',
  none: 'does not exist',
  end: 'ends',
}
// A backwards car has a speed that is not its velocity, and the sentence says so.
const speed = (v) => (v < 0 ? `. The speed is ${plain(-v, 2)} m/s` : '')
// The sentence under the picture when nothing moves
function badge(s, m, t, r) {
  if (r.v.kind !== 'smooth')
    return s.typing === 'velocity'
      ? `v does not exist at t = ${nice(t, 2)}`
      : `s ${why[r.v.kind]} at t = ${nice(t, 2)}, so v does not exist here`
  const [v, a] = [r.v.value, r.a.kind === 'smooth' ? r.a.value : NaN],
    found = m.list.find(({ at }) => abs(at - t) < 1e-6)
  switch (verdict(v, a, 1e-9)) {
    case 'rest':
      return `v = 0: at rest${top(s).v <= 1e-9 ? '' : ' for a moment'}${found?.kind === 'turn' ? ', and the car turns around' : found?.kind === 'rest' ? ', and it goes on the same way' : ''}`
    case 'steady':
      return `v is ${sign(v)} and a is 0, so the speed is not changing now`
    case 'faster':
      return `Speeding up: v and a are both ${sign(v)}${speed(v)}`
    case 'slower':
      return `Slowing down: v is ${sign(v)} and a is ${sign(a)}${speed(v)}`
    default:
      return `a does not exist at t = ${nice(t, 2)}, so we cannot say if the speed changes`
  }
}
// One sentence for every moment of the film
function caption(s, m, v) {
  const p = plan(s)
  // A phone has room for one line of about 44 letters. A longer caption would make the paper shrink for a while.
  if (v.t < intro) return 'The car drives. Its position is s(t).'
  if (v.out >= 0)
    return v.out < outro.morph
      ? 'Displacement adds the legs, with signs.'
      : v.out < outro.away
        ? 'Distance adds the sizes of the legs.'
        : 'Displacement has a sign. Distance has none.'
  if (v.stop >= 0) {
    const { kind } = p.legs[v.stop]
    return kind === 'turn'
      ? 'v = 0: the car stops and turns around.'
      : kind === 'rest'
        ? 'v = 0: the car stops, then drives on.'
        : 'The car turns at once: v does not exist.'
  }
  const leg = m.legs.find(({ to }) => v.tau <= to + 1e-9) ?? m.legs.at(-1),
    i = m.legs.indexOf(leg)
  if (i === 0) return 'Position is height. Velocity is slope.'
  return abs(leg.d) < 1e-9
    ? 'The car stays where it is.'
    : leg.d < 0
      ? 'Backwards: negative v, negative area.'
      : 'Forwards: positive v, positive area.'
}

// ── The tab ─────────────────────────────────────────────────────────────────
const { name: _, ...first } = examples.position[1][0]
export function openMotion(s) {
  begin(s, {
    letter: 't',
    example: first,
    examples,
    label: 'Car',
    row: `<label for="fx" id="fname">s(t) =</label><input id="fx" aria-describedby="oops" autocomplete="off" autocapitalize="off" spellcheck="false">`,
    stops,
    look: () => ({
      tools:
        '<button class="tool" id="typing"></button>' +
        layer('accel', 'Acceleration', marks[0], s.accel) +
        layer('areas', 'Areas', marks[2], s.areas) +
        layer('tangent', 'Tangent', marks[0], s.tangent),
      tip: 'Drag the time handle',
      picture:
        'A road with a car, and below it the graphs of position, velocity and acceleration against time. A line through all of them marks the time. The car, its velocity arrow and the dots on the graphs all show the same moment.',
      insight,
    }),
    panel: () =>
      `<div class="fields">${field('from', 'from')}${field('to', 'to')}${field('s0', 's(0)').replace('class="field"', 'class="field" id="start"')}</div>
      <div id="numbers"></div>
      <div class="params slim">${dial('when', 'Time t', 0, 1, 0.001, 0)}</div>`,
    bind,
    film: (s) => ({ name: 'Drive', end: plan(s).end }),
    update,
    adopt: (s) => ({ x0: adopted(s) }),
    tasks,
  })
}
function bind(s) {
  const check = (id, n) => {
    const [low, high] = id === 'from' ? [n, s.to] : [s.from, n]
    if (!(low < high))
      return id === 'from'
        ? 'The start has to be smaller than the end.'
        : 'The end has to be larger than the start.'
    if (high - low < 0.2) return 'Leave some room between the start and the end.'
    if (high - low > 100) return 'A drive can last up to 100 seconds.'
    touch(s, { [id]: n, own: true })
  }
  for (const id of ['from', 'to'])
    bindField(
      s,
      id,
      () => nice(s[id]),
      (n) => check(id, n),
    )
  bindField(
    s,
    's0',
    () => nice(s.s0),
    (n) => touch(s, { s0: n, own: true }),
  )
  bindDial(
    s,
    'when',
    () => look(s).tau,
    (t) => {
      if (t < s.from || t > s.to) return `Stay between ${nice(s.from, 2)} and ${nice(s.to, 2)}.`
      touch(s, { x0: +t.toFixed(2) })
    },
    {
      scale: (t) => (t - s.from) / (s.to - s.from),
      back: (p) => +(s.from + p * (s.to - s.from)).toFixed(2),
      text: (t) => nice(playing() && abs(t) < 0.005 ? 0 : t, playing() ? 2 : 4),
    },
  )
  $('#typing').onclick = () =>
    turn(s, { typing: s.typing === 'velocity' ? 'position' : 'velocity', own: true })
  for (const id of ['accel', 'areas', 'tangent']) bindLayer(s, id)
  useGrips([handle('Time', marks[0], (t) => touch(s, { x0: clamp(s.from, +t.toFixed(2), s.to) }), 0.05)])
}

// The formula of a function of t, if it is short
const formula = (tree, name) => {
  const text = inT(write(tree))
  return text.length <= 17 ? `${name}(t) = ${text}` : null
}
// Does the film run? A film that starts on a phone, where the paper has scrolled out of sight, brings it back.
let rolling = false
function update(s) {
  const m = model(s),
    v = look(s)
  s.x0 = clamp(s.from, s.x0, s.to)
  if (playing() && !rolling && narrow())
    $('section.drawing').scrollIntoView?.({ block: 'nearest', behavior: calm.matches ? 'auto' : 'smooth' })
  rolling = playing()
  put('#typing', s.typing === 'velocity' ? 'Type s(t)' : 'Type v(t)')
  $('#start').hidden = s.typing !== 'velocity'
  put('#start span', `s(${nice(s.from, 2)})`)
  $('#fname').textContent = s.typing === 'velocity' ? 'v(t) =' : 's(t) ='
  if (m.problem) {
    put('#numbers', measures(['Displacement', '—', words[2]], ['Distance traveled', '—', words[1]]))
    return { state: m.problem, warn: true, tip: '', code: motionCode(s) }
  }
  // A film that plays is about to say something else, so two digits are enough. At rest, there are three.
  const t = v.tau,
    r = reading(s, m, t),
    { displacement, distance } = figures(m.pos, m.legs, s.from, t),
    digits = playing() ? 2 : 3,
    time = nice(t, digits),
    { own } = known(s),
    velocity = s.typing === 'velocity',
    // Before somebody has guessed, the number that answers the question waits behind a question mark, until the film has
    // driven it and adds up the legs on its slip.
    secret = guessing(s) && v.out < 0 && hides[bankOf(s)],
    row = (dt, name, value, unit, color, hidden = false) => [
      dt,
      `<span style="color:${color}">${
        hidden ? `${name} = ?` : real(value) ? `${say(name, value, digits)} ${unit}` : `${name} = —`
      }</span>`,
    ],
    boxes = [
      ['Displacement', secret === 'place' ? '?' : meters(displacement, digits), words[2]],
      ['Distance traveled', secret === 'distance' ? '?' : meters(distance, digits), words[1]],
    ],
    spoken = [
      ['s', r.position, 'meters'],
      ['v', r.v.kind === 'smooth' ? r.v.value : NaN, 'meters per second'],
      ['a', r.a.kind === 'smooth' ? r.a.value : NaN, 'meters per second squared'],
    ].map(([name, value, unit]) =>
      !real(value)
        ? `${name}(${time}) does not exist`
        : `${name}(${time}) ${name === 's' && secret === 'place' ? '= ?' : figure(value, digits).join(' ')} ${unit}`,
    )
  put(
    '#numbers',
    facts(
      row('Position', 's', r.position, 'm', words[2], secret === 'place'),
      row(
        (velocity ? formula(own, 'v') : formula(derive(own), 'v')) ?? 'Velocity',
        'v',
        r.v.kind === 'smooth' ? r.v.value : NaN,
        'm/s',
        words[0],
      ),
      row(
        (velocity ? formula(derive(own), 'a') : formula(derive(derive(own)), 'a')) ?? 'Acceleration',
        'a',
        r.a.kind === 'smooth' ? r.a.value : NaN,
        'm/s²',
        words[0],
      ),
    ) + measures(...boxes),
  )
  // People who listen hear the numbers after the caption, when a hand has changed something. In a film, the caption is enough.
  const heard = playing()
      ? ''
      : `<span class="unseen">. ${spoken.join(', ')}. ${boxes.map(([name, text]) => `${name} ${text}`).join(', ')}</span>`,
    state = (s.t ? caption(s, m, v) : badge(s, m, t, r)) + heard
  return { state, warn: false, tip: 'Drag the time handle', code: motionCode(s) }
}

// ── Questions ───────────────────────────────────────────────────────────────
const places = (s) => Array.from({ length: 401 }, (_, i) => s.from + ((s.to - s.from) * i) / 400),
  // v and a at many times, without the times where one of them does not exist
  rows = (s) => {
    const m = model(s)
    return (m.rows ??= places(s)
      .map((t) => ({ t, v: m.vel(t), a: m.acc(t) }))
      .filter(({ v, a }) => real(v) && real(a)))
  },
  // "Not tiny" is a share of the largest v and a, so that it means something for every function
  top = (s) => {
    const m = model(s)
    return (m.top ??= {
      v: max(1e-9, ...rows(s).map((r) => abs(r.v))),
      a: max(1e-9, ...rows(s).map((r) => abs(r.a))),
    })
  },
  strong = (s, r, both = true) =>
    real(r.v) && real(r.a) && abs(r.v) > 0.05 * top(s).v && (!both || abs(r.a) > 0.05 * top(s).a),
  find = (s, test, both) => rows(s).filter((r) => strong(s, r, both) && test(r)),
  best = (s, test) =>
    find(s, test).reduce((one, r) => (!one || abs(r.v * r.a) > abs(one.v * one.a) ? r : one), null),
  // The cursor with v and a, when a hand holds it
  here = (s) => {
    const m = model(s)
    return !s.t && { t: s.x0, v: m.vel(s.x0), a: m.acc(s.x0) }
  },
  hold = (s, test, both) => {
    const r = here(s)
    return r && strong(s, r, both) && test(r) && r
  },
  // A stop of this kind that the cursor is on, as well as a hand can tell
  stopAt = (s, kinds) =>
    !s.t && model(s).list.find((e) => kinds.includes(e.kind) && abs(e.at - s.x0) <= 0.04 * (s.to - s.from)),
  both = (m) => ({
    displacement: m.legs.reduce((all, { d }) => all + d, 0),
    distance: m.legs.reduce((all, { d }) => all + abs(d), 0),
  })
// The moments where the velocity is the average velocity of the whole drive, if there is a smooth drive: the Mean Value Theorem
const average = (s) => {
    const m = model(s)
    return (m.mean ??= (() => {
      const avg = (m.pos(s.to) - m.pos(s.from)) / (s.to - s.from),
        list = [],
        f = (t) => m.vel(t) - avg
      if (m.list.some(({ kind }) => kind === 'corner')) return { avg, list }
      const all = places(s)
      all.slice(1).forEach((b, i) => {
        let [l, r] = [all[i], b]
        if (!(real(f(l)) && real(f(r)) && f(l) * f(r) < 0)) return
        for (let k = 0; k < 50; k++) f((l + r) / 2) * f(l) > 0 ? (l = (l + r) / 2) : (r = (l + r) / 2)
        list.push((l + r) / 2)
      })
      return { avg, list }
    })())
  },
  range = (s) => {
    const list = rows(s).map((r) => r.v)
    return max(1e-9, Math.max(...list) - Math.min(...list))
  }
const tasks = [
  {
    first: true,
    when: (s) => !!model(s).problem,
    says: () => 'The car cannot be there. Can you change the times, so that it can?',
    done: (s) => !model(s).problem && 'Now the car can drive: there is a position at every time.',
    solve: (s) => {
      const [from, to] =
        [
          [0, 5],
          [0.5, 5],
          [1, 4],
          [1, 5],
          [2, 6],
          [0, 2 * PI],
        ].find(([from, to]) => !problemOf({ ...s, from, to })) ?? []
      return from === undefined ? { ...first, own: true } : { from, to, x0: from + 1, own: true }
    },
  },
  {
    first: true,
    when: (s) => !!asked(s),
    says: (s) => asked(s)?.says ?? '',
    chips: (s) => asked(s)?.chips,
  },
  {
    when: (s) => !model(s).problem && !!best(s, (r) => r.v * r.a < 0),
    says: () => 'Find a moment when the car is slowing down. How can you tell from the signs?',
    done: (s) => {
      const r = hold(s, (r) => r.v * r.a < 0)
      return (
        r &&
        `At t = ${nice(r.t, 2)}, ${say('v', r.v)} is ${sign(r.v)} and ${say('a', r.a)} is ${sign(r.a)}. The car still moves ${way(r.v)}, but it loses speed.`
      )
    },
    solve: (s) => ({ x0: +best(s, (r) => r.v * r.a < 0).t.toFixed(2) }),
  },
  {
    when: (s) => !model(s).problem && !!best(s, (r) => r.v < 0 && r.a < 0),
    says: () =>
      'A negative a does not always mean slowing down. Find a moment when a is negative and the car speeds up.',
    done: (s) => {
      const r = hold(s, (r) => r.v < 0 && r.a < 0)
      return (
        r &&
        `${say('a', r.a)} is negative, but ${say('v', r.v)} is negative too. The signs are the same, so the speed grows: it speeds up backwards.`
      )
    },
    solve: (s) => ({ x0: +best(s, (r) => r.v < 0 && r.a < 0).t.toFixed(2) }),
  },
  {
    when: (s) => !model(s).problem && !!best(s, (r) => r.v < 0, false),
    says: () => 'Find a moment when the velocity is negative. What is the speed there?',
    done: (s) => {
      const r = hold(s, (r) => r.v < 0, false)
      return (
        r &&
        `${say('v', r.v)} m/s means ${small(-r.v, 2)} m/s backwards. The speed is ${say('|v|', -r.v)} m/s, and a speed is never negative.`
      )
    },
    solve: (s) => ({ x0: +best(s, (r) => r.v < 0, false).t.toFixed(2) }),
  },
  {
    when: (s) => !model(s).problem && model(s).list.some(({ kind }) => kind !== 'corner'),
    says: () =>
      'At which times is the car at rest? What does the tangent of the position graph look like there?',
    done: (s) => {
      const e = stopAt(s, ['turn', 'rest'])
      return (
        e &&
        (e.kind === 'turn'
          ? 'At rest means v = 0: the tangent of the position graph is flat. Here the car also turns around, because v changes sign.'
          : 'At rest means v = 0: the tangent is flat. But v keeps its sign, so the car does not turn around. It stops for a moment and drives on.')
      )
    },
    solve: (s) => ({
      x0: +model(s)
        .list.find(({ kind }) => kind !== 'corner')
        .at.toFixed(2),
    }),
  },
  {
    when: (s) => !model(s).problem && model(s).list.some(({ kind }) => kind === 'corner'),
    says: () => 'The car turns around at once. Find the moment. What is the velocity there?',
    done: (s) => {
      const e = stopAt(s, ['corner'])
      return (
        e &&
        `v jumps from ${small(model(s).vel(e.at - 1e-6), 2)} to ${small(model(s).vel(e.at + 1e-6), 2)} at t = ${nice(e.at, 2)}, so there is no velocity there. The car turns around without being at rest.`
      )
    },
    solve: (s) => ({
      x0: +model(s)
        .list.find(({ kind }) => kind === 'corner')
        .at.toFixed(2),
    }),
  },
  {
    when: (s) => !model(s).problem && model(s).legs.length > 1 && abs(model(s).legs[0].d) > 1e-9,
    says: () =>
      'Drag the time as late as you can, so that the distance is still the size of the displacement.',
    done: (s) => {
      const [leg] = model(s).legs
      return (
        leg &&
        !s.t &&
        s.x0 >= leg.to - 0.06 * (s.to - s.from) &&
        s.x0 <= leg.to + 1e-9 &&
        `Until t = ${nice(leg.to, 2)}, the car only drives ${way(leg.d)}, so the distance ${leg.d < 0 ? 'is the displacement without its minus sign' : 'and the displacement are the same'}. After the turn, the distance is larger.`
      )
    },
    solve: (s) => ({ x0: Math.floor(model(s).legs[0].to * 100) / 100 }),
  },
  {
    when: (s) => !model(s).problem && average(s).list.length > 0,
    says: (s) =>
      `The average velocity from t = ${nice(s.from, 2)} to t = ${nice(s.to, 2)} is ${plain(average(s).avg, 4)} m/s. Find a moment when the car goes exactly that fast.`,
    done: (s) => {
      const { avg } = average(s),
        v = model(s).vel(s.x0)
      return (
        !s.t &&
        real(v) &&
        abs(v - avg) <= 0.02 * range(s) &&
        `At t = ${nice(s.x0, 2)}, ${say('v', v, 3)} m/s is the average velocity ${plain(avg, 4)} m/s, or very close. That is the Mean Value Theorem: on a smooth drive, the speedometer shows the average at some moment.`
      )
    },
    solve: (s) => ({ x0: +average(s).list[0].toFixed(2) }),
  },
  {
    when: (s) => !model(s).problem,
    says: () => 'Drag the time to the end. How far is the car from the start, and how far has it driven?',
    done: (s) => {
      const { displacement, distance } = both(model(s))
      return (
        !s.t &&
        s.x0 >= s.to - 0.02 * (s.to - s.from) &&
        `Its displacement is ${meters(displacement)} and the distance is ${meters(distance)}. ${
          abs(distance - abs(displacement)) < 1e-9
            ? displacement < 0
              ? 'The car never turned around, so the distance is the displacement without its minus sign.'
              : 'The car never turned around, so the two are the same.'
            : 'The car turned around, so it drove farther than it ended up away.'
        }`
      )
    },
    solve: (s) => ({ x0: s.to }),
  },
]

// ── Python ──────────────────────────────────────────────────────────────────
// SymPy finds v and a, and adds up the legs between the turns, which the page has found. Where a function has a
// corner, SymPy would say that sign(0) is 0, so the program says what is true instead.
export const motionCode = (s) => {
  const m = model(s),
    { tree, used } = known(s),
    velocity = s.typing === 'velocity',
    // Python has t, and a, b, c and k are the letters of the formula.
    formula = python(tree).replace(/(?<![\w.])x(?![\w])/g, 't'),
    letters = used.length
      ? `${used.join(', ')} = ${used.map((name) => +s[name].toFixed(4)).join(', ')}\n`
      : '',
    [start, end] = [pythonNumber(s.from), pythonNumber(s.to)],
    now = +s.x0.toFixed(4)
  if (m.problem) return `print(${JSON.stringify(m.problem)})`
  const r = reading(s, m, s.x0),
    turns = m.list.filter(({ kind }) => kind !== 'rest').map(({ at }) => pythonNumber(at)),
    // A velocity with corners or roots is added up in a million thin strips, because SymPy is slow and unsure there.
    strips = velocity && rugged(tree),
    where = !velocity
      ? `position = sp.sympify(${formula})   # position in meters
velocity = sp.diff(position, t)   # the slope of s
acceleration = sp.diff(velocity, t)   # the slope of v
place = lambda time: float(position.subs(t, time))   # an ordinary number`
      : strips
        ? `import numpy as np

s0 = ${pythonNumber(s.s0)}   # where the car is at the start, in meters
velocity = sp.sympify(${formula})   # velocity in m/s
acceleration = sp.diff(velocity, t)   # the slope of v
height = sp.lambdify(t, velocity)   # v(t) as an ordinary number

def area(a, b):
    # A million thin strips, because v has corners or roots
    wide = float(b - a) / 10**6
    return float(np.sum(height(float(a) + wide * (np.arange(10**6) + 0.5))) * wide)

place = lambda time: s0 + area(start, time)   # the position: the start plus the area under v`
        : `s0 = ${pythonNumber(s.s0)}   # where the car is at the start, in meters
velocity = sp.sympify(${formula})   # velocity in m/s
acceleration = sp.diff(velocity, t)   # the slope of v
position = s0 + sp.integrate(velocity, (t, start, t))   # the area under v, added up
place = lambda time: float(position.subs(t, time))   # an ordinary number`
  // The last lines say what the car does at the time of the cursor, as far as v and a exist there.
  const ending =
    r.v.kind !== 'smooth'
      ? `print(f"t = {now}: s = {place(now):.6g}. There is no velocity here: the position has a corner or a jump.")`
      : r.a.kind !== 'smooth'
        ? `v_now = velocity.subs(t, now)
print(f"t = {now}: s = {place(now):.6g}, v = {v_now}. There is no acceleration here: v has a corner or a jump.")
print("at rest" if v_now == 0 else "we cannot say if the speed changes")`
        : `v_now, a_now = velocity.subs(t, now), acceleration.subs(t, now)
print(f"t = {now}: s = {place(now):.6g}, v = {v_now}, a = {a_now}")
print("at rest" if v_now == 0 else "speeding up" if v_now*a_now > 0 else "slowing down" if v_now*a_now < 0 else "the speed is not changing now")`
  return `import sympy as sp

t = sp.symbols("t", real=True)
${letters}start, end = ${start}, ${end}
${where}

print("v(t) =", sp.simplify(velocity), "   a(t) =", sp.simplify(acceleration))

# The car changes direction where v changes sign: ${turns.length ? 'at these times' : 'nowhere here'}.
turns = [${turns.join(', ')}]
marks = [start, *turns, end]
legs = [place(j) - place(i) for i, j in zip(marks, marks[1:])]
print("legs, in meters   :", [round(d, 6) for d in legs])
print("displacement      :", round(place(end) - place(start), 6) + 0, "m   (the legs, with their signs)")
print("distance traveled :", round(sum(abs(d) for d in legs), 6), "m   (the legs, without)")

now = ${now}
${ending}`
}

const insight = `<h2>Position, velocity and acceleration</h2>
<p>A car drives on a straight road, and its <strong>position</strong> s(t) says where it is at the time t, in meters. Its <strong>velocity</strong> is the slope of that graph: <span class="math">v(t) = s′(t)</span>. A positive velocity is forwards, to the right, and a negative one is backwards. Its <strong>acceleration</strong> is the slope of the velocity graph: <span class="math">a(t) = v′(t)</span>. On this page, everything is in meters and seconds. The gray dots on the road show where the car was at equal steps of time: where they lie far apart, the car is fast.</p>
<p>The other way round, the area under the velocity is the change of position. From the start to the time t, <span class="math">s(t) − s(0)</span> is the area between v and the t-axis. That is the <strong>displacement</strong>: how far the car is from where it started, with its direction. What lies below the axis counts as negative, because the car goes backwards. With Type v(t), you type the velocity and the position at the start, and the page adds up the area to find s.</p>
<p><strong>Displacement and distance.</strong> The <strong>total distance traveled</strong> adds up how far the car really drives, forwards or backwards. It is the area under |v|, or the sum of the legs between the turns, each without its sign. A car that turns around drives farther than it ends up away. A car that never turns has a distance that is the size of its displacement.</p>
<p><strong>Velocity and speed.</strong> The speed is |v|, the size of the velocity, and it is never negative. A velocity of −3 m/s is a speed of 3 m/s, backwards.</p>
<p><strong>At rest, and changing direction.</strong> The car is at rest when v = 0: the tangent of the position graph is flat. If v changes its sign there, the car changes direction, as in v = 3(t − 1)(t − 3). If v touches 0 and keeps its sign, as in v = (t − 1)², the car stops for a moment and drives on. Where s has a corner, v jumps and does not exist. If v jumps from one sign to the other, the car turns around without ever being at rest.</p>
<p><strong>Speeding up and slowing down.</strong> The slope of the speed |v| is sign(v) · a. So the car speeds up when v and a have the same sign, and it slows down when they have opposite signs. A negative acceleration does not always mean slowing down: with a negative v, it means speeding up backwards. And when a = 0, the speed does not change at that moment.</p>
<p>Between two times, the average velocity is displacement ÷ time. If s is smooth between them, the Mean Value Theorem says that v has exactly that value at some moment in between: the speedometer shows the average at least once.</p>`
