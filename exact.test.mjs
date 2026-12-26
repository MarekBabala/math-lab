// Point, second part: the words of the lesson, without a browser
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { lesson, open, words } from './test-page.mjs'

const { openExact, drawExact } = await import('./exact.js')
lesson(
  { part: 0, point: 'third', depth: 3, dot: null, t: 0, reach: 0.8, slant: [0.82, 0.66] },
  { exact: [openExact, drawExact] },
)

test('the insight does not say that two circles cross at one place, as the compass way shows', () => {
  open('exact')
  const text = words('#insight')
  assert.ok(text.includes('every place where two of them cross is exact'), text)
  assert.ok(!text.includes('cross at one exact place'))
})
