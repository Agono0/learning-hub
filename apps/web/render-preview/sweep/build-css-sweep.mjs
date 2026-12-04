import fs from 'node:fs'
import path from 'node:path'
import postcss from 'postcss'
import tailwind from '@tailwindcss/postcss'

const web = path.resolve(import.meta.dirname, '..', '..')
const from = path.join(web, 'app/globals.css')
const source = fs.readFileSync(from, 'utf8').replace(/@import\s+['"]katex[^'"]*['"];?/g, '')
// The sweep mounts pages, so the classes in app/ and src/ both have to be generated, unlike
// build-css.mjs which only ever mounts components.
const sources = [path.join(web, 'app'), path.join(web, 'src')]
  .map((p) => `@source ${JSON.stringify(p)};`)
  .join('\n')
const result = await postcss([tailwind()]).process(`${source}\n${sources}\n`, { from })
fs.writeFileSync(path.join(import.meta.dirname, '..', 'panel-sweep.css'), result.css)
console.log('css bytes', result.css.length)
