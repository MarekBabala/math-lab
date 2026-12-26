// The examples of the Calculus lesson: functions with an interval and a point that show something,
// and two tables. The numbers in the tables are made up for this lesson. At the end, functions for
// the Limits lesson, with a place where something happens.
import { balls } from './ball.mjs'
const { PI } = Math

export const smooth = [
    { name: 'x²', text: 'x²', from: 0, to: 2, x0: 1 },
    { name: 'x² − 2', text: 'x² − 2', from: 0, to: 2, x0: 1 },
    { name: 'x³ − 3x', text: 'x³ − 3x', from: 0, to: 2, x0: 0.5 },
    { name: 'sin(x)', text: 'sin(x)', from: 0, to: PI, x0: 1 },
    { name: 'eˣ', text: 'e^x', from: 0, to: 1, x0: 0.5 },
    { name: 'ln(x)', text: 'ln(x)', from: 1, to: 4, x0: 2 },
    { name: '√x', text: '√x', from: 0, to: 1, x0: 0.5 },
    { name: '1/x', text: '1/x', from: 1, to: 3, x0: 2 },
    { name: 'e^(−x²), no formula', text: 'e^(−x²)', from: -2, to: 2, x0: 0.5 },
  ],
  sliders = [
    { name: 'a·x² + b·x + c', text: 'a·x² + b·x + c', from: 0, to: 3, x0: 1, a: -1, b: 3, c: 1 },
    { name: 'a·sin(b·x) + c', text: 'a·sin(b·x) + c', from: 0, to: PI / 2, x0: 0.5, a: 1.5, b: 2, c: 1 },
    { name: 'a·e^(−k·x)', text: 'a·e^(−k·x)', from: 0, to: 3, x0: 0.5, a: 3, k: 0.8 },
  ],
  trouble = [
    { name: 'Corner: |x|', text: '|x|', from: -2, to: 2, x0: 0 },
    { name: 'Jump', text: 'x + 2step(x − 1)', from: 0, to: 3, x0: 0.5 },
    { name: 'Hole: sin(x)/x', text: 'sin(x)/x', from: -4, to: 5, x0: 1 },
    { name: 'No end: 1/x across 0', text: '1/x', from: -1, to: 2, x0: 1 },
    { name: 'Narrow spike', text: 'e^(−10000(x − 0.25)²)', from: 0, to: 1, x0: 0.25 },
  ]

// The lesson Sphere, third tab: a curve that spins around a line. `g` is the other curve of the region (empty: the
// x-axis) and `axis` the line, y = axis. The first one opens the tab.
export const solids = [
  { name: 'Vase: y = 2 + sin(x)', text: '2 + sin(x)', from: 0, to: 5, g: '', axis: 0 },
  { name: 'Bowl: y = x²', text: 'x²', from: 0, to: 2, g: '', axis: 0 },
  { name: 'Cone: y = x', text: 'x', from: 0, to: 2, g: '', axis: 0 },
  { name: 'Ball: y = √(4 − x²)', text: '√(4 − x²)', from: -2, to: 2, g: '', axis: 0 },
  { name: 'Lemon: y = sin(x)', text: 'sin(x)', from: 0, to: PI, g: '', axis: 0 },
  { name: 'Pipe: 3, with a hole 2', text: '3', from: 0, to: 4, g: '2', axis: 0 },
  { name: 'Donut: a circle, 2 above', text: '2 + √(1 − x²)', from: -1, to: 1, g: '2 − √(1 − x²)', axis: 0 },
]

// A table has only a few measurements, at times that are not equally far apart. `names` are the
// letters of both axes, `unit` belongs to an area and `slope` to a slope, and `goal` to a question.
export const tables = {
  tank: {
    name: 'Tank',
    story: 'Water flows into a tank. r(t) says how fast.',
    names: ['t', 'r'],
    units: ['min', 'L/min'],
    unit: 'liters',
    slope: 'L/min²',
    words: ['minutes', 'liters per minute'],
    points: [
      [0, 3],
      [2, 5],
      [5, 8],
      [9, 6],
      [12, 2],
    ],
    goal: 70,
  },
  car: {
    name: 'Car',
    story: 'A car on a straight road. Below 0 it drives backwards.',
    names: ['t', 'v'],
    units: ['s', 'm/s'],
    unit: 'meters',
    slope: 'm/s²',
    words: ['seconds', 'meters per second'],
    points: [
      [0, 4],
      [3, 7],
      [7, 2],
      [10, -3],
      [14, -5],
    ],
    goal: 20,
  },
}

