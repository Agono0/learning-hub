import fs from 'node:fs'
import path from 'node:path'
import postcss from 'postcss'
import tailwind from '@tailwindcss/postcss'
import { build } from 'esbuild'
const here = import.meta.dirname,
  web = path.resolve(here, '..')
const from = path.join(web, 'app/globals.css')
const source = fs.readFileSync(from, 'utf8').replace(/@import\s+['"]katex[^'"]*['"];?/g, '')
const src = [
  'render-preview/s4-entry.tsx',
  'src/ui',
  'src/components',
  'src/motion',
  'app/dual-coding',
  'app/generation',
  'app/contrasting',
  'app/deliberate',
  'app/audio-commute',
  'app/categorization',
  'app/collaborative',
  'app/complex-problem-solving',
]
  .map((p) => `@source ${JSON.stringify(path.join(web, p))};`)
  .join('\n')
if (!process.argv.includes('--no-css')) {
  const r = await postcss([tailwind()]).process(`${source}\n${src}\n`, { from })
  fs.writeFileSync(path.join(here, 'panel.css'), r.css)
  console.log('css', r.css.length)
}
await build({
  bundle: true,
  tsconfig: path.join(here, 'tsconfig.json'),
  jsx: 'automatic',
  format: 'iife',
  define: { 'process.env.NODE_ENV': '"development"' },
  banner: {
    js: 'var process={env:{NODE_ENV:"development"},platform:"browser",version:"",cwd:function(){return "/"}};var global=globalThis;',
  },
  alias: {
    'next/link': path.join(here, 'stub-link.tsx'),
    'next/navigation': path.join(here, 'stub-navigation.ts'),
    '@/lib/transport': path.join(here, 'stub-transport.ts'),
  },
  external: ['node:*', 'fs', 'path', 'url', 'better-sqlite3'],
  loader: { '.svg': 'dataurl' },
  logLevel: 'warning',
  entryPoints: [path.join(here, 's4-entry.tsx')],
  outfile: path.join(here, 's4-bundle.js'),
})
console.log('ok')
