#!/usr/bin/env node
/**
 * Shooter for the /review harness (review.html + review-bundle.js).
 *
 *   node render-preview/shoot-review.mjs --out /tmp/review/before [--states setup,card] [--langs en,ar] [--themes dark,light]
 *
 * Serves render-preview over http (localStorage needs a real origin: the stored locale and the
 * theme both live there), then drives the page at phone width and writes one PNG per state/language/
 * theme, plus a JSONL row of the numbers that decide whether the layout is right.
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

const out = arg('out', '/tmp/review/shots')
const states = arg('states', 'setup,empty,card,revealed,wrong,long,done').split(',')
const langs = arg('langs', 'en,ar').split(',')
const themes = arg('themes', 'dark,light').split(',')
const width = Number(arg('width', 390))
const height = Number(arg('height', 844))

fs.mkdirSync(out, { recursive: true })

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.woff2': 'font/woff2',
  '.json': 'application/json',
}
const server = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://localhost')
  const file = path.join(here, path.normalize(url.pathname).replace(/^\/+/, ''))
  if (!file.startsWith(here) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
    res.writeHead(404).end('not found')
    return
  }
  res.writeHead(200, { 'content-type': MIME[path.extname(file)] ?? 'application/octet-stream' })
  fs.createReadStream(file).pipe(res)
})
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
const base = `http://127.0.0.1:${server.address().port}`

/** What each state does after load: the session keys are the page's own (space reveals, 3 grades). */
async function drive(page, state) {
  const settle = (ms = 500) => page.waitForTimeout(ms)
  if (state === 'revealed' || state === 'long') {
    await page.keyboard.press(' ')
    await settle(600)
  } else if (state === 'wrong') {
    await page.keyboard.press(' ')
    await settle(400)
    await page.keyboard.press('1')
    await settle(700)
  } else if (state === 'done') {
    for (let i = 0; i < 3; i += 1) {
      await page.keyboard.press(' ')
      await settle(300)
      await page.keyboard.press('3')
      await settle(500)
    }
    await settle(600)
  }
}

const rows = []
const browser = await chromium.launch({
  executablePath: process.env.BROWSER_RENDER_CHROME || '/usr/bin/google-chrome',
  args: ['--no-sandbox'],
})

