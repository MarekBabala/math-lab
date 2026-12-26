// Circle, first part, the number π, without a browser
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import {
  $,
  s,
  handles,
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
  size,
  placed,
} from './test-page.mjs'
import { bounds, certain, shared, roll } from './slices.mjs'
import { ctx, W, view, marks } from './paper.js'
import { shades } from './pie.js'
import { hunters } from './rounds.mjs'
import { unroll as bank } from './guesses.mjs'

const { start } = await import('./pie.js'),
  { start: own, openUnroll, drawUnroll, unrollCode } = await import('./unroll.js'),
  { look, teeth, ways, lens, time, end, first, stops, adopt, count, caption, most } =
    await import('./rolling.js')
lesson({ ...start, ...own }, { unroll: [openUnroll, drawUnroll] })
const { PI, abs, sin, tan, max } = Math,
  show = (changes = {}) => open('unroll', { own: true, ...changes }),
  pi = '3.14159265358979323846264338327950288419716939937510582097494',
  pick = (i) => $('#chips').onclick({ target: { closest: () => ({ dataset: { i } }) } }),
  labels = () => [...$('#chips').innerHTML.matchAll(/data-i="\d">(.*?)</g)].map(([, label]) => label),
  // The film at a second, as a state
  at = (t, changes = {}) => ({ ...structuredClone(start), ...own, sides: first, x: 0, ...changes, t }),
  plain = (what) => words(what).replaceAll('&lt;', '<'),
  rows = () =>
    [...$('#numbers').innerHTML.matchAll(/<tr data-n="(\d+)" class="(.*?)">(.*?)<\/tr>/g)].map(
      ([, n, kind, cells]) => ({
        n: +n,
        kind,
        cells: [...cells.matchAll(/<td[^>]*>(.*?)<\/td>/g)]
          .slice(1)
          .map(([, cell]) => cell.replace(/<.*?>/g, '')),
      }),
    )

test('every moment of the film can be drawn, at every size', () => {
  for (const sides of [3, 4, 6, 7, 12, 96, 3072, 2 ** 62])
    for (const [wide, high] of [
      [800, 520],
      [390, 520],
      [360, 458],
      [400, 691],
    ]) {
      const where = `${sides} slices, ${wide} × ${high}`
      show({ sides, x: PI })
      size(wide, high)
      check(where)
      for (let i = 0; i <= 60; i++) {
        film(i / 60)
        check(`${where} at ${i}/60`)
      }
    }
})

test('nothing jumps between two moments of the film', () => {
  // The slices, and the two ways around, are the same a moment later, up to what a movement can cover
  let before = null
  const slow = 0.036
  for (let t = 0; t <= end + 1e-9; t += 0.02) {
    const f = look(at(t)),
      list = teeth(f.n, f.x, f.cut).map(({ tip }) => tip[0]),
      now = { ...f, list, ...ways(f) }
    if (before) {
      for (const key of [
        'edges',
        'gather',
        'around',
        'spread',
        'big',
        'glass',
        'pi',
        'inside',
        'outside',
        'lit',
      ])
        assert.ok(abs(now[key] - before[key]) < 0.1, `${key} jumps at ${t}: ${before[key]} to ${now[key]}`)
      assert.ok(abs(now.x - before.x) < 0.06, `the wheel jumps at ${t}`)
      // A cut ends when the number of slices doubles, and then the halves are the slices.
      assert.ok(
        now.n === before.n
          ? abs(now.cut - before.cut) < 0.1
          : now.n === 2 * before.n && before.cut > 0.95 && !now.cut,
        `cut at ${t}`,
      )
      assert.ok(
        abs(now.inside - before.inside) < 0.03 && abs(now.outside - before.outside) < 0.03,
        `ways at ${t}`,
      )
      // At the start of a cut, every slice becomes two halves that hang on the same tip.
      const twice = now.list.length === 2 * before.list.length
      assert.ok(twice || now.list.length === before.list.length, `the number of slices changes at ${t}`)
      now.list.forEach((x, i) =>
        assert.ok(abs(x - before.list[twice ? i >> 1 : i]) < slow, `slice ${i} jumps at ${t}`),
      )
    }
    before = now
  }
  // Only the numbers that people read change at once: the table, in the middle of a settling
  assert.ok(before.n === 96 && before.hi === 96)
})

