import { test } from 'node:test'
import assert from 'node:assert/strict'
import { read, compile, settle, derive, careful } from './functions.mjs'
import { side, farOut, limitAt, reach } from './limits.mjs'

const tree = (text) => settle(read(text).tree, {}),
  value = (text) => compile(tree(text))(0),
  real = Number.isFinite,
  lines = (table) =>
    table
      .trim()
      .split('\n')
      .map((line) => line.split('|').map((word) => word.trim()))
// `wanted` is a number such as 1/6, or what the heights do instead of settling.
function check(found, wanted, words) {
  if (['up', 'down', 'wiggles', 'none'].includes(wanted)) return assert.equal(found.kind, wanted, words)
  assert.equal(found.kind, 'number', words)
  const right = value(wanted)
  assert.ok(
    Math.abs(found.value - right) <= 1e-9 * (1 + Math.abs(right)),
    `${words}: ${found.value}, ${wanted}`,
  )
}

// SymPy found all of these limits. Two of them were wrong and are corrected here: 2^(1/x), and the
// fraction with e^(1/x). A line has the function, the place, and the limit, or both one-sided ones.
// Poles can lie between the samples, as close to 0 as you like: x·tan(1/x) has no limit, but x·sin(1/x)/sin(1/x),
// which is 0 at the same places, has one. x^(1/x²) is not defined to the left of 0, where a computer only
// thinks so, because every number of it is whole.
const places = `
sin(x)/x | 0 | 1
(x^2-1)/(x-1) | 1 | 2
abs(x)/x | 0 | -1 | 1
1/x | 0 | down | up
1/x^2 | 0 | up
-1/x^2 | 0 | down
sin(1/x) | 0 | wiggles
x·sin(1/x) | 0 | 0
(1-cos(x))/x^2 | 0 | 1/2
(1-cos(x))/x | 0 | 0
(e^x-1)/x | 0 | 1
x+2·step(x-1) | 1 | 1 | 3
x^2 | 2 | 4
(sqrt(x+4)-2)/x | 0 | 1/4
ln(x) | 0 | none | down
sqrt(x) | 0 | none | 0
tan(x) | pi/2 | up | down
sin(3·x)/sin(2·x) | 0 | 3/2
sin(5·x)/x | 0 | 5
tan(x)/x | 0 | 1
(x^3-8)/(x-2) | 2 | 12
(x^2-4)/(x-2) | 2 | 4
x·ln(x) | 0 | none | 0
(1+x)^(1/x) | 0 | e
(1+2·x)^(1/x) | 0 | e^2
abs(x) | 0 | 0
1/(x-2)^2 | 2 | up
1/(x-2) | 2 | down | up
e^(1/x) | 0 | 0 | up
e^(-1/x^2) | 0 | 0
atan(1/x) | 0 | -pi/2 | pi/2
1/(1+e^(1/x)) | 0 | 1 | 0
e^(-10000·(x-1/4)^2) | 1/4 | 1
1/x | 3 | 1/3
ln(x-1) | 1 | none | down
x^x | 0 | none | 1
(x^2-1)/(x-1) | 3 | 4
sin(x)/x | 1/2 | 2·sin(1/2)
(sin(x)-x)/x^3 | 0 | -1/6
(x^2-5·x+6)/(x-3) | 3 | 1
(x^3-1)/(x^2-1) | 1 | 3/2
(x^4-16)/(x-2) | 2 | 32
(x-4)/(sqrt(x)-2) | 4 | 4
(sqrt(1+x)-1)/x | 0 | 1/2
(sqrt(1+x)-sqrt(1-x))/x | 0 | 1
(1/(2+x)-1/2)/x | 0 | -1/4
abs(x-2)/(x-2) | 2 | -1 | 1
(x^2-4)/abs(x-2) | 2 | -4 | 4
1/x^3 | 0 | down | up
(x+1)/(x-1)^2 | 1 | up
ln(1+x)/x | 0 | 1
ln(x)/(x-1) | 1 | 1
(e^x-1-x)/x^2 | 0 | 1/2
(2^x-1)/x | 0 | ln(2)
sin(x)^2/x^2 | 0 | 1
sin(x)/x^2 | 0 | down | up
x/sin(x) | 0 | 1
x·csc(x) | 0 | 1
cos(x)/(x-pi/2) | pi/2 | -1
(1-sin(x))/(x-pi/2)^2 | pi/2 | 1/2
sec(x) | pi/2 | up | down
(tan(x)-x)/x^3 | 0 | 1/3
(tan(x)-sin(x))/x^3 | 0 | 1/2
asin(x)/x | 0 | 1
sqrt(x)·sin(1/x) | 0 | none | 0
x·cos(1/x)+1 | 0 | 1
cbrt(x) | 0 | 0
(cbrt(x)-2)/(x-8) | 8 | 1/12
sqrt(4-x^2) | 2 | 0 | none
sqrt(4-x^2) | -2 | none | 0
sqrt(x-2) | 2 | none | 0
1/sqrt(x) | 0 | none | up
ln(abs(x)) | 0 | down
x^2·ln(x) | 0 | none | 0
sin(x)^x | 0 | none | 1
(cos(x))^(1/x^2) | 0 | e^(-1/2)
(e^x-e^(-x))/x | 0 | 2
(e^x-e^(-x)-2·x)/(x-sin(x)) | 0 | 2
1/x-1/sin(x) | 0 | 0
1/ln(1+x)-1/x | 0 | 1/2
1/x-1/abs(x) | 0 | down | 0
1/x^2-1/sin(x)^2 | 0 | -1/3
(x^2-4·x+4)/(x-2) | 2 | 0
(x+3)/(x^2-9) | -3 | -1/6
(x+3)/(x^2-9) | 3 | down | up
step(x) | 0 | 0 | 1
step(x)+step(-x) | 0 | 1
step(x-1)·x^2+(1-step(x-1))·(2-x) | 1 | 1
abs(x-1) | 1 | 0
abs(x^2-1)/(x-1) | 1 | -2 | 2
e^x | 1 | e
sin(x) | pi/6 | 1/2
sin(x)/abs(x) | 0 | -1 | 1
sin(x)/sqrt(x) | 0 | none | 0
(cos(x)-1+x^2/2)/x^4 | 0 | 1/24
(x^2-1000^2)/(x-1000) | 1000 | 2000
(x^2-10000)/(x-100) | 100 | 200
1/(10^6·x) | 0 | down | up
x+1/(10^6·x) | 0 | down | up
sin(1000·x)/x | 0 | 1000
e^(-1/x) | 0 | up | 0
x·e^(1/x) | 0 | 0 | up
e^(-1/x)/x | 0 | down | 0
(x^10-1)/(x-1) | 1 | 10
(x^9+x-2)/(x-1) | 1 | 10
(1-cos(x))/x^4 | 0 | up
x+10^(-9)/x | 0 | down | up
(sqrt(1+x)-1-x/2)/x^2 | 0 | -1/8
(e^x-1-x-x^2/2)/x^3 | 0 | 1/6
1000+ln(x-1) | 1 | none | down
ln(-ln(x)) | 0 | none | up
5-x^(1/5) | 0 | 5
1/(x-3)+1/(3-x) | 3 | 0
(x-pi)/tan(x) | pi | 1
(1+cos(x))/(x-pi)^2 | pi | 1/2
(sin(x)-1/2)/(x-pi/6) | pi/6 | sqrt(3)/2
(x^2-2)/(x-sqrt(2)) | sqrt(2) | 2·sqrt(2)
(x-1/10)/(x^2-1/100) | 1/10 | 5
(ln(x)-1)/(x-e) | e | e^(-1)
1/(x·(x+1))-1/x | 0 | -1
(x+5)/(x^2-25) | -5 | -1/10
(x+5)/(x^2-25) | 5 | down | up
(x-1)^2/(x-1) | 1 | 0
sin(x^2-1)/(x-1) | 1 | 2
(sqrt(x^2+1)-1)/x^2 | 0 | 1/2
(2-sqrt(x+2))/(4-x^2) | 2 | 1/16
sin(ln(x)) | 0 | none | wiggles
cos(ln(abs(x))) | 0 | wiggles
(2^(1/x)-1)/(2^(1/x)+1) | 0 | -1 | 1
e^(1/(x-1)) | 1 | 0 | up
x^(1/(1-x)) | 1 | e^(-1)
(2-x)^(1/(1-x)) | 1 | e
abs(x)^x | 0 | 1
x^2·e^(1/x^2) | 0 | up
e^(-1/x^2)/x^3 | 0 | 0
(cos(x)-cos(2·x))/x^2 | 0 | 3/2
ln(cos(x))/x^2 | 0 | -1/2
(asin(x)-x)/x^3 | 0 | 1/6
(e^(x^2)-cos(x))/x^2 | 0 | 3/2
(x·cos(x)-sin(x))/x^3 | 0 | -1/3
(1-x)·tan(pi·x/2) | 1 | 2/pi
(10^x-1)/x | 0 | ln(10)
(x^(1/3)-1)/(x-1) | 1 | 1/3
(abs(1+x)-abs(1-x))/x | 0 | 2
step(x)/x | 0 | 0 | up
x·step(x) | 0 | 0
(x+abs(x))/x | 0 | 0 | 2
(x^2-2·x-8)/(x^2-16) | 4 | 3/4
(x^2+4·x+4)/(x^2-4) | -2 | 0
(x^2-2·x)/(x^2-4) | 2 | 1/2
(sqrt(2·x+1)-3)/(x-4) | 4 | 1/3
x/(sqrt(x+1)-1) | 0 | 2
(sin(x)-x·cos(x))/x^3 | 0 | 1/3
(1-cos(x))/sin(x) | 0 | 0
ln(1+3·x)/sin(x) | 0 | 3
(x·ln(x)-x+1)/(x-1)^2 | 1 | 1/2
(x^x-1)/x | 0 | none | down
(1+sin(x))^(1/x) | 0 | e
(1+x/2)^(3/x) | 0 | e^(3/2)
(x-3)/abs(x-3)+x | 3 | 2 | 4
(x+1)/(x^2-2·x+1) | 1 | up
1/x-1/x^2 | 0 | down
1/x+1/sin(x) | 0 | down | up
1/x-1/(e^x-1) | 0 | 1/2
1/ln(x)-1/(x-1) | 1 | 1/2
1/cos(x) | pi/2 | up | down
(pi/2-x)·tan(x) | pi/2 | 1
sin(pi·x)/(x-1) | 1 | -pi
sin(pi·x)/sin(2·pi·x) | 1 | -1/2
cos(pi·x/2)/(1-x) | 1 | pi/2
sin(1/(x-1)) | 1 | wiggles
x^2·sin(1/x^2) | 0 | 0
step(x)·sin(1/x) | 0 | 0 | wiggles
x·atan(1/x) | 0 | 0
2^(1/x) | 0 | 0 | up
(2+e^(1/x))/(1+e^(1/x)) | 0 | 2 | 1
x^2·ln(abs(x)) | 0 | 0
ln(x)·sin(x) | 0 | none | 0
sqrt(9-x^2) | 3 | 0 | none
sqrt(x^2+x^4)/x | 0 | -1 | 1
x^(2/3) | 0 | 0
x^(4/3)/x | 0 | 0
(x^(2/3)-1)/(x^(1/3)-1) | 1 | 2
x^2+step(x) | 0 | 0 | 1
step(x-1)·(x-1) | 1 | 0
step(x)-step(x-1) | 1 | 1 | 0
(abs(x-1)-abs(x+1))/x | 0 | -2
1000·x+3 | 2 | 2003
1/(x^2+0.0001) | 0 | 10000
0.001/x | 0 | down | up
acos(x)/sqrt(1-x) | 1 | sqrt(2) | none
(asin(x)-pi/2)/sqrt(1-x) | 1 | -sqrt(2) | none
(sin(x)-sin(2))/(x-2) | 2 | cos(2)
(e^x-e^2)/(x-2) | 2 | e^2
(cos(x)-1/2)/(x-pi/3) | pi/3 | -sqrt(3)/2
(tan(x)-1)/(x-pi/4) | pi/4 | 2
1/(x-1/256) | 0 | -256
1/(x-1/8)+1/(x+1/2) | 0 | -6
x+1/(1000·x-1) | 0 | -1
x·tan(1/x) | 0 | wiggles
x/sin(1/x) | 0 | wiggles
x^2/sin(1/x) | 0 | wiggles
x^2·tan(1/x) | 0 | wiggles
x^3·tan(1/x^2) | 0 | wiggles
x·sin(1/x)/sin(1/x) | 0 | 0
(1-cos(x))^x | 0 | 1
x^(1/x^2) | 0 | none | 0
`
test('SymPy finds the same limits', () => {
  for (const [text, place, left, right = left] of lines(places)) {
    const x = value(place)
    check(side(tree(text), x, -1), left, `${text} at ${place}, from the left`)
    check(side(tree(text), x, 1), right, `${text} at ${place}, from the right`)
  }
})

