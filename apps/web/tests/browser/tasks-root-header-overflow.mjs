/**
 * The /tasks header must not scroll the page sideways on a phone (#3297).
 *
 * The title, the group-by select, View options, Recently deleted, Archive and the Finish the day
 * link used to share one non-wrapping row, so at 360 the document was 788px wide. They now go
 * through PageHeader's `actions` slot, which wraps below the title.
 *
 * The stylesheet is compiled the way the app compiles it and added to the page: without it every
 * Tailwind class is inert and an overflow assertion passes on the broken page.
 *
 * Run: node scripts/browser-render.mjs apps/web/tests/browser/tasks-root-header-overflow.mjs
 */
import { readFileSync } from 'node:fs'
import postcss from 'postcss'
import tailwind from '@tailwindcss/postcss'

const APP_CSS = await postcss([tailwind()])
  .process(readFileSync('apps/web/app/globals.css', 'utf8'), { from: 'apps/web/app/globals.css' })
  .then((result) => result.css)

const measure = (page) =>
  page.evaluate(() => {
    const width = document.documentElement.clientWidth
    const over = [...document.querySelectorAll('main *')]
      .filter((el) => {
        const r = el.getBoundingClientRect()
        return r.width > 0 && r.right > width + 0.5
      })
      .map((el) => `${el.tagName.toLowerCase()} "${(el.textContent ?? '').trim().slice(0, 24)}"`)
    const finish = [...document.querySelectorAll('a')].find((a) =>
      (a.textContent ?? '').includes('Finish the day'),
    )
    const box = finish?.getBoundingClientRect()
    return {
      scrollWidth: document.documentElement.scrollWidth,
      width,
      over,
      finishInside: Boolean(box && box.width > 0 && box.right <= width + 0.5),
    }
  })

export default {
  entry: 'apps/web/tests/browser/entries/tasks-root-header.tsx',
  viewport: { width: 360, height: 780 },
  external: ['better-sqlite3'],
  steps: [
    {
      name: 'at 360 the header does not scroll the page sideways',
      run: async ({ page, check }) => {
        await page.waitForSelector('h1')
        await page.addStyleTag({ content: APP_CSS })
        await page.setViewportSize({ width: 360, height: 780 })
        const m = await measure(page)
        check(
          m.scrollWidth <= m.width,
          `scrollWidth ${m.scrollWidth} on a ${m.width} viewport (${m.scrollWidth - m.width}px over)`,
        )
        check(m.over.length === 0, `elements end past the viewport: ${m.over.join(', ')}`)
        check(m.finishInside, 'Finish the day has a box inside the viewport')
      },
    },
    {
      name: 'at 1280 there is still no overflow',
      run: async ({ page, check }) => {
        await page.setViewportSize({ width: 1280, height: 800 })
        const m = await measure(page)
        check(m.scrollWidth <= m.width, `scrollWidth ${m.scrollWidth} on ${m.width}`)
        check(m.finishInside, 'Finish the day is visible at 1280')
      },
    },
  ],
}
