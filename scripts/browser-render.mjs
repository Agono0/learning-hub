#!/usr/bin/env node
/**
 * Render a component from this tree in real Chromium, press real keys, and exit non-zero if what
 * a person would see or feel stops being true.
 *
 * Why this exists: happy-dom answers neither "which way does this text run" (it returns `ltr` for
 * everything, even an explicit `dir="rtl"`) nor "did the box scroll" (it has no layout, so
 * scrollHeight and scrollTop stay 0). Those are exactly the questions an RTL or keyboard fix turns
 * on, and they are answerable here in a real browser.
 *
 * Usage:
 *   node scripts/browser-render.mjs <spec.mjs> [<spec.mjs> ...] [--out DIR] [--headed]
 *
 * A spec is a module with a default export:
 *   {
 *     entry: 'apps/web/tests/browser/entries/table-block.tsx',  // path from the repo root
 *     viewport: { width: 1000, height: 900 },
 *     // Optional, for an entry that reaches a Node-only package through a barrel: keep it out of
 *     // the browser bundle (a dynamic import that is never called then stays unloaded) and add any
 *     // alias the entry needs on top of `@`.
 *     external: ['better-sqlite3'],
 *     alias: { 'some-package': 'apps/web/tests/browser/entries/some-stub.ts' },
 *     steps: [
 *       { name: 'what a reader does', run: async ({ page, check }) => { ... } },
 *     ],
 *   }
 *
 * Environment: BROWSER_RENDER_CHROME=/path/to/chrome overrides the browser binary; unset, the
 * Playwright-managed Chromium is used.
 *
 * A step also receives `outDir`, the folder its screenshots go to, for files it writes itself.
 *
 * `check(condition, message)` records a failure and keeps going, so one run reports every broken
 * assertion instead of the first. Screenshots land in <out>/<spec>/<step>.png (default out:
 * .artifacts/browser-render) whether the step passed or failed.
 */
import { createServer } from 'node:http'
import { mkdirSync, readFileSync, rmSync, existsSync } from 'node:fs'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { build } from 'esbuild'
import { chromium } from '@playwright/test'

const repoRoot = path.resolve(import.meta.dirname, '..')
const args = process.argv.slice(2)
const specs = args.filter((a) => !a.startsWith('--'))
const outFlag = args.indexOf('--out')
const outRoot =
  outFlag >= 0
    ? path.resolve(args[outFlag + 1])
    : path.join(repoRoot, '.artifacts', 'browser-render')
const headed = args.includes('--headed')

if (specs.length === 0) {
  console.error('usage: node scripts/browser-render.mjs <spec.mjs> [--out DIR] [--headed]')
  process.exit(2)
}

const MIME = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.png': 'image/png',
}

/** Bundles the spec's entry and serves it, so the page is a real origin and modules load. */
async function serve(entry, options = {}) {
  const dir = mkdtempSync(path.join(tmpdir(), 'browser-render-'))
  const alias = { '@': path.join(repoRoot, 'apps/web/src') }
  for (const [from, to] of Object.entries(options.alias ?? {})) {
    alias[from] = path.resolve(repoRoot, to)
  }
  await build({
    entryPoints: [path.resolve(repoRoot, entry)],
    outfile: path.join(dir, 'bundle.js'),
    bundle: true,
    jsx: 'automatic',
    loader: { '.tsx': 'tsx', '.ts': 'ts' },
    alias,
    external: options.external ?? [],
    define: { 'process.env.NODE_ENV': '"development"' },
    // A page that reads `process.env.NEXT_PUBLIC_*` (the transport does) needs `process` to exist in
    // the browser. The render-preview build has the same stub; without it the page throws
    // "process is not defined" before React mounts and the run only shows a selector timeout.
    banner: {
      js: 'var process={env:{NODE_ENV:"development"},platform:"browser",version:"",cwd:function(){return "/"}};var global=globalThis;',
    },
    logLevel: 'warning',
  })
  // The entry renders into #root; this page is the smallest thing that can host it.
  const html =
    '<!doctype html><html><head><meta charset="utf-8"><title>browser-render</title></head>' +
    '<body style="margin:0"><div id="root"></div><script type="module" src="/bundle.js"></script></body></html>'
  const server = createServer((req, res) => {
    const name = (req.url ?? '/').split('?')[0]
    if (name === '/' || name === '/index.html') {
      res.writeHead(200, { 'content-type': 'text/html' })
      res.end(html)
      return
    }
    // Chromium asks every origin for /favicon.ico and logs a console error on a 404. Measured:
    // that request was the only 404 any spec produced. A 204 answers it without hiding anything,
    // because every other missing file still 404s and still fails the run.
    if (name === '/favicon.ico') {
      res.writeHead(204).end()
      return
    }
    const file = path.join(dir, path.basename(name))
    if (!existsSync(file)) {
      res.writeHead(404).end()
      return
    }
    res.writeHead(200, { 'content-type': MIME[path.extname(file)] ?? 'application/octet-stream' })
    res.end(readFileSync(file))
  })
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  const port = server.address().port
  return {
    url: `http://127.0.0.1:${port}/`,
    close: () => {
      server.close()
      rmSync(dir, { recursive: true, force: true })
    },
  }
}

