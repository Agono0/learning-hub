import { describe, expect, it } from 'vitest'
import { headerExportLines, headerLineView } from '../src/pages/header-line'

describe('a page header line at the top (DSG-14200)', () => {
  it('shows the page name once, at the top of the column, never pinned', () => {
    const view = headerLineView({ title: 'A page', locale: 'en' })
    expect(view.title).toBe('A page')
    expect(view.placement).toBe('top-of-column')
    expect(view.sticky).toBe(false)
    expect(view.notice).toBeNull()
  })

  it('shows a plain empty line for a page with no name and writes none', () => {
    const view = headerLineView({ title: '   ', locale: 'en' })
    expect(view.title).toBeNull()
    expect(view.shown).toBe(true)
  })

  it('is not drawn in a small window', () => {
    expect(headerLineView({ title: 'A page', locale: 'en', narrow: true }).shown).toBe(false)
  })
})

describe('a header line with a date under it (DSG-14201)', () => {
  it('shows the day the person picked and never today on its own', () => {
    expect(headerLineView({ title: 'A page', locale: 'en' }).date).toBeNull()
    expect(headerLineView({ title: 'A page', date: '2021-03-04', locale: 'en' }).date).toBe(
      'March 4, 2021',
    )
  })

  it('keeps the stored day on a later opening and stays cleared once cleared', () => {
    const stored = headerLineView({ title: 'A page', date: '2021-03-04', locale: 'en' })
    expect(headerLineView({ title: 'A page', date: '2021-03-04', locale: 'en' }).date).toBe(
      stored.date,
    )
    expect(headerLineView({ title: 'A page', date: null, locale: 'en' }).date).toBeNull()
  })

  it('writes the day in the page form with no time beside it', () => {
    const view = headerLineView({ title: 'صفحة', date: '2021-03-04', locale: 'ar' })
    expect(view.date).toContain('مارس')
    expect(view.date).not.toContain(':')
  })
})

describe('a header line in a printout (DSG-14202)', () => {
  it('sits on the first sheet, never larger than the page text', () => {
    const view = headerLineView({
      title: 'A page',
      date: '2021-03-04',
      locale: 'en',
      surface: 'print',
    })
    expect(view.printFirstSheetOnly).toBe(true)
    expect(view.sizeStep).toBe('body')
    expect(view.date).toBe('March 4, 2021')
  })

  it('prints nothing for a page with no name', () => {
    expect(headerLineView({ title: '', locale: 'en', surface: 'print' }).shown).toBe(false)
  })
})

describe('a header line in a page taken out as a file (DSG-14203)', () => {
  it('starts the file with the page name and its day, and adds no name of its own', () => {
    expect(headerExportLines({ title: 'A page', date: '2021-03-04', locale: 'en' })).toEqual([
      'A page',
      'March 4, 2021',
    ])
    expect(headerExportLines({ title: 'A page', locale: 'en' })).toEqual(['A page'])
  })

  it('gives a file with no header line for a page with no name', () => {
    expect(headerExportLines({ title: '  ', date: '2021-03-04', locale: 'en' })).toEqual([])
  })
})
