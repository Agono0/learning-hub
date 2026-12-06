/**
 * Bundle one real page under apps/web/app for an audit render, with the app's own stylesheet.
 * Run from `apps/web`:
 *   node scripts/audit-render/build.mjs <route> <outDir>
 *   SITES_FIXTURE=three node scripts/audit-render/build.mjs /sites /tmp/sites-full
 * Then photograph it: node scripts/audit-render/shoot.mjs <outDir> 1280:900:en:light 1280:900:en:dark
 * Stubs, and only these: the client API modules (fixture answers through a Proxy),
 * next/navigation, and MotionSurface/MagneticPress/MotionItem (layout-neutral, no animation).
 */
import esbuild from 'esbuild'
import fs from 'node:fs'
import path from 'node:path'
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const web = process.cwd()
const route = (process.argv[2] ?? 'exports').replace(/^\/|\/$/g, '')
const out = path.resolve(process.argv[3] ?? `/tmp/audit-${route.replace(/\//g, '-')}`)
// The harness lives in the repo; generated files go to the output dir so a build never
// writes into a tracked folder.
const here = path.dirname(fileURLToPath(import.meta.url))
const gen = path.join(out, '.gen')
fs.mkdirSync(gen, { recursive: true })
fs.mkdirSync(out, { recursive: true })

const lanesDir = path.join(web, '../../packages/core/src/i18n/catalogs/lanes')
const arFiles = fs.readdirSync(lanesDir).filter((f) => f.endsWith('.ar.ts'))
fs.writeFileSync(
  path.join(gen, 'generated-ar-lanes.ts'),
  arFiles
    .map((f, i) => `import { ar as a${i} } from '${path.join(lanesDir, f).replace(/\\/g, '/')}'`)
    .join('\n') + `\nexport const arLanes = [${arFiles.map((_, i) => `a${i}`).join(',')}]\n`,
)

const entry = path.join(gen, 'entry.tsx')
fs.writeFileSync(
  entry,
  `import React from 'react'
import { createRoot } from 'react-dom/client'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { registerCatalog } from '@learning-hub/core/i18n'
import { ar } from '@learning-hub/core/i18n/catalogs/ar'
import { writeStoredSetting } from '@/lib/settings-store'
import { AppearanceApplier } from '@/components/AppearanceApplier'
import { AmbientAura } from '@/components/ui/card-aura'
// @ts-expect-error generated
import { arLanes } from './generated-ar-lanes'
import Page from '${path.join(web, 'app', route, 'page')}'

const q = new URLSearchParams(location.search)
const lang = q.get('lang') === 'ar' ? 'ar' : 'en'
const theme = q.get('theme') === 'light' ? 'light' : 'dark'
registerCatalog('ar', Object.assign({}, ar, ...arLanes))
writeStoredSetting('language.locale', lang)
document.documentElement.lang = lang
document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr'
document.documentElement.dataset.theme = 'atelier'
document.documentElement.classList.toggle('dark', theme === 'dark')

createRoot(document.getElementById('root')!).render(
  <QueryClientProvider client={new QueryClient()}>
    <AppearanceApplier />
    <AmbientAura />
    <main className="mx-auto w-full max-w-3xl px-4 py-4">
      <Page />
    </main>
  </QueryClientProvider>,
)
`,
)

const plugin = {
  name: 'swap',
  setup(b) {
    b.onResolve({ filter: /^(node:|better-sqlite3|ts-fsrs(\/|$)|@tauri-apps\/)/ }, (a) => ({
      path: a.path,
      namespace: 'empty',
    }))
    b.onLoad({ filter: /.*/, namespace: 'empty' }, () => ({
      contents: 'module.exports = new Proxy({}, { get: () => function () {} })',
      loader: 'js',
    }))
    b.onResolve({ filter: /^next\/link$/ }, () => ({ path: path.join(here, 'shim-next-link.tsx') }))
    b.onResolve({ filter: /^next\/image$/ }, () => ({
      path: path.join(here, 'shim-next-link.tsx'),
    }))
    b.onResolve({ filter: /^next\/navigation$/ }, () => ({
      path: path.join(here, 'shim-next-nav.ts'),
    }))
    b.onResolve({ filter: /^@\/lib\/[\w-]+-api$/ }, () => ({
      path: path.join(here, 'shim-api.ts'),
    }))
    b.onResolve({ filter: /^@\/lib\/transport$/ }, () => ({
      path: path.join(here, 'shim-transport.ts'),
    }))
    // Relative imports of the transport (e.g. '@/lib/active-workspace' doing './transport') must
    // also hit the stub, or the real module is bundled and every page photographs a failed read.
    b.onResolve({ filter: /^\.\.?\/transport$/ }, (a) =>
      a.importer.includes('/src/lib/') ? { path: path.join(here, 'shim-transport.ts') } : null,
    )
    b.onResolve({ filter: /^@\// }, (a) =>
      b.resolve(path.join(web, 'src', a.path.slice(2)), { resolveDir: web, kind: a.kind }),
    )
    b.onResolve({ filter: /^@learning-hub\/core(\/|$)/ }, (a) => {
      // The package's export map has "./src/*" -> "./src/*.ts", so a page may import
      // '@learning-hub/core/src/streaks'. `base` already ends in src, so that prefix is dropped
      // here rather than looked for a second time (which resolved to src/src/streaks).
      const rest = a.path
        .replace('@learning-hub/core', '')
        .replace(/^\//, '')
        .replace(/^src\//, '')
      const base = path.join(web, '../../packages/core/src', rest || 'index')
      return b.resolve(fs.existsSync(base + '.ts') ? base + '.ts' : base, {
        resolveDir: web,
        kind: a.kind,
      })
    })
  },
}
await esbuild.build({
  entryPoints: [entry],
  bundle: true,
  outfile: path.join(out, 'app.js'),
  format: 'iife',
  platform: 'browser',
  jsx: 'automatic',
  loader: { '.ts': 'ts', '.tsx': 'tsx' },
  define: {
    'process.env.NODE_ENV': '"development"',
    'process.env': '{}',
    // Which fixture shape a page gets, e.g. SITES_FIXTURE=three for a list with rows.
    __SITES_FIXTURE__: JSON.stringify(process.env.SITES_FIXTURE ?? 'empty'),
  },
  plugins: [plugin],
  nodePaths: [path.join(web, 'node_modules'), '/home/sandbox/rdeps/node_modules'],
  logLevel: 'warning',
})
execFileSync(
  'node',
  [
    path.join(here, 'build-css.mjs'),
    path.join(out, 'app.css'),
    here,
    path.join(web, 'app', route),
    path.join(web, 'src/components'),
  ],
  { stdio: 'inherit' },
)
fs.writeFileSync(
  path.join(out, 'index.html'),
  `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="app.css"></head><body><div id="root"></div><script src="app.js"></script></body></html>`,
)
console.log('built', out)
