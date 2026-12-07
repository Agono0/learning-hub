/**
 * The published form page in Arabic at 360 once it has loaded, for scripts/browser-render.mjs.
 *
 * Run: node scripts/browser-render.mjs apps/web/tests/browser/published-form-body-ar-360.mjs
 *
 * Its sibling `published-form-ar-360.mjs` pins the page's unavailable state, which is the state the
 * page reaches with no fixture. This one answers the page's GET, so the questions, the limits and
 * the stated window are on screen.
 *
 * The form definition is a fixture: the page's content comes from the server, so the one GET it
 * makes is stubbed. What this frame pins is the thing the conversion risked - a respondent opening
 * an Arabic form reads Arabic on the first paint, from the lane, with no raw key and no English
 * fallback, and the sentences that carry a count read in Arabic with the language's digits: the
 * stated time limit, the file limit and the size unit.
 *
 * The frame proves content and direction, not spacing: the harness has no Tailwind, so the words
 * sit where they sit. The English `No file chosen / Choose Files` under the attach button is the
 * browser's own file input in the harness's locale, not the page's copy: it comes from Chromium,
 * not from a catalog, and an Arabic browser labels it in Arabic.
 */
const ARABIC = /[\u0600-\u06FF]/
const ENGLISH = /This form|The link may be|Required|Send response|Attach files|Choose one/

export default {
  entry: 'apps/web/tests/browser/entries/published-form-body-ar-360.tsx',
  css: ['.artifacts/render-css/globals.css'],
  viewport: { width: 360, height: 900 },
  steps: [
    {
      name: 'published form body arabic 360',
      run: async ({ page, check }) => {
        await page.waitForFunction(() => document.body.innerText.trim().length > 0, null, {
          timeout: 15_000,
        })
        const state = await page.evaluate(() => {
          const main = document.querySelector('main')
          const text = document.body.innerText
          return {
            lang: main?.getAttribute('lang') ?? null,
            dir: main?.getAttribute('dir') ?? null,
            text,
            calls: globalThis.__calls ?? [],
            rawKeys: (text.match(/form\.[a-zA-Z.]+/g) || []).slice(0, 8),
            mountError: document.querySelector('[data-mount-error]')?.textContent ?? null,
          }
        })
        console.log(`[form ar 360] lang=${state.lang} dir=${state.dir}`)
        console.log(`[form ar 360] calls=${JSON.stringify(state.calls)}`)
        console.log(`[form ar 360] text=${JSON.stringify(state.text)}`)

        check(state.mountError === null, `the page threw on mount: ${state.mountError}`)
        check(state.lang === 'ar', `the page's main is not lang=ar: ${state.lang}`)
        check(state.dir === 'rtl', `the page's main is not dir=rtl: ${state.dir}`)
        check(state.calls.length === 1, `the page made ${state.calls.length} API calls`)
        check(ARABIC.test(state.text), 'the page carries no Arabic at all')
        check(state.rawKeys.length === 0, `raw keys on screen: ${state.rawKeys.join(', ')}`)
        check(!ENGLISH.test(state.text), 'English leaked into an Arabic page')

        // The page's own copy, from the lane, not from an object in the module.
        check(state.text.includes('إرفاق ملفات'), 'the attach-files label is not the lane Arabic')
        check(state.text.includes('إرسال الرد'), 'the send button is not the lane Arabic')

        // The one sentence on a public form that has to be unambiguous, in the register the rest
        // of the notice uses.
        check(
          state.text.includes('شارك فقط ما لا تمانع مشاركته'),
          'the sensitive-data notice is not the lane sentence',
        )

        // TMF-001: the stated window, with the plural branch for five and Arabic-Indic digits.
        check(
          state.text.includes('لهذا النموذج حد زمني'),
          'the time-limit sentence is missing or not the lane Arabic',
        )
        check(
          /لهذا النموذج حد زمني[^\n]*دقائق/.test(state.text),
          'the time limit does not read as five minutes in the few branch',
        )

        // FFM-006: the file limit and the size unit, both counting in the page language.
        check(state.text.includes('حتى'), 'the upload limits line is missing')
        check(/حتى[^\n]*ملفات/.test(state.text), 'the file limit does not read as three files')
        check(
          /ميغابايت/.test(state.text),
          'the size unit is not the Arabic word for megabytes',
        )

        // The numerals are the language's, not ASCII, on the whole page.
        const asciiDigits = state.text.match(/\d/g)
        check(
          asciiDigits === null,
          `ASCII digits on an Arabic page: ${(asciiDigits || []).join('')}`,
        )

        // The owner's own words are rendered as written, not translated.
        check(state.text.includes('استبيان الرضا'), 'the fixture title is not rendered')
        check(state.text.includes('أول مرة'), 'the fixture option label is not rendered')
      },
    },
  ],
}
