#!/usr/bin/env node
/**
 * Render proof for the graph history empty state (`components/graph/GraphHistory.tsx`).
 *
 * What it does, in one run:
 *   1. bundles the panel with esbuild (the same source the app imports, not a copy);
 *   2. renders it with `react-dom/server` in English and in Arabic;
 *   3. compiles the app's real stylesheet (`apps/web/app/globals.css`, Tailwind v4) for exactly the
 *      classes the markup uses — no hand-written stand-in CSS;
 *   4. opens each page in headless Chrome through Playwright at 360, 768 and 1280 CSS px, measures
 *      overflow and text clipping, writes a screenshot per case, and exits non-zero if anything is
 *      clipped.
 *
 * Run from the repo root:
 *   node apps/web/tests/visual/graph-history-empty.mjs [--out DIR]
 *
 * Exit code 0 = every case rendered with no clipping. 1 = at least one clipped element (the report
 * names it with its measured numbers). 2 = the harness itself could not run (no browser, etc.).
 */
import { mkdirSync, readFileSync, writeFileSync, existsSync, statSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const ROOT = resolve(here, '../../../..')
const WEB = join(ROOT, 'apps/web')
const OUT = (() => {
  const i = process.argv.indexOf('--out')
  return i > 0 ? resolve(process.argv[i + 1]) : join(ROOT, '.graph-history-shots')
})()

const CHROME = [
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
  '/usr/bin/chromium-browser',
  process.env.CHROME_PATH,
].filter(Boolean)

async function load(name) {
  return import(pathToFileURL(join(ROOT, 'node_modules', name)).href)
}

/** Bundle the panel + the two plans into one CJS file esbuild can resolve the app's aliases for. */
async function bundleRenderer() {
  const esbuild = await load('esbuild/lib/main.js')
  const entry = join(OUT, 'render-entry.tsx')
  writeFileSync(
    entry,
    `
import { renderToStaticMarkup } from 'react-dom/server'
import { GraphHistory } from ${JSON.stringify(join(WEB, 'src/components/graph/GraphHistory.tsx'))}
import { createTranslator } from ${JSON.stringify(join(ROOT, 'packages/core/src/i18n/index.ts'))}

// A space that has pages but no links between them yet, on a date inside the slider's range: the
// state a new account lands in.
const range = { from: Date.UTC(2025, 0, 1), to: Date.UTC(2026, 0, 1) }
const at = { date: '2026-01-01', incomplete: false, nodes: [], links: [] }
const out: Record<string, string> = {}
for (const locale of ['en', 'ar']) {
  out[locale] = renderToStaticMarkup(
    <GraphHistory t={createTranslator(locale).t} locale={locale} initialRange={range} initialAt={at} />,
  )
}
process.stdout.write(JSON.stringify(out))
`,
  )

  const result = await esbuild.build({
    entryPoints: [entry],
    bundle: true,
    write: false,
    platform: 'node',
    format: 'cjs',
    jsx: 'automatic',
    logLevel: 'silent',
    external: ['react', 'react-dom', 'react-dom/server', 'next', 'next/*'],
    plugins: [
      {
        name: 'app-aliases',
        setup(build) {
          build.onResolve({ filter: /^@\// }, (args) =>
            build.resolve(join(WEB, 'src', args.path.slice(2)), {
              resolveDir: join(WEB, 'src'),
              kind: args.kind,
            }),
          )
          build.onResolve({ filter: /^@learning-hub\/core\// }, (args) =>
            build.resolve(
              join(ROOT, 'packages/core/src', args.path.slice('@learning-hub/core/'.length)),
              {
                resolveDir: join(ROOT, 'packages/core/src'),
                kind: args.kind,
              },
            ),
          )
          build.onResolve({ filter: /^@learning-hub\/core$/ }, () =>
            build.resolve(join(ROOT, 'packages/core/src/index.ts'), {
              resolveDir: join(ROOT, 'packages/core/src'),
              kind: 'import-statement',
            }),
          )
        },
      },
    ],
  })
  const js = result.outputFiles[0].text
  const mod = join(OUT, 'render-entry.cjs')
  writeFileSync(mod, js)
  const { execFileSync } = await import('node:child_process')
  const markup = execFileSync(process.execPath, [mod], {
    encoding: 'utf8',
    // The bundle lands outside the repo, so point Node at the repo's node_modules for react.
    env: { ...process.env, NODE_PATH: join(ROOT, 'node_modules') },
  })
  return JSON.parse(markup)
}

/** The app's real stylesheet, compiled for the classes this markup actually uses. */
async function compileCss(markupByLocale) {
  const { compile } = await load('tailwindcss/dist/lib.mjs')
  const entry = join(WEB, 'app/globals.css')
  const css = readFileSync(entry, 'utf8').replace("@import 'katex/dist/katex.min.css';", '')
  const loader = async (id, base) => {
    const cands = [
      resolve(dirname(base), id),
      join(WEB, 'node_modules', id),
      join(ROOT, 'node_modules', id),
    ]
    for (const c of cands) {
      if (!existsSync(c)) continue
      if (statSync(c).isFile())
        return { path: c, base: dirname(c), content: readFileSync(c, 'utf8') }
      // A package import: Tailwind ships its entry as index.css beside package.json.
      for (const f of ['index.css', 'style.css', 'dist/index.css']) {
        const f2 = join(c, f)
        if (existsSync(f2) && statSync(f2).isFile()) {
          return { path: f2, base: c, content: readFileSync(f2, 'utf8') }
        }
      }
    }
    throw new Error(`cannot resolve ${id} from ${base}`)
  }
  const compiler = await compile(css, { base: dirname(entry), loadStylesheet: loader })
  const classes = new Set()
  for (const markup of Object.values(markupByLocale)) {
    for (const m of markup.matchAll(/class="([^"]+)"/g)) {
      for (const c of m[1].split(/\s+/)) if (c) classes.add(c)
    }
  }
  return compiler.build([...classes])
}

function page(markup, dir) {
  return `<!doctype html>
<html lang="${dir === 'rtl' ? 'ar' : 'en'}" dir="${dir}" class="dark">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<style>/*STYLES*/</style>
<style>
  html, body { margin: 0; background: var(--hub-bg, #101014); }
  body { padding: 16px; font-family: var(--font-sans, system-ui, sans-serif); }
  .frame { max-width: 720px; margin: 0 auto; }
</style>
</head>
<body><div class="frame">${markup}</div></body></html>`
}

async function main() {
  mkdirSync(OUT, { recursive: true })
  const markupByLocale = await bundleRenderer()
  const css = await compileCss(markupByLocale)

  const { chromium } = await load('playwright/index.mjs')
  const executablePath = CHROME.find((p) => existsSync(p))
  const browser = await chromium.launch(executablePath ? { executablePath } : {})
  const widths = [360, 768, 1280]
  const cases = []
  const failures = []

  try {
    for (const [locale, markup] of Object.entries(markupByLocale)) {
      const dir = locale === 'ar' ? 'rtl' : 'ltr'
      const html = page(markup, dir).replace('/*STYLES*/', css)
      const file = join(OUT, `graph-history-${locale}.html`)
      writeFileSync(file, html)
      for (const width of widths) {
        const pageObj = await browser.newPage({ viewport: { width, height: 900 } })
        await pageObj.goto(pathToFileURL(file).href)
        const report = await pageObj.evaluate(() => {
          const clipped = []
          for (const el of document.querySelectorAll(
            '[data-testid="graph-history"], [data-testid="graph-history"] *',
          )) {
            const cs = getComputedStyle(el)
            if (cs.display === 'none' || cs.visibility === 'hidden') continue
            const box = el.getBoundingClientRect()
            const textClipped = el.scrollWidth > el.clientWidth + 1 && cs.overflowX !== 'visible'
            const outOfView = box.left < -1 || box.right > window.innerWidth + 1
            if (textClipped || outOfView) {
              clipped.push({
                tag: el.tagName.toLowerCase(),
                cls: el.className?.toString().slice(0, 80),
                scrollWidth: el.scrollWidth,
                clientWidth: el.clientWidth,
                left: Math.round(box.left),
                right: Math.round(box.right),
                text: (el.textContent ?? '').trim().slice(0, 60),
              })
            }
          }
          return {
            docScrollWidth: document.documentElement.scrollWidth,
            innerWidth: window.innerWidth,
            panelWidth: Math.round(
              document.querySelector('[data-testid="graph-history"]')?.getBoundingClientRect()
                .width ?? 0,
            ),
            direction: getComputedStyle(document.body).direction,
            clipped,
          }
        })
        const shot = join(OUT, `graph-history-${locale}-${width}.png`)
        await pageObj.screenshot({ path: shot, fullPage: true })
        await pageObj.close()

        const overflow = report.docScrollWidth > report.innerWidth + 1
        const ok = !overflow && report.clipped.length === 0
        cases.push({ locale, dir, width, ok, overflow, ...report, shot })
        if (!ok) failures.push({ locale, width, overflow, clipped: report.clipped })
      }
    }
  } finally {
    await browser.close()
  }

  const summary = {
    ran_at: new Date().toISOString(),
    browser: executablePath ?? 'playwright bundled chromium',
    out: OUT,
    cases: cases.map(
      ({
        locale,
        width,
        ok,
        overflow,
        docScrollWidth,
        innerWidth,
        panelWidth,
        direction,
        clipped,
        shot,
      }) => ({
        locale,
        width,
        ok,
        overflow,
        docScrollWidth,
        innerWidth,
        panelWidth,
        direction,
        clipped: clipped.length,
        shot,
      }),
    ),
  }
  writeFileSync(join(OUT, 'report.json'), JSON.stringify(summary, null, 2))
  console.log(JSON.stringify(summary, null, 2))

  if (failures.length) {
    console.error(`\nCLIPPING: ${failures.length} case(s) failed`)
    for (const f of failures) console.error(JSON.stringify(f, null, 2))
    process.exit(1)
  }
  console.log('\nno clipping in any case')
}

main().catch((err) => {
  console.error(err)
  process.exit(2)
})
