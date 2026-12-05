/**
 * #1506 in a real browser: an Arabic cell's arrow keys follow the edge the reader sees.
 *
 * The unit test covers `edgeMove`'s decision and the DOM test covers the handler with a stubbed
 * direction, because happy-dom returns `ltr` for every element. This one needs neither stub: the
 * browser resolves `dir="auto"` from the text, so the cell really is right to left.
 */
export default {
  entry: 'apps/web/tests/browser/entries/table-block.tsx',
  viewport: { width: 1000, height: 500 },
  steps: [
    {
      name: 'the Arabic cell and its table are both drawn right to left',
      run: async ({ page, check }) => {
        const facts = await page.evaluate(() => {
          const cell = document.querySelector('#rtl-table input')
          return {
            cell: getComputedStyle(cell).direction,
            table: getComputedStyle(cell.closest('table')).direction,
          }
        })
        check(facts.cell === 'rtl', `the cell resolved to ${facts.cell}, expected rtl`)
        check(facts.table === 'rtl', `the table resolved to ${facts.table}, expected rtl`)
      },
    },
    {
      name: 'ArrowLeft at the end of the text moves to the column drawn on the left',
      run: async ({ page, check }) => {
        await page.evaluate(() => {
          const cell = document.querySelectorAll('#rtl-table input')[0]
          cell.focus()
          cell.setSelectionRange(cell.value.length, cell.value.length)
        })
        await page.keyboard.press('ArrowLeft')
        const index = await page.evaluate(() =>
          [...document.querySelectorAll('#rtl-table input')].indexOf(document.activeElement),
        )
        check(
          index === 1,
          `focus landed on cell ${index}, expected 1 (the next column, drawn left)`,
        )
      },
    },
    {
      name: 'ArrowRight at the end of right-to-left text stays in the text',
      run: async ({ page, check }) => {
        await page.keyboard.press('ArrowRight')
        const index = await page.evaluate(() =>
          [...document.querySelectorAll('#rtl-table input')].indexOf(document.activeElement),
        )
        check(index === 1, `focus moved to cell ${index}, expected to stay on 1`)
      },
    },
  ],
}
