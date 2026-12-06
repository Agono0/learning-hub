const fs = require('node:fs')
const { chromium } = require('playwright')
;(async () => {
  const slug = process.argv[2]
  const label = process.argv[3]
  const raw = fs.readFileSync('/tmp/sweep/cookie.txt', 'utf8').trim()
  const eq = raw.indexOf('=')
  const browser = await chromium.launch({ args: ['--no-sandbox'] })
  const ctx = await browser.newContext({
    viewport: { width: 1280, height: 900 },
    reducedMotion: 'reduce',
  })
  await ctx.addCookies([
    { name: raw.slice(0, eq), value: raw.slice(eq + 1), domain: '127.0.0.1', path: '/' },
  ])
  const page = await ctx.newPage()
  const log = []
  page.on('response', (r) => {
    if (r.url().includes('/api/'))
      log.push(`${r.request().method()} ${r.status()} ${r.url().replace(/^https?:\/\/[^/]+/, '')}`)
  })
  page.on('pageerror', (e) => log.push('PAGEERROR ' + String(e).slice(0, 160)))
  await page.goto(`http://127.0.0.1:8124/render-preview/sweep/gen-live/${slug}.html`, {
    waitUntil: 'load',
  })
  await page.waitForTimeout(6000)
  const btn = page.locator('button', { hasText: label }).first()
  const enabled = await btn.isEnabled().catch(() => false)
  console.log('button enabled before click:', enabled)
  const before = log.length
  await btn
    .click({ timeout: 5000 })
    .catch((e) => console.log('CLICK FAIL', e.message.split('\n')[0]))
  await page.waitForTimeout(4000)
  console.log('requests on click:', log.slice(before))
  console.log(
    'text after:',
    JSON.stringify((await page.evaluate(() => document.body.innerText)).slice(0, 220)),
  )
  await page.screenshot({ path: `/tmp/sweep/shots/${slug}-redrive.png` })
  await browser.close()
})()
