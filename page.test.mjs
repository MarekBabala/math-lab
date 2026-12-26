// The page is up to date, and the lists that a new lesson has to be in fit together.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { pageFingerprint } from './sources.mjs'
import { read, compile } from './functions.mjs'

const file = (name) => readFileSync(name, 'utf8')
const found = (text, pattern) => [...text.matchAll(pattern)].map((match) => match[1])

test('the page was built from the current files', () => {
  assert.ok(file('index.html').includes(pageFingerprint()), 'Run npm run build')
})
test('the icons that the page asks for are there', () => {
  const links = found(file('index.html'), /<link rel="(?:icon|apple-touch-icon)" href="([^"]+)"/g)
  assert.deepEqual(links, ['favicon.ico', 'apple-touch-icon.png'])
  for (const name of links) assert.ok(readFileSync(name).length > 500, name)
})
test('every lesson is in the menu, and has an icon and a Python example', () => {
  const page = file('Workshop.astro'),
    [, modules] = file('app.js').match(/^const modules = \{\n(.*?)^\}$/ms),
    [, shapes] = file('Icon.astro').match(/const shapes = \{(.*?)\n\}/s),
    [, copies] = page.match(/<template id="icons">\{\[(.*?)\]/)
  const list = (name) => found(page.match(new RegExp(`^const ${name} = (.*)$`, 'm'))[1], /\['(\w+)'/g)
  const lessons = found(modules, /^ {2}(\w+): \{$/gm).filter((id) => id !== 'python'),
    icons = found(shapes, /(\w+):'/g)
  assert.equal(new Set(icons).size, icons.length, 'two shapes in Icon.astro have the same name')
  assert.deepEqual(list('labs').toSorted(), lessons.toSorted(), 'labs in Workshop.astro, modules in app.js')
  for (const id of lessons) assert.ok(icons.includes(id), 'no icon for ' + id)
  // A lesson can also open the example of another one.
  const examples = list('examples'),
    borrowed = [...modules.matchAll(/^ {2}(\w+): \{\n(?:(?! {2}\}).*\n)*? {4}example: '(\w+)'/gm)]
  for (const id of lessons) {
    const example = borrowed.find((match) => match[1] === id)?.[2] ?? id
    assert.ok(examples.includes(example), 'no Python example for ' + id)
  }
  // Two things with one name would get the same look, and only one of them would work.
  const names = (list) => list.flatMap((name) => found(file(name), /\bid="([\w-]+)"/g)),
    fixed = names(['Workshop.astro', 'Triangles.astro', 'Instruments.astro'])
  for (const name of names([
    'lesson.js',
    'near.js',
    'circle.js',
    'sine.js',
    'sinedraw.js',
    'move.js',
    'pie.js',
    'unroll.js',
    'rolling.js',
    'blocks.js',
    'blocksdraw.js',
    'angles.js',
    'anglesdraw.js',
    'around.js',
    'inside.js',
    'insidefilm.js',
    'insidedraw.js',
    'laws.js',
    'far.js',
    'formula.js',
    'board.js',
    'calculus.js',
    'slope.js',
    'motion.js',
    'motiondraw.js',
    'motionfilm.js',
    'growth.js',
    'growthdraw.js',
    'growthfilm.js',
    'cheat.js',
    'cheatdraw.js',
    'box.js',
    'boxdraw.js',
    'chain.js',
    'chaindraw.js',
    'sums.js',
    'sofar.js',
    'calculator.js',
    'stage.js',
    'volume.js',
    'skin.js',
    'spin.js',
    'spindraw.js',
    'spinfilm.js',
    'square.js',
    'squaredraw.js',
  ]))
    assert.ok(!fixed.includes(name), name + ' is on the page already')
  // Tabs and buttons that JavaScript makes take their icons from the page.
  for (const name of found(modules, /icon: '(\w+)'/g)) assert.ok(copies.includes(`'${name}'`), 'icon ' + name)
  for (const name of found(copies, /'(\w+)'/g)) assert.ok(icons.includes(name), 'no shape for ' + name)
})
test('the guide says what step(x) is, and the functions agree with it', () => {
  assert.ok(file('Workshop.astro').includes('step(x), which is 0 before 0 and 1 from 0 on'))
  const step = compile(read('step(x)').tree)
  assert.deepEqual([-2, -1e-9, 0, 1e-9, 3].map(step), [0, 0, 1, 1, 1])
})
test('the only exclamation mark in a sentence of the page is in "You got it!"', () => {
  // The program that says hello has one, too.
  const allowed = /You got it!|Hello, Math-Lab!/g,
    found = []
  for (const { name } of readdirSync('.', { withFileTypes: true }).filter(
    (f) => f.isFile() && /\.(js|mjs|astro|py)$/.test(f.name) && !/test/.test(f.name),
  ))
    file(name)
      .split('\n')
      .forEach(
        (line, i) =>
          /[\p{L}\d)’°²]![ '"`<]/u.test(line.replace(allowed, '')) && found.push(`${name}:${i + 1}`),
      )
  assert.deepEqual(found, [])
})
