/**
 * A frame of a real page, without a Next server.
 *
 * `scripts/ux-shots.mjs` photographs routes through `next dev`. On a small box that server does not
 * stay up long enough to shoot anything, so this takes the other road: bundle the page with esbuild,
 * mount it in happy-dom inside the app's own `<Providers>`, stub the reads at the transport layer,
 * compile the app's Tailwind stylesheet, and screenshot the markup it settles on at a chosen width
 * and locale.
 *
 *   node scripts/render-page-frame.mjs --page /focus --locale ar --width 360
 *   node scripts/render-page-frame.mjs --page /boards --locale ar --stubs /tmp/boards-stubs.json
 *   node scripts/render-page-frame.mjs --page /focus --locale ar --after 'document.querySelectorAll("details").forEach((d) => (d.open = true))'
 *
 * A frame shows what the stubs say, not what the database holds: every read answers from
 * `--stubs` (a JSON object of path -> body) or from the permissive empty answer below. That is the
 * point - it lets a lane photograph an Arabic screen with the data it wants - but it also means a
 * frame is evidence about the copy and the layout, never about the data.
 *
 * What it cannot render: anything that needs the Next runtime. Server components, route handlers,
 * middleware, `cookies()`/`headers()`, server actions, and a route whose data comes from a server
 * loader rather than from `apiGet` all come out wrong or empty here. If a page reads its content
 * through a server component, photograph it through `ux-shots.mjs` on a box with a dev server.
 */
import { build } from 'esbuild'
import postcss from 'postcss'
import tailwind from '@tailwindcss/postcss'
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright'

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const webDir = join(repoRoot, 'apps/web')

function flag(argv, name, fallback) {
  const i = argv.indexOf(name)
  if (i === -1) return fallback
  const value = argv[i + 1]
  argv.splice(i, 2)
  return value ?? fallback
}

const argv = process.argv.slice(2)
const route = flag(argv, '--page', '/focus')
// --lang is the flag the i18n lane reached for; --locale is the same thing under its old name.
const locales = (flag(argv, '--lang', undefined) ?? flag(argv, '--locale', 'ar') ?? 'ar').split(',')
const width = Number(flag(argv, '--width', '360'))
const height = Number(flag(argv, '--height', '1400'))
const outDir = resolve(flag(argv, '--out', join(repoRoot, '.page-frames')))
const stubsPath = flag(argv, '--stubs', undefined)
/** JS run in the page after it loads, before the frame: open a disclosure, scroll, set a width. */
const after = flag(argv, '--after', undefined)

/** `/focus` or `focus` -> apps/web/app/focus/page.tsx */
function pageFile(slug) {
  const clean = slug.replace(/^\/+|\/+$/g, '')
  const candidate = join(webDir, 'app', clean, 'page.tsx')
  if (existsSync(candidate)) return candidate
  throw new Error(`no page at apps/web/app/${clean}/page.tsx`)
}

// Kept for its effect, not its value: pageFile() throws when the route has no page.tsx, so this
// call is the existence check. Do not delete it to satisfy a linter.
// eslint-disable-next-line @typescript-eslint/no-unused-vars
const pagePath = pageFile(route)
const importPath = `./app/${route.replace(/^\/+|\/+$/g, '')}/page`
const stubs = stubsPath ? JSON.parse(readFileSync(resolve(stubsPath), 'utf8')) : {}

writeFileSync(
  join(webDir, '.frame-nav-stub.tsx'),
  `export const useRouter = () => ({ push() {}, replace() {}, refresh() {}, prefetch() {}, back() {} })
export const usePathname = () => ${JSON.stringify(`/${route.replace(/^\/+|\/+$/g, '')}`)}
export const useSearchParams = () => new URLSearchParams('')
export const useParams = () => ({})
export const redirect = () => {}
export default { useRouter, usePathname, useSearchParams, useParams }
`,
)

const entry = `
import React from 'react'
import './tests/setup/webaudio'
import { createRoot } from 'react-dom/client'
import { Providers } from '@/components/Providers'
import { writeStoredSetting } from '@/lib/settings-store'
import { ar as arCatalog } from '@learning-hub/core/i18n/catalogs/ar'
import { en as enCatalog } from '@learning-hub/core/i18n/catalogs/en'
import { registerCatalog, registerWholeEnglish } from '@learning-hub/core/i18n/catalogs/registry'
import Page from ${JSON.stringify(importPath)}

export async function render(locale) {
  registerWholeEnglish(enCatalog)
  if (locale !== 'en') registerCatalog(locale, locale === 'ar' ? arCatalog : {})
  writeStoredSetting('language.locale', locale)
  const host = document.createElement('div')
  document.body.appendChild(host)
  const root = createRoot(host)
  await React.act(async () => {
    root.render(React.createElement(Providers, null, React.createElement(Page)))
  })
  for (let i = 0; i < 6; i += 1) {
    await React.act(async () => {
      await new Promise((r) => setTimeout(r, 60))
    })
  }
  return host.innerHTML
}
`

