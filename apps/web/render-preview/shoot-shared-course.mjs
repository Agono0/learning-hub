// node shoot-shared-course.mjs [--out dir] [--states a,b] [--langs en,ar]
import fs from 'node:fs'
import path from 'node:path'
import { chromium } from 'playwright'

const arg = (n, d) => {
  const i = process.argv.indexOf(`--${n}`)
  return i > 0 ? process.argv[i + 1] : d
}
const out = arg('out', '/tmp/shots-shared')
const states = arg(
  'states',
  'loading,incomplete,notfound,invite,failed,ready,enrolfailed,enrolled',
).split(',')
const langs = arg('langs', 'en,ar').split(',')
fs.mkdirSync(out, { recursive: true })

const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' })
for (const lang of langs)
  for (const t of ['light', 'dark'])
    for (const state of states) {
      const p = await (
        await b.newContext({ viewport: { width: 390, height: 900 }, reducedMotion: 'reduce' })
      ).newPage()
      await p.addInitScript(
        (th) =>
          document.addEventListener('DOMContentLoaded', () =>
            document.documentElement.classList.toggle('dark', th === 'dark'),
          ),
        t,
      )
      await p.goto(
        'file://' +
          path.join(import.meta.dirname, 'shared-course.html') +
          `?lang=${lang}&state=${state}`,
      )
      await p.waitForTimeout(700)
      const f = path.join(out, `shared-${state}-${lang}-${t}.png`)
      // Wait for the vendored faces before the pixels are taken (#8044): a shot that races
      // the font load is the right family at the wrong weight, which looks entirely right.
      await p.evaluate(() => document.fonts.ready)
      await p.screenshot({ path: f, fullPage: true })
      console.log(f)
      await p.close()
    }
await b.close()
