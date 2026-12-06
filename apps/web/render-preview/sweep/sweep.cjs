#!/usr/bin/env node
/**
 * Render sweep: every page in apps/web, at 360 and 1280, in light and dark.
 *
 *   node render-preview/sweep/sweep.cjs [--pages=a,b,c] [--limit=N] [--from=N] [--all] [--shoot]
 *
 * For each app/**\/page.tsx that is a client component it writes an entry that mounts the page's
 * default export, bundles it with esbuild against the harness stubs, and (with --shoot) opens the
 * html in Chromium four times and records what the page did: console errors, an empty render, and
 * the computed colours of the shell. A page that cannot bundle is recorded with the bundler's own
 * message, never dropped: a page the sweep could not try is reported as untried, not as fine.
 */
const fs = require('node:fs')
const path = require('node:path')
const { execFileSync } = require('node:child_process')
const { pathToFileURL } = require('node:url')

const web = path.resolve(__dirname, '..', '..')
const preview = path.join(web, 'render-preview')
const gen = path.join(__dirname, 'gen')
const shots = '/downloads/sweep'
fs.mkdirSync(gen, { recursive: true })
fs.mkdirSync(shots, { recursive: true })

/**
 * A browser throw, or only a log? `crashed` is the property a verdict is read for, so it may only
 * count a `pageerror`. The runner already prefixes those (`pageerror: ` in `shoot`), which is what
 * this keys on; anything else in `errors` is a console.error a page chose to write.
 */
function isPageError(message) {
  return String(message).startsWith('pageerror:')
}

const args = Object.fromEntries(
  process.argv.slice(2).map((a) => {
    const m = a.match(/^--([^=]+)(?:=(.*))?$/)
    return m ? [m[1], m[2] ?? true] : [a, true]
  }),
)

function listPages() {
  const out = []
  const walk = (dir) => {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, e.name)
      if (e.isDirectory()) walk(p)
      else if (e.name === 'page.tsx') out.push(p)
    }
  }
  walk(path.join(web, 'app'))
  return out.sort()
}

/**
 * `--state=<name>` photographs a page in one of its states instead of its default one. The state is
 * a file in `states/<name>.json`:
 *   storage        localStorage keys to seed
 *   fail           API paths the stub transport rejects (a failing load)
 *   battery        navigator.getBattery() level 0..1, with `charging` (default false)
 *   viewports      [[width, height], ...] instead of 1280 by 900 and 360 by 800 (a viewport with a
 *                  height other than the default is named `WxH` in the baseline)
 *   expectText     strings the page must show; the baseline records whether each one was found
 * The rows carry `state`. Several states are added to one baseline with `--baseline-merge`.
 */
const stateName = args.state ? String(args.state) : ''
const state = stateName
  ? JSON.parse(fs.readFileSync(path.join(__dirname, 'states', `${stateName}.json`), 'utf8'))
  : null

const all = listPages()
let pages = all
if (args.pages) {
  const wanted = String(args.pages).split(',')
  pages = all.filter((p) => wanted.some((w) => p.includes(w)))
}
if (args.from) pages = pages.slice(Number(args.from))
if (args.limit) pages = pages.slice(0, Number(args.limit))

const banner =
  'var process={env:{NODE_ENV:"development"},platform:"browser",version:"",cwd:function(){return "/"}};var global=globalThis;'

function slugOf(page) {
  return (
    path.relative(path.join(web, 'app'), path.dirname(page)).replace(/[^a-zA-Z0-9]+/g, '-') ||
    'root'
  )
}

/**
 * A server page that only wraps one client component cannot be mounted itself. Naming that child
 * here mounts it instead, and the row says so (`mounted`), so the sweep tries the route's real UI
 * rather than reporting it as untried.
 */
