/**
 * One frame: the notification channel rows in Egyptian Arabic at 360, for scripts/browser-render.mjs.
 *
 * Run: node scripts/browser-render.mjs apps/web/tests/browser/frames/notif-channels-360.mjs
 *
 * The row name is the only thing that says which channel a row is about, so this frame asks a
 * question with a yes or no answer: is the first row named in Arabic, and is it the name the Arabic
 * catalog holds? An English row name between Arabic labels is the defect this frame exists to catch,
 * and it is caught by comparing text, not by looking at a picture.
 */
const AR_TITLE = 'مراجعات مستحقة'
const EN_TITLE = 'Reviews due'
const AR_FREQUENCY = 'مرة واحدة في اليوم على الأكثر ما دامت هناك مراجعات مستحقة.'

export default {
  entry: 'apps/web/tests/browser/entries/notif-channels.tsx',
  css: ['.artifacts/app.css'],
  viewport: { width: 360, height: 1200 },
  steps: [
    {
      name: 'notification channels arabic 360',
      run: async ({ page, check, outDir }) => {
        await page.setViewportSize({ width: 360, height: 1200 })
        await page.goto(`${page.url().split('?')[0]}?locale=ar`, { waitUntil: 'load' })
        await page.waitForFunction(
          () => {
            const f = window.__frameCatalog
            return Boolean(f) && f.catalog !== 'pending'
          },
          null,
          { timeout: 15_000 },
        )
        await page.waitForFunction(() => document.body.innerText.includes('مراجعات'), null, {
          timeout: 15_000,
        })

        const state = await page.evaluate(() => {
          const text = document.body.innerText
          const rows = Array.from(document.querySelectorAll('li')).slice(0, 3)
          const frame = window.__frameCatalog
          return {
            frame,
            dir: document.documentElement.dir,
            text,
            firstRow: rows[0]?.innerText ?? null,
            rowCount: document.querySelectorAll('li').length,
            rawKeys: (
              text.match(/l9\.[a-zA-Z]+\.[a-zA-Z.]+|notif\.[a-zA-Z]+\.[a-zA-Z.]+/g) || []
            ).slice(0, 6),
            englishNames: [
              'Reviews due',
              'Streak saver',
              'Break reminder',
              'Achievements',
              'Subscription dates',
            ].filter((n) => text.includes(n)),
          }
        })

        console.log(`[notif 360] dir=${state.dir} rows=${state.rowCount}`)
        console.log(`[notif 360] firstRow=${JSON.stringify(state.firstRow)}`)
        console.log(`[notif 360] englishNames=${JSON.stringify(state.englishNames)}`)

        check(state.frame?.locale === 'ar', `frame locale is ${state.frame?.locale}, not ar`)
        check(state.frame?.catalog === 'ready', `catalog state is ${state.frame?.catalog}`)
        check(state.dir === 'rtl', `html dir is ${state.dir}, not rtl`)
        check(state.text.includes(AR_TITLE), `the Arabic channel name ${AR_TITLE} is not on screen`)
        check(
          !state.text.includes(EN_TITLE),
          `the English channel name "${EN_TITLE}" is still on the Arabic screen`,
        )
        check(
          state.englishNames.length === 0,
          `English channel names on the Arabic screen: ${state.englishNames.join(', ')}`,
        )
        check(
          state.text.includes(AR_FREQUENCY),
          'the Arabic max-frequency sentence is not on screen',
        )
        check(
          (state.rawKeys ?? []).length === 0,
          `raw keys on screen: ${(state.rawKeys ?? []).join(', ')}`,
        )

        await page.screenshot({ path: `${outDir}/notif-channels-ar-360.png` })
      },
    },
  ],
}
