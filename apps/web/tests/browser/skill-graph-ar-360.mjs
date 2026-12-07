/**
 * The skill graph editor in Arabic at 360, for scripts/browser-render.mjs.
 *
 * Run: node scripts/browser-render.mjs apps/web/tests/browser/skill-graph-ar-360.mjs
 *
 * The graph is a fixture: the screen reads it from the route, so the two GETs are stubbed. What
 * this frame pins is that the screen's words come from the `l30-skill-graph` lane and reach the
 * screen, including the two count sentences, in the reader's digits.
 *
 * It proves content and direction, not spacing: the harness has no Tailwind.
 */
const ARABIC = /[\u0600-\u06FF]/
const ENGLISH = /Skill graph|Add subject|Needed first|Leads to|Add skill|Links/

export default {
  entry: 'apps/web/tests/browser/entries/skill-graph-ar-360.tsx',
  css: ['.artifacts/render-css/globals.css'],
  viewport: { width: 360, height: 1100 },
  steps: [
    {
      name: 'skill graph arabic 360',
      run: async ({ page, check }) => {
        await page.waitForFunction(() => document.body.innerText.trim().length > 0, null, {
          timeout: 15_000,
        })
        // Pick the subject, which is what asks the route for its graph.
        await page.getByRole('button', { name: 'الرياضيات' }).first().click()
        await page.waitForFunction(() => document.body.innerText.includes('القسمة'), null, {
          timeout: 15_000,
        })
        const state = await page.evaluate(() => {
          const raw = document.body.innerText
          // The translator wraps a number in isolate marks so bidi does not reorder it; the
          // sentence is the same sentence either side of them.
          const text = raw.replace(/[\u2066-\u2069]/g, '')
          return {
            text,
            raw,
            rtl: document.querySelector('[dir="rtl"]') !== null,
            dir: getComputedStyle(document.body).direction,
            calls: globalThis.__calls ?? [],
            rawKeys: (text.match(/skillgraph\.[a-zA-Z.]+/g) || []).slice(0, 8),
            mountError: document.querySelector('[data-mount-error]')?.textContent ?? null,
          }
        })
        console.log(`[skill graph ar 360] rtl=${state.rtl} calls=${JSON.stringify(state.calls)}`)
        console.log(`[skill graph ar 360] text=${JSON.stringify(state.text)}`)

        check(state.mountError === null, `the screen threw on mount: ${state.mountError}`)
        check(ARABIC.test(state.text), 'the screen carries no Arabic at all')
        check(state.rtl, 'nothing on the screen is marked right-to-left')
        check(state.rawKeys.length === 0, `raw keys on screen: ${state.rawKeys.join(', ')}`)
        check(!ENGLISH.test(state.text), 'English leaked into an Arabic screen')

        // The lane's own words, not an object in the module.
        check(state.text.includes('خريطة المهارات'), 'the title is not the lane Arabic')
        check(state.text.includes('إضافة مهارة'), 'the add-skill label is not the lane Arabic')

        // The two count sentences, each in the branch its number belongs to.
        check(/مطلوب قبلها: ٣ مهارات/.test(state.text), 'three prerequisites is not the few branch')
        check(/تؤدي إلى: ٣ مهارات/.test(state.text), 'three unlocked skills is not the few branch')

        // The digits are the reader's, not ASCII.
        const ascii = state.raw.match(/\d/g)
        check(ascii === null, `ASCII digits on an Arabic screen: ${(ascii || []).join('')}`)

        // The subject names are the person's own data, rendered as written.
        check(state.text.includes('الرياضيات'), 'the subject name is not rendered')
      },
    },
  ],
}
