import { describe, expect, it } from 'vitest'
import {
  PRINT_COLUMN_CHARS,
  PRINT_KEEP_WHOLE_LINES,
  blockLines,
  cssString,
  pageSheetAddress,
  pageSheetCss,
  pageSheetDirection,
  pageSheetName,
  pageSheetShowsName,
  sheetFooterContent,
  planPrintBlocks,
} from '../src/pages/print-sheet'

const words = (n: number, size = 6) =>
  Array.from({ length: n }, (_, i) => `w${i}`.padEnd(size, 'x')).join(' ')

describe('lines a block takes on the sheet', () => {
  it('counts a line that fits the measure as one line', () => {
    expect(blockLines('paragraph', 'a'.repeat(PRINT_COLUMN_CHARS))).toBe(1)
  })

  it('counts a line one character past the measure as two', () => {
    expect(blockLines('paragraph', 'a'.repeat(PRINT_COLUMN_CHARS + 1))).toBe(2)
  })

  it('counts the block own line breaks', () => {
    expect(blockLines('paragraph', 'one\ntwo\nthree')).toBe(3)
  })

  it('counts an empty line as a line rather than nothing', () => {
    expect(blockLines('paragraph', '')).toBe(1)
    expect(blockLines('paragraph', 'a\n\nb')).toBe(3)
  })

  it('never rewraps a code block, so forty short lines are forty lines', () => {
    const code = Array.from({ length: 40 }, () => 'x').join('\n')
    expect(blockLines('code', code)).toBe(40)
  })

  it('never rewraps a table, so its rows are its lines', () => {
    const table = ['| a | b |', '| - | - |', '| 1 | 2 |'].join('\n')
    expect(blockLines('table', table)).toBe(3)
  })

  it('falls back to the sheet measure when given a nonsense width', () => {
    expect(blockLines('paragraph', 'a'.repeat(PRINT_COLUMN_CHARS + 1), 0)).toBe(2)
    expect(blockLines('paragraph', 'a'.repeat(PRINT_COLUMN_CHARS + 1), Number.NaN)).toBe(2)
  })
})

describe('what a break may cut (DSG-9501)', () => {
  it('keeps a block of exactly twelve lines whole', () => {
    const md = Array.from({ length: PRINT_KEEP_WHOLE_LINES }, (_, i) => `line ${i}`).join('\n')
    const [block] = planPrintBlocks(md)
    expect(block?.lines).toBe(PRINT_KEEP_WHOLE_LINES)
    expect(block?.keepWhole).toBe(true)
  })

  it('lets a block of thirteen lines break between its lines', () => {
    const md = Array.from({ length: PRINT_KEEP_WHOLE_LINES + 1 }, (_, i) => `line ${i}`).join('\n')
    const [block] = planPrintBlocks(md)
    expect(block?.lines).toBe(PRINT_KEEP_WHOLE_LINES + 1)
    expect(block?.keepWhole).toBe(false)
  })

  it('lets one long line that wraps past twelve lines break', () => {
    const [block] = planPrintBlocks(words(120, 10))
    expect(block?.lines).toBeGreaterThan(PRINT_KEEP_WHOLE_LINES)
    expect(block?.keepWhole).toBe(false)
  })

  it('marks a heading so it travels with the block under it', () => {
    const [heading] = planPrintBlocks('## A heading')
    expect(heading?.heading).toBe(true)
    expect(heading?.keepWhole).toBe(true)
  })

  it('marks a checklist so it breaks between items and not inside one', () => {
    const [task] = planPrintBlocks('- [ ] one\n- [ ] two')
    expect(task?.kind).toBe('task')
    expect(task?.itemBreaks).toBe(true)
    expect(task?.keepWhole).toBe(true)
  })

  it('marks the blocks that carry a surface and leaves a plain paragraph alone', () => {
    const blocks = planPrintBlocks('> quoted\n\n```\ncode\n```\n\nplain words').filter(
      (b) => b.kind !== 'blank',
    )
    expect(blocks.map((b) => [b.kind, b.surface])).toEqual([
      ['quote', true],
      ['code', true],
      ['paragraph', false],
    ])
  })

  it('plans no block with words for a page with no text', () => {
    expect(planPrintBlocks('').filter((b) => b.kind !== 'blank')).toEqual([])
    expect(planPrintBlocks('   \n\n  ').every((b) => b.kind === 'blank')).toBe(true)
  })

  it('plans every block in reading order with the segment index a renderer pairs it to', () => {
    const blocks = planPrintBlocks('# Title\n\nfirst\n\nsecond')
    expect(blocks.map((b) => b.index)).toEqual([0, 1, 2, 3, 4])
    expect(blocks.map((b) => b.kind)).toEqual([
      'heading',
      'blank',
      'paragraph',
      'blank',
      'paragraph',
    ])
  })
})

