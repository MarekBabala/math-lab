// Limits, step by step: the reason that is given for a product or a quotient of exponentials
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { solveText } from './steps.mjs'
import { read, compile } from './functions.mjs'

const near = (a, b, words) =>
  assert.ok(Math.abs(a - b) <= 1e-9 * (1 + Math.abs(b)), `${words}: ${a} and ${b}`)

test('quotients of exponentials are decided by their bases, not by the first one', () => {
  const says = (text, at) => solveText(text, { at }).lines.find((l) => /, and .* [<>] 1/.test(l.says))?.says
  // The reason is the number that the exponentials make together, and where it stands against 1.
  assert.match(says('2^x/3^x', '∞'), /^2\^x\/3\^x = \(2\/3\)\^x, and 2\/3 < 1: /)
  assert.match(says('3^x/2^x', '∞'), /^3\^x\/2\^x = \(3\/2\)\^x, and 3\/2 > 1, so /)
  assert.match(says('e^x/e^(2x)', '∞'), /= \(1\/e\)\^x, and 1\/e < 1: /)
  // A power next to them loses, whichever exponential came first. Far out to the left, x is the large one.
  assert.match(says('x^2*2^x/3^x', '∞'), /\(2\/3\)\^x, and 2\/3 < 1\. It beats every power of x: /)
  assert.match(
    says('x*10^(-x)*2^(3x)', '−∞'),
    /= \(5\/4\)\^\(−x\), and 5\/4 > 1\. It beats every power of x, so /,
  )
  assert.match(says('e^(x + 1)/e^(2x)', '∞'), /= e · \(1\/e\)\^x, and 1\/e < 1: /)
  // One exponential alone beats every power of x, and that is all it says.
  assert.equal(solveText('x^2/e^x', { at: '∞' }).lines[1].says, 'e^x beats every power of x: x²/e^x → 0.')
  // Every such line is an identity, compares with 1 correctly, and the limit follows it.
  let seed = 3
  const random = (n) => Math.floor(((seed = (seed * 16807) % 2147483647) / 2147483647) * n),
    parts = [
      'x',
      'x^2',
      'ln(x)',
      '2^x',
      '3^x',
      '(1/2)^x',
      'e^x',
      'e^(2x)',
      'e^(-x)',
      '5^x',
      '3^(2x)',
      'e^(x+1)',
      '(2/3)^x',
      '10^(-x)',
    ],
    f = (text) => compile(read(text.replaceAll(' · ', '*')).tree)
  let lines = 0
  for (let k = 0; k < 400; k++) {
    const top = Array.from({ length: 1 + random(2) }, () => parts[random(parts.length)]),
      bottom = Array.from({ length: random(3) }, () => parts[random(parts.length)]),
      text = top.join('*') + (bottom.length ? `/(${bottom.join('*')})` : '')
    for (const at of ['∞', '−∞']) {
      let r
      try {
        r = solveText(text, { at })
      } catch {
        continue
      }
      for (const { says } of r.lines) {
        const m = /^(.+?) = (.+?), and (.+?) ([<>]) 1/.exec(says)
        if (!m) continue
        lines++
        const [, whole, same, base, sign] = m
        for (const x of [1.3, 2.7, -1.9]) near(f(whole)(x), f(same)(x), `${text} at ${at}: ${says}`)
        assert.equal(f(base)(0) > 1, sign === '>', `${text} at ${at}: ${says}`)
        assert.equal(/∞/.test(r.limit.text), sign === '>', `${text} at ${at}: ${says}`)
      }
    }
  }
  assert.ok(lines > 20, lines + ' lines')
})
