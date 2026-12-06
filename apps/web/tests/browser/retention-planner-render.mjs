/**
 * Render proof for /retention-planner: the page component with the app's real compiled stylesheet,
 * at 360 and 1280, light and dark, with a planner result computed by the real planner.
 *
 * What it proves: layout, overflow, contrast and whether controls look alive under real styles.
 * What it does not: whether the live route shows a real learner's numbers. The cards here are
 * synthetic and the transport is answered locally.
 *
 * Run: BROWSER_RENDER_CHROME=/usr/bin/google-chrome node scripts/browser-render.mjs \
 *        apps/web/tests/browser/retention-planner-render.mjs
 */

const LOOKS = [
  { name: 'light-1280', theme: 'light', width: 1280 },
  { name: 'dark-1280', theme: 'dark', width: 1280 },
  { name: 'light-360', theme: 'light', width: 360 },
  { name: 'dark-360', theme: 'dark', width: 360 },
]

export default {
  entry: 'apps/web/tests/browser/entries/retention-planner-page.tsx',
  css: ['.artifacts/render-css/globals.css'],
  // `@/lib/...` reaches @learning-hub/db through a barrel; the entry never calls into it.
  external: ['better-sqlite3'],
  viewport: { width: 1280, height: 900 },
  steps: LOOKS.map((look) => ({
    name: `retention planner, ${look.name}`,
    run: async ({ page, check }) => {
      await page.setViewportSize({ width: look.width, height: 900 })
      await page.evaluate((theme) => {
        document.documentElement.classList.toggle('dark', theme === 'dark')
        document.documentElement.style.colorScheme = theme
      }, look.theme)

      const button = page.getByRole('button', { name: 'Model my cards' })
      check((await button.count()) === 1, 'the Model my cards button is not on the page')
      await button.click()
      // Park the pointer: `.btn` changes fill on hover, and a shot taken with the cursor still on
      // the CTA is a hover frame, not the button a reader sees at rest.
      await page.mouse.move(0, 0)
      await page.waitForTimeout(700)

      const result = page.locator('[data-testid="rp-result"]')
      check((await result.count()) === 1, 'rp-result did not render after the run')
      const text = (await result.innerText().catch(() => '')) || ''
      check(/min/.test(text), `the result panel reads no minutes: ${text.slice(0, 120)}`)

      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth,
      )
      check(overflow <= 1, `the page scrolls ${overflow}px sideways at ${look.width}`)

      // The Apply panel reads "Global retention now: 90%". JSX drops a whitespace-only line between
      // an expression and an element, so the label and the value used to run together.
      const nowLine = await page.evaluate(() => {
        const p = [...document.querySelectorAll('p')].find((el) =>
          /retention now/i.test(el.textContent || ''),
        )
        return p ? p.textContent : null
      })
      check(nowLine !== null, 'the global-retention line is not on the page')
      if (nowLine) {
        check(/now:\s/.test(nowLine), `the label runs into its value: ${JSON.stringify(nowLine)}`)
      }

      const curve = page.locator('[data-testid="retention-curve"]')
      check((await curve.count()) === 1, 'the retention curve did not render')

      // The cost table asks for a 28rem floor (`min-w-[28rem]`) inside an `overflow-x-auto` wrapper.
      // `.panel table { min-width: 100% }` was unlayered, which beats every layered Tailwind utility,
      // so the floor was silently dropped: at 360 the wrapper never scrolled and every cell broke
      // after its number. Both halves are asserted, because either one alone can regress.
      const costTable = await page.evaluate(() => {
        const table = [...document.querySelectorAll('table')].find((t) =>
          /Retention/.test(t.textContent || ''),
        )
        if (!table) return null
        const wrap = table.parentElement
        return {
          minWidth: getComputedStyle(table).minWidth,
          tableWidth: Math.round(table.getBoundingClientRect().width),
          wrapWidth: Math.round(wrap.getBoundingClientRect().width),
          wrapScrolls: wrap.scrollWidth > wrap.clientWidth + 1,
          overflowX: getComputedStyle(wrap).overflowX,
        }
      })
      check(costTable !== null, 'the cost table is not on the page')
      if (costTable) {
        check(
          costTable.minWidth === '448px',
          `the cost table's floor is ${costTable.minWidth}, not the 448px it asks for`,
        )
        check(costTable.overflowX === 'auto', `the table wrapper does not scroll: ${costTable.overflowX}`)
        if (look.width < 500) {
          check(
            costTable.tableWidth > costTable.wrapWidth,
            'the cost table fits its wrapper on a phone, so the 28rem floor was lost',
          )
          check(
            costTable.wrapScrolls,
            'the cost table is wider than its wrapper and the wrapper does not scroll',
          )
        }
      }

      // The CTA's label against its own fill, at rest and while hovered. `.btn` used to lighten to
      // `--ac-mid` on hover, which dropped the white label to 3.28:1 in atelier - below AA on the
      // one control whose job is to be read and pressed. It now darkens toward black instead.
      // Both states are asserted, and the fills must differ, so a future "fix" cannot satisfy the
      // contrast check by making hover identical to rest. Ratios come from the rendered colours, so
      // a palette change is covered without editing literals.
      const measureCta = () =>
        page.evaluate(() => {
          const ctx = document.createElement('canvas').getContext('2d')
          ctx.canvas.width = 1
          ctx.canvas.height = 1
          const toRgb = (c) => {
            ctx.clearRect(0, 0, 1, 1)
            ctx.fillStyle = c
            ctx.fillRect(0, 0, 1, 1)
            const d = ctx.getImageData(0, 0, 1, 1).data
            return [d[0], d[1], d[2]]
          }
          const lum = ([r, g, b]) => {
            const f = (v) => {
              v /= 255
              return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)
            }
            return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b)
          }
          const button = [...document.querySelectorAll('button')].find((b) =>
            /Model my cards/.test(b.textContent),
          )
          const cs = getComputedStyle(button)
          const fg = toRgb(cs.color)
          const bg = toRgb(cs.backgroundColor)
          const a = lum(fg)
          const b = lum(bg)
          return {
            ratio: Math.round(((Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)) * 100) / 100,
            fill: bg.join(','),
          }
        })

      await page.mouse.move(0, 0)
      await page.waitForTimeout(700)
      const ctaRest = await measureCta()
      check(ctaRest.ratio >= 4.5, `the CTA label is ${ctaRest.ratio}:1 against its resting fill`)

      await button.hover()
      await page.waitForTimeout(700)
      const ctaHover = await measureCta()
      check(ctaHover.ratio >= 4.5, `the CTA label is ${ctaHover.ratio}:1 against its hover fill`)
      check(
        ctaHover.fill !== ctaRest.fill,
        'the CTA hover fill is identical to its resting fill, so the hover state is invisible',
      )
      await page.mouse.move(0, 0)
      await page.waitForTimeout(700)

      const zeroSize = await page.evaluate(() =>
        [...document.querySelectorAll('button')].filter((b) => {
          const r = b.getBoundingClientRect()
          return r.width < 24 || r.height < 24
        }).length,
      )
      check(zeroSize === 0, `${zeroSize} button(s) are smaller than a 24px target`)
    },
  })),
}