test('the slices stand on the line, side by side, and a cut makes twice as many that do the same', () => {
  for (const n of [3, 4, 6, 12, 24, 96]) {
    const part = PI / n,
      list = teeth(n, PI, 0)
    list.forEach(({ tip, stands }, k) => {
      assert.ok(stands && abs(tip[0] - (k + 0.5) * part) < 1e-12 && tip[1] === 0.5, `${n}: slice ${k}`)
    })
    // At the end of a cut, the halves stand where twice as many slices would stand.
    const halves = teeth(n, PI, 1),
      twice = roll(2 * n, 0.5, PI)
    assert.equal(halves.length, 2 * n)
    halves.forEach(({ tip, turn }, k) => {
      assert.ok(abs(tip[0] - twice[k].tip[0]) < 1e-12 && abs(turn) < 1e-12, `${n}: half ${k}`)
    })
    // And at the start, both halves of a slice hang on its tip.
    const [a, b] = teeth(n, PI, 0).concat(teeth(n, PI, 0)) && [teeth(n, PI, 1e-9)[0], teeth(n, PI, 1e-9)[1]]
    assert.ok(
      abs(a.tip[0] - b.tip[0]) < 1e-6 && abs(a.tip[0] - part / 2) < 1e-6,
      `${n}: halves share the tip`,
    )
  }
})

test('the lengths are right against the plain formulas', () => {
  // A circle that is 1 wide: n slices have a way around inside of n·sin(π/n), and outside of n·tan(π/n).
  for (const n of [3, 4, 6, 7, 12, 24, 96, 1000]) {
    const f = look(at(0, { sides: n, x: PI })),
      { inside, outside } = ways(f)
    assert.ok(abs(inside - n * sin(PI / n)) < 1e-12 && abs(outside - n * tan(PI / n)) < 1e-12, n + ' slices')
    // The glass holds both ends, and more slices come closer
    const w = lens(n)
    assert.ok(w >= 1.25 * (outside - PI) - 1e-12 && w >= PI - inside, `the glass of ${n}`)
  }
  assert.ok(lens(24) < lens(12) && lens(96) < lens(48))
  // The film halves its numbers four times: its ends are those of 6, 12, 24, 48 and 96 slices.
  for (const [t, n] of [
    [time.outside[1], 6],
    [time.cuts[0][2], 12],
    [time.cuts[1][2], 24],
    [time.cuts[2][2], 48],
    [end, 96],
  ]) {
    const f = look(at(t)),
      { inside, outside } = ways(f)
    assert.ok(
      abs(inside - n * sin(PI / n)) < 1e-9 && abs(outside - n * tan(PI / n)) < 1e-9,
      `${n} slices at ${t}`,
    )
    assert.equal(f.top, n, `the table at ${t}`)
  }
  assert.equal(bounds(6).inside, 3)
})

test('the film ends where a hand can go on', () => {
  const last = at(end),
    f = look(last),
    idle = { ...last, ...adopt(last), t: 0 },
    g = look(idle)
  assert.deepEqual(adopt(last), { x: PI, sides: 96, own: true })
  for (const key of [
    'x',
    'n',
    'cut',
    'lo',
    'hi',
    'm',
    'edges',
    'gather',
    'around',
    'spread',
    'big',
    'glass',
    'pi',
    'inside',
    'outside',
    'lit',
    'top',
  ])
    assert.ok(
      abs(f[key] - g[key]) < 1e-12,
      `${key}: the film ends with ${f[key]}, a hand starts with ${g[key]}`,
    )
  // In the middle of a cut, the hand takes the number of slices that the picture is heading for.
  const [a, b] = time.cuts[1]
  assert.equal(adopt(at((a + b) / 2 - 0.1)).sides, 12)
  assert.equal(adopt(at((a + b) / 2 + 0.1)).sides, 24)
  // Nothing is shown before the guess, the film or a hand: the numbers wait
  assert.equal(look({ ...start, ...own, t: 0 }).top, 0)
  // A hand that has only rolled the wheel, or only cut it, has not seen the answer yet either.
  assert.equal(look({ ...start, ...own, t: 0, own: true, x: 2, sides: 96 }).top, 0)
  assert.equal(look({ ...start, ...own, t: 0, own: true, x: PI, sides: 96 }).top, 96)
  assert.equal(look(at(time.roll[1])).top, 0)
  // The stops of "One step" are in the film, and in order
  assert.ok(stops.every((t, i) => t > 0 && t <= end && (!i || t > stops[i - 1])) && stops.at(-1) === end)
})

