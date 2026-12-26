// The lessons without a browser, for the tests: a very small page, and a pen that checks every number.
import assert from 'node:assert/strict'

let elements = new Map()
export let handles = []
let ends = []
export const frames = new Map()
let rows = [],
  tools = [],
  pictures = 0,
  clock = 0,
  resize
class Element {
  constructor(id = '') {
    this.id = id
  }
  hidden = false
  isConnected = true
  value = ''
  textContent = ''
  innerHTML = ''
  dataset = {}
  offsetHeight = 40
  style = { setProperty() {} }
  signs = new Set()
  classList = { toggle: (name, on) => this.signs[on ? 'add' : 'delete'](name) }
  setAttribute(name, value) {
    this[name] = value
  }
  append(button) {
    if (button) handles.push(button)
  }
  // The lesson gets a new page.
  replaceChildren() {
    elements.clear()
    handles = []
    rows = []
    tools = []
    ends = []
  }
  focus() {
    document.activeElement = this
  }
  select() {}
  blur() {
    document.activeElement = null
    this.onblur?.()
  }
  cloneNode() {}
  querySelector() {
    return new Element()
  }
  querySelectorAll() {
    return []
  }
  getContext() {
    return pen
  }
  get content() {
    return this
  }
  get parentElement() {
    return this
  }
  get offsetParent() {
    return this
  }
  closest() {
    return this
  }
  getBoundingClientRect() {
    return { top: 0, bottom: 40, height: 40 }
  }
  get nextElementSibling() {
    return this
  }
}
// The rows of the table in the panel. The first cell has a button.
export function table() {
  if (!rows.length)
    rows = [...$('#panel').innerHTML.matchAll(/<tr data-h="(.*?)".*?<\/tr>/g)].map(([row, h]) => {
      const button = new Element(),
        others = row.split('<td').slice(2)
      button.textContent = h
      return Object.assign(new Element(), {
        dataset: { h },
        button,
        children: [button, ...others.map(() => new Element())],
      })
    })
  return rows
}
// The buttons for the rules, above the drawing
export function rules() {
  if (!tools.length)
    tools = [...$('#tools').innerHTML.matchAll(/data-rule="(.*?)"/g)].map(([, rule]) =>
      Object.assign(new Element(), { dataset: { rule } }),
    )
  return tools
}
// The buttons that choose an end of the paper, such as x → ∞
export function ways() {
  if (!ends.length)
    ends = [...$('#tools').innerHTML.matchAll(/data-way="(-?1)"/g)].map(([, way]) =>
      Object.assign(new Element(), { dataset: { way } }),
    )
  return ends
}
export const $ = (what) => elements.get(what) ?? elements.set(what, new Element(what.slice(1))).get(what)
// What the pen has written, and every strange number that it got. `placed` also knows where, with
// which font and in which color.
export const written = [],
  placed = []
const wrong = [],
  alphas = [],
  pen = new Proxy(
    {
      globalAlpha: 1,
      measureText: (text) => ({ width: 8 * text.length }),
      createPattern: () => new DOMMatrix(),
      createLinearGradient: () => ({ addColorStop() {} }),
    },
    {
      get: (kept, name) =>
        name in kept
          ? kept[name]
          : (...list) => {
              // `save` and `restore` keep how see-through the pen is, so that a test can tell what is visible.
              if (name === 'save') alphas.push(kept.globalAlpha)
              if (name === 'restore') kept.globalAlpha = alphas.pop() ?? 1
              if (name === 'fillText') {
                written.push(list[0])
                placed.push({
                  text: list[0],
                  x: list[1],
                  y: list[2],
                  font: kept.font,
                  align: kept.textAlign,
                  alpha: kept.globalAlpha,
                  color: kept.fillStyle,
                })
              }
              if (
                list.some((n) =>
                  typeof n === 'number' ? !Number.isFinite(n) : /NaN|undef|Infin|\de[-−+]\d/.test(n),
                )
              )
                wrong.push(`${name}(${list.join(', ')})`)
            },
    },
  )
export const calm = { matches: true }
globalThis.DOMMatrix = class {
  scale() {}
  setTransform() {}
}
globalThis.devicePixelRatio = 1
globalThis.ResizeObserverEntry = class {}
globalThis.ResizeObserver = class {
  constructor(tell) {
    resize = tell
  }
  observe() {}
  disconnect() {}
}
globalThis.matchMedia = () => calm
globalThis.addEventListener = () => {}
globalThis.performance = { now: () => clock }
globalThis.requestAnimationFrame = (work) => {
  frames.set(++pictures, work)
  return pictures
}
globalThis.cancelAnimationFrame = (id) => frames.delete(id)
globalThis.document = {
  activeElement: null,
  createElement: () => new Element(),
  querySelector: $,
  querySelectorAll: (what) =>
    what === '#panel input'
      ? [...elements.values()].filter((el) => el.show || el.place || ['fx', 'gx'].includes(el.id))
      : what === '[data-h]'
        ? table()
        : what === '[data-h] button'
          ? table().map((row) => row.button)
          : what === '[data-rule]'
            ? rules()
            : what === '[data-way]'
              ? ways()
              : what === '.function > input'
                ? ['#fx', '#gx'].filter((id) => elements.has(id)).map($)
                : [],
}
// Let the time pass, picture by picture.
export function wait(ms) {
  for (const end = clock + ms; clock < end;) {
    clock += 40
    const now = [...frames.values()]
    frames.clear()
    now.forEach((work) => work(clock))
  }
}

// ── A lesson ────────────────────────────────────────────────────────────────
const paper = await import('./paper.js'),
  { onReopen } = await import('./lesson.js')
let start, parts, part
// The numbers of the open lesson
export let s
paper.onDraw(() => {
  if (!paper.W) return
  paper.measure()
  paper.clear()
  parts[part][1](s)
  paper.writeNumbers()
})
function layOut() {
  paper.closePaper()
  parts[part][0](s)
  resize([{ contentRect: { width: 800, height: 520 } }])
}
onReopen(layOut)
// Each part has the functions that open and draw it.
export const lesson = (...given) => ([start, parts] = given)
export function open(name, changes = {}) {
  part = name
  s = { ...structuredClone(start), ...changes }
  layOut()
}
// The paper gets another size, such as a phone.
export const size = (width, height) => resize([{ contentRect: { width, height } }])
// Another part with the same numbers
export function goTo(name) {
  part = name
  layOut()
}
export const choose = (value) => $('#examples').onchange({ target: { value } })
export const film = (share) => $('#progress').oninput({ target: { value: 1000 * share } })
export const solved = () => $('#ask-label').textContent === 'You got it!'
export const press = (handle, key) => handle.onkeydown({ key, preventDefault() {} })
export function type(id, text) {
  const input = $(id)
  input.focus()
  input.value = text
  input.oninput()
}
// What people read there
export const words = (what) => ($(what).innerHTML.replace(/<.*?>/g, '') || $(what).textContent).trim()
const shown = () =>
  ['#numbers', '#state', '#entry', '#lines', '#ask', '#tip', '#snippet']
    .map($)
    .concat(table().flatMap((row) => row.children))
    .map((el) => el.innerHTML + ' ' + el.textContent)
    .join(' ')
export function check(where) {
  assert.deepEqual(wrong.splice(0), [], where + ': the pen got a strange number')
  const bad = /.{0,40}(NaN|undefined|Infinity|null|\[object|\de[-−+]\d).{0,20}/.exec(shown())
  assert.ok(!bad, `${where}: ${bad?.[0]}`)
}
