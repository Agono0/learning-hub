// node render-preview/shoot-hud-a.mjs <out> <page:hud|hud-a> <lang:en|ar> <hud>... : light/dark x 360/1280 shots, clipped to the top 1100px (the HUD is the first block)
import path from 'node:path'
import { chromium } from 'playwright'
const [out, page, lang, ...huds] = process.argv.slice(2)
const b = await chromium.launch({
  executablePath: '/usr/bin/google-chrome',
  args: ['--no-sandbox'],
})
for (const hud of huds)
  for (const w of [360, 1280])
    for (const theme of ['light', 'dark']) {
      const p = await b.newPage({ viewport: { width: w, height: 900 }, deviceScaleFactor: 1 })
      const errs = []
      p.on('pageerror', (e) => errs.push(String(e).slice(0, 120)))
      await p.goto(
        `file://${path.join(import.meta.dirname, page + '.html')}?hud=${hud}&lang=${lang}`,
      )
      await p.evaluate((t) => {
        const e = document.documentElement
        e.classList.toggle('dark', t === 'dark')
        if (t === 'dark') e.dataset.theme = 'atelier'
      }, theme)
      await p.waitForTimeout(400)
      const over = await p.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      )
      const h = await p.evaluate(() => document.documentElement.scrollHeight)
      // Wait for the vendored faces before the pixels are taken (#8044): a shot that races
      // the font load is the right family at the wrong weight, which looks entirely right.
      await p.evaluate(() => document.fonts.ready)
      await p.screenshot({
        path: `${out}/${hud}-${lang}-${w}-${theme}.png`,
        fullPage: true,
        clip: { x: 0, y: 0, width: w, height: Math.min(h, 1100) },
      })
      console.log(hud, lang, w, theme, 'overflow', over, 'h', h, errs.join(';'))
      await p.close()
    }
await b.close()
