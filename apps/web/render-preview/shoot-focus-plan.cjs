const path = require('node:path')
const { chromium } = require('playwright')

const shots = [
  [1280, 900, '1280', 'ar'],
  [1280, 900, '1280', 'en'],
  [360, 800, '360', 'ar'],
]

;(async () => {
  const browser = await chromium.launch({
    channel: 'chrome',
    args: ['--no-sandbox', '--no-proxy-server'],
  })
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
      page.on('console', (m) => {
        if (m.type() === 'error') errors.push(m.text().slice(0, 160))
      })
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
          more:
            (document.querySelector('[data-testid="focus-plan-more"]') || {}).textContent || null,
          changed: !!document.querySelector('[data-testid="focus-plan-changed"]'),
          doc: [doc.scrollWidth, doc.clientWidth],
          text: document.body.innerText.replace(/\n+/g, ' | ').slice(0, 400),
        }
      })
      await page.screenshot({
        path: `/downloads/focus-plan-${locale}-${label}-${theme}.png`,
        fullPage: true,
      })
      console.log(label, locale, theme, JSON.stringify(probe))
      if (errors.length) console.log('  errors:', JSON.stringify(errors.slice(0, 4)))
      await context.close()
    }
  }
  // One block row, cropped at 2x, in each digit system. The clock is pinned so the range in the
  // crop is the same tomorrow, and the row text is printed beside it: the crop is the evidence,
  // this line says what it reads.
  for (const [numerals, name] of [
    ['auto', 'focus-plan-row-ar.png'],
    ['arab', 'focus-plan-row-ar-arab.png'],
  ]) {
    const context = await browser.newContext({
      viewport: { width: 1280, height: 900 },
      deviceScaleFactor: 2,
      colorScheme: 'light',
      locale: 'ar-EG',
    })
    const page = await context.newPage()
    await page.goto(
      `file://${path.join(__dirname, 'focus-plan.html')}?locale=ar&changed=1&now=04:20&numerals=${numerals}`,
      { waitUntil: 'load' },
    )
    await page.waitForTimeout(600)
    const row = page.locator('[data-testid="focus-plan-block"]').first()
    const box = await row.boundingBox()
    // A little margin around the row: the range sits flush against its trailing edge, and a clip on
    // the box alone shaves the last glyph.
    await page.screenshot({
      path: `/downloads/${name}`,
      clip: { x: box.x - 10, y: box.y - 8, width: box.width + 20, height: box.height + 16 },
    })
    const rowText = await row.innerText()
    const currentText = await page.locator('[data-testid="focus-plan-current"]').innerText()
    console.log('row', numerals, JSON.stringify(rowText), '| current:', JSON.stringify(currentText))
    await context.close()
  }
  await browser.close()
})()
