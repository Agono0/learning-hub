const path = require('node:path')
const { chromium } = require('playwright')

const locale = process.env.NAV_LOCALE === 'en' ? 'en' : 'ar'
const cases = [
  [`nav-sidebar-expanded-${locale}`, 1280, 900],
  [`nav-sidebar-collapsed-${locale}`, 1280, 900],
  [`nav-tabbar-${locale}`, 390, 844],
  [`nav-sheet-${locale}`, 390, 844],
]

const measure = () => {
  const report = { container: null, overflowing: [], truncated: [], offside: [] }
  const nav = document.querySelector('nav')
  if (nav) {
    report.container = {
      label: nav.getAttribute('aria-label'),
      scrollWidth: nav.scrollWidth,
      clientWidth: nav.clientWidth,
      scrollHeight: nav.scrollHeight,
      clientHeight: nav.clientHeight,
    }
  }
  const all = Array.from(document.querySelectorAll('a, button'))
  for (const el of all) {
    const text = (el.textContent || '').trim().replace(/\s+/g, ' ')
    if (!text) continue
    const rect = el.getBoundingClientRect()
    if (el.scrollWidth > el.clientWidth + 1) {
      report.overflowing.push({ text, scrollWidth: el.scrollWidth, clientWidth: el.clientWidth })
    }
    for (const span of Array.from(el.querySelectorAll('span'))) {
      if (span.scrollWidth > span.clientWidth + 1) {
        report.truncated.push({
          text: (span.textContent || '').trim(),
          scrollWidth: span.scrollWidth,
          clientWidth: span.clientWidth,
        })
      }
    }
    // An item wider than the rail, or one whose icon left the rail, is the failure a label causes.
    if (nav && rect.width > 0) {
      const navRect = nav.getBoundingClientRect()
      if (rect.left < navRect.left - 1 || rect.right > navRect.right + 1) {
        report.offside.push({
          text,
          left: Math.round(rect.left),
          right: Math.round(rect.right),
          nav: [Math.round(navRect.left), Math.round(navRect.right)],
        })
      }
    }
  }
  report.doc = {
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }
  return report
}

;(async () => {
  const browser = await chromium.launch()
  for (const [name, width, height] of cases) {
    for (const theme of ['light', 'dark']) {
      const page = await browser.newPage({
        viewport: { width, height },
        deviceScaleFactor: 2,
        colorScheme: theme,
      })
      await page.goto(`file://${path.join(__dirname, `${name}.html`)}`, { waitUntil: 'load' })
      if (theme === 'dark')
        await page.evaluate(() => document.documentElement.classList.add('dark'))
      const report = await page.evaluate(measure)
      await page.screenshot({
        path: `/downloads/nav-${name.replace('nav-', '')}-${width}-${theme}.png`,
        fullPage: false,
      })
      console.log(`\n== ${name} ${width} ${theme}`)
      console.log(JSON.stringify(report))
      await page.close()
    }
  }
  await browser.close()
})()
