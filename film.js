// The film of a solution: which number flies when, and what it turns into. Everything has a
// second at which it happens, so the page can show any moment of the film.
import { part, writeRow, fill, powers, whole, about } from './equations.mjs'
import { solve, degreeOf } from './solve.mjs'
import { words } from './paper.js'
import { $, icon } from './lesson.js'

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

// There are three kinds of films. With one letter, there is one equation, and every step is a
// new line of the calculation. Two equations with a curve go the same way, but each line
// belongs to one of them. Straight lines and planes are rows of numbers that change in place.
export function shoot(set) {
  const plan = solve(set.texts),
    { letters, sums, rows, steps, result, values, answers, first: start, reason } = plan,
    one = letters.length < 2,
    pair = !!plan.shapes,
    degree = one && degreeOf(sums[0]),
    kind = one ? degree : pair ? plan.kind : letters.length < 3 ? 'lines' : 'planes',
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

  // The answers: a box for each letter, for each x that fits, or for each pair of x and y.
  // A number arrives here as soon as it is known.
  const known = one
    ? answers.map(({ text, exact }) => ({ x: { text, exact } }))
    : pair
      ? answers.map((answer) =>
          Object.fromEntries(
            letters.map((l) => [
              l,
              { exact: answer[l].exact, text: String(answer[l].exact ?? about(answer[l].value)) },
            ]),
          ),
        )
      : letters.map((l) => ({ [l]: { text: String(values[l] ?? ''), exact: true } }))
  if (!known.length)
    known.push(Object.fromEntries((one ? ['x'] : letters).map((l) => [l, { text: '', exact: true }])))
  document.querySelectorAll('.answer').forEach((el) => el.remove())
  const boxes = known.map((numbers) => {
    const el = document.createElement('div'),
      all = Object.entries(numbers)
    el.className = 'answer'
    $('.verdict').before(el)
    return Object.fromEntries(
      all.map(([letter, { exact }]) => {
        const row = all.length > 1 ? document.createElement('span') : el
        row.textContent = letter + (exact ? ' =' : ' ≈') + '\u00a0'
        if (row !== el) el.append(row)
        return [letter, place(row)]
      }),
    )
  })
  boxes.forEach((box) => Object.values(box).forEach((spot) => show(spot, 0, '?')))
  // Number k for this letter flies to its box. `i` is the equation that tells it.
  const arrive = (k, letter, from, start, i) => {
    const color = i === undefined ? '' : words[i],
      { text } = known[k][letter],
      to = show(boxes[k][letter], start + air, text),
      moment = { start, time: start + air, row: i }
    to.el.style.color = color
    if (from) fly(text, from, to, start, color)
    if (pair) (found[k] ??= {})[letter] = moment
    else found[one ? k : letter] = moment
  }
  // Every row has a number in front. It turns into a check mark in the end.
  const badges = [...document.querySelectorAll('.badge')]
  badges.forEach((el) => el.replaceChildren())
  // Numbers of the last film can still be in the air.
  $('#rows .flyers').replaceChildren()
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
  if (one || pair) {
    // A line of the calculation: two sides, the equals sign and what happens next. With one
    // letter, each side has its own color. With two, the whole line has the color of its
    // equation.
    let count = 0
    const lay = (cells, holder, tone) => {
      const side = (i) => {
        const el = document.createElement('span')
        el.className = 'side'
        el.style.color = words[tone ?? i]
        cells.append(el)
        return el
      }
      const left = side(0),
        sign = place(cells, 'sign')
      return { holder, sides: [left, side(1)], sign, note: place(cells, 'operation'), parts: {} }
    }
    const line = (tone) => {
      const el = document.createElement('div')
      el.className = 'equation line'
      el.style.setProperty('--i', count++)
      $('#rows .tape').append(el)
      return lay(el, el, tone)
    }
    const flat = (graph, key) => (pair ? graph : graph.flat().map((side) => side[key]))
    // How long the sides are, in characters, and how wide the lines are that hold a curve
    const lengths = [],
      widths = [],
      own = new Map()
    // All lines have the same size. Only a very long one is smaller than the others.
    const fit = (holder, pixels, wide) => {
      const size = `(100cqi - ${pixels}px) / ${wide.toFixed(2)}`
      if ((310 - pixels) / wide > 17) return widths.push(size)
      // The others do not have to look much larger.
      widths.push('21px')
      own.set(holder, [...(own.get(holder) ?? []), size])
      holder.style.setProperty('--own', own.get(holder).join(', '))
    }
    for (const { parentElement } of holders) parentElement.style.removeProperty('--own')
    // `note` is what happens next. A long one would leave no room for the line itself.
    const measure = (line, sides, note = '', extra = 0) => {
      const texts = sides.map((parts) => parts.map(({ text }) => text).filter(Boolean)),
        // The gaps between the parts and around the equals sign belong to it.
        wide = texts.reduce((sum, all) => sum + ems(all.join('')) + 0.28 * (all.length - 1), 1.46)
      line.chip = wide + 0.66 * ems(note) > 17 && note.length > 5 ? note[0] + ' (…)' : note
      const chip = 0.66 * ems(line.chip)
      lengths.push(...texts.map((all) => all.join(' ').length))
      line.holder.style.setProperty('--chip', note ? `calc(${chip.toFixed(2)}em + 20px)` : '0px')
      fit(line.holder, 26 + extra + (note ? 20 : 0), wide + chip)
    }
    first = flat(start.graph, 'list')
    says = start.says ?? flat(start.graph, 'text')
    let lies = first
    if (pair) shootPair()
    else shootOne()
    const { style, classList } = $('#rows')
    style.setProperty('--lines', count)
    style.setProperty('--fit', ['26px', ...widths].join(', '))
    classList.toggle('curved', degree > 1)
    longest = Math.max(...lengths)

    function shootOne() {
      let last = lay(holders[0], holders[0].parentElement)
      if (sums[0].tidy) measure(last, start.sides, steps[0]?.note, steps[0]?.note ? 28 : 54)
      else {
        last.holder.style.removeProperty('--chip')
        fit(last.holder, 80, ems(set.texts[0]))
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
          land = closeIn(shot, 'x')
        } else
          step.found?.forEach(([k, key], n) =>
            arrive(k, 'x', last.parts[key] ?? before.parts[key], land + (step.sides ? 0.3 : 0.7) + 0.15 * n),
          )
        if (step.found) land = Math.max(...step.found.map(([k]) => found[k].time))
        cut(land + (step.found ? 1 : 1.1) - time, step.title, step.text, shot)
      }
    }

    // The digits of all answers come one after the other.
    function closeIn(shot, letters) {
      let land = 0
      shot.close = []
      answers.forEach((answer, k) => {
        const digits = [...letters].map((letter) => known[k][letter].text.split('.')[1]?.length ?? 0)
        for (let d = 0; d <= Math.max(...digits); d++) {
          const at = time + 0.6 + 0.6 * d
          ;[...letters].forEach((letter, i) => {
            const value = answer[letter].value ?? answer.x
            if (d > digits[i]) return
            const rough = value
              .toFixed(d)
              .replace(/^-/, '−')
              .replace(/^−(?=[0.]+$)/, '')
            show(boxes[k][letter], at, d < digits[i] ? rough : known[k][letter].text)
          })
          shot.close.push({ answer: k, at, digits: d })
          land = Math.max(land, at)
        }
        for (const letter of letters) {
          const moment = { start: land + 0.2, time: land + 0.2 + air }
          if (pair) (found[k] ??= {})[letter] = moment
          else found[k] = moment
        }
      })
      return land
    }

    // Two equations stand at the top. Below them, every line belongs to one of the two.
    function shootPair() {
      // The last line of each equation
      const latest = holders.map((el, i) => lay(el, el.parentElement, i)),
        find = (ref) => latest[ref[0]].parts[ref.slice(2)],
        // What happens to equation `slot` before it gets its next line
        next = (slot, nth) => {
          const step = steps
            .slice(nth)
            .find(({ on, slot: i, sides, note }) => (on === slot && note) || (i === slot && sides))
          return step?.on === slot ? step.note : ''
        }
      latest.forEach((line, i) => {
        measure(line, start.sides[i], next(i, 0), 64)
        if (steps[0]?.typed?.includes(i)) fit(line.holder, 90, ems(set.texts[i]))
        show(line.sign, 0, '=')
        start.sides[i].forEach((parts, side) =>
          parts.forEach(({ key, text }) => {
            const spot = show(place(line.sides[side]), 0, text)
            line.parts[key] = spot
            for (const letter of letters) if (text.includes(letter)) targets.push([spot, letter])
          }),
        )
      })
      for (const [nth, step] of steps.entries()) {
        if (step.typed) {
          cut(1.8, step.title, step.text, {
            rows: step.typed,
            sorted: 0.5,
            lines: count,
            // Only the labels change.
            move: [time + 0.3, time + 0.9],
            before: lies,
            after: lies,
            says: step.says,
          })
          continue
        }
        const { slot, on, sides, again } = step,
          takeoff = time + wait,
          note = step.note && show(latest[on].note, time + 0.05, latest[on].chip)
        let land = takeoff,
          n = 0
        const shot = {
          before: lies,
          after: step.graph,
          says: step.says,
          rows: [slot ?? on ?? again?.on].filter((i) => i >= 0),
        }
        if (sides) {
          const made = line(slot)
          measure(made, sides, next(slot, nth + 1), 36)
          sides.forEach((parts, i) =>
            parts.forEach(({ key, text, from, add, tone }) => {
              const begins = takeoff + 0.09 * n++,
                at = begins + air + (add ? 0.12 : 0),
                to = show(place(made.sides[i]), at, text)
              if (tone !== undefined) to.el.style.color = words[tone]
              for (const ref of from) fly(find(ref).text, find(ref), to, begins, words[ref[0]])
              if (add) fly(add, note, to, begins + 0.12)
              made.parts[key] = to
              to.el.classList.toggle('close', text.startsWith('('))
              land = Math.max(land, at)
            }),
          )
          show(made.sign, takeoff + air, '=')
          // A note on an equation at the top leaves when its work is done.
          if (note && latest[on].holder === holders[on].parentElement) show(latest[on].note, land + 0.2, '')
          latest[slot] = made
          if (on !== slot) shot.from = on
        }
        shot.lines = count
        // A curve that stays where it is gets a light instead.
        if (step.graph.some((f, i) => f.some((n, k) => Math.abs(n - lies[i][k]) > 1e-9)))
          shot.move = [takeoff + 0.1, land + 0.1]
        else if (sides) shot.shine = [takeoff + 0.2, land + 0.3]
        lies = step.graph
        if (step.close) land = closeIn(shot, step.close)
        else if (again) {
          // All numbers for one letter go in, one after the other, and the other letter comes out.
          const spots = Object.values(latest[again.on].parts),
            other = letters.find((l) => l !== again.letter),
            into = spots.filter(({ text }) => text.includes(again.letter)),
            out = spots.find(({ text }) => text.includes(other))
          answers.forEach((_, k) => {
            const begins = takeoff + 0.6 * k,
              from = now(boxes[k][again.letter])
            for (const spot of into) {
              fly(from.text, from, spot, begins, from.el.style.color)
              spot.glow = [...(spot.glow ?? []), begins + air]
            }
            arrive(k, other, out, begins + (into.length ? air + 0.35 : 0), again.on)
            land = found[k][other].time
          })
        } else
          step.found?.forEach(([k, letter, ref], n) => {
            arrive(k, letter, find(ref), land + (sides ? 0.3 : 0.7) + 0.12 * n, slot ?? +ref[0])
          })
        if (step.found) land = Math.max(land, ...step.found.map(([k, letter]) => found[k][letter].time))
        cut(land + (step.found ? 1 : 1.1) - time, step.title, step.text, shot)
      }
    }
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
          box = now(boxes[k][step.letter]),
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
        arrive(letters.indexOf(step.found), step.found, now(cells.at(-1)), land + 0.35, i)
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
      (one ? degree > 1 : pair ? last.after !== first : result !== 'one') && {
        move: [time + 0.1, time + 0.9],
        before: last.after,
        after: first,
        says,
      }
  if (answers ? answers.length : result === 'one') {
    const takeoff = time + 0.8
    let land = 0
    // Every answer visits every place of its letter.
    ;(answers ?? [null]).forEach((_, turn) =>
      targets.forEach(([to, letter = 'x'], k) => {
        const from = now((answers ? boxes[turn] : boxes[letters.indexOf(letter)])[letter]),
          begins = takeoff + 0.1 * k + 0.6 * turn
        fly(from.text, from, to, begins, from.el.style.color)
        to.glow = [...(to.glow ?? []), begins + air]
        land = Math.max(land, begins + 0.1 + air)
      }),
    )
    heads.forEach((head, i) => show(head, land + 0.15 * i, 'fits', icon('check')))
    cut(
      land + 1 - time,
      ...(one ? prove(sums[0], answers) : pair ? plan.verdict : proof({ letters, rows, values })),
      {
        ...back,
        // The line with the letters may have left the panel.
        ...(!rows && { lines: pair || sums[0].tidy ? last?.lines : 0 }),
      },
    )
  } else {
    const box = $('.verdict'),
      // An equation like x = x has lost all its letters.
      bare = rows?.some((row) => letters.every((letter) => row[letter].zero))
    box.textContent = result === 'none' ? 'No solution' : 'Endless solutions'
    const said = one
      ? judge(result, degree, last ? last.says : says, reason)
      : pair
        ? plan.verdict
        : verdict(result, letters.length, bare)
    cut(1.8, ...said, { verdict: time + 0.3, ...back, ...(!rows && { lines: last?.lines ?? 0 }) })
  }
  $('#rows').style.setProperty('--n', longest)
  $('#rows').classList.toggle('double', pair)
  $('#rows').classList.toggle('system', !one && !pair)
  $('#answers').style.setProperty('--k', boxes.length)
  $('#answers').style.setProperty('--columns', boxes.length > 4 ? 3 : boxes.length > 3 ? 2 : boxes.length)
  $('#answers').classList.toggle('many', boxes.length > 3)
  $('#answers').classList.toggle('full', boxes.length > 6)
  // Decimals are longer than whole numbers, so here every letter counts.
  const numbers = known.flatMap((box) => Object.values(box).map(({ text }) => text)),
    longestAnswer = rows
      ? 4 + Math.max(0, ...numbers.map((text) => text.length))
      : 1.6 + 1.75 * Math.max(...numbers.map(ems), 0.6)
  $('#answers').style.setProperty('--n', longestAnswer)
  const film = { letters, sums, rows, values, answers, result, first, says, found, one, degree, kind }
  const { shapes, state, also } = plan
  return {
    ...film,
    texts: set.texts.join(),
    tape: one || pair,
    shapes,
    state,
    also,
    places,
    flights,
    shots,
    end: time,
  }
}
// A formula stays on one line, unless it is very long.
const math = (text) => (text.length > 32 ? text : `<span class="math">${text}</span>`)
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
