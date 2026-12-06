#!/usr/bin/env node
/**
 * Live sweep v2: mount each page against the real API handlers (render-preview/sweep/api.ts), with a
 * real owner session and a real sqlite database, then press the page's primary action, and the
 * follow-up submit a create flow needs, recording what changed and whether it survived a reload.
 *
 *   node render-preview/sweep/live2.cjs --from=0 --limit=20 --out=/tmp/sweep/live-0.json
 */
const fs = require('node:fs')
const path = require('node:path')
const { execFileSync } = require('node:child_process')

const web = path.resolve(__dirname, '..', '..')
const gen = path.join(__dirname, 'gen-live')
fs.mkdirSync(gen, { recursive: true })
const PORT = process.env.SWEEP_PORT || '8124'
const BASE = `http://127.0.0.1:${PORT}/render-preview/sweep/gen-live`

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

const slugOf = (page) =>
  path.relative(path.join(web, 'app'), path.dirname(page)).replace(/[^a-zA-Z0-9]+/g, '-') || 'root'

const banner =
  'var process={env:{NODE_ENV:"development"},platform:"browser",version:"",cwd:function(){return "/"}};var global=globalThis;'

const CLIENT_CHILD = {
  'app/reading/book/[id]/page.tsx': {
    file: 'ReaderBookRoute.tsx',
    name: 'ReaderBookRoute',
    params: { id: '1' },
  },
}

function clientChildOf(page) {
  const rel = path.relative(web, page).replace(/\\/g, '/')
  const child = CLIENT_CHILD[rel]
  return child ? { ...child, file: path.join(path.dirname(page), child.file) } : null
}

function writeEntry(page, slug) {
  const child = clientChildOf(page)
  const rel = path.relative(gen, child ? child.file : page).replace(/\\/g, '/')
  const importLine = child
    ? `import { ${child.name} as Page } from '${rel}'`
    : `import Page from '${rel}'`
  const src = `import React from 'react'
import { createRoot } from 'react-dom/client'
import { Providers } from '../../../src/components/Providers'
import { LocaleBootstrap } from '../../../src/components/LocaleBootstrap'
import { GlobalErrorBoundary } from '../../../src/components/GlobalErrorBoundary'
${importLine}

const el = document.getElementById('root') as HTMLElement
try {
  createRoot(el).render(
    <GlobalErrorBoundary>
      <Providers>
        <LocaleBootstrap />
        <main className="mx-auto w-full max-w-6xl px-4 py-4 sm:px-6 sm:py-6">
          <Page />
        </main>
      </Providers>
    </GlobalErrorBoundary>,
  )
} catch (e) {
  el.textContent = 'MOUNT_THREW: ' + String(e)
}
`
  const file = path.join(gen, `${slug}.entry.tsx`)
  fs.writeFileSync(file, src)
  return file
}

function bundle(entry, slug) {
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
        '--alias:next/navigation=./render-preview/sweep/nav-stub.ts',
        '--alias:next/headers=./render-preview/sweep/stub-next.tsx',
        '--alias:next/font/google=./render-preview/sweep/stub-next.tsx',
        '--alias:next/image=./render-preview/sweep/stub-next.tsx',
        '--alias:server-only=./render-preview/sweep/stub-empty.ts',
        '--alias:@/lib/transport=./render-preview/sweep/stub-transport-live.ts',
        '--external:node:*',
        '--external:fs',
        '--external:path',
        '--external:url',
        '--external:better-sqlite3',
        '--loader:.svg=dataurl',
        '--log-level=error',
      ],
      { cwd: web, stdio: ['ignore', 'pipe', 'pipe'], timeout: 120000 },
    )
    return { ok: true }
  } catch (e) {
    const msg = String(e.stderr || e.message || e)
      .split('\n')
      .filter(Boolean)
      .slice(0, 3)
      .join(' | ')
    return { ok: false, error: msg.slice(0, 500) }
  }
}

