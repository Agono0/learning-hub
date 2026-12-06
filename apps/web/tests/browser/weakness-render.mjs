/**
 * Render proof for /weakness: the page component with the app's real compiled stylesheet, at 360 and
 * 1280, light and dark, over a fixture of three confusion pairs, four forecasts and two leeches.
 *
 * What it proves: layout, overflow, contrast and whether controls look alive under real styles.
 * What it does not: whether the live route finds these pairs in a real learner's history.
 *
 * Run: BROWSER_RENDER_CHROME=/usr/bin/google-chrome node scripts/browser-render.mjs \
 *        apps/web/tests/browser/weakness-render.mjs
 */

const LOOKS = [
  { name: 'light-1280', theme: 'light', width: 1280 },
  { name: 'dark-1280', theme: 'dark', width: 1280 },
  { name: 'light-360', theme: 'light', width: 360 },
  { name: 'dark-360', theme: 'dark', width: 360 },
]

/** Scrolls the whole page so scroll-triggered reveals have fired before the shot. */
async function revealAll(page) {
  await page.evaluate(async () => {
    const step = Math.round(window.innerHeight * 0.8)
    for (let y = 0; y < document.body.scrollHeight; y += step) {
      window.scrollTo(0, y)
      await new Promise((resolve) => setTimeout(resolve, 120))
    }
    window.scrollTo(0, 0)
    await new Promise((resolve) => setTimeout(resolve, 250))
  })
}