// Far out: the function, and where it goes for x → −∞ and x → ∞. Heights can be too large for a computer
// on the way, as 2ˣ is from x = 1,024, while the height x^100/2^x is only 10⁻¹⁴ at x = 1,100.
const far = `
1/x | 0 | 0
5+1/x | 5 | 5
(3·x^2+1)/(x^2-4) | 3 | 3
(2·x+1)/(x-3) | 2 | 2
(x+1)/(x^2+1) | 0 | 0
(x^2+1)/(x+1) | down | up
(x^3-x)/(2·x^3+5) | 1/2 | 1/2
(4·x^2-3)/(2·x+1)^2 | 1 | 1
x/sqrt(x^2+1) | -1 | 1
sqrt(4·x^2+1)/x | -2 | 2
(2·x-1)/sqrt(9·x^2+4) | -2/3 | 2/3
sqrt(x^2+x)-x | up | 1/2
sqrt(x+1)-sqrt(x) | none | 0
x-sqrt(x^2-1) | down | 0
x·(sqrt(x^2+1)-x) | down | 1/2
sin(x) | wiggles | wiggles
sin(x)/x | 0 | 0
x+sin(x) | down | up
(x+sin(x))/x | 1 | 1
x·sin(1/x) | 1 | 1
x·tan(1/x) | 1 | 1
x^2·(1-cos(1/x)) | 1/2 | 1/2
e^x | 0 | up
x·e^(-x) | down | 0
x^10/e^x | up | 0
e^x/x^5 | 0 | up
(2^x+3^x)/(3^x-1) | 0 | 1
(e^x-e^(-x))/(e^x+e^(-x)) | -1 | 1
(1+1/x)^x | e | e
(1-1/x)^x | e^(-1) | e^(-1)
(1+1/x^2)^x | 1 | 1
x^(1/x) | none | 1
ln(x) | none | up
ln(x)/x | none | 0
ln(x)/sqrt(x) | none | 0
ln(x)^2/x | none | 0
ln(x^2+1)/ln(x) | none | 2
ln(2·x)-ln(x) | none | ln(2)
ln(x+1)-ln(x) | none | 0
x·ln(1+1/x) | 1 | 1
x-ln(x) | none | up
ln(ln(x)) | none | up
atan(x) | -pi/2 | pi/2
x·(pi/2-atan(x)) | down | 1
x·atan(x) | up | up
x^3-1000·x^2 | down | up
-x^2 | down | down
-2·x^3+5·x | up | down
7 | 7 | 7
abs(x)/x | -1 | 1
(x-abs(x))/x | 2 | 0
step(x) | 0 | 1
100/(1+9·e^(-x)) | 0 | 100
e^(1/x) | 1 | 1
e^(-x^2) | 0 | 0
tan(x) | wiggles | wiggles
sin(1/x) | 0 | 0
sin(x^2)/x | 0 | 0
(x^2-1)/(x-2) | down | up
(x^3+1)/(x^2+1)-x | 0 | 0
x^2/(x+1)-x | -1 | -1
sqrt(x^2+1)-sqrt(x^2-1) | 0 | 0
0.001·x^2-x | up | up
(x^10+1)/(2^x) | up | 0
(0.01·x^2+100·x)/(x^2+1) | 1/100 | 1/100
sin(x)+x/10 | down | up
1/ln(x) | none | 0
x/ln(x) | none | up
(3·x^2-x)/(2·x^2+5) | 3/2 | 3/2
(x^3+2)/(x^2-1) | down | up
(x+4)/(x^3+1) | 0 | 0
abs(x)/sqrt(x^2+1) | 1 | 1
(3·x-1)/sqrt(x^2+4·x) | -3 | 3
sqrt(x^2+4·x)-x | up | 2
x/sqrt(abs(x)) | down | up
sqrt(abs(x)+1)-sqrt(abs(x)) | 0 | 0
x^3/e^x | down | 0
e^x/x^3 | 0 | up
2^x/x^2 | 0 | up
(1+2/x)^x | e^2 | e^2
(1-3/x)^(2·x) | e^(-6) | e^(-6)
(x/(x+1))^x | e^(-1) | e^(-1)
1/(1+e^(-x)) | 0 | 1
ln(abs(x)) | up | up
x/ln(abs(x)) | down | up
atan(x)/x | 0 | 0
x·atan(1/x) | 1 | 1
sin(x)+cos(x) | wiggles | wiggles
(2+sin(x))/(3+cos(x)) | wiggles | wiggles
abs(sin(x)) | wiggles | wiggles
x^(-0.01) | none | 0
x^(-0.001) | none | 0
10+1/ln(x) | none | 10
1/ln(ln(x)) | none | 0
sin(x)/ln(x) | none | 0
e^x·sin(x) | 0 | wiggles
e^(-x)·sin(x) | wiggles | 0
cos(x)·e^(-x) | wiggles | 0
(4-e^x)·cos(3·x) | wiggles | wiggles
x·(2+sin(x)) | down | up
(x^2+1)/(x·sin(x)+2·x) | down | up
x·(1+sin(x)) | wiggles | wiggles
x^2·sin(x)^2 | wiggles | wiggles
x-ln(e^x+1) | down | 0
x^x | none | up
x^100/2^x | up | 0
x^50/2^x | up | 0
x^100·e^(-x) | up | 0
x^2·e^(-x/1000) | up | 0
e^x/x^1000 | 0 | up
(x/10^6)^x | none | up
x^1000 | up | up
(x+1)^300/e^x | up | 0
(x^100+2^x)/2^x | up | 1
4^x/(2^x)^2-1 | 0 | 0
e^(x+10)/e^x | e^10 | e^10
x^2-sqrt(x^4+x) | 0 | 0
x·sin(1/x)+1/ln(x) | none | 1
4/(1+3·e^(-5·x)) | 0 | 4
tan(x)^2 | wiggles | wiggles
exp(tan(x)) | wiggles | wiggles
1/cos(x)^2 | wiggles | wiggles
tan(x)/x | wiggles | wiggles
`
test('SymPy finds the same limits far out', () => {
  for (const [text, left, right] of lines(far)) {
    check(farOut(tree(text), -1), left, `${text} for x → −∞`)
    check(farOut(tree(text), 1), right, `${text} for x → ∞`)
  }
})

