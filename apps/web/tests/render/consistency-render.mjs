/**
 * Stand-in proof harness for the consistency screen (PLN-242).
 *
 * NOT a Playwright spec and NOT part of `npm test`: it renders the screen with
 * `react-dom/server`, styles it with the app's real Tailwind build (the same
 * postcss pipeline `next build` uses), and opens it in headless Chrome at a
 * phone and a desktop viewport, in English (LTR) and Arabic (RTL). It fails
 * non-zero when the document scrolls sideways, when an element sits outside the
 * viewport, when a calendar cell clips its own content, or when a day loses its
 * accessible label.
 *
 * Run from apps/web:
 *   npx tsx tests/render/consistency-render.mjs [--out DIR]
 *
 * The screenshots it writes are the evidence quoted in the PR body.
 */
import { spawn } from 'node:child_process'
import { mkdtemp, mkdir, readFile, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import postcss from 'postcss'
import tailwind from '@tailwindcss/postcss'
import { ConsistencyView } from '../../src/components/consistency/ConsistencyView.tsx'

const OUT = process.argv.includes('--out')
  ? process.argv[process.argv.indexOf('--out') + 1]
  : join(tmpdir(), 'consistency-render')
const CHROME = process.env.CHROME_PATH ?? 'google-chrome'
const VIEWPORTS = [
  { name: 'phone', width: 390, height: 844, mobile: true },
  { name: 'desktop', width: 1280, height: 800, mobile: false },
]
const LOCALES = ['en', 'ar']
const MODES = ['light', 'dark']

/* ------------------------------------------------------------------ fixture */

const today = '2026-12-04'
const shift = (day, n) => {
  const [y, m, d] = day.split('-').map(Number)
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10)
}
const weekdayOf = (day) => {
  const [y, m, d] = day.split('-').map(Number)
  const wd = new Date(Date.UTC(y, m - 1, d)).getUTCDay()
  return wd === 0 ? 7 : wd
}

/** A ledger shaped exactly like the API's: a run, a freeze, a pause, a break. */
function fixture() {
  const windowDays = 91
  const active = new Set()
  for (let back = 0; back < windowDays; back += 1) {
    if (back === 1 || back === 2 || back === 3) active.add(shift(today, -back))
    if (back === 5) active.add(shift(today, -back))
    if (back >= 12 && back <= 20) active.add(shift(today, -back))
    if (back >= 24 && back <= 26) active.add(shift(today, -back))
    if (back === 40) active.add(shift(today, -back))
  }
  const pauseDay = shift(today, -8)
  const days = []
  for (let back = windowDays - 1; back >= 0; back -= 1) {
    const date = shift(today, -back)
    const isActive = active.has(date)
    let mark = 'missed'
    if (isActive) mark = 'counted'
    else if (back === 0) mark = 'open'
    else if (date === pauseDay) mark = 'paused'
    else if (back === 4) mark = 'frozen'
    days.push({ date, weekday: weekdayOf(date), mark, active: isActive })
  }
  const counts = { counted: 0, frozen: 0, amulet: 0, paused: 0, rest: 0, open: 0, missed: 0 }
  for (const d of days) counts[d.mark] += 1
  const ledger = {
    days,
    current: 3,
    best: 9,
    freezesLeft: 1,
    freezesUsed: [{ index: 1, covered: shift(today, -4) }],
    brokenOn: shift(today, -9),
    standing: { kind: 'open' },
    counts,
  }
  const reviews = { ...ledger, current: 2, best: 7 }
  const focus = { ...ledger, current: 1, best: 4 }
  const habits = {
    ...ledger,
    current: 0,
    best: 3,
    standing: { kind: 'broken', on: shift(today, -11) },
  }
  return {
    ok: true,
    today,
    window: { days: windowDays, from: shift(today, -(windowDays - 1)), to: today },
    sources: [
      { id: 'reviews', activeDays: 17, ledger: reviews },
      { id: 'focus', activeDays: 6, ledger: focus },
      { id: 'habits', activeDays: 3, ledger: habits },
    ],
    combined: { activeDays: 20, ledger, line: { current: 3, breaksAfter: today } },
    recorded: { current: 5, best: 9, lastActiveDate: today, freezes: 1, weekendAmulet: false },
    reconciliation: {
      agrees: false,
      recorded: 5,
      fromHistory: 3,
      difference: 2,
      kind: 'record-ahead',
      note: 'Your streak says 5, but only 3 days of activity are recorded here.',
    },
    pauses: [{ start: pauseDay, end: pauseDay }],
  }
}

