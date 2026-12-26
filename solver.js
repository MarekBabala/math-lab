// The panel of the Equations lesson: type equations, then watch numbers fly until the answer
// is there. The solution is a film. `set.at` is its current second, and everything on the
// screen follows from this one number. So the film can stop anywhere and run backwards.
import { read, powers, curves, Mistake } from './equations.mjs'
import { solve, degreeOf } from './solve.mjs'
import { shoot } from './film.js'
import { invent } from './invent.mjs'
import { words, tints, clamp, ease, calm, move, halt, repaint, fillTrack } from './paper.js'
import { $, icon, put, shell, showCode } from './lesson.js'

// `texts` are the equations as people read them. `own` keeps the last equations of every kind,
// so that the buttons above the graph bring them back.
const kinds = {
  1: { texts: ['3x − 4 = x + 2'], name: 'x' },
  2: { texts: ['x² − 4 = x + 2'], name: 'x²' },
  3: { texts: ['x³ − 4x = x² − 4'], name: 'x³' },
  lines: { texts: ['2x + y = 7', 'x − y = 2'], name: 'Lines', says: 'Two lines' },
  parabola: { texts: ['y = x² − 4', 'y = x + 2'], name: 'Parabola', says: 'A parabola and a line' },
  circle: { texts: ['x² + y² = 25', 'y = x + 1'], name: 'Circle', says: 'A circle and a line' },
  circles: { texts: ['x² + y² = 25', '(x − 6)² + y² = 25'], name: 'Circles', says: 'Two circles' },
  mix: { texts: ['x² + y² = 25', 'y = x² − 5'], name: 'Mix', says: 'Mix: any two curves' },
}
const begin = (list, texts = kinds[list[0]].texts) => ({
  texts: [...texts],
  at: 0,
  own: Object.fromEntries(list.map((kind) => [kind, kinds[kind].texts])),
})
export const solverStart = {
  part: 0,
  sets: [
    begin(['1', '2', '3']),
    begin(['lines', 'parabola', 'circle', 'circles', 'mix']),
    { ...begin([], ['x + y + z = 6', '2x − y + z = 3', 'x + 2y − z = 2']), yaw: 50, pitch: 24, chosen: 0 },
  ],
}
export const current = (s) => s.sets[s.part]

let film,
  // Where the film stops by itself. It is null while the film stands still.
  goal = null,
  // What is wrong with the text in each row.
  faults = [],
  later,
  follow

// What the panel says before the film starts
const intro = {
  1: [
    'Two sides, two lines',
    'Drag the lines, or click the equation and type your own. Where the lines cross, both sides are equal. Read x below the crossing, then let the numbers check it.',
  ],
  2: [
    'A curve can cross twice',
    'With x², a side becomes a curve. Drag it, or type your own equation: x^2 gives you x². Every crossing is an answer.',
  ],
  3: [
    'Up to three answers',
    'With x³, the curve can turn twice. Drag it, bend it, or type your own equation: x^3 gives you x³. Every crossing is an answer.',
  ],
  lines: [
    'Two equations, two lines',
    'Drag the lines, or click an equation and type your own. Only the crossing fits both. Read x and y on the axes, then let the numbers check it.',
  ],
  parabola: [
    'A parabola and a line',
    'Drag them, or click an equation and type your own: x^2 gives you x². Every crossing fits both equations, so every answer is an x with its y.',
  ],
  circle: [
    'A circle and a line',
    'An equation like <span class="math">x² + y² = 25</span> is a circle, and its radius is <span class="math">√25 = 5</span>. Drag the circle, or type your own. Every crossing fits both equations.',
  ],
  circles: [
    'Two circles',
    'Drag a circle by its middle, or make it bigger with the other handle. Two circles can meet twice, touch once, or miss each other.',
  ],
  mix: [
    'Any two curves',
    'Type two equations with x and y, such as <span class="math">xy = 6</span> or <span class="math">x^2 + 4y^2 = 20</span>. Every crossing makes both of them true.',
  ],
  planes: [
    'Three planes',
    'Each equation is a plane. Click one to type your own numbers, or drag its handles. Two planes share a line, and all three share one point.',
  ],
}

