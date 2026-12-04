// Bundles the S6-AJ entry and its CSS into this directory (bundle.js, panel.css; both git-ignored output).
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
    '--alias:@/lib/transport=./render-preview/s6aj/transport-mock.ts',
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
const sources = [path.join(web, 'app'), path.join(web, 'src')]
  .map((p) => `@source ${JSON.stringify(p)};`)
  .join('\n')
const css = await postcss([tailwind()]).process(`${source}\n${sources}\n`, { from })
fs.writeFileSync(path.join(here, 'panel.css'), css.css)
console.log('built')
