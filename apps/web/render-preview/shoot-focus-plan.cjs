const path = require('node:path')
const { chromium } = require('playwright')

const shots = [
  [1280, 900, '1280', 'ar'],
  [1280, 900, '1280', 'en'],
  [360, 800, '360', 'ar'],
]

;(async () => {
  const browser = await chromium.launch({ channel: 'chrome', args: ['--no-sandbox', '--no-proxy-server'] })
  for (const [width, height, label, locale] of shots) {
    for (const theme of ['light', 'dark']) {
      const context = await browser.newContext({
        viewport: { width, height },
        deviceScaleFactor: 2,
        colorScheme: theme,
        locale: locale === 'ar' ? 'ar-EG' : 'en-GB',
      })
      const page = await context.newPage()
      page.setDefaultTimeout(30000)
      const errors = []
      page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text().slice(0, 160)) })
      page.on('pageerror', (e) => errors.push('pageerror: ' + String(e).slice(0, 200)))
      await page.goto(
        `file://${path.join(__dirname, 'focus-plan.html')}?locale=${locale}&changed=1`,
        { waitUntil: 'load' },
      )
      await page.waitForTimeout(800)
      const probe = await page.evaluate(() => {
        const doc = document.documentElement
        return {
          dir: doc.getAttribute('dir'),
          blocks: document.querySelectorAll('[data-testid="focus-plan-block"]').length,
          current: !!document.querySelector('[data-testid="focus-plan-current"]'),
          more: (document.querySelector('[data-testid="focus-plan-more"]') || {}).textContent || null,
          changed: !!document.querySelector('[data-testid="focus-plan-changed"]'),
          doc: [doc.scrollWidth, doc.clientWidth],
          text: document.body.innerText.replace(/\n+/g, ' | ').slice(0, 400),
        }
      })
      await page.screenshot({ path: `/downloads/focus-plan-${locale}-${label}-${theme}.png`, fullPage: true })
      console.log(label, locale, theme, JSON.stringify(probe))
      if (errors.length) console.log('  errors:', JSON.stringify(errors.slice(0, 4)))
      await context.close()
    }
  }
  await browser.close()
})()
