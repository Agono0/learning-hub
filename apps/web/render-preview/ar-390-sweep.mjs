import path from 'node:path'
import { chromium } from 'playwright'

const here = path.resolve('render-preview')
const browser = await chromium.launch()
const routes = ['boards', 'tasks', 'planner']
for (const route of routes) {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 })
  const errors = []
  page.on('pageerror', (e) => errors.push(String(e)))
  await page.goto(`file://${here}/${route}.html?lang=ar`)
  await page.waitForTimeout(2500)
  const facts = await page.evaluate(() => ({
    dir: document.documentElement.dir,
    lang: document.documentElement.lang,
    fonts: document.documentElement.dataset.fonts ?? '(none)',
    h1: document.querySelector('h1, [data-shell-chrome] h1')?.textContent?.trim().slice(0, 60) ?? '',
    text: (document.body.innerText || '').replace(/\s+/g, ' ').slice(0, 160),
    overflow: document.documentElement.scrollWidth > window.innerWidth,
  }))
  await page.screenshot({ path: `/downloads/ar-390-${route}.png`, fullPage: false })
  console.log(route, JSON.stringify(facts), 'errors:', errors.length ? errors.slice(0, 2) : 'none')
  await page.close()
}
await browser.close()
