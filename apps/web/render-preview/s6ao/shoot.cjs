// Photographs the page shell with the editor inside it: en/ar x light/dark x 360/1280.
// Shots go to /downloads/s6ao, probe results to /tmp/s6ao-results.json.
const fs = require('node:fs')
const path = require('node:path')
const { chromium } = require('playwright')

const out = '/downloads/s6ao'
fs.mkdirSync(out, { recursive: true })
const discover = process.argv.includes('--discover')
const widths = process.argv.includes('--one') ? [360] : [360, 1280]

;(async () => {
  const browser = await chromium.launch({
    executablePath: '/usr/bin/google-chrome',
    args: ['--no-sandbox'],
  })
  const rows = []
  for (const w of widths)
    for (const theme of ['light', 'dark'])
      for (const lang of ['en', 'ar']) {
        const ctx = await browser.newContext({
          viewport: { width: w, height: 900 },
          deviceScaleFactor: 1,
        })
        const page = await ctx.newPage()
        const errors = []
        page.on('pageerror', (e) => errors.push((e.stack || String(e)).slice(0, 1600)))
        page.on('console', (m) => m.type() === 'error' && errors.push(m.text().slice(0, 400)))
        const url = `file://${path.join(__dirname, 'page.html')}?lang=${lang}&theme=${theme}${discover ? '&discover=1' : ''}`
        await page.goto(url)
        await page.waitForTimeout(1500)
        const file = `${out}/shell-${w}-${theme}-${lang}.png`
        await page.screenshot({ path: `${out}/top-${w}-${theme}-${lang}.png` })
        await page.screenshot({ path: file, fullPage: true })
        // The editor sits under the page chrome; photograph it in place, in the same shell.
        const editor = page.locator('textarea').nth(1)
        if (await editor.count()) {
          await editor.scrollIntoViewIfNeeded()
          await page.waitForTimeout(300)
          await page.screenshot({ path: `${out}/edit-${w}-${theme}-${lang}.png` })
        }
        const probe = await page.evaluate(() => {
          const vw = document.documentElement.clientWidth
          const bad = []
          const clipped = []
          const small = []
          for (const el of document.querySelectorAll('body *')) {
            const r = el.getBoundingClientRect()
            if (r.width && (r.right > vw + 1 || r.left < -1))
              bad.push(el.tagName.toLowerCase() + '.' + String(el.className).slice(0, 60))
            const s = getComputedStyle(el)
            if (
              el.scrollWidth > el.clientWidth + 1 &&
              /hidden|clip/.test(s.overflowX) &&
              el.clientWidth
            )
              clipped.push(el.tagName.toLowerCase() + '.' + String(el.className).slice(0, 60))
            if ((el.tagName === 'BUTTON' || el.getAttribute('role') === 'button') && r.width) {
              if (r.width < 24 || r.height < 24)
                small.push(
                  (el.getAttribute('aria-label') || el.textContent || '').trim().slice(0, 30) +
                    ` ${Math.round(r.width)}x${Math.round(r.height)}`,
                )
            }
          }
          const g = (window.__g ||= {})
          g.__n = g.__n || 0
          g.__n++
          return {
            dir: document.documentElement.dir,
            overflow: document.documentElement.scrollWidth - vw,
            bodyBg: getComputedStyle(document.body).backgroundColor,
            textLen: document.body.innerText.length,
            rawKeys: [
              ...new Set(
                document.body.innerText.match(/\b[a-z][a-z0-9-]*(\.[a-z0-9-]+){2,}\b/g) || [],
              ),
            ].slice(0, 10),
            rawPlaceholders: [
              ...new Set(document.body.innerText.match(/\{[a-zA-Z]+\}/g) || []),
            ].slice(0, 10),
            headings: [...document.querySelectorAll('h1,h2,h3')]
              .map((h) => (h.textContent || '').trim().slice(0, 50))
              .filter(Boolean)
              .slice(0, 10),
            latin: (document.body.innerText.match(/[A-Za-z]{4,}/g) || []).length,
            outside: bad.slice(0, 6),
            clipped: clipped.slice(0, 6),
            smallTargets: small.slice(0, 8),
            requests: (window.__requests || []).map((r) => r.method + ' ' + r.path).slice(0, 80),
            misses: [...new Set(window.__misses || [])].slice(0, 80),
            access: [...new Set(window.__access || [])].slice(0, 400),
          }
        })
        rows.push({ w, theme, lang, file, errors, probe })
        await ctx.close()
      }
  fs.writeFileSync('/tmp/s6ao-results.json', JSON.stringify(rows, null, 1))
  await browser.close()
  for (const r of rows) {
    console.log(
      `\n== ${r.w} ${r.theme} ${r.lang} dir=${r.probe.dir} ovf=${r.probe.overflow} txt=${r.probe.textLen}`,
    )
    if (r.probe.rawKeys.length) console.log(' RAWKEY', r.probe.rawKeys.join(' | '))
    if (r.probe.rawPlaceholders.length)
      console.log(' PLACEHOLDER', r.probe.rawPlaceholders.join(' | '))
    if (r.probe.outside.length) console.log(' OUT', r.probe.outside.join(' | '))
    if (r.probe.clipped.length) console.log(' CLIP', r.probe.clipped.join(' | '))
    if (r.probe.smallTargets.length) console.log(' SMALL', r.probe.smallTargets.join(' | '))
    if (r.errors.length) console.log(' ERR', r.errors[0])
  }
})()
