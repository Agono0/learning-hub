import path from 'node:path'
import { chromium } from 'playwright'

const here = path.resolve('render-preview')
const browser = await chromium.launch({ args: ['--allow-file-access-from-files'] })
const page = await browser.newPage({ viewport: { width: 390, height: 900 } })
await page.goto(`file://${here}/boards.html`)
await page.waitForSelector('[aria-label^="Fractions worksheet"]', { timeout: 30000 })

const out = await page.evaluate(() => {
  const header = document.querySelector('[data-shell-chrome="header"]')
  const cs = header ? getComputedStyle(header) : null
  const root = document.documentElement
  const rs = getComputedStyle(root)
  return {
    htmlClass: root.className,
    dataTheme: root.getAttribute('data-theme'),
    headerBg: cs?.backgroundColor,
    headerBackdrop: cs?.backdropFilter,
    sunkenOnRoot: rs.getPropertyValue('--hub-sunken').trim(),
    sunkenOnBody: getComputedStyle(document.body).getPropertyValue('--hub-sunken').trim(),
    bodyBg: getComputedStyle(document.body).backgroundColor,
    fontsStatus: document.fonts.status,
    facesTotal: document.fonts.size,
    checkSora: document.fonts.check('600 16px Sora'),
    checkInter: document.fonts.check('400 16px Inter'),
    stamp: document.documentElement.dataset.fonts,
  }
})
console.log(JSON.stringify(out, null, 2))
await browser.close()
