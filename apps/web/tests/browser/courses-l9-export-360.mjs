/**
 * One frame: the learner export panel in Egyptian Arabic at 360, for scripts/browser-render.mjs.
 *
 * Run: node scripts/browser-render.mjs apps/web/tests/browser/courses-l9-export-360.mjs
 *
 * The lane's register conversion changed `l9.exp.run` from 11 to 18 characters ("Create my export"
 * to "اعمل التصدير بتاعي"). A short label in a narrow control is exactly where a wider string wraps
 * to two lines or clips, and reading that off a screenshot by eye has already been wrong twice in
 * this lane. So the step measures the button instead: its box, its computed line height, and the
 * number of distinct line tops in the rendered text. One line means it fits; two means it wrapped.
 */
const EXPECTED = 'اعمل التصدير بتاعي'

export default {
  entry: 'apps/web/tests/browser/entries/courses-l9-export.tsx',
  css: ['.artifacts/app.css'],
  viewport: { width: 360, height: 900 },
  steps: [
    {
      name: 'export panel arabic 360',
      run: async ({ page, check, outDir }) => {
        await page.setViewportSize({ width: 360, height: 900 })
        await page.goto(`${page.url().split('?')[0]}?locale=ar`, { waitUntil: 'load' })
        await page.waitForFunction(
          () => {
            const f = window.__frameCatalog
            return Boolean(f) && f.catalog !== 'pending'
          },
          null,
          { timeout: 15_000 },
        )
        // The panel paints its buttons only after the info request resolves, so wait for the label.
        await page.waitForFunction((want) => document.body.innerText.includes(want), EXPECTED, {
          timeout: 15_000,
        })

        const m = await page.evaluate((want) => {
          const panel = document.querySelector('[data-testid="learner-export"]')
          const buttons = Array.from(document.querySelectorAll('button'))
          const btn = buttons.find((b) => (b.textContent ?? '').trim() === want)
          const frame = window.__frameCatalog
          if (!btn) {
            return {
              found: false,
              frame,
              seen: buttons.map((b) => (b.textContent ?? '').trim()),
            }
          }
          const cs = getComputedStyle(btn)
          const range = document.createRange()
          range.selectNodeContents(btn)
          const rects = Array.from(range.getClientRects())
          const tops = Array.from(new Set(rects.map((r) => Math.round(r.top))))
          const box = btn.getBoundingClientRect()
          const round = (n) => Math.round(n * 100) / 100
          return {
            found: true,
            frame,
            text: (btn.textContent ?? '').trim(),
            chars: (btn.textContent ?? '').trim().length,
            width: round(box.width),
            height: round(box.height),
            lines: tops.length,
            lineTops: tops,
            rects: rects.map((r) => ({ w: Math.round(r.width), h: Math.round(r.height) })),
            fontSize: cs.fontSize,
            lineHeight: cs.lineHeight,
            paddingBlock: `${cs.paddingTop} ${cs.paddingBottom}`,
            whiteSpace: cs.whiteSpace,
            direction: cs.direction,
            clipsX: btn.scrollWidth > btn.clientWidth + 1,
            clipsY: btn.scrollHeight > btn.clientHeight + 1,
            panelWidth: panel ? Math.round(panel.getBoundingClientRect().width) : null,
            rawKeys: (document.body.innerText.match(/l9\.[a-zA-Z]+\.[a-zA-Z.]+/g) || []).slice(
              0,
              5,
            ),
          }
        }, EXPECTED)

        console.log(`[export 360] ${JSON.stringify(m)}`)

        check(m.frame?.locale === 'ar', `frame locale is ${m.frame?.locale}, not ar`)
        check(m.frame?.catalog === 'ready', `catalog state is ${m.frame?.catalog}`)
        check(m.found === true, `the export button is not on screen: ${JSON.stringify(m.seen)}`)
        if (m.found) {
          check(m.lines === 1, `the button label renders on ${m.lines} lines, not 1`)
          check(!m.clipsX && !m.clipsY, 'the button clips its label')
          check(m.height > 0 && m.width > 0, 'the button has no box')
        }
        check((m.rawKeys ?? []).length === 0, `raw keys on screen: ${(m.rawKeys ?? []).join(', ')}`)

        await page.screenshot({ path: `${outDir}/export-ar-360.png` })
      },
    },
  ],
}