/* --------------------------------------------------------------------- html */

async function buildCss() {
  const from = new URL('../../app/globals.css', import.meta.url).pathname
  const css = await readFile(from, 'utf8')
  const res = await postcss([
    tailwind({ base: new URL('../..', import.meta.url).pathname }),
  ]).process(css, { from })
  return res.css
}

function documentFor(markup, css, locale, mode) {
  return `<!doctype html>
<html lang="${locale}" dir="${locale === 'ar' ? 'rtl' : 'ltr'}" data-theme="calm" class="${mode === 'dark' ? 'dark' : ''}">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>consistency ${locale}</title>
<style>${css}</style>
<style>body{margin:0;background:${mode === 'dark' ? 'var(--hub-bg)' : '#fafafa'};color:${mode === 'dark' ? '#e8e9f3' : '#1c1d2b'};font-family:ui-sans-serif,system-ui,sans-serif}</style>
</head>
<body><div id="app" style="padding:16px">${markup}</div></body>
</html>`
}

/* ------------------------------------------------------------------- chrome */

async function withChrome(fn) {
  const profile = await mkdtemp(join(tmpdir(), 'lh-chrome-'))
  const child = spawn(
    CHROME,
    [
      '--headless=new',
      '--no-sandbox',
      '--disable-gpu',
      '--disable-dev-shm-usage',
      '--hide-scrollbars',
      '--remote-debugging-port=0',
      `--user-data-dir=${profile}`,
      'about:blank',
    ],
    { stdio: ['ignore', 'ignore', 'pipe'] },
  )
  const wsUrl = await new Promise((resolve, reject) => {
    let buf = ''
    const timer = setTimeout(
      () => reject(new Error('chrome did not report a devtools port')),
      20000,
    )
    child.stderr.on('data', (chunk) => {
      buf += String(chunk)
      const m = buf.match(/DevTools listening on (ws:\/\/[^\s]+)/)
      if (m) {
        clearTimeout(timer)
        resolve(m[1])
      }
    })
    child.on('exit', (code) => reject(new Error(`chrome exited early (${code})`)))
  })
  try {
    return await fn(wsUrl)
  } finally {
    child.kill('SIGKILL')
  }
}

/** Minimal CDP client over the browser websocket, one page target at a time. */
async function cdpSession(browserWs, fn) {
  const ws = new WebSocket(browserWs)
  await new Promise((resolve, reject) => {
    ws.addEventListener('open', resolve, { once: true })
    ws.addEventListener('error', reject, { once: true })
  })
  let nextId = 1
  const pending = new Map()
  const listeners = new Map()
  ws.addEventListener('message', (event) => {
    const msg = JSON.parse(String(event.data))
    if (msg.id && pending.has(msg.id)) {
      const { resolve, reject } = pending.get(msg.id)
      pending.delete(msg.id)
      if (msg.error) reject(new Error(msg.error.message))
      else resolve(msg.result)
      return
    }
    if (msg.method && listeners.has(msg.method)) {
      for (const cb of [...listeners.get(msg.method)]) cb(msg.params)
    }
  })
  const send = (method, params = {}, sessionId) =>
    new Promise((resolve, reject) => {
      const id = nextId++
      pending.set(id, { resolve, reject })
      ws.send(JSON.stringify({ id, method, params, sessionId }))
    })
  const once = (method) =>
    new Promise((resolve) => {
      const cb = (params) => {
        listeners.set(
          method,
          (listeners.get(method) ?? []).filter((f) => f !== cb),
        )
        resolve(params)
      }
      listeners.set(method, [...(listeners.get(method) ?? []), cb])
    })
  try {
    return await fn({ send, once })
  } finally {
    ws.close()
  }
}