// `look` goes to the shell. `draw` runs after every change, before the drawing.
export function openSolver(set, look, draw) {
  const one = set.texts.length < 2
  follow = draw
  goal = null
  faults = set.texts.map(() => '')
  const row = (text, i) =>
    `<div class="equation" ${one ? '' : `style="--t:${words[i]};--row:${tints[i]}"`}><span class="badge"></span><span class="cells"></span>
    <input value="${text}" aria-label="${one ? 'Equation' : 'Equation ' + (i + 1)}" aria-describedby="step-text" autocomplete="off" autocapitalize="off" spellcheck="false">${icon('draw')}</div>`
  shell({
    ...look,
    tools:
      Object.keys(set.own)
        .map((kind) => {
          const { name, says = 'Equations with ' + name } = kinds[kind]
          return `<button class="tool ${+kind ? 'name' : ''}" data-kind="${kind}" title="${says}" aria-label="${says}">${name}</button>`
        })
        .join('') +
      `<button class="tool" id="another" title="New numbers">${icon('shuffle')}<span>New numbers</span></button>` +
      (look.tools ?? ''),
    panel: `<div class="rows ${one ? 'balance' : ''}" id="rows" style="--k:${set.texts.length}">${set.texts.map(row).join('')}<div class="past"><div class="tape"></div></div><div class="flyers" aria-hidden="true"></div></div>
      <div class="step"><div aria-live="polite"><h2 id="step-title"></h2><p class="explanation" id="step-text"></p></div></div>
      <div class="answers" id="answers"><p class="verdict"></p></div>
      <div><div class="timeline"><button class="rewind" id="rewind" aria-label="Back to the start" title="Back to the start">${icon('reset')}</button><input id="progress" type="range" min="0" max="1000" value="0" aria-label="Progress of the solution"></div>
      <div class="pair"><button class="tool" id="one">One step</button><button class="primary play" id="solve">${icon('play')}${icon('pause')}<span></span></button></div></div>`,
  })
  inputs().forEach((input, i) => {
    input.oninput = () => {
      faults[i] = ''
      try {
        read(input.value, film.letters)
        set.texts[i] = input.value
      } catch (e) {
        if (!(e instanceof Mistake)) throw e
        faults[i] = e.message
      }
      retake(set)
    }
    input.onfocus = () => {
      if ('chosen' in set) set.chosen = i
      update(set)
    }
    input.onblur = () => {
      if (!faults[i]) input.value = set.texts[i] = tidy(input.value)
      remember(set)
      update(set)
    }
    input.onkeydown = (e) => {
      if (e.key !== 'Enter' || faults.some(Boolean)) return
      // Otherwise the button would feel the same key.
      e.preventDefault()
      $('#solve').focus()
      play(set, film.end)
    }
  })
  $('#another').onclick = () => {
    invent(film.kind).forEach((text, i) => replace(set, i, text))
    retake(set)
  }
  document.querySelectorAll('[data-kind]').forEach((b) => {
    b.onclick = () => {
      set.own[b.dataset.kind].forEach((text, i) => replace(set, i, text))
      retake(set)
    }
  })
  $('#solve').onclick = () => {
    if (goal !== null) rest(set, set.at)
    else {
      if (set.at === film.end) set.at = 0
      play(set, film.end)
    }
  }
  $('#one').onclick = () => {
    // A second click finishes the running step at once.
    if (goal !== null) set.at = film.shots.find((shot) => shot.end > set.at).end
    if (set.at === film.end) return rest(set, set.at)
    play(set, film.shots.find((shot) => shot.end > set.at + 1e-6).end)
  }
  $('#rewind').onclick = () => rest(set, 0)
  $('#progress').oninput = (e) => rest(set, (e.target.value / 1000) * film.end)
  film = shoot(set)
  update(set)
}
const inputs = () => [...document.querySelectorAll('#rows input')]
const tidy = (text) =>
  text
    .trim()
    .replace(/(?:\^|\*\*) ?([23])(?!\d)/g, (_, power) => ' ²³'[power - 1])
    .replace(/[-–]/g, '−')
    .replace(/\*/g, '·')