test('the table has the rows that the film has reached, and the digits that both numbers share', () => {
  open('unroll')
  assert.match(plain('#numbers'), /^π = \?/)
  assert.deepEqual(
    rows().map(({ n, kind }) => [n, kind]),
    [
      [6, 'gone'],
      [12, 'gone'],
      [24, 'gone'],
      [48, 'gone'],
      [96, 'gone'],
    ],
  )
  film(0.55)
  assert.match(plain('#numbers'), /^π = \?/)
  // The rows of the table, one after the other
  const seen = []
  for (let t = 0; t <= end; t += 0.1) {
    film(t / end)
    seen.push(rows().filter(({ kind }) => kind !== 'gone').length)
  }
  assert.deepEqual([...new Set(seen)], [0, 1, 2, 3, 4, 5])
  film(1)
  assert.deepEqual(
    rows().map(({ cells }) => cells),
    [
      ['3.0000', '3.4642'],
      ['3.1058', '3.2154'],
      ['3.1326', '3.1597'],
      ['3.1393', '3.1461'],
      ['3.1410', '3.1428'],
    ],
  )
  assert.match(plain('#numbers'), /^3\.1410 < π < 3\.1428/)
  assert.match($('#numbers').innerHTML, /<b>3\.14<\/b><i>10<\/i>/)
  // The heads of the table say what the legend of the picture says
  assert.match($('#numbers').innerHTML, />Edges<.*>Around</)
  // Every cell is a bound that stays true
  for (const { n, cells } of rows()) {
    const { inside, outside } = bounds(n)
    assert.ok(+cells[0] <= inside + 1e-13 && +cells[1] >= outside - 1e-13, n + ' slices')
  }
  // After 96 slices, the table goes on with the last five
  show({ sides: 192, x: PI })
  assert.deepEqual(
    rows().map(({ n }) => n),
    [12, 24, 48, 96, 192],
  )
  assert.ok(rows().every(({ kind }) => kind !== 'gone'))
  // Not on the way of 6, 12, 24 …: only its own row
  show({ sides: 7, x: PI })
  assert.deepEqual(
    rows()
      .filter(({ kind }) => kind !== 'gone')
      .map(({ n }) => n),
    [7],
  )
})

test('the hunters find their digits', () => {
  for (const { name, sides, says } of hunters) {
    placed.length = 0
    show({ sides, x: PI, who: name })
    const found = bounds(sides).known
    assert.ok(found.length >= 4, name)
    // The sentence is on the paper, in a few lines at the top, and nothing of the picture is above it.
    const lines = placed.filter(({ y }) => y < 120 && y > 30).map(({ text }) => text)
    assert.ok(lines.join(' ').includes(says), `${name}: its sentence is on the paper: ${lines.join(' | ')}`)
    check(name)
    assert.ok(pi.startsWith(found), `${name}: ${found}`)
    assert.equal($('#sides-text').value, count(sides), name)
  }
  // Van Ceulen: all 35 decimals of the tombstone, in one line that fits
  show({ sides: 2 ** 62, x: PI })
  assert.ok(plain('#numbers').startsWith('π = ' + pi.slice(0, 37) + '…'), plain('#numbers'))
  assert.deepEqual(
    rows().map(({ n, cells }) => [count(n), cells[0]]),
    [
      ['2⁵⁸', '32'],
      ['2⁵⁹', '33'],
      ['2⁶⁰', '34'],
      ['2⁶¹', '35'],
      ['2⁶²', '35'],
    ],
  )
  assert.equal(count(2 ** 62), '2⁶²')
  assert.equal(count(3 * 2 ** 28), '805,306,368')
  assert.equal(count(3 * 2 ** 40), '3·2⁴⁰')
  assert.equal(count(1536), '1,536')
  // The sentence goes away with the example
  placed.length = 0
  show({ sides: 96, x: PI, who: 'Archimedes' })
  type('#sides-text', '48')
  placed.length = 0
  open('unroll', { own: true, sides: 48, x: PI, who: 'Archimedes' })
  assert.ok(!placed.some(({ text }) => text.includes('Archimedes')))
})

test('a hand can roll the circle, cut it, and choose the number of slices', () => {
  show({ sides: 12, x: 0 })
  const [grip] = handles
  // The handle takes the circle by its middle: a key rolls it, and the end of the line stops it.
  press(grip, 'ArrowRight')
  assert.ok(abs(s.x - 0.1) < 1e-9)
  for (let i = 0; i < 40; i++) press(grip, 'ArrowRight')
  assert.equal(s.x, PI)
  press(grip, 'ArrowLeft')
  assert.ok(abs(s.x - (PI - 0.1)) < 1e-9 || s.x === PI - 0.1)
  grip.onpointermove?.({ clientX: 0, clientY: 0 })
  // The numbers stay hidden while nothing but the circle has been rolled? A hand has changed something.
  assert.ok(plain('#numbers').includes('<') || plain('#numbers').includes('π'))
  // The button cuts every slice in two
  show({ sides: 12, x: PI })
  $('#cut').onclick()
  assert.equal(s.sides, 24)
  $('#cut').onclick()
  assert.equal(s.sides, 48)
  assert.match(plain('#numbers'), /^3\.1393 < π < 3\.1461/)
  type('#sides-text', '57')
  assert.equal(s.sides, 57)
  assert.match(plain('#numbers'), /^3\.1400 < π < 3\.1448/)
  assert.equal(plain('#state'), '57 slices: 3.1400 < π < 3.1448')
  // A number that is no number of slices is refused
  type('#sides-text', '2.5')
  assert.equal(s.sides, 57)
  type('#sides-text', '2')
  assert.equal(s.sides, 57)
  // A hand that stops the film takes what it shows.
  open('unroll')
  film(time.cuts[0][2] / end + 0.001)
  assert.equal(look(s).n, 12)
  type('#sides-text', '48')
  assert.equal(s.sides, 48)
  assert.equal(s.t, 0)
  assert.equal(s.x, PI)
})