function writeHtml(slug) {
  const seedFile = path.join(__dirname, 'seeds', `${slug}.json`)
  const seed = fs.existsSync(seedFile) ? JSON.parse(fs.readFileSync(seedFile, 'utf8')) : null
  const seedScript = seed
    ? `<script>try{var s=${JSON.stringify(seed).replace(/</g, '\\u003c')};for(var k in s)localStorage.setItem(k,s[k])}catch(e){}</script>`
    : ''
  const html = `<!doctype html>
<html lang="en" dir="ltr" class="dark" data-theme="atelier">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>${slug}</title>
    <link rel="stylesheet" href="/render-preview/panel-sweep.css" />
    ${seedScript}
    <script>window.__nav = [];</script>
  </head>
  <body>
    <div id="root"></div>
    <script src="/render-preview/sweep/gen-live/${slug}.bundle.js"></script>
  </body>
</html>
`
  const file = path.join(gen, `${slug}.html`)
  fs.writeFileSync(file, html)
  return file
}

/** Controls that are never the page's primary action. */
const SKIP =
  /^(theme|dark|light|language|english|arabic|close|cancel|dismiss|menu|more|search|filter|sort|help|next|previous|back|collapse|expand|toggle|reset|restore|delete|remove|clear|\?|×|‹|›)/i
/** Labels that name a thing the page promises the reader can do. */
const ACTION =
  /^(add|create|new|save|start|begin|run|generate|practice|review|study|submit|send|import|export|open|log|record|complete|finish|apply|confirm|yes|try|refresh|sync|build|publish|install|enable|check|scan|analyze|compute|draw|deal|answer|show|preview|continue|next step|today|mark)/i

const sel = 'button,[role="button"],input[type="submit"]'

async function controls(page) {
  return page.$$eval(sel, (els) =>
    els.map((el, i) => ({
      i,
      label: (el.innerText || el.getAttribute('aria-label') || el.value || '')
        .trim()
        .replace(/\s+/g, ' ')
        .slice(0, 60),
      disabled: el.disabled === true || el.getAttribute('aria-disabled') === 'true',
      vis: !!(el.offsetWidth || el.offsetHeight),
    })),
  )
}

async function fillFirstField(page) {
  const fields = await page.$$('input[type="text"], input:not([type]), textarea')
  for (const f of fields) {
    const vis = await f.isVisible().catch(() => false)
    const dis = await f.isDisabled().catch(() => true)
    if (vis && !dis) {
      const value = `Sweep ${Math.random().toString(36).slice(2, 7)}`
      await f.fill(value).catch(() => {})
      return value
    }
  }
  return null
}

