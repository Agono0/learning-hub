#!/usr/bin/env node
/**
 * Visual check for the dark mode schedule rows (THM-002), in English and Arabic.
 *
 * The rows are small and text-heavy, which is exactly the surface where a time
 * string or a next-change line clips or breaks bidi without anyone noticing. The
 * strings come from the catalog in packages/core (read, never retyped), the
 * times are formatted with the same Intl call the component uses, and the Arabic
 * column carries the app's own :lang(ar) rules from globals.css.
 *
 * Stand-in, stated plainly: it does not run through the app. The app's Tailwind
 * layout is not compiled here, so the boxes are drawn with the same structure
 * and the same type rules rather than the same utility classes. What it does
 * prove is that the real strings, in the real direction, at the real sizes, do
 * not clip or overflow.
 *
 * Usage, from the repo root with playwright installed:
 *   node apps/web/tests/visual/schedule-rows-preview.mjs
 */
import { mkdirSync, writeFileSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const HERE = dirname(fileURLToPath(import.meta.url))
const REPO = join(HERE, '../../../..')
const ARTIFACTS = join(HERE, 'artifacts')
const FONTS = join(ARTIFACTS, 'fonts')
const UA =
  'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36'

async function grab(family, weights) {
  const url = `https://fonts.googleapis.com/css2?family=${encodeURIComponent(family)}:wght@${weights}&display=swap`
  const css = await (await fetch(url, { headers: { 'User-Agent': UA } })).text()
  const first = [...css.matchAll(/url\((https:[^)]+\.woff2)\)/g)][0]?.[1]
  if (!first) throw new Error(`no woff2 for ${family}`)
  const buf = Buffer.from(await (await fetch(first)).arrayBuffer())
  const file = join(FONTS, `${family.replace(/\s+/g, '-')}.woff2`)
  writeFileSync(file, buf)
  return file
}

/** Pull one locale's strings for a key prefix out of the lane catalog. */
function catalog(locale) {
  const src = readFileSync(
    join(REPO, 'packages/core/src/i18n/catalogs/lanes/l3-designer-settings.ts'),
    'utf8',
  )
  const start = src.indexOf(`export const ${locale}`)
  // Stop at the next locale's object, or the English pass would pick up Arabic
  // strings for every key it shares (this happened, and the render showed it).
  const nextStart = locale === 'en' ? src.indexOf('export const ar', start) : src.length
  const block = src.slice(start, nextStart > start ? nextStart : src.length)
  const out = {}
  const re = /'([^']+)':\s*(?:'((?:[^'\\]|\\.)*)'|\n\s*'((?:[^'\\]|\\.)*)')/g
  let m
  while ((m = re.exec(block))) {
    out[m[1]] = (m[2] ?? m[3] ?? '').replace(/\\'/g, "'")
  }
  return out
}

function arabicRules() {
  const css = readFileSync(join(REPO, 'apps/web/app/globals.css'), 'utf8')
  const start = css.indexOf('/* ---- Arabic and RTL typography')
  const rest = css.slice(start)
  const end = rest.indexOf('\n/* ----', 40)
  return (end > 0 ? rest.slice(0, end) : rest.slice(0, 4000)).trim()
}

const fmt = (at, locale, zone) =>
  new Intl.DateTimeFormat(locale, { hour: '2-digit', minute: '2-digit', timeZone: zone }).format(at)

function column(t, locale, zone, dir) {
  const next = fmt(new Date('2026-12-03T07:00:00+02:00'), locale, zone)
  const fill = (s) => s.replace('{time}', next)
  return `
  <section class="col" lang="${locale}" dir="${dir}">
    <div class="tag">${locale} (${dir})</div>
    <div class="row">
      <div>
        <div class="label">${t['settings.appearance.schedule.heading']}</div>
        <div class="hint">${t['settings.appearance.schedule.hint']}</div>
      </div>
    </div>
    <div class="times">
      <label><span>${t['settings.appearance.schedule.start']}</span><input type="time" value="20:00"></label>
      <label><span>${t['settings.appearance.schedule.end']}</span><input type="time" value="07:00"></label>
    </div>
    <p class="window" data-window>${(t['settings.appearance.schedule.window'] || '')
      .replace('{start}', fmt(new Date('2026-01-01T20:00:00'), locale, zone))
      .replace('{end}', fmt(new Date('2026-01-01T07:00:00'), locale, zone))}</p>
    <p class="next" data-next>${fill(t['settings.appearance.schedule.nextSwitch'])}</p>
    <p class="note">${t['settings.appearance.schedule.needsMode']}</p>
    <div class="buttons">
      <button>${t['settings.appearance.schedule.darkNow']}</button>
      <button>${t['settings.appearance.schedule.lightNow']}</button>
      <span class="held">${fill(t['settings.appearance.schedule.overrideHeld'])}</span>
      <button class="ghost">${t['settings.appearance.schedule.clearOverride']}</button>
    </div>
  </section>`
}