for (const state of states) {
  for (const lang of langs) {
    for (const theme of themes) {
      const context = await browser.newContext({
        viewport: { width, height },
        deviceScaleFactor: 2,
        hasTouch: true,
        isMobile: true,
        locale: lang === 'ar' ? 'ar-EG' : 'en-US',
      })
      const page = await context.newPage()
      const errors = []
      page.on('console', (m) => {
        if (m.type() === 'error') errors.push(m.text().slice(0, 160))
        if (m.type() === 'warning' && m.text().includes('unhandled'))
          errors.push(m.text().slice(0, 160))
      })
      page.on('pageerror', (e) => errors.push('pageerror: ' + String(e).slice(0, 200)))

      await page.addInitScript(
        ([language, mode]) => {
          // Settings are stored as JSON: readStoredSetting parses the raw string.
          localStorage.setItem('language.locale', JSON.stringify(language))
          localStorage.setItem('language.numerals', JSON.stringify('auto'))
          // The app always carries `data-theme` (`app/layout.tsx` sets it, default atelier), and
          // `--ac-strong` is only declared inside a palette selector. Dropping the attribute for the
          // light frame deleted the palette, so every primary button fell back to a literal indigo
          // the app never paints. Both modes get the palette; only the `dark` class changes.
          document.addEventListener('DOMContentLoaded', () => {
            const el = document.documentElement
            el.classList.toggle('dark', mode === 'dark')
            el.dataset.theme = 'atelier'
          })
        },
        [lang, theme],
      )

      await page.goto(`${base}/review.html?state=${state}`, { waitUntil: 'load' })
      await page.waitForSelector('#root main', { timeout: 15000 }).catch(() => {})
      await page.waitForTimeout(900)
      await drive(page, state)

      const numbers = await page.evaluate(() => {
        const doc = document.documentElement
        const text = (document.body.innerText || '').replace(/\s+/g, ' ').trim()
        const vw = doc.clientWidth
        const over = [...document.querySelectorAll('body *')]
          .map((el) => ({ el, r: el.getBoundingClientRect() }))
          .filter(({ r }) => r.width > 0 && (r.right > vw + 1 || r.left < -1))
          .slice(0, 8)
          .map(({ el, r }) => ({
            tag: el.tagName.toLowerCase(),
            cls: String(el.className).slice(0, 60),
            left: Math.round(r.left),
            right: Math.round(r.right),
            text: (el.textContent || '').trim().slice(0, 30),
          }))
        const smallTargets = [...document.querySelectorAll('button, a[href], [role="button"]')]
          .map((el) => ({ el, r: el.getBoundingClientRect() }))
          .filter(({ r }) => r.width > 0 && (r.height < 44 || r.width < 44))
          .map(({ el, r }) => ({
            h: Math.round(r.height),
            w: Math.round(r.width),
            text: (el.textContent || el.getAttribute('aria-label') || '').trim().slice(0, 28),
          }))
        // Read the palette back rather than trusting the class string: `--ac-strong` lives only
        // inside a palette selector, so a missing `data-theme` shows here as an empty value and an
        // indigo button, not as a frame that looks plausible.
        const rootStyle = getComputedStyle(doc)
        const primary = [...document.querySelectorAll('button')].find((b) =>
          String(b.className).includes('bg-(--ac-strong)'),
        )
        return {
          theme: doc.dataset.theme ?? null,
          accent: rootStyle.getPropertyValue('--ac-strong').trim() || null,
          accentPaint: primary ? getComputedStyle(primary).backgroundColor : null,
          overflow: doc.scrollWidth - doc.clientWidth,
          scrollWidth: doc.scrollWidth,
          height: doc.scrollHeight,
          dir: doc.dir,
          lang: doc.lang,
          text: text.slice(0, 400),
          rawKeys: (text.match(/\b[a-z]+(\.[a-z0-9-]+){2,}\b/g) || []).slice(0, 6),
          latinOnArabic:
            doc.lang === 'ar'
              ? (text.match(/[A-Za-z]{3,}(?:[ -][A-Za-z]{2,})*/g) || []).slice(0, 10)
              : [],
          overflowing: over,
          smallTargets: smallTargets.slice(0, 12),
          fontsLoaded: [...document.fonts]
            .filter((f) => f.family.includes('Plex'))
            .map((f) => f.status),
        }
      })

      const file = path.join(out, `review-${state}-${lang}-${theme}-${width}.png`)
      // Wait for the vendored faces before the pixels are taken (#8044): a shot that races
      // the font load is the right family at the wrong weight, which looks entirely right.
      await page.evaluate(() => document.fonts.ready)
      await page.screenshot({ path: file, fullPage: true })
      const row = { state, lang, theme, width, file, errors: errors.slice(0, 4), ...numbers }
      rows.push(row)
      console.log(
        `${state} ${lang} ${theme}: theme=${numbers.theme} accent=${numbers.accent} ` +
          `paint=${numbers.accentPaint} overflow=${numbers.overflow} h=${numbers.height} ` +
          `small=${numbers.smallTargets.length} rawKeys=${numbers.rawKeys.length} latin=${numbers.latinOnArabic.length}` +
          (errors.length ? ` errors=${errors.length}` : ''),
      )
      if (numbers.rawKeys.length) console.log('  rawKeys', JSON.stringify(numbers.rawKeys))
      if (numbers.latinOnArabic.length)
        console.log('  latin', JSON.stringify(numbers.latinOnArabic))
      if (errors.length) console.log('  errors', JSON.stringify(errors.slice(0, 2)))
      await context.close()
    }
  }
}

await browser.close()
server.close()
fs.writeFileSync(path.join(out, 'report.json'), JSON.stringify(rows, null, 2))
console.log(`\n${rows.length} shots -> ${out}`)
