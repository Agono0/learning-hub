import fs from 'node:fs'
import path from 'node:path'
import postcss from 'postcss'
import tailwind from '@tailwindcss/postcss'
import { cssSources } from './css-sources.mjs'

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
const sources = cssSources(web)
  .map((p) => `@source ${JSON.stringify(p)};`)
  .join('\n')

const result = await postcss([tailwind()]).process(`${source}\n${sources}\n`, { from })

// The five faces app/layout.tsx asks next/font for, and the variable each one fills. The app
// self-hosts them at Next build time, so the repo holds no copy (and none may be committed). Every
// shell here links panel.css, so each weight is fetched once into the git-ignored fonts/ and declared
// below. Without them a shot is fallback type: the dashboard's own frame was Sora headings and Inter
// body, and the harness rendered both as the system sans, so any weight or width measured from it was
// measured on a page the app never renders (#7915).
//
// A face that could not be fetched keeps its variable on the system stack and says so, rather than
// staying quiet: an undefined --font-body invalidates the whole :lang(ar) font-family declaration.
const fontsDir = path.join(import.meta.dirname, 'fonts')

const FAMILIES = [
  { pkg: 'sora', family: 'Sora', subset: 'latin', weights: [500, 600, 700], cssVar: '--font-heading', fallback: 'ui-sans-serif, system-ui, sans-serif' },
  { pkg: 'inter', family: 'Inter', subset: 'latin', weights: [400, 500, 600, 700], cssVar: '--font-body', fallback: 'ui-sans-serif, system-ui, sans-serif' },
  { pkg: 'newsreader', family: 'Newsreader', subset: 'latin', weights: [400, 500, 600], cssVar: '--font-serif', fallback: 'ui-serif, Georgia, serif' },
  { pkg: 'ibm-plex-sans-arabic', family: 'IBM Plex Sans Arabic', subset: 'arabic', weights: [400, 500, 600, 700], cssVar: '--font-arabic', fallback: 'ui-sans-serif, system-ui, sans-serif' },
  { pkg: 'noto-naskh-arabic', family: 'Noto Naskh Arabic', subset: 'arabic', weights: [400, 700], cssVar: '--font-arabic-naskh', fallback: 'ui-serif, Georgia, serif' },
]

const fontFile = (f, w) => path.join(fontsDir, `${f.pkg}-${w}.woff2`)

// The files are committed (#8044), so the build reads them and never the network. A missing file is
// a broken checkout, not a slow network: it fails the build by default, because the alternative is a
// frame in fallback type that looks like any other frame. `--allow-missing-fonts` is the explicit way
// to take that frame, and it still names every face it lost.
const allowMissingFonts = process.argv.includes('--allow-missing-fonts')
const missing = FAMILIES.flatMap((f) =>
  f.weights.filter((w) => !fs.existsSync(fontFile(f, w))).map((w) => `${f.family} ${w} (${path.relative(web, fontFile(f, w))})`),
)
if (missing.length > 0) {
  const message = `warn: ${missing.length} vendored face(s) missing; their variables fall back to the system stack and shots under-report type:\n  ${missing.join('\n  ')}`
  if (!allowMissingFonts) {
    console.error(message)
    console.error('error: fonts are vendored in render-preview/fonts (#8044). Restore them, or pass --allow-missing-fonts to build a frame you know is fallback type.')
    process.exit(1)
  }
  console.warn(message)
}

const fontCss = FAMILIES.flatMap((f) =>
  f.weights
    .filter((w) => fs.existsSync(fontFile(f, w)))
    .map(
      (w) =>
        `@font-face { font-family: '${f.family}'; src: url('fonts/${f.pkg}-${w}.woff2') format('woff2'); font-weight: ${w}; font-display: swap; }`,
    ),
).join('\n')

// next/font defines these five variables on <html>; the harness defines them on :root, and points
// each at the real face when it was fetched.
const fontVars = `:root { ${FAMILIES.map((f) => {
  const have = f.weights.some((w) => fs.existsSync(fontFile(f, w)))
  return `${f.cssVar}: ${have ? `'${f.family}', ` : ''}${f.fallback};`
}).join(' ')} }`

const css = `${result.css}\n${fontCss}\n${fontVars}\n`
fs.writeFileSync(path.join(import.meta.dirname, 'panel.css'), css)
console.log(
  'css bytes',
  css.length,
  `fonts ${FAMILIES.map((f) => `${f.family} ${f.weights.filter((w) => fs.existsSync(fontFile(f, w))).length}/${f.weights.length}`).join(', ')}`,
)
