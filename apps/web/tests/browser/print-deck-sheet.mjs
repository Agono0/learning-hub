/**
 * A deck's sheet, printed in real Chromium (PRINT-1, PRK-001, PLAT-250/253).
 *
 * Reads the printed deck rather than the screen: fixed-height pages, a card row that never splits
 * across two sheets, a page number at the foot of every page, and duplex printing every front before
 * the first back. Both layouts print, and each one writes its PDF beside the screenshot.
 *
 *   node scripts/browser-render.mjs apps/web/tests/browser/print-deck-sheet.mjs
 */
import path from 'node:path'

const readDeck = (page) =>
  page.evaluate(() => {
    const pages = Array.from(document.querySelectorAll('.lh-sheet-page'))
    const style = (element) => getComputedStyle(element)
    return {
      pages: pages.length,
      heights: pages.map((element) => Math.round(element.getBoundingClientRect().height)),
      breaks: pages.map((element) => style(element).breakAfter),
      sides: pages.map((element) => element.getAttribute('data-side')),
      rows: document.querySelectorAll('.lh-sheet-row').length,
      rowBreaks: Array.from(document.querySelectorAll('.lh-sheet-row')).map(
        (row) => style(row).breakInside,
      ),
      footers: pages.map((element) => element.querySelector('.lh-sheet-foot')?.textContent ?? ''),
      sideLines: pages.map(
        (element) => element.querySelector('.lh-sheet-head-side')?.textContent ?? '',
      ),
      css: Array.from(document.querySelectorAll('style'))
        .map((sheet) => sheet.textContent ?? '')
        .join('\n'),
    }
  })

const countPdfPages = (pdf) => (pdf.toString('latin1').match(/\/Type\s*\/Page[^s]/g) ?? []).length

export default {
  entry: 'apps/web/tests/browser/entries/print-deck-sheet.tsx',
  viewport: { width: 1000, height: 900 },
  steps: [
    {
      name: 'paired layout: fixed-height pages, whole rows, a number at the foot of each',
      run: async ({ page, check, outDir }) => {
        // 24 cards on a 30mm row fill more than one sheet of A4, so the stack has a second page.
        await page.evaluate(() => window.renderDeck({ count: 24, layout: 'pairs' }))
        await page.waitForSelector('.lh-sheet-page')
        await page.emulateMedia({ media: 'print' })
        const deck = await readDeck(page)

        check(deck.pages >= 2, `more than one sheet, got ${deck.pages}`)
        // Fixed-height sheets: every page is the same box, and the paper breaks after each one.
        check(new Set(deck.heights).size === 1, `page heights ${deck.heights.join(',')}`)
        check(
          deck.breaks.slice(0, -1).every((value) => value === 'page'),
          `breaks ${deck.breaks.join(',')}`,
        )
        check(
          deck.rowBreaks.every((value) => value === 'avoid'),
          `a card row splits: ${[...new Set(deck.rowBreaks)].join(',')}`,
        )
        check(deck.rows > 0, `rows ${deck.rows}`)
        // The page number is the sheet's own footer line, and it counts the whole stack.
        check(/^page 1 of \d+$/.test(deck.footers[0] ?? ''), `footer "${deck.footers[0]}"`)
        check(
          deck.footers.at(-1) === `page ${deck.pages} of ${deck.pages}`,
          `last footer "${deck.footers.at(-1)}"`,
        )
        check(deck.css.includes('break-after: page'), 'the stylesheet breaks after each sheet')
        check(deck.css.includes('break-inside: avoid'), 'the stylesheet keeps a row whole')

        const pdf = await page.pdf({
          path: path.join(outDir, 'deck-pairs.pdf'),
          format: 'A4',
          printBackground: true,
          preferCSSPageSize: true,
        })
        check(countPdfPages(pdf) === deck.pages, `PDF pages ${countPdfPages(pdf)} vs ${deck.pages}`)
      },
    },
    {
      name: 'duplex: every front, then every back, in the same order',
      run: async ({ page, check, outDir }) => {
        await page.evaluate(() => window.renderDeck({ count: 24, layout: 'duplex' }))
        await page.waitForSelector('.lh-sheet-page')
        await page.emulateMedia({ media: 'print' })
        const deck = await readDeck(page)

        const firstBack = deck.sides.indexOf('back')
        check(firstBack > 0, `sides ${deck.sides.join(',')}`)
        check(
          deck.sides.slice(0, firstBack).every((side) => side === 'front'),
          `a back printed before the fronts ended: ${deck.sides.join(',')}`,
        )
        check(
          deck.sides.slice(firstBack).every((side) => side === 'back'),
          `a front printed after the backs began: ${deck.sides.join(',')}`,
        )
        // The footer carries the physical page number, which runs through the whole stack; the side
        // line above it names which half of the duplex pair this sheet is and counts that half.
        check(
          deck.footers.every((footer, index) => footer === `page ${index + 1} of ${deck.pages}`),
          `footers ${deck.footers.join(' | ')}`,
        )
        check(
          deck.sideLines[0]?.startsWith('fronts · page 1 of'),
          `first front side line "${deck.sideLines[0]}"`,
        )
        check(
          deck.sideLines[firstBack]?.startsWith('backs · page 1 of'),
          `first back side line "${deck.sideLines[firstBack]}"`,
        )

        await page.pdf({
          path: path.join(outDir, 'deck-duplex.pdf'),
          format: 'A4',
          printBackground: true,
          preferCSSPageSize: true,
        })
      },
    },
  ],
}
