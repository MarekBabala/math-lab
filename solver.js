// The panel of the Equations lesson: type equations, then watch numbers fly until the answer
// is there. The solution is a film. `set.at` is its current second, and everything on the
// screen follows from this one number. So the film can stop anywhere and run backwards.
import { read, part, write, writeRow, fill, powers, whole, Mistake } from './equations.mjs'
import { solve, degreeOf, about } from './solve.mjs'
import { words, tints, clamp, ease, calm, move, halt, repaint, fillTrack } from './paper.js'
import { $, icon, put, shell, showCode } from './lesson.js'

// `texts` are the equations as people read them. With one variable, `own` keeps the last
// straight line, the last equation with x² and the last one with x³.
const begin = (...texts) => ({ texts, at: 0 })
const examples = { 1: '3x − 4 = x + 2', 2: 'x² − 4 = x + 2', 3: 'x³ − 4x = x² − 4' }
export const solverStart = {
  part: 0,
  sets: [
    { ...begin(examples[1]), own: examples },
    begin('2x + y = 7', 'x − y = 2'),
    { ...begin('x + y + z = 6', '2x − y + z = 3', 'x + 2y − z = 2'), yaw: 50, pitch: 24, chosen: 0 },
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

// One variable: straight lines, x² and x³
const intro = [
    [
      'Two sides, two lines',
      'Drag the lines, or click the equation and type your own. Where the lines cross, both sides are equal. Read x below the crossing, then let the numbers check it.',
    ],
    [
      'A curve can cross twice',
      'With x², a side becomes a curve. Drag it, or type your own equation: x^2 gives you x². Every crossing is an answer.',
    ],
    [
      'Up to three answers',
      'With x³, the curve can turn twice. Drag it, bend it, or type your own equation: x^3 gives you x³. Every crossing is an answer.',
    ],
  ],
  more = [
    [
      'Two equations, two lines',
      'Drag the lines, or click an equation and type your own. Only the crossing fits both. Read x and y on the axes, then let the numbers check it.',
    ],
    [
      'Three planes',
      'Each equation is a plane. Click one to type your own numbers, or drag its handles. Two planes share a line, and all three share one point.',
    ],
  ]
const introduce = () => (film.one ? intro[film.degree - 1] : more[film.letters.length - 2])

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
      (one
        ? Object.keys(examples)
            .map(
              (k) =>
                `<button class="tool name" data-degree="${k}" aria-label="Equations with ${['x', 'x²', 'x³'][k - 1]}">${['x', 'x²', 'x³'][k - 1]}</button>`,
            )
            .join('')
        : '') +
      `<button class="tool" id="another">${icon('shuffle')}New numbers</button>` +
      (look.tools ?? ''),
    panel: `<div class="rows ${one ? 'balance' : 'system'}" id="rows" style="--k:${set.texts.length}">${set.texts.map(row).join('')}${one ? '<div class="past"><div class="tape"></div></div>' : ''}<div class="flyers" aria-hidden="true"></div></div>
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
      if (one) set.own[film.degree] = set.texts[0]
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
    const texts = one ? [inventSides(film.degree)] : inventRows(set.texts.length)
    texts.forEach((text, i) => replace(set, i, text))
    retake(set)
  }
  document.querySelectorAll('[data-degree]').forEach((b) => {
    b.onclick = () => {
      replace(set, 0, set.own[b.dataset.degree])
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
// The equations have changed, so the film starts again.
function retake(set) {
  film = shoot(set)
  if (film.one) set.own[film.degree] = set.texts[0]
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

// ── The film ────────────────────────────────────────────────────────────────
const air = 0.75, // seconds that a number flies
  wait = 0.4 // seconds before the first one takes off

const signed = (n) => (n.negative ? `(${n})` : String(n))
// How wide a text is, as a part of its font size
const ems = (text) =>
  [...text].reduce(
    (sum, c) => sum + (c === ' ' ? 0.18 : '()²³./1'.includes(c) ? 0.43 : c === '=' ? 0.73 : 0.59),
    0,
  )
// What is done to a row: × 3 or ÷ 2.
const operation = (by) =>
  by.bottom > 1n && by.size.top === 1n ? '÷ ' + signed(whole(1).over(by)) : '× ' + signed(by)

function shoot(set) {
  const { letters, sums, rows, steps, result, values, answers, first: start, reason } = solve(set.texts),
    one = letters.length < 2,
    degree = one && degreeOf(sums[0]),
    places = [],
    flights = [],
    shots = [],
    found = {},
    holders = [...document.querySelectorAll('#rows .cells')]
  let time = 0
  // A place for a number shows one text after another. `looks` are these texts, each with
  // the second at which it appears.
  const place = (parent, kind = '') => {
    const el = document.createElement('span')
    el.className = 'cell ' + kind
    parent.append(el)
    places.push({ el, looks: [] })
    return places.at(-1)
  }
  const show = (spot, at, text, html) => {
    const last = spot.looks.at(-1)
    if (last?.text === text) return last
    const el = document.createElement('i')
    if (html) el.innerHTML = html
    else el.textContent = text
    spot.el.append(el)
    spot.looks.push({ el, at, text })
    return spot.looks.at(-1)
  }
  const now = (spot) => spot.looks.at(-1)
  const fly = (text, from, to, start, color = '', length = air) =>
    text && flights.push({ text, from: from.el, to: to.el, start, end: start + length, color })
  // Finish a shot. `more` can hold the rows that it changes, and how the lines move.
  const cut = (length, title, text, more) => {
    shots.push({ start: time, end: time + length, title, text, ...more })
    time += length
  }

  // The answers: one for each letter, or one for each x that fits. A number arrives here
  // as soon as it is known.
  const known = one ? answers.map(({ text }) => text) : letters.map((letter) => String(values[letter] ?? ''))
  const labels = one ? answers.map(({ exact }) => (exact ? 'x =' : 'x ≈')) : letters.map((l) => l + ' =')
  if (!labels.length) labels.push('x =')
  document.querySelectorAll('.answer').forEach((el) => el.remove())
  const boxes = labels.map((label) => {
    const el = document.createElement('div')
    el.className = 'answer'
    el.textContent = label + '\u00a0'
    $('.verdict').before(el)
    return place(el)
  })
  boxes.forEach((box) => show(box, 0, '?'))
  const arrive = (k, from, start, i) => {
    const color = i === undefined ? '' : words[i],
      to = show(boxes[k], start + air, known[k])
    to.el.style.color = color
    fly(known[k], from, to, start, color)
    found[one ? k : letters[k]] = { start, time: start + air, row: i }
  }
  // Every row has a number in front. It turns into a check mark in the end.
  const badges = [...document.querySelectorAll('.badge')]
  badges.forEach((el) => el.replaceChildren())
  const heads = badges.map((el, i) => {
    const head = place(el)
    show(head, 0, one ? '' : String(i + 1))
    return head
  })
  holders.forEach((el) => el.replaceChildren())
  document.querySelectorAll('#rows .line').forEach((el) => el.remove())

  // How a letter gets its number at the end, and what the check says.
  const targets = []
  let first, says, longest
  if (one) {
    // A line of the calculation: two sides, the equals sign and what happens next.
    let count = 0
    const lay = (cells, holder = cells) => {
      const side = (i) => {
        const el = document.createElement('span')
        el.className = 'side'
        el.style.color = words[i]
        cells.append(el)
        return el
      }
      const left = side(0),
        sign = place(cells, 'sign')
      return { holder, sides: [left, side(1)], sign, note: place(cells, 'operation'), parts: {} }
    }
    const line = () => {
      const el = document.createElement('div')
      el.className = 'equation line'
      el.style.setProperty('--i', count++)
      $('#rows .tape').append(el)
      return lay(el)
    }
    const flat = (graph, key) => graph.flat().map((side) => side[key])
    // How long the sides are, in characters, and how wide the lines are that hold a curve
    const lengths = [],
      widths = []
    // `note` is what happens next. A long one would leave no room for the line itself.
    const measure = (line, sides, note = '', extra = 0) => {
      const texts = sides.map((parts) => parts.map(({ text }) => text).filter(Boolean)),
        // The gaps between the parts and around the equals sign belong to it.
        wide = texts.reduce((sum, all) => sum + ems(all.join('')) + 0.28 * (all.length - 1), 1.46)
      line.chip = wide + 0.66 * ems(note) > 17 && note.length > 5 ? note[0] + ' (…)' : note
      const chip = 0.66 * ems(line.chip)
      lengths.push(...texts.map((all) => all.join(' ').length))
      line.holder.style.setProperty('--chip', note ? `calc(${chip.toFixed(2)}em + 20px)` : '0px')
      widths.push(`(100cqi - ${26 + extra + (note ? 20 : 0)}px) / ${(wide + chip).toFixed(2)}`)
    }
    first = flat(start.graph, 'list')
    says = flat(start.graph, 'text')
    let last = lay(holders[0], holders[0].parentElement),
      lies = first
    if (sums[0].tidy) measure(last, start.sides, steps[0]?.note, steps[0]?.note ? 28 : 54)
    else {
      last.holder.style.removeProperty('--chip')
      widths.push(`(100cqi - 80px) / ${ems(set.texts[0]).toFixed(2)}`)
    }
    const begin = (at) =>
      start.sides.forEach((parts, i) =>
        parts.forEach(({ key, text }) => {
          const spot = show(place(last.sides[i]), at, text)
          last.parts[key] = spot
          if (/x/.test(key)) targets.push([spot])
        }),
      )
    if (sums[0].tidy) {
      show(last.sign, 0, '=')
      begin(0)
    } else {
      // The typed text stands in the first line. In order, it takes the second.
      const typed = show(last.sign, 0, ' ')
      last = line()
      measure(last, start.sides, steps[0]?.note)
      show(last.sign, wait + air, '=')
      begin(wait + air)
      fly(set.texts[0], typed, now(last.sign), wait)
      cut(2.2, 'Put it in order', 'Work out the brackets and collect what belongs together.', { lines: 1 })
      lengths.push(set.texts[0].length / 2)
    }
    for (const [nth, step] of steps.entries()) {
      const before = last,
        takeoff = time + wait,
        note = step.note && show(before.note, time + 0.05, before.chip)
      let land = takeoff,
        n = 0
      if (step.sides) {
        last = line()
        measure(last, step.sides, steps[nth + 1]?.note)
        step.sides.forEach((parts, i) =>
          parts.forEach(({ key, text, from, add }) => {
            const begins = takeoff + 0.09 * n++,
              at = begins + air + (add ? 0.12 : 0),
              to = show(place(last.sides[i]), at, text)
            for (const old of from) fly(before.parts[old].text, before.parts[old], to, begins, words[i])
            if (add) fly(add, note, to, begins + 0.12)
            last.parts[key] = to
            // Brackets that are multiplied stand close together.
            to.el.classList.toggle('close', text.startsWith('('))
            land = Math.max(land, at)
          }),
        )
        show(last.sign, takeoff + air, '=')
      }
      const after = flat(step.graph, 'list'),
        shot = {
          lines: count,
          before: lies,
          after,
          says: flat(step.graph, 'text'),
          move: [takeoff - (step.sides ? -0.1 : 0.1), land + (step.sides ? 0.1 : 0.9)],
        }
      lies = after
      if (step.close) {
        // One digit after the other
        shot.close = []
        answers.forEach(({ x, text }, k) => {
          const digits = text.split('.')[1]?.length ?? 0
          for (let d = 0; d <= digits; d++) {
            const at = time + 0.6 + 0.6 * d
            show(
              boxes[k],
              at,
              x
                .toFixed(d)
                .replace(/^-/, '−')
                .replace(/^−(?=[0.]+$)/, ''),
            )
            shot.close.push({ answer: k, at, digits: d })
            land = Math.max(land, at)
          }
          found[k] = { start: land + 0.2, time: land + 0.2 + air }
        })
      } else
        step.found?.forEach(([k, key], n) =>
          arrive(k, last.parts[key] ?? before.parts[key], land + (step.sides ? 0.3 : 0.7) + 0.15 * n),
        )
      if (step.found) land = Math.max(...step.found.map(([k]) => found[k].time))
      cut(land + (step.found ? 1 : 1.1) - time, step.title, step.text, shot)
    }
    const { style, classList } = $('#rows')
    style.setProperty('--lines', count)
    style.setProperty('--fit', widths.join(', '))
    classList.toggle('curved', degree > 1)
    longest = Math.max(...lengths)
  } else {
    const names = [...letters, '']
    const look = (row) => {
      let some = false
      const texts = letters.map((letter) => {
        const text = part(row[letter], letter, !some)
        some ||= !!text
        return text
      })
      if (!some) texts[texts.length - 1] = '0'
      return [...texts, String(row[''])]
    }
    const lines = (all) => all.map((row) => names.map((name) => Number(row[name])))
    const speak = (all) => all.map((row) => writeRow(row, letters))
    first = lines(rows)
    says = speak(rows)
    const grid = rows.map((row, i) => {
      const cells = letters.map(() => place(holders[i], 'term'))
      show(place(holders[i], 'sign'), 0, '=')
      cells.push(place(holders[i], 'plain'))
      look(row).forEach((text, k) => show(cells[k], 0, text))
      return { cells, note: place(holders[i], 'operation') }
    })
    const untidy = sums.flatMap((sum, i) => (sum.tidy ? [] : [i]))
    if (untidy.length)
      cut(1.8, 'Put them in order', 'Letters go to the left and plain numbers to the right.', {
        rows: untidy,
        sorted: 0.5,
      })
    let was = rows
    for (const step of steps) {
      const { row: i, rows: is } = step,
        { cells, note } = grid[i],
        takeoff = time + wait,
        texts = look(is[i])
      let land = takeoff,
        shot = { rows: [i] }
      // Every number of the row changes when something lands on it.
      const change = (k, at) => {
        if (texts[k] !== now(cells[k]).text) show(cells[k], at, texts[k])
        land = Math.max(land, at)
      }
      if (step.change === 'scale') {
        const from = show(note, time + 0.05, operation(step.by))
        texts.forEach((text, k) => {
          const old = now(cells[k])
          if (!old.text || old.text === '0') return
          fly(from.text, from, old, takeoff + 0.09 * k, words[i])
          change(k, takeoff + 0.09 * k + air)
        })
        show(note, land + 0.2, '')
        shot.shine = [takeoff + 0.2, land + 0.3]
      } else if (step.change === 'add') {
        const source = grid[step.from],
          share = step.by,
          from = share.is(1) ? '+' : share.is(-1) ? '−' : '× ' + signed(share)
        show(source.note, time + 0.05, from)
        names.forEach((name, k) => {
          const flying = part(was[step.from][name].times(share), name, false),
            old = now(cells[k]),
            begins = takeoff + 0.12 * k
          if (!flying) return change(k, begins + air)
          fly(flying, now(source.cells[k]), old.text ? old : cells[k], begins, words[step.from])
          change(k, begins + air)
        })
        show(source.note, land + 0.2, '')
        shot = { ...shot, from: step.from, move: [takeoff + 0.25, land + 0.25] }
      } else if (step.change === 'put') {
        const k = letters.indexOf(step.letter),
          last = cells.length - 1,
          box = now(boxes[k]),
          color = words[found[step.letter].row],
          product = step.by.times(step.value),
          old = now(cells[k]),
          middle = show(
            cells[k],
            takeoff + air,
            part(product, '', !cells.slice(0, k).some((c) => now(c).text)) || '0',
          ),
          again = takeoff + air + 0.4
        fly(box.text, box, old, takeoff, color)
        // The other letters keep their places. Only the sign in front of the first changes.
        texts.forEach((text, j) => j < last && j !== k && change(j, again))
        change(k, again)
        fly(part(product.times(whole(-1)), '', false), middle, now(cells[last]), again, words[i])
        change(last, again + (product.zero ? 0 : air))
        shot.move = [takeoff + air * 0.8, land + 0.2]
      }
      if (step.found) {
        arrive(letters.indexOf(step.found), now(cells.at(-1)), land + 0.35, i)
        land = found[step.found].time
      }
      cut(land + (step.found ? 1 : 1.1) - time, step.title, step.text, {
        ...shot,
        before: lines(was),
        after: lines(is),
        says: speak(is),
      })
      was = is
    }
    longest = [...names.keys()].reduce(
      (sum, k) =>
        sum + Math.max(...grid.flatMap(({ cells }) => cells[k].looks.map(({ text }) => text.length))),
      1,
    )
    if (result === 'one')
      // Back to the first equations, for the check.
      rows.forEach((row, i) =>
        look(row).forEach((text, k) => {
          const back = show(grid[i].cells[k], time + 0.15, text)
          if (k < letters.length && text) targets.push([back, letters[k]])
        }),
      )
  }

  // The first picture comes back, so that everybody can see it with the answers.
  const last = shots.findLast(({ after }) => after),
    back = last &&
      (one ? degree > 1 : result !== 'one') && {
        move: [time + 0.1, time + 0.9],
        before: last.after,
        after: first,
        says,
      }
  if (one ? answers.length : result === 'one') {
    const takeoff = time + 0.8
    let land = 0
    // With one variable, every answer visits every x.
    ;(one ? answers : [null]).forEach((_, turn) =>
      targets.forEach(([to, letter], k) => {
        const i = letter ? letters.indexOf(letter) : turn,
          begins = takeoff + 0.1 * k + 0.6 * turn,
          row = letter && found[letter].row,
          { text } = now(boxes[i])
        fly(text, now(boxes[i]), to, begins, row === undefined ? '' : words[row])
        to.glow = [...(to.glow ?? []), begins + air]
        land = Math.max(land, begins + 0.1 + air)
      }),
    )
    heads.forEach((head, i) => show(head, land + 0.15 * i, 'fits', icon('check')))
    cut(land + 1 - time, ...(one ? prove(sums[0], answers) : proof({ letters, rows, values })), {
      ...back,
      // The line with the letters may have left the panel.
      ...(one && { lines: sums[0].tidy ? last?.lines : 0 }),
    })
  } else {
    const box = $('.verdict'),
      // An equation like x = x has lost all its letters.
      bare = !one && rows.some((row) => letters.every((letter) => row[letter].zero))
    box.textContent = result === 'none' ? 'No solution' : 'Endless solutions'
    const said = one
      ? judge(result, degree, last ? last.says : says, reason)
      : verdict(result, letters.length, bare)
    cut(1.8, ...said, { verdict: time + 0.3, ...back, ...(one && { lines: last?.lines ?? 0 }) })
  }
  $('#rows').style.setProperty('--n', longest)
  $('#answers').style.setProperty('--k', boxes.length)
  // Decimals are longer than whole numbers, so here every letter counts.
  const longestAnswer = one
    ? 1.6 + 1.75 * Math.max(...known.map(ems), 0.6)
    : 4 + Math.max(0, ...known.map((text) => text.length))
  $('#answers').style.setProperty('--n', longestAnswer)
  const film = { letters, sums, rows, values, answers, result, first, says, found, one, degree }
  return { ...film, places, flights, shots, end: time }
}
// A formula stays on one line.
const math = (text) => `<span class="math">${text}</span>`
// The check at the end, in words.
function prove({ left, right }, answers) {
  const worth = (side, x) =>
      [...powers, ''].reduce((all, name) => all + Number(side[name] ?? 0) * x ** name.length, 0),
    round = (n) => (Math.abs(n) < 1e-9 ? '0' : about(n))
  if (answers.length > 1 || !answers[0].exact) {
    const lines = answers.map(({ x, text, exact }) =>
      exact
        ? `For ${math('x = ' + text)}, both sides are ${round(worth(left, x))}.`
        : `For ${math('x ≈ ' + text)}, both sides are about ${round(worth(left, x))}.`,
    )
    return [['It fits', 'Both fit', 'All three fit'][answers.length - 1], lines.join(' ')]
  }
  const x = answers[0].exact,
    power = (name) => name.split('').reduce((all) => all.times(x), whole(1)),
    both = Object.entries(left).reduce((all, [name, n]) => all.plus(n.times(power(name))), whole(0)),
    worked = (side) => {
      let text = ''
      for (const name of [...powers, ''])
        if (side[name])
          text +=
            (text ? ' ' : '') +
            (name ? fill(side[name], x, !text, ['', '²', '³'][name.length - 1]) : part(side[name], '', !text))
      return powers.some((name) => side[name]) ? `${text} = ${both}` : ''
    }
  return [
    'It fits',
    `Put ${x} in for x: ${[worked(left), worked(right)].filter(Boolean).map(math).join(' and ')}. Both sides are equal.`,
  ]
}
function proof({ letters, rows, values }) {
  const sum = (parts) => {
    let text = ''
    for (const letter of [...letters, '']) {
      const n = parts[letter]
      if (n && !n.zero)
        text += (text ? ' ' : '') + (letter ? fill(n, values[letter], !text) : part(n, '', !text))
    }
    return text || '0'
  }
  const lines = rows.map((row) => math(`${sum({ ...row, '': whole(0) })} = ${row['']}`)),
    place = letters.map((letter) => values[letter]).join(', ')
  return [
    'It fits',
    `Put the numbers in: ${lines.slice(0, -1).join(', ')} and ${lines.at(-1)}. So ${letters.length > 2 ? 'all three planes meet' : 'the lines cross'} at (${place}).`,
  ]
}
// Why one variable has no answer, or too many. `says` are the last two sides.
function judge(result, degree, says, reason) {
  if (result === 'many')
    return [
      'Every x fits',
      `Both sides are the same, so there is only one ${degree > 1 ? 'curve' : 'line'}. Every point on it fits.`,
    ]
  if (reason) return ['No x fits', reason + ' So the two sides never meet.']
  const what = says.map((text) => text.replace('y = ', '')).join(' = ')
  return [
    'No x fits',
    `${what} is never true. ` +
      (degree > 1
        ? 'One curve lies above the other everywhere.'
        : 'The two lines are equally steep, so they never meet.'),
  ]
}
function verdict(result, count, bare) {
  const none = result === 'none'
  if (bare)
    return none
      ? ['No point fits', 'The letters of an equation cancel out, and what is left is never true.']
      : [
          'More than one point fits',
          'The letters of an equation cancel out, and what is left is always true. So this equation does not help to find the answer.',
        ]
  if (count < 3)
    return none
      ? ['No point fits', 'The two lines run side by side and never meet.']
      : [
          'Every point of the line fits',
          'Both equations belong to the same line. Every point on it fits both.',
        ]
  return none
    ? ['No point fits', 'There is no place where all three planes meet.']
    : [
        'More than one point fits',
        'The three planes share at least a whole line, and every point on it fits.',
      ]
}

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
  else say(...introduce())

  document
    .querySelectorAll('[data-degree]')
    .forEach((b) => b.setAttribute('aria-pressed', +b.dataset.degree === film.degree))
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
  if (film.one) {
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
      const el = document.createElement('b')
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
  if (!shot || film.one) return 1
  const p = ease(at, ...shot.move)
  return empty(shot.after) ? 1 - p : empty(shot.before) ? p : 1
}
// Multiplying a row does not move its line. A light runs along it instead.
export function shine(at) {
  const shot = film.shots.find(({ shine }) => shine && at > shine[0] && at < shine[1])
  return shot && { row: shot.rows[0], way: ease(at, ...shot.shine) }
}

// ── New numbers ─────────────────────────────────────────────────────────────
const pick = (low, high) => low + Math.floor(Math.random() * (high - low + 1))
// Equations with small whole numbers as answers, that are easy to see in the drawing.
function inventSides(degree) {
  const side = (list) =>
      write(Object.fromEntries(['', 'x', 'xx', 'xxx'].map((name, k) => [name, whole(list[k])])), powers),
    worth = (list, x) => list.reduceRight((all, n) => all * x + n, 0)
  for (;;) {
    const answers = Array.from({ length: degree }, () => pick(-5 + degree, 5 - degree)),
      [x, y, z] = answers,
      left = [pick(-6, 6), pick(-3, 4), +(degree === 2), +(degree === 3)],
      slope = left[1] - pick(-3, 4),
      // What is left when the right side goes to the left. It has to be 0 for the answers.
      gap =
        degree === 1
          ? [-x * slope, slope, 0, 0]
          : degree === 3
            ? [-x * y * z, x * y + x * z + y * z, -x - y - z, 1]
            : // Sometimes the answers of x² are no whole numbers.
              Math.random() < 0.25
              ? [x * x - pick(2, 7), -2 * x, 1, 0]
              : [x * y, -x - y, 1, 0],
      right = left.map((n, k) => n - gap[k])
    if (
      new Set(answers).size < degree ||
      (degree === 1 && !(x && left[1] && slope)) ||
      (degree === 3 && (left[1] > 0 || Math.abs(right[2]) > 1)) ||
      Math.abs(right[1]) > 4 ||
      Math.abs(right[0]) > 9 ||
      answers.some((x) => Math.abs(worth(left, x)) > 8) ||
      right.every((n) => !n)
    )
      continue
    const turn = degree === 2 && Math.random() < 0.25 ? -1 : 1
    return [left, right].map((list) => side(list.map((n) => n * turn))).join(' = ')
  }
}
function inventRows(count) {
  const letters = ['x', 'y', 'z'].slice(0, count),
    wide = [5, 3][count - 2],
    most = [3, 2][count - 2]
  for (;;) {
    const answer = letters.map(() => pick(-wide, wide))
    const rows = letters.map(() => letters.map(() => pick(-most, most))),
      right = rows.map((row) => row.reduce((sum, n, i) => sum + n * answer[i], 0)),
      size = (row) => Math.hypot(...row),
      [a, b, c = [0, 0, 1]] = rows.map((row) => [...row, 0].slice(0, 3)),
      volume =
        a[0] * (b[1] * c[2] - b[2] * c[1]) -
        a[1] * (b[0] * c[2] - b[2] * c[0]) +
        a[2] * (b[0] * c[1] - b[1] * c[0])
    if (
      Math.abs(volume) < 0.4 * size(a) * size(b) * size(c) ||
      rows.some((row) => row.filter(Boolean).length < 2 || row.find(Boolean) < 0) ||
      rows.some((row) => row.every((n) => n % 2 === 0)) ||
      right.some((n) => !n || Math.abs(n) > [0, 0, 12, 6][count])
    )
      continue
    return rows.map((row, i) =>
      writeRow(
        Object.fromEntries([...letters.map((letter, k) => [letter, whole(row[k])]), ['', whole(right[i])]]),
        letters,
      ),
    )
  }
}

export function solverCode(s) {
  const { texts } = current(s),
    { letters, sums, result } = solve(texts),
    number = (n) => (n.bottom === 1n ? String(n.top) : `sp.Rational(${n.top}, ${n.bottom})`),
    side = (sum) =>
      [...(letters.length < 2 ? powers : letters), '']
        .filter((name) => sum[name])
        .map((name) => {
          const n = sum[name],
            letter = name.length > 1 ? 'x**' + name.length : name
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
print("x =", sp.solve(equation, x))`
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
  return `import sympy as sp
${letters.join(', ')} = sp.symbols("${letters.join(' ')}")
equations = [
${sums.map((sum) => '    ' + equal(sum) + ',').join('\n')}
]
print("Solution:", sp.solve(equations, [${letters.join(', ')}]))`
}
