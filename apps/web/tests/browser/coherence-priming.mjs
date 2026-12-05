/**
 * Coherence Priming, driven in real Chromium: does the button start a session,
 * does the countdown and the breath phase actually move, does Pause hold it,
 * does the session finish, and does the result reach the page?
 */
const state = async (page) =>
  page.evaluate(() => {
    const text = (sel) => document.querySelector(sel)?.textContent ?? ''
    const all = [...document.querySelectorAll('button')].map((b) => b.textContent.trim())
    const bar = document.querySelector('.h-2.w-full > div')
    return {
      buttons: all,
      remaining: (document.body.textContent.match(/(\d+):(\d\d)\s*remaining/) ?? []).join(''),
      progressWidth: bar ? bar.getAttribute('style') : null,
      phase: text('.text-xl.font-black'),
      completed: document.body.textContent.includes('Pre-Study Resonance Priming Complete!'),
      handedBack: window.__coherence?.completed?.length ?? 0,
      metrics: window.__coherence?.completed?.at(-1) ?? null,
      body: document.body.textContent,
    }
  })

export default {
  entry: 'apps/web/tests/browser/entries/coherence-priming.tsx',
  viewport: { width: 1100, height: 1000 },
  steps: [
    {
      name: 'the priming studio renders its protocol and its numbers',
      run: async ({ page, check }) => {
        await page.goto(page.url() + '?duration=8&silent=1')
        await page.waitForSelector('#root > *')
        const s = await state(page)
        check(
          s.body.includes('Autonomic Resonance & Cardiac Coherence Studio'),
          'the studio header is missing',
        )
        check(s.buttons.includes('Begin Resonance'), 'no Begin Resonance button')
        check(
          s.body.includes('0.1 Hz Baroreflex Resonance'),
          'the 0.1 Hz resonance protocol is missing from the selector',
        )
        check(
          !/NaN|undefined%/.test(s.body),
          'the metrics dock shows NaN/undefined before starting',
        )
      },
    },
    {
      name: 'Begin Resonance starts the session and the countdown moves',
      run: async ({ page, check }) => {
        await page.getByRole('button', { name: 'Begin Resonance' }).click()
        await page.waitForTimeout(300)
        const first = await state(page)
        await page.waitForTimeout(2500)
        const later = await state(page)
        check(
          first.remaining !== later.remaining,
          `the countdown did not move (${later.remaining})`,
        )
        check(first.progressWidth !== later.progressWidth, 'the progress bar did not move')
        check(later.phase !== '', 'the breath phase label is empty')
        check(later.buttons.includes('Pause'), 'the run button did not switch to Pause')
      },
    },
    {
      name: 'Pause holds the countdown',
      run: async ({ page, check }) => {
        await page.getByRole('button', { name: 'Pause' }).click()
        await page.waitForTimeout(200)
        const a = await state(page)
        await page.waitForTimeout(1500)
        const b = await state(page)
        check(
          a.remaining === b.remaining,
          `the countdown kept running while paused (${a.remaining} -> ${b.remaining})`,
        )
        check(
          b.buttons.includes('Begin Resonance') || b.buttons.includes('Repeat Priming'),
          'no resume control after pause',
        )
      },
    },
    {
      name: 'the session finishes and hands its metrics to the page',
      run: async ({ page, check }) => {
        await page.getByRole('button', { name: /Begin Resonance|Repeat Priming/ }).click()
        await page.waitForTimeout(9000)
        const s = await state(page)
        check(s.completed, 'the completion banner never appeared')
        check(s.handedBack === 1, `onCompleteSession fired ${s.handedBack} times`)
        check(
          typeof s.metrics?.coherenceRatio === 'number' &&
            Number.isFinite(s.metrics.coherenceRatio),
          `the handed-back metrics are unusable: ${JSON.stringify(s.metrics)}`,
        )
      },
    },
    {
      name: 'Tap Pulse feeds the heart-rate metrics',
      run: async ({ page, check }) => {
        const before = await state(page)
        // One tap per ~0.8 s: the studio rejects an interval under 350 ms as unphysiological
        // (that floor is the point of the filter, not a bug), so faster taps change nothing.
        const tap = page.getByRole('button', { name: 'Tap Pulse' })
        for (let i = 0; i < 6; i++) {
          await tap.click()
          await page.waitForTimeout(800)
        }
        const after = await state(page)
        check(before.body !== after.body, 'tapping the pulse changed nothing on screen')
      },
    },
  ],
}
