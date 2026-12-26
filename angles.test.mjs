// The tab Angles in a circle without a browser: the arc that P looks at, the diameter that cuts every angle in two, the film as a
// function of time, the panel, the questions, the hands, the drawing in every state, and the program
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import {
  $,
  choose,
  s,
  handles,
  lesson,
  open,
  film,
  solved,
  press,
  type,
  words,
  check,
  placed,
  size,
  wait,
  calm,
  frames,
} from './test-page.mjs'

const paper = await import('./paper.js'),
  { start: shared, touch } = await import('./calculus.js'),
  { start, openAngles, drawAngles, anglesCode } = await import('./angles.js'),
  { planOf, guessOf, layout, reach } = await import('./anglesdraw.js'),
  {
    mod,
    wrap,
    gap,
    arc,
    edge,
    parts,
    put,
    setArc,
    plan,
    frame,
    place,
    look,
    adopt,
    spots,
    guesses,
    triangle,
    leave,
    freeAt,
    angleAt,
    opening,
  } = await import('./angles.mjs'),
  { PI, sin, cos, abs, hypot, atan2, sqrt, acos } = Math
lesson({ ...shared, ...start }, { angles: [openAngles, drawAngles] })

const chips = () => [...$('#chips').innerHTML.matchAll(/data-i="\d">(.*?)</g)].map(([, label]) => label),
  pick = (i) => $('#chips').onclick({ target: { closest: () => ({ dataset: { i } }) } }),
  said = () => words('#state').replaceAll('\u00a0', ' '),
  ask = () => words('#ask').replaceAll('\u00a0', ' '),
  // One step through the questions: a guess is answered, and then the next question comes.
  next = () => {
    if ($('#chips').hidden) return $('#another').onclick()
    if (/Show me/.test($('#show-me').innerHTML)) $('#show-me').onclick()
    $('#show-me').onclick()
  },
  // the question with this key is open, from a clean sheet
  setup = (n, change = {}) => {
    open('angles')
    for (let k = 0; k < n; k++) next()
    Object.assign(s, change)
  },
  near = (a, b, digits = 9) => assert.ok(abs(a - b) < 10 ** -digits, `${a} is not ${b}`),
  middle = (button) =>
    /calc\((-?[\d.]+)px - 50%\) calc\((-?[\d.]+)px - 50%\)/.exec(button.style.translate).slice(1).map(Number),
  // what the pen draws at this moment, as one text: two pictures that differ have different texts
  sketch = () => {
    const out = [],
      names = ['moveTo', 'lineTo', 'arc', 'roundRect', 'fill', 'stroke']
    for (const name of names)
      paper.ctx[name] = (...list) =>
        out.push(
          name +
            list.map((v) => (typeof v === 'number' ? v.toFixed(1) : '')).join() +
            (name === 'fill' ? paper.ctx.fillStyle : name === 'stroke' ? paper.ctx.strokeStyle : ''),
        )
    paper.repaint()
    for (const name of names) delete paper.ctx[name]
    return out.join(';')
  },
  // the texts that the last picture wrote
  written = () => {
    placed.splice(0)
    paper.repaint()
    return placed.map(({ text }) => text)
  },
  // a random generator that gives the same numbers every time
  random = (() => {
    let x = 12345
    return () => (x = (x * 1103515245 + 12345) % 2147483648) / 2147483648
  })(),
  unit = (d, r = 1) => [r * cos((d * PI) / 180), r * sin((d * PI) / 180)],
  corner = (P, A, B) => angleAt(P, A, B),
  moments = Array.from({ length: 121 }, (_, i) => i / 120)

