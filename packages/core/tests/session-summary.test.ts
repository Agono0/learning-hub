import { describe, expect, it } from 'vitest'
import { localiseDigits, summarise, summaryText } from '../src/sessions/summary'

const records = [
  { docId: 'd1', startedAt: 0, activeMs: 1_200_000, pagesRead: 6, notesMade: 3 },
  { docId: 'd1', startedAt: 5, activeMs: 600_000, pagesRead: 2, notesMade: 1 },
]

describe('session summary (FCL-003)', () => {
  it('adds up pages, time and notes', () => {
    expect(summarise(records)).toMatchObject({
      sessions: 2,
      minutes: 30,
      pagesRead: 8,
      notesMade: 4,
    })
  })

  it('exports as text with no recipient and no link', () => {
    const text = summaryText(records)
    expect(text).toBe('sessions: 2\nminutes: 30\npages: 8\nnotes: 4')
    expect(text).not.toMatch(/https?:|@/)
  })

  it('writes Arabic-Indic digits when the reader asked for them', () => {
    expect(localiseDigits('30', true)).toBe('٣٠')
    expect(localiseDigits('30', false)).toBe('30')
    expect(summaryText(records, true)).toContain('minutes: ٣٠')
  })
})
