// Circle, third part, πr², without a browser
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { $, lesson, open, size, film, solved, words, check } from './test-page.mjs'

const { start } = await import('./pie.js'),
  { start: own, openInside, drawInside } = await import('./inside.js')
lesson({ ...start, ...own }, { inside: [openInside, drawInside] })
const show = (changes = {}) => open('inside', { own: true, ...changes })

test('every moment of the film can be drawn', () => {
  for (const changes of [4, 6, 12, 48, 96, 200].flatMap((n) => [1, 3].map((r) => ({ n, r }))))
    for (const wide of [800, 390]) {
      const where = `${JSON.stringify(changes)} ${wide}`
      show(changes)
      size(wide, 520)
      check(where)
      for (let i = 0; i <= 20; i++) {
        film(i / 20)
        check(`${where} at ${i}/20`)
      }
    }
})

test('every question can be solved, and none is solved before', () => {
  show({ own: false })
  assert.ok(!solved(), words('#ask'))
  for (let k = 0; k < 8; k++) {
    const question = words('#ask')
    $('#show-me').onclick()
    assert.ok(solved(), question)
    check(question)
    $('#another').onclick()
  }
})