const CLIENT_CHILD = {
  'app/reading/book/[id]/page.tsx': {
    file: 'ReaderBookRoute.tsx',
    name: 'ReaderBookRoute',
    params: { id: '1' },
  },
  // /reading/[id] is the same shape: a server file the native export needs for its dynamic segment,
  // wrapping the client reader. Its client half lives in `src/ui`, not beside the page, so the path
  // climbs out of the route directory (three levels to apps/web). The id goes in as a param because
  // the component reads `useParams()`; without it the reader reports "not found" and the row would
  // be a picture of the error state.
  'app/reading/[id]/page.tsx': {
    file: '../../../src/ui/ReadingSourceView.tsx',
    name: 'ReadingSourceView',
    params: { id: '1' },
  },
}

function clientChildOf(page) {
  const rel = path.relative(web, page).replace(/\\/g, '/')
  const child = CLIENT_CHILD[rel]
  return child ? { ...child, file: path.join(path.dirname(page), child.file) } : null
}

// The real layout mounts LocaleBootstrap, which loads the stored locale's catalog chunk. Without
// it the sweep renders every page in English under an Arabic state: CATALOGS.ar stays empty and the
// fallback chain answers with English, with no raw key to give it away.
function writeEntry(page, slug) {
  const child = clientChildOf(page)
  const rel = path.relative(gen, child ? child.file : page).replace(/\\/g, '/')
  const importLine = child
    ? `import { ${child.name} as Page } from '${rel}'`
    : `import Page from '${rel}'`
  const src = `import React from 'react'
import { createRoot } from 'react-dom/client'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { LocaleBootstrap } from '../../../src/components/LocaleBootstrap'
import { GlobalTimerProvider } from '../../../src/lib/use-global-timer'
${importLine}

${state && state.lang === 'ar' ? "import { ar as __ar } from '@learning-hub/core/i18n/catalogs/ar'\nimport { registerCatalog as __reg } from '@learning-hub/core/i18n/catalogs/registry'\n__reg('ar', __ar)\n" : ''}
const client = new QueryClient({
  defaultOptions: { queries: { retry: false, staleTime: Infinity, gcTime: Infinity } },
})

const el = document.getElementById('root') as HTMLElement
try {
  createRoot(el).render(
    <QueryClientProvider client={client}>
      {/* The app mounts the one focus timer above every route (components/Providers.tsx); a page
          that reads it is mounted the same way here, or it would report the missing provider. */}
      <GlobalTimerProvider>
        <LocaleBootstrap />
        <Page />
      </GlobalTimerProvider>
    </QueryClientProvider>,
  )
} catch (e) {
  el.textContent = 'MOUNT_THREW: ' + String(e)
}
`
  const file = path.join(gen, `${slug}.entry.tsx`)
  fs.writeFileSync(file, src)
  return file
}

/**
 * Device storage a page needs before it can show anything real. A page that keeps its state on the
 * device (reading lists, the studio's pauses) renders its empty state under the sweep otherwise, and
 * an empty state is not a render of the feature. `--seed-storage=<json file>` seeds localStorage from
 * a plain `{key: stringValue}` object before the bundle loads.
 */
function apiScript(slug) {
  // Per-page API fixtures: `seeds/<slug>.api.json` maps a request path to the reply its route
  // would give. The stub transport already reads `globalThis.__sweepFixtures`; this publishes it,
  // so a data-driven page can be rendered with its real blocks instead of an empty answer.
  const auto = path.join(__dirname, 'seeds', `${slug}.api.json`)
  if (!fs.existsSync(auto)) return ''
  const api = JSON.parse(fs.readFileSync(auto, 'utf8'))
  const payload = JSON.stringify(api).replace(/</g, '\\u003c')
  return `    <script>window.__sweepFixtures = ${payload}</script>\n`
}

function seedScript(slug) {
  // `--seed-storage=<file>` wins; otherwise `seeds/<slug>.json` seeds its own page, so a baseline
  // run needs no per-page flags.
  const auto = path.join(__dirname, 'seeds', `${slug}.json`)
  const stateSeed = state && state.storage ? state.storage : null
  if (!args['seed-storage'] && !fs.existsSync(auto) && !stateSeed) return ''
  const file = args['seed-storage']
    ? path.resolve(process.cwd(), String(args['seed-storage']))
    : auto
  const seed = {
    ...(fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : {}),
    ...(stateSeed || {}),
  }
  const payload = JSON.stringify(seed).replace(/</g, '\\u003c')
  return `    <script>
      try {
        var seed = ${payload}
        for (var key in seed) localStorage.setItem(key, seed[key])
      } catch (e) {
        console.error('seed-storage: ' + e)
      }
    </script>
`
}

