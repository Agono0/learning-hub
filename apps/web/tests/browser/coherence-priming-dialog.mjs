export default {
  entry: 'apps/web/tests/browser/entries/coherence-priming-dialog.tsx',
  // The app's real stylesheet: `node scripts/app-css.mjs` writes it. Without it the boxes below
  // land wherever the browser puts unstyled elements, which answers nothing.
  css: '.artifacts/app.css',
  viewport: { width: 390, height: 844 },
  steps: [
    {
      name: 'the dialog fits the phone and its primary action is reachable',
      run: async ({ page, check }) => {
        await page.waitForSelector('[role="dialog"]')
        await page.waitForTimeout(600)
        const facts = await page.evaluate(() => {
          const dlg = document.querySelector('[role="dialog"]')
          const btn = [...document.querySelectorAll('button')].find((b) =>
            b.textContent.includes('Begin Resonance'),
          )
          const r = btn?.getBoundingClientRect()
          const d = dlg.getBoundingClientRect()
          const cs = getComputedStyle(dlg)
          return {
            dialog: {
              top: Math.round(d.top),
              bottom: Math.round(d.bottom),
              height: Math.round(d.height),
              overflowY: cs.overflowY,
              scrollHeight: dlg.scrollHeight,
              clientHeight: dlg.clientHeight,
            },
            button: r ? { top: Math.round(r.top), bottom: Math.round(r.bottom) } : null,
            viewport: { w: innerWidth, h: innerHeight },
          }
        })
        console.log('FACTS', JSON.stringify(facts))
        check(!!facts.button, 'no Begin Resonance button in the dialog')
        check(
          facts.dialog.bottom <= facts.viewport.h,
          `the dialog runs ${facts.dialog.bottom - facts.viewport.h}px past the screen`,
        )
        if (facts.button) {
          const reachable =
            facts.button.bottom <= facts.viewport.h ||
            facts.dialog.overflowY === 'auto' ||
            facts.dialog.overflowY === 'scroll'
          check(
            reachable,
            `the primary action is at ${facts.button.bottom}px with no scrolling: ${facts.dialog.overflowY}`,
          )
        }
      },
    },
    {
      name: 'the session can be started from the phone dialog',
      run: async ({ page, check }) => {
        const begin = page.getByRole('button', { name: /Begin Resonance/ })
        await begin.scrollIntoViewIfNeeded()
        await begin.click({ timeout: 5000 })
        await page.waitForTimeout(2500)
        const s = await page.evaluate(() => ({
          pause: [...document.querySelectorAll('button')].some((b) =>
            b.textContent.includes('Pause'),
          ),
          remaining: (document.body.textContent.match(/(\d+:\d\d)\s*remaining/) ?? [])[0] ?? 'none',
        }))
        console.log('AFTER', JSON.stringify(s))
        check(s.pause, 'the run control never switched to Pause')
        check(s.remaining !== 'none', 'no countdown on screen')
      },
    },
  ],
}