export const holes = [
    { name: '(x² − 1)/(x − 1)', text: '(x² − 1)/(x − 1)', x0: 1 },
    { name: 'sin(x)/x', text: 'sin(x)/x', x0: 0 },
    { name: '(1 − cos(x))/x²', text: '(1 − cos(x))/x²', x0: 0 },
    { name: '(√(x + 4) − 2)/x', text: '(√(x + 4) − 2)/x', x0: 0 },
    { name: '(eˣ − 1)/x', text: '(e^x − 1)/x', x0: 0 },
    { name: '(1 + x)^(1/x)', text: '(1 + x)^(1/x)', x0: 0 },
  ],
  breaks = [
    { name: 'Jump: x + 2step(x − 1)', text: 'x + 2step(x − 1)', x0: 1 },
    { name: 'Two sides: |x|/x', text: '|x|/x', x0: 0 },
    { name: 'No end: 1/x²', text: '1/x²', x0: 0 },
    { name: 'No end: 1/x', text: '1/x', x0: 0 },
    { name: 'Waves: sin(1/x)', text: 'sin(1/x)', x0: 0 },
  ],
  tame = [
    { name: 'x²', text: 'x²', x0: 1 },
    { name: 'Squeezed: x·sin(1/x)', text: 'x·sin(1/x)', x0: 0 },
    { name: 'One side: √x', text: '√x', x0: 0 },
    { name: 'One side: x·ln(x)', text: 'x·ln(x)', x0: 0 },
  ],
  glued = [
    { name: 'sin(a·x)/(b·x)', text: 'sin(a·x)/(b·x)', x0: 0, a: 3, b: 2 },
    { name: 'x² up to 2, then k·x', text: 'x² + (k·x − x²)·step(x − 2)', x0: 2, k: 1 },
  ]

// Two functions and a rule for them. In the second list, the rule has no answer.
export const laws = [
    { name: 'x² + (x + 1)', rule: 'sum', text: 'x²', g: 'x + 1', x0: 2 },
    { name: 'x² − 3x', rule: 'difference', text: 'x²', g: '3x', x0: 1 },
    { name: '3 · x²', rule: 'times', text: 'x²', k: 3, x0: 2 },
    { name: 'x · (x + 1)', rule: 'product', text: 'x', g: 'x + 1', x0: 2 },
    { name: '3x ÷ (x + 1)', rule: 'quotient', text: '3x', g: 'x + 1', x0: 2 },
    { name: '(x + 1)²', rule: 'power', text: 'x + 1', power: 2, x0: 2 },
    {
      name: 'With a hole: (x² − 1)/(x − 1) + x²',
      rule: 'sum',
      text: '(x² − 1)/(x − 1)',
      g: 'x²',
      x0: 1,
    },
  ],
  lawless = [
    { name: '0 ÷ 0: 3x ÷ x', rule: 'quotient', text: '3x', g: 'x', x0: 0 },
    { name: '0 ÷ 0: x² ÷ x', rule: 'quotient', text: 'x²', g: 'x', x0: 0 },
    { name: '0 ÷ 0: x ÷ x²', rule: 'quotient', text: 'x', g: 'x²', x0: 0 },
    { name: '0 ÷ 0: (x² − 1) ÷ (x − 1)', rule: 'quotient', text: 'x² − 1', g: 'x − 1', x0: 1 },
    { name: '0 ÷ 0: sin(x) ÷ x', rule: 'quotient', text: 'sin(x)', g: 'x', x0: 0 },
    { name: '5 ÷ 0: (x + 5) ÷ x', rule: 'quotient', text: 'x + 5', g: 'x', x0: 0 },
    { name: 'Jump: |x|/x + x', rule: 'sum', text: '|x|/x', g: 'x', x0: 0 },
    { name: 'Without limits: 1/x + (−1/x)', rule: 'sum', text: '1/x', g: '−1/x', x0: 0 },
  ]

