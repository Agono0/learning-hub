/**
 * A page's sheet, printed in real Chromium (PRINT-1, DSG-9500 to DSG-9501).
 *
 * Reads the printed sheet rather than the screen: the name once at the top of the first sheet, one
 * column, a short block kept whole, a heading that travels with the block under it, a long block the
 * break may fall inside, a surface edge that closes at the break, and the sheet's own footer carrying
 * the address and the page counters. Every check is a computed style or a measured box, so a class
 * that stopped reaching the stylesheet fails here rather than on someone's printer.
 *
 *   node scripts/browser-render.mjs apps/web/tests/browser/print-page-sheet.mjs
 *
 * Each step also writes `<step>.pdf` beside its screenshot, which is the artefact to look at.
 */
import path from 'node:path'

const LONG_EN = Array.from({ length: 14 }, (_, i) =>
  `Line ${i + 1} of a block long enough that a sheet break may fall inside it. `.repeat(2),
).join('\n')
const LONG_AR = Array.from({ length: 14 }, (_, i) =>
  `سطر ${i + 1} من فقرة طويلة بما يكفي ليقع فاصل الورقة في وسطها. `.repeat(2),
).join('\n')

const english = {
  title: 'Fractions',
  address: 'Study / Maths / Fractions',
  dir: 'ltr',
  pattern: 'page {page} of {total}',
  markdown: [
    'One half is written 1/2, and it is the same as two quarters.',
    '',
    '## Comparing fractions',
    '',
    LONG_EN,
    '',
    '- first item',
    '- second item',
    '',
    '> A quoted line, which paper draws as a hairline edge.',
  ].join('\n'),
}

const LONG_DOCUMENT = Array.from(
  { length: 3 },
  (_, section) =>
    `## Part ${section + 1}\n\n` +
    Array.from({ length: 4 }, () => LONG_EN.split('\n').slice(0, 3).join('\n')).join('\n\n'),
).join('\n\n')

const arabic = {
  title: 'الفصل الثالث',
  address: 'دراسة / الرياضيات / الفصل الثالث',
  dir: 'rtl',
  pattern: 'صفحة {page} من {total}',
  markdown: [
    'نصف الواحد يُكتب ١/٢، وهو نفسه ربعان.',
    '',
    '## مقارنة الكسور',
    '',
    LONG_AR,
    '',
    '- البند الأول',
    '- البند الثاني',
  ].join('\n'),
}

/** What the printed sheet says, read from the browser rather than from the source. */
const readSheet = (page) =>
  page.evaluate(() => {
    const article = document.querySelector('[data-testid="print-sheet"]')
    const css = Array.from(document.querySelectorAll('style'))
      .map((style) => style.textContent ?? '')
      .join('\n')
    const box = (element) => {
      const rect = element.getBoundingClientRect()
      return {
        left: Math.round(rect.left),
        right: Math.round(rect.right),
        top: Math.round(rect.top),
      }
    }
    const blocks = Array.from(article?.querySelectorAll('.lh-pb') ?? [])
    const style = (selector) => {
      const element = article?.querySelector(selector)
      return element ? getComputedStyle(element) : null
    }
    return {
      sheets: document.querySelectorAll('[data-testid="print-sheet"]').length,
      direction: article ? getComputedStyle(article).direction : null,
      background: article ? getComputedStyle(article).backgroundColor : null,
      colour: article ? getComputedStyle(article).color : null,
      nameCount: article?.querySelectorAll('[data-page-header-title], .lh-psheet-name').length ?? 0,
      name:
        article?.querySelector('[data-page-header-title], .lh-psheet-name')?.textContent ?? null,
      css,
      keep: style('.lh-pb--keep')?.breakInside ?? null,
      heading: style('.lh-pb--head')?.breakAfter ?? null,
      flow: style('.lh-pb--flow')?.breakInside ?? null,
      surface: style('.lh-pb--surface')?.borderInlineStartStyle ?? null,
      surfaceDecoration: style('.lh-pb--surface')?.boxDecorationBreak ?? null,
      // Every list item is its own block, so the break falls between items and never inside one.
      itemBlocks: article?.querySelectorAll('.lh-pb--items').length ?? 0,
      itemBreak: style('.lh-pb--items')?.breakInside ?? null,
      blocks: blocks.map(box),
      heightPx: article ? Math.round(article.getBoundingClientRect().height) : 0,
    }
  })

