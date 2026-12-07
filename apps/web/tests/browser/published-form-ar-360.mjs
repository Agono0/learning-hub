/**
 * The published form page in Arabic at 360, for scripts/browser-render.mjs.
 *
 * Run: node scripts/browser-render.mjs apps/web/tests/browser/published-form-ar-360.mjs
 *
 * The form definition is a fixture: the page's content comes from the server, so the one GET it
 * makes is stubbed. What this frame pins is the thing the conversion risked - a respondent opening
 * an Arabic form reads Arabic on the first paint, from the lane, with no raw key and no English
 * fallback. It is the page's own unavailable state, because the stub does not yet reach the loaded
 * one; the body frame with the count sentences and the size unit is the next step, not a claim this
 * file makes.
 */
const ARABIC = /[\u0600-\u06FF]/

export default {
  entry: 'apps/web/tests/browser/entries/published-form-ar-360.tsx',
  css: ['.artifacts/render-css/globals.css'],
  viewport: { width: 360, height: 900 },
  steps: [
    {
      name: 'published form arabic 360',
      run: async ({ page, check }) => {
        await page.waitForFunction(() => document.body.innerText.trim().length > 0, null, {
          timeout: 15_000,
        })
        const state = await page.evaluate(() => {
          const text = document.body.innerText
          return {
            lang: document.documentElement.lang,
            dir: document.documentElement.dir,
            text,
            rawKeys: (text.match(/form\.[a-zA-Z.]+/g) || []).slice(0, 8),
            mountError: document.querySelector('[data-mount-error]')?.textContent ?? null,
          }
        })
        console.log(`[form ar 360] lang=${state.lang} dir=${state.dir}`)
        console.log(`[form ar 360] text=${JSON.stringify(state.text)}`)
        check(state.mountError === null, `the page threw on mount: ${state.mountError}`)
        check(ARABIC.test(state.text), 'the page carries no Arabic at all')
        check(state.rawKeys.length === 0, `raw keys on screen: ${state.rawKeys.join(', ')}`)
        // The page's own copy, from the lane, not from an object in the module.
        check(
          state.text.includes('هذا النموذج غير متاح'),
          'the unavailable heading is not the lane Arabic',
        )
        check(
          state.text.includes('ربما الرابط غير صحيح أو النموذج غير منشور.'),
          'the unavailable body is not the lane Arabic',
        )
        check(!/This form|The link may be/.test(state.text), 'English leaked into an Arabic page')
      },
    },
  ],
}