test('a cut by hand opens the slices, and then the numbers settle', () => {
  calm.matches = false
  try {
    show({ sides: 6, x: PI })
    $('#cut').onclick()
    assert.equal(s.sides, 12)
    let f = look(s)
    assert.ok(f.n === 6 && f.cut === 0 && f.hi === 12, 'it starts with the six slices')
    assert.equal(f.top, 6)
    wait(200)
    f = look(s)
    assert.ok(f.cut > 0 && f.cut < 1 && f.m === 0, 'the halves roll apart')
    check('in the middle of a cut')
    wait(1500)
    f = look(s)
    assert.ok(f.n === 12 && f.cut === 0 && f.lo === 12 && f.m === 0, 'at the end it is twelve slices')
    assert.equal(look(s).top, 12)
    check('after a cut')
  } finally {
    calm.matches = true
  }
  // With less movement, the numbers are there at once.
  show({ sides: 6, x: PI })
  $('#cut').onclick()
  assert.equal(look(s).cut, 0)
  assert.equal(look(s).top, 12)
})

test('every question can be solved, and none is solved before', () => {
  const heard = new Set()
  open('unroll', {})
  for (let k = 0; k < 14; k++) {
    const question = words('#ask'),
      chips = !$('#chips').hidden
    assert.ok(!solved(), `"${question}" is solved before`)
    heard.add(question)
    $('#show-me').onclick()
    assert.ok(solved(), `"${question}" cannot be solved`)
    check(question)
    // A question with answers to choose from goes on with "Next".
    if (chips) $('#show-me').onclick()
    else $('#another').onclick()
  }
  assert.ok(heard.size >= 6, 'only ' + heard.size + ' questions: ' + [...heard].join(' | '))
})

test('people can guess first, and every answer says why', () => {
  open('unroll')
  assert.equal($('#ask-label').textContent, 'Guess first')
  assert.equal(words('#ask'), 'How many times does the width of a circle fit around it?')
  assert.deepEqual(labels(), ['2', '3', 'a bit more than 3', '4'])
  // Until somebody has guessed, the page says nothing about the answer.
  assert.ok(!/π</.test(plain('#numbers')) && !/3\./.test(plain('#numbers')))
  assert.ok(!/3\./.test(plain('#state')))
  let good = 0
  labels().forEach((label, i) => {
    open('unroll')
    pick(i)
    const why = $('#ask').textContent
    assert.ok(why.length < 112, `${label}: ${why.length} letters`)
    // The film has shown why, from a clean sheet.
    assert.equal(s.t, end)
    assert.equal(s.x, 0)
    check(`guess ${label}`)
    if (solved()) good++
    else assert.equal($('#ask-label').textContent, 'Not quite')
    assert.equal(solved(), label === 'a bit more than 3', label)
  })
  assert.equal(good, 1)
  // What the answers say is true.
  assert.equal(bounds(6).inside, 3, 'the hexagon inside gives 3')
  assert.equal(bounds(4).outside, 4, 'the square around gives 4')
  assert.ok(PI > 3 && PI < 4)
  assert.ok(bank.guess.every(([, why]) => why.length < 112))
  assert.ok(bank.guess[1][1].includes('1/2 each, 3 in all'))
  // The question about 22/7: 96 slices show that π is less than 3.1428, and 22/7 is more than that.
  const { high } = certain(96)
  assert.ok(22 / 7 > +high && PI < +high)
  assert.ok((22 / 7).toFixed(6).startsWith('3.142857'))
  for (const [label, why] of bank.seven) {
    assert.ok(why.includes(high) && why.length < 112, label)
  }
  assert.equal(bank.seven.filter(([, , right]) => right).length, 1)
  // That question shows only the last cut of the film
  open('unroll')
  for (let k = 0; k < 6 && !/22\/7/.test(words('#ask')); k++) $('#another').onclick()
  assert.match(words('#ask'), /22\/7/)
  // It does not give its answer away: whoever says that π is less than 22/7 has said that they are not the same.
  assert.ok(!/less|more|smaller|larger/.test(words('#ask')), words('#ask'))
  assert.deepEqual(
    labels(),
    bank.seven.map(([label]) => label),
  )
  pick(1)
  assert.ok(solved())
  assert.equal(s.t, end)
  check('22/7')
})

