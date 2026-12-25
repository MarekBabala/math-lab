import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  read,
  write,
  compile,
  derive,
  integrate,
  polynomial,
  settle,
  exactly,
  python,
  number,
  hasX,
  compose,
  moved,
  Mistake,
} from './functions.mjs'
import { heightAt } from './limits.mjs'

// Every run gets the same random numbers.
let seed = 7
Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
const pick = (list) => list[Math.floor(Math.random() * list.length)],
  values = { a: 1.5, b: -2, c: 0.5, k: 3 },
  worth = (text, x, set = values) => compile(read(text).tree, set)(x),
  near = (a, b, most, words) => assert.ok(Math.abs(a - b) <= most * (1 + Math.abs(b)), `${words}: ${a}, ${b}`)

test('what people type means what they expect', () => {
  for (const [text, x, wanted] of [
    ['x^2', 3, 9],
    ['x²', 3, 9],
    ['-x^2', 3, -9],
    ['(-x)^2', 3, 9],
    ['2x', 3, 6],
    ['2(x + 1)', 3, 8],
    ['(x + 1)(x − 1)', 3, 8],
    ['x(x+1)', 3, 12],
    ['1/2x', 3, 1.5],
    ['6/x/2', 3, 1],
    ['2^3^2', 0, 512],
    ['x^-2', 2, 0.25],
    ['2^-x', 1, 0.5],
    ['x⁻¹²', 10, 1e-12],
    ['x¹⁰', 2, 1024],
    ['sin(x)', 1, Math.sin(1)],
    ['sin x', 1, Math.sin(1)],
    ['sin 2x', 1, Math.sin(2)],
    ['sin x cos x', 1, Math.sin(1) * Math.cos(1)],
    ['sin x^2', 2, Math.sin(4)],
    ['sin^2(x)', 1, Math.sin(1) ** 2],
    ['sin²x', 1, Math.sin(1) ** 2],
    ['2sin(3x)', 1, 2 * Math.sin(3)],
    ['x sin(x)', 2, 2 * Math.sin(2)],
    ['xsin(x)', 2, 2 * Math.sin(2)],
    ['e^x', 1, Math.E],
    ['e^(-x^2)', 1, 1 / Math.E],
    ['3e^2x', 1, 3 * Math.E ** 2],
    ['xe^x', 1, Math.E],
    ['ln x', Math.E, 1],
    ['log(x)', 1000, 3],
    ['log2(x)', 8, 3],
    ['log_2 x', 8, 3],
    ['log_3(x)', 9, 2],
    ['log10(x)', 100, 2],
    ['√x', 9, 3],
    ['√(x+1)', 8, 3],
    ['√2(x + 1)', 3, 4 * Math.SQRT2],
    // An x from Word
    ['𝑥²', 3, 9],
    ['sqrt 2x', 8, 4],
    ['|x − 3|', 1, 2],
    ['2|x|', -3, 6],
    ['||x| − 1|', -3, 2],
    ['|x| |x|', -3, 9],
    ['x^(1/3)', -8, -2],
    ['x^(2/3)', -8, 4],
    ['cbrt(x)', -8, -2],
    ['πx', 1, Math.PI],
    ['2pi x', 1, 2 * Math.PI],
    ['0,5x', 4, 2],
    ['½x²', 4, 8],
    ['x·x', 4, 16],
    ['f(x) = x^2', 4, 16],
    ['y = x^2', 4, 16],
    ['v(t) = 3t^2 − 4', 2, 8],
    ['arctan(x)', 1, Math.PI / 4],
    ['a sin(bx) + c', 1, 1.5 * Math.sin(-2) + 0.5],
    ['ax^2 + bx + c', 2, 6 - 4 + 0.5],
    ['kx', 2, 6],
    ['step(x − 1)', 1, 1],
    ['step(x − 1)', 0.9, 0],
    ['7', 2, 7],
  ])
    near(worth(text, x), wanted, 1e-12, text)
  assert.deepEqual(read('c + a x').used, ['a', 'c'])
  // Where a function has no value, there is no number, and nothing breaks.
  for (const [text, x] of [
    ['sqrt(x)', -1],
    ['ln(x)', -1],
    ['x^0.5', -1],
    ['asin(x)', 2],
    ['0/x', 0],
  ])
    assert.ok(Number.isNaN(worth(text, x)), text)
})
test('mistakes get a short answer that helps', () => {
  for (const [text, words] of [
    ['', /Type a function/],
    ['   ', /Type a function/],
    ['x^2 = 3', /behind f\(x\)/],
    ['x + y', /only x/],
    ['m x', /a number that you can change/],
    ['sinn(x)', /Did you mean sin/],
    ['sqr(x)', /Did you mean sqrt/],
    ['hello', /What is hello/],
    ['x2', /type x\^2/],
    ['x 25', /Put a sign before 25/],
    ['sin', /sin\(x\)/],
    ['sin(', /missing after/],
    ['(x + 1', /still open/],
    ['|x', /still open/],
    ['x)', /too early/],
    ['2 +', /missing after \+/],
    ['*x', /missing before ·/],
    ['x + * 2', /missing after \+/],
    ['1/0', /divided by 0/],
    ['sin^-1(x)', /arcsin/],
    ['sin2(x)', /sin\(2x\) or sin\(x\)\^2/],
    ['x + 🙂', /What does 🙂/],
    ['a + b + c + k', /three letters/],
    ['x!', /What does !/],
    ['12345678x', /too long/],
    ['x+'.repeat(60) + 'x', /too long/],
    ['x²³⁴…', /What does …/],
  ])
    assert.throws(
      () => read(text),
      (e) => e instanceof Mistake && words.test(e.message) && e.message.length < 90,
      text + ' should fail with ' + words,
    )
  // Whatever comes in, the only thing that can happen is a Mistake.
  const pieces = [...'x23.()|+-*/^², =e√π', 'sin', 'ln', 'abs', 'a', 'pi', 'step', ' ']
  for (let i = 0; i < 20000; i++) {
    const text = Array.from({ length: 1 + Math.floor(Math.random() * 9) }, () => pick(pieces)).join('')
    try {
      const { tree } = read(text)
      assert.equal(typeof compile(tree)(1.3), 'number', text)
      write(tree)
      write(derive(tree))
      integrate(tree)
      python(tree)
    } catch (e) {
      assert.ok(e instanceof Mistake, text + ' → ' + e.stack)
    }
  }
})

