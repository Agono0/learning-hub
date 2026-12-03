/**
 * Photographs /p/<token> in the states a stranger can land in, and prints what decides them: whether
 * the neutral refusal is the only thing on the page, whether the guest banner or the ended notice is
 * showing, the contrast of the text that carries the message, and any sideways scroll.
 *
 *   node render-preview/shoot-public-reader.cjs [--out DIR]
 */
const path = require('node:path')
const { chromium } = require('playwright')

const outFlag = process.argv.indexOf('--out')
const outDir = outFlag >= 0 ? path.resolve(process.argv[outFlag + 1]) : '/downloads'
const states = ['guest-off', 'guest-live', 'guest-ended']
const widths = [360, 1280]
const themes = ['light', 'dark']

function luminance(rgb) {
  const [r, g, b] = rgb.map((v) => {
    const c = v / 255
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

;(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.BROWSER_RENDER_CHROME || '/usr/bin/google-chrome',
  })
  for (const state of states) {
    for (const width of widths) {
      for (const theme of themes) {
        const context = await browser.newContext({
          viewport: { width, height: 900 },
          deviceScaleFactor: 2,
        })
        const page = await context.newPage()
        page.setDefaultTimeout(30000)
        const errors = []
        page.on('console', (m) => {
          if (m.type() === 'error') errors.push(m.text().slice(0, 200))
        })
        page.on('pageerror', (e) => errors.push('pageerror: ' + String(e).slice(0, 240)))
        await page.goto(
          `file://${path.join(__dirname, 'public-reader.html')}?state=${state}`,
          { waitUntil: 'load' },
        )
        await page.evaluate((mode) => {
          document.documentElement.classList.toggle('dark', mode === 'dark')
          if (mode === 'dark') document.documentElement.dataset.theme = 'atelier'
          else delete document.documentElement.dataset.theme
        }, theme)
        await page.waitForTimeout(900)
        const probe = await page.evaluate(() => {
          const doc = document.documentElement
          const refusal = document.querySelector('[data-public-refusal]')
          const banner = document.querySelector('[data-guest-session]')
          const textOf = (el) => (el ? (el.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 160) : null)
          // Computed colours can come back as oklch()/lab(), so a canvas resolves them to sRGB.
          const canvas = document.createElement('canvas')
          canvas.width = 1
          canvas.height = 1
          const ctx = canvas.getContext('2d')
          const toRgb = (css) => {
            ctx.clearRect(0, 0, 1, 1)
            ctx.fillStyle = '#000'
            ctx.fillStyle = css
            ctx.fillRect(0, 0, 1, 1)
            const d = ctx.getImageData(0, 0, 1, 1).data
            return [d[0], d[1], d[2], d[3]]
          }
          const colourOf = (el) => {
            if (!el) return null
            const fg = toRgb(getComputedStyle(el).color)
            let node = el
            let bg = null
            while (node && !bg) {
              const c = toRgb(getComputedStyle(node).backgroundColor)
              if (c[3] > 0) bg = c
              node = node.parentElement
            }
            // Text can be faded with opacity rather than an alpha colour; that fading is part of what
            // a person sees, so it is composited in before the ratio is taken.
            let opacity = 1
            let walker = el
            while (walker) {
              opacity *= Number(getComputedStyle(walker).opacity || 1)
              walker = walker.parentElement
            }
            return { fg, bg: bg ?? [255, 255, 255, 255], opacity }
          }
          const ratio = (pair) => {
            if (!pair || pair.fg.length < 3) return null
            const L = (rgb) => {
              const [r, g, b] = rgb.map((v) => {
                const c = v / 255
                return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
              })
              return 0.2126 * r + 0.7152 * g + 0.0722 * b
            }
            const bg = pair.bg
            const alpha = (pair.fg[3] ?? 255) / 255 * (pair.opacity ?? 1)
            const fg = [
              pair.fg[0] * alpha + bg[0] * (1 - alpha),
              pair.fg[1] * alpha + bg[1] * (1 - alpha),
              pair.fg[2] * alpha + bg[2] * (1 - alpha),
            ]
            const a = L(fg)
            const b = L(bg)
            const hi = Math.max(a, b)
            const lo = Math.min(a, b)
            return Math.round(((hi + 0.05) / (lo + 0.05)) * 100) / 100
          }
          return {
            overflow: doc.scrollWidth - doc.clientWidth,
            refusal: textOf(refusal),
            refusalHeadingContrast: refusal ? ratio(colourOf(refusal.querySelector('h1'))) : null,
            refusalHintContrast: refusal ? ratio(colourOf(refusal.querySelector('p'))) : null,
            guestState: banner?.getAttribute('data-guest-session') ?? null,
            guestText: textOf(banner),
            pageTitle: textOf(document.querySelector('h1')),
            text: (document.body.innerText || '').replace(/\s+/g, ' ').slice(0, 200),
          }
        })
        const name = `public-${state}-${width}-${theme}.png`
        await page.screenshot({ path: path.join(outDir, name), fullPage: true })
        console.log(
          `${state} ${width}px ${theme}: overflow=${probe.overflow}px guest=${probe.guestState} ` +
            `refusalContrast=${probe.refusalHeadingContrast}/${probe.refusalHintContrast} ` +
            `title=${JSON.stringify(probe.pageTitle)} text=${JSON.stringify(probe.text)} ${name}`,
        )
        if (errors.length) console.log('  errors:', JSON.stringify(errors.slice(0, 3)))
        await context.close()
      }
    }
  }
  await browser.close()
})()
