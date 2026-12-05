#!/usr/bin/env node
/**
 * What is competing on `/planner`: the redesign brief's numbers, measured in the real harness instead
 * of judged from a picture.
 *
 *   cd apps/web
 *   node render-preview/planner-measure.mjs                      # baseline and the three directions
 *   node render-preview/planner-measure.mjs --variants baseline --widths 390,1280
 *
 * One row per variant/locale/width/mode, with the columns the issue quotes:
 *   panels↑ / panels1.5 / panels — surfaces competing at load, within 1.5 screens, on the page
 *   controls                     — every interactive element the page carries
 *   firstActionY / first         — where the first enabled, non-nav control starts, and what it is
 *   type↑                        — distinct font-size/font-weight pairs on text above the fold
 *   docHeight                    — the page's height at this width
 *
 * The probe itself is `planner-probe.mjs`, the same one the `planner` preset runs, so the table and
 * the shot report the same numbers. Exits non-zero if the page throws.
 */
import path from 'node:path'
import { chromium } from 'playwright'
import { measureInPage } from './planner-probe.mjs'

const args = process.argv.slice(2)
const flag = (name, fallback) => {
  const i = args.indexOf(`--${name}`)
  return i >= 0 ? args[i + 1] : fallback
}
const variants = flag('variants', 'baseline,a,b,c').split(',')
const widths = flag('widths', '390').split(',').map(Number)
const locales = flag('locales', 'en,ar').split(',')
const themes = flag('themes', 'light,dark').split(',')
const extra = flag('query', '')

const here = import.meta.dirname

const browser = await chromium.launch({
  executablePath: process.env.BROWSER_RENDER_CHROME || '/usr/bin/google-chrome',
  args: ['--no-sandbox', '--no-proxy-server'],
})

const rows = []
let failed = false
for (const variant of variants) {
  for (const locale of locales) {
    for (const width of widths) {
      for (const theme of themes) {
        const context = await browser.newContext({
          viewport: { width, height: width <= 480 ? 844 : 900 },
          deviceScaleFactor: 1,
          colorScheme: theme,
          locale: locale === 'ar' ? 'ar-EG' : 'en-GB',
          reducedMotion: 'reduce',
        })
        const page = await context.newPage()
        const errors = []
        page.on('pageerror', (error) => errors.push(String(error).slice(0, 200)))
        const url = `file://${path.join(here, 'planner.html')}?variant=${variant}&locale=${locale}${
          extra ? `&${extra}` : ''
        }`
        await page.goto(url, { waitUntil: 'load' })
        await page.evaluate(
          ([mode]) => {
            const el = document.documentElement
            el.classList.toggle('dark', mode === 'dark')
            if (mode === 'dark') el.dataset.theme = 'atelier'
            else delete el.dataset.theme
          },
          [theme],
        )
        await page.waitForTimeout(1200)
        const result = await page.evaluate(measureInPage)
        rows.push({ variant, locale, width, theme, ...result, errors })
        if (errors.length) failed = true
        await context.close()
      }
    }
  }
}

await browser.close()

console.log(
  [
    'variant',
    'locale',
    'width',
    'theme',
    'panels↑',
    'panels1.5',
    'panels',
    'controls',
    'firstActionY',
    'first',
    'type↑',
    'docHeight',
    'overflow',
  ].join('\t'),
)
for (const row of rows) {
  console.log(
    [
      row.variant,
      row.locale,
      row.width,
      row.theme,
      row.panelsAboveFold,
      row.panelsFirstScreenAndHalf,
      row.panelsTotal,
      row.controls,
      row.firstActionY,
      JSON.stringify(row.firstActionLabel),
      row.typeAboveFold,
      row.docHeight,
      row.overflow,
    ].join('\t'),
  )
}
console.log('')
for (const row of rows) {
  console.log(
    `${row.variant}/${row.locale}/${row.width}/${row.theme}: ${row.typeVoices.join(', ')}`,
  )
  if (row.errors.length) console.log(`  ERRORS: ${row.errors.join(' | ')}`)
}
process.exit(failed ? 1 : 0)
