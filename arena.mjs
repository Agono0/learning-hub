import { chromium } from 'playwright'
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu'] })
const ctx = await browser.newContext({ viewport: { width: 360, height: 900 }, locale: 'ar-EG' })
await ctx.addInitScript(() => {
  localStorage.setItem('language.locale', JSON.stringify('ar'))
  localStorage.setItem('lh-theme', 'dark')
})
const page = await ctx.newPage()
await page.goto('http://localhost:3999/arena-3d', { waitUntil: 'load', timeout: 30000 })
await page.waitForTimeout(6000)
const info = await page.evaluate(() => {
  const h = document.querySelector('h1, h2')
  const ar = (document.body.innerText || '').match(/[\u0600-\u06FF]/g)
  const latin = (document.body.innerText || '').match(/[A-Za-z]{3,}/g)
  return { head: h ? h.textContent.trim().slice(0, 40) : null, arabicChars: ar ? ar.length : 0, latinWords: latin ? [...new Set(latin)].slice(0, 12) : [], text: (document.body.innerText || '').replace(/\s+/g, ' ').slice(0, 400) }
})
console.log(JSON.stringify(info))
await page.screenshot({ path: '/downloads/arena3d-360-dark-ar.png' })
await browser.close()