describe('the name and the address on the sheet (DSG-9500.3)', () => {
  it('gives the page name, or nothing when the page has none', () => {
    expect(pageSheetName('Chapter 3')).toBe('Chapter 3')
    expect(pageSheetName('   ')).toBeNull()
    expect(pageSheetName('')).toBeNull()
    expect(pageSheetName(null)).toBeNull()
    expect(pageSheetName(undefined)).toBeNull()
  })

  it('reads the address from the outermost page in', () => {
    const pages = [
      { id: 'a', parentId: null, title: 'Study' },
      { id: 'b', parentId: 'a', title: 'Biology' },
      { id: 'c', parentId: 'b', title: 'Chapter 3' },
    ]
    expect(pageSheetAddress(pages, 'c')).toBe('Study / Biology / Chapter 3')
    expect(pageSheetAddress(pages, 'c', ' > ')).toBe('Study > Biology > Chapter 3')
  })

  it('leaves a page with no name out of the address instead of printing an empty step', () => {
    const pages = [
      { id: 'a', parentId: null, title: 'Study' },
      { id: 'b', parentId: 'a', title: '   ' },
      { id: 'c', parentId: 'b', title: 'Chapter 3' },
    ]
    expect(pageSheetAddress(pages, 'c')).toBe('Study / Chapter 3')
  })

  it('stops on a chain that loops rather than hanging', () => {
    const pages = [
      { id: 'a', parentId: 'b', title: 'A' },
      { id: 'b', parentId: 'a', title: 'B' },
    ]
    expect(pageSheetAddress(pages, 'a')).toBe('B / A')
  })

  it('gives an empty address for a page that is not in the list', () => {
    expect(pageSheetAddress([], 'missing')).toBe('')
  })
})

describe('the direction the sheet runs in', () => {
  it('runs a page written in Arabic right to left', () => {
    expect(pageSheetDirection('الفصل الثالث', 'هذا نص عربي طويل بما يكفي ليُقرأ.')).toBe('rtl')
  })

  it('runs a page written in English left to right', () => {
    expect(pageSheetDirection('Chapter 3', 'This page is written in English.')).toBe('ltr')
  })

  it('follows the words the page is written in, not its name', () => {
    expect(pageSheetDirection('الفصل الثالث', 'This page has an English body.')).toBe('ltr')
    expect(pageSheetDirection('Chapter 3', 'هذا نص عربي طويل بما يكفي ليُقرأ على الورق.')).toBe(
      'rtl',
    )
  })

  it('keeps Arabic prose right to left when it carries English terms', () => {
    // Latin outweighs the Arabic here, so a share of the letters turns the sheet around. The first
    // strong letter of the prose does not.
    const body = 'شغّل npm run build ثم اكتب git commit -m "fix" قبل أن تدفع إلى main.'
    expect(pageSheetDirection('الطرفية', body)).toBe('rtl')
  })

  it('keeps an English page left to right when it quotes Arabic early', () => {
    expect(pageSheetDirection('Chapter 3', 'The sign reads "مرحبا" above the door.')).toBe('ltr')
  })
})

describe('the sheet stylesheet', () => {
  it('gives every page in the stack its own named page with its own address', () => {
    const css = pageSheetCss([
      { address: 'Study / Chapter 3', dir: 'ltr' },
      { address: 'Study / Chapter 4', dir: 'ltr' },
    ])
    expect(css).toContain('@page lhsheet-0')
    expect(css).toContain('@page lhsheet-1')
    expect(css).toContain(
      `"Study / Chapter 3 · " ${iso('"page " counter(page) " of " counter(pages)')}`,
    )
    expect(css).toContain(
      `"Study / Chapter 4 · " ${iso('"page " counter(page) " of " counter(pages)')}`,
    )
    expect(css).toContain('.lh-psheet--1 { page: lhsheet-1; }')
  })

  it('carries the break rules of DSG-9501', () => {
    const css = pageSheetCss([{ address: 'A', dir: 'ltr' }])
    expect(css).toContain('break-inside: avoid')
    expect(css).toContain('break-after: avoid')
    expect(css).toContain('box-decoration-break: clone')
    expect(css).toContain('orphans: 2')
    expect(css).toContain('break-before: page')
  })

  it('keeps the sheet light and its words dark whatever the screen shows', () => {
    const css = pageSheetCss([{ address: 'A', dir: 'ltr' }])
    expect(css).toContain('color: #111 !important')
    expect(css).toContain('background-color: #fff !important')
    expect(css).toContain('box-shadow: none !important')
  })

  it('runs the address in the page direction', () => {
    expect(pageSheetCss([{ address: 'دراسة', dir: 'rtl' }])).toContain('direction: rtl')
    expect(pageSheetCss([{ address: 'Study', dir: 'ltr' }])).toContain('direction: ltr')
  })

  it('keeps the margins it was given, so the address band is the caller choice', () => {
    const css = pageSheetCss([{ address: 'A', dir: 'ltr' }], {
      marginsMm: { blockStart: 12, inline: 10, blockEnd: 18 },
    })
    expect(css).toContain('margin: 12mm 10mm 18mm')
  })

  it('cannot be broken out of by a quote or a backslash in an address', () => {
    const css = pageSheetCss([{ address: 'A "quoted" \\ page', dir: 'ltr' }])
    expect(css).toContain('content: "A \\"quoted\\" \\\\ page · "')
    expect(cssString('line\nbreak')).toBe('line\\A break')
  })
})

