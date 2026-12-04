/**
 * The print route on paper and on screen (DEF-2, PRINT-1, DSG-9501.5).
 *
 * Three facts that only a real browser can answer:
 *
 * 1. A list item is never cut by a sheet break. The rule used to be written as `.lh-pb--items li`
 *    while the renderer draws a div per block, so it matched nothing; a list item long enough to be
 *    breakable was split across two sheets. The check reads the computed style of the block element
 *    the renderer emits, which is the element the rule has to land on.
 * 2. A list marker sits at the inline start of the sheet's direction. The block renderer used to
 *    leave it to `list-style-type` on a paragraph, whose side follows the item's own first strong
 *    character: an Arabic item that began with a Latin word put its bullet at the left end, and the
 *    marker is not painted at all for a non-list element in current Chrome. The check measures the
 *    marker's box against the words.
 * 3. The switch row is a screen control that is gone on paper, at phone and desktop width in both
 *    directions and both modes. (The shell's absence itself is a DOM fact, asserted in
 *    `apps/web/tests/dom/print-shell-free.test.tsx` and end to end in `tests/ui/print-shots.spec.ts`.)
 *    Measured with the app's own stylesheet, compiled here through the same
 *    `@tailwindcss/postcss` plugin the app builds with.
 *
 *   node scripts/browser-render.mjs apps/web/tests/browser/print-shell-free.mjs
 */
import { readFileSync } from 'node:fs'
import path from 'node:path'
import postcss from 'postcss'
import tailwind from '@tailwindcss/postcss'

/** The app's stylesheet, built the way the app builds it, so `print:hidden` means what it means. */
const APP_CSS = await postcss([tailwind()])
  .process(readFileSync('apps/web/app/globals.css', 'utf8'), { from: 'apps/web/app/globals.css' })
  .then((result) => result.css)

const LONG_ITEM =
  'بند طويل بما يكفي ليقع فاصل الورقة في وسطه، ويجب أن ينتقل كاملًا إلى الورقة التالية. '.repeat(20)

const arabic = {
  title: 'الفصل الثالث',
  address: 'دراسة / الرياضيات / الفصل الثالث',
  dir: 'rtl',
  pattern: 'صفحة {page} من {total}',
  markdown: ['نصف الواحد يُكتب ١/٢.', '', `- ${LONG_ITEM}`, '- البند الثاني'].join('\n'),
}

const english = {
  title: 'Fractions',
  address: 'Study / Maths / Fractions',
  dir: 'ltr',
  pattern: 'page {page} of {total}',
  markdown: ['One half is written 1/2.', '', '- first item', '- second item'].join('\n'),
}

/** The marker and the words of every list row, in the order they are drawn. */
const readListRows = (page) =>
  page.evaluate(() => {
    // Both renderers put the row inside a block element: the markdown sheet draws a div of two
    // spans, the block renderer a paragraph of marker and words. Two children is the row.
    const rows = Array.from(document.querySelectorAll('.lh-pb, [data-print-block]')).filter(
      (block) => block.firstElementChild?.children.length === 2,
    )
    return rows.map((block) => {
      const row = block.firstElementChild
      const [marker, words] = Array.from(row.children)
      const box = (element) => {
        const rect = element.getBoundingClientRect()
        return { left: Math.round(rect.left), right: Math.round(rect.right) }
      }
      return {
        direction: getComputedStyle(row).direction,
        marker: { ...box(marker), text: marker.textContent },
        words: { ...box(words), text: words.textContent?.slice(0, 10) },
        breakInside: getComputedStyle(block).breakInside,
        classes: block.className,
      }
    })
  })

