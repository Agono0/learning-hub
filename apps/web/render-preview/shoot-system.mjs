#!/usr/bin/env node
/**
 * RV-6 runner: photographs system-entry.tsx once per route, width and theme.
 *   node render-preview/build.mjs system
 *   node render-preview/shoot-system.mjs --out DIR [--only /billing,/terms]
 * Writes DIR/<route>-<width>-<theme>.png and DIR/system-report.json (overflow, console errors, text size).
 */
import fs from 'node:fs'
import path from 'node:path'
import { chromium } from 'playwright'

const arg = (n, d) => {
  const i = process.argv.indexOf(`--${n}`)
  return i > 0 ? process.argv[i + 1] : d
}
const out = arg('out', '/tmp/system-shots')
const only = arg('only', '')
const lang = arg('lang', 'en')
const palette = arg('palette', '')
const ws = arg('ws', '0')
const report1 = arg('report', '0')
const click = arg('click', '')
const contrast = arg('contrast', '0') === '1'
const reduced = arg('reduced', '0') === '1'
const widths = arg('widths', '360,1280').split(',').map(Number)
const themes = arg('themes', 'light,dark').split(',')
const tag = [
  lang !== 'en' ? lang : '',
  palette,
  ws === '1' ? 'ws' : '',
  report1 === '1' ? 'rep' : '',
  reduced ? 'rm' : '',
]
  .filter(Boolean)
  .join('-')
const src = fs.readFileSync(path.join(import.meta.dirname, 'system-entry.tsx'), 'utf8')
let routes = [...src.matchAll(/^ {2}'(\/[^']*)': P\d+,/gm)].map((m) => m[1])
if (only) routes = routes.filter((r) => only.split(',').includes(r))
fs.mkdirSync(out, { recursive: true })
const page0 = 'file://' + path.join(import.meta.dirname, 'system.html')
const browser = await chromium.launch({
  executablePath: process.env.BROWSER_RENDER_CHROME || '/usr/bin/google-chrome',
})
const report = []
for (const route of routes)
  for (const width of widths)
    for (const theme of themes) {
      const fname = `${route.replace(/\W+/g, '_').replace(/^_/, '')}${tag ? '-' + tag : ''}-${width}-${theme}.png`
      if (
        fs.existsSync(path.join(out, fname)) &&
        fs.existsSync(path.join(out, 'report.jsonl')) &&
        fs.readFileSync(path.join(out, 'report.jsonl'), 'utf8').includes(`"file":"${fname}"`)
      )
        continue
      const ctx = await browser.newContext({
        viewport: { width, height: 800 },
        reducedMotion: reduced ? 'reduce' : 'no-preference',
      })
      const page = await ctx.newPage()
      const errors = []
      page.on('pageerror', (e) => errors.push(String(e.message).slice(0, 160)))
      page.on('console', (m) => m.type() === 'error' && errors.push(m.text().slice(0, 160)))
      await page.addInitScript((t) => {
        document.addEventListener('DOMContentLoaded', () =>
          document.documentElement.classList.toggle('dark', t === 'dark'),
        )
      }, theme)
      await page.goto(
        `${page0}?lang=${lang}&palette=${palette}&ws=${ws}&report=${report1}#${route}`,
      )
      await page.waitForTimeout(700)
      if (click) {
        await page
          .locator(click)
          .first()
          .click({ timeout: 2000 })
          .catch(() => {})
        await page.waitForTimeout(400)
      }
      const m = await page.evaluate(() => ({
        sw: document.documentElement.scrollWidth,
        cw: document.documentElement.clientWidth,
        textLen: (document.getElementById('root')?.innerText || '').length,
        head: (document.getElementById('root')?.innerText || '').replace(/\s+/g, ' ').slice(0, 140),
        rawKeys: (
          (document.getElementById('root')?.innerText || '').match(
            /\b[a-z]+(\.[a-z0-9-]+){2,}\b/g,
          ) || []
        ).slice(0, 5),
      }))
      const file = fname
      // Wait for the vendored faces before the pixels are taken (#8044): a shot that races
      // the font load is the right family at the wrong weight, which looks entirely right.
      await page.evaluate(() => document.fonts.ready)
      await page.screenshot({ path: path.join(out, file), fullPage: true })
      const low = contrast ? await measureContrastShot(page) : undefined
      report.push({
        route,
        width,
        theme,
        file,
        ...m,
        sideways: m.sw > m.cw,
        ...(low ? { contrast: low } : {}),
        errors: errors.slice(0, 3),
      })
      fs.appendFileSync(
        path.join(out, 'report.jsonl'),
        JSON.stringify(report[report.length - 1]) + '\n',
      )
      await ctx.close()
    }