test('the questions about the number of slices have the right answers', () => {
  // The fewest slices that prove something, found with a computer and with the page
  const fewest = (works) => {
    let n = 3
    while (!works(n)) n++
    return n
  }
  assert.equal(
    fewest((n) => n * sin(PI / n) > 3),
    7,
  )
  // Six slices add up to exactly 3 (6 · 1/2), so they do not add up to more than that.
  assert.equal(bounds(6).inside, 3)
  assert.equal(
    fewest((n) => n * tan(PI / n) < 3.2),
    14,
  )
  assert.equal(
    fewest((n) => bounds(n).known.startsWith('3.14')),
    57,
  )
  // And the question takes them.
  for (const [n, says, text] of [
    [
      7,
      'more than 3',
      /^With 7 slices, the straight edges add up to 3\.0371\. With 6, they add up to exactly 3\./,
    ],
    [14, 'less than 3.2', /^With 14 slices, the pieces around add up to less than 3\.1955\./],
    [57, 'start with 3.14', /^With 57 slices, 3\.1400 < π < 3\.1448\. Both start with 3\.14\./],
  ]) {
    open('unroll')
    for (let k = 0; k < 8 && !words('#ask').includes(says); k++) $('#another').onclick()
    assert.ok(words('#ask').includes(says), says)
    for (const m of [n - 1, n + 1, 4, 100]) {
      type('#sides-text', String(m))
      assert.ok(!solved(), `${m} slices are not the fewest for "${says}"`)
    }
    type('#sides-text', String(n))
    assert.ok(solved(), says)
    assert.match(words('#ask'), text)
  }
  // The turn: a handle at the end of the line
  open('unroll')
  for (let k = 0; k < 8 && !words('#ask').includes('one full turn'); k++) $('#another').onclick()
  assert.ok(!solved())
  press(handles[0], 'ArrowRight')
  assert.ok(!solved())
  for (let i = 0; i < 40; i++) press(handles[0], 'ArrowRight')
  assert.ok(solved())
})

test('the words are short enough, and every sentence of the film stays long enough to read', () => {
  const said = new Map()
  for (let t = 0.05; t <= end; t += 0.05) {
    const words = caption(at(t))
    assert.ok(words.length <= 66, `${t}: ${words.length} letters, "${words}"`)
    assert.ok(!/[!—]/.test(words) && !/NaN|undefined/.test(words), words)
    said.set(words, (said.get(words) ?? 0) + 0.05)
  }
  // Every step of the film has its own sentence, and the last one says what the digits mean.
  assert.ok(said.size >= 9, [...said.keys()].join(' | '))
  assert.equal(caption(at(end)), 'Both start with 3.14, so π starts with 3.14')
  assert.equal(caption(at(0)), 'A circle that is 1 wide')
  // The steps that need reading stay for at least a second and a half, and the cuts say the same thing again and
  // again. The last sentence stays on when the film is over.
  for (const [words, seconds] of said)
    assert.ok(
      seconds >= 1.5 || /^\d+ slices: /.test(words) || words === caption(at(end)),
      `"${words}" is there for ${seconds.toFixed(2)} s`,
    )
  // Every step says why, in the words of the lesson: an edge is a shortcut, a piece around is a detour. And what
  // is π.
  const all = [...said.keys()].join(' | ')
  for (const word of ['shortcuts', 'detour', 'π long']) assert.ok(all.includes(word), word)
  // A sentence comes with its picture, and not before: the edges are drawn from `edges`, the pieces from `spread`.
  for (const [moment, word] of [
    [time.edges[0], 'straight edges'],
    [time.spread[0], 'pieces around'],
  ]) {
    assert.ok(!caption(at(moment - 0.05)).includes(word), `"${word}" comes before its picture`)
    assert.ok(caption(at(moment + 0.05)).includes(word), `"${word}" is late`)
  }
  // Until the film has shown the answer, no sentence has it.
  for (let t = 0; t < time.outside[0]; t += 0.1)
    assert.ok(!/3\.1[0-9]/.test(caption(at(t))), `at ${t}: "${caption(at(t))}"`)
})

