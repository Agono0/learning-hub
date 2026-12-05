import { describe, expect, it } from 'vitest'
import {
  markRow,
  progressView,
  sortRows,
  statusKey,
  type LibraryRow,
} from '../src/reading/library-progress'

function row(over: Partial<LibraryRow> = {}): LibraryRow {
  return { id: 'd1', title: 'Book', status: 'reading', percent: 40, ...over }
}

describe('library progress (PRG-001)', () => {
  it('pages when the document has pages, percent when it does not', () => {
    const pages = progressView(row({ pagesRead: 40, pageCount: 100 }))
    expect(pages.kind).toBe('pages')
    expect(pages.label).toBe('40 / 100')
    expect(pages.percent).toBe(40)
    const percent = progressView(row({ percent: 55 }))
    expect(percent.kind).toBe('percent')
    expect(percent.label).toBe('55%')
    expect(progressView(row({ percent: 140 })).percent).toBe(100)
  })

  it('states the number through the formatter the panel passes', () => {
    const arab = (value: number) => String(value).replace(/[0-9]/g, (d) => '٠١٢٣٤٥٦٧٨٩'[Number(d)])
    expect(progressView(row({ percent: 55 }), 'ltr', arab).label).toBe('٥٥%')
    expect(progressView(row({ pagesRead: 40, pageCount: 100 }), 'ltr', arab).label).toBe('٤٠ / ١٠٠')
    // No formatter is the shape-only default: the label is unchanged for sorting and shape tests.
    expect(progressView(row({ percent: 55 })).label).toBe('55%')
  })

  it('a finished document shows the mark', () => {
    expect(progressView(row({ status: 'done' })).finished).toBe(true)
    expect(progressView(row({ percent: 100 })).finished).toBe(true)
    expect(statusKey(progressView(row({ status: 'done' })))).toBe('l6.progress.finished')
    expect(statusKey(progressView(row()))).toBe('l6.progress.reading')
  })

  it('the bar fills from the leading side', () => {
    expect(progressView(row(), 'ltr').fill).toBe('start')
    expect(progressView(row(), 'rtl').fill).toBe('end')
  })

  it('sorts by progress, title or last opened', () => {
    const rows = [
      row({ id: 'a', title: 'Beta', percent: 20, lastOpenedAt: '2026-01-02' }),
      row({ id: 'b', title: 'Alpha', percent: 80, lastOpenedAt: '2026-01-05' }),
    ]
    expect(sortRows(rows, 'progress').map((r) => r.id)).toEqual(['b', 'a'])
    expect(sortRows(rows, 'title').map((r) => r.id)).toEqual(['b', 'a'])
    expect(sortRows(rows, 'lastOpened').map((r) => r.id)).toEqual(['b', 'a'])
  })

  it('marking finished or unread is one action that sets both fields', () => {
    const done = markRow(row({ pageCount: 100, pagesRead: 40 }), 'finished')
    expect(done).toMatchObject({ status: 'done', percent: 100, pagesRead: 100 })
    const unread = markRow(row({ pageCount: 100, pagesRead: 40 }), 'unread')
    expect(unread).toMatchObject({ status: 'queued', percent: 0, pagesRead: 0 })
  })
})
