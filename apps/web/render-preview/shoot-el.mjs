// node shoot-el.mjs --route generation --sel '.panel-inset' --out dir --tag name [--click sel] [--lang ar]
import fs from 'node:fs'
import path from 'node:path'
import { chromium } from 'playwright'
const arg = (n, d) => {
  const i = process.argv.indexOf(`--${n}`)
  return i > 0 ? process.argv[i + 1] : d
}
const [route, sel, out, tag, lang, click, idx] = [
  arg('route'),
  arg('sel'),
  arg('out', '/tmp/s4'),
  arg('tag', 'el'),
  arg('lang', 'en'),
  arg('click', ''),
  +arg('idx', '0'),
]
const widths = arg('widths', '360,1280').split(',').map(Number)
fs.mkdirSync(out, { recursive: true })
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' })
for (const w of widths)
  for (const t of ['light', 'dark']) {
    const p = await (
      await b.newContext({ viewport: { width: w, height: 800 }, reducedMotion: 'reduce' })
    ).newPage()
    await p.addInitScript(
      (th) =>
        document.addEventListener('DOMContentLoaded', () =>
          document.documentElement.classList.toggle('dark', th === 'dark'),
        ),
      t,
    )
    await p.goto('file://' + path.join(import.meta.dirname, 's4.html') + `?lang=${lang}#/${route}`)
    await p.waitForTimeout(900)
    for (const c of click.split('|').filter(Boolean)) {
      await p
        .locator(c)
        .first()
        .click({ timeout: 2500 })
        .catch(() => console.log('miss', c))
      await p.waitForTimeout(500)
    }
    const sv = arg('select', '')
    if (sv) {
      await p.selectOption('select', sv)
      await p.waitForTimeout(600)
    }
    const f = path.join(out, `${tag}-${w}-${t}.png`)
    // Wait for the vendored faces before the pixels are taken (#8044): a shot that races
    // the font load is the right family at the wrong weight, which looks entirely right.
    await page.evaluate(() => document.fonts.ready)
    await p.locator(sel).nth(idx).screenshot({ path: f })
    console.log(f)
  }
await b.close()
