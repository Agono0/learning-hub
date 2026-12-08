// node render-preview/shoot-s52.mjs <out> <Hud>... : d/p x 360/1280 x light/dark of s52.html?hud=<Hud>&v=<d|p>
import path from 'node:path'
import { chromium } from 'playwright'
const [out, ...huds] = process.argv.slice(2)
const b = await chromium.launch({
  executablePath: '/usr/bin/google-chrome',
  args: ['--no-sandbox'],
})
for (const hud of huds)
  for (const v of ['d', 'p'])
    for (const w of [360, 1280])
      for (const theme of ['light', 'dark']) {
        const p = await b.newPage({ viewport: { width: w, height: 800 }, deviceScaleFactor: 1 })
        const errs = []
        p.on('pageerror', (e) => errs.push(String(e).slice(0, 160)))
        await p.goto(`file://${path.join(import.meta.dirname, 's52.html')}?hud=${hud}&v=${v}`)
        await p.evaluate((t) => {
          const e = document.documentElement
          e.classList.toggle('dark', t === 'dark')
          if (t === 'dark') e.dataset.theme = 'atelier'
        }, theme)
        await p.waitForTimeout(250)
        const over = await p.evaluate(
          () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
        )
        const raw = await p.evaluate(() =>
          (document.body.innerText.match(/\b[a-z]+(\.[a-z][A-Za-z]+){2,}\b/g) ?? [])
            .slice(0, 3)
            .join(','),
        )
        // Wait for the vendored faces before the pixels are taken (#8044): a shot that races
        // the font load is the right family at the wrong weight, which looks entirely right.
        await p.evaluate(() => document.fonts.ready)
        await p.screenshot({ path: `${out}/${hud}-${v}-${w}-${theme}.png`, fullPage: true })
        console.log(hud, v, w, theme, 'overflow', over, 'rawkeys', raw, errs.join(';'))
        await p.close()
      }
await b.close()
