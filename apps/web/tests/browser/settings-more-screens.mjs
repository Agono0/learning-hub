import { readFileSync } from 'node:fs'
import postcss from 'postcss'
import tailwind from '@tailwindcss/postcss'

/** The app's stylesheet, compiled the way the app compiles it, so a class here means what it means. */
const APP_CSS = await postcss([tailwind()])
  .process(readFileSync('apps/web/app/globals.css', 'utf8'), { from: 'apps/web/app/globals.css' })
  .then((result) => result.css)

export default {
  entry: 'apps/web/tests/browser/entries/settings-more-screens.tsx',
  viewport: { width: 1000, height: 620 },
  steps: [
    {
      name: 'eight cards, each a link to the route it names',
      run: async ({ page, check }) => {
        await page.addStyleTag({ content: APP_CSS })
        await page.waitForSelector('[data-testid="settings-more-screens"] li')
        const links = await page.$$eval('[data-testid="settings-more-screens"] a', (as) =>
          as.map((a) => ({ href: a.getAttribute('href'), text: (a.textContent ?? '').trim() })),
        )
        check(links.length === 8, `card count ${links.length}`)
        const expected = [
          '/settings/about',
          '/settings/accessibility',
          '/settings/billing',
          '/settings/embeds',
          '/settings/performance',
          '/settings/platform-intake',
          '/settings/privacy',
          '/settings/storage',
        ]
        check(
          links.map((l) => l.href).join(',') === expected.join(','),
          `hrefs ${links.map((l) => l.href).join(',')}`,
        )
        check(
          links.every((l) => l.text.length > 0 && !l.text.startsWith('route.title.')),
          `untranslated label: ${links.map((l) => l.text).join(' | ')}`,
        )
        check(
          links.some((l) => l.text === 'Storage') &&
            links.some((l) => l.text === 'Accessibility settings'),
          `labels read: ${links.map((l) => l.text).join(' | ')}`,
        )
      },
    },
    {
      name: 'a narrow screen stacks the cards in one column',
      run: async ({ page, check }) => {
        await page.setViewportSize({ width: 360, height: 800 })
        const columns = await page.$eval('[data-testid="settings-more-screens"]', (ul) => {
          const style = getComputedStyle(ul)
          return style.gridTemplateColumns.split(' ').filter(Boolean).length
        })
        check(columns === 1, `columns at 360px: ${columns}`)
        const overflow = await page.$eval('[data-testid="settings-more-screens"]', (ul) => ul.scrollWidth - ul.clientWidth)
        check(overflow <= 1, `horizontal overflow ${overflow}px`)
      },
    },
  ],
}
