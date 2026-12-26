// The tab Slope of sine without a browser: the push and its exact form, the film as a function of time, the panel, the questions, the
// hands, the drawing in every state, and the program
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import {
  $,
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
  { start: shared } = await import('./calculus.js'),
  { start: unitStart } = await import('./circle.js'),
  { start, openSine, drawSine, sineCode } = await import('./sine.js'),
  { planOf, guessOf, layout } = await import('./sinedraw.js'),
  {
    unitK,
    sinc,
    chord,
    landing,
    slope,
    goal,
    plan,
    frame,
    look,
    adopt,
    guesses,
    from,
    big,
    closest,
    stepAt,
  } = await import('./sine.mjs'),
  { once } = await import('./circle.mjs'),
  { PI, sin, cos, abs, hypot } = Math
lesson({ ...shared, ...unitStart, ...start }, { slope: [openSine, drawSine] })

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
  // A question starts from a clean sheet, so the angle, the unit and the step are put in after it has begun.
  setup = (go, change) => {
    open('slope')
    for (let k = 0; k < { '': 0, wave: 1, cos: 2 }[go]; k++) next()
    pick(1)
    Object.assign(s, change)
  },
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
  near = (a, b, digits = 9) => assert.ok(abs(a - b) < 10 ** -digits, `${a} is not ${b}`),
  // angles that can go wrong: the axes, all four quarters, tiny ones, more than a turn, negative ones
  angles = [0, 1e-9, 0.01, 0.3, PI / 6, 1, PI / 2, 2, PI, 4, (3 * PI) / 2, 6, 2 * PI, 7, -0.5, -PI, 4 * PI],
  kinds = ['', 'cos', 'wave'],
  moments = Array.from({ length: 49 }, (_, i) => i / 48)

test('the step is a chord at a right angle to the radius through its middle, and the rise is exact, checked with mpmath', () => {
  // (sin(θ + h) − sin θ) ÷ h for these, from mpmath with 30 digits
  for (const [theta, h, q] of [
    [PI / 3, 0.01, 0.495661575774],
    [PI / 6, 0.1, 0.839603576018],
    [PI / 3, 0.001, 0.499566904001],
    [PI / 2, 0.001, -0.000499999958333],
    [PI / 3, 0.5, 0.267392316066],
    [0, 0.001, 0.999999833333],
  ])
    near(slope(theta, h, 1), q, 11)
  // the same for cos: (cos(θ + h) − cos θ) ÷ h
  near(slope(PI / 2, 0.001, 1, 'cos'), -0.999999833333, 11)
  near(slope(0, 0.001, 1, 'cos'), -0.000499999958333, 12)
  // in degrees: the slope of sin(x°) per degree is π/180 times as large
  near(slope(PI / 3, 1, PI / 180), 0.00859430335496, 12)
  near(slope(0, 0.1, PI / 180), 0.017453283659, 11)
  near(goal(PI / 3, PI / 180), 0.00872664625997, 12)
  near(unitK('deg'), PI / 180, 15)
  for (const theta of angles)
    for (const a of [0.001, 0.2, 0.5, 1, 2]) {
      const { c, m, rise, left } = chord(theta, a),
        [px, py, qx, qy] = [cos(theta), sin(theta), cos(theta + a), sin(theta + a)]
      near(c, hypot(qx - px, qy - py), 12)
      near(c, 2 * sin(a / 2), 15)
      near(rise, qy - py, 12)
      near(left, px - qx, 12)
      // the chord stands at a right angle to the radius at m: no part of the step goes along it
      near((qx - px) * cos(m) + (qy - py) * sin(m), 0, 12)
      // and the exact form: rise ÷ a = cos(θ + a/2) · sin(a/2) ÷ (a/2)
      near(rise / a, cos(m) * sinc(a / 2), 12)
      near(slope(theta, a, 1), (sin(theta + a) - sin(theta)) / a, 10)
    }
  // no difference of two nearly equal numbers: the quotient is right to 11 digits at h = 1e-12, where the plain one has noise
  for (const theta of angles) near(slope(theta, 1e-12, 1), cos(theta), 11)
  assert.ok(Math.abs((sin(1 + 1e-12) - sin(1)) / 1e-12 - cos(1)) > 1e-8)
})
test('the big triangle, turned by a quarter turn and shrunk by the chord, is the small triangle of the step', () => {
  for (const theta of [0.3, PI / 3, 2, PI, 4, -1]) {
    const a = 0.5,
      [P, Q] = [
        [cos(theta), sin(theta)],
        [cos(theta + a), sin(theta + a)],
      ],
      [O, F, M] = landing(theta, a, 0),
      [o, f, m] = landing(theta, a, 1),
      { m: mid, c } = chord(theta, a)
    // before: O at the center, M on the circle at the angle m, a right angle at F
    assert.deepEqual(O, [0, 0])
    near(hypot(...M), 1, 12)
    near(M[0], cos(mid), 12)
    near((O[0] - F[0]) * (M[0] - F[0]) + (O[1] - F[1]) * (M[1] - F[1]), 0, 12)
    // after: on P, with the corner above P at the height of Q, and on Q
    ;[
      [o, P],
      [f, [P[0], Q[1]]],
      [m, Q],
    ].forEach(([got, want]) => near(hypot(got[0] - want[0], got[1] - want[1]), 0, 12))
    // on its way, it keeps its shape: the right angle at F stays, and the hypotenuse has the length of the moment
    for (const p of [0.25, 0.5, 0.8]) {
      const [x, y, z] = landing(theta, a, p)
      near((x[0] - y[0]) * (z[0] - y[0]) + (x[1] - y[1]) * (z[1] - y[1]), 0, 12)
      near(hypot(z[0] - x[0], z[1] - x[1]), 1 + (c - 1) * p, 12)
    }
  }
})

test('the film is a function of the time: shares from 0 to 1 that never jump, and an angle that never jumps', () => {
  for (const go of kinds)
    for (const unit of ['rad', 'deg'])
      for (const theta of [0.5, PI, 5.5, -1, 7]) {
        const p = plan(go),
          st = { theta, unit, h: unit === 'deg' ? 5 : 0.1, seen: 0, go, t: 0 }
        let before = look({ ...st, t: 0 }, p)
        for (let t = 0.02; t <= p.end + 1e-9; t += 0.02) {
          const now = look({ ...st, t }, p)
          for (const [key, v] of Object.entries(now)) {
            if (typeof v === 'number' && !['theta', 'h'].includes(key)) {
              assert.ok(v >= -1e-12 && v <= 1 + 1e-12, `${key} is ${v} at ${t}`)
              assert.ok(abs(v - before[key]) < 0.06, `${key} jumps at ${t}: ${before[key]} to ${v}`)
            }
          }
          // the angle: the same point on the circle, or close by
          const turn = ((((now.theta - before.theta) % (2 * PI)) + 3 * PI) % (2 * PI)) - PI
          assert.ok(abs(turn) < 0.25, `the point jumps at ${t}, ${go}: ${turn}`)
          // h glides on a scale of powers of ten, with two digits: no more than 16 % at a time
          assert.ok(abs(Math.log(now.h / before.h)) < 0.16, `h jumps at ${t}: ${before.h} to ${now.h}`)
          before = now
        }
      }
  // The film starts where the picture rests, and ends in the picture that stays.
  const p = plan('')
  near(look({ theta: 1, unit: 'rad', h: 0.1, seen: 0, go: '', t: 0.001 }, p).rise, 0, 6)
  assert.deepEqual(p.stops.length, 6)
  assert.equal(p.end, p.stops.at(-1))
  assert.deepEqual(plan('cos').ids, ['push', 'straight', 'turn', 'shrink', 'exact'])
  assert.deepEqual(plan('wave').ids, ['wave'])
  // h starts at the step of the hand, or at a step that can be seen, and ends at the smallest one
  assert.equal(from({ h: 0.1, unit: 'rad' }), big('rad'))
  assert.equal(from({ h: 0.3, unit: 'rad' }), 0.3)
  assert.equal(from({ h: 5, unit: 'deg' }), 30)
  assert.equal(stepAt({ h: 0.3, unit: 'rad' }, 1), closest('rad'))
  assert.equal(stepAt({ h: 0.3, unit: 'rad' }, 0), 0.3)
  assert.equal(closest('deg'), 0.1)
  // the film takes P to its place at the start of the wave, round once, and back to where it was
  for (const theta of [1, 5, -1, 8]) {
    const st = { theta, unit: 'rad', h: 0.1, seen: 0, go: 'wave' },
      q = plan('wave'),
      at = (t) => look({ ...st, t }, q).theta
    near(once(at(q.end)), once(theta), 9)
    near(once(at(q.start.wave + 0.14 * (q.end - q.start.wave))), 0, 9)
  }
})
test('a hand takes the film over where it is, and nothing jumps', () => {
  open('slope')
  pick(1)
  const p = planOf(s)
  for (const t of [0.7, 2, 5, 9, 14, 19, 24, 28, 30, 31]) {
    const before = look({ ...s, t }, p)
    const taken = { ...s, t: 0, ...adopt({ ...s, t }, p) }
    const after = look(taken, p)
    // the picture rests in the frame where the film was
    for (const key of ['rise', 'chord', 'mid', 'square', 'turn', 'room', 'waves', 'run', 'back'])
      near(after[key], before[key], 9)
    near(after.h, before.h, 6)
    near(((after.theta - before.theta + 3 * PI) % (2 * PI)) - PI, 0, 9)
    assert.equal(after.film, false)
    assert.equal(after.rest, 1)
  }
})

test('a hand that takes the film over leaves an angle with a name as it is', () => {
  setup('', { theta: PI / 2, h: 0.1 })
  film(0.3)
  type('#h-text', '0.2')
  assert.equal(s.theta, PI / 2)
  assert.match(words('#numbers'), /cos θ0/)
  setup('wave', { theta: PI / 6 })
  film(0.5)
  const then = look(s, planOf(s)).theta
  type('#h-text', '0.2')
  // in the middle of the run, it keeps the angle of the film: the same point of the circle, not a jump
  near(((s.theta - then + 3 * PI) % (2 * PI)) - PI, 0, 9)
  // and at the end of the film, it is the angle that it was
  setup('wave', { theta: PI / 6 })
  film(1)
  type('#h-text', '0.2')
  assert.equal(s.theta, PI / 6)
})
test('the first screen is the question, with a drawing that fills the paper and nothing that gives the answer away', () => {
  open('slope')
  assert.equal(
    ask(),
    'P goes round counter-clockwise, one radian every second. At the very top, how fast does its height change?',
  )
  assert.deepEqual(chips(), ['1', '0', '−1', 'π/2'])
  assert.equal($('#ask-label').textContent, 'Guess first')
  assert.equal(s.theta, PI / 2)
  assert.equal(s.seen, 0)
  assert.equal(s.t, 0)
  assert.match(said(), /^The slope of a wave is how fast its height changes when the angle grows\.$/)
  // the numbers wait for the guess, and so does the paper
  const panel = words('#numbers')
  assert.match(panel, /\?/)
  assert.doesNotMatch(panel, /cos θ ≈|−0\.0005|1\/2|√3/)
  const first = sketch()
  assert.doesNotMatch(written().join('|'), /guess|rise|cos|left|step|\d\.\d/)
  // it does not matter how many times it is drawn
  assert.equal(sketch(), first)
  check('the first screen')
  // On a laptop the circle is large and in the middle, on a phone it keeps its size when the card comes.
  const L = layout(look(s, planOf(s)))
  assert.ok(L.R > 100, `R ${L.R}`)
  for (const [w, h] of [
    [800, 520],
    [639, 498],
    [390, 460],
  ]) {
    size(w, h)
    const a = layout({ room: 0, waves: 0 }),
      b = layout({ room: 1, waves: 0 })
    assert.equal(a.R, b.R, `the circle does not shrink when the card comes, ${w}`)
    assert.ok(a.R > 0.2 * Math.min(w, h), `${w} x ${h}: ${a.R}`)
    assert.ok(layout({ room: 1, waves: 1 }).Rw > 25)
  }
  // the card keeps its room on every laptop paper, beside the circle and inside the paper
  for (const width of [560, 600, 700, 900, 1100]) {
    size(width, 498)
    const { card, cx, R } = layout({ room: 1, waves: 0 })
    assert.ok(card.w >= 200 && card.x + card.w <= width - 14, `${width}: card ${card.x} + ${card.w}`)
    assert.ok(cx + R + 20 <= card.x, `${width}: the circle and the card are side by side`)
  }
  size(800, 520)
})
test('a film that somebody plays before any guess shows the numbers as it comes to them', () => {
  open('slope')
  assert.match(words('#numbers'), /\?/)
  $('#play').onclick()
  assert.ok(s.t > 0)
  assert.doesNotMatch(words('#numbers'), /\?/)
  assert.equal($('#ask-label').textContent, 'Guess first')
  // the guess can still be made
  pick(1)
  assert.equal(solved(), true)
})
test('after the guess, the numbers come and the film shows why', () => {
  open('slope')
  pick(1)
  assert.equal(solved(), true)
  assert.equal($('#ask-label').textContent, 'You got it!')
  assert.doesNotMatch(words('#numbers'), /\?/)
  assert.equal(s.t, plan('').end)
  assert.equal($('#play span').textContent, 'Play again')
  check('after the guess')
  // the film as the picture says it, scene by scene
  const lines = []
  for (const share of moments) {
    film(share)
    lines.push(said())
  }
  assert.deepEqual([...new Set(lines)].length, 9, [...new Set(lines)].join('\n'))
  for (const line of lines) {
    // a caption is one line on a laptop, so that the paper keeps its size
    assert.ok(line.length <= 90, `${line.length} letters: ${line}`)
    assert.doesNotMatch(line, /!|—| – |= −?\d+\.\d{3,}/, line)
  }
})
test('the words are true in degrees and for the sideways place as well', () => {
  const at = (go, change, scene, share) => {
    setup(go, change)
    const p = plan(go)
    film((p.start[scene] + share * (p.stops[p.ids.indexOf(scene)] - p.start[scene])) / p.end)
    return said()
  }
  // in degrees, the slope heads for π/180 · cos θ, and the arc is a = π/180 · h
  assert.match(at('', { unit: 'deg', h: 5 }, 'shrink', 0.5), /settles near π\/180 · cos θ\.$/)
  assert.match(
    at('', { unit: 'deg', h: 5 }, 'exact', 0.3),
    /rise ÷ h = π\/180 · cos\(θ \+ a\/2\) · sin\(a\/2\) ÷ \(a\/2\), where a = π\/180 · h\.$/,
  )
  assert.match(
    at('', { unit: 'rad', h: 0.1 }, 'exact', 0.3),
    /^Exactly, rise ÷ h = cos\(θ \+ h\/2\) · sin\(h\/2\) ÷ \(h\/2\)\.$/,
  )
  // the film names what the limit needs: cos has no jumps, and the squeeze
  assert.equal(
    at('', { h: 0.1 }, 'exact', 0.9),
    'The factors head for cos θ (cos has no jumps) and 1 (the squeeze).',
  )
  assert.equal(
    at('', { unit: 'deg', h: 5 }, 'exact', 0.9),
    'The factors head for π/180 · cos θ (cos has no jumps) and 1 (the squeeze).',
  )
  // for x, the same with −sin, and in degrees the minus sign stands before π/180
  assert.match(at('cos', { h: 0.1 }, 'shrink', 0.5), /Δx ÷ h settles near −sin θ\.$/)
  assert.match(
    at('cos', { h: 0.1 }, 'exact', 0.3),
    /^Exactly, Δx ÷ h = −sin\(θ \+ h\/2\) · sin\(h\/2\) ÷ \(h\/2\)\.$/,
  )
  assert.equal(
    at('cos', { unit: 'deg', h: 5 }, 'exact', 0.9),
    'The factors head for −π/180 · sin θ (sin has no jumps) and 1 (the squeeze).',
  )
  assert.match(at('cos', { unit: 'deg', h: 5 }, 'shrink', 0.5), /settles near −π\/180 · sin θ\.$/)
  // the program for cos is the slope of cos, at the angle of the page
  setup('cos', {})
  assert.match(sineCode(s), /slope of cos:/)
})
test('the names of the sides of the small triangle say which way they point', () => {
  const at = (theta) => {
    setup('', { theta, h: 0.5 })
    const p = plan('')
    film((p.start.turn + 0.97 * (p.stops[2] - p.start.turn)) / p.end)
    return written()
  }
  // in the first quarter P goes up and to the left, in the third it goes down and to the right
  const [first, third] = [at(PI / 3), at((5 * PI) / 4)]
  assert.ok(first.includes('rise') && first.includes('left') && !first.includes('fall'))
  assert.ok(third.includes('fall') && third.includes('right') && !third.includes('rise'))
})
test('every number on the paper and in the panel is as true as its sign says', () => {
  for (const [theta, unit] of [
    [PI / 3, 'rad'],
    [PI / 6, 'rad'],
    [1.2345, 'rad'],
    [PI / 3, 'deg'],
    [PI, 'rad'],
  ]) {
    setup('', { theta, unit, h: unit === 'deg' ? 5 : 0.1 })
    film(1)
    const panel = words('#numbers')
    assert.doesNotMatch(panel, /= −?\d+\.\d{3,}/, panel)
    for (const share of [0.2, 0.55, 0.62, 1]) {
      film(share)
      for (const text of [words('#numbers'), written().join('|'), said()])
        assert.doesNotMatch(text, /= −?\d+\.\d{3,}|undefined|NaN|Infinity|\[object/, text)
    }
  }
  // Exact values by name, and a rounded one with the sign that says so
  setup('', { theta: PI / 3 })
  film(1)
  assert.match(words('#numbers'), /cos θ = 0\.51\/2/)
  setup('', { theta: PI / 6 })
  film(1)
  assert.match(words('#numbers'), /cos θ ≈ 0\.866\s*√3\/2/)
  // in degrees, the goal has the factor π/180, and its digits
  setup('', { theta: PI / 3, unit: 'deg', h: 5 })
  film(1)
  assert.match(words('#numbers'), /π\/180 · cos θ0\.008727/)
  // the film ends at h = 0.001, and the quotient is then as in mpmath: 0.4996 and 0.49957
  setup('', { theta: PI / 3 })
  film((plan('').start.exact + 1) / plan('').end)
  assert.equal(look(s, planOf(s)).h, 0.001)
  assert.match(words('#numbers'), /rise ÷ h0\.4996/)
})

test('people guess first, and every answer says why', () => {
  assert.equal(guesses.length, 5)
  for (const [n, g] of guesses.entries()) {
    assert.equal(g.chips.filter(([, , right]) => right).length, 1, g.says)
    assert.equal(new Set(g.chips.map(([label]) => label)).size, g.chips.length)
    g.chips.forEach(([label, why, right, at]) => {
      // at most 111 letters, and a plain sentence
      assert.ok(why.length < 112, `${g.key}, ${label}: ${why.length} letters`)
      assert.match(why, /^[A-Za-zπ√−0-9].*[.]$/, why)
      assert.doesNotMatch(why, /!|—| – /, why)
      assert.equal(typeof at, 'number')
    })
    open('slope')
    for (let k = 0; k < n; k++) next()
    assert.equal(ask(), g.says)
    assert.equal($('#ask-label').textContent, 'Guess first')
    // nothing gives the answer away: not the panel, with its labels, and not the paper
    const panel = words('#numbers'),
      rest = panel.slice(panel.search(/(rise|Δx) ÷ h/))
    assert.equal(rest.match(/\?/g).length, 4, `${g.key}: ${panel}`)
    assert.doesNotMatch(rest, /\d\.\d|√|[=≈]|cos|sin|π/, `${g.key}: ${panel}`)
    // and not the description of the picture for people who cannot see it
    assert.doesNotMatch($('#graph')['aria-label'], /cos θ|rise is|settles|times the step/, g.key)
    assert.doesNotMatch(written().join('|'), /guess|rise|left|step|\d\.\d/, g.key)
    assert.doesNotMatch($('#numbers').innerHTML, /so (rise|Δx)/, 'the sentence for listeners waits too')
    assert.deepEqual(
      chips(),
      g.chips.map(([label]) => label),
    )
    g.chips.forEach(([label, why, right], i) => {
      open('slope')
      for (let k = 0; k < n; k++) next()
      pick(i)
      assert.equal(ask(), why.replace(/ ([+−·÷=]) /g, ' $1 ').replaceAll('\u00a0', ' '), `${g.key}, ${label}`)
      assert.equal(s.go, g.go)
      assert.equal(solved(), !!right, `${g.key}, ${label}`)
      if (!right) assert.equal($('#ask-label').textContent, 'Not quite')
      check(`${g.key}, ${label}`)
    })
  }
  // the wrong answers are the typical mistakes
  const says = (key, label) => guesses.find((g) => g.key === key).chips.find(([l]) => l === label)[1]
  assert.match(says('top', '1'), /speed along the circle/)
  assert.match(says('top', '−1'), /left, at θ = π/)
  assert.match(says('where', 'left'), /falls straight down/)
  assert.match(says('third', '√3/2'), /height/)
  assert.match(says('degrees', '1'), /radians/)
})
test('the numbers in the reasons are true, checked with mpmath', () => {
  const says = (key, label) => guesses.find((g) => g.key === key).chips.find(([l]) => l === label)[1]
  // at the top, for h = 0.001, rise ÷ h is −0.0005 (−0.000499999958)
  near(slope(PI / 2, 0.001, 1), -0.0005, 9)
  for (const label of ['1', '0', '−1', 'π/2'])
    assert.match(says('top', label), /h = 0\.001.*−0\.0005|−0\.0005.*h = 0\.001/)
  assert.match(says('top', 'π/2'), new RegExp((PI / 2).toFixed(3)))
  // the change of x ÷ h at the top is −0.9999998
  assert.match(says('cosine', '1'), /−0\.9999998/)
  near(slope(PI / 2, 0.001, 1, 'cos'), -0.9999998, 7)
  // at π/3: cos = 1/2, sin ≈ 0.866, and 0.4996 for h = 0.001
  near(slope(PI / 3, 0.001, 1), 0.4996, 4)
  for (const label of ['√3/2', '1/2', '−1/2', '1']) assert.match(says('third', label), /0\.4996/)
  assert.match(says('third', '√3/2'), new RegExp(sin(PI / 3).toFixed(3)))
  // at A, cos 0 = 1, and the slope at the top and the bottom is 0, at the left −1
  assert.ok(cos(0) === 1 && abs(cos(PI / 2)) < 1e-15 && cos(PI) === -1 && abs(cos((3 * PI) / 2)) < 1e-15)
  // degrees: π/180 ≈ 0.01745, 180/π ≈ 57.3, 1/180 ≈ 0.00556, and 0.017453 for h = 0.1°
  assert.match(says('degrees', '1'), new RegExp((PI / 180).toFixed(5)))
  assert.match(says('degrees', '180/π'), new RegExp((180 / PI).toFixed(1)))
  assert.match(says('degrees', '1/180'), new RegExp((1 / 180).toFixed(5)))
  near(slope(0, 0.1, PI / 180), 0.017453, 5)
  assert.match(says('degrees', 'π/180'), /0\.017453/)
  // A rounded number has no equal sign in front of it, except the exact ones that are written with =, and no plain "is" either.
  for (const g of guesses)
    for (const [label, why] of g.chips) {
      for (const [, n] of why.matchAll(/= (−?\d+\.\d+)/g))
        assert.ok(['0.001', '0.1'].includes(n), `${g.key}, ${label}: = ${n}`)
      assert.doesNotMatch(why, /\b(is|are) (only )?[+−]?\d+\.\d{3,}/, `${g.key}, ${label}: ${why}`)
    }
  // 1° is an arc of π/180, which is π times as large as 1/180, and not "a little more"
  near(PI / 180 / (1 / 180), PI, 14)
  assert.match(says('degrees', '1/180'), /about 3 times 1\/180/)
  assert.doesNotMatch(says('degrees', '1/180'), /a little more/)
})
test('every answer has a gray mark with a name, and two different answers never leave the same picture', () => {
  for (const [n, g] of guesses.entries()) {
    const marks = []
    // late, at the end of the film, and again for a second answer
    for (const [i, [label]] of g.chips.entries()) {
      open('slope')
      for (let k = 0; k < n; k++) next()
      assert.equal(guessOf(s), null, 'nothing is guessed yet')
      pick(i)
      assert.equal(guessOf(s).label, label)
      for (const share of [0.12, 0.3, 0.5, 1]) {
        film(share)
        if (g.go === 'wave' && share < 1) continue
        assert.ok(written().includes(`Your guess: ${label}`) || share < 0.2, `${g.key}, ${label}, ${share}`)
      }
      marks.push(sketch())
    }
    assert.equal(new Set(marks).size, g.chips.length, `${g.key}: two answers leave the same picture`)
    // the right answer also has its mark, and a second answer at the end of the film moves the mark
    open('slope')
    for (let k = 0; k < n; k++) next()
    pick(0)
    film(1)
    const one = sketch()
    pick(1)
    assert.equal(s.t, plan(g.go).end, 'a second answer does not play the film again')
    assert.notEqual(sketch(), one)
    assert.ok(written().includes(`Your guess: ${g.chips[1][0]}`))
    assert.ok(!written().includes(`Your guess: ${g.chips[0][0]}`))
  }
})
test('a question starts from a clean sheet, also when the next one is asked while a film runs', () => {
  for (const share of [0.05, 0.3, 0.6, 0.9]) {
    open('slope')
    pick(0)
    film(share)
    assert.ok(s.t > 0)
    $('#show-me').onclick()
    assert.equal(s.t, 0, share)
    assert.equal(s.seen, 0)
    assert.equal(s.go, 'wave')
    assert.equal(s.q, 'where')
    assert.equal(s.theta, PI / 6)
    assert.equal(ask(), guesses[1].says)
    assert.equal(solved(), false)
    assert.equal($('#ask-label').textContent, 'Guess first')
    check('the next question')
  }
  // the question about degrees opens in degrees, and the next one goes back to radians
  open('slope')
  for (let k = 0; k < 4; k++) next()
  assert.equal(s.unit, 'deg')
  assert.match(words('#numbers'), /0° = 0/)
  assert.equal(s.theta, 0)
  next()
  assert.equal(s.unit, 'rad')
  assert.match(ask(), /^Drag P to a place where the height does not change/)
})
test('every question can be solved, and the hands-on ones by hand', () => {
  const heard = new Set()
  for (let i = 0; i < 8; i++) {
    open('slope')
    for (let k = 0; k < i; k++) next()
    const question = ask()
    assert.ok(!solved(), `"${question}" is solved before`)
    heard.add(question)
    $('#show-me').onclick()
    assert.ok(solved(), `"${question}" cannot be solved`)
    check(question)
  }
  assert.equal(heard.size, 8)
  for (const [i, [says, theta, wrong]] of [
    [/^Drag P to a place where the height does not change/, PI / 2, [1, 0.5, 3, PI / 3]],
    [/^At θ = π\/3, slide h/, null, []],
    [/^With radians, drag P to a place where the slope of sin is −1\/2/, (2 * PI) / 3, [2, 1, PI / 2, 0]],
  ].entries()) {
    open('slope')
    for (let k = 0; k < 5 + i; k++) next()
    assert.match(ask(), says)
    assert.ok(!solved())
    if (theta === null) {
      // the step has to be small enough, and the angle has to be π/3
      type('#h-text', '0.1')
      assert.ok(!solved())
      type('#h-text', '0.003')
      assert.ok(!solved())
      type('#h-text', '0.002')
      assert.ok(solved())
      assert.match(ask(), /^At h = 0\.002, rise ÷ h ≈ 0\.499[0-9]+\. That is within 0\.001 of cos θ = 0\.5/)
      continue
    }
    for (const a of wrong) {
      type('#theta', String(a))
      assert.ok(!solved(), `${says}: ${a} is no answer`)
    }
    type('#theta', String(theta))
    assert.ok(solved(), `${says}: ${theta}`)
  }
  // the film has to be over: a point that is on its way does not answer anything
  open('slope')
  for (let k = 0; k < 5; k++) next()
  type('#theta', '90°')
  assert.ok(solved())
  film(0.5)
  assert.ok(!solved())
})

test('hands: the angle is typed or dragged, h has a slider and a field, and the unit changes what they say', () => {
  open('slope')
  type('#theta', '45°')
  near(s.theta, PI / 4, 12)
  type('#theta', 'π/6')
  near(s.theta, PI / 6, 12)
  type('#theta', '1.5')
  assert.equal(s.theta, 1.5)
  type('#theta', 'x')
  assert.equal(s.theta, 1.5)
  assert.equal($('#theta')['aria-invalid'], true)
  // arrow keys turn the point by a degree, and by 15° with Shift
  open('slope')
  type('#theta', 'π/3')
  press(handles[0], 'ArrowRight')
  near(s.theta, (61 * PI) / 180, 9)
  handles[0].onkeydown({ key: 'ArrowLeft', shiftKey: true, preventDefault() {} })
  near(s.theta, (46 * PI) / 180, 9)
  // h: a slider on a scale of powers of ten, and a field
  type('#h-text', '0.01')
  assert.equal(s.h, 0.01)
  type('#h-text', '0.7')
  assert.equal(s.h, 0.01)
  assert.equal($('#h-text')['aria-invalid'], true)
  const slider = $('#h')
  slider.value = -2
  slider.oninput()
  assert.equal(s.h, 0.01)
  slider.value = -0.3
  slider.oninput()
  assert.equal(s.h, 0.5)
  // the unit: h is converted to a round number of the new unit
  type('#h-text', '0.1')
  $('#deg').onclick()
  assert.equal(s.unit, 'deg')
  assert.equal(s.h, 6)
  assert.equal($('#h').min, Math.log10(0.05))
  type('#h-text', '40')
  assert.equal($('#h-text')['aria-invalid'], true)
  type('#h-text', '5')
  assert.equal(s.h, 5)
  $('#rad').onclick()
  assert.equal(s.unit, 'rad')
  assert.equal(s.h, 0.09)
})
test('movement: the film plays, stops at its steps and at its end, and a hand takes it over', () => {
  calm.matches = false
  try {
    setup('', { theta: PI / 3 })
    assert.ok(s.t < plan('').end)
    wait(1500)
    assert.ok(s.t > 1)
    // One step goes on to the next stop, and the film stops there
    $('#one').onclick()
    wait(20000)
    assert.ok(
      plan('').stops.some((stop) => abs(s.t - stop) < 0.05),
      String(s.t),
    )
    // a hand takes the film over where it is
    const t = s.t
    type('#theta', 'π/6')
    assert.equal(s.t, 0)
    assert.equal(s.seen, +t.toFixed(2))
    near(s.theta, PI / 6, 12)
    assert.ok(frames.size === 0, 'nothing moves any more')
    check('after a hand')
    // the way back takes the picture back
    $('#rewind').onclick()
    assert.equal(s.seen, 0)
    // the whole film plays to its end
    $('#play').onclick()
    wait(45000)
    assert.equal(s.t, plan('').end)
    assert.equal($('#play span').textContent, 'Play again')
  } finally {
    calm.matches = true
  }
})
test('every moment of every film can be drawn, for many angles, steps and sizes', () => {
  for (const [width, height] of [
    [800, 520],
    [639, 498],
    [390, 460],
    [1200, 700],
  ]) {
    size(width, height)
    // all angles and steps on the test paper, and a few of them on the others
    const main = width === 800
    for (const go of kinds)
      for (const unit of ['rad', 'deg'])
        for (const theta of main ? angles : [0, 1, PI / 2, PI, 5.5, -0.5])
          for (const h of unit === 'deg' ? [0.05, 5, 30] : [0.001, 0.1, 0.5]) {
            const middle = h === (unit === 'deg' ? 5 : 0.1)
            if (!main && !middle) continue
            setup(go, { theta, unit, h })
            // every moment for some, and the main ones for the rest
            for (const share of main && middle ? moments : [0, 0.3, 0.6, 0.85, 1]) {
              film(share)
              check(`${width}, ${go}, ${unit}, ${theta}, ${h}, ${share}`)
            }
            assert.match(sketch(), /moveTo/)
          }
  }
  size(800, 520)
})
test('the same picture is drawn for the same state, at rest and in the film', () => {
  setup('', { theta: 1 })
  for (const share of [0, 0.2, 0.45, 0.7, 1]) {
    film(share)
    assert.equal(sketch(), sketch())
    const here = sketch()
    // drawn again after other moments, it is the same
    film(0.5)
    film(share)
    assert.equal(sketch(), here)
  }
})
test('the layout changes only with the film', () => {
  setup('', { theta: 1 })
  film(1)
  const ys = layout(look(s, planOf(s)))
  assert.ok(ys.R < 80, 'the circle is small at the end, beside the waves')
  film(0.3)
  const mid = layout(look(s, planOf(s)))
  assert.ok(mid.R > 100 && mid.cx === 400)
  film(0.5)
  assert.ok(layout(look(s, planOf(s))).cx < 400, 'the circle makes room for the card')
})

// What reviewers found afterwards. Slips of paper (tags) that the last picture wrote: where they stand and how wide they are.
const slips = () => {
    placed.splice(0)
    paper.repaint()
    return placed
      .filter(({ font }) => font.startsWith('700 15px'))
      .map(({ text, x, y, alpha }) => ({
        text,
        alpha,
        left: x - 9,
        right: x + 9 + 8 * text.length,
        top: y - 15,
        bottom: y + 13,
      }))
  },
  touch = (a, b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom,
  // the film at the moment when the big triangle has landed, and at the end of the glass
  landed = () => {
    const p = plan('')
    return (p.start.turn + 0.97 * (p.stops[2] - p.start.turn)) / p.end
  },
  glass = () => {
    const p = plan('')
    return (p.start.shrink + 0.9 * (p.stops[3] - p.start.shrink)) / p.end
  }
test('a hand before the guess does not change the question: the guess starts from the picture of the question', () => {
  // the first question is about the very top, in radians, for a push of 0.1
  open('slope')
  type('#theta', '150°')
  type('#h-text', '0.3')
  $('#deg').onclick()
  pick(1)
  assert.equal(s.theta, PI / 2)
  assert.equal(s.unit, 'rad')
  assert.equal(s.h, 0.1)
  assert.equal(s.seen, 0)
  assert.match(ask(), /^Yes: the step is almost level at the top/)
  assert.match(words('#numbers'), /^π\/2 = 90°/)
  assert.ok(solved())
  // the question about degrees is about 0° and a push of 5°
  open('slope')
  for (let k = 0; k < 4; k++) next()
  $('#rad').onclick()
  type('#theta', '30°')
  pick(1)
  assert.equal(s.theta, 0)
  assert.equal(s.unit, 'deg')
  assert.equal(s.h, 5)
  assert.match(words('#numbers'), /^0° = 0/)
  // the same for a guess that is wrong, and for the question about places, which has its own angle
  open('slope')
  type('#theta', '200°')
  pick(0)
  near(s.theta, PI / 2, 12)
  assert.match(ask(), /^1 is the speed along the circle/)
  open('slope')
  next()
  type('#theta', '200°')
  pick(1)
  near(s.theta, PI / 6, 12)
})
test('h always has a picture: the push from P to Q is on the first screen, and it follows h', () => {
  open('slope')
  type('#h-text', '0.5')
  const wide = sketch()
  type('#h-text', '0.05')
  assert.notEqual(sketch(), wide)
  assert.ok(written().includes('Q'))
  // and nothing gives the answer away: no rise, no number
  assert.doesNotMatch(written().join('|'), /guess|rise|cos|left|step|\d\.\d/)
})
test('the unit switch takes the step that the picture shows, also in the middle of a film', () => {
  setup('', { theta: PI / 3 })
  film(2 / plan('').end)
  assert.equal(look(s, planOf(s)).h, 0.5)
  $('#deg').onclick()
  assert.equal(s.unit, 'deg')
  // 0.5 radians is about 30°, and the field says so: not the 6° of the hand's 0.1
  assert.equal(s.h, 30)
  assert.equal(s.t, 0)
})
test('the small triangle keeps its names clear of each other and of the guess, at every angle and on every paper', () => {
  for (const [width, height] of [
    [800, 520],
    [390, 460],
  ]) {
    size(width, height)
    let named = 0
    for (let i = 0; i < 24; i++) {
      setup('', { theta: (i * PI) / 12, h: 0.5 })
      film(landed())
      const list = slips()
      for (const [n, a] of list.entries())
        for (const b of list.slice(n + 1))
          assert.ok(!touch(a, b), `${width}, ${i * 15}°: "${a.text}" and "${b.text}"`)
      named += list.filter(({ text }) => ['rise', 'fall', 'left', 'right', 'step'].includes(text)).length
    }
    // most of the sides are named, the colors and the caption do the rest
    assert.ok(named > 24 * 1.5, `${width}: ${named} names`)
  }
  size(800, 520)
})
test('the glass says how many times larger it is, beside itself, inside the circle and never under the card', () => {
  let named = 0
  for (const [width, height] of [
    [800, 520],
    [639, 498],
    [560, 498],
    [390, 460],
  ]) {
    size(width, height)
    for (const theta of [0, 1, PI / 2, 2, 2.6, PI, 3.7, (3 * PI) / 2, 5.5]) {
      setup('', { theta })
      film(glass())
      const L = layout(look(s, planOf(s))),
        list = slips(),
        at = placed.find(({ text }) => /^× \d/.test(text))
      if (!at) continue
      named++
      const tagged = at.font.startsWith('700 15px'),
        label = {
          text: at.text,
          left: at.x - (tagged ? 9 : 0),
          right: at.x + 8 * at.text.length + (tagged ? 9 : 0),
          top: at.y - 14,
          bottom: at.y + 14,
        }
      if (!L.card.phone)
        assert.ok(label.right <= L.card.x, `${width}, ${theta}: ${label.text} is under the card`)
      assert.ok(
        hypot(label.left - L.cx, label.top - L.cy) < L.R &&
          hypot(label.right - L.cx, label.bottom - L.cy) < L.R,
      )
      for (const other of list)
        assert.ok(other.text === label.text || !touch(label, other), `${width}, ${theta}: ${other.text}`)
    }
  }
  assert.ok(named >= 30, `${named} of 36 pictures have the label`)
  size(800, 520)
})
test('the words that name the guess and the bars stay easy to read while the next scene runs', () => {
  setup('', { theta: PI / 3 })
  const p = plan('')
  film((p.start.turn + 0.5 * (p.stops[2] - p.start.turn)) / p.end)
  const list = slips()
  for (const text of [
    'Your guess: 0',
    `rise ${written()
      .find((t) => t.startsWith('rise '))
      .slice(5)}`,
  ])
    assert.ok(list.find((t) => t.text === text)?.alpha >= 0.75, `${text}`)
  assert.ok(placed.find((t) => t.text === 'Q').alpha >= 0.75)
  assert.ok(placed.find((t) => t.text === 'M').alpha >= 0.75)
})
test('at the end of the film, the gray guess lies on no curve of the waves', () => {
  for (const [n, g] of guesses.entries()) {
    if (g.go === 'cos') continue
    for (const [i, [label]] of g.chips.entries()) {
      open('slope')
      for (let k = 0; k < n; k++) next()
      pick(i)
      film(1)
      const L = layout(look(s, planOf(s))),
        mark = slips().find(({ text }) => text === `Your guess: ${label}`)
      assert.ok(mark, `${g.key}, ${label}`)
      for (let u = 0; u <= 2 * PI; u += 0.02)
        for (const [f, y] of [
          [sin, L.ys[0]],
          [cos, L.ys[1]],
        ]) {
          const [x, h] = [L.x0 + u * L.Rw, y - f(u) * L.Rw]
          assert.ok(
            !(x > mark.left + 8 && x < mark.right - 8 && h > mark.top && h < mark.bottom),
            `${g.key}, ${label}: the mark lies on a curve at ${u.toFixed(2)}`,
          )
        }
    }
  }
})
test('the names keep clear: the angle of the letters P and Q, and a guess of 0 of the cos wave, also on a phone', () => {
  for (const [w, h] of [
    [810, 500],
    [360, 470],
  ]) {
    open('slope')
    size(w, h)
    for (const theta of [PI / 2, PI / 3, 2, PI, 4, 5.5]) {
      s.theta = theta
      check('names')
      const slip = slips().find(({ text }) => /^θ =/.test(text))
      if (!slip) continue
      for (const { text, x, y } of placed.filter(({ text }) => /^[PQ]$/.test(text)))
        assert.ok(
          x < slip.left - 5 || x > slip.right + 5 || y < slip.top - 5 || y > slip.bottom + 5,
          `${text} at ${theta}, ${w} wide`,
        )
    }
    for (const [n, g] of guesses.entries()) {
      if (g.go === 'cos' || g.key === 'where') continue
      for (const [i, [label]] of g.chips.entries()) {
        open('slope')
        for (let k = 0; k < n; k++) next()
        size(w, h)
        pick(i)
        film(1)
        assert.equal(paper.W, w)
        const L = layout(look(s, planOf(s))),
          all = slips(),
          mark = all.find(({ text }) => text === `Your guess: ${label}`)
        for (let u = 0; u <= 2 * PI; u += 0.01)
          for (const [f, y0] of [
            [sin, L.ys[0]],
            [cos, L.ys[1]],
          ]) {
            const [x, y] = [L.x0 + u * L.Rw, y0 - f(u) * L.Rw]
            assert.ok(
              !(x > mark.left && x < mark.right && y > mark.top && y < mark.bottom),
              `${label} on a wave at ${u}, ${w} wide`,
            )
          }
        for (const other of all)
          assert.ok(
            other === mark ||
              other.left >= mark.right ||
              other.right <= mark.left ||
              other.top >= mark.bottom - 1 ||
              other.bottom <= mark.top + 1,
            `${label} on ${other.text}, ${w} wide`,
          )
        // The wave of the slope has its factor in degrees, on every paper.
        assert.equal(
          all.some(({ text }) => text.startsWith('π/180 · cos θ')),
          s.unit === 'deg',
        )
      }
    }
  }
  size(800, 520)
})

test('the name of a guess stays where it is while the waves are drawn', () => {
  for (const [w, h] of [
    [810, 500],
    [360, 470],
  ])
    for (const [n, g] of guesses.entries()) {
      if (g.go === 'cos' || g.key === 'where') continue
      for (const [i, [label]] of g.chips.entries()) {
        open('slope')
        for (let k = 0; k < n; k++) next()
        size(w, h)
        pick(i)
        const { start, end } = plan(g.go),
          from = start.wave / end,
          spots = new Set()
        for (let share = from + 0.25 * (1 - from); share <= 1; share += 0.01) {
          film(share)
          const mark = slips().find(({ text }) => text === `Your guess: ${label}`)
          if (mark) spots.add(`${mark.left.toFixed(1)} ${mark.top.toFixed(1)}`)
        }
        assert.equal(spots.size, 1, `${g.key}, ${label}, ${w} wide: ${[...spots].join(', ')}`)
      }
    }
  size(800, 520)
})

test('a number that is only close to 1 or −1 says so, and the second factor is never a bare 1', () => {
  setup('cos', {})
  film(1)
  assert.match(words('#numbers'), /Δx ÷ h≈ −1−sin θ\s*−1/)
  for (const [unit, h] of [
    ['rad', 0.001],
    ['deg', 0.05],
  ]) {
    setup('', { theta: PI / 3, unit, h })
    film(1)
    assert.match(words('#numbers'), /÷ \([ha]\/2\)\s*0\.999999\d\d/)
  }
})

test('the sine has no minus sign at its zeros, and in degrees the minus sign stands before π/180', () => {
  for (const theta of [0, PI, 2 * PI, 3 * PI]) {
    setup('cos', { theta })
    film(1)
    assert.doesNotMatch(words('#numbers'), /−0(?![.\d])/, `${theta}: ${words('#numbers')}`)
    assert.match(words('#numbers'), /−sin θ0/)
  }
  setup('cos', { theta: PI / 3, unit: 'deg', h: 5 })
  film(1)
  assert.match(words('#numbers'), /−π\/180 · sin θ/)
  assert.doesNotMatch(words('#numbers') + written().join('|'), /π\/180 · −/)
  assert.ok(written().includes('heads for −π/180 · sin θ ≈ −0.015115'))
  film(0.9)
  assert.doesNotMatch(words('#numbers') + said(), /π\/180 · −/)
})
test('the film says why: the right angle, which angle the triangle belongs to, which way a side points, and the squeeze', () => {
  const at = (go, change, scene, share) => {
    setup(go, change)
    const p = plan(go)
    film((p.start[scene] + share * (p.stops[p.ids.indexOf(scene)] - p.start[scene])) / p.end)
    return said()
  }
  assert.match(
    at('', {}, 'straight', 0.5),
    /^P and Q are on the circle, so the radius to the middle of PQ meets PQ at a right angle\.$/,
  )
  assert.match(
    at('', { theta: PI / 3 }, 'turn', 0.97),
    /^It lies on the small one: rise = step · cos\(θ \+ h\/2\), left = step · sin\(θ \+ h\/2\)\.$/,
  )
  assert.match(
    at('', { theta: PI / 3 }, 'turn', 0.5),
    /^The big triangle of the radius at θ \+ h\/2 turns a quarter turn/,
  )
  // where a side points down or to the right, the name and the minus sign say so
  assert.match(at('', { theta: PI / 2 }, 'turn', 0.97), /fall = −step · cos\(θ \+ h\/2\), left = step/)
  assert.match(
    at('', { theta: (5 * PI) / 4 }, 'turn', 0.97),
    /fall = −step · cos\(θ \+ h\/2\), right = −step · sin\(θ \+ h\/2\)\.$/,
  )
  assert.match(
    at('cos', { theta: 1 }, 'turn', 0.97),
    /left = step · sin\(θ \+ h\/2\), so Δx = −step · sin\(θ \+ h\/2\)\.$/,
  )
  assert.match(
    at('cos', { theta: 4 }, 'turn', 0.97),
    /right = −step · sin\(θ \+ h\/2\), so Δx = −step · sin\(θ \+ h\/2\)\.$/,
  )
  assert.match(at('', { unit: 'deg', h: 5 }, 'turn', 0.5), /radius at θ \+ a\/2 /)
  // and every caption of every film is one line
  for (const go of kinds)
    for (const unit of ['rad', 'deg'])
      for (const theta of [PI / 2, 1, 4, 0, PI]) {
        setup(go, { theta, unit, h: unit === 'deg' ? 5 : 0.1 })
        for (let i = 0; i <= 40; i++) {
          film(i / 40)
          assert.ok(said().length <= 90, `${said().length} letters: ${said()}`)
        }
      }
})
test('the hands-on question about h says what its numbers are in degrees, too', () => {
  open('slope')
  for (let k = 0; k < 6; k++) next()
  assert.match(ask(), /^At θ = π\/3, slide h/)
  $('#deg').onclick()
  type('#h-text', '0.1')
  assert.ok(solved())
  assert.match(
    ask(),
    /^At h = 0\.1°, rise ÷ h ≈ 0\.0087\d+\. That is within 0\.001 · π\/180 of π\/180 · cos θ ≈ 0\.0087\d+\.$/,
  )
})
test('the program has the numbers of the picture, and Python agrees with the page', () => {
  const python = spawnSync('python3', ['-I', '-c', 'import sympy'])
  for (const theta of [PI / 3, 1, -0.5, (7 * PI) / 6, 0.01]) {
    open('slope')
    type('#theta', String(theta))
    const code = $('#snippet')
      .innerHTML.replace(/<.*?>/g, '')
      .replaceAll('&quot;', '"')
      .replaceAll('&gt;', '>')
      .replaceAll('&lt;', '<')
      .replaceAll('&amp;', '&')
    assert.match(code, /^import sympy as sp\n\nx, h = sp\.symbols/)
    assert.equal(code, sineCode(s))
    if (python.status !== 0) continue
    const run = spawnSync('python3', ['-I', '-c', code], { encoding: 'utf8' })
    assert.equal(run.status, 0, run.stderr)
    assert.match(run.stdout, /^the same: True\nslope of sin: cos\(x\) {2}slope of cos: -sin\(x\)\n/)
    // the table has the numbers of the film
    for (const step of [0.5, 0.1, 0.01, 0.001]) {
      const [, got] = new RegExp(`^${step} (-?[\\d.e-]+) cos\\(theta\\) = (-?[\\d.e-]+)`, 'm').exec(
        run.stdout,
      )
      near(+got, slope(theta, step, 1), 5)
    }
    assert.match(run.stdout, /slope of sin\(x°\) at 0: pi\/180/)
  }
})
test('the page has the tab, the help, the links, and the lists that a new tab is in', () => {
  const file = (name) => readFileSync(new URL(name, import.meta.url), 'utf8'),
    app = file('./app.js'),
    insight = file('./sine.js')
  assert.match(app, /id: 'slope', name: 'Slope of sine', icon: 'sine'/)
  assert.match(file('./Workshop.astro'), /<h3>Slope of sine<\/h3>/)
  assert.match(file('./Icon.astro'), /\n sine:'/)
  assert.match(file('./package.json'), /circle\.test\.mjs sine\.test\.mjs slices/)
  // one sentence in Calculus, Slope, and the way back to it; and one in Unit circle
  assert.equal(file('./slope.js').match(/data-module="trig\/slope"/g).length, 1)
  assert.equal(insight.match(/data-module="trig\/circle"/g).length, 1)
  assert.equal(insight.match(/data-module="calculus\/"/g).length, 1)
  assert.equal(file('./circle.mjs').match(/data-module="trig\/slope"/g).length, 1)
  // the text says that this is a proof, and where it could lie
  assert.match(insight, /Where could this picture lie\?/)
  assert.match(insight, /cos has no jumps/)
  assert.match(
    insight,
    /\(sin\(θ \+ h\) − sin θ\) ÷ h<\/span> = <span class="math">cos\(θ \+ h\/2\) · sin\(h\/2\) ÷ \(h\/2\)/,
  )
  assert.match(insight, /for θ = π\/3 and h = 0\.5 it is about 0\.2674, not 0\.5/)
  near(slope(PI / 3, 0.5, 1), 0.2674, 4)
  near(slope(PI / 3, 0.001, 1) * 0.001, 0.0004996, 7)
})
