// Bundles the S6-AO entry and its CSS into this directory (bundle.js, panel.css; both git-ignored output).
//
// The network seam is replaced by a plugin rather than a CLI alias: the app reaches it as
// `@/lib/transport` from components and as `./transport` from the fifteen modules in src/lib, and a
// CLI alias only rewrites the first form.
import fs from 'node:fs'
import path from 'node:path'
import postcss from 'postcss'
import tailwind from '@tailwindcss/postcss'
import { build } from 'esbuild'

const here = import.meta.dirname
const web = path.resolve(here, '..', '..')
const mock = path.join(here, 'transport-mock.ts')
const banner =
  'var process={env:{NODE_ENV:"development"},platform:"browser",version:"",cwd:function(){return "/"}};var global=globalThis;'

/** Sends every import of the app's transport seam to the harness mock. */
const transportMock = {
  name: 'transport-mock',
  setup(b) {
    b.onResolve({ filter: /(^|\/)transport$/ }, (args) => {
      if (args.path === '@/lib/transport') return { path: mock }
      const fromLib = /(^|\/)src\/lib$/.test(args.resolveDir)
      if (fromLib && /^\.{1,2}\/transport$/.test(args.path)) return { path: mock }
      return undefined
    })
  },
}

await build({
  entryPoints: [path.join(here, 'entry.tsx')],
  outfile: path.join(here, 'bundle.js'),
  bundle: true,
  tsconfig: path.join(web, 'render-preview/tsconfig.json'),
  jsx: 'automatic',
  format: 'iife',
  define: { 'process.env.NODE_ENV': '"development"' },
  banner: { js: banner },
  alias: {
    'next/link': path.join(web, 'render-preview/stub-link.tsx'),
    'next/navigation': path.join(web, 'render-preview/sweep/stub-next.tsx'),
    'next/image': path.join(web, 'render-preview/sweep/stub-next.tsx'),
    'server-only': path.join(web, 'render-preview/sweep/stub-empty.ts'),
  },
  external: ['node:*', 'fs', 'path', 'url', 'better-sqlite3'],
  loader: { '.svg': 'dataurl' },
  logLevel: 'error',
  plugins: [transportMock],
  absWorkingDir: web,
})

const from = path.join(web, 'app/globals.css')
const source = fs.readFileSync(from, 'utf8').replace(/@import\s+['"]katex[^'"]*['"];?/g, '')
const sources = [path.join(web, 'app'), path.join(web, 'src')]
  .map((p) => `@source ${JSON.stringify(p)};`)
  .join('\n')
const css = await postcss([tailwind()]).process(`${source}\n${sources}\n`, { from })
fs.writeFileSync(path.join(here, 'panel.css'), css.css)
console.log('built')
