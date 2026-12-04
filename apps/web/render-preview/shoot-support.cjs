const path = require('node:path')
const { chromium } = require('playwright')
;(async () => {
  const browser = await chromium.launch({
    executablePath: '/usr/bin/google-chrome',
    args: ['--no-sandbox'],
  })
  const out = []
  for (const [w, h] of [
    [1280, 800],
    [360, 780],
  ]) {
    for (const theme of ['light', 'dark']) {
      for (const lang of ['en', 'ar']) {
        const ctx = await browser.newContext({
          viewport: { width: w, height: h },
          deviceScaleFactor: 2,
        })
        const page = await ctx.newPage()
        const errors = []
        page.on('pageerror', (e) => errors.push(String(e).slice(0, 160)))
        await page.goto(
          `file://${path.join(__dirname, 'support.html')}?theme=${theme}&lang=${lang}`,
          { waitUntil: 'load' },
        )
        await page.waitForTimeout(400)
        // The two answers a person gets from the routes, so the shot shows the built bundle too.
        await page.click('[data-testid="support-self-check"] button')
        await page.click('[data-testid="support-bundle"] button')
        await page.waitForTimeout(500)
        const probe = await page.evaluate(() => ({
          overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
          bundleBuilt: document.querySelector('[data-testid="support-bundle-result"]') !== null,
          checked: document.querySelector('[data-testid="support-self-check-items"]') !== null,
        }))
        const file = `/downloads/support-${w}-${theme}-${lang}.png`
        await page.screenshot({ path: file, fullPage: true })
        out.push({ file, errors, ...probe })
        await ctx.close()
      }
    }
  }
  console.log(JSON.stringify(out, null, 1))
  await browser.close()
})()