await browser.close()
fs.writeFileSync(
  path.join(
    out,
    'system-report' + (only ? '-' + only.replace(/\W+/g, '_').slice(0, 40) : '') + '.json',
  ),
  JSON.stringify(report, null, 1),
)
console.log(`${report.length} shots`)

/**
 * Two passes. In the page: every element that owns text, with its colour and rect. Then the text is
 * made transparent, the page is photographed, and the background behind each element is the median of
 * the pixels in its rect, so gradients, glass and images count (no ancestor walking). WCAG AA: 4.5,
 * large text 3. Opacity on an ancestor is already in the pixels.
 */
async function measureContrastShot(page) {
  const items = await page.evaluate(() => {
    const out = []
    for (const el of document.querySelectorAll('#root *')) {
      const own =
        el.tagName === 'TEXTAREA' ||
        [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())
      if (!own) continue
      const cs = getComputedStyle(el)
      if (cs.visibility === 'hidden' || cs.display === 'none') continue
      const r = el.getBoundingClientRect()
      if (r.width < 2 || r.height < 2) continue
      out.push({
        text: el.textContent.trim().slice(0, 40),
        color: cs.color,
        px: parseFloat(cs.fontSize),
        bold: Number(cs.fontWeight) >= 700,
        x: r.left + window.scrollX,
        y: r.top + window.scrollY,
        w: r.width,
        h: r.height,
      })
    }
    return out
  })
  await page.addStyleTag({
    content:
      '#root *{color:transparent !important;-webkit-text-fill-color:transparent !important;text-shadow:none !important}',
  })
  // Wait for the vendored faces before the pixels are taken (#8044): a shot that races
  // the font load is the right family at the wrong weight, which looks entirely right.
  await page.evaluate(() => document.fonts.ready)
  const png = (await page.screenshot({ fullPage: true })).toString('base64')
  const res = await page.evaluate(
    async ({ items, png }) => {
      const img = new Image()
      img.src = 'data:image/png;base64,' + png
      await img.decode()
      const cv = document.createElement('canvas')
      cv.width = img.width
      cv.height = img.height
      const cx = cv.getContext('2d', { willReadFrequently: true })
      cx.drawImage(img, 0, 0)
      const col = document.createElement('canvas').getContext('2d', { willReadFrequently: true })
      const rgba = (css) => {
        col.clearRect(0, 0, 1, 1)
        col.fillStyle = css
        col.fillRect(0, 0, 1, 1)
        const d = col.getImageData(0, 0, 1, 1).data
        return [d[0], d[1], d[2], d[3] / 255]
      }
      const lum = ([r, g, b]) => {
        const f = (v) => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)
        return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b)
      }
      const fails = []
      let checked = 0
      for (const it of items) {
        const x = Math.max(0, Math.floor(it.x))
        const y = Math.max(0, Math.floor(it.y))
        const w = Math.min(Math.ceil(it.w), img.width - x)
        const h = Math.min(Math.ceil(it.h), img.height - y)
        if (w < 1 || h < 1) continue
        const d = cx.getImageData(x, y, w, h).data
        const n = d.length / 4
        const chans = [[], [], []]
        for (let i = 0; i < n; i += Math.max(1, Math.floor(n / 400)))
          for (let c = 0; c < 3; c++) chans[c].push(d[i * 4 + c])
        const bg = chans.map((a) => a.sort((p, q) => p - q)[Math.floor(a.length / 2)])
        const f = rgba(it.color)
        const fg = [0, 1, 2].map((i) => f[i] * f[3] + bg[i] * (1 - f[3]))
        const l1 = lum(fg)
        const l2 = lum(bg)
        const ratio = (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05)
        const large = it.px >= 24 || (it.px >= 18.66 && it.bold)
        checked++
        if (ratio < (large ? 3 : 4.5))
          fails.push({
            text: it.text,
            ratio: Math.round(ratio * 100) / 100,
            fg: it.color,
            bg: 'rgb(' + bg.join(',') + ')',
          })
      }
      return { checked, unknown: 0, fails: fails.slice(0, 8), failCount: fails.length }
    },
    { items, png },
  )
  await page.reload()
  return res
}
