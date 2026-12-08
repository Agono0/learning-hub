#!/usr/bin/env node
/**
 * Shooter for the Coherence & Pacer Studio harness (coherence.html + coherence-bundle.js).
 *
 *   node render-preview/shoot-coherence.mjs --out /tmp/coh-after [--states idle,run] [--widths 390,1280]
 *
 * Serves render-preview over http (the stored locale needs a real origin), then drives the studio at
 * each width in English and Arabic, dark and light, and writes one PNG per combination plus a JSON
 * row holding the numbers that decide whether the surface is right: overflow, the computed colours of
 * the lines the defect list named (with their contrast ratios against what is actually behind them),
 * and any Latin word left on the Arabic screen.
 */
import fs from 'node:fs'
import http from 'node:http'
import path from 'node:path'
import { chromium } from 'playwright'

const here = import.meta.dirname

function arg(name, fallback) {
  const i = process.argv.indexOf(`--${name}`)
  return i > 0 ? process.argv[i + 1] : fallback
}

const out = arg('out', '/tmp/coh-shots')
const states = arg('states', 'idle,run').split(',')

/**
 * What each state asks the entry for. `done-*` runs a two-second session to its end so the
 * completion banner exists, then tells the studio what the host did with the session; `history-*`
 * renders the priming panel under it with fixture rows or its empty state.
 */
const STATE_QUERY = {
  idle: '',
  run: '&run=1',
  'done-saved': '&run=1&record=saved&panel=rows',
  'done-failed': '&run=1&record=failed&panel=rows',
  'done-saving': '&run=1&record=saving&panel=rows',
  'history-rows': '&panel=rows',
  'history-empty': '&panel=empty',
  'history-failed': '&panel=failed',
}
const widths = arg('widths', '390,1280').split(',').map(Number)
const langs = arg('langs', 'en,ar').split(',')
const themes = arg('themes', 'dark,light').split(',')

fs.mkdirSync(out, { recursive: true })

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.woff2': 'font/woff2',
  '.json': 'application/json',
  '.png': 'image/png',
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://localhost')
  const file = path.join(here, path.normalize(url.pathname).replace(/^\/+/, ''))
  if (!file.startsWith(here) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
    res.writeHead(404).end('not found')
    return
  }
  res.writeHead(200, { 'content-type': MIME[path.extname(file)] || 'application/octet-stream' })
  fs.createReadStream(file).pipe(res)
})

await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
const base = `http://127.0.0.1:${server.address().port}`

/** sRGB luminance and the WCAG ratio, so a claim about "nearly vanishes" is a number. */
const CONTRAST_HELPERS = `
  // Colours come back as oklab() from this build, so every value is resolved through a canvas
  // rather than parsed with a regex: a regex on oklab reads the wrong numbers and calls a failing
  // pair clean.
  const toRgba = (color) => {
    const c = document.createElement('canvas')
    c.width = c.height = 1
    const ctx = c.getContext('2d')
    ctx.clearRect(0, 0, 1, 1)
    ctx.fillStyle = color
    ctx.fillRect(0, 0, 1, 1)
    const d = ctx.getImageData(0, 0, 1, 1).data
    return [d[0], d[1], d[2], d[3] / 255]
  }
  const over = (fg, bg) => {
    const a = fg[3]
    return [fg[0] * a + bg[0] * (1 - a), fg[1] * a + bg[1] * (1 - a), fg[2] * a + bg[2] * (1 - a), 1]
  }
  const lum = (rgb) => {
    const [r, g, b] = rgb.slice(0, 3).map((v) => {
      const s = v / 255
      return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4)
    })
    return 0.2126 * r + 0.7152 * g + 0.0722 * b
  }
  const ratio = (fg, bg) => {
    const a = lum(fg) + 0.05
    const b = lum(bg) + 0.05
    return Math.round((Math.max(a, b) / Math.min(a, b)) * 100) / 100
  }
  const stack = (el) => {
    const layers = []
    let node = el
    while (node) {
      const bg = getComputedStyle(node).backgroundColor
      if (bg && bg !== 'rgba(0, 0, 0, 0)') layers.push(toRgba(bg))
      node = node.parentElement
    }
    let base = [255, 255, 255, 1]
    for (let i = layers.length - 1; i >= 0; i--) base = over(layers[i], base)
    return base
  }
  const rgbText = (rgba) => 'rgb(' + rgba.slice(0, 3).map((v) => Math.round(v)).join(',') + ')'
`