async function drive(ctx, row) {
  const { slug } = row
  const page = await ctx.newPage()
  page.setDefaultTimeout(12000)
  const errors = []
  const api = []
  page.on('pageerror', (e) => errors.push('pageerror: ' + String(e.message || e).slice(0, 300)))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 300))
  })
  page.on('response', (res) => {
    const u = res.url()
    if (u.includes('/api/'))
      api.push(`${res.request().method()} ${res.status()} ${u.replace(/^https?:\/\/[^/]+/, '')}`)
  })
  const out = { ...row }
  try {
    await page.goto(`${BASE}/${slug}.html`, { waitUntil: 'load', timeout: 25000 })
    // The dev bundle takes seconds to boot on this box, so wait for the page to settle rather than
    // for a fixed number of milliseconds: stop when the text has stopped changing for a second, or
    // at the cap. A page that never paints is reported as such instead of being caught mid-boot.
    const settleCap = Number(args.settle) || 12000
    const start = Date.now()
    let lastLen = -1
    let stable = 0
    while (Date.now() - start < settleCap) {
      await page.waitForTimeout(400)
      const len = await page.evaluate(() => (document.body.innerText || '').trim().length)
      if (len === lastLen && len > 0) stable += 1
      else stable = 0
      lastLen = len
      if (stable >= 3) break
    }
    out.probe = await page.evaluate(() => {
      const root = document.getElementById('root')
      const text = (document.body.innerText || '').trim()
      const h = document.querySelector('h1,h2')
      return {
        nodes: root ? root.querySelectorAll('*').length : 0,
        textLen: text.length,
        head: text.slice(0, 200).replace(/\s+/g, ' '),
        title: h ? h.textContent.trim().slice(0, 80) : '',
        boundary: /Something went wrong|unexpected error|Reload the page/i.test(text),
        mountThrew: /MOUNT_THREW/.test(text),
        busy: !!document.querySelector('[aria-busy="true"]'),
        skeletons: document.querySelectorAll('[aria-busy="true"]').length,
      }
    })
    out.api = api.slice(0, 60)
    out.apiStatus = api.reduce((a, s) => {
      const code = s.split(' ')[1]
      a[code] = (a[code] || 0) + 1
      return a
    }, {})
    out.apiErrors = [...new Set(api.filter((s) => !/ 2\d\d /.test(s)))].slice(0, 6)

    const before = { api: api.length, text: out.probe.textLen, errors: errors.length }
    let ctrls = (await controls(page)).filter((b) => b.vis && b.label && !b.disabled)
    out.buttons = ctrls
      .filter((b) => !SKIP.test(b.label))
      .slice(0, 14)
      .map((b) => b.label)
    const action = ctrls.filter((b) => !SKIP.test(b.label))
    // Only a control whose label names an action is clicked. The first visible button used to stand
    // in for one, so navigation links and inert cards were reported as clicks that changed nothing.
    const primary = action.find((b) => ACTION.test(b.label)) || null
    out.clicked = primary ? primary.label : null
    if (!primary) out.reason = 'no action control'
    if (primary) {
      await page
        .locator(sel)
        .nth(primary.i)
        .click({ timeout: 5000 })
        .catch((e) => {
          out.clickError = String(e.message).split('\n')[0].slice(0, 160)
        })
      await page.waitForTimeout(Number(args.after) || 1500)
    }
    out.after = await page.evaluate(() => {
      const root = document.getElementById('root')
      return {
        textLen: (document.body.innerText || '').trim().length,
        nodes: root ? root.querySelectorAll('*').length : 0,
        htmlLen: root ? root.innerHTML.length : 0,
        nav: window.__nav || [],
        dialogs: document.querySelectorAll('[role="dialog"],[role="alertdialog"]').length,
        expanded: document.querySelectorAll('[aria-expanded="true"]').length,
        toast: (document.querySelector('[role="status"],[data-toast]')?.textContent || '')
          .trim()
          .replace(/\s+/g, ' ')
          .slice(0, 100),
      }
    })
    out.apiOnClick = api.slice(before.api)
    out.textDelta = out.after.textLen - before.text
    const movedAfterProbe =
      out.after.nodes !== out.probe.nodes ||
      out.after.textLen !== out.probe.textLen ||
      out.after.nav.length > 0 ||
      out.after.dialogs > 0 ||
      out.after.expanded > 0
    // Nothing was clicked, so nothing here can be called the effect of a user action.
    out.changed = primary ? movedAfterProbe : false
    if (!primary && movedAfterProbe) out.changedWithoutClick = true

    // Round 2: a create flow opens a composer or a dialog; fill it and submit.
    let filled = out.after.dialogs > 0 ? await fillFirstField(page) : null
    if (filled) {
      const mark = api.length
      const ctrls2 = (await controls(page)).filter((b) => b.vis && b.label && !b.disabled)
      const second =
        ctrls2.find((b) => ACTION.test(b.label) && b.label !== (primary?.label ?? '')) ||
        ctrls2.find((b) => /^(create|save|add|submit|ok|done|confirm|yes)/i.test(b.label)) ||
        null
      if (second) {
        out.clicked2 = second.label
        await page
          .locator(sel)
          .nth(second.i)
          .click({ timeout: 5000 })
          .catch(() => {})
        await page.waitForTimeout(1500)
        out.apiOnClick2 = api.slice(mark)
      }
    }
    out.filled = filled
    const writes = [...out.apiOnClick, ...(out.apiOnClick2 || [])].filter((s) =>
      /^(POST|PUT|PATCH) 2\d\d/.test(s),
    )
    out.writes = writes.slice(0, 6)
    if (filled && writes.length) {
      await page.reload({ waitUntil: 'load' }).catch(() => {})
      await page.waitForTimeout(2000)
      out.persisted = await page.evaluate(
        (needle) => (document.body.innerText || '').includes(needle),
        filled,
      )
    } else out.persisted = null

    out.errors = [...new Set(errors)].slice(0, 5)
    out.newErrors = [...new Set(errors.slice(before.errors))].slice(0, 4)
    const p = out.probe
    out.verdict = p.mountThrew
      ? 'mount-threw'
      : p.boundary
        ? 'error-boundary'
        : out.errors.length
          ? 'console-errors'
          : p.nodes <= 2 || p.textLen < 20
            ? 'empty'
            : 'renders'
  } catch (e) {
    out.verdict = 'drive-failed'
    out.errors = [
      String(e.message || e)
        .split('\n')[0]
        .slice(0, 200),
    ]
  }
  try {
    await page.screenshot({ path: `/tmp/sweep/shots/${slug}.png` })
  } catch {}
  await page.close()
  return out
}

