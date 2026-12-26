// The Python programs of Equations, with one variable and a straight line, and of Algebra
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import './test-page.mjs'

const { solverStart, solverCode } = await import('./solver.js')
const output = (text) => {
  const s = structuredClone(solverStart)
  s.sets[0].texts = [text]
  const run = spawnSync('python3', ['-I', '-c', solverCode(s)], { encoding: 'utf8', timeout: 20000 })
  assert.equal(run.status, 0, run.stderr)
  return run.stdout.trim().split('\n').at(-1)
}

test('"every x fits" and "no x fits" are not both an empty list', () => {
  assert.equal(output('2x + 1 = 7'), 'x = [3]')
  // solve gives [] for both, and a student could take [] for "no answer" in the first case
  assert.equal(output('x = x'), 'x = Reals')
  assert.equal(output('2x + 1 = 2x + 1'), 'x = Reals')
  assert.equal(output('x + 1 = x + 2'), 'x = EmptySet')
})

// app.js needs a whole page, so the test takes only the function that writes the program.
test('a parabola that touches the axis has one root, also with quarters', () => {
  const app = readFileSync(new URL('./app.js', import.meta.url), 'utf8'),
    code = new Function(app.match(/^function algebraCode[\s\S]*?^}/m)[0] + '\nreturn algebraCode')(),
    roots = (a, b, c) =>
      spawnSync('python3', ['-I', '-c', code({ a, b, c })], { encoding: 'utf8', timeout: 20000 }).stdout.match(/roots: (.*)/)[1]
  assert.equal(roots(0.25, -1, 1), '{2}')
  assert.equal(roots(2, -2, 0.5), '{1/2}')
  assert.equal(roots(1, -2, -3), '{-1, 3}')
  assert.equal(roots(1, 0, 1), 'EmptySet')
  assert.equal(roots(0, 0, 0), 'Reals')
})