function play(set, end) {
  goal = calm.matches ? null : end
  if (calm.matches) return rest(set, end)
  move((ms) => {
    set.at = Math.min(goal, set.at + ms / 1000)
    const done = set.at === goal
    if (done) goal = null
    update(set)
    return done
  })
  update(set)
}
function rest(set, at) {
  halt()
  goal = null
  set.at = at
  update(set)
}
// Typing can make another kind of equation. The buttons follow.
function remember(set) {
  if (film.kind in set.own) set.own[film.kind] = [...set.texts]
}
// The equations have changed, so the film starts again.
function retake(set) {
  film = shoot(set)
  remember(set)
  rest(set, 0)
}
function replace(set, i, text) {
  set.texts[i] = inputs()[i].value = text
  faults[i] = ''
}
// The drawing calls this when a hand has moved a line or a plane.
export function rewrite(set, i, text) {
  if (set.texts[i] === text && !set.at) return
  replace(set, i, text)
  retake(set)
}
export const playing = () => goal !== null
export const solution = () => film

// ── The screen ──────────────────────────────────────────────────────────────
// Write everything as it is at the second `set.at`.
function update(set) {
  const { at } = set,
    shot = at > 0 && film.shots.find(({ end }) => at <= end),
    bad = faults.findIndex(Boolean),
    active = document.activeElement
  document.querySelectorAll('.equation:not(.line)').forEach((row, i) => {
    const input = row.querySelector('input'),
      sorting = film.shots[0]?.rows?.includes(i) && film.shots[0].sorted
    row.classList.toggle(
      'typed',
      !!faults[i] || input === active || (sorting && at < sorting) || untold(set, i),
    )
    row.classList.toggle('now', !!shot?.rows?.includes(i))
    row.classList.toggle('from', shot?.from === i)
    row.classList.toggle('chosen', set.chosen === i && !at)
    input.setAttribute('aria-invalid', !!faults[i])
  })
  $('#rows').classList.toggle('running', at > 0)
  showNumbers(at)

  clearTimeout(later)
  const say = (title, text, warn = false) => {
    put('#step-title', title)
    put('#step-text', text)
    $('#step-text').classList.toggle('warn', warn)
  }
  // Nobody wants to be corrected in the middle of a word.
  if (bad >= 0)
    later = setTimeout(() => say(...complaint(set, bad), true), active?.matches('#rows input') ? 700 : 0)
  else if (shot) say(shot.title, shot.text)
  else say(...intro[film.kind])

  document
    .querySelectorAll('[data-kind]')
    .forEach((b) => b.setAttribute('aria-pressed', b.dataset.kind === String(film.kind)))
  const running = goal !== null
  $('#solve').disabled = $('#one').disabled = $('#progress').disabled = bad >= 0
  $('#solve').classList.toggle('playing', running)
  $('#solve span').textContent = running
    ? 'Pause'
    : at === film.end
      ? 'Play again'
      : at
        ? 'Continue'
        : 'Solve it'
  $('#one').disabled ||= at === film.end
  $('#progress').value = Math.round((at / film.end) * 1000)
  $('#progress').setAttribute(
    'aria-valuetext',
    `Step ${shot ? film.shots.indexOf(shot) + 1 : 0} of ${film.shots.length}`,
  )
  fillTrack($('#progress'))
  showCode(solverCode({ sets: [set], part: 0 }))
  follow(set)
  repaint()
}
// With one letter, a text in the visitor's own words stays in the first line.
const untold = (set, i) => film.one && !i && film.shots[0]?.title === 'Put it in order'
const complaint = (set, i) => [
  set.texts.length < 2 ? 'Check your equation' : 'Check equation ' + (i + 1),
  faults[i],
]