const slug = (s) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 60)
let failures = 0

// BROWSER_RENDER_CHROME: path to a Chromium/Chrome binary. Unset, Playwright uses its own download
// (`npx playwright install chromium`). Set it on a machine that has Chrome but not that download.
const executablePath = process.env.BROWSER_RENDER_CHROME || undefined
const browser = await chromium.launch({ headless: !headed, executablePath })
try {
  for (const specPath of specs) {
    const spec = (await import(pathToFileURL(path.resolve(repoRoot, specPath)).href)).default
    const name = path.basename(specPath).replace(/\.mjs$/, '')
    const outDir = path.join(outRoot, name)
    mkdirSync(outDir, { recursive: true })
    const site = await serve(spec.entry, spec)
    const page = await browser.newPage({ viewport: spec.viewport ?? { width: 1000, height: 900 } })
    const consoleErrors = []
    const consoleWarnings = []
    page.on('console', (m) => {
      if (m.type() === 'error') consoleErrors.push(m.text())
      if (m.type() === 'warning') consoleWarnings.push(m.text())
    })
    page.on('pageerror', (e) => consoleErrors.push(String(e)))
    page.on('requestfailed', (r) =>
      consoleErrors.push(`request failed: ${r.url()} ${r.failure()?.errorText ?? ''}`),
    )

    console.log(`\n${name}  (${spec.entry})`)
    await page.goto(site.url, { waitUntil: 'load' })
    try {
      await page.waitForSelector('#root > *')
    } catch (error) {
      // A bare timeout says nothing about why the page did not mount, and the run that produced it is
      // the only one that can see the reason. Report the page errors, the failed requests and the DOM
      // as it stood at the timeout instead of a stack trace about a selector.
      const dom = await page
        .evaluate(() => ({
          root: document.getElementById('root')?.innerHTML ?? '(no #root)',
          body: document.body?.innerHTML?.slice(0, 2000) ?? '',
        }))
        .catch(() => ({ root: '(evaluate failed)', body: '' }))
      console.log('  FAIL  the page never mounted (#root has no children)')
      for (const line of [...consoleErrors, ...consoleWarnings]) console.log(`          ${line}`)
      console.log(`          #root: ${dom.root.slice(0, 1200)}`)
      console.log(`          body: ${dom.body.slice(0, 1200)}`)
      throw error
    }

    for (const step of spec.steps) {
      const problems = []
      const check = (condition, message) => {
        if (!condition) problems.push(message)
      }
      try {
        await step.run({ page, check, outDir })
      } catch (error) {
        problems.push(`threw: ${error instanceof Error ? error.message : String(error)}`)
      }
      const file = path.join(outDir, `${slug(step.name)}.png`)
      await page.screenshot({ path: file, fullPage: true })
      if (problems.length === 0) {
        console.log(`  ok    ${step.name}`)
      } else {
        failures += problems.length
        console.log(`  FAIL  ${step.name}`)
        for (const problem of problems) console.log(`          ${problem}`)
      }
      console.log(`          ${file}`)
    }

    if (consoleErrors.length > 0) {
      failures += consoleErrors.length
      console.log(`  FAIL  the page logged ${consoleErrors.length} error(s):`)
      for (const message of consoleErrors.slice(0, 5)) console.log(`          ${message}`)
    }

    await page.close()
    site.close()
  }
} finally {
  await browser.close()
}

console.log(failures === 0 ? '\nall steps passed' : `\n${failures} problem(s)`)
process.exit(failures === 0 ? 0 : 1)
