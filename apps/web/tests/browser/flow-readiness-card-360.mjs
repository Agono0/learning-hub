/**
 * Render proof for the flow readiness card on /focus in the state the spec names: no session
 * running, nothing graded. At 360 and 390, Arabic and English.
 *
 * Two halves, because the fix has two: what the card shows before anything is stated, and what it
 * does when a person states the values. The assertions are the spec's, not the code's:
 *
 *   nothing stated   no zone badge, no score bar, no recommendation, neither slider inventing a
 *                    number, an explicit "nothing measured" sentence, and no GET on the wire.
 *   stated           a GET with the stated values, and the assessment it answers with on screen.
 *
 * The GET half is checked on the request log rather than on the screen: a card that paints the
 * empty state and still asks the server for an assessment looks right in a frame and is wrong in
 * the network, which is the failure this step exists for.
 *
 * Run: node scripts/app-css.mjs
 *      node scripts/browser-render.mjs apps/web/tests/browser/flow-readiness-card-360.mjs
 */
const WIDTHS = [360, 390]

/** Sets a range input the way a finger does, through React's own value setter. */
async function setSlider(page, label, value) {
  await page.evaluate(
    ({ label, value }) => {
      const el = document.querySelector(`input[aria-label="${label}"]`)
      const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set
      setter.call(el, String(value))
      el.dispatchEvent(new Event('input', { bubbles: true }))
    },
    { label, value },
  )
}

const readCard = (page) =>
  page.evaluate(() => {
    const card = document.querySelector('[data-testid="flow-state-panel"]')
    const text = card.innerText
    const sliders = [...card.querySelectorAll('input[type="range"]')]
    return {
      lang: document.documentElement.lang,
      dir: document.documentElement.dir,
      text,
      readouts: sliders.map((s) => s.parentElement?.innerText ?? ''),
      skeleton: card.querySelectorAll('.animate-pulse').length,
      bars: [...card.querySelectorAll('div[style*="width"]')].length,
      overflow: document.documentElement.scrollWidth - window.innerWidth,
      cardWidth: Math.round(card.getBoundingClientRect().width),
      height: Math.round(card.getBoundingClientRect().height),
      // Only this card's own call: the app's providers fetch settings and the focus block, and
      // counting those would read as "the card asked for an assessment" when it did not.
      requests: (window.__frameRequests ?? []).filter((u) =>
        u.includes('/api/cognitive/flow-state'),
      ),
    }
  })

export default {
  entry: 'apps/web/tests/browser/entries/flow-readiness-card.tsx',
  css: ['.artifacts/app.css'],
  external: ['better-sqlite3'],
  viewport: { width: 360, height: 800 },
  steps: ['ar', 'en'].flatMap((locale) =>
    WIDTHS.map((width) => ({
      name: `flow readiness, nothing measured, ${locale} ${width}`,
      run: async ({ page, check, outDir }) => {
        const origin = new URL(page.url()).origin
        await page.setViewportSize({ width, height: 800 })
        await page.goto(`${origin}/?locale=${locale}`)
        await page.getByTestId('flow-state-panel').waitFor({ state: 'visible', timeout: 15000 })
        await page.waitForTimeout(600)

        // The catalog chunk is in memory before anything is measured: a frame whose chunk never
        // landed reads English on an Arabic screen, and would be a frame of a broken harness.
        const catalog = await page.waitForFunction(
          () => {
            const state = window.__frameCatalog?.catalog
            return state === 'pending' ? false : state
          },
          undefined,
          { timeout: 15000 },
        )
        check(
          (await catalog.jsonValue()) === 'ready',
          `the ${locale} catalog chunk did not load, so the frame is not the app's state`,
        )

        const before = await readCard(page)
        console.log(
          `[flow] ${locale} ${width}: lang=${before.lang}/${before.dir} ` +
            `card ${before.cardWidth}x${before.height} overflow=${before.overflow} ` +
            `skeletons=${before.skeleton} bars=${before.bars} requests=${before.requests.length}\n` +
            `        text: ${JSON.stringify(before.text.replace(/\s+/g, ' ').slice(0, 240))}`,
        )

        check(before.lang === locale, `the document language is ${before.lang}, not ${locale}`)
        check(before.dir === (locale === 'ar' ? 'rtl' : 'ltr'), `the document dir is ${before.dir}`)
        check(before.skeleton === 0, 'the card is still on a skeleton')
        check(before.overflow <= 1, `the card scrolls ${before.overflow}px sideways at ${width}`)
        check(
          /nothing measured/i.test(before.text),
          'the card does not say that nothing has been measured',
        )
        check(
          before.readouts.every((r) => /not stated/i.test(r)),
          `the slider readouts read ${JSON.stringify(before.readouts)} instead of "not stated"`,
        )
        check(before.bars === 0, `${before.bars} progress bar(s) are drawn before a slider moved`)
        check(
          !/ultradian phase|suggested:|grade strain/i.test(before.text),
          'a zone word or recommendation is on the card before a slider moved',
        )
        check(
          before.requests.length === 0,
          `the card asked the server for an assessment with nothing stated: ${JSON.stringify(before.requests)}`,
        )

        // The frame that matters is this one: the card as it opens, before anything is stated. The
        // harness's own shot lands at the end of the step, which by then is the assessed card.
        await page.screenshot({ path: `${outDir}/before-${locale}-${width}.png`, fullPage: true })

        // Now state both values, which is what the person does next.
        await setSlider(page, 'Focus minutes', 25)
        await setSlider(page, 'Accuracy percent', 80)
        await page.waitForTimeout(700)

        const after = await readCard(page)
        console.log(
          `[flow] ${locale} ${width}: after stating 25 min / 80% -> ` +
            `requests=${JSON.stringify(after.requests)} bars=${after.bars}\n` +
            `        text: ${JSON.stringify(after.text.replace(/\s+/g, ' ').slice(0, 240))}`,
        )

        check(after.requests.length >= 1, 'stating both values sent no request')
        check(
          after.requests.every((u) => u.includes('accuracy=') && u.includes('elapsedMinutes=')),
          `a request carried no stated value: ${JSON.stringify(after.requests)}`,
        )
        check(after.bars >= 1, 'the card drew no score bar after both values were stated')
        check(
          /ultradian phase/i.test(after.text),
          'the card showed no assessment after both values were stated',
        )
      },
    })),
  ),
}
