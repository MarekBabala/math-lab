import program from './triangles.py?raw'
import { base, U } from './geometry.mjs'
export function proofCode(points) {
  const { left, right, k } = base(points)
  const name = (i) => 'ABC'[i]
  const tip = (v) => Number((v / U).toFixed(8))
  // SymPy converts the coordinate decimals to exact rational numbers.
  const coords = points.map(([x, y]) => 'Point(' + tip(x) + ', ' + tip(360 - y) + ')')
  return program
    .replace(/^A, B, C = .+$/m, 'A, B, C = ' + coords.join(', '))
    .replace('The longest side is first.', 'The base is ' + name(left) + name(right) + '.')
    .replace('A.distance(B)', name(left) + '.distance(' + name(right) + ')')
    .replace(
      'Line(A, B).distance(C)',
      'Line(' + name(left) + ', ' + name(right) + ').distance(' + name(k) + ')',
    )
}
