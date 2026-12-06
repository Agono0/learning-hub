import { describe, expect, it } from 'vitest'
import { dateMarkdown, isDateLine, parseDateLine, setDateLineDay } from '../src/blocks/date-line'
import { splitSegments } from '../src/blocks/live-preview'

describe('date line', () => {
  it('writes a carrier plus the day and reads it back', () => {
    const md = dateMarkdown('2026-03-09')
    expect(md).toBe('<!--lh:block {"type":"date","props":{"day":"2026-03-09"}}-->2026-03-09')
    expect(parseDateLine(md)).toEqual({ day: '2026-03-09' })
    expect(isDateLine(md)).toBe(true)
  })

  it('is one date segment between paragraphs', () => {
    expect(splitSegments(`a\n${dateMarkdown('2026-03-09')}\nb`).map((s) => s.kind)).toEqual([
      'paragraph',
      'date',
      'paragraph',
    ])
  })

  it('reads an unreadable or out-of-range day as no day, never a repaired guess', () => {
    for (const bad of ['2026-02-30', '2026-13-01', '1800-01-01', 'tomorrow', null]) {
      const line = `<!--lh:block {"type":"date","props":{"day":${JSON.stringify(bad)}}}-->x`
      expect(parseDateLine(line)).toEqual({ day: null })
    }
    expect(dateMarkdown('2026-02-30')).toContain('"day":null')
  })

  it('keeps leap days and replaces only the day', () => {
    expect(parseDateLine(dateMarkdown('2024-02-29'))).toEqual({ day: '2024-02-29' })
    expect(setDateLineDay(dateMarkdown(null), '2026-05-01')).toBe(dateMarkdown('2026-05-01'))
    expect(setDateLineDay('plain', '2026-05-01')).toBe('plain')
  })

  it('does not treat other carriers as dates', () => {
    expect(parseDateLine('<!--lh:block {"type":"toggle","props":{}}-->x')).toBeNull()
    expect(isDateLine('<!--lh:block {nope-->')).toBe(false)
  })
})