// Numbers cannot tell all of these. The page may say so, or it may be right, but it is never wrong.
test('what numbers cannot tell is not guessed', () => {
  for (const [text, kinds, right] of [
    // It climbs to 10⁴³ before it falls to 0.
    ['ln(x)^10/x^0.1', ['unsure', 'number'], 0],
    ['ln(ln(ln(x)))', ['unsure', 'up']],
    ['5-1/sqrt(ln(x))', ['unsure', 'number'], 5],
    ['sin(x)·x^(-0.001)', ['unsure', 'number'], 0],
    ['abs(cos(x))^(-1)', ['unsure', 'wiggles']],
    // Nothing is divided by 0 here, but a computer thinks so.
    ['(2/e)/(x-x)+x', ['unsure', 'none']],
    // It climbs until x = e^10000 before it falls. And x/10³⁰⁰ + 1 is 1 for a computer until x = 10³⁰⁰.
    ['ln(x)^100/x^0.01', ['unsure'], 0],
    ['ln(x)/x^(10^(-3))', ['unsure', 'number'], 0],
    ['x/10^300+1', ['unsure']],
  ]) {
    const found = farOut(tree(text), 1)
    assert.ok(kinds.includes(found.kind), `${text}: ${found.kind}`)
    if (found.kind === 'number')
      assert.ok(Math.abs(found.value - right) <= Math.max(1.5 * found.off, 1e-9), text)
  }
})

