/**
 * Shoots the decks list in both languages, in both themes, with one system deck and one deck the
 * learner named (#2245 / #5770). The point of the frames is the names: a stored id must read as a
 * name in the reader's language, and a deck the learner named must read as he typed it.
 */
import { chromium } from 'playwright'

const base = 'file:///tmp/wt-e/apps/web/render-preview/decks-list.html'
const browser = await chromium.launch({
  executablePath: process.env.BROWSER_RENDER_CHROME || '/usr/bin/google-chrome',
  args: ['--no-sandbox'],
})

for (const lang of ['en', 'ar']) {
  for (const theme of ['light', 'dark']) {
    const page = await browser.newPage({ viewport: { width: 1100, height: 900 } })
    await page.goto(`${base}?lang=${lang}`)
    await page.waitForTimeout(700)
    await page.evaluate((t) => {
      document.documentElement.classList.toggle('dark', t === 'dark')
      document.documentElement.setAttribute('data-theme', 'atelier')
      document.documentElement.style.colorScheme = t === 'dark' ? 'dark' : 'light'
    }, theme)
    await page.waitForTimeout(400)
    const seen = await page.evaluate(() => {
      const text = document.body.innerText
      return {
        hasSystemName: /Self Explanation|الشرح الذاتي/.test(text),
        hasRawId: /self-explanation/.test(text),
        hasLearnerName: /Biology notes/.test(text),
      }
    })
    const file = `/downloads/decks-list-${lang}-${theme}.png`
    // Wait for the vendored faces before the pixels are taken (#8044): a shot that races
    // the font load is the right family at the wrong weight, which looks entirely right.
    await page.evaluate(() => document.fonts.ready)
    await page.screenshot({ path: file, fullPage: false })
    console.log(lang, theme, JSON.stringify(seen), file)
    await page.close()
  }
}

await browser.close()