// The counters print as one isolated run, so a right-to-left sheet cannot reorder the phrase
// against the page's address (DSG-2803.4). FSI opens it, PDI closes it.
const iso = (counters: string) => `"\u2068" ${counters} "\u2069"`

describe('the sheet numbers (DSG-2803.2, DSG-2804.6)', () => {
  it('prints page n of m by default, off the sheet counters so they run through the document', () => {
    const css = pageSheetCss([{ address: 'Study', dir: 'ltr' }])
    expect(css).toContain('counter(page)')
    expect(css).toContain('counter(pages)')
  })

  it('reads its wording from the translated pattern', () => {
    expect(sheetFooterContent('page {page} of {total}')).toBe(
      iso('"page " counter(page) " of " counter(pages)'),
    )
    expect(sheetFooterContent('صفحة {page} من {total}')).toBe(
      iso('"صفحة " counter(page) " من " counter(pages)'),
    )
  })

  it('uses the locale digits it is given', () => {
    expect(sheetFooterContent('page {page} of {total}', 'arab')).toBe(
      iso('"page " counter(page, arabic-indic) " of " counter(pages, arabic-indic)'),
    )
    expect(sheetFooterContent('page {page} of {total}', 'latn')).not.toContain('arabic-indic')
  })

  it('takes the stored preference as it is, and only arab asks for other digits', () => {
    // The reader's setting is `auto`, `latn`, `arab` or unset; a surface passes it straight through.
    expect(sheetFooterContent('page {page} of {total}', 'auto')).not.toContain('arabic-indic')
    expect(sheetFooterContent('page {page} of {total}', null)).not.toContain('arabic-indic')
    expect(sheetFooterContent('page {page} of {total}', undefined)).not.toContain('arabic-indic')
    expect(sheetFooterContent('page {page} of {total}', 'arab')).toContain('arabic-indic')
    expect(pageSheetCss([{ address: 'A', dir: 'ltr', numerals: 'auto' }])).not.toContain(
      'arabic-indic',
    )
  })

  it('lets one page choose its own digits in a stack', () => {
    const css = pageSheetCss(
      [
        { address: 'A', dir: 'ltr' },
        { address: 'ب', dir: 'rtl', numerals: 'arab' },
      ],
      { numerals: 'latn' },
    )
    expect(css).toContain(iso('"page " counter(page) " of " counter(pages)'))
    expect(css).toContain('counter(page, arabic-indic)')
  })

  it('prints the numbers for a page with no address at all', () => {
    const css = pageSheetCss([{ address: '', dir: 'ltr' }])
    expect(css).toContain(`content: ${iso('"page " counter(page) " of " counter(pages)')};`)
  })

  it('isolates the counters, so a right-to-left sheet keeps the phrase in order', () => {
    const footer = sheetFooterContent('page {page} of {total}', 'arab')
    expect(footer.startsWith('"\u2068"')).toBe(true)
    expect(footer.endsWith('"\u2069"')).toBe(true)
    // One run, one direction: the isolate wraps the whole phrase rather than each counter.
    expect(footer.split('\u2068')).toHaveLength(2)
    expect(footer.split('\u2069')).toHaveLength(2)
    // The sheet still runs in the page's direction; the isolation lives inside the line.
    expect(pageSheetCss([{ address: 'ب', dir: 'rtl' }])).toContain('direction: rtl;')
  })

  it('prints no counter for a pattern with no places in it', () => {
    expect(sheetFooterContent('Study notes')).toBe('"Study notes"')
  })
})

describe('the name above the first block (DSG-9500.3, DSG-2803.5)', () => {
  const heading = (text: string) => ({ kind: 'heading' as const, text })

  it('prints the name when the page starts with something other than its own title', () => {
    expect(pageSheetShowsName('Chapter 3', { kind: 'paragraph', text: 'Some words' })).toBe(true)
    expect(pageSheetShowsName('Chapter 3', null)).toBe(true)
  })

  it('leaves the name off when the page already starts with its own title block', () => {
    expect(pageSheetShowsName('Chapter 3', heading('# Chapter 3'))).toBe(false)
    expect(pageSheetShowsName('Chapter 3', heading('## chapter 3  '))).toBe(false)
  })

  it('keeps the name when the first heading says something else', () => {
    expect(pageSheetShowsName('Chapter 3', heading('# Introduction'))).toBe(true)
  })

  it('prints nothing for a page with no name', () => {
    expect(pageSheetShowsName(null, heading('# Chapter 3'))).toBe(false)
  })
})