function showNumbers(at) {
  // Old lines leave at the top as soon as new ones need the room.
  if (film.tape) {
    const shot = film.shots.findLast(({ start, lines }) => lines !== undefined && start <= at),
      before = film.shots[film.shots.indexOf(shot) - 1]?.lines ?? 0,
      p = shot ? ease(at, shot.start, shot.start + 0.4) : 0
    $('#rows .tape').style.setProperty('--at', shot && at ? before + (shot.lines - before) * p : 0)
  }
  for (const { looks } of film.places)
    looks.forEach(({ el, at: from, glow }, k) => {
      const next = looks[k + 1],
        age = at - from,
        left = next ? at - next.at : -1,
        // A number that turns into nothing shrinks. Another one makes room for its successor.
        gone = left >= 0 ? (next.text ? 1 : clamp(0, left / 0.25, 1)) : 0,
        dim = next?.text && at < next.at ? ease(at, next.at - 0.22, next.at) : 0,
        pop = from && age >= 0 && age < 0.45 ? (1 - age / 0.45) ** 3 : 0,
        lit = glow?.find((from) => at > from && at < from + 0.45),
        shine = lit ? (1 - (at - lit) / 0.45) ** 2 : 0
      el.style.visibility = age >= 0 && gone < 1 ? 'visible' : 'hidden'
      el.style.opacity = gone || dim ? 1 - gone - dim * 0.75 : ''
      el.style.scale = gone
        ? 1 - gone * 0.7
        : pop || shine
          ? 1 + 0.42 * (pop || shine)
          : dim
            ? 1 - dim * 0.25
            : ''
    })
  const { verdict } = film.shots.at(-1) ?? {}
  $('.verdict').style.opacity = verdict ? ease(at, verdict, verdict + 0.4) : 0
  $('.verdict').style.visibility = at > verdict ? 'visible' : 'hidden'
  $('#answers').classList.toggle('closed', !!verdict && at > verdict)
  const rows = $('#rows'),
    origin = middle(rows, true)
  for (const flight of film.flights) {
    const on = at > flight.start && at < flight.end
    if (!on) {
      flight.els?.forEach((el) => el.remove())
      flight.els = null
      continue
    }
    // Two pale copies follow the number, so that it seems to flow.
    flight.els ??= [0, 1, 2].map(() => {
      const el = document.createElement('b'),
        row = flight.to.closest('.equation') ?? flight.from.closest('.equation')
      // A long line has smaller numbers.
      if (row) el.style.fontSize = getComputedStyle(row).fontSize
      el.textContent = flight.text
      el.style.color = flight.color
      return el
    })
    const [from, to] = [middle(flight.from), middle(flight.to)],
      grown = flight.to.closest('.answer') ? 1.15 : 1,
      [dx, dy] = [to[0] - from[0], to[1] - from[1]],
      // Short ways are nearly straight, and long ones bend.
      bend = Math.min(26, 6 + Math.hypot(dx, dy) * 0.12) * (dx < 0 ? -1 : 1)
    flight.els.forEach((el, k) => {
      if (!el.isConnected) rows.querySelector('.flyers').append(el)
      const p = ease(at - k * 0.05, flight.start, flight.end),
        up = Math.sin(Math.PI * p),
        far = Math.hypot(dx, dy) || 1,
        x = from[0] - origin[0] + dx * p + (dy / far) * bend * up,
        y = from[1] - origin[1] + dy * p - (dx / far) * bend * up
      el.style.translate = `calc(${x.toFixed(2)}px - 50%) calc(${y.toFixed(2)}px - 50%)`
      el.style.scale = 1 + (grown - 1) * p + 0.16 * up
      el.style.opacity = k ? [0, 0.3, 0.13][k] * up : Math.min(1, p * 9)
    })
  }
}
// The middle of an element, seen from the panel.
function middle(el, corner) {
  let x = corner ? 0 : el.offsetWidth / 2,
    y = corner ? 0 : el.offsetHeight / 2
  for (let e = el; e && e.id !== 'panel'; e = e.offsetParent) {
    x += e.offsetLeft
    y += e.offsetTop
  }
  return [x, y]
}
// How the lines or planes lie at this moment, as lists of numbers.
export function lie(at) {
  const shot = film.shots.findLast(({ move }) => move && move[0] <= at)
  if (!shot) return film.first
  const p = ease(at, ...shot.move)
  return shot.before.map((row, i) => row.map((n, k) => n + (shot.after[i][k] - n) * p))
}
// An equation that has lost all its letters is no line any more. It fades away.
export function strength(at, i) {
  const shot = film.shots.findLast(({ move }) => move && move[0] <= at),
    empty = (rows) => rows[i].slice(0, -1).every((n) => !n)
  if (!shot || film.tape) return 1
  const p = ease(at, ...shot.move)
  return empty(shot.after) ? 1 - p : empty(shot.before) ? p : 1
}
// Multiplying a row does not move its line. A light runs along it instead.
export function shine(at) {
  const shot = film.shots.find(({ shine }) => shine && at > shine[0] && at < shine[1])
  return shot && { row: shot.rows[0], way: ease(at, ...shot.shine) }
}

