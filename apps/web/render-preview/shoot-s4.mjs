import fs from 'node:fs'
import path from 'node:path'
import { chromium } from 'playwright'
const arg = (n, d) => {
  const i = process.argv.indexOf(`--${n}`)
  return i > 0 ? process.argv[i + 1] : d
}
const out = arg('out', '/tmp/s4'),
  routes = arg('routes', '').split(',').filter(Boolean),
  lang = arg('lang', 'en')
const widths = arg('widths', '360,1280').split(',').map(Number),
  themes = arg('themes', 'light,dark').split(','),
  click = arg('click', '')
fs.mkdirSync(out, { recursive: true })
const url = 'file://' + path.join(import.meta.dirname, 's4.html')
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' })
for (const r of routes)
  for (const w of widths)
    for (const t of themes) {
      const ctx = await b.newContext({
        viewport: { width: w, height: 800 },
        reducedMotion: 'reduce',
      })
      const p = await ctx.newPage()
      const errs = []
      p.on('pageerror', (e) => errs.push(String(e.message).slice(0, 200)))
      p.on('console', (m) => m.type() === 'error' && errs.push(m.text().slice(0, 200)))
      await p.addInitScript(
        (th) =>
          document.addEventListener('DOMContentLoaded', () =>
            document.documentElement.classList.toggle('dark', th === 'dark'),
          ),
        t,
      )
      await p.goto(`${url}?lang=${lang}#/${r}`)
      await p.waitForTimeout(900)
      for (const c of click.split('|').filter(Boolean)) {
        await p
          .locator(c)
          .first()
          .click({ timeout: 2500 })
          .catch((e) => console.log('click miss', c))
        await p.waitForTimeout(500)
      }
      const m = await p.evaluate(() => ({
        sw: document.documentElement.scrollWidth,
        cw: document.documentElement.clientWidth,
        len: document.getElementById('root').innerText.length,
        raw: (
          document.getElementById('root').innerText.match(/\b[a-z]+(\.[a-z0-9-]+){2,}\b/g) || []
        ).slice(0, 6),
      }))
      const f = `${r}${lang !== 'en' ? '-' + lang : ''}-${w}-${t}.png`
      // Wait for the vendored faces before the pixels are taken (#8044): a shot that races
      // the font load is the right family at the wrong weight, which looks entirely right.
      await p.evaluate(() => document.fonts.ready)
      await p.screenshot({ path: path.join(out, f), fullPage: true })
      console.log(f, JSON.stringify(m), errs.slice(0, 2).join(' | '))
      await ctx.close()
    }
await b.close()