/** A device on this battery level (AMB-7700), for a state that needs one. */
function batteryScript() {
  if (!state || typeof state.battery !== 'number') return ''
  const charging = state.charging === true
  return `      navigator.getBattery = function () {
        return Promise.resolve({
          level: ${state.battery},
          charging: ${charging},
          addEventListener: function () {},
          removeEventListener: function () {},
        })
      }`
}

function writeHtml(slug, theme, params) {
  const html = `<!doctype html>
<html lang="${(state && state.lang) || 'en'}" dir="${(state && state.dir) || 'ltr'}" class="${theme === 'dark' ? 'dark' : ''}">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>${slug} ${theme}</title>
    <link rel="stylesheet" href="../../panel-sweep.css" />
${seedScript(slug)}${apiScript(slug)}    <script>
      window.__SWEEP_PARAMS__ = ${JSON.stringify(params || {}).replace(/</g, '\\u003c')}
      window.__sweepFail = ${JSON.stringify((state && state.fail) || [])}
${batteryScript()}
      window.fetch = async function (url) {
        return {
          ok: true,
          status: 200,
          headers: { get: () => 'application/json' },
          json: async () => ({}),
          text: async () => '{}',
        }
      }
    </script>
  </head>
  <body>
    <div id="root"></div>
    <script src="./${slug}.bundle.js"></script>
  </body>
</html>
`
  const file = path.join(gen, `${slug}.${theme}.html`)
  fs.writeFileSync(file, html)
  return file
}

async function bundle(entry, slug) {
  // The extension list is the bundling contract's, not this file's: see bundle-contract.mjs.
  const { RESOLVE_EXTENSIONS } = await import(
    pathToFileURL(path.join(preview, 'bundle-contract.mjs')).href
  )
  const out = path.join(gen, `${slug}.bundle.js`)
  try {
    execFileSync(
      path.join(web, '..', '..', 'node_modules', '.bin', 'esbuild'),
      [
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
        args.fail
          ? '--alias:@/lib/transport=./render-preview/sweep/stub-transport-failing.ts'
          : args.lenient
            ? '--alias:@/lib/transport=./render-preview/sweep/stub-transport-lenient.ts'
            : '--alias:@/lib/transport=./render-preview/sweep/stub-transport-full.ts',
        '--external:node:*',
        '--external:fs',
        '--external:path',
        '--external:url',
        '--external:better-sqlite3',
        '--loader:.svg=dataurl',
        `--resolve-extensions=${RESOLVE_EXTENSIONS.join(',')}`,
        '--log-level=error',
      ],
      { cwd: web, stdio: ['ignore', 'pipe', 'pipe'], timeout: 120000 },
    )
    return { ok: true, out }
  } catch (e) {
    const msg = String(e.stderr || e.message || e)
      .split('\n')
      .filter(Boolean)
      .slice(0, 3)
      .join(' | ')
    return { ok: false, error: msg.slice(0, 400) }
  }
}

const contexts = new Map()

