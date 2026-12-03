import fs from 'node:fs'
import path from 'node:path'
import postcss from 'postcss'
import tailwind from '@tailwindcss/postcss'

const web = path.resolve(import.meta.dirname, '..')
const from = path.join(web, 'app/globals.css')
const source = fs.readFileSync(from, 'utf8').replace(/@import\s+['"]katex[^'"]*['"];?/g, '')
const sources = [
  path.join(web, '.render-preview/entry.tsx'),
  path.join(web, 'src/ui'),
  path.join(web, 'src/components'),
  path.join(web, 'app/diagnostics'),
]
  .map((p) => `@source ${JSON.stringify(p)};`)
  .join('\n')

const result = await postcss([tailwind()]).process(`${source}\n${sources}\n`, { from })
fs.writeFileSync(path.join(import.meta.dirname, 'panel.css'), result.css)
console.log('css bytes', result.css.length)