test('the angle at P is half of the arc that it looks at, for every place of the three points, checked on the coordinates', () => {
  let worst = 0,
    both = 0
  for (let i = 0; i < 4000; i++) {
    const A = random() * 360,
      B = mod(A + 20 + random() * 320),
      P = random() * 360,
      pts = { A, B, P }
    if ([A, B].some((Q) => abs(wrap(P - Q)) < 1) || abs(wrap(A - B)) < 1) continue
    const { len } = arc(pts),
      angle = corner(unit(P), unit(A), unit(B))
    worst = Math.max(worst, abs(angle - len / 2))
    // the arc that P does not stand on: the other one is for the other side
    if (len > 180) both++
    assert.equal(edge(pts), len / 2)
  }
  assert.ok(worst < 1e-9, `${worst}`)
  assert.ok(both > 500, 'both arcs were tried')
  // 100° and 50°, and from the other arc 260° and 130°, and 50° + 130° = 180°
  assert.deepEqual(arc({ A: 220, B: 320, P: 70 }), { len: 100, dir: 1 })
  assert.deepEqual(arc({ A: 220, B: 320, P: 250 }), { len: 260, dir: -1 })
  assert.equal(edge({ A: 220, B: 320, P: 70 }) + edge({ A: 220, B: 320, P: 250 }), 180)
  // a diameter: the angle is 90° wherever P is
  for (const P of [10, 60, 100, 170, 200, 300])
    assert.equal(edge({ A: 210, B: 30, P }), P > 30 && P < 210 ? 90 : 90)
})
test('the diameter through P cuts the angle in two: added when the center is inside, taken away when it is outside', () => {
  const seen = new Set()
  for (let i = 0; i < 4000; i++) {
    const A = random() * 360,
      B = mod(A + 20 + random() * 320),
      P = random() * 360,
      pts = { A, B, P }
    if ([A, B].some((Q) => abs(wrap(P - Q)) < 1) || abs(wrap(A - B)) < 1) continue
    const { x, y, kind, D } = parts(pts),
      { len } = arc(pts)
    seen.add(kind)
    near(D % 360, mod(P + 180) % 360, 9)
    // the pieces are halves of the arcs DA and DB, so they are also the angles that the chords make with the diameter
    near(abs(x), corner(unit(P), unit(A), unit(D)), 9)
    near(abs(y), corner(unit(P), unit(B), unit(D)), 9)
    near(kind === 'inside' ? abs(x) + abs(y) : abs(abs(x) - abs(y)), len / 2, 9)
    // the center is inside the angle exactly when A and B are on different sides of the diameter
    const side = (Q) =>
      Math.sign(
        (unit(D)[0] - unit(P)[0]) * (unit(Q)[1] - unit(P)[1]) -
          (unit(D)[1] - unit(P)[1]) * (unit(Q)[0] - unit(P)[0]),
      )
    assert.equal(kind === 'inside', side(A) !== side(B), kind)
    // on the other arc (more than 180°), the center is always inside the angle
    if (len > 180) assert.equal(kind, 'inside')
  }
  assert.deepEqual([...seen].toSorted(), ['inside', 'outside'])
  assert.equal(parts({ A: 220, B: 320, P: 140 }).kind, 'side')
  // the base case: OP and OA are radii, so the triangle OPA has two equal angles x, and the angle outside at O is 2x
  for (let i = 0; i < 500; i++) {
    const P = random() * 360,
      A = mod(P + 10 + random() * 340),
      O = [0, 0],
      [p, a, d] = [unit(P), unit(A), unit(P + 180)],
      x = corner(p, a, d)
    near(corner(a, p, O), x, 9)
    near(corner(O, a, d), 2 * x, 9)
  }
})
test('hands keep the points apart, snap to a diameter, and go over another point instead of onto it', () => {
  const s0 = { A: 220, B: 320, P: 70 }
  assert.deepEqual(put(s0, 'P', 100), { P: 100, held: false })
  assert.deepEqual(put(s0, 'P', 100.4), { P: 100, held: false })
  // not closer than 8° to the others: the point stops at the edge of the zone of B, and goes over when the hand is past B
  assert.deepEqual(put({ ...s0, P: 280 }, 'P', 318), { P: 312, held: true })
  assert.deepEqual(put({ ...s0, P: 280 }, 'P', 322), { P: 328, held: true })
  // A snaps to the other end of the diameter through B, and B to that through A, from 3° away
  assert.deepEqual(put(s0, 'B', 42), { B: 40, held: false })
  assert.deepEqual(put(s0, 'B', 44), { B: 44, held: false })
  assert.deepEqual(put(s0, 'A', 143), { A: 140, held: false })
  assert.equal(arc({ ...s0, B: 40 }).len, 180)
  // the keys pass the diameter one degree at a time
  assert.deepEqual(put({ ...s0, B: 40 }, 'B', 41, false), { B: 41, held: false })
  assert.deepEqual(put({ ...s0, B: 41 }, 'B', 40, false), { B: 40, held: false })
  // never a point on another one, whatever the hand does
  for (let i = 0; i < 3000; i++) {
    const t = { A: Math.round(random() * 360), B: Math.round(random() * 360), P: Math.round(random() * 360) }
    if ([t.A, t.B, t.P].some((a, n, all) => all.some((b, m) => m !== n && abs(wrap(a - b)) < gap))) continue
    const who = ['A', 'B', 'P'][i % 3],
      change = put(t, who, random() * 720 - 180),
      after = { ...t, ...change }
    for (const [u, v] of [
      ['A', 'B'],
      ['A', 'P'],
      ['B', 'P'],
    ])
      assert.ok(abs(wrap(after[u] - after[v])) >= gap - 1e-9, JSON.stringify([t, who, change]))
  }
  // the angle in the middle is set by moving B, and P is pushed along when the arc would come to it
  const set = setArc(s0, 140)
  assert.deepEqual(set, { B: 0, P: 70 })
  assert.equal(arc({ ...s0, ...set }).len, 140)
  const push = setArc(s0, 300)
  assert.equal(arc({ ...s0, ...push }).len, 300)
  assert.ok(abs(wrap(push.P - push.B)) >= gap && abs(wrap(push.P - s0.A)) >= gap)
  assert.equal(arc({ ...s0, ...setArc(s0, 2) }).len, 16)
  assert.equal(arc({ ...s0, ...setArc(s0, 999) }).len, 344)
  // from the other arc the same numbers hold
  const other = { A: 220, B: 320, P: 250 }
  assert.equal(arc({ ...other, ...setArc(other, 200) }).len, 200)
})
test('the film has the scenes that its arc has room for, in order, with a stop at the end of each', () => {
  const ids = (len) => plan({ A: 0, B: len, P: mod(180 + len / 2), go: '' }).ids
  assert.deepEqual(ids(100), ['ride', 'side', 'inside', 'outside', 'half'])
  assert.deepEqual(ids(160), ['ride', 'side', 'inside', 'outside', 'half'])
  // too little room for the center to be outside, and none on the other arc
  for (const len of [170, 178, 180, 200, 260, 340]) assert.ok(!ids(len).includes('outside'), String(len))
  const p = plan({ A: 220, B: 320, P: 70, go: '' })
  assert.deepEqual(
    p.stops,
    p.ids
      .map((id) => p.start[id] + { ride: 8.4, side: 9.2, inside: 8.8, outside: 8.4, half: 9.6 }[id])
      .map((x) => +x.toFixed(2)),
  )
  assert.equal(p.end, p.stops.at(-1))
  assert.deepEqual(plan({ A: 220, B: 320, P: 250, go: 'short' }).ids, ['ride', 'side', 'inside'])
  assert.deepEqual(plan({ A: 220, B: 320, P: 70, go: 'check' }).ids, ['ride', 'half'])
  assert.deepEqual(plan({ A: 220, B: 320, P: 70, go: 'ride' }).ids, ['ride'])
  // a hand that takes the film over keeps its scenes
  assert.deepEqual(plan({ A: 220, B: 320, P: 70, go: 'ride,side,inside' }).ids, ['ride', 'side', 'inside'])
})
test('the film is a function of the time: the angle stays, nothing jumps, and the points keep their distance', () => {
  const sets = [
    { A: 220, B: 320, P: 70 },
    { A: 220, B: 320, P: 250 },
    { A: 210, B: 30, P: 100 },
    { A: 100, B: 130, P: 300 },
    { A: 10, B: 150, P: 200 },
    { A: 0, B: 340, P: 350 },
    { A: 300, B: 90, P: 150 },
  ]
  for (const base of sets) {
    const s1 = { ...base, go: '', saw: 0, t: 0 },
      p = plan(s1),
      len = arc(s1).len
    let before = null
    for (let t = 0; t <= p.end; t += 0.04) {
      const v = place(s1, p, t),
        now = { A: s1.A, ...v },
        f = frame(p, t)
      for (const [name, value] of Object.entries(f))
        for (const n of [value].flat())
          if (typeof n === 'number') assert.ok(n >= -1e-9 && n <= 1 + 1e-9, `${name} ${n} at ${t}`)
      // P never stands closer to A or to B than a hand could put it (the film passes the same 8° at the ends of its ride)
      for (const Q of [now.A, now.B])
        assert.ok(
          abs(wrap(now.P - Q)) >= gap - 1e-6,
          `${JSON.stringify(base)} t=${t}: P is ${abs(wrap(now.P - Q))}° from a point`,
        )
      // until B slides, the arc and so the angle are the same
      if (!(f.slide > 0)) near(arc(now).len, len, 6)
      // the diameter cuts the angle in two at every moment
      const { x, y, kind } = parts(now)
      near(kind === 'inside' || kind === 'side' ? abs(x) + abs(y) : abs(abs(x) - abs(y)), arc(now).len / 2, 6)
      // nothing jumps: P moves at most 4° in a step of 0.04 seconds, B too
      if (before) {
        assert.ok(
          abs(wrap(now.P - before.P)) < 4,
          `${JSON.stringify(base)} t=${t}: P jumps ${wrap(now.P - before.P)}`,
        )
        assert.ok(abs(wrap(now.B - before.B)) < 4, `B jumps at ${t}`)
      }
      before = now
    }
    // at its end, A and B are at the two ends of a diameter, and the angle is 90°
    const last = place(s1, p, p.end)
    if (p.ids.includes('half')) {
      near(arc({ A: s1.A, ...last }).len, 180, 6)
      near(edge({ A: s1.A, ...last }), 90, 6)
    }
  }
})
test('a hand that takes the film over keeps the picture where it is, and nothing jumps', () => {
  for (const base of [
    { A: 220, B: 320, P: 70 },
    { A: 220, B: 320, P: 250 },
    { A: 100, B: 130, P: 300 },
  ])
    for (const t of [1, 3, 6, 9, 12, 16, 20, 26, 31, 36, 38, 40, 42, 44]) {
      const s1 = { ...base, go: '', saw: 0, t },
        p = plan(s1),
        v = look(s1, p)
      if (t > p.end) continue
      const taken = adopt(s1, p),
        s2 = { ...s1, ...taken, t: 0 },
        v2 = look(s2, plan(s2))
      assert.equal(taken.saw, +t.toFixed(2))
      // the points are where they were, and so is every share of the film
      near(v2.P, v.P, 6)
      near(v2.B, v.B, 6)
      for (const [name, value] of Object.entries(frame(plan(s2), s2.saw)))
        if (typeof value === 'number') near(value, frame(p, t)[name], 2)
      // the scenes of the film stay, also when B has moved and the arc has no room for the third case any more
      assert.deepEqual(plan(s2).ids, p.ids)
    }
})
test('the first screen is the question, with a drawing that fills the paper and nothing that gives the answer away', () => {
  open('angles')
  assert.equal(ask(), guesses[0].says)
  assert.deepEqual(
    chips(),
    guesses[0].chips.map(([label]) => label),
  )
  assert.equal($('#ask-label').textContent, 'Guess first')
  assert.equal(solved(), false)
  // no number anywhere, also not under a slider or in a button that is not there yet
  assert.doesNotMatch(words('#numbers'), /\d/)
  assert.equal($('.moves').style.visibility, 'hidden')
  assert.equal($('#tools').style.visibility, 'hidden')
  assert.ok(['side', 'inside', 'outside'].every((id) => true))
  assert.doesNotMatch(written().join(' '), /\d/)
  assert.doesNotMatch(said(), /\d/)
  assert.doesNotMatch(String($('#told').innerHTML), /\d/)
  // the drawing is large: its circle takes most of the height of the paper that the buttons and captions leave
  const { R } = layout()
  assert.ok(2 * R > 0.6 * paper.H, `${2 * R} of ${paper.H}`)
  // the first thing to drag says so at its place, and every point has a handle with a name
  assert.ok(written().includes('Drag P'))
  assert.equal(handles.length, 3)
  assert.deepEqual(
    handles.map((h) => h['aria-label'].slice(0, 7)),
    ['Point A', 'Point B', 'Point P'],
  )
  check('first screen')
})
test('after the guess the numbers come, and the film shows why', () => {
  setup(0)
  pick(2)
  assert.equal(solved(), true)
  film(0)
  assert.match(words('#numbers'), /^50° = ½ · 100°/)
  assert.match(words('#numbers'), /At the edge ∠APB50°In the middle ∠AOB100°/)
  assert.equal($('.moves').style.visibility, '')
  assert.equal($('#tools').style.visibility, '')
  // the film at its end: A and B on a diameter
  film(1)
  assert.equal(s.t, planOf(s).end)
  assert.match(said(), /AB is a diameter: 180° in the middle, so 90° at P, for every P/)
  assert.match(words('#numbers'), /^90° = ½ · 180°/)
  check('after the guess')
})
test('every answer says why, in a plain sentence of at most 90 letters, with numbers that are true', () => {
  for (const g of guesses) {
    assert.equal(g.chips.filter(([, , right]) => right).length, 1, g.key)
    assert.ok(g.says.length <= 90, g.key)
    for (const [label, why] of g.chips) {
      assert.ok(why.length <= 90, `${g.key} ${label}: ${why.length}`)
      assert.ok(why.endsWith('.') && !/[!—]/.test(why), why)
      assert.doesNotMatch(why, /\b(wrong|mistake|stupid)\b/i)
    }
  }
  // 100° → 50°, and from the other arc 260° → 130°, and 50° + 130° = 180°
  assert.equal(edge({ A: 220, B: 320, P: 70 }), 50)
  assert.equal(edge({ A: 220, B: 320, P: 250 }), 130)
  // the triangle 8, 15, 16: checked with mpmath, R = 8.0767145…, C = 82.09679…, cos C = 33/240
  const t = triangle()
  near(t.R, 8.07671451812124, 12)
  near(t.angle, 82.0967922665154, 10)
  near(Math.cos((t.angle * PI) / 180), 33 / 240, 12)
  near(arc(t).len, 2 * t.angle, 10)
  // its sides: the corners are the ends of chords of 8, 15 and 16
  const chord = (a, b) => 2 * t.R * sin((abs(wrap(a - b)) * PI) / 360)
  near(chord(t.P, t.A), 8, 10)
  near(chord(t.P, t.B), 15, 10)
  near(chord(t.A, t.B), 16, 10)
  assert.ok(abs(chord(t.A, t.B) - 2 * t.R) > 0.15, 'AB is not a diameter')
  assert.match(guesses[3].chips[1][1], /8\.0767/)
  assert.match(guesses[3].chips.find(([, , r]) => r)[1], /82\.1°/)
})
test('every answer has a gray mark with a name, and two different answers never leave the same picture', () => {
  for (const [n, g] of guesses.entries()) {
    const marks = []
    for (const [i, [label]] of g.chips.entries()) {
      setup(n)
      assert.equal(guessOf(s), null, 'nothing is guessed yet')
      assert.ok(!written().some((text) => text.startsWith('Your guess')))
      pick(i)
      assert.equal(guessOf(s).label, label)
      // at the start of the film, in the middle of it, and at its end: the mark has its name
      for (const share of [0, 0.02, 0.1, 0.5, 1]) {
        film(share)
        if (share === 0 || share > 0.05)
          assert.ok(written().includes(`Your guess: ${label}`), `${g.key}, ${label}, ${share}`)
      }
      film(0)
      marks.push(sketch())
    }
    assert.equal(new Set(marks).size, g.chips.length, `${g.key}: two answers leave the same picture`)
    // a second answer moves the mark, and the film does not play again
    setup(n)
    pick(0)
    film(1)
    const one = sketch(),
      end = s.t
    pick(1)
    assert.equal(s.t, end, 'a second answer does not play the film again')
    assert.notEqual(sketch(), one)
    assert.ok(written().includes(`Your guess: ${g.chips[1][0]}`))
    assert.ok(!written().includes(`Your guess: ${g.chips[0][0]}`))
  }
})
test('a question starts from a clean sheet, also when the next one is asked while a film runs', () => {
  calm.matches = false
  try {
    for (const [n, g] of guesses.entries())
      for (const seconds of [0.5, 3, 12, 25]) {
        setup(n)
        pick(g.chips.findIndex(([, , right]) => right))
        wait(seconds * 1000)
        assert.ok(s.t > 0, `${g.key} ${seconds}`)
        $('#show-me').onclick()
        const after = n + 1 < guesses.length ? guesses[n + 1] : null
        assert.equal(s.t, 0)
        assert.equal(s.saw, 0)
        assert.equal(s.free, false)
        assert.equal(s.dist, 1)
        if (after) {
          assert.equal(s.go, after.go)
          assert.equal(s.q, after.key)
          assert.equal(ask(), after.says)
          const expected = after.key === 'check' ? triangle() : after
          for (const key of ['A', 'B', 'P']) near(s[key], expected[key], 9)
        } else assert.equal(s.q, '')
        assert.equal(solved(), false)
        assert.equal($('#ask-label').textContent, after ? 'Guess first' : 'Try it yourself')
        assert.equal(frames.size, 0, 'nothing moves any more')
        check('the next question')
      }
  } finally {
    calm.matches = true
  }
})
test('movement: the film plays, stops at its steps and at its end, and a hand takes it over', () => {
  calm.matches = false
  try {
    setup(0)
    pick(2)
    wait(1500)
    assert.ok(s.t > 1)
    $('#one').onclick()
    wait(20000)
    const p = planOf(s)
    assert.ok(
      p.stops.some((stop) => abs(s.t - stop) < 0.05),
      String(s.t),
    )
    // a hand takes the film over where it is
    const t = s.t
    type('#mid-text', '120')
    assert.equal(s.t, 0)
    assert.equal(s.saw, +t.toFixed(2))
    assert.equal(arc(s).len, 120)
    assert.ok(frames.size === 0, 'nothing moves any more')
    check('after a hand')
    // the way back takes the picture back
    $('#rewind').onclick()
    assert.equal(s.saw, 0)
    $('#play').onclick()
    wait(60000)
    assert.equal(s.t, planOf(s).end)
    assert.equal($('#play span').textContent, 'Play again')
  } finally {
    calm.matches = true
  }
})
test('the film says why: every scene has its own sentence, true for the picture of that moment', () => {
  setup(0)
  pick(2)
  const p = planOf(s),
    texts = new Map()
  for (let t = 0; t <= p.end; t += 0.5) {
    film(t / p.end)
    texts.set(said(), s.t)
    const v = look(s, p)
    // every number in the sentence is a number of the picture
    const { x, y } = parts(v),
      len = arc(v).len
    for (const [, n] of said().matchAll(/(\d+(?:\.\d+)?)°/g)) {
      const numbers = [
        len,
        len / 2,
        abs(x),
        abs(y),
        2 * abs(x),
        2 * abs(y),
        abs(abs(x) - abs(y)),
        2 * abs(abs(x) - abs(y)),
        180,
        90,
        Math.max(abs(x), abs(y)),
        Math.min(abs(x), abs(y)),
        2 * Math.max(abs(x), abs(y)),
        2 * Math.min(abs(x), abs(y)),
      ].map((q) => Math.round(q))
      assert.ok(numbers.includes(Math.round(+n)), `${s.t}: ${n} in "${said()}"`)
    }
  }
  const all = [...texts.keys()].join(' | ')
  for (const wanted of [
    /P rides along the circle/,
    /diameter/,
    /two equal angles/,
    /twice/,
    /fly to O and lie side by side/,
    /diameter through P cuts/,
    /same for B/,
    /so \d+° − \d+° = 50°/,
    /This picture shows one case/,
    /first case again/,
    /Slide B/,
    /AB is a diameter/,
  ])
    assert.match(all, wanted)
  assert.ok(texts.size >= 14, `${texts.size} sentences`)
})
test('hands: the three points go round, jump over each other, and the angle in the middle is typed or slid', () => {
  setup(4, { hinted: true })
  film(0)
  const hand = (i) => handles[i]
  for (const [i, who] of ['A', 'B', 'P'].entries()) {
    const before = s[who]
    press(hand(i), 'ArrowRight')
    assert.equal(s[who], mod(before + 1), who)
    hand(i).onkeydown({ key: 'ArrowLeft', shiftKey: true, preventDefault() {} })
    assert.equal(s[who], mod(before - 4), who)
    press(hand(i), 'ArrowUp')
    press(hand(i), 'ArrowUp')
    press(hand(i), 'ArrowUp')
    press(hand(i), 'ArrowUp')
    assert.equal(s[who], mod(before), who)
  }
  assert.equal(s.hinted, true)
  // the mouse: P is dragged to the other side of A, and goes over A instead of onto it
  setup(4, { hinted: true, A: 220, B: 320, P: 250 })
  film(0)
  const P = handles[2]
  P.setPointerCapture = () => {}
  const [x0, y0] = middle(P),
    { cx, cy, R } = layout(),
    at = (deg) => [cx + R * cos((deg * PI) / 180), cy - R * sin((deg * PI) / 180)]
  P.onpointerdown({ button: 0, isPrimary: true, pointerId: 1, clientX: x0, clientY: y0 })
  const seen = []
  for (let deg = 250; deg >= 190; deg -= 4) {
    const [x, y] = at(deg)
    P.onpointermove({ clientX: x, clientY: y })
    seen.push(s.P)
    check('P is dragged')
  }
  // a point that is kept away from another one says why, and goes on as soon as the hand is free again
  const held = []
  for (const deg of [235, 224, 216, 150]) {
    const [x, y] = at(deg)
    P.onpointermove({ clientX: x, clientY: y })
    held.push([s.P, s.held])
  }
  assert.deepEqual(held, [
    [235, false],
    [228, true],
    [212, true],
    [150, false],
  ])
  assert.doesNotMatch(said(), /cannot stand/)
  P.onpointermove({ clientX: at(224)[0], clientY: at(224)[1] })
  assert.match(
    said(),
    /8° apart at least: P cannot stand on A or on B, where the angle has no size, and A cannot stand on B/,
  )
  P.onpointermove({ clientX: at(150)[0], clientY: at(150)[1] })
  // 214° is the zone of A, 212° is its edge, and from 212° the point is on the other side of A
  assert.ok(seen.includes(212), JSON.stringify(seen))
  assert.equal(arc(s).len, 100, 'P has gone over A, to the long arc: it looks at the 100° arc now')
  assert.equal(edge(s), 50)
  assert.match(words('#numbers'), /^50° = ½ · 100°/)
  // the angle in the middle: a field and a slider
  type('#mid-text', '140')
  assert.equal(arc(s).len, 140)
  assert.match(words('#numbers'), /^70° = ½ · 140°/)
  type('#mid-text', '140.5')
  assert.equal(arc(s).len, 140.5)
  assert.match(words('#numbers'), /^70\.25° = ½ · 140\.5°/)
  type('#mid-text', '5')
  assert.equal($('#mid-text')['aria-invalid'], true)
  assert.equal(arc(s).len, 140.5)
  type('#mid-text', 'x')
  assert.equal($('#mid-text')['aria-invalid'], true)
  $('#mid').value = 180
  $('#mid').oninput()
  assert.equal(arc(s).len, 180)
  assert.match(words('#numbers'), /^90° = ½ · 180°/)
  // 260°: P is on the short arc
  type('#mid-text', '260')
  assert.equal(arc(s).len, 260)
  assert.match(words('#numbers'), /^130° = ½ · 260°/)
  assert.match(words('#numbers'), /Seen from the other arc50°/)
  check('hands')
})
const press_case = (id) => $('#cases').onclick({ target: { closest: () => ({ dataset: { case: id } }) } }),
  enabled = () =>
    [...$('#cases').innerHTML.matchAll(/data-case="(\w+)" aria-pressed="(\w+)"( disabled)?/g)]
      .filter((m) => !m[3])
      .map((m) => m[1]),
  pressed = () =>
    [...$('#cases').innerHTML.matchAll(/data-case="(\w+)" aria-pressed="true"/g)].map((m) => m[1])