async function shoot(browser, slug, params) {
  const results = []
  for (const [width, height] of (state && state.viewports) || [
    [1280, 900],
    [360, 800],
  ]) {
    for (const theme of (state && state.themes) || ['light', 'dark']) {
      const key = `${width}x${height}-${theme}`
      let context = contexts.get(key)
      if (!context) {
        context = await browser.newContext({
          viewport: { width, height },
          deviceScaleFactor: 2,
          colorScheme: theme,
        })
        contexts.set(key, context)
      }
      const page = await context.newPage()
      page.setDefaultTimeout(20000)
      const errors = []
      page.on('console', (m) => {
        // React puts the component stack in the same console.error text, after the message; 200
        // characters cut it off at "...changes on every rende" and the stack never reached the
        // report. Keep the whole message and let the result trim by count, not by length.
        if (m.type() === 'error') errors.push(m.text().slice(0, 2000))
      })
      page.on('pageerror', (e) => errors.push('pageerror: ' + String(e.stack || e).slice(0, 600)))
      const html = writeHtml(slug, theme, params)
      let probe = null
      try {
        const query = args.query ? String(args.query) : ''
        await page.goto(`file://${html}${query}`, { waitUntil: 'load' })
        await page.waitForTimeout(Number(args.settle) || 400)
        probe = await page.evaluate(() => {
          const root = document.getElementById('root')
          const text = (document.body.innerText || '').trim()
          const cs = getComputedStyle(document.body)
          const wide = [...document.querySelectorAll('*')]
            .filter((el) => el.scrollWidth > el.clientWidth + 2 && el.clientWidth > 0)
            .slice(0, 4)
            .map((el) => ({ tag: el.tagName, w: el.scrollWidth, cw: el.clientWidth }))
          return {
            nodes: root ? root.querySelectorAll('*').length : 0,
            textLen: text.length,
            textHead: text.slice(0, 120).replace(/\s+/g, ' '),
            bg: cs.backgroundColor,
            fg: cs.color,
            rawKeys: (text.match(/\b[a-z][a-zA-Z0-9]*\.[a-zA-Z0-9_.-]{3,}/g) || []).slice(0, 60),
            // Every text node that still shows an ASCII digit. Under a state that asks for
            // Arabic-Indic digits (language.numerals=arab) each of these is a surface that
            // bypasses the numeral preference. The element hint says where it came from.
            latinDigits: (() => {
              const out = []
              const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
              while (walker.nextNode() && out.length < 80) {
                const node = walker.currentNode
                const raw = node.nodeValue || ''
                if (!/[0-9]/.test(raw)) continue
                const shown = raw.trim().replace(/\s+/g, ' ')
                if (!shown) continue
                const el = node.parentElement
                const tag = el ? el.tagName.toLowerCase() : '?'
                const cls =
                  el && typeof el.className === 'string' ? el.className.split(/\s+/)[0] : ''
                out.push(`${tag}${cls ? '.' + cls : ''}: ${shown.slice(0, 48)}`)
              }
              return out
            })(),
            // The same class, one or two words long: a page title, a button, a column header. The
            // long-run probe above needs three words, so "Knowledge Constellation" slipped past it
            // while it sat in English on an Arabic screen. Chrome tags only, so a stray brand name
            // inside a paragraph is not reported.
            //
            // KNOWN LIMIT - do not read a zero here as "this page carries no English". The pass
            // reads a text node only when its parent is one of the chrome tags below and the node
            // is what that element says. A label in a plain <span> beside an icon inside a mixed
            // run is invisible to it: "Weak", the mastery chip on /constellation, reported clean on
            // all eight studio pages while it was plainly on screen. Grep the tree for English text
            // nodes as well; that is what catches those.
            latinShort: (() => {
              const chrome = new Set([
                'H1',
                'H2',
                'H3',
                'H4',
                'BUTTON',
                'LABEL',
                'TH',
                'SUMMARY',
                'LEGEND',
              ])
              const out = []
              const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
              while (walker.nextNode() && out.length < 80) {
                const node = walker.currentNode
                const shown = (node.nodeValue || '').trim().replace(/\s+/g, ' ')
                if (shown.length < 4 || shown.length > 60) continue
                if (/[\u0600-\u06FF]/.test(shown)) continue
                if (!/[A-Za-z]{2,}/.test(shown)) continue
                if (!/^[A-Za-z][A-Za-z0-9 ,.'"()\-:;/!?%&+=]*$/.test(shown)) continue
                const words = shown.split(' ').filter((w) => /[A-Za-z]{2,}/.test(w))
                if (words.length > 2) continue
                const el = node.parentElement
                if (!el) continue
                // A section label is often a styled div or span, not a heading element: it is
                // caught here when the whole string is capitals ("GENTNER SYSTEMATICITY").
                const caps =
                  (/^[A-Z0-9 &'.\-]+$/.test(shown) && shown.length >= 6) ||
                  getComputedStyle(el).textTransform === 'uppercase'
                if (
                  !chrome.has(el.tagName) &&
                  !(caps && (el.tagName === 'DIV' || el.tagName === 'SPAN'))
                )
                  continue
                out.push(`${el.tagName.toLowerCase()}: ${shown.slice(0, 48)}`)
              }
              return out
            })(),
            // Sentences that are still English on a page rendered in Arabic: a run of Latin words
            // long enough to be prose, not a product name or a code. A raw key never looks like
            // this, so it is the only probe that catches a hardcoded English sentence on an Arabic
            // screen.
            latinRuns: (() => {
              const out = []
              const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
              while (walker.nextNode() && out.length < 200) {
                const node = walker.currentNode
                const shown = (node.nodeValue || '').trim().replace(/\s+/g, ' ')
                if (shown.length < 20) continue
                if (/[\u0600-\u06FF]/.test(shown)) continue
                if (!/^[A-Za-z][A-Za-z0-9 ,.'"()\-:;/!?%&+=]*$/.test(shown)) continue
                const words = shown.split(' ').filter((w) => /[A-Za-z]{2,}/.test(w))
                if (words.length < 3) continue
                const el = node.parentElement
                const tag = el ? el.tagName.toLowerCase() : '?'
                const cls =
                  el && typeof el.className === 'string' ? el.className.split(/\s+/)[0] : ''
                out.push(`${tag}${cls ? '.' + cls : ''}: ${shown.slice(0, 60)}`)
              }
              return out
            })(),
            overflow: wide,
            docScrollWidth: document.documentElement.scrollWidth,
            docClientWidth: document.documentElement.clientWidth,
            text,
            labels: [...document.querySelectorAll('[aria-label]')]
              .map((el) => el.getAttribute('aria-label'))
              .join('\n'),
          }
        })
        if (state && state.expectText) {
          probe.expected = state.expectText.map((needle) =>
            (probe.text + '\n' + probe.labels).includes(needle),
          )
        }
        delete probe.text
        delete probe.labels
      } catch (e) {
        errors.push('goto: ' + String(e).slice(0, 200))
      }
      const file = path.join(
        shots,
        `${slug}${stateName ? `-${stateName}` : ''}-${width}-${theme}.png`,
      )
      try {
        await page.screenshot({ path: file, fullPage: true })
      } catch {
        /* a screenshot can fail on a page that never loaded */
      }
      results.push({ width, height, theme, probe, errors: errors.slice(0, 4), shot: file })
      await page.close()
    }
  }
  return results
}

/**
 * `--baseline=<file>`: one row per page per variant, with nothing that changes between two runs of
 * the same commit (no timestamps, no absolute paths, no screenshot paths). Committed, it turns "has
 * this page been looked at, and did it hold?" into a diff: a page that newly crashes, empties or
 * overflows at 360 changes a row.
 */
function writeBaseline(rows, file) {
  const out = []
  for (const r of [...rows].sort((a, b) => a.page.localeCompare(b.page))) {
    if (!r.shots) {
      out.push({ page: r.page, status: r.status, ...(r.error ? { error: r.error } : {}) })
      continue
    }
    for (const s of [...r.shots].sort(
      (a, b) => b.width - a.width || a.theme.localeCompare(b.theme),
    )) {
      const p = s.probe
      out.push({
        page: r.page,
        ...(r.mounted ? { mounted: r.mounted } : {}),
        ...(r.state ? { state: r.state } : {}),
        variant: `${s.width}${state && state.viewports && s.height !== 900 && s.height !== 800 ? `x${s.height}` : ''}-${s.theme}`,
        status: r.status,
        // `crashed` means the browser threw. A console.error is not a throw: /world logs "Failed to
        // load world state" by design and keeps rendering, and counting that as a crash invented a
        // failure on the one page held up as the reference. The two are reported separately.
        crashed: s.errors.some(isPageError),
        consoleErrors: s.errors.filter((e) => !isPageError(e)).length,
        // A state that names what it must show is judged by that, not by how much text there is.
        empty: !p || p.nodes <= 2 || (!p.expected && p.textLen < 20),
        errors: s.errors.map((e) => e.replace(/\/[^\s)]*\//g, '/')),
        nodes: p ? p.nodes : 0,
        textLen: p ? p.textLen : 0,
        bg: p ? p.bg : null,
        fg: p ? p.fg : null,
        scrollWidth: p ? p.docScrollWidth : null,
        clientWidth: p ? p.docClientWidth : null,
        overflowX: p ? p.docScrollWidth > p.docClientWidth : null,
        wideElements: p ? p.overflow : [],
        ...(p && p.expected ? { expected: p.expected } : {}),
      })
    }
  }
  let final = out
  if (args['baseline-merge'] && fs.existsSync(file)) {
    // Add or replace this state's rows and leave every other row as it was.
    const kept = JSON.parse(fs.readFileSync(file, 'utf8')).filter(
      (r) => !out.some((o) => o.page === r.page && (o.state || '') === (r.state || '')),
    )
    final = [...kept, ...out].sort(
      (a, b) => a.page.localeCompare(b.page) || (a.state || '').localeCompare(b.state || ''),
    )
  }
  fs.writeFileSync(file, JSON.stringify(final, null, 1) + '\n')
  // The repo's `format:check` covers this file, so write it the way Prettier would.
  execFileSync(path.join(web, '..', '..', 'node_modules', '.bin', 'prettier'), ['--write', file], {
    stdio: 'ignore',
  })
  console.log('baseline', final.length, 'rows', file)
}

;(async () => {
  const rows = []
  let browser = null
  if (args.shoot) {
    const { chromium } = require('playwright')
    const chrome = '/usr/bin/google-chrome'
    browser = await chromium.launch(
      require('node:fs').existsSync(chrome) ? { executablePath: chrome } : {},
    )
  }
  for (const page of pages) {
    const slug = slugOf(page)
    const src = fs.readFileSync(page, 'utf8')
    const child = clientChildOf(page)
    const client =
      Boolean(child) || /^\s*['"]use client['"]/m.test(src.split('\n').slice(0, 3).join('\n'))
    const row = { page: path.relative(web, page), slug, client }
    if (stateName) row.state = stateName
    if (child) row.mounted = child.name
    if (!client) {
      row.status = 'server-component'
      rows.push(row)
      continue
    }
    const entry = writeEntry(page, slug)
    const b = await bundle(entry, slug)
    if (!b.ok) {
      row.status = 'cannot-bundle'
      row.error = b.error
      rows.push(row)
      continue
    }
    row.status = 'bundled'
    if (browser) {
      row.shots = await shoot(browser, slug, child && child.params)
      const errs = row.shots.flatMap((s) => s.errors)
      const empties = row.shots.filter(
        (s) => (s.probe?.nodes ?? 0) <= 2 || (s.probe?.textLen ?? 0) < 20,
      )
      row.crashed = errs.some(isPageError)
      row.consoleErrors = errs.filter((e) => !isPageError(e)).length
      row.empty = empties.length === row.shots.length
      row.errors = [...new Set(errs)].slice(0, 4)
    }
    rows.push(row)
    console.log(row.page, row.status, row.crashed ? 'CRASH' : row.empty ? 'EMPTY' : 'ok')
  }
  if (browser) await browser.close()
  const out = '/tmp/sweep-results.json'
  fs.writeFileSync(out, JSON.stringify(rows, null, 1))
  if (args.baseline) writeBaseline(rows, path.resolve(process.cwd(), String(args.baseline)))
  const counts = rows.reduce((a, r) => ((a[r.status] = (a[r.status] || 0) + 1), a), {})
  console.log('counts', JSON.stringify(counts), 'rows', rows.length, 'out', out)
})()
