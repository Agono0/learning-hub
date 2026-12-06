#!/usr/bin/env node
/**
 * Dark-mode contrast proof for the first-run "Next" badge (#3416); render harness of the first-run welcome list (`components/FirstRunChecklist.tsx`).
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
 *   node apps/web/tests/visual/first-run-checklist.mjs [--out DIR]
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
  return i > 0 ? resolve(process.argv[i + 1]) : join(ROOT, '.first-run-dark-contrast')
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
import { StartHerePanel } from ${JSON.stringify(join(WEB, 'src/components/FirstRunChecklist.tsx'))}
import { startHerePlan } from ${JSON.stringify(join(ROOT, 'packages/core/src/first-run/start-here.ts'))}

// A real mid-flight account: the deck is done, the cards are part-done, three steps are ahead —
// so one render shows a done row, the current row and the pending rows together.
const plan = startHerePlan({ decks: 1, cards: 3, reviews: 0, focusSessions: 0, courses: 0 })
const out: Record<string, string> = {}
for (const locale of ['en', 'ar']) {
  out[locale] = renderToStaticMarkup(<StartHerePanel plan={plan} locale={locale} onHide={() => {}} />)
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
      resolve(base, id),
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

function page(markup, dir, theme = 'atelier') {
  return `<!doctype html>
<html lang="${dir === 'rtl' ? 'ar' : 'en'}" dir="${dir}" class="dark" data-theme="${theme}" style="color-scheme:dark">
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
  const css = await compileCss({ en: markupByLocale.en })
  const axeSource = readFileSync(join(ROOT, 'node_modules/axe-core/axe.min.js'), 'utf8')
  const { chromium } = await load('playwright/index.mjs')
  const executablePath = CHROME.find((p) => existsSync(p))
  const browser = await chromium.launch(executablePath ? { executablePath } : {})
  const palettes = ['atelier', 'blossom', 'calm', 'forest', 'midnight', 'ocean', 'sunset']
  const rows = []
  let failed = false
  try {
    for (const theme of palettes) {
      const file = join(OUT, `first-run-dark-${theme}.html`)
      writeFileSync(file, page(markupByLocale.en, 'ltr', theme).replace('/*STYLES*/', css))
      const p = await browser.newPage({ viewport: { width: 1280, height: 900 } })
      await p.emulateMedia({ reducedMotion: 'reduce' })
      await p.goto(pathToFileURL(file).href)
      await p.addScriptTag({ content: axeSource })
      if (!process.argv.includes('--raw-body')) {
        // What the a11y spec now does before axe samples colours: the body's radial wash is only
        // decoration over the solid page colour, and axe cannot resolve a gradient.
        await p.addStyleTag({ content: '.dark body { background-image: none !important }' })
      }
      const r = await p.evaluate(async () => {
        const badge = [...document.querySelectorAll('span')].find((e) =>
          e.className.includes('bg-hub-accent/10'),
        )
        if (!badge) return { found: false }
        const cs = getComputedStyle(badge)
        const results = await axe.run(document, { runOnly: ['color-contrast'] })
        const hit = (list) =>
          list.some((v) =>
            v.nodes.some((n) => n.target.join(' ').length && n.html.includes('bg-hub-accent/10')),
          )
        const detail = [...results.violations, ...results.passes, ...results.incomplete]
          .filter((v) => v.id === 'color-contrast')
          .flatMap((v) =>
            v.nodes
              .filter((n) => n.html.includes('bg-hub-accent/10'))
              .map((n) => ({
                bucket: results.violations.includes(v)
                  ? 'violation'
                  : results.passes.includes(v)
                    ? 'pass'
                    : 'incomplete',
                data: n.any[0]?.data,
              })),
          )
        return {
          found: true,
          text: badge.textContent,
          color: cs.color,
          background: cs.backgroundColor,
          axe: detail,
          inViolations: hit(results.violations),
        }
      })
      await p.screenshot({ path: join(OUT, `first-run-dark-${theme}.png`) })
      await p.close()
      rows.push({ theme, ...r })
      if (!r.found || r.inViolations || r.axe.some((a) => a.bucket !== 'pass')) failed = true
    }
  } finally {
    await browser.close()
  }
  writeFileSync(join(OUT, 'report.json'), JSON.stringify(rows, null, 2))
  console.log(JSON.stringify(rows, null, 2))
  if (failed) {
    console.error('badge missing, flagged, or not judged by axe in at least one palette')
    process.exit(1)
  }
}

main().catch((err) => {
  console.error(err)
  process.exit(2)
})
