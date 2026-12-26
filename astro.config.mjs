import { defineConfig } from 'astro/config'
import { copyFileSync, cpSync, mkdirSync } from 'node:fs'

// The public repository serves main at its root. Keep the editable files
// together and let Astro bundle Workshop.astro into a single HTML page.
const assets = '.astro/public'
mkdirSync(assets, { recursive: true })
for (const file of [
  'python-worker.js',
  'FONT-LICENSES.txt',
  '.nojekyll',
  'favicon.ico',
  'apple-touch-icon.png',
]) {
  copyFileSync(file, assets + '/' + file)
}
export default defineConfig({
  output: 'static',
  publicDir: assets,
  build: { inlineStylesheets: 'always' },
  vite: { build: { assetsInlineLimit: 4000000 } },
  devToolbar: { enabled: false },
  integrations: [
    {
      name: 'math-lab',
      hooks: {
        'astro:config:setup': ({ injectRoute }) => {
          injectRoute({ pattern: '/', entrypoint: './Workshop.astro' })
        },
        'astro:build:done': () => {
          copyFileSync('dist/index.html', 'index.html')
          // Only the preview needs these copies. Everywhere else the files are in place.
          for (const name of ['geom_kernel_bg.wasm', 'geom_kernel_plain_bg.wasm']) {
            const rust = 'crates/geom-kernel/pkg/' + name
            cpSync(rust, 'dist/' + rust)
          }
        },
      },
    },
  ],
})
