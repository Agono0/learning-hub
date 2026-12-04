import { chromium } from 'playwright'
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu'] })
const ctx = await browser.newContext({ viewport: { width: 360, height: 900 }, locale: 'ar-EG' })
await ctx.addInitScript(() => {
  localStorage.setItem('language.locale', JSON.stringify('ar'))
  localStorage.setItem('lh-theme', 'dark')
})
const page = await ctx.newPage()
page.on('crash', () => console.log('PAGE CRASH'))
await page.goto('http://localhost:3999/weakness', { waitUntil: 'load', timeout: 30000 })
await page.waitForTimeout(2500)
const info = await page.evaluate(() => {
  const ar = (document.body.innerText || '').match(/[\u0600-\u06FF]/g)
  const big = []
  for (const el of document.querySelectorAll('body *')) {
    const cs = getComputedStyle(el)
    const fs = parseFloat(cs.fontSize)
    if (fs >= 36 && el.children.length === 0 && (el.textContent || '').trim())
      big.push({ tag: el.tagName, cls: String(el.className).slice(0, 50), fs, text: el.textContent.trim().slice(0, 30), w: Math.round(el.getBoundingClientRect().width) })
  }
  big.sort((a, b) => b.fs - a.fs)
  return { arabic: ar ? ar.length : 0, lang: document.documentElement.lang, title: document.title, big: big.slice(0, 6) }
})
console.log(JSON.stringify(info))
await browser.close()