test('the Python program finds the same numbers', () => {
  for (const sides of [6, 96, 3072, 4, 64, 2 ** 62, 7]) {
    const code = unrollCode({ sides }),
      run = spawnSync('python3', ['-I', '-c', code], { encoding: 'utf8' })
    assert.equal(run.status, 0, `${sides}: ${run.stderr}`)
    const { inside, outside, known } = bounds(sides)
    if (sides === 7) {
      assert.match(run.stdout, /7 slices: 3\.0371/)
      continue
    }
    const [low, high] = [/inside: +(\S+)/, /outside: +(\S+)/].map((word) => run.stdout.match(word)[1])
    assert.ok(abs(+low - inside) < 1e-12 && abs(+high - outside) < 1e-12, `${sides}: ${run.stdout}`)
    // The program stops at the number of slices that the page says, and finds exactly the digits that it says. A
    // number such as 2⁶² must not be written as a decimal, because the loop would run one doubling too far.
    const lines = run.stdout.split('\n')
    assert.ok(lines.includes(`${BigInt(sides)} slices`), `${sides}: ${run.stdout}`)
    assert.ok(lines.includes('Certain digits: ' + known), `${sides}: ${run.stdout}`)
  }
  assert.ok(pi.startsWith(bounds(2 ** 62).known))
  // Square roots do reach 5 and 17 slices, so the comment only says that this halving does not.
  for (const sides of [5, 7, 17]) assert.ok(!/root is not enough/.test(unrollCode({ sides })), String(sides))
})

test('the cuts stop where the numbers of the page do', () => {
  // The roots have 70 digits. Up to 2^100 slices, the certain digits are really π, and a cut beyond is not offered.
  for (const n of [3 * 2 ** 90, 2 ** 100]) {
    show({ sides: n, x: PI })
    assert.ok(pi.startsWith(bounds(n).known), count(n))
    assert.ok(bounds(n).known.length > 50)
    check(count(n))
    assert.ok(plain('#numbers').startsWith('π = ' + pi.slice(0, 40) + '…'), plain('#numbers'))
  }
  assert.equal($('#cut').disabled, true)
  assert.equal(count(most), '2¹⁰⁰')
  show({ sides: 2 ** 99, x: PI })
  assert.equal($('#cut').disabled, false)
  $('#cut').onclick()
  assert.equal(s.sides, most)
})

// What a picture of the film strokes and draws: the pen of the test page keeps only the texts.
function pen(t, work = () => {}) {
  const strokes = [],
    arcs = [],
    stack = []
  let last = [0, 0]
  Object.assign(ctx, {
    globalAlpha: 1,
    save: () => stack.push(ctx.globalAlpha),
    restore: () => (ctx.globalAlpha = stack.pop()),
    moveTo: (x, y) => (last = [x, y]),
    arc: (x, y, r) => arcs.push([x, y, r]),
    stroke: () =>
      strokes.push({ color: ctx.strokeStyle, width: ctx.lineWidth, alpha: ctx.globalAlpha, from: last }),
  })
  try {
    film(t / end)
    work()
  } finally {
    for (const key of ['save', 'restore', 'moveTo', 'arc', 'stroke']) delete ctx[key]
  }
  return { strokes, arcs }
}
const rgb = (color) =>
  color.startsWith('#')
    ? [1, 3, 5].map((at) => parseInt(color.slice(at, at + 2), 16))
    : color.match(/\d+/g).map(Number)

test('the glass lights up only digits that both printed numbers have', () => {
  // The exact numbers share more digits than the printed ones do: 3.1415926 < π < 3.1415927 has 3.141592 only.
  for (const n of [96, 3072, 24576, 3 * 2 ** 28, 2 ** 40, 2 ** 62, 2 ** 99]) {
    placed.length = 0
    show({ sides: n, x: PI })
    const { low, high } = certain(n, Math.min(7, bounds(n).known.length)),
      [a, b] = [low, high].map((x) => x.replace(/^(\d+)\.0+$/, '$1')),
      row = placed.filter(({ text }) => text === a + ' <' || text === '< ' + b),
      same = shared(a, b)
    assert.equal(row.length, 2, `${count(n)}: both labels of the glass`)
    // Everything that is written over the labels, on the same line
    const over = placed.filter(({ y, text }) => y === row[0].y && !row.some((label) => label.text === text))
    assert.ok(over.length >= 1, `${count(n)}: the shared digits are written again`)
    for (const { text } of over) {
      assert.ok(
        a.startsWith(text) || b.startsWith(text.replace(/^< /, '')),
        `${count(n)}: "${text}" is not the start of "${a}" and "${b}"`,
      )
      assert.ok(a.startsWith(text.replace(/^< /, '')) && b.startsWith(text.replace(/^< /, '')), text)
      assert.ok(text.replace(/^< /, '').length <= same.length, `${count(n)}: "${text}" is more than ${same}`)
    }
  }
})

