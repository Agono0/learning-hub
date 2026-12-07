/**
 * The focus card's failure sentence at 360, in English and in Arabic.
 *
 * The sentence is built by `lib/load-failure` from the `s4.el.failure.*` keys. A key that never
 * reached the registry paints as itself, so the check is textual: the panel's text must contain the
 * sentence and must not contain `s4.el.` at all. Arabic is checked for the same thing plus `dir`,
 * because a frame labelled Arabic that reads English proves nothing.
 *
 * Run: node scripts/browser-render.mjs apps/web/tests/browser/focus-load-failure-360.mjs
 */
const RAW = /s4\.el\./
const EN_SENTENCE = "Couldn't load"
const AR_SENTENCE = 'تعذّر تحميل'

async function readPanel(page) {
  return page.evaluate(() => {
    const root = document.querySelector('[role="alert"], .rounded-lg, main, body')
    return {
      dir: document.documentElement.dir,
      lang: document.documentElement.lang,
      text: document.body.innerText,
      alerts: Array.from(document.querySelectorAll('[role="alert"]')).map((n) => n.innerText),
    }
  })
}

async function waitForSentence(page) {
  await page.waitForFunction(
    () => {
      const text = document.body.innerText
      return /s4\.el\.|Couldn't load|تعذّر تحميل/.test(text)
    },
    null,
    { timeout: 25_000 },
  )
}

export default {
  entry: 'apps/web/tests/browser/entries/focus-load-failure.tsx',
  css: ['.artifacts/app.css'],
  viewport: { width: 360, height: 900 },
  steps: [
    {
      name: 'focus failure sentence english 360',
      run: async ({ page, check, outDir }) => {
        await page.setViewportSize({ width: 360, height: 900 })
        await page.goto(`${page.url().split('?')[0]}?locale=en`, { waitUntil: 'load' })
        await waitForSentence(page)
        const state = await readPanel(page)
        console.log(`[focus-failure en] dir=${state.dir} text=${JSON.stringify(state.text.slice(0, 220))}`)
        check(!RAW.test(state.text), 'the English panel paints no raw catalog key')
        check(state.text.includes(EN_SENTENCE), 'the English panel says what did not load')
        await page.screenshot({ path: `${outDir}/focus-failure-en-360.png`, fullPage: true })
      },
    },
    {
      name: 'focus failure sentence arabic 360',
      run: async ({ page, check, outDir }) => {
        await page.setViewportSize({ width: 360, height: 900 })
        await page.goto(`${page.url().split('?')[0]}?locale=ar`, { waitUntil: 'load' })
        await waitForSentence(page)
        const state = await readPanel(page)
        console.log(`[focus-failure ar] dir=${state.dir} lang=${state.lang} text=${JSON.stringify(state.text.slice(0, 220))}`)
        check(state.dir === 'rtl', 'the Arabic panel runs right to left')
        check(!RAW.test(state.text), 'the Arabic panel paints no raw catalog key')
        check(state.text.includes(AR_SENTENCE), 'the Arabic panel says what did not load in Arabic')
        await page.screenshot({ path: `${outDir}/focus-failure-ar-360.png`, fullPage: true })
      },
    },
  ],
}