export default {
  entry: 'apps/web/tests/browser/entries/weakness-page.tsx',
  css: ['.artifacts/render-css/globals.css'],
  // `@/lib/...` reaches @learning-hub/db through a barrel; the entry never calls into it.
  external: ['better-sqlite3'],
  viewport: { width: 1280, height: 900 },
  steps: LOOKS.flatMap((look) => [
    {
      name: `weakness, pairs, ${look.name}`,
      run: async ({ page, check }) => {
        await page.setViewportSize({ width: look.width, height: 900 })
        await page.evaluate((theme) => {
          document.documentElement.classList.toggle('dark', theme === 'dark')
          document.documentElement.style.colorScheme = theme
        }, look.theme)
        // The page paints a skeleton until its two GETs resolve. The steps share one page, so
        // each one selects its own tab rather than assuming the previous step left it there.
        await page.getByRole('tab').first().waitFor({ state: 'visible', timeout: 15000 })
        await page.getByRole('tab', { name: /pairs/i }).click()
        await page.waitForTimeout(200)

        const heading = page.getByRole('heading', { level: 1 })
        check((await heading.count()) >= 1, 'the page has no h1')

        const pairs = page.getByText('What does a confidence interval describe?')
        check((await pairs.count()) >= 1, 'the first confusion pair is not on the page')

        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth - window.innerWidth,
        )
        check(overflow <= 1, `the page scrolls ${overflow}px sideways at ${look.width}`)

        await revealAll(page)

        const tiny = await page.evaluate(() =>
          [...document.querySelectorAll('button')].filter((b) => {
            const r = b.getBoundingClientRect()
            return r.width > 0 && (r.height < 24 || r.width < 24)
          }).length,
        )
        check(tiny === 0, `${tiny} button(s) are smaller than a 24px target`)
      },
    },
    {
      name: `weakness, forecast tab, ${look.name}`,
      run: async ({ page, check }) => {
        await page.setViewportSize({ width: look.width, height: 900 })
        await page.evaluate((theme) => {
          document.documentElement.classList.toggle('dark', theme === 'dark')
          document.documentElement.style.colorScheme = theme
        }, look.theme)
        await page.getByRole('tab').first().waitFor({ state: 'visible', timeout: 15000 })
        const tab = page.getByRole('tab', { name: /forecast/i })
        check((await tab.count()) === 1, 'the forecast tab is missing')
        await tab.click()
        await page.waitForTimeout(400)
        const deck = page.getByText('Statistical inference')
        check((await deck.count()) >= 1, 'no forecast panel rendered')
        await revealAll(page)
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth - window.innerWidth,
        )
        check(overflow <= 1, `the forecast tab scrolls ${overflow}px sideways at ${look.width}`)
      },
    },
    {
      name: `weakness, leeches tab, ${look.name}`,
      run: async ({ page, check }) => {
        await page.setViewportSize({ width: look.width, height: 900 })
        await page.evaluate((theme) => {
          document.documentElement.classList.toggle('dark', theme === 'dark')
          document.documentElement.style.colorScheme = theme
        }, look.theme)
        await page.getByRole('tab').first().waitFor({ state: 'visible', timeout: 15000 })
        const tab = page.getByRole('tab', { name: /leech/i })
        check((await tab.count()) === 1, 'the leeches tab is missing')
        await tab.click()
        await page.waitForTimeout(400)
        const button = page.getByRole('button', { name: /apply split/i })
        check((await button.count()) >= 1, 'the split button did not render')
        await revealAll(page)
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth - window.innerWidth,
        )
        check(overflow <= 1, `the leeches tab scrolls ${overflow}px sideways at ${look.width}`)
      },
    },
    {
      // The strip is wider than a phone. At 360 the third tab used to sit past the edge with nothing
      // saying so, so a reader saw two tabs and a clipped letter. What is asserted here is the pair
      // that makes it reachable: the edge is faded, and there is a button that scrolls the strip and
      // lands the last tab fully inside it. At 1280 the tabs fit, so no affordance may be drawn.
      name: `weakness, tab strip, ${look.name}`,
      run: async ({ page, check }) => {
        await page.setViewportSize({ width: look.width, height: 900 })
        await page.evaluate((theme) => {
          document.documentElement.classList.toggle('dark', theme === 'dark')
          document.documentElement.style.colorScheme = theme
        }, look.theme)
        await page.getByRole('tab').first().waitFor({ state: 'visible', timeout: 15000 })
        // Earlier steps select the far tabs, and selecting a tab scrolls it into view, so the strip
        // is wherever the last step left it. Start from the leading edge, which is what a reader
        // arriving on the page sees.
        await page.evaluate(() => {
          document.querySelector('[role="tablist"]').scrollLeft = 0
        })
        await page.waitForTimeout(600)

        const strip = await page.evaluate(() => {
          const list = document.querySelector('[role="tablist"]')
          return {
            scrollWidth: list.scrollWidth,
            clientWidth: list.clientWidth,
            mask: getComputedStyle(list).maskImage,
            scrollLeft: list.scrollLeft,
          }
        })
        const endButton = page.getByRole('button', { name: 'Scroll tabs to the end' })

        if (strip.scrollWidth > strip.clientWidth + 1) {
          check(
            (await endButton.count()) === 1,
            'the tab strip scrolls but offers no way to reach the tabs past the edge',
          )
          check(
            Boolean(strip.mask) && strip.mask !== 'none',
            'the tab strip scrolls but its hidden edge is not faded',
          )
          await endButton.click()
          await page.waitForTimeout(900)
          const after = await page.evaluate(() => {
            const list = document.querySelector('[role="tablist"]')
            const last = [...list.querySelectorAll('[role="tab"]')].pop().getBoundingClientRect()
            return {
              scrollLeft: Math.round(list.scrollLeft),
              lastRight: Math.round(last.right),
              listRight: Math.round(list.getBoundingClientRect().right),
            }
          })
          check(after.scrollLeft > strip.scrollLeft, 'the scroll affordance did not move the strip')
          check(
            after.lastRight <= after.listRight + 1,
            `the last tab is still cut off (${after.lastRight} past ${after.listRight}) after scrolling`,
          )
        } else {
          check(
            (await endButton.count()) === 0,
            'the tabs fit their strip, but a scroll affordance is still drawn',
          )
        }
      },
    },
  ]),
}