test('the three cases are buttons: each puts P where the center is inside, on a side or outside, and shows its picture', () => {
  setup(0)
  assert.deepEqual(enabled(), [], 'nothing before the guess')
  pick(2)
  film(0)
  assert.deepEqual(enabled(), ['side', 'inside', 'outside'])
  for (const [id, said_] of [
    ['side', /The angle outside at O is 50° \+ 50° = 100°: twice the angle at P/],
    ['inside', /30° \+ 20° = 50° at P, and 60° \+ 40° = 100° at O: twice/],
    ['outside', /This picture shows one case/],
  ]) {
    press_case(id)
    assert.equal(s.t, 0)
    assert.equal(parts(s).kind, id)
    assert.deepEqual(pressed(), [id], 'the case that P is in is pressed')
    assert.ok(s.saw > 0)
    assert.match(said(), said_)
    assert.equal(edge(s), 50, 'only P moved')
    check(id)
    // a hand that moves P away from the case lets go of the button
    press(handles[2], 'ArrowRight')
    assert.notDeepEqual(pressed(), ['side'])
    assert.equal(arc(s).len, 100)
  }
  // the center cannot be on a side or outside when there is no room: on the other arc, and when AB is nearly a diameter
  type('#mid-text', '260')
  assert.deepEqual(enabled(), ['inside'])
  type('#mid-text', '175')
  assert.deepEqual(enabled(), ['inside'])
  type('#mid-text', '165')
  assert.deepEqual(enabled(), ['side', 'inside'])
  type('#mid-text', '120')
  assert.deepEqual(enabled(), ['side', 'inside', 'outside'])
})
test('P can leave the circle: inside it sees a larger angle, outside a smaller one, and the difference is the angle at B', () => {
  setup(0)
  pick(2)
  film(0)
  const box = $('#free')
  box.onchange({ target: { checked: true } })
  assert.equal(s.free, true)
  assert.equal(s.dist, 1)
  assert.match(words('#numbers'), /^50° = 50°/)
  assert.match(said(), /P is on the circle: the angle is exactly 50°/)
  assert.equal($('#play').disabled, true, 'the film is for points on the circle')
  assert.deepEqual(enabled(), [])
  // numbers against the circle, checked on the coordinates, from inside and from outside
  let seen = { 1: 0, '-1': 0 }
  for (const dist of [0.35, 0.6, 0.9, 0.96, 1.04, 1.2, 1.5]) {
    for (const P of [20, 70, 130, 170, 250, 300]) {
      Object.assign(s, { free: true, dist, P, A: 220, B: 320, saw: 0, t: 0 })
      film(0)
      const l = leave(s),
        [pp, a, b] = [unit(P, dist), unit(220), unit(320)]
      near(l.angle, corner(pp, a, b), 9)
      // the circle, on the side of P: the angle of a point of the circle on the same side
      assert.equal(Math.sign(l.angle - l.ref), l.inside, `${dist} ${P}`)
      if (l.Q) {
        const [V, W] = l.from === 'A' ? [a, b] : [b, a]
        near(hypot(...l.Q), 1, 9)
        near(corner(l.Q, V, W), l.ref, 7)
        // the difference is the angle at the other point between P and Q: the outside angle of a triangle
        near(abs(l.angle - l.ref), corner(W, pp, l.Q), 6)
      }
      seen[l.inside]++
      assert.match(words('#numbers'), l.inside > 0 ? /> / : /&lt; /)
      assert.match(said(), l.inside > 0 ? /Inside the circle/ : /Outside the circle/)
      check(`free ${dist} ${P}`)
    }
  }
  assert.ok(seen[1] > 10 && seen[-1] > 10)
  // a hand: the point is drawn to the circle when it is near it, and keeps away from A and B
  assert.deepEqual(freeAt(s, 0.98 * cos(1), 0.98 * sin(1)), {
    P: mod((atan2(0.98 * sin(1), 0.98 * cos(1)) * 180) / PI),
    dist: 1,
  })
  assert.equal(freeAt(s, 0, 0).dist, 0.3)
  assert.equal(freeAt(s, 9, 0).dist, 1.55)
  const near_a = freeAt({ A: 0, B: 180, P: 90 }, 1.05, 0.02)
  assert.ok(hypot(unit(near_a.P, near_a.dist)[0] - 1, unit(near_a.P, near_a.dist)[1]) >= 0.139)
  // the switch off puts P back on the circle
  box.onchange({ target: { checked: false } })
  assert.equal(s.free, false)
  assert.equal(s.dist, 1)
  assert.equal($('#play').disabled, false)
  // the questions about it, and their answers
  for (let i = 0; i < 2; i++) {
    setup(6 + i)
    // P starts where the paper has room outside the circle, for a hand that drags it out
    assert.ok(reach(s.P) > 1.3, `${s.P}: ${reach(s.P)}`)
    const question = ask()
    assert.match(question, /^Press Leave the circle/)
    assert.ok(!solved())
    $('#show-me').onclick()
    assert.ok(solved(), question)
    assert.match(ask(), /larger|smaller/)
    assert.match(ask(), /≈ \d+\.\d°/)
    check('solved')
  }
})
test('every question can be solved, and the hands-on ones by hand', () => {
  const heard = new Set()
  for (let i = 0; i < 9; i++) {
    setup(i)
    const question = ask()
    assert.ok(!solved(), `"${question}" is solved before`)
    heard.add(question)
    $('#show-me').onclick()
    if (i < guesses.length) {
      assert.ok(solved(), question)
      assert.equal($('#ask-label').textContent, 'You got it!')
      assert.match(ask(), /\./)
    } else assert.ok(solved(), question)
    check(`question ${i}`)
  }
  assert.equal(heard.size, 9)
  // by hand: B goes to the end of the diameter, P goes to the other arc, and the field is 70
  setup(4)
  type('#mid-text', '180')
  assert.ok(solved())
  assert.match(ask(), /AB is a diameter: 180° in the middle, so 90° at P/)
  setup(5, { hinted: true })
  film(0)
  handles[2].setPointerCapture = () => {}
  const { cx, cy, R } = layout(),
    [x0, y0] = middle(handles[2])
  handles[2].onpointerdown({ button: 0, isPrimary: true, pointerId: 1, clientX: x0, clientY: y0 })
  for (let d = 70; d >= -70; d -= 5)
    handles[2].onpointermove({ clientX: cx + R * cos((d * PI) / 180), clientY: cy - R * sin((d * PI) / 180) })
  assert.ok(arc(s).len > 180)
  assert.ok(solved())
  assert.match(
    ask(),
    /P looks at the other arc now, 260°, and half of it is 130°\. Together: 50° \+ 130° = 180°/,
  )
  setup(8)
  type('#mid-text', '70')
  assert.ok(solved())
  assert.match(ask(), /35° at the edge, 70° in the middle/)
})
// The boxes of the texts that the last picture wrote, as the test pen measures them (8 pixels a letter), without the faded ones
const boxes = () => {
  placed.splice(0)
  paper.repaint()
  return placed
    .filter(({ alpha }) => alpha > 0.35)
    .map(({ text, x, y, font, align }) => {
      const size = +/(\d+)px/.exec(font)[1],
        wide = 8 * text.length * (size / 16),
        left = align === 'center' ? x - wide / 2 : align === 'right' ? x - wide : x
      return { text, left, right: left + wide, top: y - size / 2, bottom: y + size / 2 }
    })
}
const touching = (a, b) =>
  a.left < b.right - 2 && b.left < a.right - 2 && a.top < b.bottom - 2 && b.top < a.bottom - 2
