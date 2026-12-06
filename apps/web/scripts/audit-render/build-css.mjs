/**
 * Build the app's real stylesheet for a render of components outside the app.
 *
 * Run from `apps/web`:  node .render-preview/build-css.mjs <out.css> [extraSourceDir...]
 *
 * Two things the Tailwind plugin needs that a copy of globals.css in /tmp cannot give it:
 *  - `from` must be the real app/globals.css, because the plugin resolves `@import "tailwindcss"`
 *    and every `@source` against the CSS file's own location;
 *  - the `katex/dist/katex.min.css` import is stripped, because there is no postcss-import in the
 *    chain and the plugin would try to resolve that bare specifier as CSS.
 * Extra `@source` lines are added for anything rendered from outside the project, since automatic
 * content detection is rooted at the project.
 */
import postcss from 'postcss'
import tailwind from '@tailwindcss/postcss'
import fs from 'node:fs'
import path from 'node:path'

const web = process.cwd()
const globals = path.join(web, 'app/globals.css')
const [out, ...sources] = process.argv.slice(2)
if (!out) {
  console.error('usage: node .render-preview/build-css.mjs <out.css> [extraSourceDir...]')
  process.exit(2)
}
let css = fs
  .readFileSync(globals, 'utf8')
  .replace(/@import\s+'katex\/dist\/katex\.min\.css';?\s*/g, '')
const header = [`@source "${path.join(web, 'src/components/pages/**/*.tsx')}";`]
  .concat(sources.map((dir) => `@source "${path.resolve(dir)}";`))
  .join('\n')
const result = await postcss([tailwind()]).process(`${header}\n${css}`, { from: globals })
fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true })
fs.writeFileSync(out, result.css)
console.log(`wrote ${out}: ${result.css.length} bytes`)