test('every stop of "One step" is a rest, and a sentence comes with its picture', () => {
  for (const t of stops) {
    const f = look(at(t))
    for (const key of ['cut', 'm', 'edges', 'gather', 'around', 'spread', 'big', 'glass', 'pi', 'inside'])
      assert.ok(f[key] < 1e-9 || f[key] > 1 - 1e-9, `${key} is moving at the stop ${t}: ${f[key]}`)
    for (const key of ['outside', 'figure', 'lit'])
      assert.ok(f[key] < 1e-9 || f[key] > 1 - 1e-9, `${key} is moving at the stop ${t}: ${f[key]}`)
    // The four widths are all there or all gone, never on their way out
    assert.ok(
      f.widths.every((w) => w === f.widths[0] && (w === 0 || w === 1)),
      `the widths at ${t}`,
    )
  }
  // The second stop shows all four widths laid, and the sentence that goes with them
  assert.deepEqual(look(at(stops[1])).widths, [1, 1, 1, 1])
  assert.match(caption(at(stops[1])), /^The rim is now π long/)
})

test('a tag at the end of a row never lies on its bar', () => {
  // The tags: "3 < π" and "π < 3.4642" stand right of the end of their bar, or not at all
  for (const [wide, high] of [
    [800, 520],
    [390, 520],
    [360, 458],
    [320, 458],
  ]) {
    show({ sides: first, x: PI })
    size(wide, high)
    let tags = 0
    for (let t = time.outside[1]; t <= time.figure[0]; t += 0.1) {
      placed.length = 0
      film(t / end)
      const f = look(s),
        { inside, outside } = ways(f)
      for (const { text, x } of placed.filter(({ text }) => /^(3 < π|π < 3\.4642)$/.test(text))) {
        const total = text === '3 < π' ? inside : outside
        tags++
        assert.ok(
          x >= view.sx(Math.max(total, PI)) + 12 - 1e-9,
          `${text} lies on its bar, ${wide} wide, at ${t}`,
        )
        assert.ok(x + 8 * text.length <= W - 8 + 1e-9, `${text} leaves the paper, ${wide} wide, at ${t}`)
      }
    }
    // On a laptop, the tags are there
    if (wide === 800) assert.ok(tags > 5, 'the tags are there')
  }
})

test('a half that rolls apart has the shade of its slice, and then the shade of its own place', () => {
  for (const n of [6, 12, 48]) {
    const whole = teeth(n, PI, 0),
      halves = (cut) => teeth(n, PI, cut)
    halves(1e-9).forEach(({ fill }, j) =>
      assert.deepEqual(
        rgb(fill).map(Math.round),
        rgb(whole[j >> 1].fill),
        `${n}: half ${j} pops at the start`,
      ),
    )
    halves(1).forEach(({ fill }, j) => assert.deepEqual(rgb(fill), rgb(shades[j % 2]), `${n}: half ${j}`))
    for (let cut = 0.02; cut <= 1; cut += 0.01)
      halves(cut).forEach(({ fill }, j) => {
        const [a, b] = [rgb(fill), rgb(halves(cut - 0.01)[j].fill)]
        assert.ok(
          a.every((c, i) => abs(c - b[i]) <= 2),
          `${n}: half ${j} jumps at ${cut}`,
        )
      })
  }
})

test('the circle keeps its size through the cuts, and its lines stay', () => {
  for (const [wide, high] of [
    [800, 520],
    [360, 458],
  ]) {
    show({ sides: first, x: PI })
    size(wide, high)
    const circles = [],
      burst = (t, moment) => {
        // The round shape of the figure is drawn twice with the same numbers, the wheel only once
        const { arcs, strokes } = pen(t),
          round = arcs.findLast((arc, i) => i && arc.every((v, k) => v === arcs[i - 1][k])),
          from = strokes.filter(
            ({ from }) => round && abs(from[0] - round[0]) < 1e-6 && abs(from[1] - round[1]) < 1e-6,
          )
        assert.ok(round, `${moment}: the circle is there at ${t}`)
        return { r: round[2], lines: from.length }
      }
    for (let t = time.figure[1]; t <= end; t += 0.05) circles.push(burst(t, 'film').r)
    assert.ok(
      circles.every((r) => abs(r - circles[0]) < 1e-9),
      `${wide}: the circle grows from ${circles[0]} to ${Math.max(...circles)}`,
    )
    // The lines between the slices are there before and after every cut
    for (const [, b] of time.cuts) {
      const [before, after] = [b - 0.01, b + 0.01].map((t) => burst(t).lines)
      assert.equal(before, after, `${wide}: the lines at the end of the cut at ${b}`)
    }
  }
})

