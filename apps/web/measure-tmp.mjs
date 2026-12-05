import { chromium } from 'playwright'
const slugs = ['focus-goals','focus-review','sessions','study-session','study-session-timer','session-regions','weekly','sleep-tmr','srl','motivation','readiness']
const browser = await chromium.launch({ executablePath: process.env.BROWSER_RENDER_CHROME || '/usr/bin/google-chrome' })
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true })
const out = []
for (const slug of slugs) {
  const page = await ctx.newPage()
  await page.goto(`file://${process.cwd()}/render-preview/pages.html?p=${slug}`, { waitUntil: 'load' })
  await page.waitForTimeout(1300)
  const m = await page.evaluate(() => {
    const root = document.getElementById('root')
    const text = root?.innerText || ''
    const btn = document.querySelector('.btn')
    const box = btn?.getBoundingClientRect()
    const inputs = [...document.querySelectorAll('input,textarea,select')]
    return {
      docHeight: document.documentElement.scrollHeight,
      h1: (document.querySelector('h1')?.textContent || '').trim().slice(0, 60),
      headings: [...document.querySelectorAll('h2,h3')].map(h => (h.textContent||'').trim().slice(0,40)).slice(0, 8),
      buttons: document.querySelectorAll('button').length,
      inputs: inputs.length,
      disabledInputs: inputs.filter(i => i.disabled).length,
      primaryTop: box ? Math.round(box.top + window.scrollY) : null,
      primaryLabel: (btn?.innerText || '').trim().slice(0, 40),
      links: [...document.querySelectorAll('a[href^="/"]')].map(a => a.getAttribute('href')).slice(0, 8),
      textLen: text.trim().length,
    }
  })
  out.push({ slug, ...m })
  await page.close()
}
console.log(JSON.stringify(out, null, 1))
await browser.close()
