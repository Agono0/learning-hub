#!/usr/bin/env node
/**
 * Cold-start measurement for the webview bundle.
 *
 * WHAT THIS MEASURES, AND WHAT IT CANNOT
 * --------------------------------------
 * It serves the Tauri static export (`apps/web/.next-tauri`, the exact bundle that ships inside
 * the Android APK) to Chromium, launches it with an empty HTTP cache and a throttled CPU, and
 * reports the phase marks the app records in `window.__lhStartup` (see
 * apps/web/src/lib/startup-timing.ts).
 *
 * That covers everything the webview does: download + parse + execute of the entry bundle,
 * hydration, the i18n catalog chunk, the hub worker's boot (sqlite-wasm, OPFS pool, database open
 * with its schema ensure and migrations), the first API answer, and the first dashboard paint.
 *
 * It does NOT cover: the Tauri/Rust side of the process start (process fork, Android activity
 * creation, WebView instantiation, asset extraction from the APK), nor the Android splash screen,
 * nor the native plugin calls the shell mediates. Those need a real device build. Numbers from here
 * are a lower bound on the phone's cold start, and the honest statement is "webview phase only".
 *
 * Runs share one persistent browser profile on purpose: run 1 opens a brand-new database (first
 * install), runs 2+ open the database that run 1 created (the case the user complained about:
 * "the first time I open it after closing it").
 *
 * Usage:
 *   node scripts/perf/startup.mjs                 # 5 runs, 4x CPU throttle
 *   node scripts/perf/startup.mjs --runs 3 --cpu 6
 *   node scripts/perf/startup.mjs --json          # machine-readable
 */
import { createServer } from 'node:http'
import { createReadStream, existsSync, statSync, rmSync, mkdtempSync } from 'node:fs'
import { extname, join, normalize, resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { tmpdir } from 'node:os'
import { chromium } from 'playwright'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..')
const dist = join(root, 'apps/web/.next-tauri')

const argv = process.argv.slice(2)
const flag = (name, fallback) => {
  const i = argv.indexOf(`--${name}`)
  return i === -1 ? fallback : argv[i + 1]
}
const runs = Number(flag('runs', 5))
const cpu = Number(flag('cpu', 4))
const asJson = argv.includes('--json')
const verbose = argv.includes('--verbose')
const setup = !argv.includes('--no-setup')

if (!existsSync(join(dist, 'index.html'))) {
  console.error(`No static export at ${dist}. Build it first: node scripts/tauri-web.mjs build`)
  process.exit(1)
}

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json',
  '.wasm': 'application/wasm',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8',
  '.map': 'application/json',
}

/** Minimal static file server: the export is a directory of files, exactly like the APK assets. */
function serve(dir) {
  const server = createServer((req, res) => {
    const url = new URL(req.url ?? '/', 'http://localhost')
    let path = normalize(decodeURIComponent(url.pathname)).replace(/^(\.\.[/\\])+/, '')
    let file = join(dir, path)
    if (!file.startsWith(dir)) {
      res.writeHead(403).end()
      return
    }
    if (existsSync(file) && statSync(file).isDirectory()) file = join(file, 'index.html')
    if (!existsSync(file) && existsSync(`${file}.html`)) file = `${file}.html`
    if (!existsSync(file)) {
      // Static export: unknown paths are 404s, not SPA fallbacks (Tauri serves the same way).
      res.writeHead(404, { 'content-type': 'text/plain' }).end('not found')
      return
    }
    const size = statSync(file).size
    res.writeHead(200, {
      'content-type': MIME[extname(file)] ?? 'application/octet-stream',
      'content-length': size,
      // No caching headers on purpose: the harness clears the cache itself, and a stale HTTP
      // cache would hide exactly what it is measuring.
      'cache-control': 'no-store',
    })
    createReadStream(file).pipe(res)
  })
  return new Promise((done) => server.listen(0, '127.0.0.1', () => done(server)))
}

const median = (xs) => {
  const s = [...xs].sort((a, b) => a - b)
  const mid = Math.floor(s.length / 2)
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2
}

