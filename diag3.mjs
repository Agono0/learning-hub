import { chromium } from 'playwright'
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu'] })
for (const [loc, name] of [['ar', 'ar'], ['en', 'en']]) {
  const ctx = await browser.newContext({ viewport: { width: 360, height: 900 }, locale: loc === 'ar' ? 'ar-EG' : 'en-US' })
  await ctx.addInitScript(([l]) => {
    localStorage.setItem('language.locale', JSON.stringify(l))
    localStorage.setItem('lh-theme', 'dark')
  }, [loc])
  const page = await ctx.newPage()
  await page.goto('http://localhost:3999/weakness', { waitUntil: 'load', timeout: 30000 })
  await page.waitForTimeout(2500)
  const info = await page.evaluate(() => {
    const rects = []
    for (const el of document.querySelectorAll('body *')) {
      const r = el.getBoundingClientRect()
      if (r.width * r.height > 40000)
        rects.push({ tag: el.tagName, cls: String(el.className).slice(0, 46), w: Math.round(r.width), h: Math.round(r.height), text: (el.textContent || '').trim().slice(0, 24) })
    }
    rects.sort((a, b) => b.w * b.h - a.w * a.h)
    const h1 = document.querySelector('h1')
    return { h1: h1 ? { text: h1.textContent.trim().slice(0, 40), fs: getComputedStyle(h1).fontSize } : null, big: rects.slice(0, 5) }
  })
  console.log(JSON.stringify({ name, ...info }))
  await page.screenshot({ path: `/downloads/weakness-360-dark-${name}.png` })
  await ctx.close()
}
await browser.close()
