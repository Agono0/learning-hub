/**
 * The deck row before its stats arrive: the counts and the word for them are absent, not "/ due"
 * (#2245). The row printed "/ due" until the template got a guard, so this state is the one a
 * person sees on a slow load and the one a name-only shot cannot show.
 */
import { chromium } from 'playwright'

const url = 'file:///tmp/wt-e/apps/web/render-preview/decks-list.html?lang=ar&state=nocounts'
const browser = await chromium.launch({
  executablePath: process.env.BROWSER_RENDER_CHROME || '/usr/bin/google-chrome',
  args: ['--no-sandbox'],
})
const page = await browser.newPage({ viewport: { width: 1100, height: 900 } })
await page.goto(url)
await page.waitForTimeout(800)
const seen = await page.evaluate(() => {
  const text = document.body.innerText
  return { hasSlashWithCountWord: /\/\s*(due|مستحقة)/.test(text), hasEnglishDue: /\bdue\b/.test(text) }
})
// Wait for the vendored faces before the pixels are taken (#8044): a shot that races
// the font load is the right family at the wrong weight, which looks entirely right.
await page.evaluate(() => document.fonts.ready)
await page.screenshot({ path: '/downloads/decks-list-ar-nocounts.png' })
console.log(JSON.stringify(seen))
await browser.close()
