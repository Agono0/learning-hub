import fs from 'node:fs'
import path from 'node:path'
import postcss from 'postcss'
import tailwind from '@tailwindcss/postcss'

const web = path.resolve(import.meta.dirname, '..')

// Tailwind's automatic content detection is rooted at the process working directory, and the explicit
// @source list below is added on top of it. So the same commit compiled to two different stylesheets
// depending on where the build was launched: 455,724 bytes from apps/web and 450,999 from
// render-preview, 4,725 apart (#5236). Every harness shot links panel.css, so that difference styled
// the same page differently for two people with no warning. The build now roots itself: the cwd is
// set to the app before postcss runs, so both invocations see one tree. Every path below is absolute
// already, so nothing else depends on where this was launched from.
process.chdir(web)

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
  path.join(web, 'app/tasks/projects'),
  path.join(web, 'render-preview/s44-entry.tsx'),
]
  .map((p) => `@source ${JSON.stringify(p)};`)
  .join('\n')

const result = await postcss([tailwind()]).process(`${source}\n${sources}\n`, { from })

// IBM Plex Sans Arabic. The app self-hosts it through next/font in app/layout.tsx, which fetches at
// Next build time, so the repo holds no copy (and none may be committed). Every shell here links
// panel.css, so the weights are fetched once into the git-ignored fonts/ and declared in panel.css,
// the same way the section 6 harness does it (87e025b6). Without the real face Arabic renders in a
// narrower system font and "no overflow in ar" under-reports; offline, say so instead of staying quiet.
const fontsDir = path.join(import.meta.dirname, 'fonts')
fs.mkdirSync(fontsDir, { recursive: true })
const weights = [400, 500, 600, 700]
const missing = weights.filter(
  (w) => !fs.existsSync(path.join(fontsDir, `ibm-plex-sans-arabic-${w}.woff2`)),
)
try {
  for (const w of missing) {
    const res = await fetch(
      `https://cdn.jsdelivr.net/npm/@fontsource/ibm-plex-sans-arabic@5/files/ibm-plex-sans-arabic-arabic-${w}-normal.woff2`,
    )
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    fs.writeFileSync(
      path.join(fontsDir, `ibm-plex-sans-arabic-${w}.woff2`),
      Buffer.from(await res.arrayBuffer()),
    )
  }
} catch (err) {
  console.warn(
    `warn: IBM Plex Sans Arabic could not be fetched (${err.message}); Arabic shots use the system face and under-report overflow`,
  )
}
const fontCss = weights
  .filter((w) => fs.existsSync(path.join(fontsDir, `ibm-plex-sans-arabic-${w}.woff2`)))
  .map(
    (w) =>
      `@font-face { font-family: 'IBM Plex Sans Arabic'; src: url('fonts/ibm-plex-sans-arabic-${w}.woff2') format('woff2'); font-weight: ${w}; }`,
  )
  .join('\n')
// next/font defines both variables in the app. An undefined --font-body invalidates the whole
// :lang(ar) font-family declaration, so the harness defines them too.
const fontVars = `:root { --font-arabic: 'IBM Plex Sans Arabic', sans-serif; --font-body: ui-sans-serif, system-ui, sans-serif; }`
const css = `${result.css}\n${fontCss}\n${fontVars}\n`
fs.writeFileSync(path.join(import.meta.dirname, 'panel.css'), css)
console.log(
  'css bytes',
  css.length,
  `plex weights ${weights.length - missing.length}/${weights.length} cached`,
)