const built = await build({
  stdin: { contents: entry, resolveDir: webDir, loader: 'tsx', sourcefile: 'frame-harness.tsx' },
  bundle: true,
  write: false,
  format: 'cjs',
  platform: 'node',
  jsx: 'automatic',
  alias: { '@': join(webDir, 'src'), 'next/navigation': join(webDir, '.frame-nav-stub.tsx') },
  external: ['react', 'react-dom', 'react-dom/client', 'react-dom/server'],
  loader: { '.css': 'empty' },
  // The catalog registry imports `./lanes/lane-loaders` with no extension, and that file is .mjs.
  resolveExtensions: ['.tsx', '.ts', '.mjs', '.jsx', '.js', '.json'],
  logLevel: 'error',
})
const bundlePath = join(webDir, '.frame-harness.cjs')
writeFileSync(bundlePath, built.outputFiles[0].text)

// happy-dom, not jsdom: it is the DOM this repo's own tests run in (`vitest.config.ts`, the `dom`
// project), and it is already a dependency here.
const requireWeb = createRequire(join(webDir, 'package.json'))
const { Window } = requireWeb('happy-dom')
const w = new Window({ url: `http://localhost:3000/${route.replace(/^\/+|\/+$/g, '')}` })
globalThis.window = w
globalThis.self = w
globalThis.document = w.document
// The bundled page reads its DOM constructors off the global; node's own `Event`/`CustomEvent`
// would be a different realm from happy-dom's and `dispatchEvent` refuses them.
for (const key of Object.getOwnPropertyNames(w)) {
  if (key in globalThis) continue
  const value = w[key]
  if (value === undefined) continue
  try {
    Object.defineProperty(globalThis, key, { value, configurable: true, writable: true })
  } catch {
    /* getter-only globals keep node's value */
  }
}
for (const key of ['Event', 'CustomEvent', 'EventTarget', 'MessageEvent', 'ErrorEvent']) {
  try {
    Object.defineProperty(globalThis, key, { value: w[key], configurable: true, writable: true })
  } catch {
    /* leave node's own */
  }
}
Object.defineProperty(globalThis, 'navigator', { value: w.navigator, configurable: true })
globalThis.localStorage = w.localStorage
globalThis.requestAnimationFrame = (cb) => setTimeout(() => cb(Date.now()), 16)
globalThis.cancelAnimationFrame = (id) => clearTimeout(id)
globalThis.requestIdleCallback = (cb) =>
  setTimeout(() => cb({ didTimeout: false, timeRemaining: () => 50 }), 1)
globalThis.IS_REACT_ACT_ENVIRONMENT = true

/** The permissive answer: an array that answers any property with another one of itself. */
function anything() {
  const base = []
  return new Proxy(base, {
    get(target, key) {
      if (typeof key === 'symbol' || Object.prototype.hasOwnProperty.call(target, key)) {
        return Reflect.get(target, key)
      }
      return anything()
    },
    has: () => true,
  })
}

globalThis.fetch = async (input) => {
  const url = typeof input === 'string' ? input : input.url
  const path = url.replace(/^https?:\/\/[^/]+/, '').split('?')[0]
  const body = path in stubs ? stubs[path] : anything()
  return new Response(JSON.stringify(body), {
    status: 200,
    headers: { 'content-type': 'application/json' },
  })
}
w.fetch = globalThis.fetch

const { render } = requireWeb(bundlePath)

const cssSource = readFileSync(join(webDir, 'app/globals.css'), 'utf8').replace(
  "@import 'katex/dist/katex.min.css';\n",
  '',
)
const css = (
  await postcss([tailwind()]).process(cssSource, { from: join(webDir, 'app/globals.css') })
).css

mkdirSync(outDir, { recursive: true })
const browser = await chromium.launch()
const name = route.replace(/^\/+|\/+$/g, '').replace(/\//g, '-') || 'root'
for (const locale of locales) {
  const markup = await render(locale)
  const dir = locale === 'ar' ? 'rtl' : 'ltr'
  const page = await browser.newPage({ viewport: { width, height } })
  await page.setContent(
    `<!doctype html><html lang="${locale}" dir="${dir}"><head><meta charset="utf-8"><style>${css}</style></head><body class="p-3"><main>${markup}</main></body></html>`,
    { waitUntil: 'load' },
  )
  if (after) await page.evaluate(after)
  const measure = await page.evaluate(() => ({
    overflow: document.documentElement.scrollWidth - window.innerWidth,
    height: document.documentElement.scrollHeight,
    text: document.body.innerText.slice(0, 200),
  }))
  const file = join(outDir, `${name}-${width}-${locale}.png`)
  await page.screenshot({ path: file, fullPage: true })
  await page.close()
  console.log(JSON.stringify({ file, locale, ...measure }))
}
await browser.close()
rmSync(bundlePath, { force: true })
rmSync(join(webDir, '.frame-nav-stub.tsx'), { force: true })
