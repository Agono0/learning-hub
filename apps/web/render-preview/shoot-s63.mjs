// node render-preview/shoot-s63.mjs <out> : ar x 360/1280 x light/dark of the S63 surfaces
import path from 'node:path'
import { chromium } from 'playwright'
const out = process.argv[2]
const b = await chromium.launch({
  executablePath: '/usr/bin/google-chrome',
  args: ['--no-sandbox'],
})
const here = import.meta.dirname
const jobs = [
  [
    'tonight',
    's63.html?s=tonight',
    async (p) => {
      await p
        .getByRole('button', { name: /build plan/i })
        .first()
        .click()
      await p.waitForTimeout(500)
      await p.locator('summary').first().click()
    },
  ],
  ['errors', 's63.html?s=errors', null],
  ['infogap', 's52.html?hud=InformationGapHUD&v=p', null],
  ['peer', 's52.html?hud=PeerInstructionHUD&v=p', null],
  ['skills', 's52.html?hud=SkillsHUD&v=p', null],
]
for (const [name, url, act] of jobs)
  for (const w of [360, 1280])
    for (const theme of ['light', 'dark']) {
      const p = await b.newPage({ viewport: { width: w, height: 800 } })
      const errs = []
      p.on('pageerror', (e) => errs.push(String(e).slice(0, 160)))
      await p.goto(`file://${path.join(here, url.split('?')[0])}?${url.split('?')[1]}`)
      await p.evaluate((t) => {
        const e = document.documentElement
        e.classList.toggle('dark', t === 'dark')
        if (t === 'dark') e.dataset.theme = 'atelier'
        e.dir = 'rtl'
        e.lang = 'ar'
      }, theme)
      if (act) await act(p)
      await p.waitForTimeout(300)
      // Wait for the vendored faces before the pixels are taken (#8044): a shot that races
      // the font load is the right family at the wrong weight, which looks entirely right.
      await p.evaluate(() => document.fonts.ready)
      await p.screenshot({ path: `${out}/s63-${name}-ar-${w}-${theme}.png`, fullPage: true })
      console.log(name, w, theme, errs.join(';'))
      await p.close()
    }
await b.close()
