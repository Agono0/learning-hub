// node render-preview/shoot-hud.mjs <out> <hud>... : light/dark x 360/1280 shots of hud.html?hud=<name>
import path from 'node:path'
import { chromium } from 'playwright'
const [out, ...huds] = process.argv.slice(2)
const b = await chromium.launch({
  executablePath: '/usr/bin/google-chrome',
  args: ['--no-sandbox'],
})
for (const hud of huds)
  for (const w of [360, 1280])
    for (const theme of ['light', 'dark']) {
      const p = await b.newPage({ viewport: { width: w, height: 800 }, deviceScaleFactor: 1 })
      const errs = []
      p.on('pageerror', (e) => errs.push(String(e)))
      await p.goto(`file://${path.join(import.meta.dirname, 'hud.html')}?hud=${hud}`)
      await p.evaluate((t) => {
        const e = document.documentElement
        e.classList.toggle('dark', t === 'dark')
        if (t === 'dark') e.dataset.theme = 'atelier'
      }, theme)
      await p.waitForTimeout(300)
      const over = await p.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      )
      // Wait for the vendored faces before the pixels are taken (#8044): a shot that races
      // the font load is the right family at the wrong weight, which looks entirely right.
      await p.evaluate(() => document.fonts.ready)
      await p.screenshot({ path: `${out}/${hud}-${w}-${theme}.png`, fullPage: true })
      console.log(hud, w, theme, 'overflow', over, errs.join(';'))
      await p.close()
    }
await b.close()