function page() {
  const en = catalog('en')
  const ar = catalog('ar')
  return `<!doctype html>
<html><head><meta charset="utf-8"><style>
@font-face{font-family:'IBM Plex Sans Arabic';src:url('file://${FONTS}/IBM-Plex-Sans-Arabic.woff2') format('woff2');font-weight:400 700;font-display:block}
:root{--font-body:'IBM Plex Sans Arabic';--lh-font-scale:1}
body{margin:0;padding:20px;background:#faf9f5;color:#1f1d1a;font:14px/1.5 'IBM Plex Sans Arabic',system-ui,sans-serif;width:880px}
.col{border:1px solid #ddd;border-radius:10px;padding:14px;margin-bottom:16px;max-width:420px}
.col[dir=rtl]{margin-inline-start:auto}
.tag{font-size:11px;color:#777;margin-bottom:10px;direction:ltr;text-align:left}
.label{font-weight:600}
.hint,.note{color:#666;font-size:12px;margin:4px 0}
.times{display:flex;gap:16px;margin:10px 0;flex-wrap:wrap}
.times label{display:flex;flex-direction:column;gap:4px;font-size:12px}
input[type=time]{border:1px solid #ccc;border-radius:8px;padding:6px 10px;font:inherit;background:#fff}
.next{margin:8px 0;font-size:13px}
.buttons{display:flex;gap:8px;align-items:center;flex-wrap:wrap}
button{border:1px solid #ccc;border-radius:8px;background:#f4f4f2;padding:6px 10px;font:inherit;font-size:12px}
button.ghost{background:transparent;border-color:transparent;color:#555}
.held{font-size:12px;color:#666}
${arabicRules()}
</style></head><body>
${column(en, 'en', 'Africa/Cairo', 'ltr')}
${column(ar, 'ar', 'Africa/Cairo', 'rtl')}
</body></html>`
}

async function main() {
  mkdirSync(FONTS, { recursive: true })
  await grab('IBM Plex Sans Arabic', '400;700')
  const htmlPath = join(ARTIFACTS, 'schedule-rows-preview.html')
  writeFileSync(htmlPath, page())

  const { chromium } = await import('playwright')
  const browser = await chromium.launch({
    executablePath: process.env.CHROME_PATH || '/opt/google/chrome/chrome',
    args: ['--no-sandbox'],
  })
  const ctx = await browser.newContext({
    viewport: { width: 940, height: 800 },
    deviceScaleFactor: 2,
  })
  const p = await ctx.newPage()
  await p.goto(`file://${htmlPath}`, { waitUntil: 'load' })
  await p.evaluate(() => document.fonts.ready)
  await p.waitForTimeout(300)

  const measured = await p.evaluate(() => {
    const out = {}
    for (const col of document.querySelectorAll('.col')) {
      const locale = col.getAttribute('lang')
      const overflows = []
      for (const el of col.querySelectorAll(
        '.next, .window, .held, .hint, .note, .label, button, span',
      )) {
        if (el.scrollWidth > el.clientWidth + 1) overflows.push(el.className || el.tagName)
      }
      out[locale] = {
        windowText: col.querySelector('[data-window]').textContent,
        nextText: col.querySelector('[data-next]').textContent,
        direction: getComputedStyle(col).direction,
        overflow: overflows,
        boxWidth: Math.round(col.getBoundingClientRect().width),
        scrollWidth: col.scrollWidth,
        clipped: col.scrollWidth > col.clientWidth + 1,
      }
    }
    return out
  })

  const shot = join(ARTIFACTS, 'schedule-rows-preview.png')
  await p.screenshot({ path: shot, fullPage: true })
  await browser.close()
  console.log(JSON.stringify({ shot, measured }, null, 1))
  const bad = Object.entries(measured).filter(([, m]) => m.clipped || m.overflow.length)
  if (bad.length) {
    console.error('CLIPPED:', bad.map(([k]) => k).join(', '))
    process.exit(1)
  }
}

main().catch((e) => {
  console.error('FAIL', e.message)
  process.exit(1)
})
