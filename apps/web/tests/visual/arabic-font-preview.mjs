#!/usr/bin/env node
/**
 * Visual check for THM-004's acceptance: "diacritized preview renders without
 * clipping at 150 percent text size".
 *
 * It renders the preview markup in the three faces the picker offers, using the
 * real `:lang(ar)` rules read straight out of app/globals.css and the real
 * preview sample read straight out of the core typography tokens, so the harness
 * cannot drift from either. Both Arabic faces are fetched once from Google
 * Fonts as woff2 and referenced with file:// URLs, because next/font's bundling
 * only exists after a build; that is the one difference from the app.
 *
 * Usage (from the repo root, with playwright installed):
 *   node apps/web/tests/visual/arabic-font-preview.mjs
 *
 * It writes artifacts/arabic-font-preview-150.png beside this file and prints
 * the measured ink box per face. Run it after changing the preview markup, the
 * sample, or the Arabic rules.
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

function previewSample() {
  const src = readFileSync(join(REPO, 'packages/core/src/settings/appearance.ts'), 'utf8')
  const m = src.match(/ARABIC_PREVIEW_SAMPLE =\s*\n?\s*'([^']+)'/)
  if (!m) throw new Error('ARABIC_PREVIEW_SAMPLE not found')
  return m[1]
}

function arabicRules() {
  const css = readFileSync(join(REPO, 'apps/web/app/globals.css'), 'utf8')
  const start = css.indexOf('/* ---- Arabic and RTL typography')
  if (start < 0) throw new Error('Arabic and RTL typography block not found')
  const rest = css.slice(start)
  const end = rest.indexOf('\n/* ----', 40)
  return (end > 0 ? rest.slice(0, end) : rest.slice(0, 4000)).trim()
}

function page(sample, css, plexFile, naskhFile) {
  const face = (family, file) =>
    `@font-face{font-family:'${family}';src:url('file://${file}') format('woff2');font-weight:400 700;font-display:block;}`
  const card = (id, label, family, leading) => `
  <div class="card" data-face="${id}">
    <div class="tag">${label}</div>
    <div class="preview" style="--lh-arabic-face:${family};--lh-arabic-leading:${leading}">
      <p lang="ar" dir="rtl">${sample}</p>
    </div>
  </div>`
  return `<!doctype html>
<html lang="ar" dir="rtl">
<head><meta charset="utf-8"><style>
${face('IBM Plex Sans Arabic', plexFile)}
${face('Noto Naskh Arabic', naskhFile)}
:root{--font-body:'IBM Plex Sans Arabic';--lh-font-scale:1}
body{background:#faf9f5;color:#1f1d1a;font-family:var(--font-body);margin:0;padding:24px;width:900px}
.card{border:1px solid #ddd;border-radius:8px;padding:16px;margin-bottom:16px}
.tag{font:12px/1.4 'IBM Plex Sans Arabic';color:#666;margin-bottom:8px;direction:ltr;text-align:left}
.preview p[lang=ar]{font-size:calc(1.5rem * var(--lh-font-scale,1));margin:0}
${css}
</style></head><body>
${card('plex', 'Plex Sans Arabic, 150% text size', "'IBM Plex Sans Arabic'", 1.75)}
${card('naskh', 'Noto Naskh Arabic, 150% text size', "'Noto Naskh Arabic'", 2)}
${card('system', 'device stack, 150% text size', 'system-ui', 1.85)}
</body></html>`
}

async function main() {
  mkdirSync(FONTS, { recursive: true })
  const plexFile = await grab('IBM Plex Sans Arabic', '400;700')
  const naskhFile = await grab('Noto Naskh Arabic', '400;700')
  const html = page(previewSample(), arabicRules(), plexFile, naskhFile)
  const htmlPath = join(ARTIFACTS, 'arabic-font-preview.html')
  writeFileSync(htmlPath, html)

  const { chromium } = await import('playwright')
  const browser = await chromium.launch({
    executablePath: process.env.CHROME_PATH || '/opt/google/chrome/chrome',
    args: ['--no-sandbox'],
  })
  const ctx = await browser.newContext({
    viewport: { width: 940, height: 700 },
    deviceScaleFactor: 2,
  })
  const pageObj = await ctx.newPage()
  await pageObj.goto(`file://${htmlPath}`, { waitUntil: 'load' })
  await pageObj.evaluate(() => document.fonts.ready)
  await pageObj.waitForTimeout(300)
  const measured = await pageObj.evaluate(() => {
    const out = {}
    for (const card of document.querySelectorAll('.card')) {
      const p = card.querySelector('p[lang=ar]')
      const cs = getComputedStyle(p)
      const range = document.createRange()
      range.selectNodeContents(p)
      const ink = range.getBoundingClientRect()
      const box = p.getBoundingClientRect()
      out[card.getAttribute('data-face')] = {
        fontFamily: cs.fontFamily,
        fontSize: cs.fontSize,
        lineHeight: cs.lineHeight,
        inkTop: Math.round(ink.top - box.top),
        inkBottom: Math.round(box.bottom - ink.bottom),
        overflowY: p.scrollHeight - p.clientHeight,
        clipped: ink.top < box.top - 0.5 || ink.bottom > box.bottom + 0.5,
      }
    }
    return out
  })
  const shot = join(ARTIFACTS, 'arabic-font-preview-150.png')
  await pageObj.screenshot({ path: shot, fullPage: true })
  await browser.close()
  console.log(JSON.stringify({ shot, measured }, null, 1))
  const clipped = Object.entries(measured).filter(([, m]) => m.clipped || m.overflowY > 0)
  if (clipped.length) {
    console.error('CLIPPED:', clipped.map(([k]) => k).join(', '))
    process.exit(1)
  }
}

main().catch((e) => {
  console.error('FAIL', e.message)
  process.exit(1)
})
