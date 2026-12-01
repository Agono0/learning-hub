import { chromium } from 'playwright'
const DASHBOARD = { dueCount: 18, streak: { current: 6, best: 21, freezes: 1, weekendAmulet: false, lastActiveDate: null }, xpTotal: 1840, xpToday: 90, quote: { id: 1, text: 'We are what we repeatedly do.', author: 'Will Durant' }, quest: null, freshStart: false, dateKey: '2026-12-01', openLoops: [], agenda: [], notifications: [], focusMinutesToday: 25, reviewsToday: 12, reviewTarget: 20, runningFocus: null }
const doc = { v: 1, id: 'dashboard-default', name: 'Morning', surface: 'dashboard', grid: { columns: 12, rowHeight: 24, gap: 12 }, breakpoints: { sm: 0, md: 720, lg: 1100 }, items: [
  { id: 'daily-loop-1', widget: 'daily-loop', config: {}, pos: { lg: { x: 0, y: 0, w: 12, h: 10 }, md: { x: 0, y: 0, w: 12, h: 10 }, sm: { x: 0, y: 0, w: 12, h: 10 } } },
  { id: 'stats-1', widget: 'stats', config: {}, pos: { lg: { x: 0, y: 10, w: 12, h: 6 }, md: { x: 0, y: 10, w: 12, h: 6 }, sm: { x: 0, y: 10, w: 12, h: 6 } } } ] }
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--no-proxy-server', '--disable-dev-shm-usage'] })
const out = []
for (const theme of ['light', 'dark']) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce' })
  const page = await ctx.newPage()
  await page.route('**/api/**', (r) => r.fulfill({ json: {} }))
  await page.route('**/api/settings', (r) => r.fulfill({ json: { settings: { theme } } }))
  await page.addInitScript((t) => { localStorage.setItem('lh-onboarding-dismissed', '1'); localStorage.setItem('lh.dashboard.layout.active.v1', 'dashboard-default'); document.documentElement.classList.toggle('dark', t === 'dark') }, theme)
  await page.route('**/api/layouts**', (route) => {
    const url = new URL(route.request().url()); const id = url.searchParams.get('id')
    if (route.request().method() === 'GET') return id ? route.fulfill({ json: { doc, updatedAt: '2026-12-01T04:00:00.000Z' } }) : route.fulfill({ json: { layouts: [{ id: 'dashboard-default', name: 'Morning', surface: 'dashboard', position: 0, items: 2, updatedAt: '2026-12-01T04:00:00.000Z' }] } })
    return route.fulfill({ status: 201, json: { doc, updatedAt: '2026-12-01T04:00:00.000Z' } })
  })
  await page.route('**/api/dashboard', (r) => r.fulfill({ json: DASHBOARD }))
  await page.goto('http://localhost:3100/', { waitUntil: 'domcontentloaded', timeout: 90000 })
  await page.getByRole('button', { name: /Customize/ }).waitFor({ timeout: 90000 })
  await page.evaluate((t) => { document.documentElement.classList.toggle('dark', t === 'dark'); document.documentElement.style.colorScheme = t }, theme)
  await page.getByRole('button', { name: /Dashboard:/ }).first().click()
  await page.getByRole('dialog').waitFor({ timeout: 30000 })
  await page.waitForTimeout(700)
  const path = `ui-shots/switcher-portal-${theme}.png`
  await page.screenshot({ path })
  out.push(path)
  await ctx.close()
}
await browser.close()
console.log(out.join('\n'))
