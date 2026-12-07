/**
 * Build the S5-RV5y reading preview: four real reading surfaces, bundled with esbuild against the
 * sweep's transport stub and shot from `file://` (never `next dev`; this box has one CPU).
 *
 *   cd apps/web && node render-preview/rv5y/build.mjs [--only=reading,book] [--css]
 *
 * For every surface it writes `gen/<surface>.entry.tsx` (mounts the route's own default export
 * inside the providers the app gives it, with the Arabic catalog registered the way
 * `LocaleBootstrap` registers it in the browser) and one html per language and theme from
 * `page.html`, with that language's fixtures inlined. The CSS is the app's real Tailwind output
 * (`render-preview/build-css.mjs` -> `panel.css`), shared with the other harnesses.
 */
import fs from 'node:fs'
import path from 'node:path'
import { execFileSync } from 'node:child_process'
import { fixturesFor } from './fixtures.mjs'
import { RESOLVE_EXTENSIONS } from '../bundle-contract.mjs'

const here = import.meta.dirname
const preview = path.resolve(here, '..')
const web = path.resolve(preview, '..')
const repo = path.resolve(web, '..', '..')
const gen = path.join(here, 'gen')
fs.mkdirSync(gen, { recursive: true })

const args = Object.fromEntries(
  process.argv.slice(2).map((a) => {
    const m = a.match(/^--([^=]+)(?:=(.*))?$/)
    return m ? [m[1], m[2] ?? true] : [a, true]
  }),
)

/** The four surfaces this slice owns, each mounted from the file the route itself renders. */
const SURFACES = {
  reading: { file: 'app/reading/page.tsx', name: 'Page', kind: 'default' },
  highlights: { file: 'app/reading/highlights/page.tsx', name: 'Page', kind: 'default' },
  book: {
    file: 'app/reading/book/[id]/ReaderBookRoute.tsx',
    name: 'ReaderBookRoute',
    kind: 'named',
  },
}

const banner =
  'var process={env:{NODE_ENV:"development"},platform:"browser",version:"",cwd:function(){return "/"}};var global=globalThis;'

function writeEntry(key) {
  const s = SURFACES[key]
  const rel = path.relative(gen, path.join(web, s.file)).replace(/\\/g, '/')
  const src = `import React from 'react'
import { createRoot } from 'react-dom/client'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { ToastProvider } from '@/ui'
import { ar } from '@learning-hub/core/i18n/catalogs/ar'
import { en } from '@learning-hub/core/i18n/catalogs/en'
import { registerCatalog, registerWholeEnglish } from '@learning-hub/core/i18n/catalogs/registry'
${s.kind === 'default' ? `import Surface from '${rel}'` : `import { ${s.name} as Surface } from '${rel}'`}

// The browser fetches the Arabic catalog after paint (LocaleBootstrap -> ensureCatalog); the
// harness has no loader, so it registers the same catalog the same way, before the surface mounts.
registerCatalog('ar', ar)
registerWholeEnglish(en)

const q = new URLSearchParams(window.location.search)
const locale = q.get('lang') === 'ar' ? 'ar' : 'en'
document.documentElement.lang = locale
document.documentElement.dir = locale === 'ar' ? 'rtl' : 'ltr'
document.documentElement.classList.toggle('dark', q.get('theme') !== 'light')
// The stored interface language, as settings-store reads it (JSON-encoded setting value).
try {
  localStorage.setItem('language.locale', JSON.stringify(locale))
} catch {}

const client = new QueryClient({
  defaultOptions: { queries: { retry: false, staleTime: Infinity, gcTime: Infinity } },
})

createRoot(document.getElementById('root') as HTMLElement).render(
  <QueryClientProvider client={client}>
    <ToastProvider>
      <Surface />
    </ToastProvider>
  </QueryClientProvider>,
)
`
  const file = path.join(gen, `${key}.entry.tsx`)
  fs.writeFileSync(file, src)
  return file
}