const MEASURE = `(() => {
  const doc = document.documentElement
  const width = doc.clientWidth
  const overflowX = Math.max(0, doc.scrollWidth - width)
  const outside = []
  const clipped = []
  for (const el of document.querySelectorAll('#app *')) {
    const r = el.getBoundingClientRect()
    if (r.width === 0 && r.height === 0) continue
    if (r.right > width + 1 || r.left < -1) {
      outside.push((el.className || el.tagName).toString().slice(0, 60))
    }
    if (el.scrollWidth > el.clientWidth + 1 && getComputedStyle(el).overflowX !== 'visible') {
      clipped.push((el.getAttribute('data-date') || el.className || el.tagName).toString().slice(0, 60))
    }
  }
  const cells = document.querySelectorAll('[data-mark]').length
  const labelled = document.querySelectorAll('[data-mark][aria-label]').length
  return JSON.stringify({
    width,
    overflowX,
    outside: [...new Set(outside)].slice(0, 6),
    outsideCount: outside.length,
    clipped: [...new Set(clipped)].slice(0, 6),
    clippedCount: clipped.length,
    cells,
    labelled,
    dir: doc.getAttribute('dir'),
  })
})()`

async function measure(session, fileUrl, viewport) {
  const { targetId } = await session.send('Target.createTarget', { url: 'about:blank' })
  const { sessionId } = await session.send('Target.attachToTarget', { targetId, flatten: true })
  const call = (method, params) => session.send(method, params, sessionId)
  await call('Page.enable')
  await call('Emulation.setDeviceMetricsOverride', {
    width: viewport.width,
    height: viewport.height,
    deviceScaleFactor: 1,
    mobile: viewport.mobile,
  })
  const loaded = session.once('Page.loadEventFired')
  await call('Page.navigate', { url: fileUrl })
  await loaded
  const { result } = await call('Runtime.evaluate', { expression: MEASURE, returnByValue: true })
  // Two viewport-sized shots: the top of the screen, then the calendar area.
  const top = await call('Page.captureScreenshot', { format: 'png' })
  await call('Runtime.evaluate', {
    expression: "document.querySelector('[data-mark]').scrollIntoView({block:'start'})",
  })
  const grid = await call('Page.captureScreenshot', { format: 'png' })
  await session.send('Target.closeTarget', { targetId })
  return { report: JSON.parse(result.value), top: top.data, grid: grid.data }
}

/* --------------------------------------------------------------------- main */

const css = await buildCss()
const report = fixture()
const markup = {}
for (const locale of LOCALES) {
  markup[locale] = renderToStaticMarkup(React.createElement(ConsistencyView, { report, locale }))
}

await mkdir(OUT, { recursive: true })
const results = []
let failed = 0

await withChrome(async (browserWs) => {
  await cdpSession(browserWs, async (session) => {
    for (const locale of LOCALES) {
      for (const mode of MODES) {
        const file = join(OUT, `consistency-${locale}-${mode}.html`)
        await writeFile(file, documentFor(markup[locale], css, locale, mode), 'utf8')
        for (const viewport of VIEWPORTS) {
          const { report: measured, top, grid } = await measure(session, `file://${file}`, viewport)
          const pngPath = join(OUT, `consistency-${locale}-${mode}-${viewport.name}.png`)
          await writeFile(pngPath, Buffer.from(top, 'base64'))
          await writeFile(
            join(OUT, `consistency-${locale}-${mode}-${viewport.name}-grid.png`),
            Buffer.from(grid, 'base64'),
          )
          const ok =
            measured.overflowX === 0 &&
            measured.outsideCount === 0 &&
            measured.clippedCount === 0 &&
            measured.cells > 0 &&
            measured.labelled === measured.cells &&
            measured.dir === (locale === 'ar' ? 'rtl' : 'ltr')
          if (!ok) failed += 1
          results.push({
            locale,
            mode,
            viewport: viewport.name,
            ok,
            ...measured,
            screenshot: pngPath,
          })
        }
      }
    }
  })
})

for (const r of results) {
  console.log(
    `${r.ok ? 'ok  ' : 'FAIL'} ${r.locale}/${r.mode}/${r.viewport} width=${r.width} dir=${r.dir} ` +
      `overflowX=${r.overflowX} outside=${r.outsideCount} clipped=${r.clippedCount} ` +
      `cells=${r.cells} labelled=${r.labelled}`,
  )
  if (!r.ok) console.log('     ', JSON.stringify({ outside: r.outside, clipped: r.clipped }))
}
console.log(`\n${results.length - failed}/${results.length} renders clean; screenshots in ${OUT}`)
process.exit(failed === 0 ? 0 : 1)
