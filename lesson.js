// The parts that lessons are built from: numbers for people, controls, the frame
// around a drawing, the challenge below it and the numbered steps of a proof.
import { marks, words, openPaper, showGrid, gridShown, fillTrack } from './paper.js'

export const $ = (selector) => document.querySelector(selector)
export const fmt = (n, d = 2) =>
  Number.isFinite(n) ? (Math.abs(n) < 1e-8 ? '0' : String(+n.toFixed(d))) : '—'
// The same number with a proper minus sign, for people instead of Python.
export const show = (n, d) => fmt(n, d).replace('-', '−')
export const safe = (s) =>
  String(s).replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  )

export const icon = (name) => $('#icons').content.querySelector('[data-icon=' + name + ']').innerHTML
export const slider = (id, label, min, max, step, value, unit = '', mark) =>
  `<div class="param" ${mark === undefined ? '' : `style="--t:${words[mark]};--mark:${marks[mark]}"`}><label for="${id}">${label}</label>
  <output id="${id}-val" for="${id}" aria-live="off">${show(value)}${unit}</output>
  <input type="range" id="${id}" min="${min}" max="${max}" step="${step}" value="${value}" aria-valuetext="${show(value)}${unit}"></div>`
export const key = (label, color) => `<span class="key" style="--t:${color}">${label}</span>`
export const layer = (id, label, color, on) =>
  `<label class="tool layer" style="--t:${color}"><input id="${id}" type="checkbox" ${on ? 'checked' : ''}>${label}</label>`
export const formulaBox = (html, length, kind = '') =>
  `<div class="formula${kind && ' ' + kind}" style="--n:${length}">${html}</div>`
export const measures = (...items) =>
  `<div class="measures">${items.map(([label, value, color]) => `<div style="--n:${value.length}"><span>${label}</span><b style="color:${color}">${value}</b></div>`).join('')}</div>`
export const facts = (...rows) =>
  `<dl class="facts">${rows.map(([label, value]) => `<div><dt>${label}</dt><dd>${value}</dd></div>`).join('')}</dl>`

// Write HTML only when it changes, so that visitors can select and copy the text
// while a drawing moves.
const written = new WeakMap()
export function put(selector, html) {
  const el = $(selector)
  if (written.get(el) !== html) el.innerHTML = html
  written.set(el, html)
}

// Lay out a lesson. `tools` go above the drawing, `panel` beside it and `insight` below
// it. `tip` says what to drag, `picture` describes the drawing for people who cannot see
// it, and `actions` are buttons for the challenge.
export function shell({ panel, picture, insight, tip = '', tools = '', actions = '' }) {
  $('#content').replaceChildren($('#lesson').content.cloneNode(true))
  $('#tools').innerHTML = tools
  $('#panel').innerHTML = panel
  $('#tip').textContent = tip
  $('#insight').innerHTML = insight
  $('#ask-actions').innerHTML = actions
  $('#graph').setAttribute('aria-label', picture)
  $('#grid').setAttribute('aria-pressed', gridShown())
  $('#grid').onclick = () => {
    showGrid(!gridShown())
    $('#grid').setAttribute('aria-pressed', gridShown())
  }
  document.querySelectorAll('#panel [type=range]').forEach(fillTrack)
  openPaper($('#graph'))
}
// Lay out the open lesson again, when its panel needs other fields.
export let reopen
export const onReopen = (render) => (reopen = render)
// Other words for the same lesson, when the visitor makes something new
export function explain({ tip, picture, insight }) {
  put('#insight', insight)
  if ($('#tip').textContent !== tip) $('#tip').textContent = tip
  $('#graph').setAttribute('aria-label', picture)
}
// The challenge strip turns green as soon as the drawing answers its question.
export function ask(question, answer, label = answer ? 'You got it!' : 'Try it yourself') {
  $('#content .mission').classList.toggle('solved', !!answer)
  const say = (el, words) => el.textContent === words || (el.textContent = words)
  say($('#ask-label'), label)
  say($('#ask'), answer || question)
}

// Write the value next to its slider, where screen readers find it too.
function showValue(id, value) {
  $('#' + id + '-val').textContent = value
  $('#' + id).setAttribute('aria-valuetext', value)
}
export function setSlider(id, value, unit = '', d) {
  $('#' + id).value = value
  showValue(id, show(value, d) + unit)
  fillTrack($('#' + id))
}
export function bindSlider(id, object, prop, update, unit = '') {
  $('#' + id).addEventListener('input', (e) => {
    object[prop] = +e.target.value
    showValue(id, show(object[prop]) + unit)
    update()
  })
}
export function bindCheck(id, object, prop, update) {
  $('#' + id).onchange = (e) => {
    object[prop] = e.target.checked
    update()
  }
}

// The steps of a proof are pairs of a title and a text.
export const stepper = (steps) =>
  `<ol class="steps" aria-label="Proof steps">${steps.map(([title], i) => `<li><button data-step="${i + 1}" aria-label="Step ${i + 1}: ${title}">${i + 1}</button></li>`).join('')}</ol>
  <div class="step"><div aria-live="polite"><h2 id="step-title"></h2><p class="explanation" id="step-text"></p></div><p class="note" id="step-note"></p></div>`
export const stepButtons = () =>
  `<div class="pair"><button class="tool" id="prev">Previous</button><button class="primary" id="next"></button></div>`
export function bindSteps(s, steps, update) {
  const go = (step) => {
    s.step = step
    update()
  }
  document.querySelectorAll('[data-step]').forEach((b) => (b.onclick = () => go(+b.dataset.step)))
  $('#prev').onclick = () => go(s.step - 1)
  $('#next').onclick = () => go(Math.min(steps.length, s.step + 1))
}
export function showStep(s, steps, last) {
  put('#step-title', steps[s.step - 1][0])
  put('#step-text', steps[s.step - 1][1])
  document.querySelectorAll('[data-step]').forEach((b) => {
    const step = +b.dataset.step
    b.classList.toggle('done', step < s.step)
    if (step === s.step) b.setAttribute('aria-current', 'step')
    else b.removeAttribute('aria-current')
  })
  const end = s.step === steps.length
  $('#prev').disabled = s.step === 1
  $('#next').disabled = end && !last
  put('#next', end && last ? icon('reset') + last : 'Next step' + icon('next'))
}

// Color text, comments, keywords and numbers in Python code.
export function colorCode(code) {
  const token =
    /("(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*')|(#.*)|\b(import|as|from|def|return|for|while|in|if|elif|else|and|or|not|print|range|sum|True|False|None)\b|\b(\d+(?:\.\d+)?)\b/g
  let html = '',
    end = 0
  for (const m of code.matchAll(token)) {
    const kind = ['string', 'comment', 'word', 'number'][m.slice(1).findIndex(Boolean)]
    html += safe(code.slice(end, m.index)) + `<i class="${kind}">${safe(m[0])}</i>`
    end = m.index + m[0].length
  }
  return html + safe(code.slice(end))
}
export const showCode = (code) => put('#snippet', colorCode(code))