test('waves tell how low and how high they go', () => {
  const [a, b, c, d] = ['sin(x)', 'x·(1+sin(x))', 'e^x·sin(x)', '1/cos(x)'].map((text) =>
    farOut(tree(text), 1),
  )
  assert.ok(Math.abs(a.low + 1) < 1e-6 && Math.abs(a.high - 1) < 1e-6)
  assert.deepEqual([b.low, b.high], [0, Infinity])
  assert.deepEqual([c.low, c.high], [-Infinity, Infinity])
  assert.deepEqual([d.low, d.high], [-Infinity, Infinity])
  // Poles only up: the waves touch 0 and run away above.
  const e = farOut(tree('tan(x)^2'), 1)
  assert.ok(e.low >= 0 && e.low < 1e-6 && e.high === Infinity)
})

test('both sides together', () => {
  for (const [text, place, kind, limit, height] of [
    ['x²', 2, 'smooth', 4, 4],
    ['√(x)', 4, 'smooth', 2, 2],
    ['(x² − 1)/(x − 1)', 1, 'hole', 2, null],
    ['sin(x)/x', 0, 'hole', 1, null],
    ['(1 + x)^(1/x)', 0, 'hole', Math.E, null],
    ['x + step(x)·step(−x)', 0, 'apart', 0, 1],
    // A computer thinks that all of these have a height there.
    ['e^(−1/x²)', 0, 'hole', 0, null],
    ['atan(1/x)', 0, 'jump', undefined, null],
    ['(1 − x)·tan(π·x/2)', 1, 'hole', 2 / Math.PI, null],
    ['(x² − 2)/(x² − 2)', Math.SQRT2, 'hole', 1, null],
    ['abs(x)^x', 0, 'hole', 1, null],
    ['abs(x)/x', 0, 'jump', undefined, null],
    ['x + 2step(x − 1)', 1, 'jump', undefined, 3],
    ['1/x²', 0, 'up', undefined, null],
    ['−1/x²', 0, 'down', undefined, null],
    ['1/x', 0, 'split', undefined, null],
    ['e^(1/x)', 0, 'split', undefined, null],
    ['sin(1/x)', 0, 'wiggles', undefined, null],
    ['√(x)', 0, 'end', 0, 0],
    ['x·ln(x)', 0, 'end', 0, null],
    ['ln(x)', 0, 'down', undefined, null],
    ['ln(x)', -2, 'none', undefined, null],
    ['1 + √(−x²)', 0, 'none', undefined, 1],
    // A part without a height is no part of nothing: 1/x − 1/x and x/x + 1 are holes.
    ['1/x − 1/x', 0, 'hole', 0, null],
    ['1/x² − 1/x²', 0, 'hole', 0, null],
    ['1/(x − 1)² − 1/(x − 1)²', 1, 'hole', 0, null],
    ['x/x + 1', 0, 'hole', 2, null],
    ['|1/x| − |1/x|', 0, 'hole', 0, null],
    ['ln(x) − ln(x)', 0, 'end', 0, null],
    // The same formula twice is exactly 0, but two formulas for the same numbers are rounding.
    ['1/x² − (1/x)²', 0, 'unsure', undefined, null],
  ]) {
    const found = limitAt(tree(text), place)
    assert.deepEqual([found.kind, found.limit, found.value], [kind, limit, height], text)
  }
  // Very close to a pole, a curve is steep, but it is still where it is.
  for (const [text, place] of [
    ['tan(x)', 1.5707963],
    ['1/x', 1e-7],
    ['ln(x)', 1e-7],
    ['1/(x − 1)', 0.9999999],
    ['|x|^(1/50)', 0],
  ]) {
    const { kind, limit, value } = limitAt(tree(text), place)
    assert.equal(kind, 'smooth', text)
    assert.ok(Math.abs(limit - value) <= 1e-12 * Math.abs(value), text)
  }
  // At the end of a curve, x comes from one side only.
  assert.equal(limitAt(tree('√(x)'), 0).way, 1)
  assert.equal(limitAt(tree('√(4 − x²)'), 2).way, -1)
})

