import { describe, expect, it } from 'vitest'
import {
  CSV_COLUMNS,
  PAGE_SIZE,
  csvCell,
  exportRows,
  fileName,
  pageSources,
  toCsv,
  toJson,
  wordCount,
  type SourceRow,
} from '../src/reading/progress-export'

function source(over: Partial<SourceRow> = {}): SourceRow {
  return {
    id: 's1',
    title: 'Deep Work',
    kind: 'pdf',
    url: 'https://example.test/deep-work.pdf',
    status: 'reading',
    position: 40,
    priority: 50,
    addedAt: '2026-01-01T00:00:00.000Z',
    lastReadAt: '2026-01-05T10:00:00.000Z',
    content: 'one two three',
    ...over,
  }
}

const counts = (id: string) => (id === 's1' ? { total: 7, kept: 5 } : { total: 0, kept: 0 })

describe('reading progress export (PRG-008)', () => {
  it('exactly thirteen columns, and no content column', () => {
    expect(CSV_COLUMNS).toHaveLength(13)
    expect(CSV_COLUMNS).not.toContain('content')
    const csv = toCsv(exportRows([source()], counts))
    expect(csv.split('\r\n')[0]).toBe(CSV_COLUMNS.join(','))
    expect(csv).not.toContain('one two three')
  })

  it('a source with no reads has an empty last_read_at cell, never null or 0', () => {
    const [row] = exportRows([source({ lastReadAt: null })], counts)
    expect(row?.last_read_at).toBe('')
    expect(toCsv([row!])).toContain('""')
  })

  it('an unknown status is written as stored and noted, not repaired', () => {
    const [row] = exportRows([source({ status: 'finished' })], counts)
    expect(row?.status).toBe('finished')
    expect(row?.status_note).toBe('unknown status')
    const [done] = exportRows([source({ status: 'done', position: 40 })], counts)
    expect(done?.status).toBe('done')
    expect(done?.position_percent).toBe(40)
    expect(done?.status_note).toBe('')
  })

  it('titles with a comma, a quote, a line feed and Arabic round trip', () => {
    const titles = ['A, B', 'He said "hi"', 'line one\nline two', 'كتاب عربي']
    for (const title of titles) {
      const csv = toCsv(exportRows([source({ title })], counts))
      const firstRow = csv.split('\r\n')[1] as string
      const cells = firstRow.match(/"(?:[^"]|"")*"/g) ?? []
      expect(cells[1]).toBe(csvCell(title))
      expect((cells[1] as string).slice(1, -1).replace(/""/g, '"')).toBe(title)
    }
  })

  it('a title that looks like a formula is guarded', () => {
    expect(csvCell('=SUM(A1)')).toBe('"\'=SUM(A1)"')
    expect(csvCell('+1')).toBe('"\'+1"')
    expect(csvCell('Deep Work')).toBe('"Deep Work"')
  })

  it('words are counted from the content, and highlight counts come from the query', () => {
    expect(wordCount('  one  two\nthree ')).toBe(3)
    expect(wordCount('   ')).toBe(0)
    const [row] = exportRows([source()], counts)
    expect(row).toMatchObject({ words: 3, highlights_total: 7, highlights_kept: 5 })
  })

  it('JSON keeps numbers as numbers and states the count', () => {
    const parsed = JSON.parse(toJson(exportRows([source()], counts), '2026-12-02T00:00:00.000Z'))
    expect(parsed.count).toBe(1)
    expect(typeof parsed.sources[0].position_percent).toBe('number')
    expect(typeof parsed.sources[0].words).toBe('number')
    expect(parsed.sources[0].content).toBeUndefined()
  })

  it('the file name uses the reader time zone date', () => {
    expect(fileName('2026-12-01T22:30:00.000Z', 'csv', 'Africa/Cairo')).toBe(
      'reading-progress-2026-12-02.csv',
    )
    expect(fileName('2026-12-01T10:30:00.000Z', 'json', 'Africa/Cairo')).toBe(
      'reading-progress-2026-12-01.json',
    )
  })

  it('more than 200 sources are cut by priority then id', () => {
    const sources = Array.from({ length: 250 }, (_, i) =>
      source({ id: `s${String(i).padStart(3, '0')}`, priority: i % 3 }),
    )
    const pages = pageSources(sources)
    expect(PAGE_SIZE).toBe(200)
    expect(pages).toHaveLength(2)
    expect(pages[0]).toHaveLength(200)
    expect(pages[1]).toHaveLength(50)
    expect(pages[0]?.[0]?.priority).toBe(2)
    const expected = [...sources]
      .sort((a, b) => b.priority - a.priority || a.id.localeCompare(b.id))
      .map((s) => s.id)
    expect(pages.flat().map((s) => s.id)).toEqual(expected)
  })
})
