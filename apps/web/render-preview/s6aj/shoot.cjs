// Photographs the five S6-AJ panel screens: en/ar x light/dark x 360/1280. Shots to /downloads/s6aj, probe results to /tmp/s6aj-results.json.
const fs = require('node:fs')
const path = require('node:path')
const { chromium } = require('playwright')
const out = '/downloads/s6aj'
fs.mkdirSync(out, { recursive: true })
const screens = process.argv[2]
  ? process.argv[2].split(',')
  : ['deadends', 'external', 'anchors', 'humanid', 'home']
;(async () => {
  const browser = await chromium.launch({
    executablePath: '/usr/bin/google-chrome',
    args: ['--no-sandbox'],
  })
  const rows = []
  for (const screen of screens)
    for (const w of [360, 1280])
      for (const theme of ['light', 'dark'])
        for (const lang of ['en', 'ar']) {
          const ctx = await browser.newContext({
            viewport: { width: w, height: 800 },
            deviceScaleFactor: 1,
          })
          const page = await ctx.newPage()
          const errors = []
          page.on('pageerror', (e) => errors.push(String(e).slice(0, 200)))
          page.on('console', (m) => m.type() === 'error' && errors.push(m.text().slice(0, 200)))
          await page.goto(
            `file://${path.join(__dirname, 'page.html')}?screen=${screen}&lang=${lang}&theme=${theme}`,
          )
          await page.waitForTimeout(700)
          const file = `${out}/${screen}-${w}-${theme}-${lang}.png`
          await page.screenshot({ path: file, fullPage: true })
          const probe = await page.evaluate(() => {
            const vw = document.documentElement.clientWidth
            const bad = []
            document.querySelectorAll('body *').forEach((el) => {
              const r = el.getBoundingClientRect()
              if (r.width && (r.right > vw + 1 || r.left < -1))
                bad.push(el.tagName + '.' + String(el.className).slice(0, 50))
            })
            const clipped = []
            document.querySelectorAll('body *').forEach((el) => {
              const s = getComputedStyle(el)
              if (
                el.scrollWidth > el.clientWidth + 1 &&
                /hidden|clip/.test(s.overflowX) &&
                el.clientWidth
              )
                clipped.push(el.tagName + '.' + String(el.className).slice(0, 50))
            })
            const small = []
            document.querySelectorAll('button, a, input').forEach((el) => {
              const r = el.getBoundingClientRect()
              if (r.width && r.height && r.height < 24 && r.width < 24)
                small.push(el.tagName + '.' + String(el.className).slice(0, 40))
            })
            return {
              dir: document.documentElement.dir,
              overflow: document.documentElement.scrollWidth - vw,
              textLen: document.body.innerText.length,
              outside: bad.slice(0, 5),
              clipped: clipped.slice(0, 5),
              small: small.slice(0, 5),
            }
          })
          rows.push({ screen, w, theme, lang, errors, file, ...probe })
          await ctx.close()
        }
  fs.writeFileSync('/tmp/s6aj-results.json', JSON.stringify(rows, null, 1))
  await browser.close()
  for (const r of rows)
    console.log(
      path.basename(r.file),
      'dir=' + r.dir,
      'ovf=' + r.overflow,
      'txt=' + r.textLen,
      r.outside.length ? 'OUT:' + r.outside.join(',') : '',
      r.clipped.length ? 'CLIP:' + r.clipped.join(',') : '',
      r.small.length ? 'SMALL:' + r.small.join(',') : '',
      r.errors.length ? 'ERR:' + r.errors[0] : '',
    )
})()