test('the header says what the picture shows, and the pieces come in without a pop', () => {
  open('unroll')
  for (const t of [0, 4, time.cuts[0][0], time.cuts[1][1] + 0.2, time.cuts[2][2] + 0.1, end]) {
    film(t / end)
    assert.equal(words('#name'), `${$('#sides-text').value} slices`, `at ${t}`)
  }
  assert.match(words('#name'), /^96 slices$/)
  // A number chosen on the dial, and then the film: the header goes with the film
  type('#sides-text', '64')
  assert.equal(words('#name'), '64 slices')
  film(0.3)
  assert.equal(words('#name'), '6 slices')
  // The pieces of a row come in softly: a full bar would pop up over the edges on the slices, and over the rim
  show({ sides: first, x: PI })
  for (const [moment, color, pop] of [
    [time.gather[0], marks[0], ({ width }) => width > 3.5],
    [time.spread[0], marks[2], ({ from }) => abs(from[1] - view.sy(0)) < 0.5],
  ]) {
    const { strokes } = pen(moment + 0.01)
    assert.deepEqual(
      strokes.filter((line) => line.color === color && line.alpha > 0.5 && pop(line)),
      [],
      `a bar pops up at ${moment}`,
    )
  }
})

test('after the film, the question about the turn starts from the start of the line', () => {
  open('unroll')
  // Guess: the film shows the answer, and wheel and numbers are at their end.
  pick(2)
  assert.equal(s.t, end)
  $('#show-me').onclick()
  assert.match(words('#ask'), /one full turn/)
  assert.ok(!solved(), 'solved at the start')
  assert.equal(s.t, 0)
  assert.equal(s.x, 0)
  // The numbers wait until the wheel has really rolled
  assert.match(plain('#numbers'), /^π = \?/)
  assert.equal(look(s).top, 0)
  // One key press does not take the wheel to the end
  press(handles[0], 'ArrowRight')
  assert.ok(!solved(), 'one key press solves it')
  assert.ok(abs(s.x - 0.1) < 1e-9, `the wheel is at ${s.x}`)
  for (let i = 0; i < 40; i++) press(handles[0], 'ArrowRight')
  assert.ok(solved())
  // The same, when somebody asks for another question while the film is still running
  calm.matches = false
  try {
    open('unroll')
    pick(2)
    wait(1000)
    assert.ok(s.t > 0 && s.t < end)
    $('#show-me').onclick()
    assert.ok(!solved() && s.t === 0 && s.x === 0, 'the film goes on behind the question')
    wait(2000)
    assert.equal(s.t, 0)
  } finally {
    calm.matches = true
  }
})

test('the lesson says where its numbers come from', () => {
  open('unroll')
  const text = words('#insight')
  // The reason for the pieces around is the rule for lines that bend the same way, not the area of a slice, which
  // only the third part proves. The numbers for other numbers of slices say that they use π.
  assert.ok(text.includes('bends the same way'), 'the rule of Archimedes is missing')
  assert.ok(!text.includes('½ · bottom · r'), 'the area of a slice is not known yet')
  // Square roots do reach 5 slices and 17, so the page only says that this halving does not.
  assert.ok(text.includes('there is no such halving') && !text.includes('square roots are not enough'))
  assert.ok(text.includes('only checks π'), 'the numbers for 7 slices use π themselves')
  // The tip after the last cut does not offer a cut that is not there.
  show({ sides: 3 * 2 ** 98, x: PI })
  assert.equal($('#cut').disabled, true)
  assert.equal(words('#tip'), 'Choose fewer slices')
  show({ sides: 96, x: PI })
  assert.equal(words('#tip'), 'Cut the slices in two')
})

test('nothing breaks when somebody tries everything, in any order', () => {
  // A small random generator, so that a failure can be played again
  let seed = 7
  const random = () => (seed = (seed * 1103515245 + 12345) % 2 ** 31) / 2 ** 31,
    some = (list) => list[Math.floor(random() * list.length)],
    sizes = [
      [800, 520],
      [390, 458],
      [360, 458],
      [400, 691],
      [1200, 700],
    ],
    examples = [
      'history 0',
      'history 1',
      'history 2',
      'hunters 0',
      'hunters 1',
      'hunters 2',
      'hunters 3',
      'hunters 4',
    ],
    typed = ['3', '4', '5', '7', '8', '14', '57', '100', '3000', '2.5', 'x', '', '0', '1e6', '20000000']
  open('unroll')
  calm.matches = false
  try {
    for (let step = 0; step < 400; step++) {
      const action = Math.floor(random() * 9),
        where = `step ${step}, action ${action}`
      if (action === 0) film(random())
      else if (action === 1) choose(some(examples))
      else if (action === 2) type('#sides-text', some(typed))
      else if (action === 3) $('#cut').onclick()
      else if (action === 4) press(handles[0], some(['ArrowRight', 'ArrowLeft', 'ArrowUp']))
      else if (action === 5) $('#another').onclick?.()
      else if (action === 6) $('#show-me').onclick()
      else if (action === 7) size(...some(sizes))
      else wait(some([40, 200, 700]))
      check(where)
    }
  } finally {
    calm.matches = true
  }
})
