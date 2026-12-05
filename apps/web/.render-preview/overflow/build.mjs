/**
 * Bundle the two real pages (resurface, data-integrity) with the real stylesheet and the real
 * AppearanceApplier, for the 360 / large-text overflow probe. From apps/web:
 *   node .render-preview/overflow/build.mjs <outDir>
 * Stubbed, and only these: `@/ui` barrel (real Button/PageHeader/Feedback files), MotionSurface
 * (no animation), useSurfaceSync + apiGet (fixture data), reportWriteFailure.
 */
import esbuild from 'esbuild'
import fs from 'node:fs'
import path from 'node:path'
import { execFileSync } from 'node:child_process'

const web = process.cwd()
const out = path.resolve(process.argv[2] ?? '/tmp/overflow')
const here = path.join(web, '.render-preview/overflow')
fs.mkdirSync(out, { recursive: true })

const lanesDir = path.join(web, '../../packages/core/src/i18n/catalogs/lanes')
const arFiles = fs.readdirSync(lanesDir).filter((f) => f.endsWith('.ar.ts'))
fs.writeFileSync(
  path.join(here, 'generated-ar-lanes.ts'),
  arFiles.map((f, i) => `import { ar as a${i} } from '${path.join(lanesDir, f).replace(/\\/g, '/')}'`).join('\n') +
    `\nexport const arLanes = [${arFiles.map((_, i) => `a${i}`).join(',')}]\n`,
)

const swap = {
  '@/ui': 'shim-ui.ts',
  '@/motion': 'shim-motion.tsx',
  '@/lib/use-surface-sync': 'shim-surface-sync.ts',
  '@/lib/transport': 'shim-transport.ts',
  '@/lib/write-failure': 'shim-write-failure.ts',
}
const plugin = {
  name: 'swap',
  setup(b) {
    b.onResolve({ filter: /^(node:|better-sqlite3|ts-fsrs(\/|$))/ }, (a) => ({ path: a.path, namespace: 'empty' }))
    b.onLoad({ filter: /.*/, namespace: 'empty' }, () => ({ contents: 'module.exports = new Proxy({}, { get: () => function () {} })', loader: 'js' }))
    b.onResolve({ filter: /^@\// }, (a) => {
      if (swap[a.path]) return { path: path.join(here, swap[a.path]) }
      return b.resolve(path.join(web, 'src', a.path.slice(2)), { resolveDir: web, kind: a.kind })
    })
    b.onResolve({ filter: /^@learning-hub\/core(\/|$)/ }, (a) => {
      const rest = a.path.replace('@learning-hub/core', '').replace(/^\//, '')
      const base = path.join(web, '../../packages/core/src', rest || 'index')
      return b.resolve(fs.existsSync(base + '.ts') ? base + '.ts' : base, { resolveDir: web, kind: a.kind })
    })
  },
}
await esbuild.build({
  entryPoints: [path.join(here, 'entry.tsx')],
  bundle: true,
  outfile: path.join(out, 'app.js'),
  format: 'iife',
  platform: 'browser',
  jsx: 'automatic',
  loader: { '.ts': 'ts', '.tsx': 'tsx' },
  define: { 'process.env.NODE_ENV': '"development"', 'process.env': '{}' },
  plugins: [plugin],
  nodePaths: [path.join(web, 'node_modules')],
  logLevel: 'warning',
})
execFileSync('node', [path.join(web, '.render-preview/build-css.mjs'), path.join(out, 'app.css'), path.join(web, 'app/resurface'), path.join(web, 'app/diagnostics')], { stdio: 'inherit' })
fs.writeFileSync(
  path.join(out, 'index.html'),
  `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="app.css"></head><body><div id="root"></div><script src="app.js"></script></body></html>`,
)
console.log('built', out)
