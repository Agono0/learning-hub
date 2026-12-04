// Photographs the S6-AO editor surfaces: 360/1280 x light/dark x en/ar. Shots to /downloads/s6ao,
// probe results to /tmp/s6ao-results.json.
const fs = require('node:fs')
const path = require('node:path')
const { chromium } = require('playwright')
const out = '/downloads/s6ao'
fs.mkdirSync(out, { recursive: true })
const screens = process.argv[2]
  ? process.argv[2].split(',')
  : ['blocks', 'blocks-ro', 'live', 'thread', 'regions', 'cursors']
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
          page.on('pageerror', (e) => errors.push(String(e).slice(0, 300)))
          page.on('console', (m) => m.type() === 'error' && errors.push(m.text().slice(0, 300)))
          await page.goto(
            `file://${path.join(__dirname, 'page.html')}?screen=${screen}&lang=${lang}&theme=${theme}`,
          )
          await page.waitForTimeout(900)
          const file = `${out}/${screen}-${w}-${theme}-${lang}.png`
          await page.screenshot({ path: file, fullPage: true })
          const probe = await page.evaluate(() => {
            const vw = document.documentElement.clientWidth
            const bad = []
            const clipped = []
            document.querySelectorAll('body *').forEach((el) => {
              const r = el.getBoundingClientRect()
              if (r.width && (r.right > vw + 1 || r.left < -1))
                bad.push(el.tagName + '.' + String(el.className).slice(0, 60))
              const s = getComputedStyle(el)
              if (
                el.scrollWidth > el.clientWidth + 1 &&
                /hidden|clip/.test(s.overflowX) &&
                el.clientWidth
              )
                clipped.push(el.tagName + '.' + String(el.className).slice(0, 60))
            })
            return {
              dir: document.documentElement.dir,
              overflow: document.documentElement.scrollWidth - vw,
              bodyBg: getComputedStyle(document.body).backgroundColor,
              textLen: document.body.innerText.length,
              text: document.body.innerText.slice(0, 400),
              outside: bad.slice(0, 6),
              clipped: clipped.slice(0, 6),
            }
          })
          rows.push({ screen, w, theme, lang, errors, file, ...probe })
          await ctx.close()
        }
  fs.writeFileSync('/tmp/s6ao-results.json', JSON.stringify(rows, null, 1))
  await browser.close()
  for (const r of rows)
    console.log(
      path.basename(r.file),
      'dir=' + r.dir,
      'ovf=' + r.overflow,
      'txt=' + r.textLen,
      r.outside.length ? 'OUT:' + r.outside.join(',') : '',
      r.clipped.length ? 'CLIP:' + r.clipped.join(',') : '',
      r.errors.length ? 'ERR:' + r.errors[0] : '',
    )
})()
