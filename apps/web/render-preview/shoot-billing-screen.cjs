/**
 * Photographs /billing and /settings/billing in real Chromium with the app's real stylesheet, and
 * prints the measurements that decide whether the layout works: does the document scroll sideways,
 * does the invoice table scroll inside its own panel, and does the currency's read-only explanation
 * sit with the field it explains.
 *
 *   node render-preview/shoot-billing-screen.cjs [--out DIR]
 *
 * Prerequisites: `node render-preview/build-css.mjs` and the esbuild line in RUN.md for
 * `billing-screen-entry.tsx` -> `billing-screen-bundle.js`.
 */
const path = require('node:path')
const { chromium } = require('playwright')

const outFlag = process.argv.indexOf('--out')
const outDir = outFlag >= 0 ? path.resolve(process.argv[outFlag + 1]) : '/downloads'

const states = [
  ['billing', 'empty'],
  ['billing', 'populated'],
  ['billing', 'refused'],
  ['settings', 'locked'],
  ['settings', 'editable'],
]
const widths = [360, 1280]
const themes = ['light', 'dark']

;(async () => {
  // Playwright's own download is not always present; a system Chrome renders the same page.
  const browser = await chromium.launch({
    executablePath: process.env.BROWSER_RENDER_CHROME || '/usr/bin/google-chrome',
  })
  let problems = 0
  for (const [screen, state] of states) {
    for (const width of widths) {
      for (const theme of themes) {
        const context = await browser.newContext({
          viewport: { width, height: 900 },
          deviceScaleFactor: 2,
          colorScheme: theme,
        })
        const page = await context.newPage()
        page.setDefaultTimeout(30000)
        const errors = []
        page.on('console', (m) => {
          if (m.type() === 'error') errors.push(m.text().slice(0, 200))
        })
        page.on('pageerror', (e) => errors.push('pageerror: ' + String(e).slice(0, 240)))
        const url = `file://${path.join(__dirname, 'billing-screen.html')}?screen=${screen}&state=${state}`
        await page.goto(url, { waitUntil: 'load' })
        // The app puts the theme on <html> (app/layout.tsx: class="dark" data-theme="atelier"); the
        // palette tokens resolve from those, not from prefers-color-scheme.
        // Light is the :root defaults; dark is the app's default palette plus the .dark class
        // (app/layout.tsx: class="dark" data-theme="atelier"). Every palette in
        // theme-palettes.css is a dark one, so a light shot carries no data-theme at all.
        await page.evaluate((mode) => {
          document.documentElement.classList.toggle('dark', mode === 'dark')
          if (mode === 'dark') document.documentElement.dataset.theme = 'atelier'
          else delete document.documentElement.dataset.theme
        }, theme)
        await page.waitForTimeout(900)
        const probe = await page.evaluate(() => {
          const doc = document.documentElement
          const table = document.querySelector('table')
          // The scroll container is the nearest ancestor that actually scrolls; the table now sits in
          // a min-width wrapper inside the panel, so `parentElement` is not it.
          let scroller = table ? table.parentElement : null
          while (scroller && !/(auto|scroll)/.test(getComputedStyle(scroller).overflowX)) {
            scroller = scroller.parentElement
          }
          // The currency field is the three-letter value the settings section shows; its explanation
          // is the next block under it. The gap is what says the two belong together.
          const input = [...document.querySelectorAll('input')].find((el) =>
            /^[A-Z]{3}$/.test(el.value),
          )
          const callout = input?.closest('div')?.nextElementSibling ?? null
          const gap =
            input && callout
              ? Math.round(
                  callout.getBoundingClientRect().top - input.getBoundingClientRect().bottom,
                )
              : null
          const explanation = callout
            ? (callout.textContent || '').replace(/\s+/g, ' ').slice(0, 90)
            : null
          return {
            overflow: doc.scrollWidth - doc.clientWidth,
            // What the palette actually resolved to; an empty string means the token is undefined,
            // which is how a mode with no palette block shows up.
            hubBg: getComputedStyle(doc).getPropertyValue('--hub-bg').trim(),
            hubPanel: getComputedStyle(doc).getPropertyValue('--hub-panel').trim(),
            tableWidth: table ? Math.round(table.getBoundingClientRect().width) : null,
            tableScrolls: scroller ? scroller.scrollWidth > scroller.clientWidth + 1 : null,
            scrollerOverflowX: scroller ? getComputedStyle(scroller).overflowX : null,
            currencyGap: gap,
            explanation,
            text: document.body.innerText.replace(/\s+/g, ' ').slice(0, 220),
          }
        })
        const name = `billing-${screen}-${state}-${width}-${theme}.png`
        await page.screenshot({ path: path.join(outDir, name), fullPage: true })
        const sideways = probe.overflow > 1
        if (sideways) problems += 1
        if (
          screen === 'billing' &&
          state === 'populated' &&
          width === 360 &&
          probe.tableScrolls !== true
        )
          problems += 1
        console.log(
          `${screen}/${state} ${width}px ${theme}: overflow=${probe.overflow}px table=${probe.tableWidth}px ` +
            `tableScrolls=${probe.tableScrolls} (${probe.scrollerOverflowX}) currencyGap=${probe.currencyGap}px ` +
            `explanation=${JSON.stringify(probe.explanation)} bg=${probe.hubBg || '(none)'} panel=${probe.hubPanel || '(none)'} ${name}`,
        )
        if (errors.length) console.log('  errors:', JSON.stringify(errors.slice(0, 3)))
        await context.close()
      }
    }
  }
  await browser.close()
  console.log(problems === 0 ? '\nlayout clean' : `\n${problems} layout problem(s)`)
  process.exit(problems === 0 ? 0 : 1)
})()