// To Infinity and Beyond: x walks away without end. Every example has a different story at
// the far end of the paper.
export const lies = [
    { name: '(3x² + 2x + 1)/(x² − 5)', text: '(3x² + 2x + 1)/(x² − 5)' },
    { name: '(5x + 1)/(x² + 3)', text: '(5x + 1)/(x² + 3)' },
    { name: 'Two lines: x/√(x² + 1)', text: 'x/√(x² + 1)', way: 1 },
    { name: 'The other end: x/√(x² + 1)', text: 'x/√(x² + 1)', way: -1 },
    { name: 'Cancelling: √(x² + x) − x', text: '√(x² + x) − x' },
    { name: 'The number e: (1 + 1/x)ˣ', text: '(1 + 1/x)^x' },
    { name: 'A late win: x¹⁰/2ˣ', text: 'x^10/2^x' },
  ],
  grows = [
    { name: 'Slanted: x²/(x + 1)', text: 'x²/(x + 1)' },
    { name: 'Down on the left: x³/(x² + 1)', text: 'x³/(x² + 1)', way: -1 },
    { name: 'Fast: eˣ/x²', text: 'e^x/x²' },
    { name: 'Slow: ln(x)', text: 'ln(x)' },
  ],
  swings = [
    { name: 'No limit: sin(x)', text: 'sin(x)' },
    { name: 'Squeezed: sin(x)/x', text: 'sin(x)/x' },
  ],
  tuned = [
    { name: '(a·x² + x)/(b·x² + 1)', text: '(a·x² + x)/(b·x² + 1)', a: 3, b: 2 },
    { name: 'Population: a/(1 + b·e^(−k·x))', text: 'a/(1 + b·e^(−k·x))', a: 4, b: 3, k: 1 },
  ]

// Step by step: every one of them is solved on the board. The places are as people type them, and an
// example with a place far out has ∞ or −∞.
export const simpler = [
    { name: '(x² − 1)/(x − 1)', text: '(x² − 1)/(x − 1)', x0: 1, place: '1' },
    { name: '(x² + 1)/(x + 3)', text: '(x² + 1)/(x + 3)', x0: 2, place: '2' },
    { name: '(x³ − 8)/(x − 2)', text: '(x³ − 8)/(x − 2)', x0: 2, place: '2' },
    { name: '(x² − 5x + 6)/(x² − 4)', text: '(x² − 5x + 6)/(x² − 4)', x0: 2, place: '2' },
    { name: '(√(x + 4) − 2)/x', text: '(√(x + 4) − 2)/x', x0: 0, place: '0' },
    { name: '1/(x − 1) − 2/(x² − 1)', text: '1/(x − 1) − 2/(x² − 1)', x0: 1, place: '1' },
  ],
  familiar = [
    { name: 'sin(3x)/x', text: 'sin(3x)/x', x0: 0, place: '0' },
    { name: 'sin(5x)/sin(3x)', text: 'sin(5x)/sin(3x)', x0: 0, place: '0' },
    { name: '(1 − cos(x))/x', text: '(1 − cos(x))/x', x0: 0, place: '0' },
    { name: 'x·sin(1/x)', text: 'x·sin(1/x)', x0: 0, place: '0' },
    { name: '(1 + 2x)^(1/x)', text: '(1 + 2x)^(1/x)', x0: 0, place: '0' },
    { name: '(sin(x) − x)/x³', text: '(sin(x) − x)/x³', x0: 0, place: '0' },
  ],
  eachSide = [
    { name: '1/x', text: '1/x', x0: 0, place: '0' },
    { name: '|x|/x', text: '|x|/x', x0: 0, place: '0' },
    { name: '1/(x − 2)²', text: '1/(x − 2)²', x0: 2, place: '2' },
    { name: 'x + 2step(x − 1)', text: 'x + 2step(x − 1)', x0: 1, place: '1' },
  ],
  farOut = [
    { name: '(3x² + 2x)/(5x² − 1)', text: '(3x² + 2x)/(5x² − 1)', place: '∞' },
    { name: '√(x² + x) − x', text: '√(x² + x) − x', place: '∞' },
    { name: '√(x² + 1)/x', text: '√(x² + 1)/x', place: '−∞' },
    { name: 'ln(x)/x', text: 'ln(x)/x', place: '∞' },
  ]

// The lesson Sphere. A ball is a radius, and a real ball has a unit as well. `ball` names the real one (its
// sources are in ball.mjs), and is empty for a plain radius.
export const spheres = [{ name: 'Radius 2', r: 2, ball: '' }],
  realBalls = Object.entries(balls).map(([ball, { name, r }]) => ({
    name: `${name} · ${r.toLocaleString('en-US')} ${balls[ball].unit}`,
    r,
    ball,
  }))