test('a slope is a limit', () => {
  const x = { op: 'x' },
    num = (v) => ({ op: 'num', v }),
    minus = (a, b) => ({ op: '-', a, b })
  for (const text of [
    'x²',
    'sin(x)',
    'e^x',
    '√(x + 6)',
    '1/(x² + 1)',
    'x·sin(x)',
    'atan(x)',
    'cbrt(x + 9)',
    '2^x',
  ]) {
    const curve = tree(text),
      slope = compile(derive(curve)),
      f = compile(curve)
    for (const place of [-3.7, -1, -0.3, 0, 0.1, 0.77, 2.5, Math.PI]) {
      const quotient = { op: '/', a: minus(curve, num(f(place))), b: minus(x, num(place)) },
        { kind, limit } = limitAt(quotient, place)
      assert.equal(kind, 'hole', text)
      assert.ok(Math.abs(limit - slope(place)) < 1e-9, `${text} at ${place}: ${limit}, ${slope(place)}`)
    }
  }
})

test('only a number that is known well enough gets a name', () => {
  assert.equal(limitAt(tree('x/(3x)'), 0).limit, 1 / 3)
  assert.ok(Math.abs(limitAt(tree('0.333333x/x'), 0).limit - 0.333333) < 1e-13)
  assert.equal(limitAt(tree('sin(x)/(2x)'), 0).limit, 1 / 2)
  assert.equal(farOut(tree('(1 + 1/x)^x'), 1).value, Math.E)
  assert.equal(farOut(tree('atan(x)'), 1).value, Math.PI / 2)
})

