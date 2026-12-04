const path = require('node:path')
const { chromium } = require('playwright')

const pages = (
  process.env.PAGES || 'diagnostics-platform-server,diagnostics-panel,inbox-digest,notifications'
).split(',')
const variants = (process.env.VARIANTS || 'en,ar').split(',')
const shots = [
  [1280, 900, '1280'],
  [390, 844, '390'],
]

;(async () => {
  const browser = await chromium.launch()
  for (const variant of variants) {
    for (const name of pages) {
      const file = `file://${path.join(__dirname, `${name}-${variant}.html`)}`
      for (const [width, height, label] of shots) {
        for (const theme of ['light', 'dark']) {
          const page = await browser.newPage({
            viewport: { width, height },
            deviceScaleFactor: 2,
            colorScheme: theme,
          })
          const errors = []
          page.on('console', (msg) => {
            if (msg.type() === 'error') errors.push(msg.text())
          })
          await page.goto(file, { waitUntil: 'load' })
          if (theme === 'dark')
            await page.evaluate(() => document.documentElement.classList.add('dark'))
          const probe = await page.evaluate(() => ({
            scrollWidth: document.documentElement.scrollWidth,
            clientWidth: document.documentElement.clientWidth,
            rawKeys: (document.body.innerText.match(/\bc6\.[a-zA-Z0-9_.]+/g) || []).slice(0, 6),
            docHeight: document.documentElement.scrollHeight,
            bodyHeight: document.body.scrollHeight,
            sticky: Array.from(document.querySelectorAll('*'))
              .filter((el) => {
                const pos = getComputedStyle(el).position
                return pos === 'sticky' || pos === 'fixed'
              })
              .map((el) => ({
                tag: el.tagName,
                pos: getComputedStyle(el).position,
                cls: (el.className || '').toString().slice(0, 60),
              }))
              .slice(0, 8),
            sections: document.querySelectorAll('section').length,
          }))
          await page.screenshot({
            path: `/downloads/render-${name}-${variant}-${label}-${theme}.png`,
            fullPage: true,
          })
          console.log(
            name,
            variant,
            label,
            theme,
            JSON.stringify(probe),
            errors.length ? 'console-errors:' + errors.length : '',
          )
          await page.close()
        }
      }
    }
  }
  await browser.close()
})()
