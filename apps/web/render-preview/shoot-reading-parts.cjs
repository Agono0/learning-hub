/**
 * Photographs the empty states and the highlight legend in both languages, both modes, at 360 and
 * 1280, and prints the words each one actually shows, so an untranslated landmark name or a
 * missing empty state cannot pass as done.
 *
 *   node render-preview/shoot-reading-parts.cjs [--out DIR]
 */
const path = require('node:path')
const { chromium } = require('playwright')

const outFlag = process.argv.indexOf('--out')
const outDir = outFlag >= 0 ? path.resolve(process.argv[outFlag + 1]) : '/downloads'

const SHELLS = [
  ['reading-parts.html', 'en'],
  ['reading-parts-ar.html', 'ar'],
]

;(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.BROWSER_RENDER_CHROME || '/usr/bin/google-chrome',
  })
  let problems = 0
  const fail = (m) => {
    problems += 1
    console.log(`  FAIL  ${m}`)
  }
  const rows = []

  for (const [shell, lang] of SHELLS) {
    for (const width of [360, 1280]) {
      for (const scheme of ['light', 'dark']) {
        const context = await browser.newContext({
          viewport: { width, height: 900 },
          deviceScaleFactor: 2,
          colorScheme: scheme,
        })
        const page = await context.newPage()
        await page.goto(`file://${path.join(__dirname, shell)}`)
        await page.waitForSelector('[data-testid="empty-library"]', { timeout: 15000 })
        // The shell has no ThemeSync; the class is what `applyThemePreference` writes on a real page.
        await page.evaluate((dark) => {
          document.documentElement.classList.toggle('dark', dark)
          document.documentElement.style.colorScheme = dark ? 'dark' : 'light'
        }, scheme === 'dark')
        await page.waitForTimeout(250)
        const m = await page.evaluate(() => {
          const section = document.querySelector('section[aria-label]')
          const empty = document.querySelector('[data-testid="empty-library"]')
          return {
            landmark: section?.getAttribute('aria-label') ?? null,
            placeholders: [...document.querySelectorAll('input[placeholder]')].map((i) =>
              i.getAttribute('placeholder'),
            ),
            emptyTitle: empty?.querySelector('h3')?.textContent ?? null,
            notesTitle:
              document.querySelector('[data-testid="empty-notes"] h3')?.textContent ?? null,
            scrollWidth: document.documentElement.scrollWidth,
            innerWidth: window.innerWidth,
            arabic: (document.body.innerText.match(/[\u0600-\u06FF]/g) || []).length,
          }
        })
        rows.push({ lang, width, scheme, landmark: m.landmark, empty: m.emptyTitle })
        if (m.scrollWidth > m.innerWidth + 1) fail(`${lang}/${width}/${scheme}: sideways scroll`)
        if (lang === 'ar' && m.arabic < 20)
          fail(`${lang}/${width}/${scheme}: the page is not in Arabic`)
        if (lang === 'ar' && m.landmark === 'Highlight colours')
          fail(
            `${lang}/${width}/${scheme}: the legend's landmark name is still the English literal`,
          )
        if (!m.emptyTitle) fail(`${lang}/${width}/${scheme}: no empty-library state rendered`)
        const name = `parts-${lang}-${width}-${scheme}.png`
        await page.screenshot({ path: path.join(outDir, name), fullPage: true })
        console.log(`  shot  ${name}`)
        await context.close()
      }
    }
  }

  console.table(rows)
  await browser.close()
  console.log(
    problems === 0
      ? 'OK: both languages, both modes, no sideways scroll'
      : `${problems} problem(s)`,
  )
  process.exit(problems === 0 ? 0 : 1)
})()
