/**
 * Photograph the chrome fixture with the real stylesheet. Run from apps/web:
 *   node .render-preview/shoot.mjs <outDir> [width:height:lang[:menu][:scroll]] ...
 * Example: node .render-preview/shoot.mjs /tmp/shots 1280:900:ar:menu 390:844:ar:menu
 *
 * The Playwright browser cache is not present on the build box, so the executable is Chrome's own.
 */
import { chromium } from 'playwright'
import fs from 'node:fs'
import path from 'node:path'

const [outDir, ...specs] = process.argv.slice(2)
if (!outDir || !specs.length) {
  console.error('usage: node .render-preview/shoot.mjs <outDir> <w:h:lang[:menu][:scroll]>...')
  process.exit(2)
}
fs.mkdirSync(outDir, { recursive: true })
const browser = await chromium.launch({
  executablePath: '/usr/bin/google-chrome',
  args: ['--no-sandbox'],
})
for (const spec of specs) {
  const [w, h, lang, ...flags] = spec.split(':')
  const ctx = await browser.newContext({
    viewport: { width: Number(w), height: Number(h) },
    deviceScaleFactor: 2,
    colorScheme: 'light',
  })
  const page = await ctx.newPage()
  await page.goto(`file://${path.resolve(outDir, 'index.html')}?lang=${lang}`)
  await page.waitForTimeout(800)
  if (flags.includes('menu')) {
    const trigger = page.locator('button[aria-label]').first()
    if (await trigger.count()) {
      await trigger.click()
      await page.waitForTimeout(400)
    }
  }
  if (flags.includes('rows')) {
    const toggle = page.locator('[data-row-menu-toggle]').first()
    if (await toggle.count()) {
      await toggle.click()
      await page.waitForTimeout(400)
    }
  }
  if (flags.includes('scroll')) {
    await page.evaluate(() => window.scrollTo(0, 600))
    await page.waitForTimeout(300)
  }
  const name = `${lang}-${w}x${h}${flags.length ? `-${flags.join('-')}` : ''}.png`
  await page.screenshot({ path: path.join(outDir, name) })
  console.log(name)
  await ctx.close()
}
await browser.close()
