// node render-preview/shoot-projects.mjs <out>: /tasks/projects failed load then recovered, ar and en, 360 and 1280, light and dark.
import path from 'node:path'
import { chromium } from 'playwright'
const out = process.argv[2] ?? '/tmp/projects'
import fs from 'node:fs'
fs.mkdirSync(out, { recursive: true })
const b = await chromium.launch({
  executablePath: '/usr/bin/google-chrome',
  args: ['--no-sandbox'],
})
for (const lang of ['ar', 'en'])
  for (const w of [360, 1280])
    for (const theme of ['light', 'dark']) {
      const p = await b.newPage({ viewport: { width: w, height: 800 } })
      const errs = []
      p.on('pageerror', (e) => errs.push(String(e).slice(0, 100)))
      await p.goto(
        `file://${path.join(import.meta.dirname, 'projects.html')}?lang=${lang}&mode=fail`,
      )
      await p.evaluate((t) => {
        document.documentElement.classList.toggle('dark', t === 'dark')
        if (t === 'dark') document.documentElement.dataset.theme = 'atelier'
      }, theme)
      await p.waitForTimeout(1500)
      const over = () =>
        p.evaluate(
          () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
        )
      const text1 = await p.evaluate(() => document.body.innerText)
      const empty = /No projects yet|لا مشاريع/.test(text1)
      // Wait for the vendored faces before the pixels are taken (#8044): a shot that races
      // the font load is the right family at the wrong weight, which looks entirely right.
      await p.evaluate(() => document.fonts.ready)
      await p.screenshot({ path: `${out}/failed-${lang}-${w}-${theme}.png`, fullPage: true })
      const o1 = await over()
      const btn = p.getByRole('button', { name: /Try again|حاول مجددًا|إعادة المحاولة|مرة أخرى/ })
      const hasRetry = (await btn.count()) > 0
      if (hasRetry) await btn.first().click()
      await p.waitForTimeout(1500)
      // Wait for the vendored faces before the pixels are taken (#8044): a shot that races
      // the font load is the right family at the wrong weight, which looks entirely right.
      await p.evaluate(() => document.fonts.ready)
      await p.screenshot({ path: `${out}/recovered-${lang}-${w}-${theme}.png`, fullPage: true })
      const o2 = await over()
      const text2 = await p.evaluate(() => document.body.innerText)
      console.log(
        lang,
        w,
        theme,
        `failed: overflow=${o1} emptyStateShown=${empty} retryButton=${hasRetry}`,
        `recovered: overflow=${o2} hasProject=${/Thesis chapter/.test(text2)}`,
        errs.join(';'),
      )
      await p.close()
    }
await b.close()