export default {
  entry: 'apps/web/tests/browser/entries/print-page-sheet.tsx',
  viewport: { width: 900, height: 1200 },
  steps: [
    {
      name: 'an English page prints as one column with its name, its address and its break rules',
      run: async ({ page, check, outDir }) => {
        await page.evaluate((fixture) => window.renderSheet(fixture), english)
        await page.waitForSelector('[data-testid="print-sheet"]')
        await page.emulateMedia({ media: 'print' })
        const sheet = await readSheet(page)

        check(sheet.sheets === 1, `one sheet, got ${sheet.sheets}`)
        check(sheet.nameCount === 1, `the name must print once, got ${sheet.nameCount}`)
        check((sheet.name ?? '').trim() === english.title, `name printed as "${sheet.name}"`)
        check(sheet.direction === 'ltr', `direction ${sheet.direction}`)
        // Paper has no dark mode (DSG-9500.2): light sheet, dark words.
        check(sheet.background === 'rgb(255, 255, 255)', `sheet background ${sheet.background}`)
        check(sheet.colour === 'rgb(17, 17, 17)', `sheet colour ${sheet.colour}`)
        // DSG-9501: a short block whole, a heading travelling, a long block able to break.
        check(sheet.keep === 'avoid', `a short block's break-inside is ${sheet.keep}`)
        check(sheet.heading === 'avoid', `a heading's break-after is ${sheet.heading}`)
        check(sheet.flow === 'auto', `a long block's break-inside is ${sheet.flow}`)
        check(sheet.surface === 'solid', `a surface's edge is ${sheet.surface}`)
        check(
          sheet.surfaceDecoration === 'clone',
          `a surface edge closes at the break: ${sheet.surfaceDecoration}`,
        )
        check(sheet.itemBlocks > 1, `a list prints one block per item, got ${sheet.itemBlocks}`)
        check(sheet.itemBreak === 'avoid', `a list item's break-inside is ${sheet.itemBreak}`)
        // DSG-9500.6: one column whatever the page's width on screen.
        const lefts = new Set(sheet.blocks.map((block) => block.left))
        const rights = new Set(sheet.blocks.map((block) => block.right))
        check(
          lefts.size === 1 && rights.size === 1,
          `one column, edges ${[...lefts]}/${[...rights]}`,
        )
        // DSG-9500.3: the address and the numbers are the sheet's footer.
        check(sheet.css.includes('@page lhsheet-0'), 'the sheet has its own named page')
        check(sheet.css.includes(english.address), 'the address is in the footer')
        check(sheet.css.includes('counter(page)'), 'the footer counts the page')
        check(sheet.css.includes('counter(pages)'), 'the footer counts the stack')

        await page.pdf({
          path: path.join(outDir, 'page-sheet-en.pdf'),
          format: 'A4',
          printBackground: true,
          preferCSSPageSize: true,
        })
      },
    },
    {
      name: 'a long page keeps its address at the foot of every sheet',
      run: async ({ page, check, outDir }) => {
        await page.evaluate((fixture) => window.renderSheet(fixture), {
          ...english,
          title: 'A long chapter',
          address: 'Study / Maths / A long chapter',
          markdown: LONG_DOCUMENT,
        })
        await page.waitForSelector('[data-testid="print-sheet"]')
        await page.emulateMedia({ media: 'print' })
        const sheet = await readSheet(page)
        check(sheet.nameCount === 1, `the name prints once, got ${sheet.nameCount}`)
        check(sheet.css.includes('@page lhsheet-0'), 'the whole document shares one named page')
        check(sheet.css.includes('counter(pages)'), 'the footer counts the whole document')
        // The sheet count comes from the printed file itself, not from the screen's box model.
        const pdf = await page.pdf({
          path: path.join(outDir, 'page-sheet-long.pdf'),
          format: 'A4',
          printBackground: true,
          preferCSSPageSize: true,
        })
        const sheets = (pdf.toString('latin1').match(/\/Type\s*\/Page[^s]/g) ?? []).length
        check(sheets >= 2, `a long page prints on more than one sheet, got ${sheets}`)
      },
    },
    {
      name: 'an Arabic page prints right to left, with its address in the same direction',
      run: async ({ page, check, outDir }) => {
        await page.evaluate((fixture) => window.renderSheet(fixture), arabic)
        await page.waitForSelector('[data-testid="print-sheet"]')
        await page.emulateMedia({ media: 'print' })
        const sheet = await readSheet(page)

        check(sheet.direction === 'rtl', `direction ${sheet.direction}`)
        check(sheet.nameCount === 1, `the name must print once, got ${sheet.nameCount}`)
        check((sheet.name ?? '').trim() === arabic.title, `name printed as "${sheet.name}"`)
        check(sheet.css.includes('direction: rtl'), 'the footer runs in the page direction')
        check(sheet.css.includes(arabic.address), 'the address is in the footer')
        check(sheet.css.includes('صفحة'), 'the footer wording is the translated one')
        check(sheet.keep === 'avoid', `a short block's break-inside is ${sheet.keep}`)
        check(sheet.heading === 'avoid', `a heading's break-after is ${sheet.heading}`)

        await page.pdf({
          path: path.join(outDir, 'page-sheet-ar.pdf'),
          format: 'A4',
          printBackground: true,
          preferCSSPageSize: true,
        })
      },
    },
  ],
}
