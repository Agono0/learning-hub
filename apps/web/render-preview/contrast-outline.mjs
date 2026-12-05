#!/usr/bin/env node
/**
 * Measures the unfilled danger variant against every palette in both modes.
 *
 * The colours are read off the real `Button` in the danger-outline harness and
 * composited with a canvas, because the app paints with `color-mix()` and
 * `oklab()` values that a regex over rgb() cannot resolve, and because an
 * unfilled button's backdrop is whatever surface it sits on: the card behind it,
 * and the page behind that. The canvas gives the pixel a screen would show.
 *
 * Label is text (AA 4.5:1); border is a non-text boundary (AA 3:1, 1.4.11).
 *
 * Run: node apps/web/render-preview/contrast-outline.mjs
 */
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { chromium } from 'playwright'

const here = path.dirname(fileURLToPath(import.meta.url))
const PALETTES = ['calm', 'forest', 'ocean', 'sunset', 'blossom', 'midnight', 'atelier']

const browser = await chromium.launch({
  executablePath: process.env.BROWSER_RENDER_CHROME || '/usr/bin/google-chrome',
  args: ['--no-sandbox'],
})
const page = await browser.newPage({ viewport: { width: 390, height: 900 } })
await page.goto(pathToFileURL(path.join(here, 'danger-outline.html')).href)
await page.waitForSelector('[data-testid="danger"]')

const rows = []
for (const palette of PALETTES) {
  for (const mode of ['light', 'dark']) {
    // Set the theme, let the style settle for two frames, then read. Reading in
    // the same task as the class toggle gave a custom property that had changed
    // while the colour depending on it had not, which is a measurement artifact,
    // not a finding.
    await page.evaluate(
      ([p, m]) => {
        const el = document.documentElement
        el.dataset.theme = p
        el.classList.toggle('dark', m === 'dark')
      },
      [palette, mode],
    )
    // Two animation frames were not enough: the class toggle on <html> reaches the
    // button's computed colour on a later task in this build, so the read waits on
    // the clock rather than on a frame.
    await page.waitForTimeout(250)
    const measured = await page.evaluate(
      () => {
        const el = document.documentElement
        const button = document.querySelector('[data-testid="danger"]')
        const card = button.closest('.panel')
        const cs = getComputedStyle(button)
        const cardBg = getComputedStyle(card).backgroundColor
        const bodyBg = getComputedStyle(document.body).backgroundColor
        const htmlBg = getComputedStyle(el).backgroundColor

        const canvas = document.createElement('canvas')
        canvas.width = 1
        canvas.height = 1
        const ctx = canvas.getContext('2d', { willReadFrequently: true })

        // Composite `fg` over `bg`, both CSS colour strings, and return the pixel.
        const over = (fg, bg) => {
          ctx.clearRect(0, 0, 1, 1)
          ctx.fillStyle = '#ffffff'
          ctx.fillRect(0, 0, 1, 1)
          if (bg && bg !== 'rgba(0, 0, 0, 0)') {
            ctx.fillStyle = bg
            ctx.fillRect(0, 0, 1, 1)
          }
          ctx.fillStyle = fg
          ctx.fillRect(0, 0, 1, 1)
          const d = ctx.getImageData(0, 0, 1, 1).data
          return [d[0], d[1], d[2]]
        }

        const lum = ([r, g, b]) => {
          const ch = (v) => {
            const c = v / 255
            return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
          }
          return 0.2126 * ch(r) + 0.7152 * ch(g) + 0.0722 * ch(b)
        }
        const ratio = (a, b) => {
          const l1 = lum(a)
          const l2 = lum(b)
          return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05)
        }

        // The card sits on the page, so the page behind the card is html over white.
        const pagePixel = over(bodyBg && bodyBg !== 'rgba(0, 0, 0, 0)' ? bodyBg : htmlBg, null)
        const cardPixel = over(cardBg, bodyBg && bodyBg !== 'rgba(0, 0, 0, 0)' ? bodyBg : htmlBg)

        return {
          dangerText: cs.getPropertyValue('--danger-text').trim(),
          labelOnCard: ratio(over(cs.color, cardBg), cardPixel).toFixed(2),
          borderOnCard: ratio(over(cs.borderTopColor, cardBg), cardPixel).toFixed(2),
          labelOnPage: ratio(over(cs.color, null), pagePixel).toFixed(2),
          borderOnPage: ratio(over(cs.borderTopColor, null), pagePixel).toFixed(2),
          card: `rgb(${cardPixel.join(',')})`,
          page: `rgb(${pagePixel.join(',')})`,
        }
      },
    )
    rows.push({ palette, mode, ...measured })
  }
}

const header = ['palette', 'mode', '--danger-text', 'card', 'label', 'border', 'page', 'label', 'border']
const widths = [9, 6, 14, 16, 7, 7, 16, 7, 7]
const line = (cells) => cells.map((c, i) => String(c).padEnd(widths[i])).join(' ')
console.log(line(header))
for (const r of rows) {
  console.log(
    line([
      r.palette,
      r.mode,
      r.dangerText,
      r.card,
      r.labelOnCard,
      r.borderOnCard,
      r.page,
      r.labelOnPage,
      r.borderOnPage,
    ]),
  )
}

const failing = rows.filter(
  (r) =>
    Number(r.labelOnCard) < 4.5 ||
    Number(r.borderOnCard) < 3 ||
    Number(r.labelOnPage) < 4.5 ||
    Number(r.borderOnPage) < 3,
)
console.log(`\n${rows.length} palette/mode pairs, ${failing.length} below AA`)
for (const f of failing) {
  console.log(
    `  ${f.palette} ${f.mode}: card label ${f.labelOnCard}, card border ${f.borderOnCard}, page label ${f.labelOnPage}, page border ${f.borderOnPage}`,
  )
}
await browser.close()