export function solverCode(s) {
  const { texts } = current(s),
    // The film knows the solution already.
    { letters, sums, result, shapes } = film?.texts === texts.join() ? film : solve(texts),
    number = (n) => (n.bottom === 1n ? String(n.top) : `sp.Rational(${n.top}, ${n.bottom})`),
    side = (sum) =>
      [...(letters.length < 2 ? powers : letters.length < 3 ? curves : letters), '']
        .filter((name) => sum[name])
        .map((name) => {
          const n = sum[name],
            // xxy is x**2*y.
            letter = name
              .replace(/(.)\1+/g, (all, one) => `${one}**${all.length}`)
              .replace(/(?<=[a-z\d])(?=[a-z])/g, '*')
          return letter ? (n.is(1) ? letter : n.is(-1) ? '-' + letter : number(n) + '*' + letter) : number(n)
        })
        .join(' + ')
        .replaceAll('+ -', '- ') || '0',
    equal = ({ left, right }) => `sp.Eq(${side(left)}, ${side(right)})`
  if (letters.length < 2 && degreeOf(sums[0]) < 2)
    return `import sympy as sp
x = sp.symbols("x")
equation = ${equal(sums[0])}
print("Equation:", equation)
print("x =", ${result === 'many' || result === 'none' ? 'sp.solveset(equation, x, sp.S.Reals)' : 'sp.solve(equation, x)'})`
  if (letters.length < 2)
    return `import sympy as sp
x = sp.symbols("x", real=True)
left = ${side(sums[0].left)}
right = ${side(sums[0].right)}
print("Equation:", left, "=", right)
${
  result === 'none' || result === 'many'
    ? 'print("Answers:", sp.solveset(left - right, x, sp.S.Reals))'
    : `for answer in sorted(set(sp.real_roots(left - right))):
    print("x =", answer, "≈", answer.evalf(4))`
}`
  if (shapes)
    return `import sympy as sp
x, y = sp.symbols("x y", real=True)
equations = [
${sums.map((sum, i) => '    ' + (shapes[i].kind === 'never' ? equal(sum).replace(/\)$/, ', evaluate=False)') : equal(sum)) + ',').join('\n')}
]
print("Equations:", equations)
${
  result === 'many'
    ? `answers = sp.solve(equations, [x, y], dict=True)
print("Answers:", answers)`
    : result === 'one' && shapes.every(({ kind }) => kind === 'point')
      ? `# A sum of squares is smallest where it is flat.
squares = equations[0].lhs - equations[0].rhs
flat = [sp.diff(squares, x), sp.diff(squares, y)]
print("Only one point:", sp.solve(flat, [x, y]))`
      : `first, second = [e.lhs - e.rhs for e in equations]

def numbers(letter, other):
    # One letter goes, and every answer stays.
    rest = sp.resultant(first, second, other)
    if not rest.has(letter):
        return []
    rest = sp.Poly(sp.sqf_part(rest), letter)
    roots = rest.nroots(n=15, maxsteps=200)
    return [sp.re(r) for r in roots
            if abs(sp.im(r)) < 1e-9]

def fits(a, b):
    return all(abs(e.subs({x: a, y: b})) < 1e-6
               for e in (first, second))

pairs = [(round(float(a), 4), round(float(b), 4))
         for a in numbers(x, y)
         for b in numbers(y, x) if fits(a, b)]
for a, b in pairs:
    print("x ≈", a, "  y ≈", b)
print("Crossings:", len(pairs))`
}`
  return `import sympy as sp
${letters.join(', ')} = sp.symbols("${letters.join(' ')}")
equations = [
${sums.map((sum) => '    ' + equal(sum) + ',').join('\n')}
]
print("Solution:", sp.solve(equations, [${letters.join(', ')}]))`
}
