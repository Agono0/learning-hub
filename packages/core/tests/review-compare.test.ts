import { describe, expect, it } from 'vitest'
import {
  compareReportMarkdown,
  compareVersions,
  normalizeQuote,
  type NewVersionQuote,
} from '../src/reading/review-compare'
import type { SummaryMark } from '../src/reading/review-summary'

function mark(id: string, number: number, page: number, quote: string): SummaryMark {
  return { id, page, number, quote, status: 'open', note: null, author: null }
}

const label = (state: string) => state.toUpperCase()

describe('review compare', () => {
  it('collapses whitespace so a reflowed paragraph still matches', () => {
    expect(normalizeQuote('  a  line\n broke ')).toBe('a line broke')
  })

  it('marks a comment carried, moved or lost', () => {
    const previous = [
      mark('a', 1, 2, 'kept here'),
      mark('b', 2, 3, 'moved'),
      mark('c', 3, 4, 'gone'),
    ]
    const next: NewVersionQuote[] = [
      { quote: 'kept here', page: 2 },
      { quote: 'moved', page: 7 },
    ]
    const report = compareVersions(previous, next)
    expect(report.rows.map((row) => row.state)).toEqual(['carried', 'moved', 'lost'])
    expect(report.rows[1].nowPage).toBe(7)
    expect(report).toMatchObject({ carried: 1, moved: 1, lost: 1 })
  })

  it('consumes each new occurrence once, so a duplicate does not carry twice', () => {
    const previous = [mark('a', 1, 1, 'same words'), mark('b', 2, 1, 'same words')]
    const report = compareVersions(previous, [{ quote: 'same words', page: 1 }])
    expect(report.rows.map((row) => row.state)).toEqual(['carried', 'lost'])
  })

  it('matches across a line break in the new version', () => {
    const previous = [mark('a', 1, 1, 'a quoted sentence')]
    const report = compareVersions(previous, [{ quote: 'a quoted\nsentence', page: 1 }])
    expect(report.carried).toBe(1)
  })

  it('keeps the pin numbers in the report, whatever order the marks arrive in', () => {
    const previous = [mark('b', 2, 1, 'second'), mark('a', 1, 1, 'first')]
    const report = compareVersions(previous, [])
    expect(report.rows.map((row) => row.number)).toEqual([1, 2])
  })

  it('writes the report with the counts first and the lost comments leading', () => {
    const report = compareVersions(
      [mark('a', 1, 1, 'kept'), mark('b', 2, 2, 'gone')],
      [{ quote: 'kept', page: 1 }],
    )
    const body = compareReportMarkdown(report, { title: 'Compare', label })
    expect(body).toContain('# Compare')
    expect(body).toContain('- LOST: 1')
    expect(body.indexOf('## LOST')).toBeLessThan(body.indexOf('## CARRIED'))
  })
})