const states = [
  { A: 220, B: 320, P: 70 },
  { A: 220, B: 320, P: 250 },
  { A: 210, B: 30, P: 100 },
  { A: 100, B: 130, P: 300 },
  { A: 10, B: 150, P: 200 },
  { A: 0, B: 340, P: 350 },
]
test('every moment of every film can be drawn, in many states and on both papers, with every word on the paper and no two words on each other', () => {
  for (const [width, height] of [
    [800, 520],
    [390, 460],
  ])
    for (const set of states) {
      setup(0)
      pick(2)
      size(width, height)
      Object.assign(s, set, { go: '', hinted: true })
      for (const share of moments.filter((_, i) => i % 3 === 0)) {
        film(share)
        check(`${width} ${JSON.stringify(set)} ${share}`)
        const list = boxes()
        for (const [n, a] of list.entries()) {
          assert.ok(
            a.left > 0 && a.right < paper.W && a.top > 0 && a.bottom < paper.H,
            `${width} ${JSON.stringify(set)} ${share}: "${a.text}" leaves the paper`,
          )
          for (const b of list.slice(n + 1))
            assert.ok(
              !touching(a, b),
              `${width} ${JSON.stringify(set)} ${share}: "${a.text}" and "${b.text}"`,
            )
        }
      }
    }
  size(800, 520)
})
test('the circle is as large as the paper allows, on a laptop and on a phone, and it keeps its size while the film plays', () => {
  for (const [width, height] of [
    [800, 520],
    [639, 498],
    [390, 460],
  ]) {
    setup(0)
    size(width, height)
    const first = layout()
    pick(2)
    const radii = new Set()
    for (const share of [0, 0.2, 0.5, 0.8, 1]) {
      film(share)
      radii.add(layout().R)
    }
    assert.equal(radii.size, 1)
    assert.equal(first.R, [...radii][0], 'the answer does not change the drawing')
    assert.ok(2 * first.R > 0.5 * Math.min(paper.W, paper.H), `${width}: ${2 * first.R}`)
    assert.ok(first.cx - first.R > 0 && first.cx + first.R < paper.W, 'inside the paper')
  }
  size(800, 520)
})
test('the program has the numbers of the picture, and Python agrees with the page', () => {
  const python = spawnSync('python3', ['-I', '-c', 'import sympy'])
  for (const [A, B, P, arcs] of [
    [220, 320, 70, [100, 50]],
    [220, 320.3, 70, [100.3, 50.15]],
    [220, 320, 250, [260, 130]],
    [210, 30, 100, [180, 90]],
    [100, 130, 300, [30, 15]],
  ]) {
    setup(4)
    Object.assign(s, { A, B, P })
    film(0)
    const code = $('#snippet')
      .innerHTML.replace(/<.*?>/g, '')
      .replaceAll('&quot;', '"')
      .replaceAll('&gt;', '>')
      .replaceAll('&lt;', '<')
      .replaceAll('&#39;', "'")
      .replaceAll('&amp;', '&')
    assert.equal(code, anglesCode(s))
    assert.match(code, /^import sympy as sp\n\ndef point/)
    assert.match(code, new RegExp(`a, b, p = ${A}, ${B}, ${P}`))
    if (python.status !== 0) continue
    const run = spawnSync('python3', ['-I', '-c', code], { encoding: 'utf8' })
    assert.equal(run.status, 0, run.stderr)
    const [, len, half] = /^the arc that P looks at: (\S+) {2}half of it: (\S+)\nthe angle at P: (\S+)/
        .exec(run.stdout)
        .slice(0, 3),
      angle = /the angle at P: (\S+)/.exec(run.stdout)[1]
    assert.equal(+len, arcs[0])
    near(+angle, arcs[1], 5)
    assert.equal(+half, arcs[1])
    // the same angle at every place on the arc, and the proofs that SymPy checks
    const places = [...run.stdout.matchAll(/^\d+ (\d+\.\d+)$/gm)].map((m) => +m[1])
    assert.equal(places.length, 4)
    for (const n of places) near(n, arcs[1], 5)
    assert.match(run.stdout, /middle = 2 · edge, every place: True\nright angle: True\n/)
    // no noise of floating point numbers in what a hand has typed, such as 100.3
    assert.doesNotMatch(run.stdout.split('\n').slice(0, 2).join(), /\d{7,}/)
    assert.match(run.stdout, /radius of its circle: 8\.0767\nthe angle opposite 16: 82\.097\n$/)
  }
})
test('the page has the tab, the help, the icon, the links in both directions, and the lists that a new tab is in', () => {
  const file = (name) => readFileSync(new URL(name, import.meta.url), 'utf8'),
    app = file('./app.js'),
    insight = file('./angles.js')
  assert.match(app, /id: 'angles',\n\s+name: 'Angles in a circle',\n\s+icon: 'inscribed'/)
  assert.match(file('./Workshop.astro'), /<h3>Angles in a circle<\/h3>/)
  assert.match(file('./Workshop.astro'), /the fourth tab is Count π/)
  assert.doesNotMatch(file('./Workshop.astro'), /the last tab is Count π/)
  assert.match(file('./Icon.astro'), /\n inscribed:'/)
  assert.match(file('./Workshop.astro'), /'blocks','inscribed','sine'/)
  assert.match(file('./package.json'), /blocks\.test\.mjs angles\.test\.mjs kernel/)
  assert.match(file('./page.test.mjs'), /'angles\.js',\n\s+'anglesdraw\.js'/)
  // one sentence in the puzzle that links here, and one here that links back
  assert.equal(file('./puzzle.js').match(/data-module="circle\/angles"/g).length, 1)
  assert.equal(insight.match(/data-module="pythagoras\/puzzle"/g).length, 1)
  assert.match(
    file('./puzzle.js'),
    /That is Thales’ theorem\. <a href="#circle\/angles" data-module="circle\/angles">Angles in a circle<\/a> shows why/,
  )
  // the text says that this is a proof, where it could lie, and what the other arc and the diameter do
  for (const wanted of [
    /Where could this picture lie\?/,
    /One picture shows only one of the three cases/,
    /half of 260°, which is 130°/,
    /Thales' theorem/,
    /8\.0767/,
    /Euclid/,
    /Inside the circle, outside the circle/,
    /carpenter's square/,
  ])
    assert.match(insight, wanted)
  // the colors: x is orange and y is violet, the arc is teal, and the same in the words
  assert.match(file('./anglesdraw.js'), /\[orange, teal, violet\] = words/)
  // five tabs with a long last name: the bar of Circle (and only that one) is made to fit in narrow windows
  assert.match(file('./lab.css'), /#content\[data-lesson='circle'\] \.tabs \{\n\s+gap: 16px;/)
  // and on a phone, where it scrolls, its end fades out, with room after the last tab to come out of the fade
  assert.match(
    file('./lab.css'),
    /max-width: 464px\) \{\n\s+#content\[data-lesson='circle'\] \.tabs \{\n\s+mask-image: [^\n]*\n\s+\}\n\s+#content\[data-lesson='circle'\] \.tabs:after \{\n\s+content: '';\n\s+flex: none;/,
  )
  assert.equal(guesses.length, 4)
})
test('a number that is only close never has an equal sign, and the half of what is shown fits what is shown', () => {
  // the triangle 8, 15, 16: its arc is 164.19…°, shown as 164.2°, and half of it is 82.1°
  setup(3)
  pick(1)
  film(0)
  assert.match(words('#numbers'), /^82\.1° ≈ ½ · 164\.2°/)
  assert.match(words('#numbers'), /Seen from the other arc≈ 97\.9°/)
  for (const share of [0, 0.1, 0.3, 0.6, 0.9, 1]) {
    film(share)
    const all = `${words('#numbers')} ${said()} ${words('#ask')}`
    assert.doesNotMatch(all, /= \d+\.\d{2,}°/, `${share}: ${all}`)
    for (const [, n] of said().matchAll(/= (\d+\.\d)°/g)) assert.ok(false, `a rounded number with =: ${n}`)
  }
  assert.equal(words('#mid-text'), '')
  // typed numbers are exact, and then the half is exact too, with two decimals if it needs them
  setup(4)
  type('#mid-text', '101')
  assert.match(words('#numbers'), /^50\.5° = ½ · 101°/)
  type('#mid-text', '100.3')
  assert.match(words('#numbers'), /^50\.15° = ½ · 100\.3°/)
  // a number that a hand has taken from the middle of a film is only close: whole degrees move, tenths rest
  calm.matches = false
  try {
    setup(0)
    pick(2)
    film(0.83)
    type('#mid-text', '5')
    wait(100)
    film(0.83)
    const v = words('#numbers')
    assert.doesNotMatch(v, /= \d+\.\d\d\d/)
  } finally {
    calm.matches = true
  }
})
test('the list of examples puts the points in other places, from a clean sheet, and the question stays', () => {
  const open_question = ask()
  setup(0)
  pick(2)
  film(0.5)
  choose('arcs 3')
  assert.equal(s.t, 0)
  assert.equal(s.saw, 0)
  assert.deepEqual([s.A, s.B, s.P], [200, 340, 90])
  assert.equal(arc(s).len, 140)
  assert.equal(s.free, false)
  assert.equal(s.dist, 1)
  assert.match(words('#numbers'), /^70° = ½ · 140°/)
  assert.match(words('#name'), /Arc AB 140°/)
  for (const i of [0, 1, 2, 4]) {
    choose(`arcs ${i}`)
    check(`example ${i}`)
    assert.equal(s.free, false)
  }
  assert.equal(arc(s).len, 180)
  assert.equal(words('#name'), 'Arc AB 180°')
  assert.equal(ask(), open_question, 'the question stays')
})

// ── What a second look found ────────────────────────────────────────────────
// the lines that the pen strokes in this picture, each with its color, width, dash and points
const strokes = () => {
  const out = []
  let now = [],
    dash = []
  Object.assign(paper.ctx, {
    beginPath: () => (now = []),
    moveTo: (x, y) => now.push([x, y]),
    lineTo: (x, y) => now.push([x, y]),
    setLineDash: (list) => (dash = list),
    stroke: () =>
      out.push({ color: paper.ctx.strokeStyle, width: paper.ctx.lineWidth, dash, points: now.slice() }),
  })
  paper.repaint()
  for (const name of ['beginPath', 'moveTo', 'lineTo', 'setLineDash', 'stroke']) delete paper.ctx[name]
  return out
}
// where a place on the circle is on the paper, and the direction from one point of the paper to another
const spot = (deg) => {
    const { cx, cy, R } = layout()
    return [cx + R * cos((deg * PI) / 180), cy - R * sin((deg * PI) / 180)]
  },
  way = (from, to) => atan2(from[1] - to[1], to[0] - from[0])
// the numbers of a sentence that adds or takes away: a ± b = c, true to the rounding that the sign says
const fair = (text) => {
  for (const [sum, a, op, b, sign, c] of text.matchAll(
    /(\d+(?:\.\d+)?)° ([+−]) (\d+(?:\.\d+)?)° ([=≈]) (\d+(?:\.\d+)?)°/g,
  )) {
    const made = op === '+' ? +a + +b : +a - +b
    assert.ok(abs(made - +c) < (sign === '=' ? 1e-9 : 1.01), `${sum} in "${text}"`)
  }
}
const stopAt = (id) => {
  const p = planOf(s)
  film(p.stops[p.ids.indexOf(id)] / p.end)
}

test('P outside the circle where no line from A or B meets it again is drawn, with its letter', () => {
  // the example Arc AB 60°, P just below the chord and outside: neither AP nor BP goes back into the circle
  for (const [A, B, P, dist] of [
    [240, 300, 270, 1.2],
    [240, 300, 270, 1.05],
    [10, 26, 18, 1.1],
    [220, 320, 250, 1.3],
  ]) {
    setup(0)
    pick(2)
    film(0)
    assert.doesNotThrow(
      () => touch(s, { A, B, P, free: true, dist, saw: 0, go: '' }),
      `${A} ${B} ${P} ${dist}`,
    )
    assert.ok(written().includes('P'), 'the letter P')
    check('no second point')
  }
  touch(s, { A: 240, B: 300, P: 270, free: true, dist: 1.2 })
  assert.equal(leave(s).Q, null, 'this place has no Q')
  assert.match(
    said(),
    /Outside the circle the angle is smaller: .* No triangle here: AP and BP do not meet the circle again/,
  )
  // a sweep over the paper: every place, near the chord and far, for short and long arcs
  for (const [A, B] of [
    [10, 26],
    [240, 300],
    [200, 292],
    [30, 300],
  ])
    for (let i = 0; i < 400; i++) {
      const P = (i * 137) % 360
      if ([A, B].some((Q) => abs(wrap(P - Q)) < gap)) continue
      const change = { A, B, P, free: true, dist: 1.05 + ((i * 7) % 50) / 100, saw: 0 }
      assert.doesNotThrow(() => touch(s, change), JSON.stringify(change))
    }
})
test('after a hand has taken the film over, the sentence is true for the numbers on the paper', () => {
  const seen = new Set()
  // after every stop of the film: P moves by the keys, B by the field, and the sentence follows the picture
  for (const [A, B, P] of [
    [220, 320, 70],
    [220, 320, 250],
    [240, 300, 90],
    [200, 340, 90],
  ])
    for (const id of ['ride', 'side', 'inside', 'outside', 'half']) {
      setup(0)
      pick(2)
      Object.assign(s, { A, B, P })
      film(0)
      const p = planOf(s)
      if (!p.ids.includes(id)) continue
      // a hand takes the film over at the stop, and then moves P around the whole arc in steps of a few degrees
      film(p.stops[p.ids.indexOf(id)] / p.end)
      for (let k = 0; k < 120; k++) {
        press(handles[2], k % 9 === 8 ? 'ArrowLeft' : 'ArrowRight')
        check(`${id} ${k}`)
        const v = look(s, planOf(s)),
          now = said(),
          kind = parts(v).kind
        seen.add(now.replace(/\d+(\.\d+)?/g, 'N'))
        fair(now)
        assert.doesNotMatch(now, /rides|Slide B/, 'nobody rides or slides: ' + now)
        // the claims about the case are the claims of the numbers
        if (/twice the angle at P/.test(now)) assert.equal(kind, 'side', now)
        if (/the center is outside/.test(now)) assert.equal(kind, 'outside', now)
        if (/at P, and .* at O: twice/.test(now)) assert.equal(kind, 'inside', now)
        if (/AB is a diameter/.test(now)) assert.equal(arc(v).len, 180, now)
      }
    }
  assert.ok(seen.size > 6, `${seen.size} different sentences`)
  // the film to its end, and then a typed arc: the diameter is gone from the sentence and from the numbers
  setup(0)
  pick(2)
  film(1)
  assert.match(said(), /AB is a diameter/)
  type('#mid-text', '120')
  assert.match(words('#numbers'), /^60° = ½ · 120°/)
  assert.doesNotMatch(said(), /diameter: 180°/)
  assert.match(said(), /half of it: 60°/)
  // a typed arc with tenths: nothing says = where the numbers are rounded
  type('#mid-text', '181.5')
  fair(said())
  assert.doesNotMatch(said(), /= \d+\.\d{2}°.*\d\.\d°|\d\.\d° [+−] \d+\.\d° = /)
})
test('the case that the film stopped at is not kept when a hand has moved P to another case', () => {
  setup(0)
  pick(2)
  film(0)
  // Inside, and then P moves until the center has left the angle: the picture takes away X − Y, and the words say so
  press_case('inside')
  assert.match(said(), /30° \+ 20° = 50° at P/)
  while (parts(s).kind === 'inside') press(handles[2], 'ArrowRight')
  assert.equal(parts(s).kind, 'side', 'the center goes through a side of the angle')
  while (parts(s).kind === 'side') press(handles[2], 'ArrowRight')
  assert.equal(parts(s).kind, 'outside')
  assert.match(
    said(),
    /This picture shows one case: the center is outside, so \d+(\.\d+)?° − \d+(\.\d+)?° = 50°/,
  )
  // Outside, and then P moves back to the inside
  press_case('outside')
  while (parts(s).kind !== 'inside') press(handles[2], 'ArrowLeft')
  assert.match(
    said(),
    /\d+(\.\d+)?° \+ \d+(\.\d+)?° = 50° at P, and \d+(\.\d+)?° \+ \d+(\.\d+)?° = 100° at O: twice/,
  )
  // a hand that takes the film over in the middle of the second scene and moves P to the outside case: no sentence of the scene
  // that cuts the angle in two
  setup(0)
  pick(2)
  film(0)
  const q = planOf(s)
  film((q.start.inside + 0.1 * 8.8) / q.end)
  assert.match(said(), /The diameter through P cuts the angle in two/)
  while (parts(look(s, planOf(s))).kind !== 'outside') press(handles[2], 'ArrowRight')
  assert.match(said(), /^P looks at the arc AB, 100°, and the angle at P is half of it: 50°/)
  // On a side, and one step further: the piece of the scene is the angle APD, not the angle at P
  setup(0)
  pick(2)
  film(0)
  press_case('side')
  assert.match(said(), /twice the angle at P/)
  press(handles[2], 'ArrowRight')
  assert.match(said(), /twice the angle APD/)
  assert.doesNotMatch(said(), /twice the angle at P/)
  // the film to its end, and then B moves: no diameter any more
  film(1)
  assert.match(said(), /AB is a diameter/)
  press(handles[1], 'ArrowLeft')
  assert.doesNotMatch(said(), /diameter/)
  assert.match(said(), /^P looks at the arc AB, 179°, and the angle at P is half of it: 89\.5°/)
})
test('the last scene says whether the arc grows or shrinks, and ends for 8, 15 and 16 with the reason that it is not 90°', () => {
  for (const [example, verb] of [
    ['arcs 0', 'grows'],
    ['arcs 1', 'shrinks'],
    ['arcs 3', 'grows'],
  ]) {
    setup(0)
    pick(2)
    choose(example)
    const p = planOf(s)
    film((p.start.half + 0.3 * 9.6) / p.end)
    assert.match(said(), new RegExp(`the arc AB ${verb} to 180°`), example)
  }
  setup(3)
  pick(1)
  const p = planOf(s)
  film(1)
  assert.match(
    said(),
    /A diameter makes 90°\. This circle has 2R ≈ 16\.15, more than 16, so the side 16 gives 82\.1°/,
  )
  film((p.start.half + 0.3 * 9.6) / p.end)
  assert.match(said(), /the arc AB grows to 180°/)
})
test('nothing gives the answer away before the guess: not the name of the picture, the formula, the corner or the words', () => {
  for (let q = 0; q < 4; q++) {
    setup(q)
    assert.ok(!solved())
    assert.equal(words('#name'), 'Arc AB', `question ${q}`)
    assert.doesNotMatch(words('#numbers'), /\d|½/, `question ${q}`)
    assert.match(words('#numbers'), /^\?At the edge/)
    assert.doesNotMatch(said(), /\d/)
    assert.doesNotMatch(String($('#state').innerHTML), /twice/)
    // the corner of a right angle is a number too
    const corners = strokes().filter(
      ({ color, points }) =>
        color === '#fa873b' &&
        points.length === 3 &&
        abs(
          (points[0][0] - points[1][0]) * (points[2][0] - points[1][0]) +
            (points[0][1] - points[1][1]) * (points[2][1] - points[1][1]),
        ) < 1e-6,
    )
    assert.equal(corners.length, 0, `question ${q}: a corner`)
    pick(guesses[q].chips.findIndex(([, , right]) => right))
    assert.match(words('#name'), /^Arc AB \d/)
    assert.match(words('#numbers'), /^\d+(\.\d+)?°/)
  }
  // after the guess about the diameter the corner comes
  setup(2)
  pick(1)
  film(0)
  assert.ok(
    strokes().some(({ color, points }) => color === '#fa873b' && points.length === 3),
    'a right angle after the guess',
  )
  // the text that a screen reader hears of the picture does not say it either
  assert.doesNotMatch(
    readFileSync(new URL('./angles.js', import.meta.url), 'utf8').match(/picture:\s+'([^']*)'/)[1],
    /twice|half/,
  )
})
test('the gray mark of a right answer lies on the angle, and the far mark stays away from the places of the proof', () => {
  // Q2, the right answer 130°: the dashed rays are the lines PA and PB
  setup(1)
  pick(2)
  film(0)
  const rays = strokes().filter(
    ({ color, dash, points }) => color === paper.gray && dash.length && points.length === 2,
  )
  assert.equal(rays.length, 2)
  const [P, A, B] = [s.P, s.A, s.B].map(spot),
    [h1, h2] = rays.map(({ points: [from, to] }) => way(from, to)),
    want = [way(P, A), way(P, B)]
  near(rays[0].points[0][0], P[0], 6)
  for (const h of [h1, h2])
    assert.ok(
      want.some((w) => abs(wrap((h - w) * (180 / PI))) < 1e-6),
      `${h} ${want}`,
    )
  // Q1, the far mark: its place is far from the three places of the base case
  for (const [A, B, P] of [
    [220, 320, 70],
    [240, 300, 90],
    [200, 340, 90],
    [100, 130, 300],
  ]) {
    setup(0)
    pick(2)
    Object.assign(s, { A, B, P })
    film(0)
    const [mark] = strokes().filter(
        ({ color, dash, points }) => color === paper.gray && dash.length && points.length === 2,
      ),
      { cx, cy } = layout(),
      at = (mark.points[0][0] - cx) * 0 + (atan2(cy - mark.points[0][1], mark.points[0][0] - cx) * 180) / PI,
      p = planOf(s)
    for (const w of [p.sp.S, p.sp.I, p.sp.O]) {
      if (w === null) continue
      assert.ok(abs(wrap(at - (s.A + p.dir * w))) > 60, `${A} ${B}: ${at} is near ${s.A + p.dir * w}`)
    }
  }
})
test('the sums of the proof are on the paper at the stops of the film, and the angles at A and B have their letters', () => {
  for (const [A, B, P] of [
    [220, 320, 70],
    [240, 300, 90],
    [200, 340, 90],
    [220, 320, 250],
  ]) {
    setup(0)
    pick(2)
    Object.assign(s, { A, B, P })
    film(0)
    const { len } = arc(s),
      list = (id) => (stopAt(id), written())
    assert.ok(list('inside').includes(`${len / 2}°`), `${len / 2}° at P, ${len}° at O: ${written()}`)
    assert.ok(written().includes(`${len}°`))
    if (planOf(s).ids.includes('outside')) assert.ok(list('outside').includes(`${len / 2}°`))
    // the base case has a letter at P and one at A, and the second triangle one at P and one at B. Where a narrow angle has no room
    // for a letter, it is left out.
    const [x, y] = [list('side'), list('inside')].map((all, i) => all.filter((t) => t === 'xy'[i]).length)
    assert.ok(len < 90 || (x >= 1 && y >= 1), `${A} ${B} ${P}`)
    if (len === 100 || len === 260) assert.ok(x >= 2 && y >= 2, `${A} ${B} ${P}: ${x} ${y}`)
  }
})
test('the marks for equal sides stand between the letters and the center, and a letter has a white edge over the lines', () => {
  setup(0)
  pick(2)
  film(0)
  stopAt('inside')
  const v = look(s, planOf(s)),
    { cx, cy, R } = layout(),
    O = [cx, cy],
    corner = (deg) => spot(deg),
    ticks = strokes().filter(({ width, points }) => width === 2.2 && points.length === 2)
  assert.equal(ticks.length, 3)
  for (const { points } of ticks) {
    const m = [(points[0][0] + points[1][0]) / 2, (points[0][1] + points[1][1]) / 2],
      on = [v.P, v.A, v.B]
        .map(corner)
        .find((T) => hypot(m[0] - (O[0] + 0.62 * (T[0] - O[0])), m[1] - (O[1] + 0.62 * (T[1] - O[1]))) < 1e-6)
    assert.ok(on, 'a mark at 0.62 of a radius')
  }
  assert.ok(R > 100)
})
test('P outside the circle keeps its dot and its letter on the paper, and the circle itself is always possible', () => {
  for (const [w, h] of [
    [800, 520],
    [390, 460],
    [402, 560],
  ]) {
    size(w, h)
    const { cx, cy, R, floor } = layout()
    for (let d = 0; d < 360; d += 5) {
      const r = reach(d),
        [px, py] = [cx + r * R * cos((d * PI) / 180), cy - r * R * sin((d * PI) / 180)]
      assert.ok(r >= 1, `${d}`)
      if (r > 1 + 1e-9) {
        assert.ok(px >= 36 - 1e-6 && px <= w - 36 + 1e-6, `x ${w} ${d}: ${px}`)
        assert.ok(py >= 36 - 1e-6 && py <= floor - 14 + 1e-6, `y ${w} ${d}: ${py}`)
      }
    }
  }
  size(800, 520)
  // P goes up and out with the keys: it stops where it is still on the paper
  setup(0)
  pick(2)
  film(0)
  $('#free').onchange({ target: { checked: true } })
  film(0)
  for (let k = 0; k < 60; k++) press(handles[2], 'ArrowUp')
  const [px, py] = middle(handles[2]),
    { floor } = layout()
  assert.ok(py >= 36 - 1e-6 && py <= floor, `P at ${px} ${py}`)
  assert.ok(px >= 36 - 1e-6 && px <= paper.W - 36 + 1e-6)
  // the same with the mouse, up and out
  const P = handles[2]
  P.setPointerCapture = () => {}
  P.onpointerdown({ button: 0, isPrimary: true, pointerId: 1, clientX: px, clientY: py })
  P.onpointermove({ clientX: layout().cx, clientY: -200 })
  const [qx, qy] = middle(handles[2])
  assert.ok(qy >= 36 - 1e-6, `P at ${qx} ${qy}`)
  P.onpointerup?.({ pointerId: 1 })
  // to the side there is room: P goes out as far as the hand takes it
  Object.assign(s, { P: 180, dist: 1.4 })
  press(handles[2], 'ArrowDown')
  assert.ok(s.dist > 1.3, `${s.dist}`)
})
test('the letters at the left and the right of the circle have room on a narrow paper', () => {
  for (const w of [360, 402, 420, 480, 600, 640, 800]) {
    size(w, 1000)
    const { cx, R } = layout()
    assert.ok(cx - R >= 34, `${w}: ${cx - R}`)
  }
  size(800, 520)
})
test('the point that a hand moved last lies on top, so that a press on it takes it again where it is held next to another', () => {
  setup(0, { hinted: true })
  pick(2)
  film(0)
  const z = (i) => +handles[i].style.zIndex
  press(handles[2], 'ArrowRight')
  assert.equal(s.last, 'P')
  assert.ok(z(2) > z(0) && z(2) > z(1))
  press(handles[0], 'ArrowRight')
  assert.equal(s.last, 'A')
  assert.ok(z(0) > z(1) && z(0) > z(2))
  press(handles[1], 'ArrowRight')
  assert.ok(z(1) > z(0) && z(1) > z(2))
})
test('the names of the books, the way back and the questions with the words that were wrong', () => {
  const insight = readFileSync(new URL('./angles.js', import.meta.url), 'utf8')
  for (const wanted of [
    /<strong>inscribed angle<\/strong>/,
    /<strong>central angle<\/strong>/,
    /Inscribed Angle Theorem/,
    /exterior angle/,
    /on that side of AB only the points of the circle see exactly half/,
    /neither AP nor BP meets the circle again/,
    /on both sides of AB/,
    /jumps from 50° to 130°/,
  ])
    assert.match(insight, wanted)
  assert.doesNotMatch(insight, /Extend AP/)
  // question 2 does not call the arc of 100° the arc AB, which is the arc of 260° from there
  assert.match(guesses[1].says, /A and B cut off an arc of 100°\. Now P stands on that short arc/)
  assert.doesNotMatch(guesses[1].chips.map(([, why]) => why).join(' '), /100° is the arc AB/)
  assert.doesNotMatch(guesses[0].chips.map(([, why]) => why).join(' '), /everywhere/)
  // the example that has P on the short arc does not call the arc of 100° the arc AB, and does not name the arc of 260° that P
  // looks at, which is the answer of the second question
  assert.match(insight, /name: 'A and B 100° apart, P on the short arc'/)
  assert.doesNotMatch(insight.match(/const examples = [\s\S]*?\n\}\n/)[0], /260/)
  // question 4: the right answer is not the only one with a decimal, and the others are typical mistakes
  assert.deepEqual(
    guesses[3].chips.map(([label]) => label),
    ['68.2°', '82.1°', '90°', '97.9°'],
  )
  const t = triangle()
  near(68.2, (acos((8 * 8 + 16 * 16 - 15 * 15) / (2 * 8 * 16)) * 180) / PI, 1)
  near(97.9, 180 - t.angle, 1)
  assert.match(guesses[3].says, /angle opposite the side 16/)
  setup(3)
  pick(1)
  film(0)
  assert.match(said(), /The side 16 cuts off the arc AB/)
  // the hand task about inside names its triangle
  setup(6)
  $('#show-me').onclick()
  assert.match(ask(), /triangle PQ[AB]\./)
})
test('a button that cannot be pressed says why, and a number that is only close says so in the tiles', () => {
  setup(0)
  assert.match($('#cases').innerHTML, /disabled title="Comes after the guess"/)
  pick(2)
  film(0)
  type('#mid-text', '180')
  const html = $('#cases').innerHTML
  assert.match(html, /data-case="side" aria-pressed="false" disabled title="Needs a shorter arc"/)
  assert.match(html, /data-case="outside" aria-pressed="false" disabled title="Needs a shorter arc"/)
  assert.doesNotMatch(html, /data-case="inside"[^>]*disabled/)
  $('#free').onchange({ target: { checked: true } })
  assert.match($('#cases').innerHTML, /disabled title="Only for P on the circle"/)
  $('#free').onchange({ target: { checked: false } })
  // the tiles and the row of the formula with ≈: 82.1° is only close
  setup(3)
  pick(1)
  film(0)
  assert.match(words('#numbers'), /At the edge ∠APB≈ 82\.1°In the middle ∠AOB≈ 164\.2°/)
  assert.match(words('#numbers'), /Seen from the other arc≈ 97\.9°/)
  setup(0)
  pick(2)
  film(0)
  assert.doesNotMatch(words('#numbers'), /≈ \d+°/, 'exact numbers have no sign')
})
test('the words of the film have the colors of the picture: the angle outside at O is orange, as its wedge', () => {
  setup(0)
  pick(2)
  film(0)
  press_case('side')
  assert.match($('#state').innerHTML, new RegExp(`<b style="color:${paper.words[0]}">angle outside</b>`))
})
test('a sentence of the film does not say = where the numbers that it shows are rounded', () => {
  // an arc of 101° in a film that plays: whole degrees are shown, and 50.5° is shown as 51°
  calm.matches = false
  try {
    setup(0)
    pick(2)
    Object.assign(s, { A: 220, B: 321, P: 70 })
    const all = []
    for (let k = 0; k < 230 && s.t < planOf(s).end - 0.05; k++) {
      wait(200)
      all.push(said())
    }
    assert.ok(
      all.some((now) => /at O: twice/.test(now)),
      'the sums were there',
    )
    for (const now of all) {
      fair(now)
      if (/at O: twice/.test(now)) assert.match(now, /≈/, now)
      assert.doesNotMatch(now, /51°, half of/, now)
    }
    assert.ok(all.some((now) => /about half of the arc AB, 101°/.test(now)))
  } finally {
    calm.matches = true
  }
  // an arc with tenths over 172°: the half of the arc has two decimals, a piece of it one
  setup(0)
  pick(2)
  Object.assign(s, { A: 0, B: 181.5, P: 270 })
  film(0)
  stopAt('side')
  fair(said())
  assert.match(said(), /twice the angle APD/)
  assert.doesNotMatch(said(), /= 90\.75°/)
})
test('the label "Drag P" is there for the first question only, never in a task that says itself what to drag', () => {
  setup(0)
  assert.ok(written().includes('Drag P'))
  for (let n = guesses.length; n < guesses.length + 5; n++) {
    setup(n)
    assert.equal($('#chips').hidden, true)
    assert.ok(!written().includes('Drag P'), ask())
  }
})
