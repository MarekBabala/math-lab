// A fingerprint of the files that Astro turns into index.html. The build writes it into
// the page and `npm test` compares the two, so a forgotten build shows up.
import { createHash } from 'node:crypto'
import { readFileSync, readdirSync } from 'node:fs'

const wanted = /^\w.*\.(astro|css|js|mjs)$|^triangles\.py$|^package-lock\.json$/
export function pageFingerprint() {
  const hash = createHash('sha256')
  for (const name of readdirSync('.').sort())
    if (wanted.test(name) && !name.endsWith('.test.mjs'))
      hash.update(name + '\n' + readFileSync(name, 'utf8').replaceAll('\r\n', '\n'))
  return hash.digest('hex')
}
