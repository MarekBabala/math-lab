// New numbers for the equations lesson: small whole numbers whose answers are easy to see.
import { whole, powers, add, write, writeRow } from './equations.mjs'
import { solve } from './solve.mjs'
import { meet } from './meet.mjs'
import { say } from './shapes.mjs'

// `kind` is 1, 2 or 3 for one letter with x, x² or x³, and a name for the others.
export function invent(kind) {
  if (kind > 0) return [oneLetter(kind)]
  if (kind === 'lines') return straight(2)
  return kind === 'planes' ? straight(3) : curves(kind)
}

const pick = (low, high) => low + Math.floor(Math.random() * (high - low + 1))
function oneLetter(degree) {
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
function straight(count) {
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

// Two curves. Draw some, and keep the first ones that meet at whole numbers.
const some = (list) => list[pick(0, list.length - 1)],
  sum = (parts) => add(Object.fromEntries(Object.entries(parts).map(([name, n]) => [name, whole(n)])), {}),
  shapes = {
    line: () => sum({ y: -1, x: some([-2, -1, 0, 1, 1, 2]), '': pick(-5, 5) }),
    // The middle lies on an axis, or in the middle of the graph.
    circle: (far) => {
      const [h, k] = far
        ? some([
            [far, 0],
            [-far, 0],
            [0, far],
          ])
        : [0, 0]
      return sum({
        xx: 1,
        yy: 1,
        x: -2 * h,
        y: -2 * k,
        '': h * h + k * k - some([4, 5, 9, 10, 13, 16, 17, 20, 25, 25, 26]),
      })
    },
    parabola: () =>
      sum({ y: -1, xx: some([1, 1, 1, -1, -1, 2]), x: some([0, 0, pick(-3, 3)]), '': pick(-6, 6) }),
    ellipse: () => sum({ xx: 1, yy: some([2, 3, 4]), '': -pick(4, 52) }),
    hyperbola: () => sum({ xy: 1, '': -some([2, 3, 4, 6, 8, -4, -6]) }),
    cubic: () => sum({ y: -1, xxx: 1, x: -pick(1, 7), '': pick(-3, 3) }),
  },
  pairs = {
    parabola: [['parabola', 'line']],
    circle: [['circle', 'line']],
    circles: [['circle', 'circle']],
    mix: [
      ['circle', 'parabola'],
      ['circle', 'parabola'],
      ['ellipse', 'circle'],
      ['ellipse', 'line'],
      ['hyperbola', 'line'],
      ['cubic', 'line'],
      ['parabola', 'parabola'],
    ],
  }
function curves(kind) {
  const names = some(pairs[kind])
  for (;;) {
    const sums = names.map((name, i) => shapes[name](kind === 'circles' && i ? pick(1, 7) : 0)),
      { answers } = meet(...sums),
      friendly = (n) => n.exact?.bottom === 1n && Math.abs(n.value) < 7
    if (answers.length < 2 || !answers.every(({ x, y }) => friendly(x) && friendly(y))) continue
    const texts = sums.map((sum) => say(sum))
    if (solve(texts).steps.length < 8) return texts
  }
}