const PHASES = [
  ['client.eval', 'entry bundle eval'],
  ['hydrate', 'hydration'],
  ['catalog.start', 'catalog chunk start'],
  ['catalog.ready', 'catalog chunk ready'],
  ['worker.start', 'hub worker spawn'],
  ['worker.ready', 'hub worker ready (db open)'],
  ['dashboard.data', 'dashboard data arrived'],
  ['dashboard.error', 'dashboard FAILED'],
]

async function main() {
  const server = await serve(dist)
  const url = `http://127.0.0.1:${server.address().port}/`
  const profile = mkdtempSync(join(tmpdir(), 'lh-startup-'))

  const browser = await chromium.launchPersistentContext(profile, {
    executablePath: process.env.LH_CHROME ?? '/usr/bin/google-chrome',
    headless: true,
    viewport: { width: 412, height: 915 },
    deviceScaleFactor: 2.6,
    isMobile: true,
    hasTouch: true,
    serviceWorkers: 'block',
    args: ['--no-proxy-server', '--disable-dev-shm-usage', '--no-first-run'],
  })

  const results = []
  for (let i = 0; i < runs; i++) {
    const page = await browser.newPage()
    const cdp = await page.context().newCDPSession(page)
    await cdp.send('Network.enable')
    await cdp.send('Network.setCacheDisabled', { cacheDisabled: true })
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: cpu })

    if (i === 0 && setup) {
      // First install: the app opens its own set-up screen (there is no owner yet). Click through
      // it the way a person does, so the measured runs are an app that is already set up — the
      // case the user described ("the first time I open it after closing it").
      await page.goto(url, { waitUntil: 'commit', timeout: 120_000 })
      const dialog = page.locator('[role="dialog"] button').first()
      try {
        await dialog.waitFor({ state: 'visible', timeout: 60_000 })
        await dialog.click()
        await page.waitForFunction(() => !!window.__lhStartup?.marks['dashboard.data'], undefined, {
          timeout: 60_000,
        })
      } catch {
        // Already set up (second harness invocation against the same profile) — nothing to do.
      }
      await page.close()
      continue
    }

    const started = Date.now()
    await page.goto(url, { waitUntil: 'commit', timeout: 120_000 })
    let timedOut = false
    try {
      await page.waitForFunction(
        () => {
          const s = window.__lhStartup
          return !!s && ('dashboard.data' in s.marks || 'dashboard.error' in s.marks)
        },
        undefined,
        { timeout: 120_000 },
      )
    } catch {
      timedOut = true
    }
    // Let the commit that carries the data reach the screen: two frames.
    await page.evaluate(
      () =>
        new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(() => done(null)))),
    )
    const wall = Date.now() - started

    const data = await page.evaluate(() => {
      const s = window.__lhStartup ?? { marks: {}, worker: {} }
      const nav = performance.getEntriesByType('navigation')[0]
      const paints = Object.fromEntries(
        performance
          .getEntriesByType('paint')
          .map((p) => [p.name, Math.round(p.startTime * 10) / 10]),
      )
      const res = performance.getEntriesByType('resource')
      const byType = {}
      let jsBytes = 0
      let jsCount = 0
      const chunkHits = new Map()
      for (const r of res) {
        const type = r.initiatorType || 'other'
        byType[type] = (byType[type] ?? 0) + (r.transferSize || 0)
        if (/\.js(\?|$)/.test(r.name)) {
          jsBytes += r.decodedBodySize || r.transferSize || 0
          jsCount++
          const m = r.name.match(/_next\/static\/chunks\/([^/?]+)\.js/)
          if (m) chunkHits.set(m[1], Math.round((r.decodedBodySize || 0) / 1024))
        }
      }
      const cutoff = s.marks['dashboard.data'] ?? Infinity
      let jsBefore = 0
      let jsBeforeCount = 0
      const early = []
      for (const r of res) {
        if (!/\.js(\?|$)/.test(r.name)) continue
        if (r.startTime <= cutoff) {
          jsBefore += r.decodedBodySize || r.transferSize || 0
          jsBeforeCount++
          early.push([
            r.name.split('/').pop(),
            Math.round(r.startTime),
            Math.round((r.decodedBodySize || 0) / 1024),
          ])
        }
      }
      early.sort((a, b) => b[2] - a[2])
      const chunks = [...chunkHits.entries()]
        .sort((a, b) => b[1] - a[1])
        .slice(0, 8)
        .map(([name, kb]) => `${name} ${kb}kB`)
      return {
        marks: s.marks,
        worker: s.worker ?? {},
        paints,
        nav: nav
          ? {
              responseEnd: Math.round(nav.responseEnd * 10) / 10,
              domContentLoaded: Math.round(nav.domContentLoadedEventEnd * 10) / 10,
              loadEvent: Math.round(nav.loadEventEnd * 10) / 10,
              transferSize: nav.transferSize,
              decodedBodySize: nav.decodedBodySize,
            }
          : null,
        jsBytes,
        jsCount,
        chunks,
        jsBefore,
        jsBeforeCount,
        early: early.slice(0, 10),
        byType,
      }
    })

    results.push({ run: i + 1, fresh: i === 0, timedOut, wall, ...data })
    await page.close()
  }

  await browser.close()
  server.close()
  rmSync(profile, { recursive: true, force: true })

  if (asJson) {
    console.log(JSON.stringify({ runs: results, cpu, url }, null, 2))
    return
  }

  console.log(`\nCold start of the webview bundle — ${url}`)
  console.log(`CPU throttle ${cpu}x, empty HTTP cache, ${runs} run(s); run 1 = new database\n`)

  for (const r of results) {
    const label = r.fresh ? 'run 1 (new DB)' : `run ${r.run}`
    console.log(`${label}: ${r.wall} ms wall${r.timedOut ? ' (TIMED OUT)' : ''}`)
    for (const [key, name] of PHASES) {
      if (key in r.marks) console.log(`   ${String(r.marks[key]).padStart(8)} ms  ${name}`)
    }
    const w = r.worker
    if (w && Object.keys(w).length) {
      console.log(
        `   worker: modules ${w.modules ?? '?'} | wasm ${w.wasm ?? '?'} | opfs ${w.opfs ?? '?'} | db ${w.db ?? '?'} | plugins ${w.plugins ?? '?'} | total ${w.total ?? '?'} ms`,
      )
    }
    console.log(
      `   first paint ${r.paints['first-paint'] ?? '?'} ms | FCP ${r.paints['first-contentful-paint'] ?? '?'} ms | JS ${r.jsCount} files, ${(r.jsBytes / 1024 / 1024).toFixed(2)} MB decoded`,
    )
    if (verbose && r.chunks?.length) console.log(`   largest chunks: ${r.chunks.join(' | ')}`)
    console.log(
      `   JS before first data: ${r.jsBeforeCount} files, ${(r.jsBefore / 1024 / 1024).toFixed(2)} MB`,
    )
    if (verbose && r.early?.length)
      console.log(
        `   first requests: ${r.early.map(([n, t, kb]) => `${n}@${t}ms ${kb}kB`).join(' | ')}`,
      )
  }

  const warm = results.filter((r) => !r.fresh && !r.timedOut)
  if (warm.length) {
    console.log('\nMedian over warm runs (existing database):')
    for (const [key, name] of PHASES) {
      const xs = warm.map((r) => r.marks[key]).filter((x) => typeof x === 'number')
      if (xs.length) console.log(`   ${String(median(xs)).padStart(8)} ms  ${name}`)
    }
    const totals = warm.map((r) => r.marks['dashboard.data']).filter((x) => typeof x === 'number')
    if (totals.length)
      console.log(`   ${String(median(totals)).padStart(8)} ms  TOTAL to dashboard data`)
    const wd = warm.map((r) => r.worker?.db).filter((x) => typeof x === 'number')
    if (wd.length) console.log(`   ${String(median(wd)).padStart(8)} ms  database open (worker)`)
  }
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
