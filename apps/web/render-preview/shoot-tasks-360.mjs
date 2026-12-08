/**
 * Frames for the /tasks row at 360 CSS px, English and Arabic, with the long title `?long=1` puts on
 * task 1. Prints the row's title `clientWidth`/`scrollWidth` per language, because the row's title
 * span carries `truncate`: scrollWidth over clientWidth is what "the title is clipped" means.
 *
 *   node render-preview/build.mjs tasks
 *   node render-preview/shoot-tasks-360.mjs /tmp     # writes /tmp/tasks-360-{en,ar}.png
 */
import { chromium } from 'playwright'
const out = process.argv[2] ?? '/tmp'
const base = 'file://' + process.cwd() + '/render-preview/tasks.html'
const b = await chromium.launch({ args: ['--no-proxy-server'] })
for (const lang of ['en', 'ar']) {
  const ctx = await b.newContext({ viewport: { width: 360, height: 800 }, deviceScaleFactor: 2 })
  const page = await ctx.newPage()
  page.on('pageerror', (e) => console.log(`[${lang}] pageerror:`, String(e).slice(0, 200)))
  await page.goto(`${base}?lang=${lang}&long=1`, { waitUntil: 'load' })
  await page.waitForTimeout(1500)
  await page.evaluate((l) => {
    document.documentElement.lang = l
    document.documentElement.dir = l === 'ar' ? 'rtl' : 'ltr'
    document.documentElement.classList.remove('dark')
    document.documentElement.style.colorScheme = 'light'
  }, lang)
  await page.waitForTimeout(600)
  const m = await page.evaluate(() => {
    const span = document.querySelector('li.panel span.truncate')
    const row = document.querySelector('li.panel')
    return {
      rowWidth: row ? Math.round(row.getBoundingClientRect().width) : null,
      titleClient: span?.clientWidth ?? null,
      titleScroll: span?.scrollWidth ?? null,
      title: span?.textContent?.trim() ?? null,
      pageOverflow: document.documentElement.scrollWidth - window.innerWidth,
      rowText: row?.innerText.replace(/\n/g, ' | ') ?? null,
    }
  })
  console.log(`[${lang}]`, JSON.stringify(m))
  // Wait for the vendored faces before the pixels are taken (#8044): a shot that races
  // the font load is the right family at the wrong weight, which looks entirely right.
  await page.evaluate(() => document.fonts.ready)
  await page.screenshot({ path: `${out}/tasks-360-${lang}.png`, fullPage: true })
  await ctx.close()
}
await b.close()