const PROBE = `(() => {
  ${CONTRAST_HELPERS}
  const text = (el) => (el?.textContent || '').trim().replace(/\\s+/g, ' ').slice(0, 90)
  const byText = (re) => [...document.querySelectorAll('p,span,div,button')]
    .filter((el) => el.children.length === 0 && re.test(text(el)))[0] || null
  const measure = (el) => {
    if (!el) return null
    const cs = getComputedStyle(el)
    const behind = stack(el)
    const fg = over(toRgba(cs.color), behind)
    return { text: text(el), color: rgbText(fg), bg: rgbText(behind), ratio: ratio(fg, behind), size: cs.fontSize }
  }
  const card = document.querySelector('.grid.sm\\\\:grid-cols-4') || null
  const cardBg = card ? rgbText(stack(card)) : null
  const latin = [...new Set((document.body.innerText.match(/[A-Za-z][A-Za-z'’-]{2,}/g) || []))]
  return {
    overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    height: document.documentElement.scrollHeight,
    dir: document.documentElement.dir,
    lang: document.documentElement.lang,
    theme: document.documentElement.dataset.theme ?? null,
    dark: document.documentElement.classList.contains('dark'),
    cardBg,
    lines: {
      subtitle: measure(byText(/Synchronize baroreflex|زامن تذبذبات/)),
      honesty: measure(byText(/Counted from this session|محسوب من منظم/)),
      progress: measure(byText(/^Session progress$|^تقدم الجلسة$/)),
      reset: measure([...document.querySelectorAll('button')].find((b) => /^(Reset|تصفير)$/.test(text(b)))),
      statLabel: measure(byText(/^(Breath cycles|دورات النفس)$/)),
      statHint: measure(byText(/^(of \\d+ min|من \\d+ دقيقة)$/)),
      protocolIdle: measure([...document.querySelectorAll('button')].find((b) => /breaths\\/min|نفس\\/دقيقة/.test(text(b)) && !b.disabled)),
      guidance: measure(document.querySelector('.mt-6.text-center')),
      phase: measure(document.querySelector('.uppercase.tracking-wider')),
    },
    latinOnArabic: document.documentElement.dir === 'rtl' ? latin.slice(0, 12) : [],
    bodyText: document.body.innerText.slice(0, 700),
  }
})()`

const browser = await chromium.launch({
  executablePath: process.env.BROWSER_RENDER_CHROME || '/usr/bin/google-chrome',
  args: ['--no-sandbox'],
})
const rows = []

for (const state of states) {
  for (const width of widths) {
    const height = width <= 480 ? 844 : 900
    for (const lang of langs) {
      for (const theme of themes) {
        const context = await browser.newContext({
          viewport: { width, height },
          deviceScaleFactor: 2,
          hasTouch: width <= 480,
          isMobile: width <= 480,
        })
        const page = await context.newPage()
        const errors = []
        page.on('pageerror', (e) => errors.push(String(e).slice(0, 200)))
        page.on('console', (m) => {
          if (m.type() === 'error') errors.push(m.text().slice(0, 200))
        })
        await page.addInitScript(
          ([th]) => {
            document.addEventListener('DOMContentLoaded', () => {
              const el = document.documentElement
              el.classList.toggle('dark', th === 'dark')
              el.dataset.theme = 'atelier'
            })
          },
          [theme],
        )
        await page.goto(`${base}/coherence.html?lang=${lang}${STATE_QUERY[state] ?? ''}`, {
          waitUntil: 'load',
        })
        await page.waitForSelector('#root button', { timeout: 15000 }).catch(() => {})
        await page.waitForTimeout(state.startsWith('done') || state === 'run' ? 4200 : 1200)

        const numbers = await page.evaluate(PROBE)
        const arabic = await page.evaluate(() => /[\u0600-\u06FF]/.test(document.body.innerText))
        if (lang === 'ar' && !arabic) {
          errors.push('Arabic frame with no Arabic text on the page')
        }
        const file = path.join(out, `coherence-${state}-${lang}-${theme}-${width}.png`)
        // Wait for the vendored faces before the pixels are taken (#8044): a shot that races
        // the font load is the right family at the wrong weight, which looks entirely right.
        await page.evaluate(() => document.fonts.ready)
        await page.screenshot({ path: file, fullPage: true })
        const row = {
          state,
          lang,
          theme,
          width,
          height,
          file,
          arabicText: arabic,
          errors: errors.slice(0, 3),
          ...numbers,
        }
        rows.push(row)
        console.log(
          `${state} ${lang} ${theme} ${width}: overflow=${numbers.overflow} h=${numbers.height} ` +
            `card=${numbers.cardBg} subtitle=${numbers.lines.subtitle?.ratio ?? '-'} ` +
            `honesty=${numbers.lines.honesty?.ratio ?? '-'} reset=${numbers.lines.reset?.ratio ?? '-'} ` +
            `latin=${numbers.latinOnArabic.length} errors=${errors.length}`,
        )
        await context.close()
      }
    }
  }
}

fs.writeFileSync(path.join(out, 'report.json'), JSON.stringify(rows, null, 2))
await browser.close()
server.close()
console.log(`\n${rows.length} frames -> ${out}`)
