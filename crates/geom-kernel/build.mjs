// Builds the two WebAssembly files from the same Rust source: `pkg/geom_kernel_bg.wasm` for browsers that run
// vector instructions, and `pkg/geom_kernel_plain_bg.wasm` without them, for the others (Safari before 16.4, for
// example). Both are started by the same `pkg/geom_kernel.js`, which this checks. Then it writes the fingerprint.
import { execFileSync } from 'node:child_process'
import { copyFileSync, readFileSync, writeFileSync } from 'node:fs'
import { fingerprint } from './fingerprint.mjs'

const at = (path) => new URL(path, import.meta.url)
const build = (out, env, cargo = []) =>
  execFileSync(
    'npx',
    [
      '--yes',
      'wasm-pack@0.15.2',
      'build',
      '--target',
      'web',
      '--no-pack',
      '--no-gitignore',
      '--no-typescript',
    ].concat(['--out-dir', out, ...(cargo.length ? ['--', ...cargo] : [])]),
    { cwd: at('.'), stdio: 'inherit', env: { ...process.env, ...env }, shell: process.platform === 'win32' },
  )

build('pkg', {})
// RUSTFLAGS in the environment wins over .cargo/config.toml, which is where the vector instructions are switched on.
// Its own target folder keeps cargo from building everything again every time the flags change.
build('target/plain-pkg', { RUSTFLAGS: '-C target-feature=-simd128' }, ['--target-dir', 'target/plain'])
const glue = (dir) => readFileSync(at(dir + '/geom_kernel.js'), 'utf8')
if (glue('pkg') !== glue('target/plain-pkg')) throw new Error('The two builds need different JavaScript')
copyFileSync(at('target/plain-pkg/geom_kernel_bg.wasm'), at('pkg/geom_kernel_plain_bg.wasm'))
writeFileSync(at('pkg/source.sha256'), fingerprint() + '\n')
