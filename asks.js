// The questions of "To Infinity and Beyond": with chips to choose from, and the ones that people solve by
// doing something. Every one knows when it is solved, and has a true answer.
import { crossingOf, reachOf } from './reach.mjs'
import { lies, grows, swings, tuned } from './samples.mjs'
import { far as guesses } from './guesses.mjs'
import { whole, shares, race, power } from './terms.mjs'
import { place, termsOf, percent } from './lanes.js'
import { known, small, equals } from './calculus.js'
import { exactly, digits } from './near.js'
import { farOf, look, end, said, reading, digitsAt, asymptote } from './farinfo.js'
const { abs, max, log10, sign, floor, ceil } = Math,
  real = Number.isFinite

// ── Questions ───────────────────────────────────────────────────────────────
// Is this the same function as the text of an example?
const reads = (s, example) => s.text.replace(/\s|·/g, '') === example.replace(/\s|·/g, '')
// The answers to choose from: those of an example, or some for a function that somebody has typed
function answers(s) {
  const example = [...lies, ...grows, ...swings, ...tuned].find(
    ({ text, way = 1, a = s.a, b = s.b, k = s.k }) =>
      reads(s, text) && way === s.way && a === s.a && b === s.b && k === s.k,
  )
  return (example && guesses[example.text + (s.way < 0 ? ' −∞' : '')]) || plain(s)
}
// The place for the numbers in an answer: 1,000, or one close to it where f has a height
function sample(s) {
  return [1000, 1100, 900, 1300, 700, 2000, 500].find((x) => {
    const { y, size } = reading(s, s.way * x)
    return size || real(y)
  })
}
function plain(s) {
  const found = farOf(s),
    { kind, value, name } = found,
    x = sample(s)
  if (x === undefined) return null
  const look = `At x = ${place(s.way * x)} the height is ${said(s, s.way * x, kind === 'number' ? value : NaN)}.`
  if (kind === 'number') {
    // A question needs an answer that people can find.
    if (!name && equals([value]) === '≈') return null
    const other = abs(value) < 1e-9 ? 1 : 0
    return [
      [exactly(found), `${look} The heights come closer and closer to ${exactly(found)}.`, true],
      [String(other), `${look} That is not close to ${other}.`],
    ]
      .sort(([a], [b]) => (a === String(other) ? other : value) - (b === String(other) ? other : value))
      .concat([
        ['∞', `${look} The heights do not grow without end.`],
        ['no limit', `${look} The heights settle, so there is a limit.`],
      ])
  }
  if (kind === 'up' || kind === 'down')
    return [
      ['0', `${look} That is far from 0.`],
      ['∞', look + (kind === 'up' ? ' It goes on like that.' : ' It is going down.'), kind === 'up'],
      ['−∞', look + (kind === 'down' ? ' It goes on like that.' : ' It is going up.'), kind === 'down'],
    ]
  return kind === 'wiggles'
    ? [
        ['0', 'The heights may come past 0, but they never stay there.'],
        ['no limit', 'However far x goes, the heights go up and down.', true],
      ]
    : null
}
// How far out x must be, and where the curve crosses its flat line: both depend only on the function.
let reaches = {}
const reached = (s) => {
  const key = [known(s).id, s.way].join('|')
  if (!(key in reaches)) {
    if (Object.keys(reaches).length > 40) reaches = {}
    reaches[key] = reachOf(known(s).f, s.way, farOf(s))
  }
  return reaches[key]
}
// Up to three digits, but never less than the number itself
const upTo = (n) => {
  const q = 10 ** (floor(log10(n)) - 2)
  return +(ceil(n / q - 1e-6) * q).toPrecision(3)
}
// Where f crosses its own flat line, if that happens once and people can reach the place
let crossings = {}
function crossing(s) {
  const { id } = known(s)
  if (crossings.id !== id) crossings = { id, hit: crossingOf(known(s).f, (way) => farOf(s, way)) }
  return crossings.hit
}
// The top and the bottom, as far as they have more than one term
const splits = (s) => {
  const { top, bottom } = termsOf(s)
  return (
    bottom
      ? [
          ['the top', top],
          ['the bottom', bottom],
        ]
      : [['f(x)', top]]
  ).filter(([, list]) => list.length > 1)
}
// Where the visitor was when somebody asked about the other end
let first = {}
export const tasks = [
  {
    first: true,
    when: (s) => !!answers(s),
    says: (s) => `As x → ${end(s.way)}, what does f(x) head for?`,
    chips: answers,
  },
  {
    when: (s) => reached(s) > 20 && reached(s) <= 1e5,
    says: () => 'How far out must x be, so that the curve stays within 0.01 of its limit from there on?',
    done: (s) =>
      look(s).x >= reached(s) * (1 - 1e-6) &&
      `Beyond x = ${place(s.way * upTo(reached(s)))}, every height is within 0.01 of ${exactly(farOf(s))}. A smaller gap needs an x farther out, but there always is one.`,
    solve: (s) => ({ far: upTo(reached(s)) }),
  },
  {
    when: (s) => [1, -1].some((way) => farOf(s, way).kind === 'number'),
    says: (s) => `Switch to x → ${end(-s.way)}. Does the curve lie down on the same line?`,
    start: (s) => (first = { id: known(s).id, way: s.way }),
    done: (s) => {
      if (first.id !== known(s).id || s.way === first.way) return false
      const [a, b] = [1, -1].map((way) => farOf(s, way))
      return a.kind === 'number' && b.kind === 'number'
        ? abs(a.value - b.value) < 1e-9 * (1 + abs(a.value))
          ? `Yes: ${asymptote(a)} at both ends.`
          : `No: ${asymptote(a)} on the right, but ${asymptote(b)} on the left. Two asymptotes.`
        : `No. ${a.kind === 'number' ? `On the right it lies down on ${asymptote(a)}` : `On the left it lies down on ${asymptote(b)}`}, but the other end has no flat line.`
    },
    solve: (s) => ({ way: -s.way }),
  },
  {
    when: (s) => {
      const t = termsOf(s)
      return !whole(t) && [t.top, t.bottom].every((list) => !list || max(...shares(list, s.way * 1000)) > 0.9)
    },
    says: (s) =>
      `Turn on Terms and go to x = ${place(s.way * 1000)}. Which term is almost all of ${splits(s)[0][0]}?`,
    done: (s) =>
      s.lane === 'terms' &&
      look(s).x >= 1000 &&
      splits(s)
        .map(([name, list]) => {
          const p = shares(list, s.way * 1000)
          return `${list[p.indexOf(max(...p))].label} makes up ${percent(max(...p), true)} of ${name}`
        })
        .join(', and ') + '. The other terms turn to dust, so only the leading terms count.',
    solve: () => ({ lane: 'terms', far: 1000 }),
  },
  {
    says: (s) => `Turn on Race and go to x = ${place(s.way * 100)}. Who is in front?`,
    done: (s) => {
      if (s.lane !== 'race' || look(s).x < 100) return false
      const list = race(look(s).x, digitsAt(s, s.way * look(s).x), s.way).toSorted(
          (a, b) => b.digits - a.digits,
        ),
        [one, two, three] = list.map(
          ({ name, digits }, i) =>
            `${name === 'f' ? (i ? 'your f' : 'Your f') : name} ${i ? '' : 'is '}about ${power(digits)}`,
        ),
        first = race(10, null, s.way)[0].name
      return `${one}, then ${two}, and ${three}. At x = ${place(s.way * 10)}, x¹⁰ was in front. A power of x never keeps up with ${first}.`
    },
    solve: () => ({ lane: 'race', far: 100 }),
  },
  {
    when: (s) => crossing(s) !== null,
    says: (s) => {
      const way = sign(crossing(s)),
        { value } = farOf(s, way)
      return `This curve crosses its own line y = ${small(value)} once. At which x?`
    },
    done: (s) => {
      const x = crossing(s)
      return (
        s.way === sign(x) &&
        abs(look(s).x - abs(x)) <= max(0.3, 0.03 * abs(x)) &&
        `At x = ${small(x)} the curve crosses its asymptote. That is fine: only the far end counts.`
      )
    },
    solve: (s) => ({ way: sign(crossing(s)), far: +abs(crossing(s)).toPrecision(3) }),
  },
  {
    says: () => 'Type a function whose curve lies down on y = 5.',
    done: (s) => {
      const { kind, value } = farOf(s)
      return (
        kind === 'number' &&
        abs(value - 5) < 1e-9 &&
        `Yes: its heights come as close to 5 as you like, so y = 5 is its asymptote.`
      )
    },
    solve: () => ({ text: '5x/(x + 1)', own: true }),
  },
]
