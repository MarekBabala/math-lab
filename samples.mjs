// The examples of the Calculus lesson: functions with an interval and a point that show something,
// and two tables. The numbers in the tables are made up for this lesson.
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
