/**
 * Photographs the first-reading surface with the stored choice applied (spec 18/49 WLC-003, WLC-005)
 * and prints what proves it is applied rather than merely stored: the reading text's own size
 * against its parent's (the exact scale), the reading attributes on <html>, and the app settings the
 * choice wrote through to.
 *
 *   node render-preview/shoot-wlc.cjs [--out DIR]
 *
 * Prerequisites: `node render-preview/build-css.mjs` and the esbuild line for `wlc-entry.tsx`
 * -> `wlc-bundle.js` (see RUN.md).
 */
const path = require('node:path')
const { chromium } = require('playwright')

const outFlag = process.argv.indexOf('--out')
const outDir = outFlag >= 0 ? path.resolve(process.argv[outFlag + 1]) : '/downloads'

const SHELLS = [
  ['wlc.html', 'en'],
  ['wlc-ar.html', 'ar'],
]
const WIDTHS = [360, 1280]
const SCHEMES = ['light', 'dark']
const STATES = ['chosen', 'fresh']

;(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.BROWSER_RENDER_CHROME || '/usr/bin/google-chrome',
  })
  let problems = 0
  const fail = (message) => {
    problems += 1
    console.log(`  FAIL  ${message}`)
  }
  const rows = []

  for (const [shell, lang] of SHELLS) {
    for (const width of WIDTHS) {
      for (const scheme of SCHEMES) {
        for (const state of STATES) {
          const context = await browser.newContext({
            viewport: { width, height: 900 },
            deviceScaleFactor: 2,
            colorScheme: scheme,
          })
          const page = await context.newPage()
          const file = `file://${path.join(__dirname, shell)}?state=${state}`
          await page.goto(file)
          await page.waitForSelector('[data-testid="welcome-a11y"]', { timeout: 15000 })
          await page.waitForTimeout(250)

          const measured = await page.evaluate(() => {
            const root = document.documentElement
            const sample = document.querySelector('.lh-reading-text')
            const parent = sample?.parentElement ?? null
            const size = (el) => (el ? parseFloat(getComputedStyle(el).fontSize) : 0)
            return {
              scaleProperty: root.style.getPropertyValue('--lh-reading-scale').trim(),
              readingContrast: root.getAttribute('data-lh-reading-contrast'),
              readingMotion: root.getAttribute('data-lh-reading-motion'),
              appContrast: root.getAttribute('data-lh-contrast'),
              appMotion: root.getAttribute('data-lh-motion'),
              appFontScale: root.getAttribute('data-lh-font-scale'),
              dark: root.classList.contains('dark'),
              samplePx: size(sample),
              parentPx: size(parent),
              scrollWidth: root.scrollWidth,
              innerWidth: window.innerWidth,
              stored: {
                fontScale: localStorage.getItem('appearance.font-scale'),
                contrast: localStorage.getItem('appearance.increased-contrast'),
                motion: localStorage.getItem('appearance.reduced-motion'),
              },
              a11yLabel: document
                .querySelector('[data-testid="welcome-a11y"]')
                ?.getAttribute('aria-label'),
            }
          })

          const ratio = measured.parentPx ? measured.samplePx / measured.parentPx : 0
          const expected = state === 'chosen' ? 1.5 : 1
          rows.push({
            lang,
            width,
            scheme,
            state,
            scale: measured.scaleProperty,
            ratio: ratio.toFixed(2),
            contrast: measured.readingContrast,
            motion: measured.readingMotion,
            appContrast: measured.appContrast,
            appMotion: measured.appMotion,
            appFontScale: measured.appFontScale,
            stored: JSON.stringify(measured.stored),
            dark: measured.dark,
          })

          if (Math.abs(ratio - expected) > 0.06)
            fail(
              `${lang}/${width}/${scheme}/${state}: reading text is ${ratio.toFixed(2)} of its parent, expected ${expected}`,
            )
          if (measured.scrollWidth > measured.innerWidth + 1)
            fail(
              `${lang}/${width}/${scheme}/${state}: page scrolls sideways (${measured.scrollWidth} > ${measured.innerWidth})`,
            )
          if (state === 'chosen' && measured.readingContrast !== 'high')
            fail(`${lang}/${width}/${scheme}: chosen high contrast did not reach the reading root`)
          if (state === 'chosen' && measured.readingMotion !== 'reduce')
            fail(`${lang}/${width}/${scheme}: chosen reduced motion did not reach the reading root`)
          if (state === 'chosen' && measured.appContrast !== 'more')
            fail(
              `${lang}/${width}/${scheme}: the choice did not write through to appearance.increased-contrast`,
            )
          if (state === 'chosen' && measured.appFontScale !== 'xlarge')
            fail(
              `${lang}/${width}/${scheme}: the choice did not write through to appearance.font-scale`,
            )
          if (state === 'fresh' && measured.appContrast === 'more')
            fail(`${lang}/${width}/${scheme}: an unseen choice wrote an app setting`)
          if (measured.dark !== (scheme === 'dark'))
            fail(
              `${lang}/${width}/${scheme}/${state}: theme did not follow the system (dark=${measured.dark})`,
            )

          const name = `wlc-${lang}-${width}-${scheme}-${state}.png`
          await page.screenshot({ path: path.join(outDir, name), fullPage: true })
          console.log(`  shot  ${name}`)
          await context.close()
        }
      }
    }
  }

  console.table(rows)
  await browser.close()
  console.log(problems === 0 ? 'OK: every state applied as stored' : `${problems} problem(s)`)
  process.exit(problems === 0 ? 0 : 1)
})()
