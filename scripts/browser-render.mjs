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
 * Every screenshot a step takes through `page` is taken after the page stops moving: the step's
 * `page` is the real page with `screenshot` waiting for running transitions and animations to end
 * first. Without that wait, a step that switches theme and shoots in the next statement captures a
 * frame of the colour transition, which reads as a contrast defect the product does not have.
 *
 * The page also wears the app's shell palette (see `shellPalette`): a dark render with no
 * `data-theme` is the calm palette, not the app's atelier.
 *
 * `check(condition, message)` records a failure and keeps going, so one run reports every broken
 * assertion instead of the first. Screenshots land in <out>/<spec>/<step>.png (default out:
 * .artifacts/browser-render) whether the step passed or failed.
 *
 * `waitFor(page, { read, ok, expected })` waits for a state and, when the page never reaches it,
 * throws with the value it did reach. A bare `page.waitForFunction` throws `Timeout 15000ms
 * exceeded`, which names nothing, and the `check` calls that carry the real wording sit after the
 * wait, so a red from one of those reads as a hang rather than as the behaviour it lost (#5165).
 */
import { createServer } from 'node:http'
import { copyFileSync, mkdirSync, readFileSync, rmSync, existsSync } from 'node:fs'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { build } from 'esbuild'
import { BROWSER_BUNDLE } from '../apps/web/render-preview/bundle-contract.mjs'
import { chromium } from '@playwright/test'

/**
 * Wait for the page to reach a state, and on timeout say what it reached instead.
 *
 * `read` runs in the page and returns the observed value; `ok` says whether that value is the state
 * the step waits for. `read` is serialised into the page, so it may not close over a variable
 * here; `ok` runs in this process.
 */
async function waitFor(page, { read, ok, expected, timeout = 15_000 }) {
  const deadline = Date.now() + timeout
  let observed
  for (;;) {
    observed = await page.evaluate(read)
    if (ok(observed)) return observed
    if (Date.now() >= deadline) break
    await page.waitForTimeout(100)
  }
  throw new Error(
    `waited ${timeout}ms for ${expected}; the page reports ${JSON.stringify(observed)}`,
  )
}

const repoRoot = path.resolve(import.meta.dirname, '..')
const args = process.argv.slice(2)
// `--out` takes a value, and the spec filter below drops flags but keeps whatever follows one. So the
// output directory was landing in the spec list and being imported as a module: the boards run died
// with ERR_UNSUPPORTED_DIR_IMPORT on `.artifacts/boards-shell` before a page ever loaded. Keep the
// flag's value out of the spec list, and refuse a flag with nothing after it.
const outFlag = args.indexOf('--out')
const outValueIndex = outFlag >= 0 ? outFlag + 1 : -1
if (outFlag >= 0 && (args[outValueIndex] === undefined || args[outValueIndex].startsWith('--'))) {
  console.error('--out needs a directory')
  process.exit(2)
}
const specs = args.filter((a, i) => !a.startsWith('--') && i !== outValueIndex)
const outRoot =
  outFlag >= 0
    ? path.resolve(args[outValueIndex])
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

/**
 * The palette the page is rendered in. `apps/web/app/layout.tsx` renders `<html class="dark"
 * data-theme="atelier">` and its pre-paint script leaves the stored palette (or `atelier`) there, so
 * the app's own dark is atelier's terracotta `#a9583e`. A dark render with no `data-theme` is the
 * *calm* palette, indigo `#4f46e5` - a real palette, but not the one the app shows, and a lane
 * reconciling a computed token against it would be reconciling two different apps. A spec's
 * `palette` overrides the default.
 */
let shellPalette = 'atelier'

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
    // The contract both render harnesses share (render-preview/bundle-contract.mjs): jsx, the
    // `process` stub, the `.svg` loader. esbuild infers `.tsx`/`.ts` from the extension.
    ...BROWSER_BUNDLE,
    alias,
    external: options.external ?? [],
    logLevel: 'warning',
  })
  // The entry renders into #root; this page is the smallest thing that can host it, wearing the
  // shell's own attributes so the tokens, the palette and `color-scheme` are the app's.
  // A spec may name stylesheets to link. Without one the entry renders as unstyled DOM: the
  // component classes are all Tailwind and tokens from app/globals.css, and a bundle of a
  // component on its own carries none of them.
  const links = (options.css ?? [])
    .map((cssPath, index) => {
      const name = `style-${index}.css`
      copyFileSync(path.resolve(repoRoot, cssPath), path.join(dir, name))
      return `<link rel="stylesheet" href="/${name}">`
    })
    .join('')
  // `process` is not defined in a browser, and Next's client modules read `process.env.__NEXT_*`
  // and call `process.emit` at module scope. Without this shim the bundle throws
  // `ReferenceError: process is not defined` during evaluation, before React mounts, so every spec
  // fails with an empty #root whatever it tests. Measured: the control spec failed the same way as
  // the real one until this existed.
  const shim =
    '<script>window.process={env:{},emit(){},on(){},off(){},removeListener(){},browser:true,version:""}</script>'
  const html =
    `<!doctype html><html class="dark" data-theme="${shellPalette}" style="color-scheme:dark">` +
    '<head><meta charset="utf-8"><title>browser-render</title>' +
    shim +
    links +
    '</head>' +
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

