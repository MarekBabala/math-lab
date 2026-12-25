// Functions, Move a graph, without a browser
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { smooth, sliders, trouble } from './samples.mjs'
import { move as guesses } from './guesses.mjs'
import {
  $,
  s,
  handles,
  frames,
  calm,
  wait,
  lesson,
  open,
  choose,
  film,
  solved,
  press,
  type,
  words,
  check,
} from './test-page.mjs'

const { start, openMove, drawMove, examples, marksOf, look } = await import('./move.js'),
  { nice } = await import('./calculus.js'),
  { read, compile, write } = await import('./functions.mjs')
lesson(start, { move: [openMove, drawMove] })
const names = examples.map((_, i) => `move ${i}`),
  // Ordinary numbers, a flip, a tiny b and the edges of the dials
  moves = [
    { ta: 1, tb: 1, tc: 0, td: 0 },
    { ta: -2, tb: 0.5, tc: 3, td: 1 },
    { ta: 2, tb: -1, tc: 0, td: 0 },
    { ta: -1, tb: 4, tc: -6, td: 6 },
    { ta: 0.25, tb: -0.05, tc: 1.5, td: -2 },
    { ta: 0, tb: 2, tc: 0, td: 0 },
    { ta: 4, tb: 0.05, tc: 6, td: -6 },
  ],
  mine = (more) => ({ own: true, ask: false, ...more }),
  // Another example starts from f again, so the numbers come back by hand.
  dial = (numbers) => {
    for (const [id, value] of Object.entries(numbers)) type(`#${id}-text`, String(value))
  },
  // The picture of g as a function, from the four numbers
  gOf = (text, { ta, tb, tc, td }) => {
    const f = compile(read(text).tree)
    return (x) => ta * f(tb * (x - tc)) + td
  },
  pair = ([x, y]) => `(${nice(x)}, ${nice(y)})`,
  chips = () => [...$('#chips').innerHTML.matchAll(/data-i="\d">(.*?)</g)].map(([, label]) => label),
  pick = (i) => $('#chips').onclick({ target: { closest: () => ({ dataset: { i } }) } })

