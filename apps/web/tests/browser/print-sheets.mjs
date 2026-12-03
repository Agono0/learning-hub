/**
 * A three-sheet printout in real Chromium, printed to PDF with the app's own compiled CSS.
 * Asserts, from the printed pages: the header line is on sheet 1 only, an unnamed page has none,
 * the footer (when a page holds one) is on the last sheet only. PDFs land beside the screenshots.
 * Set PRINT_SHEETS_CSS to a compiled stylesheet (the app's globals.css run through
 * @tailwindcss/postcss); without it the sheets render unstyled and the break rule does not apply.
 */
import { readFileSync } from 'node:fs'
import path from 'node:path'

const body = (n) =>
  Array.from({ length: 6 }, (_, i) => `Paragraph ${i + 1} of sheet ${n}. `.repeat(8)).join('\n\n')
const pages = (head, footer) => [
  { id: 'a', title: head, markdown: `${body(1)}`, footer, headerDate: head ? '2026-12-03' : null },
  { id: 'b', title: 'Chapter one', markdown: body(2) },
  { id: 'c', title: 'Chapter two', markdown: body(3) },
]

async function printed(page, outDir, name, data, locale) {
  await page.evaluate(([d, l]) => window.renderPrint(d, l), [data, locale])
  await page.waitForSelector('[data-testid="print-sheet"]')
  await page.emulateMedia({ media: 'print' })
  const file = path.join(outDir, `${name}.pdf`)
  await page.pdf({
    path: file,
    format: 'A4',
    margin: { top: '20mm', bottom: '20mm', left: '18mm', right: '18mm' },
    printBackground: true,
  })
  const text = await page.evaluate(() => document.body.innerText)
  return { file, text }
}

export default {
  entry: 'apps/web/tests/browser/entries/print-sheets.tsx',
  viewport: { width: 900, height: 900 },
  steps: [
    {
      name: 'header on sheet one only, footer on the last sheet only, as printed',
      run: async ({ page, check, outDir }) => {
        if (process.env.PRINT_SHEETS_CSS)
          await page.addStyleTag({ content: readFileSync(process.env.PRINT_SHEETS_CSS, 'utf8') })
        const { file } = await printed(
          page,
          outDir,
          'three-sheets-footer',
          pages('Handbook', 'Closing note'),
          'en',
        )
        const sheets = await page.$$eval('[data-testid="print-sheet"]', (as) =>
          as.map((a) => ({
            header: !!a.querySelector('[data-page-header]'),
            footer: !!a.querySelector('[data-page-footer]'),
            breakBefore: getComputedStyle(a).breakBefore,
          })),
        )
        check(sheets.length === 3, `sheets ${sheets.length}`)
        check(
          sheets[0].header && !sheets[1].header && !sheets[2].header,
          'header must be on sheet 1 only',
        )
        check(
          !sheets[0].footer && !sheets[1].footer && sheets[2].footer,
          'footer must be on the last sheet only',
        )
        check(
          sheets[1].breakBefore === 'page' && sheets[2].breakBefore === 'page',
          `sub-pages start a new sheet: ${sheets[1].breakBefore}`,
        )
        console.log('  pdf', file)
      },
    },
    {
      name: 'a footer and header day read back from a stored page print as stored',
      run: async ({ page, check, outDir }) => {
        // PRINT_STORED_PAGE is the JSON page-footer-header-date-api.test.ts writes after saving a page
        // through the real route and reading it back; without it this step has nothing real to print.
        if (!process.env.PRINT_STORED_PAGE)
          return console.log('  skipped: PRINT_STORED_PAGE not set')
        if (process.env.PRINT_SHEETS_CSS)
          await page.addStyleTag({ content: readFileSync(process.env.PRINT_SHEETS_CSS, 'utf8') })
        const stored = JSON.parse(readFileSync(process.env.PRINT_STORED_PAGE, 'utf8'))
        const data = [
          { ...stored, markdown: body(1) },
          { id: 'b', title: 'Chapter one', markdown: body(2) },
          { id: 'c', title: 'Chapter two', markdown: body(3) },
        ]
        const { file, text } = await printed(page, outDir, 'stored-footer', data, 'en')
        check(text.includes(stored.footer), 'the stored footer was not printed')
        check(!!(await page.$('[data-page-header]')), 'header line missing')
        console.log('  pdf', file)
      },
    },
    {
      name: 'unnamed page, no footer: nothing at the top, nothing at the end',
      run: async ({ page, check, outDir }) => {
        const { file, text } = await printed(
          page,
          outDir,
          'unnamed-no-footer',
          pages('', null),
          'en',
        )
        check(!(await page.$('[data-page-header]')), 'unnamed page printed a header')
        check(!(await page.$('[data-page-footer]')), 'empty footer printed')
        check(!text.includes('Untitled'), 'placeholder printed')
        console.log('  pdf', file)
      },
    },
  ],
}
