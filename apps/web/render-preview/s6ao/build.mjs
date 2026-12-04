// Bundles the S6-AO entry and its CSS into this directory (bundle.js, panel.css; both ignored output).
import fs from 'node:fs'
import path from 'node:path'
import { execFileSync } from 'node:child_process'
import postcss from 'postcss'
import tailwind from '@tailwindcss/postcss'

const here = import.meta.dirname
const web = path.resolve(here, '..', '..')
const banner =
  'var process={env:{NODE_ENV:"development"},platform:"browser",version:"",cwd:function(){return "/"}};var global=globalThis;'
execFileSync(
  path.join(web, '..', '..', 'node_modules', '.bin', 'esbuild'),
  [
    path.join(here, 'entry.tsx'),
    '--bundle',
    `--outfile=${path.join(here, 'bundle.js')}`,
    '--tsconfig=render-preview/tsconfig.json',
    '--jsx=automatic',
    '--format=iife',
    '--define:process.env.NODE_ENV="development"',
    `--banner:js=${banner}`,
    '--alias:next/link=./render-preview/stub-link.tsx',
    '--alias:next/navigation=./render-preview/sweep/stub-next.tsx',
    '--alias:next/image=./render-preview/sweep/stub-next.tsx',
    '--alias:server-only=./render-preview/sweep/stub-empty.ts',
    '--alias:@/lib/transport=./render-preview/s6ao/transport-mock.ts',
    '--alias:@/lib/blocks-api=./render-preview/s6ao/stub-blocks-api.ts',
    '--alias:@/lib/pages-api=./render-preview/s6ao/stub-pages-api.ts',
    '--external:node:*',
    '--external:fs',
    '--external:path',
    '--external:url',
    '--external:better-sqlite3',
    '--loader:.svg=dataurl',
    '--log-level=error',
  ],
  { cwd: web, stdio: 'inherit' },
)
const from = path.join(web, 'app/globals.css')
const source = fs.readFileSync(from, 'utf8').replace(/@import\s+['"]katex[^'"]*['"];?/g, '')
const sources = [path.join(web, 'app'), path.join(web, 'src'), here]
  .map((p) => `@source ${JSON.stringify(p)};`)
  .join('\n')
const css = await postcss([tailwind()]).process(`${source}\n${sources}\n`, { from })
// KaTeX ships its own stylesheet and the app imports it from globals.css, which this chain strips
// (no postcss-import). Without it the MathML fallback and the HTML both draw, so every equation
// shows twice in the harness and only in the harness.
// The stylesheet points at fonts/ beside itself; copy them so the harness page resolves them the
// way the app does (and so they are never committed).
const fontsFrom = path.join(web, '..', '..', 'node_modules', 'katex', 'dist', 'fonts')
const fontsTo = path.join(here, 'fonts')
fs.mkdirSync(fontsTo, { recursive: true })
for (const name of fs.readdirSync(fontsFrom)) {
  const target = path.join(fontsTo, name)
  if (!fs.existsSync(target)) fs.copyFileSync(path.join(fontsFrom, name), target)
}
const katex = fs.readFileSync(
  path.join(web, '..', '..', 'node_modules', 'katex', 'dist', 'katex.min.css'),
  'utf8',
)
fs.writeFileSync(path.join(here, 'panel.css'), `${css.css}\n${katex}`)
console.log('built')
