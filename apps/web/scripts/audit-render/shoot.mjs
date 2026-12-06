/**
 * Photograph the /sites fixture. From apps/web:
 *   node .render-preview/sites-empty/shoot.mjs <dir> <w:h:lang:theme>...
 */
import { chromium } from 'playwright-core'
import fs from 'node:fs'
import path from 'node:path'

const [dir, ...specs] = process.argv.slice(2)
fs.mkdirSync(dir, { recursive: true })
const browser = await chromium.launch({
  executablePath: '/usr/bin/google-chrome',
  args: ['--no-sandbox'],
})
for (const spec of specs) {
  const [w, h, lang, theme, ws, state] = spec.split(':')
  const suffix = `${ws ?? 'ok'}${state ? `-${state}` : ''}`
  const ctx = await browser.newContext({
    viewport: { width: Number(w), height: Number(h) },
    deviceScaleFactor: 2,
  })
  const page = await ctx.newPage()
  // A page that opens on one of several views (e.g. /physiology?view=coherence) needs the view in
  // the URL, not a click: the tab's label is translated, so a click by text only works in one
  // language. `state` of `view-<name>` passes it through.
  const view = state?.startsWith('view-') ? `&view=${state.slice(5)}` : ''
  await page.goto(
    `file://${path.resolve(dir, 'index.html')}?lang=${lang}&theme=${theme}&ws=${ws ?? 'ok'}${view}`,
  )
  await page.waitForTimeout(900)
  // `sheet` opens the first row's detail sheet. The sheet's panels fetch on mount, so a fixture
  // shape missing a field throws in there and the photograph shows a stack trace behind the sheet.
  if (state === 'sheet' || state === 'sheet-nav' || state === 'sheet-foot') {
    await page.locator('ul li button').first().click()
    await page.waitForTimeout(900)
    // `sheet-nav` scrolls the sheet body down to the menu editor, so the nav, redirect and
    // not-found fixtures are photographed rather than sitting below the fold.
    if (state === 'sheet-nav') {
      await page.locator('text=Save menu').first().scrollIntoViewIfNeeded()
      await page.waitForTimeout(400)
    }
    // `sheet-foot` goes to the bottom of the sheet, where the not-found text and its save button
    // sit, so nothing is photographed half-hidden behind the footer.
    if (state === 'sheet-foot') {
      await page.locator('text=Save text').first().scrollIntoViewIfNeeded()
      await page.waitForTimeout(400)
    }
  }
  const report = await page.evaluate(() => {
    const buttons = [...document.querySelectorAll('button')].map((b) =>
      (b.getAttribute('aria-label') || b.textContent || '').trim(),
    )
    const field = document.querySelector('.shape-field')
    const shapes = document.querySelectorAll('.shape-field__item').length
    const fieldDisplay = field ? getComputedStyle(field).display : 'absent'
    const empty = document.querySelector('[role="status"]')
    return {
      buttons,
      shapes,
      fieldDisplay,
      text: (document.body.innerText || '').replace(/\n{2,}/g, '\n').slice(0, 600),
      bodyHeight: document.body.scrollHeight,
      hasStatusFallback: Boolean(empty),
    }
  })
  console.log(`${lang}-${theme}-${w}-${suffix}:`, JSON.stringify(report))
  await page.screenshot({
    path: path.join(dir, `${lang}-${theme}-${w}-${suffix}.png`),
    fullPage: false,
  })
  await ctx.close()
}
await browser.close()