// True values with 60 digits
test('the page knows how far off a computer is', () => {
  for (const [text, x, right] of [
    ['(1 − cos(x))/x²', 1e-4, 0.49999999958333333],
    ['(1 − cos(x))/x²', 1e-7, 0.49999999999999958],
    ['(sin(x) − x)/x³', 0.001, -0.16666665833333353],
    ['(e^x − 1)/x', 1e-9, 1.0000000005],
    ['√(x² + 1) − x', 1e6, 4.99999999999875e-7],
    ['x·sin(1/x)', 1e-5, 3.5748797980191589e-7],
    ['sin(1/x²)', 1e-9, -0.34442187652696375],
    ['(1 + x)^(1/x)', 1e-6, 2.7182804693193769],
    ['ln(1 + x)/x', 1e-8, 0.99999999500000003],
    ['tan(x) − sin(x)', 0.001, 5.000001250000542e-10],
    ['e^(−1/x)', 0.01, 3.7200759760208437e-44],
  ]) {
    const [y, off] = careful(tree(text))(x, 0)
    assert.equal(y, compile(tree(text))(x), text)
    assert.ok(Math.abs(y - right) <= off + 1e-15 * Math.abs(right), `${text}: ${y} ± ${off}, ${right}`)
  }
  // 1 − cos(x) is 0 there for a computer, and the page knows that this means nothing.
  const [y, off] = careful(tree('(1 − cos(x))/x²'))(1e-9, 0)
  assert.ok(y === 0 && off > 0.5)
  // Where a function has no value, there is nothing to be wrong about. ∞ − ∞ is something else.
  assert.deepEqual(careful(tree('√(x)'))(-1, 0), [NaN, NaN])
  assert.equal(careful(tree('e^(1/x) − e^(2/x)'))(1e-5, 0)[1], Infinity)
  // What comes out of a number that is too large is no better: e^x is ∞ from x = 710 on.
  assert.equal(careful(tree('e^(−x)·sin(e^x)'))(1000, 0)[1], Infinity)
  assert.equal(careful(tree('4/(1 + 3e^(−5x))'))(-1000, 0)[1], Infinity)
  // And (−2)^v with a huge v only looks like a function, since every number of a computer is whole there.
  assert.ok(Number.isNaN(careful(tree('x^(1/x²)'))(-1e-9, 0)[0]))
})