function bundle(key, entry) {
  const out = path.join(gen, `${key}.bundle.js`)
  const cmd = [
    entry,
    '--bundle',
    `--outfile=${out}`,
    '--tsconfig=render-preview/tsconfig.json',
    '--jsx=automatic',
    '--format=iife',
    '--define:process.env.NODE_ENV="development"',
    `--banner:js=${banner}`,
    '--alias:next/link=./render-preview/stub-link.tsx',
    '--alias:next/navigation=./render-preview/sweep/stub-next.tsx',
    '--alias:next/headers=./render-preview/sweep/stub-next.tsx',
    '--alias:next/font/google=./render-preview/sweep/stub-next.tsx',
    '--alias:next/image=./render-preview/sweep/stub-next.tsx',
    '--alias:server-only=./render-preview/sweep/stub-empty.ts',
    '--alias:@/lib/transport=./render-preview/sweep/stub-transport-full.ts',
    '--external:node:*',
    '--external:fs',
    '--external:path',
    '--external:url',
    '--external:better-sqlite3',
    '--loader:.svg=dataurl',
    `--resolve-extensions=${RESOLVE_EXTENSIONS.join(',')}`,
    '--log-level=error',
  ]
  execFileSync(path.join(repo, 'node_modules', '.bin', 'esbuild'), cmd, {
    cwd: web,
    stdio: ['ignore', 'pipe', 'pipe'],
    timeout: 120000,
  })
  return out
}

function writeHtml(key, lang, theme) {
  const tpl = fs.readFileSync(path.join(here, 'page.html'), 'utf8')
  const fixtures = JSON.stringify(fixturesFor(lang)).replace(/</g, '\\u003c')
  const html = tpl
    .replaceAll('%LANG%', lang)
    .replaceAll('%DIR%', lang === 'ar' ? 'rtl' : 'ltr')
    .replaceAll('%CLASS%', theme === 'dark' ? 'dark' : '')
    .replaceAll('%THEME%', theme)
    .replaceAll('%TITLE%', `${key} ${lang} ${theme}`)
    .replaceAll('%CSS%', '../../panel.css')
    .replaceAll('%FIXTURES%', fixtures)
    .replaceAll('%BUNDLE%', `./${key}.bundle.js`)
  const file = path.join(gen, `${key}-${lang}-${theme}.html`)
  fs.writeFileSync(file, html)
  return file
}

/**
 * The app's real Tailwind output. `render-preview/build-css.mjs` is the normal path; on a box whose
 * lightningcss native module dies with SIGBUS (this one does, and no postcss plugin can load
 * without it), `TW_BIN=/path/to/tailwindcss` uses the standalone v4 CLI on the same input instead.
 * The class set is the same (app/ + src/), so the shots measure the app's own utilities.
 */
function buildCss() {
  const out = path.join(preview, 'panel.css')
  const tw = process.env.TW_BIN
  if (tw) {
    const input = path.join(gen, 'css-in.css')
    const source = fs
      .readFileSync(path.join(web, 'app/globals.css'), 'utf8')
      .replace(/@import\s+'katex[^']*';?/, '')
      .replace("@import './theme-palettes.css';", "@import '../../../app/theme-palettes.css';")
    fs.writeFileSync(input, `${source}\n@source "${web}/app";\n@source "${web}/src";\n`)
    execFileSync(tw, ['-i', input, '-o', out], { cwd: web, stdio: 'inherit' })
    return
  }
  execFileSync(process.execPath, [path.join(preview, 'build-css.mjs')], {
    cwd: web,
    stdio: 'inherit',
  })
}

if (args.css || !fs.existsSync(path.join(preview, 'panel.css'))) buildCss()

const only = args.only ? String(args.only).split(',') : Object.keys(SURFACES)
for (const key of only) {
  if (!SURFACES[key]) throw new Error(`unknown surface: ${key}`)
  const entry = writeEntry(key)
  const started = Date.now()
  try {
    bundle(key, entry)
  } catch (e) {
    console.log(
      `BUNDLE FAILED ${key}: ${String(e.stderr || e.message)
        .split('\n')
        .slice(0, 4)
        .join(' | ')}`,
    )
    continue
  }
  for (const lang of ['en', 'ar'])
    for (const theme of ['light', 'dark']) writeHtml(key, lang, theme)
  console.log(`built ${key} in ${Date.now() - started}ms`)
}
