// Photographs the five S6 screens: en/ar x light/dark x 390/1280. Shots go to /downloads/s6ag, probe results to /tmp/s6ag-results.json.
const fs = require('node:fs')
const path = require('node:path')
const { chromium } = require('playwright')
const out = '/downloads/s6ag'
fs.mkdirSync(out, { recursive: true })
const screens = process.argv[2]
  ? process.argv[2].split(',')
  : ['operator', 'invite', 'invite-terms', 'print', 'a11y', 'inbox']
;(async () => {
  const browser = await chromium.launch({
    executablePath: '/usr/bin/google-chrome',
    args: ['--no-sandbox'],
  })
  const rows = []
  for (const screen of screens)
    for (const w of [390, 1280])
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
          const shots = []
          const snap = async (tag) => {
            const file = `${out}/${screen}${tag}-${w}-${theme}-${lang}.png`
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
              return {
                dir: document.documentElement.dir,
                overflow: document.documentElement.scrollWidth - vw,
                bodyBg: getComputedStyle(document.body).backgroundColor,
                textLen: document.body.innerText.length,
                outside: bad.slice(0, 5),
                clipped: clipped.slice(0, 5),
              }
            })
            shots.push({ file, ...probe })
          }
          await snap('')
          if (screen === 'invite-terms') {
            await page.locator('button').first().click()
            await page.waitForTimeout(400)
            await snap('-refused')
            await page
              .locator('input[type=checkbox]')
              .first()
              .check()
              .catch(() => {})
            await page.waitForTimeout(200)
            await snap('-agreed')
            shots.push({
              gating: await page.evaluate(() =>
                document.querySelector('button')?.hasAttribute('disabled'),
              ),
            })
          }
          rows.push({ screen, w, theme, lang, errors, shots })
          await ctx.close()
        }
  fs.writeFileSync('/tmp/s6ag-results.json', JSON.stringify(rows, null, 1))
  await browser.close()
  for (const r of rows)
    for (const s of r.shots)
      if (s.file)
        console.log(
          path.basename(s.file),
          'dir=' + s.dir,
          'ovf=' + s.overflow,
          'txt=' + s.textLen,
          s.outside.length ? 'OUT:' + s.outside.join(',') : '',
          s.clipped.length ? 'CLIP:' + s.clipped.join(',') : '',
          r.errors.length ? 'ERR:' + r.errors[0] : '',
        )
})()