test('the heights inside a window', () => {
  const near = (a, b) => a.forEach((n, i) => assert.ok(Math.abs(n - b[i]) < 1e-3, `${a}, ${b}`)),
    f = (text) => compile(tree(text))
  near(reach(f('x²'), 2, -1, 1), [1, 4])
  near(reach(f('x²'), 2, 1, 1), [4, 9])
  near(reach(f('sin(1/x)'), 0, 1, 0.001), [-1, 1])
  near(reach(f('abs(x)/x'), 0, -1, 1), [-1, -1])
  assert.equal(reach(f('ln(x)'), 0, -1, 1), null)
})
test('a function without any height has no limit, not even ∞', () => {
  for (const text of ['x/(x − x)', '(x − x)/(x − x)', '5/(0·x)', '√(−1 − x²)'])
    for (const place of [0, 2]) {
      assert.equal(limitAt(tree(text), place).kind, 'none', `${text} at ${place}`)
      for (const way of [-1, 1]) assert.equal(farOut(tree(text), way).kind, 'none', text)
    }
  // But a very narrow or a very late one has its limits.
  assert.equal(limitAt(tree('√(x − 0.0001)'), 0.0001).kind, 'end')
  assert.equal(farOut(tree('1/ln(x − 1000)'), 1).kind, 'number')
})