test('every moment of every film can be drawn, with all examples and many numbers', () => {
  for (const name of names)
    moves.forEach((numbers, k) => {
      // The layers of Slope and Area come with some of the numbers, and the others with all of them off.
      const all = [
        {},
        ...(k === 1 || k === 4 ? [{ tangent: true, region: true }] : []),
        ...(k === 1 ? [{ ghost: false, dots: false }] : []),
      ]
      for (const layers of all) {
        const where = [name, JSON.stringify(numbers), JSON.stringify(layers)].join(' ')
        open('move', mine({ ...numbers, ...layers }))
        choose(name)
        dial(numbers)
        check(where)
        for (let i = 0; i <= 10; i++) {
          film(i / 10)
          check(`${where} at ${i}/10`)
        }
      }
    })
})
test('every point of f lands where the page says', () => {
  let checked = 0
  for (const name of names)
    for (const numbers of moves) {
      open('move', mine(numbers))
      choose(name)
      dial(numbers)
      const g = gOf(s.text, numbers),
        f = compile(read(s.text).tree),
        { list, A, B } = marksOf(s),
        { ta, tb, tc, td } = numbers
      assert.ok(list.length >= 3 && list.length <= 5 && list.includes(A), name)
      for (const [p, q] of list) {
        assert.ok(Math.abs(f(p) - q) < 1e-12, name)
        // (p, f(p)) lands on (p ÷ b + c, a·f(p) + d), and that is a point of g.
        const y = ta * q + td
        assert.ok(
          Math.abs(g(p / tb + tc) - y) <= 1e-9 * (1 + Math.abs(y)),
          `${name} ${JSON.stringify(numbers)}: ${p}`,
        )
        checked++
      }
      // The panel names the two points of the handles, and where they land.
      for (const p of [A, B].filter(Boolean))
        assert.ok(
          words('#numbers').includes(`${pair(p)} lands on${pair([p[0] / tb + tc, ta * p[1] + td])}`),
          `${name}: ${words('#numbers')}`,
        )
      assert.ok(Math.abs(look(s).n.mx * tb - 1) < 1e-9, name)
    }
  assert.ok(checked > 400, 'only ' + checked + ' points')
})
test('the film shows what the number does, and One step stops after every stage', () => {
  open('move', mine({ ta: -2, tb: 0.5, tc: 3, td: 1 }))
  const numbers = () => {
      const { n } = look(s)
      return [n.ta, n.tb, n.tc, n.td].map((x) => +x.toFixed(6))
    },
    caption = () => words('#state')
  // At rest, g is what the dials say
  assert.deepEqual(numbers(), [-2, 0.5, 3, 1])
  assert.match(caption(), /^Each point \(p, f\(p\)\) lands on \(p ÷ 0\.5 \+ 3, −2f\(p\) \+ 1\)$/)
  // Then the film starts from f, and every stage changes one number.
  const seen = []
  for (let i = 0; i < 5; i++) {
    $('#one').onclick()
    seen.push([s.t, numbers(), caption()])
  }
  assert.deepEqual(
    seen.map(([, n]) => n),
    [
      [1, 1, 0, 0],
      [1, 0.5, 0, 0],
      [1, 0.5, 3, 0],
      [-2, 0.5, 3, 0],
      [-2, 0.5, 3, 1],
    ],
  )
  assert.deepEqual(
    seen.map(([, , text]) => text.slice(0, 12)),
    ['Points of f.', 'Divide every', 'Add c to eve', 'Multiply eve', 'Each point ('],
  )
  assert.equal(seen.at(-1)[0], 10.4)
  assert.equal($('#one').disabled, true)
  assert.match(words('#numbers'), /^g\(x\) = −2f\(0\.5\(x − 3\)\) \+ 1/)
  film(0.9)
  assert.match(caption(), /^Add d to every y\. Here d = 1, so the graph moves 1 up\.$/)
  // A number that does nothing has no stage.
  open('move', mine({ ta: 1, tb: 1, tc: 3, td: 0 }))
  $('#one').onclick()
  assert.equal(s.t, 1.2)
  $('#one').onclick()
  assert.equal(s.t, 3.5)
  assert.equal($('#one').disabled, true)
  // Nothing to move, nothing to play.
  open('move', mine(moves[0]))
  assert.equal($('#play').disabled, true)
})
test('a, b, c and d belong to the move, so f has only x', () => {
  open('move')
  for (const text of ['a·x', 'x + c', 'd', 'k x²', '2d', 'sin(bx)']) {
    type('#fx', text)
    assert.equal($('#fx')['aria-invalid'], true, text)
    assert.equal(s.text, 'x³ − 3x', text)
  }
  for (const text of ['abs(x)', 'cos(x)', 'cbrt(x)', 'arccos(x)', 'sec(x)', 'x^2 + 1']) {
    type('#fx', text)
    assert.equal($('#fx')['aria-invalid'], false, text)
    assert.equal(s.text, text)
    check(text)
  }
})
test('the old examples of Calculus work as typed functions, and the ones with letters are refused', () => {
  open('move', mine({ ta: -1, tb: 2, tc: 1, td: 1 }))
  for (const example of [...smooth, ...sliders, ...trouble]) {
    const before = s.text
    type('#fx', example.text)
    if (/[abck]/.test(example.text.replace(/abs|cos|sec|csc|cbrt|arc/g, ''))) {
      assert.equal(s.text, before, example.text)
      assert.equal($('#fx')['aria-invalid'], true, example.text)
      continue
    }
    assert.equal(s.text, example.text)
    for (const share of [0, 0.2, 0.5, 0.8, 1]) {
      film(share)
      check(`${example.text} at ${share}`)
    }
  }
})
test('hands change the numbers: points, arrow keys, and the dials', () => {
  open('move', mine({ ta: 1, tb: 1, tc: 0, td: 0 }))
  choose('move 1')
  dial({ ta: 1, tb: 1, tc: 0, td: 0 })
  const [one, two] = handles
  // The arrows move the point of c and d by a quarter, and by 1 with Shift.
  press(one, 'ArrowRight')
  press(one, 'ArrowUp')
  assert.deepEqual([s.tc, s.td], [0.25, 0.25])
  one.onkeydown({ key: 'ArrowLeft', shiftKey: true, preventDefault() {} })
  assert.deepEqual([s.tc, s.td], [-0.75, 0.25])
  // The arrows of the other point change b and a, and the point goes the way of the arrow.
  const { B } = marksOf(s),
    place = () => {
      const { n } = look(s)
      return [B[0] * n.mx + n.tc, n.ta * B[1] + n.td]
    },
    before = place()
  press(two, 'ArrowRight')
  assert.ok(place()[0] > before[0])
  press(two, 'ArrowLeft')
  press(two, 'ArrowLeft')
  assert.ok(place()[0] < before[0])
  press(two, 'ArrowUp')
  assert.ok(place()[1] !== before[1])
  // Across 0, b jumps over it: a flip can be found by hand.
  const signs = new Set()
  for (let i = 0; i < 24; i++) {
    press(two, 'ArrowRight')
    signs.add(Math.sign(s.tb))
    assert.ok(Math.abs(s.tb) >= 0.25 && Math.abs(s.tb) <= 4)
  }
  assert.deepEqual([...signs].toSorted(), [-1, 1])
  for (const [id, text, wanted] of [
    ['ta', '−1.5', -1.5],
    ['tb', 'π/2', Math.PI / 2],
    ['tc', '2,5', 2.5],
    ['td', '1e-1', 0.1],
  ]) {
    type(`#${id}-text`, text)
    assert.ok(Math.abs(s[id] - wanted) < 1e-9, id)
    check(id)
  }
  // b = 0 would put everything on one height, and the dials stop at their ends.
  for (const [id, text] of [
    ['tb', '0'],
    ['tb', '0.01'],
    ['ta', '5'],
    ['tc', '7'],
    ['td', 'x'],
  ]) {
    const was = s[id]
    type(`#${id}-text`, text)
    assert.equal(s[id], was, id + ' ' + text)
    assert.equal($(`#${id}-text`)['aria-invalid'], true, id + ' ' + text)
  }
  // The slider cannot rest at b = 0.
  $('#tb').value = '0'
  $('#tb').oninput()
  assert.equal(Math.abs(s.tb), 0.25)
})
test('the film plays by itself, and a hand can stop it', () => {
  calm.matches = false
  for (const name of ['move 1', 'move 5']) {
    open('move', mine({ ta: -2, tb: 0.5, tc: 3, td: 1 }))
    choose(name)
    dial({ ta: -2, tb: 0.5, tc: 3, td: 1 })
    wait(3000)
    assert.equal(frames.size, 0, name + ' does not come to rest')
    $('#play').onclick()
    wait(400)
    assert.ok(s.t > 0.3 && s.t < 0.5, name + ' has not started')
    wait(12000)
    assert.equal($('#play span').textContent, 'Play again', name)
    assert.equal(frames.size, 0, name + ' does not come to rest')
    check(name)
    // An arrow key takes over, and what the picture shows stays.
    $('#rewind').onclick()
    $('#play').onclick()
    wait(4600)
    const before = look(s).n
    assert.ok(s.t > 4.4)
    press(handles[0], 'ArrowRight')
    assert.equal(s.t, 0, name + ' does not stop')
    assert.ok(Math.abs(s.tb - before.tb) < 0.01 * Math.abs(before.tb) + 0.01, `${name}: b was ${before.tb}`)
    wait(2000)
    assert.equal(s.t, 0)
    check(name)
  }
  // One function turns into another one, and nothing on the way is wrong.
  for (const name of names) {
    choose(name)
    for (let i = 0; i < 20; i++) {
      wait(40)
      check('on the way to ' + name)
    }
  }
  calm.matches = true
})
// One step through the questions: a guess is answered, and then the next question comes.
const next = () => {
  if ($('#chips').hidden) $('#another').onclick()
  else {
    // A guess that has not been made yet is made first.
    if (/Show me/.test($('#show-me').innerHTML)) $('#show-me').onclick()
    $('#show-me').onclick()
  }
}
test('every question can be solved, and none is solved before', () => {
  const heard = new Set()
  for (const name of [...names, 'x^2 + x', '1/(x − 2)', 'e^x/x'])
    for (let i = 0; i < 10; i++) {
      open('move')
      if (names.includes(name)) choose(name)
      else type('#fx', name)
      for (let k = 0; k < i; k++) next()
      const question = $('#ask').textContent
      assert.ok(!solved(), `${name}: "${question}" is solved before`)
      heard.add(question.replace(/[\d.−]+/g, '#'))
      $('#show-me').onclick()
      assert.ok(solved(), `${name}: "${question}" cannot be solved`)
      check(`${name}, ${question}`)
      next()
      assert.ok(!solved(), `${name}: after "${question}", "${$('#ask').textContent}" is solved before`)
    }
  assert.ok(heard.size >= 9, 'only ' + heard.size + ' kinds of questions')
})
// What the reasons say about points, heights and places can be checked: (p, f(p)) lands on (p ÷ b + c,
// a·f(p) + d), and g(x) = … = value.
function verify(shown, ask) {
  // A calculation stays on one line, with spaces that do not break.
  const text = shown.replaceAll('\u00a0', ' ')
  const n = { ta: 1, tb: 1, tc: 0, td: 0, ...ask },
    f = compile(read(s.text).tree),
    g = gOf(s.text, n),
    // No number is the same as no number.
    near = (a, b, most = 1e-9) =>
      (Number.isNaN(a) && Number.isNaN(b)) || Math.abs(a - b) <= most * (1 + Math.abs(b)),
    plain = (e) => compile(read(e).tree)(0)
  let found = 0
  for (const [, ...all] of text.matchAll(
    /\((−?[\d.]+),\s(−?[\d.]+)\)(?: of f)? lands on\s\((−?[\d.]+),\s(−?[\d.]+)\)/g,
  )) {
    const [p, q, u, v] = all.map(plain)
    assert.ok(near(f(p), q, 1e-3), `f(${p}) is ${f(p)}, not ${q}: ${text}`)
    assert.ok(near(p / n.tb + n.tc, u) && near(n.ta * q + n.td, v, 1e-3), `${text}: ${p}, ${q}`)
    found++
  }
  // g(3) = f(3 − 3) = f(0) = 0 and g(100) = 1/100 + 1 = 1.01 ≈ 1
  for (const [, which, at, chain] of text.matchAll(
    /([fg])\(([^()]+)\) ((?:[=≈] (?:(?! (?:and|but|so|while) )[^=≈,:;]|\.(?=\d))+?)+)(?=[,:;]|\.\s|\.$|$| (?:and|but|so|while) )/g,
  )) {
    const [F, x] = [which === 'f' ? f : g, plain(at)],
      pieces = chain
        .split(/(?:^|\s)[=≈]\s/)
        .filter(Boolean)
        // Where the words go on, the calculation ends.
        .map((piece) => piece.replace(/ [a-z]{2,}\b.*$/, ''))
    for (const piece of pieces) {
      if (/no value/.test(piece)) {
        assert.ok(!Number.isFinite(F(x)), `${which}(${at}) has a value: ${text}`)
        continue
      }
      // f(2) and g(1) in a calculation are numbers: a, b and c stand for them.
      const values = {},
        worth = compile(
          read(
            piece.replace(/([fg])\(([^()]*)\)/g, (_, w, e) => {
              const name = 'abc'[Object.keys(values).length]
              values[name] = (w === 'f' ? f : g)(plain(e))
              return name
            }),
          ).tree,
          values,
        )(0)
      // A number with ≈ is only as close as its digits.
      const digits = piece.split('.')[1]?.length ?? 0,
        rough = chain.includes('≈') && /^[−\d.]+$/.test(piece.trim())
      assert.ok(
        near(worth, F(x), rough ? 0.6 * 10 ** -digits : 1e-9),
        `${which}(${at}): ${piece} is ${worth}, not ${F(x)} in ${text}`,
      )
      found++
    }
  }
  return found
}
test('people guess first, and every answer says why', () => {
  let checked = 0
  const labelsOf = () => chips().map((label) => label)
  for (const [i, name] of names.entries()) {
    const entry = guesses[examples[i].text]
    if (!entry) continue
    open('move')
    choose(name)
    const { says, ask } = entry,
      all = labelsOf()
    assert.equal($('#ask-label').textContent, 'Guess first')
    assert.equal($('#ask').textContent, says, name)
    assert.ok(all.length === 4 && new Set(all).size === 4, name)
    // Nothing on the paper shows the answer: g is f, and the numbers are the identity.
    assert.deepEqual([s.ta, s.tb, s.tc, s.td], [1, 1, 0, 0])
    assert.equal(words('#state'), 'Nothing has moved yet. Guess first, then watch.')
    let good = 0
    all.forEach((label, k) => {
      open('move')
      choose(name)
      pick(k)
      const why = $('#ask').textContent
      assert.ok(why.length < 112, `${name}, ${label}: ${why.length} letters`)
      // The film has shown the change, and the numbers are those of the question.
      assert.ok(s.t > 0)
      check(`${name}, guess ${label}`)
      checked += verify(why, ask)
      if (solved()) good++
      else assert.equal($('#ask-label').textContent, 'Not quite')
    })
    assert.equal(good, 1, name + ' has one right answer')
  }
  // A function that somebody typed gets the question about f(x + 2), and its answers say where a point lands.
  for (const text of [
    'x² + x',
    '1/(x − 2)',
    'sin(x) + 2',
    'e^x/x',
    '|x| − 1',
    'x⁴ − 2x²',
    '√(4 − x²)',
    'cos(x)',
  ]) {
    open('move')
    type('#fx', text)
    assert.equal($('#ask').textContent, 'Where does the graph of f(x + 2) stand?', text)
    assert.deepEqual(labelsOf(), ['2 left', '2 right', '2 up', '2 down'], text)
    labelsOf().forEach((label, k) => {
      open('move', { text, own: true })
      pick(k)
      assert.equal(solved(), k === 0, `${text}: ${label}`)
      assert.ok($('#ask').textContent.length < 112, `${text}, ${label}: ${$('#ask').textContent}`)
      checked += verify($('#ask').textContent, { tc: -2 })
      check(`${text}, ${label}`)
    })
  }
  // f(2x − 6) is f(2(x − 3)): 3, not 6.
  open('move')
  next()
  next()
  assert.equal($('#ask').textContent, 'How far to the right does the graph of f(2x − 6) move?')
  const right = ['−3', '3', '6', '12']
  assert.deepEqual(labelsOf(), right)
  right.forEach((label, k) => {
    open('move')
    next()
    next()
    pick(k)
    assert.equal(solved(), label === '3', label)
    checked += verify($('#ask').textContent, { tb: 2, tc: 3 })
  })
  assert.ok(checked > 60, 'only ' + checked + ' statements were checked')
})
test('a guess starts from f, and the numbers that somebody has set stay', () => {
  open('move')
  type('#tb-text', '2')
  // The number is there, but the question about f(x − 3) is still waiting.
  assert.equal(s.ask, false)
  assert.equal($('#ask-label').textContent, 'Guess first')
  pick(1)
  // A guess starts from a clean sheet and plays the change that the question is about.
  assert.deepEqual([s.ta, s.tb, s.tc, s.td, s.ask], [1, 1, 0, 0, 'guess'])
  assert.ok(solved())
  assert.equal(look(s).n.tc, 3)
  assert.equal($('#tc-text').show(), '3')
  assert.equal($('#tb-text').show(), '1')
  // Another example, another question, and the numbers start again.
  next()
  next()
  choose('move 5')
  assert.deepEqual([s.ta, s.tb, s.tc, s.td, s.ask], [1, 1, 0, 0, 'guess'])
  assert.equal($('#ask').textContent, 'How long is one wave of the graph of f(2x)?')
})
test('the dotted curve is a new one every time, and it can be covered', () => {
  open('move')
  const targets = [],
    seeds = []
  for (let i = 0; i < 30 && targets.length < 6; i++) {
    next()
    if (!/^Cover the dotted curve/.test($('#ask').textContent)) continue
    assert.ok(!solved(), 'solved before')
    assert.ok(s.target && s.seed, 'no target')
    targets.push(JSON.stringify(s.target))
    seeds.push(s.seed)
    for (const [k, value] of Object.entries(s.target)) {
      // Numbers that people can hit with the handles
      assert.ok(Math.abs(value * 4 - Math.round(value * 4)) < 1e-9 && Math.abs(value) <= 3, k)
    }
    assert.notEqual(JSON.stringify({ ta: 1, tb: 1, tc: 0, td: 0 }), targets.at(-1))
    check('target')
    film(0)
    // A little off is not a hit, and the right numbers are.
    const { target } = s,
      numbers = { ...target, tc: target.tc + 0.25 }
    for (const [id, value] of Object.entries(numbers)) type(`#${id}-text`, String(value))
    assert.ok(!solved(), 'a little off is a hit')
    for (const [id, value] of Object.entries(target)) type(`#${id}-text`, String(value))
    assert.ok(solved(), 'the right numbers are no hit')
    assert.match($('#ask').textContent, /^You covered it: g\(x\) = /)
    check('hit')
  }
  assert.ok(targets.length >= 3 && new Set(targets).size === targets.length, targets.join(' '))
  assert.deepEqual(
    seeds,
    seeds.toSorted((a, b) => a - b),
  )
  // The same counter draws the same curve.
  const draw = (seed) => {
    open('move', { seed })
    next()
    assert.equal(s.seed, seed + 1)
    return JSON.stringify(s.target)
  }
  assert.equal(draw(10), draw(10))
  assert.notEqual(draw(10), draw(20))
})
test('the program asks for the numbers of the dials, and Calculus gets g', () => {
  open('move', mine({ ta: -2, tb: 0.5, tc: 3, td: 1 }))
  const code = () => $('#snippet').innerHTML.replace(/<.*?>/g, '').replaceAll('&quot;', '"')
  assert.match(code(), /^import sympy as sp/)
  assert.match(code(), /^f = x\*\*3 - 3\*x$/m)
  assert.match(code(), /^a, b, c, d = sp\.sympify\(\[-2, sp\.Rational\("0\.5"\), 3, 1\]\) /m)
  assert.match(code(), /^for p in sp\.sympify\(\[-sp\.sqrt\(3\), -1, 0, 1, sp\.sqrt\(3\)\]\):$/m)
  assert.match(code(), /^x0 = 0$/m)
  // The line of a sine
  type('#fx', 'sin(x)')
  assert.match(code(), /^x0 = 0$/m)
  assert.match(code(), /sp\.pi/)
  // g goes to Calculus as text that means the same.
  let got
  document.dispatchEvent = (event) => (got = event)
  globalThis.CustomEvent = class {
    constructor(type, { detail }) {
      Object.assign(this, { type, detail })
    }
  }
  for (const name of names)
    for (const numbers of [moves[1], moves[2], moves[4]]) {
      open('move', mine(numbers))
      choose(name)
      dial(numbers)
      $('#to-calculus').onclick()
      assert.equal(got.type, 'open-with')
      assert.equal(got.detail.to, 'calculus')
      const { text, own } = got.detail.change,
        g = compile(read(text).tree),
        wanted = gOf(s.text, numbers)
      assert.equal(own, true)
      // A number times nothing is nothing, also where f has no height.
      for (const x of numbers.ta ? [-3.3, -1.7, 0.6, 1.3, 2.9, 5.1] : []) {
        const [u, v] = [g(x), wanted(x)]
        assert.ok(
          Number.isFinite(v) ? Math.abs(u - v) <= 1e-3 * (1 + Math.abs(v)) : !Number.isFinite(u),
          `${name} ${JSON.stringify(numbers)}: ${text} at ${x} is ${u}, not ${v}`,
        )
      }
    }
})
test('slopes are multiplied by a·b and areas by a ÷ |b|, with the layers off at the start', () => {
  open('move')
  assert.equal(s.tangent || s.region, false)
  // The layers turn on, the film gets a calculation at the end, and the caption says it.
  open('move', mine({ ta: -2, tb: 0.5, tc: 3, td: 1, tangent: true, region: true }))
  assert.equal(words('#state'), 'Slopes × a·b = −1. Areas × a ÷ |b| = −4.')
  open('move', mine({ ta: -2, tb: 0.5, tangent: true }))
  assert.equal(words('#state'), 'Slopes are multiplied by a·b = −1.')
  open('move', mine({ ta: -2, tb: 0.5, region: true }))
  assert.equal(words('#state'), 'Areas are multiplied by a ÷ |b| = −4.')
  film(1)
  check('end')
  assert.equal($('#progress').value, 1000)
  for (let i = 0; i <= 24; i++) {
    film(i / 24)
    check('layers ' + i)
  }
})
test('an update does not replace the text of the play button, because Safari would not click it', () => {
  open('move', mine({ ta: -2, tb: 0.5, tc: 3, td: 1 }))
  const span = $('#play span')
  let writes = 0
  let kept = span.textContent
  Object.defineProperty(span, 'textContent', { get: () => kept, set: (value) => ((kept = value), writes++) })
  // Typing a number ends with an update, and the button still says what it said.
  type('#tc-text', '2')
  type('#tc-text', '2.5')
  type('#td-text', '1')
  assert.equal(writes, 0)
  assert.equal(span.textContent, 'Move and stretch')
  // When the words change, they are written once.
  film(0.3)
  film(0.4)
  assert.equal(writes, 1)
})
test('the questions lead from one example to the next, and a typed function stays', () => {
  open('move')
  const seen = []
  for (let i = 0; i < 80 && seen.length < examples.length; i++) {
    // Every example begins with its guess, from f.
    if (s.text !== seen.at(-1)) {
      seen.push(s.text)
      assert.equal(
        $('#ask').textContent,
        (guesses[s.text] ?? { says: 'Where does the graph of f(x + 2) stand?' }).says,
      )
      assert.deepEqual([s.ta, s.tb, s.tc, s.td, s.ask], [1, 1, 0, 0, 'guess'], s.text)
    }
    next()
  }
  assert.deepEqual(seen.slice(0, 3), ['x³ − 3x', '|x|', '√x'])
  assert.equal(seen.length, examples.length)
  // Somebody who types a function before an answer keeps it, however many questions follow.
  open('move')
  type('#fx', 'x³')
  for (let i = 0; i < 14; i++) $('#another').onclick()
  assert.equal(s.text, 'x³')
})
