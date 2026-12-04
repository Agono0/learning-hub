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
]
  .map((p) => `@source ${JSON.stringify(p)};`)
  .join('\n')

const result = await postcss([tailwind()]).process(`${source}\n${sources}\n`, { from })
fs.writeFileSync(path.join(import.meta.dirname, 'panel.css'), result.css)

// IBM Plex Sans Arabic: the app self-hosts it through next/font, which fetches at Next build time, so
// the repo holds no copy. Fetch the four weights once into fonts/ (git-ignored) for fonts.css to
// @font-face. Without the real face, Arabic renders in a narrower system font and every "no overflow
// in ar" number from this harness under-reports; when the fetch cannot run, warn instead of staying
// silent. Pinned to the version next/font resolves (Plex Sans Arabic 6.x, @fontsource 5 line).
const fontsTo = path.join(import.meta.dirname, 'fonts')
fs.mkdirSync(fontsTo, { recursive: true })
const missing = []
for (const w of [400, 500, 600, 700]) {
  const target = path.join(fontsTo, `ibm-plex-sans-arabic-${w}.woff2`)
  if (!fs.existsSync(target)) missing.push([w, target])
}
if (missing.length) {
  try {
    for (const [w, target] of missing) {
      const res = await fetch(
        `https://cdn.jsdelivr.net/npm/@fontsource/ibm-plex-sans-arabic@5/files/ibm-plex-sans-arabic-arabic-${w}-normal.woff2`,
      )
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      fs.writeFileSync(target, Buffer.from(await res.arrayBuffer()))
    }
  } catch (err) {
    console.warn(
      `warn: IBM Plex Sans Arabic could not be fetched (${err.message}); Arabic shots use the system face and under-report overflow`,
    )
  }
}
console.log('css bytes', result.css.length)
