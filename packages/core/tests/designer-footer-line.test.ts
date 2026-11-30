import { describe, expect, it } from 'vitest'
import {
  FOOTER_MAX_CHARS,
  clampFooter,
  footerAtLimit,
  footerExportLines,
  footerLimitNotice,
  footerLineView,
  footerText,
} from '../src/pages/footer-line'

describe('a footer line at the end of a page (DSG-14600)', () => {
  it('sits after the last block, on one line, never pinned', () => {
    const view = footerLineView({ footer: 'Written in Cairo' })
    expect(view.text).toBe('Written in Cairo')
    expect(view.placement).toBe('after-last-block')
    expect(view.wrap).toBe(false)
    expect(view.repeat).toBe(false)
    expect(view.sticky).toBe(false)
  })

  it('shows nothing at all when the page has no footer', () => {
    expect(footerLineView({ footer: null }).shown).toBe(false)
    expect(footerLineView({ footer: '   ' }).shown).toBe(false)
    expect(footerLineView({ footer: null }).notice).toBeNull()
  })

  it('is never a block and carries no name of the app', () => {
    const view = footerLineView({ footer: 'A note' })
    expect(view.block).toBe(false)
    expect(view.appName).toBe(false)
  })
})

describe('a footer line longer than the page (DSG-14601)', () => {
  it('cuts the line at the limit and says in one line that it stopped', () => {
    const long = 'x'.repeat(FOOTER_MAX_CHARS + 10)
    expect(clampFooter(long)).toHaveLength(FOOTER_MAX_CHARS)
    expect(footerAtLimit(long)).toBe(true)
    expect(footerAtLimit('x'.repeat(FOOTER_MAX_CHARS))).toBe(true)
    expect(footerAtLimit('x'.repeat(FOOTER_MAX_CHARS - 1))).toBe(false)
    expect(footerLimitNotice(long)).toBe('designer.footer.limit')
    expect(footerLimitNotice('short')).toBeNull()
  })

  it('keeps the spaces the person typed at the ends', () => {
    expect(footerText('  a note  ')).toBe('  a note  ')
    expect(clampFooter('  a note  ')).toBe('  a note  ')
  })
})

describe('a footer line in a printout (DSG-14602)', () => {
  it('prints once at the end of the last sheet, at the page size', () => {
    const view = footerLineView({ footer: 'A note', surface: 'print' })
    expect(view.printLastSheetOnly).toBe(true)
    expect(view.sizeStep).toBe('body')
  })

  it('prints nothing at the end of a page with no footer', () => {
    expect(footerLineView({ footer: null, surface: 'print' }).shown).toBe(false)
  })
})

describe('a footer and a page taken out as a file (DSG-14603)', () => {
  it('writes the footer once, last, with no separator above it', () => {
    expect(footerExportLines('A note')).toEqual(['A note'])
    expect(footerLineView({ footer: 'A note', surface: 'file' }).separator).toBe(false)
  })

  it('writes no last line for a page with no footer', () => {
    expect(footerExportLines(null)).toEqual([])
    expect(footerExportLines('  ')).toEqual([])
  })
})