/**
 * Wait until the page stops moving, so a screenshot shows the colours the page settles at instead of
 * one frame of a colour transition.
 *
 * Measured on apps/web/tests/browser/boards-shell.mjs: the step toggles `.dark` on <html> and shoots
 * in the next statement. Every element carrying `transition-colors` was still interpolating its
 * 150ms colour change, so the dark screenshot showed light-mode ink on a dark pill and looked like a
 * contrast bug in the product. Read from the live page at that moment, the selected view tab
 * computed `oklab(0.681 …)`; 600ms later, with the transition over, the same element computed
 * `oklab(0.963 …)`. The tokens resolved to their dark values the whole time - the picture was a
 * frame of the animation, and a render that shows one is a render that lies.
 *
 * Waiting is cheaper than asking every spec to sleep, and it costs one animation frame when nothing
 * is animating. Capped at a second: a step may deliberately animate something long, and a stuck
 * animation must not hang the run.
 */
async function settle(page) {
  await page.evaluate(async () => {
    const running = document.getAnimations().filter((animation) => {
      const timing = animation.effect?.getComputedTiming()
      return (
        animation.playState === 'running' && timing !== undefined && timing.endTime !== Infinity
      )
    })
    await Promise.race([
      Promise.all(running.map((animation) => animation.finished.catch(() => undefined))),
      new Promise((resolve) => setTimeout(resolve, 1000)),
    ])
  })
}

/**
 * The page a step receives: the real one, except `screenshot` settles first. A step that writes its
 * own screenshots therefore cannot capture a transition frame, and no spec has to know this exists.
 */
function settledPage(page) {
  return new Proxy(page, {
    get(target, property) {
      if (property === 'screenshot') {
        return async (options) => {
          await settle(target)
          return target.screenshot(options)
        }
      }
      const value = Reflect.get(target, property)
      return typeof value === 'function' ? value.bind(target) : value
    },
  })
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
    shellPalette = spec.palette ?? 'atelier'
    const site = await serve(spec.entry, spec)
    const page = await browser.newPage({ viewport: spec.viewport ?? { width: 1000, height: 900 } })
    const consoleErrors = []
    page.on('console', (m) => {
      if (m.type() === 'error') consoleErrors.push(m.text())
    })
    page.on('pageerror', (e) => consoleErrors.push(String(e)))

    console.log(`\n${name}  (${spec.entry})`)
    await page.goto(site.url, { waitUntil: 'load' })
    await page.waitForSelector('#root > *')

    const stepPage = settledPage(page)
    for (const step of spec.steps) {
      const problems = []
      const check = (condition, message) => {
        if (!condition) problems.push(message)
      }
      try {
        await step.run({ page: stepPage, check, outDir, waitFor })
      } catch (error) {
        problems.push(`threw: ${error instanceof Error ? error.message : String(error)}`)
      }
      const file = path.join(outDir, `${slug(step.name)}.png`)
      await settle(page)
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
