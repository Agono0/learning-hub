const path = require('node:path')
const { chromium } = require('playwright')
;(async () => {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome' })
  const ctx = await browser.newContext({
    viewport: { width: 1280, height: 900 },
    deviceScaleFactor: 2,
  })
  const page = await ctx.newPage()
  await page.goto(`file://${path.join(__dirname, 'admin.html')}`, { waitUntil: 'load' })
  await page.waitForTimeout(1500)
  const targets = ['Computed at', 'File shape']
  for (const needle of targets) {
    const rect = await page.evaluate((n) => {
      const el = [...document.querySelectorAll('p,span,div')].find(
        (e) => (e.textContent || '').trim().startsWith(n) && e.children.length === 0,
      )
      if (!el) return null
      const r = el.getBoundingClientRect()
      return { x: r.x, y: r.y, w: r.width, h: r.height }
    }, needle)
    if (!rect) {
      console.log(needle, 'NOT FOUND')
      continue
    }
    const shot = await page.screenshot({
      clip: {
        x: Math.max(0, rect.x - 2),
        y: Math.max(0, rect.y - 2),
        width: Math.min(1280, rect.w + 4),
        height: rect.h + 4,
      },
    })
    const fs = require('node:fs')
    const file = `/downloads/measure-${needle.replace(/\s+/g, '-').toLowerCase()}.png`
    fs.writeFileSync(file, shot)
    const { PNG } = (() => {
      try {
        return require('pngjs')
      } catch {
        return {}
      }
    })()
    console.log(needle, JSON.stringify(rect), file, PNG ? 'pngjs ok' : 'no pngjs')
  }
  await browser.close()
})()