export default {
  entry: 'apps/web/tests/browser/entries/print-shell-free.tsx',
  viewport: { width: 900, height: 1200 },
  steps: [
    {
      name: 'a long list item moves to the next sheet whole instead of being cut',
      run: async ({ page, check }) => {
        await page.evaluate((fixture) => window.renderSheet(fixture), arabic)
        await page.waitForSelector('[data-testid="print-sheet"]')
        await page.emulateMedia({ media: 'print' })
        const rows = await readListRows(page)

        check(rows.length === 2, `two list rows, got ${rows.length}`)
        // The long item is breakable by line count, so the item rule is the only one holding it.
        const long = rows.find((row) => row.classes.includes('lh-pb--flow'))
        check(long !== undefined, 'the long item is planned as a breakable block')
        check(
          long?.classes.includes('lh-pb--items') === true,
          `the long item carries the item class: ${long?.classes}`,
        )
        check(
          long?.breakInside === 'avoid',
          `a long list item's break-inside is ${long?.breakInside}, and it must never be cut`,
        )
      },
    },
    {
      name: 'an Arabic list marker sits at the right end, and the numbers count',
      run: async ({ page, check, outDir }) => {
        await page.evaluate(() =>
          window.renderBlocks({
            dir: 'rtl',
            rows: [
              { type: 'bulleted_list_item', text: 'البند الأول' },
              { type: 'bulleted_list_item', text: 'PDF export' },
              { type: 'numbered_list_item', text: 'أول خطوة' },
              { type: 'numbered_list_item', text: 'ثاني خطوة' },
            ],
          }),
        )
        await page.waitForSelector('[data-testid="print-sheet"]')
        await page.addStyleTag({ content: APP_CSS })
        await page.emulateMedia({ media: 'print' })
        const rows = await readListRows(page)

        check(rows.length === 4, `four list rows, got ${rows.length}`)
        for (const row of rows) {
          check(
            row.marker.right > row.words.right,
            `"${row.marker.text}" must sit right of "${row.words.text}" in an Arabic sheet ` +
              `(marker ${row.marker.left}-${row.marker.right}, words ${row.words.left}-${row.words.right})`,
          )
        }
        // The Latin-first item keeps its bullet on the same side as the Arabic ones: the sheet
        // decides the marker's side, not the item's first strong character.
        check(
          rows[1]?.marker.text === '\u2022',
          `the Latin item's marker is ${rows[1]?.marker.text}`,
        )
        check(rows[2]?.marker.text === '1.', `first numbered marker is ${rows[2]?.marker.text}`)
        check(rows[3]?.marker.text === '2.', `second numbered marker is ${rows[3]?.marker.text}`)

        await page.screenshot({ path: path.join(outDir, 'arabic-list-markers.png') })
      },
    },
    {
      name: 'an English list marker sits at the left end',
      run: async ({ page, check, outDir }) => {
        await page.evaluate(() =>
          window.renderBlocks({
            dir: 'ltr',
            rows: [
              { type: 'bulleted_list_item', text: 'first item' },
              { type: 'numbered_list_item', text: 'second item' },
            ],
          }),
        )
        await page.waitForSelector('[data-testid="print-sheet"]')
        await page.addStyleTag({ content: APP_CSS })
        await page.emulateMedia({ media: 'print' })
        const rows = await readListRows(page)

        check(rows.length === 2, `two list rows, got ${rows.length}`)
        for (const row of rows) {
          check(
            row.marker.right <= row.words.left,
            `"${row.marker.text}" must sit left of "${row.words.text}" in an English sheet`,
          )
        }
        await page.screenshot({ path: path.join(outDir, 'english-list-markers.png') })
      },
    },
    {
      name: 'the sheet draws alone, and the switch is a screen control at 360 and 1280',
      run: async ({ page, check, outDir }) => {
        const looks = [
          { theme: 'light', dir: 'ltr', width: 360 },
          { theme: 'dark', dir: 'ltr', width: 1280 },
          { theme: 'light', dir: 'rtl', width: 360 },
          { theme: 'dark', dir: 'rtl', width: 1280 },
        ]
        let styled = false
        for (const look of looks) {
          const fixture = look.dir === 'rtl' ? arabic : english
          await page.setViewportSize({ width: look.width, height: 900 })
          await page.evaluate((f) => window.renderSheet(f), fixture)
          await page.waitForSelector('[data-testid="print-sheet"]')
          if (!styled) {
            await page.addStyleTag({ content: APP_CSS })
            styled = true
          }
          await page.evaluate((l) => {
            document.documentElement.classList.toggle('dark', l.theme === 'dark')
            document.documentElement.style.colorScheme = l.theme
            document.documentElement.dir = l.dir
          }, look)
          await page.emulateMedia({ media: 'screen' })
          const name = `print-${look.theme}-${look.dir}-${look.width}`

          const screen = await page.evaluate(() => {
            const sheet = document.querySelector('[data-testid="print-sheet"]')
            const row = document.querySelector('[data-testid="print-sheet-switch"]')
            const overflow = document.documentElement.scrollWidth > window.innerWidth + 1
            return {
              sheet: sheet !== null,
              switchDisplay: row ? getComputedStyle(row).display : null,
              overflow,
            }
          })
          check(screen.sheet, `${name}: the sheet is on the page`)
          check(
            screen.switchDisplay !== 'none',
            `${name}: the switch is a screen control, got display ${screen.switchDisplay}`,
          )
          check(!screen.overflow, `${name}: the page does not scroll sideways at ${look.width}`)

          await page.screenshot({
            path: path.join(outDir, `${name}-screen.png`),
            fullPage: true,
          })

          await page.emulateMedia({ media: 'print' })
          const onPaper = await page.evaluate(() => {
            const row = document.querySelector('[data-testid="print-sheet-switch"]')
            return row ? getComputedStyle(row).display : null
          })
          check(onPaper === 'none', `${name}: the switch prints nothing, got display ${onPaper}`)
          await page.screenshot({ path: path.join(outDir, `${name}-print.png`), fullPage: true })
        }
      },
    },
  ],
}
