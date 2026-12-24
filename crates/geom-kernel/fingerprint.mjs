// A fingerprint of the Rust sources. `npm run build:rust` stores it beside the
// WebAssembly and `npm test` compares the two, so a forgotten build shows up.
import { createHash } from 'node:crypto'
import { readFileSync, readdirSync, writeFileSync } from 'node:fs'

const at = (path) => new URL(path, import.meta.url)
export function fingerprint() {
  const sources = readdirSync(at('src'), { recursive: true })
    .filter((name) => name.endsWith('.rs'))
    .map((name) => 'src/' + name.replaceAll('\\', '/'))
    .sort()
  const hash = createHash('sha256')
  for (const file of ['Cargo.toml', 'Cargo.lock', 'rust-toolchain.toml', '.cargo/config.toml', ...sources])
    hash.update(file + '\n' + readFileSync(at(file), 'utf8').replaceAll('\r\n', '\n'))
  return hash.digest('hex')
}
if (import.meta.main) writeFileSync(at('pkg/source.sha256'), fingerprint() + '\n')
