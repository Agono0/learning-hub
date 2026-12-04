/**
 * Shots of the reader's find-in-document panel (S5-RV5A): 360 and 1280, light and dark, en and ar.
 * Types a query, takes the result list, clicks the second hit and takes the state after the jump, then
 * machine-checks each page for raw keys, page errors and horizontal overflow.
 *   node render-preview/shoot-s5-rv5a.cjs   (after building s5-rv5a-search-bundle.js, see RUN.md)
 */
const path = require('node:path')
const { chromium } = require('playwright')

const sizes = [
  [360, 800, '360'],
  [1280, 900, '1280'],
]
const RAW = /s5\.rv5a|read\.ocr\.|undefined|\[object/

;(async () => {
  const browser = await chromium.launch({
    channel: 'chrome',
    args: ['--no-sandbox', '--no-proxy-server'],
  })
  let failures = 0
  const run = async (width, height, label, locale, theme, state) => {
    const context = await browser.newContext({
      viewport: { width, height },
      deviceScaleFactor: 2,
      colorScheme: theme,
      locale: locale === 'ar' ? 'ar-EG' : 'en-GB',
    })
    const page = await context.newPage()
    page.setDefaultTimeout(20000)
    const errors = []
    page.on('console', (m) => m.type() === 'error' && errors.push(m.text().slice(0, 160)))
    page.on('pageerror', (e) => errors.push('pageerror: ' + String(e).slice(0, 200)))
    await page.goto(
      `file://${path.join(__dirname, 's5-rv5a-search.html')}?locale=${locale}&theme=${theme}&state=${state}`,
      { waitUntil: 'load' },
    )
    const input = page.getByTestId('doc-text-search-input')
    await input.fill(locale === 'ar' ? 'الخلية' : 'membrane')
    await page.waitForTimeout(700)
    const name = `s5-rv5a-${state}-${locale}-${label}-${theme}`
    await page.screenshot({ path: `/downloads/${name}.png`, fullPage: true })
    if (state === 'mixed') {
      await page.getByTestId('doc-text-search-hit').nth(2).click()
      await page.waitForTimeout(200)
      await page.screenshot({ path: `/downloads/${name}-jumped.png`, fullPage: true })
    }
    const probe = await page.evaluate(() => {
      const doc = document.documentElement
      const over = [...document.querySelectorAll('[data-testid="harness-frame"] *')].filter(
        (el) => {
          const r = el.getBoundingClientRect()
          return r.width > 0 && (r.right > doc.clientWidth + 1 || r.left < -1)
        },
      )
      return {
        dir: doc.getAttribute('dir'),
        dark: doc.classList.contains('dark'),
        hits: document.querySelectorAll('[data-testid="doc-text-search-hit"]').length,
        scroll: [doc.scrollWidth, doc.clientWidth],
        overflowing: over
          .slice(0, 3)
          .map((e) => e.tagName + '.' + String(e.className).slice(0, 40)),
        jump: (document.querySelector('[data-testid="harness-jump"]') || {}).textContent,
        text: document.body.innerText.replace(/\n+/g, ' | ').slice(0, 500),
      }
    })
    const problems = []
    if (RAW.test(probe.text)) problems.push('raw key or undefined in text')
    if (probe.scroll[0] > probe.scroll[1]) problems.push('page overflows horizontally')
    if (probe.overflowing.length)
      problems.push('element past the viewport: ' + probe.overflowing.join(','))
    if (errors.length) problems.push('errors: ' + JSON.stringify(errors.slice(0, 3)))
    if (probe.dir !== (locale === 'ar' ? 'rtl' : 'ltr')) problems.push('wrong direction')
    if (state === 'mixed' && probe.hits !== (locale === 'ar' ? 3 : 4))
      problems.push('hit count ' + probe.hits)
    if (problems.length) failures += 1
    console.log(
      name,
      problems.length ? 'FAIL ' + problems.join('; ') : 'ok',
      '|',
      probe.jump,
      '|',
      probe.text.slice(0, 160),
    )
    await context.close()
  }
  for (const [w, h, label] of sizes)
    for (const locale of ['en', 'ar'])
      for (const theme of ['light', 'dark']) await run(w, h, label, locale, theme, 'mixed')
  for (const locale of ['en', 'ar']) {
    await run(360, 800, '360', locale, 'light', 'scan')
    await run(360, 800, '360', locale, 'dark', 'none')
  }
  await browser.close()
  console.log(failures ? `${failures} failing shot(s)` : 'all shots clean')
  process.exit(failures ? 1 : 0)
})()
