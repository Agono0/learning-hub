import fs from 'node:fs'
import path from 'node:path'
import postcss from 'postcss'
import tailwind from '@tailwindcss/postcss'

const web = path.resolve(import.meta.dirname, '..')
const from = path.join(web, 'app/globals.css')
const source = fs.readFileSync(from, 'utf8').replace(/@import\s+['"]katex[^'"]*['"];?/g, '')
const sources = [
  path.join(web, 'render-preview/entry.tsx'),
  path.join(web, 'src/ui'),
  path.join(web, 'src/components'),
  path.join(web, 'app/diagnostics'),
  path.join(web, 'app/databases'),
  path.join(web, 'app/journal'),
  path.join(web, 'app/habits'),
  path.join(web, 'app/ideas'),
  path.join(web, 'app/quotes'),
  path.join(web, 'app/retention-planner'),
  path.join(web, 'app/today'),
  path.join(web, 'app/capture'),
  path.join(web, 'app/weakness'),
  path.join(web, 'app/arena-3d'),
  path.join(web, 'render-preview/s44-entry.tsx'),
]
  .map((p) => `@source ${JSON.stringify(p)};`)
  .join('\n')

const result = await postcss([tailwind()]).process(`${source}\n${sources}\n`, { from })
fs.writeFileSync(path.join(import.meta.dirname, 'panel.css'), result.css)
console.log('css bytes', result.css.length)