;(async () => {
  const started = Date.now()
  const budget = Number(args.budget || 0) * 1000
  const cursorFile = args.cursor ? String(args.cursor) : ''
  const cursor =
    cursorFile && fs.existsSync(cursorFile)
      ? JSON.parse(fs.readFileSync(cursorFile, 'utf8'))
      : { index: 0 }
  let pages = listPages()
  if (cursorFile) {
    // Nav order first: the surfaces a daily user touches before the long tail of studios.
    const pri = JSON.parse(fs.readFileSync('/tmp/sweep/priority.json', 'utf8'))
    const ordered = pri.filter((p) => p.client).map((p) => path.join(web, p.page))
    const rest = pages.filter((p) => !ordered.includes(p))
    pages = [...ordered, ...rest].slice(cursor.index)
  }
  if (args.pages) {
    const wanted = String(args.pages).split(',')
    pages = pages.filter((p) => wanted.some((w) => p.includes(w)))
  }
  if (args.from) pages = pages.slice(Number(args.from))
  if (args.limit) pages = pages.slice(0, Number(args.limit))

  const cookieRaw = fs.existsSync('/tmp/sweep/cookie.txt')
    ? fs.readFileSync('/tmp/sweep/cookie.txt', 'utf8').trim()
    : ''
  const eq = cookieRaw.indexOf('=')
  const cookie =
    eq > 0
      ? {
          name: cookieRaw.slice(0, eq),
          value: cookieRaw.slice(eq + 1),
          domain: '127.0.0.1',
          path: '/',
        }
      : null

  const { chromium } = require('playwright')
  const browser = await chromium.launch({ args: ['--no-sandbox', '--disable-dev-shm-usage'] })
  const ctx = await browser.newContext({
    viewport: { width: 1280, height: 900 },
    colorScheme: 'dark',
    reducedMotion: 'reduce',
  })
  if (cookie) await ctx.addCookies([cookie])

  const rows = []
  for (const page of pages) {
    const slug = slugOf(page)
    const src = fs.readFileSync(page, 'utf8')
    const child = clientChildOf(page)
    const client =
      Boolean(child) || /^\s*['"]use client['"]/m.test(src.split('\n').slice(0, 3).join('\n'))
    const row = {
      page: path.relative(web, page),
      slug,
      route: '/' + path.relative(path.join(web, 'app'), path.dirname(page)).replace(/\\/g, '/'),
    }
    if (!client) {
      row.status = 'server-component'
      row.verdict = 'not-driven'
      rows.push(row)
      console.log(row.route, 'server-component')
      continue
    }
    const entry = writeEntry(page, slug)
    const b = bundle(entry, slug)
    if (!b.ok) {
      row.status = 'cannot-bundle'
      row.verdict = 'cannot-bundle'
      row.error = b.error
      rows.push(row)
      console.log(row.route, 'cannot-bundle')
      continue
    }
    row.status = 'bundled'
    writeHtml(slug)
    const driven = await drive(ctx, row)
    rows.push(driven)
    console.log(
      driven.route,
      driven.verdict,
      driven.clicked ? `[${driven.clicked}]` : '[-]',
      `api=${driven.api?.length ?? 0}`,
      `changed=${driven.changed}`,
      driven.errors?.[0]?.slice(0, 60) || '',
    )
    if (cursorFile) {
      const acc = fs.existsSync('/tmp/sweep/live-all.json')
        ? JSON.parse(fs.readFileSync('/tmp/sweep/live-all.json', 'utf8'))
        : []
      const next = acc.filter((r) => r.page !== driven.page).concat([driven])
      fs.writeFileSync('/tmp/sweep/live-all.json', JSON.stringify(next, null, 1))
      cursor.index += 1
      fs.writeFileSync(cursorFile, JSON.stringify(cursor))
    }
    if (budget && Date.now() - started > budget) {
      console.log('BUDGET reached at cursor', cursor.index)
      break
    }
  }
  await browser.close()
  const outFile = String(args.out || '/tmp/sweep/live.json')
  fs.writeFileSync(outFile, JSON.stringify(rows, null, 1))
  const counts = rows.reduce((a, r) => ((a[r.verdict] = (a[r.verdict] || 0) + 1), a), {})
  console.log('counts', JSON.stringify(counts), 'rows', rows.length, outFile)
})()