// Random functions, up to four levels deep
const make = (deep) => {
  if (!deep || Math.random() < 0.15)
    return pick([
      'x',
      'x',
      'x',
      String(1 + Math.floor(Math.random() * 5)),
      '0.5',
      'pi',
      'e',
      'a',
      'c',
      'x^2',
      'x^3',
    ])
  const next = () => make(deep - 1)
  return pick([
    () => `(${next()} + ${next()})`,
    () => `(${next()} − ${next()})`,
    () => `(${next()})·(${next()})`,
    () => `(${next()})/(${next()})`,
    () => `(${next()})^${pick([2, 3, '(−1)', '(1/3)', '0.5'])}`,
    () => `2^(${next()})`,
    () => `−(${next()})`,
    () => `${pick(['sin', 'cos', 'tan', 'exp', 'ln', 'sqrt', 'abs', 'atan', 'cbrt', 'sec'])}(${next()})`,
  ])()
}
const places = [-2.3, -1.1, -0.4, 0.37, 0.9, 1.7, 2.6]
test('a written function can be read again and stays the same', () => {
  let checked = 0
  for (let i = 0; i < 3000; i++) {
    const text = make(3),
      { tree } = read(text.length > 80 ? 'x' : text),
      again = write(tree)
    if (again.length > 80) continue
    const [f, g] = [compile(tree, values), compile(read(again).tree, values)]
    for (const x of places) {
      const [y, z] = [f(x), g(x)]
      if (!Number.isFinite(y) || Math.abs(y) > 1e9) continue
      near(z, y, 1e-7, text + ' → ' + again)
      checked++
    }
  }
  assert.ok(checked > 8000, String(checked))
})
test('the slope formula agrees with a very small step', () => {
  let checked = 0,
    lost = 0
  for (let i = 0; i < 3000; i++) {
    const text = make(3)
    if (text.length > 80) continue
    const { tree } = read(text),
      f = compile(tree, values),
      slope = derive(tree),
      g = compile(slope, values)
    for (const x of places) {
      // Two different steps have to agree, or the place is a corner or much too steep.
      const [one, two] = [1e-4, 5e-5].map((h) => (f(x + h) - f(x - h)) / (2 * h)),
        rough = (4 * two - one) / 3
      if (![one, two].every(Number.isFinite) || Math.abs(rough) > 1e4 || Math.abs(f(x)) > 1e4) continue
      // The slope can have no value where the function has one, as for (x³ − x³)^0.5.
      if (!Number.isFinite(g(x))) {
        lost++
        continue
      }
      if (Math.abs(one - two) > 1e-5 * (1 + Math.abs(rough))) continue
      near(g(x), rough, 1e-4, `${text} at ${x}: ${write(slope)}`)
      checked++
    }
  }
  assert.ok(checked > 5000 && lost < checked / 200, checked + ', ' + lost)
})
test('the slope of an area formula is the function again', () => {
  let checked = 0
  const list = [
    ...['x^2', 'x^3 − 4x', '1/x', '1/x^2', '1/(1+x^2)', 'sin(x)', 'cos(2x + 1)', 'tan(x)', 'e^x', 'e^(−2x)'],
    ...['ln(x)', 'sqrt(x)', '1/sqrt(x)', 'sqrt(2x+1)', '|x − 1|', 'sin^2(x)', 'cos^2(3x)', 'sec^2(x)', '2^x'],
    ...['(x+1)(x−2)', '(2x−1)^5', '3/(2x+1)', 'atan(x)', 'cbrt(x)', 'a sin(bx) + c', 'ax^2 + bx + c', 'x^a'],
    ...[
      'x + 2step(x − 1)',
      '(sin(x) + x)/2',
      '4/(1+x^2)',
      'e x',
      'pi',
      '(x^2 + 1)^2',
      'exp(x/3)',
      '1/(3x−1)^2',
    ],
    ...Array.from({ length: 2000 }, () => make(2)),
  ]
  for (const [i, text] of list.entries()) {
    const { tree } = read(text),
      area = integrate(tree)
    if (i < 35) assert.ok(area, 'no area for ' + text)
    if (!area) continue
    const [f, F] = [compile(tree, values), compile(area, values)]
    for (const x of places) {
      const h = 1e-4,
        slope = (8 * (F(x + h) - F(x - h)) - F(x + 2 * h) + F(x - 2 * h)) / (12 * h)
      if (!Number.isFinite(f(x)) || !Number.isFinite(slope) || Math.abs(f(x)) > 1e4) continue
      near(slope, f(x), 1e-5, `${text}: ${write(area)} at ${x}`)
      checked++
    }
  }
  assert.ok(checked > 5000, String(checked))
  // Nobody can write these areas with the usual functions, or this page does not know how.
  for (const text of ['e^(−x^2)', 'sin(x)/x', 'x^x', 'e^x/x', 'x tan(x)', '1/ln(x)'])
    assert.equal(integrate(read(text).tree), null)
})
test('formulas look like the ones in a book', () => {
  const both = (text) => {
    const { tree } = read(text),
      area = integrate(tree)
    return [tree, derive(tree), area].map((t) => t && write(t))
  }
  for (const [text, ...wanted] of [
    ['x^2', 'x²', '2x', 'x³/3'],
    ['x^3-4x', 'x³ − 4x', '3x² − 4', 'x⁴/4 − 2x²'],
    ['(x+1)(x-2)', '(x + 1)(x − 2)', '2x − 1', 'x³/3 − x²/2 − 2x'],
    ['1/x', '1/x', '−1/x²', 'ln|x|'],
    ['1/x^2', '1/x²', '−2/x³', '−1/x'],
    ['sqrt x', '√x', '1/(2√x)', '2x^(3/2)/3'],
    ['sin 2x', 'sin(2x)', '2 cos(2x)', '−cos(2x)/2'],
    ['a sin(bx)+c', 'a sin(bx) + c', 'a·b cos(bx)', 'cx − a cos(bx)/b'],
    ['e^(-x^2)', 'e^(−x²)', '−2x·e^(−x²)', null],
    ['ln x', 'ln(x)', '1/x', 'x ln(x) − x'],
    ['ln|x|', 'ln|x|', '1/x', 'x ln|x| − x'],
    ['ax^2+bx+c', 'ax² + bx + c', '2ax + b', 'ax³/3 + bx²/2 + cx'],
    ['0.5x^2', '0.5x²', 'x', 'x³/6'],
    ['1/2x', '1/2 · x', '1/2', 'x²/4'],
    ['7', '7', '0', '7x'],
    ['x e^x', 'x·e^x', 'e^x + x·e^x', '(x − 1)e^x'],
    ['x sin(x)', 'x sin(x)', 'sin(x) + x cos(x)', 'sin(x) − x cos(x)'],
    ['(x+1)/(x^2+1)', '(x + 1)/(x² + 1)', '−(x² + 2x − 1)/(x² + 1)²', 'ln|x² + 1|/2 + arctan(x)'],
    ['1/(x^2-1)', '1/(x² − 1)', '−2x/(x² − 1)²', 'ln|x − 1|/2 − ln|x + 1|/2'],
    ['x sqrt(x^2+1)', 'x √(x² + 1)', '√(x² + 1) + x²/√(x² + 1)', '(x² + 1)^(3/2)/3'],
    ['1/sqrt(1-x^2)', '1/√(1 − x²)', 'x/(1 − x²)^(3/2)', 'arcsin(x)'],
    ['a e^(-kx)', 'a·e^(−kx)', '−a·k·e^(−kx)', '−a·e^(−kx)/k'],
    ['(x-1)^2', '(x − 1)²', '2x − 2', '(x − 1)³/3'],
    ['(2x+1)^5', '(2x + 1)⁵', '10(2x + 1)⁴', '(2x + 1)⁶/12'],
    ['(2x+1)^10', '(2x + 1)¹⁰', '20(2x + 1)⁹', '(2x + 1)¹¹/22'],
  ])
    assert.deepEqual(both(text), wanted, text)
  const set = settle(read('ax^2 + bx + c').tree, { a: 0.5, b: -2, c: 0 })
  assert.equal(write(set), '0.5x² − 2x')
  assert.equal(write(settle(read('a sin(bx) + c').tree, { a: 2, b: 1, c: -1.5 })), '2 sin(x) − 1.5')
})
test('polynomials keep exact fractions', () => {
  const list = (text) => polynomial(read(text).tree)?.map((n) => write(n))
  assert.deepEqual(list('(x + 1/3)^2'), ['1/9', '2/3', '1'])
  assert.deepEqual(list('0.5x(x − 1)'), ['0', '−0.5', '0.5'])
  for (const text of ['sin(x)', 'ax', 'x^(1/2)', '1/x', 'pi x', 'x^20'])
    assert.equal(list(text), undefined, text)
  assert.deepEqual(exactly(0.1), { ...number(1, 10), dec: true })
  assert.deepEqual(exactly(-3), number(-3))
  assert.ok(hasX(read('2 + x').tree) && !hasX(read('2 + a').tree))
})
test('a part that has no value somewhere is never folded away', () => {
  // 1/x − 1/x and x/x + 1 have no value at 0, and √x − √x has none below 0.
  for (const [text, x, gone] of [
    ['1/x − 1/x', 0, true],
    ['1/x² − 1/x²', 0, true],
    ['|1/x| − |1/x|', 0, true],
    ['0·(1/x)', 0, true],
    ['x/x + 1', 0, true],
    ['x/x + x/x', 0, true],
    ['x/x − x/x', 0, true],
    ['√x − √x', -1, true],
    ['ln(x) − ln(x)', -1, true],
    ['tan(x) − tan(x)', Math.PI / 2, true],
    ['1/(x − 1) − 1/(x − 1)', 1, true],
    ['0·ln(x)', 0, true],
    // These have a value wherever they are written, so they may be tidied.
    ['x − x', 0, false],
    ['2x − x/2', 0, false],
    ['x·x − x²', 0, false],
    ['0·x', 0, false],
    ['e^x − e^x', 0, false],
    ['sin(x) − sin(x) + 1', 1, false],
  ]) {
    const own = settle(read(text).tree, {})
    assert.equal(Number.isNaN(heightAt(own, x)), gone, `${text} at ${x}`)
    assert.equal(!['0', '1', '3x/2'].includes(write(own)), gone, `${text} stays as it is: ${write(own)}`)
  }
  // The tidy forms stay for the functions of the Calculus lesson.
  for (const [text, wanted] of [
    ['x/2 + x/2', 'x'],
    ['1/x + 3', '1/x + 3'],
    ['(x² − 1)/(x − 1)', '(x² − 1)/(x − 1)'],
  ])
    assert.equal(write(settle(read(text).tree, {})), wanted, text)
})
test('Python gets the same function', () => {
  for (const [text, wanted] of [
    ['x^2 − 3x', 'x**2 - 3*x'],
    ['1/2x', 'sp.Rational(1, 2)*x'],
    ['e^(−x²)', 'sp.exp(-x**2)'],
    ['a sin(bx) + c', 'a*sp.sin(b*x) + c'],
    ['x^(1/3)', 'sp.real_root(x, 3)'],
    ['|x| ln(x)', 'sp.Abs(x)*sp.log(x)'],
    ['log(x)', 'sp.log(x, 10)'],
    ['step(x − 1)', 'sp.Heaviside(x - 1, 1)'],
    ['−(x + 1)', '-(x + 1)'],
    ['2/(x·3)', '2/(x*3)'],
  ])
    assert.equal(python(read(text).tree), wanted, text)
})
test('a·f(b(x − c)) + d is f with its x replaced, and every point lands where the lesson says', () => {
  const list = ['x²', 'x³ − 3x', '|x|', '√x', '1/x', 'sin(x)', 'e^x', 'ln(x)', 'e^(−x²)', '(x² − 1)/(x − 1)'],
    between = (low, high) => exactly(+(low + Math.random() * (high - low)).toFixed(2)),
    spots = [-3.3, -1.7, -0.4, 0.6, 1.3, 2.9, 4.4, 7.1]
  let checked = 0
  for (const text of list) {
    const f = read(text).tree,
      F = compile(f)
    for (let i = 0; i < 200; i++) {
      const [a, b, c, d] = [between(-4, 4), between(0.05, 4), between(-6, 6), between(-6, 6)],
        [A, B, C, D] = [a, b, c, d].map((t) => t.v),
        // Every second b is negative.
        sign = i % 2 ? -1 : 1,
        tree = moved(f, a, exactly(sign * B), c, d),
        G = compile(tree),
        again = compile(read(write(tree)).tree)
      for (const x of spots) {
        const wanted = A * F(sign * B * (x - C)) + D
        if (!Number.isFinite(wanted)) continue
        near(G(x), wanted, 1e-9, `${text} at ${x}`)
        near(again(x), wanted, 1e-9, `${write(tree)} at ${x}`)
        checked++
      }
      // The point (p, f(p)) lands on (p ÷ b + c, a·f(p) + d).
      const p = spots[i % spots.length]
      if (Number.isFinite(F(p))) near(G(p / (sign * B) + C), A * F(p) + D, 1e-9, `${text}: the point at ${p}`)
    }
  }
  assert.ok(checked > 10000, 'only ' + checked + ' places')
  // Every x is replaced, also in a power and in a root, and nothing else changes.
  assert.equal(write(compose(read('x² + √x').tree, read('x − 3').tree)), '(x − 3)² + √(x − 3)')
  assert.equal(write(compose(read('2^x').tree, read('3x').tree)), '2^(3x)')
  assert.equal(write(compose(read('5').tree, read('x + 1').tree)), '5')
  // The shift stays at the end, and a number that does nothing is left out.
  const at = (text, ...numbers) => write(moved(read(text).tree, ...numbers.map((n) => exactly(n))))
  assert.equal(at('x²', -2, 0.5, 3, 1), '−2(0.5(x − 3))² + 1')
  assert.equal(at('x²', 1, 1, 0, 0), 'x²')
  assert.equal(at('|x|', 2, 1, -1, 0), '2|x + 1|')
  assert.equal(at('√x', 1, -1, 0, 0), '√(−x)')
  assert.equal(at('sin(x)', 3, 2, 0, -1), '3 sin(2x) − 1')
})
