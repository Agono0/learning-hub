import { describe, expect, it } from 'vitest'
import { submissionReport } from '../src/forms/report'

const entry = (id: string, at: string, viaForm = true) => ({ id, at, viaForm })

describe('submission report (DBS-303)', () => {
  it('counts submissions per day oldest first and names the window', () => {
    const report = submissionReport([
      entry('a', '2026-11-30T09:00:00.000Z'),
      entry('b', '2026-11-30T18:30:00.000Z'),
      entry('c', '2026-12-01T07:15:00.000Z'),
    ])
    expect(report.total).toBe(3)
    expect(report.byDay).toEqual([
      { day: '2026-11-30', count: 2 },
      { day: '2026-12-01', count: 1 },
    ])
    expect(report.firstAt).toBe('2026-11-30T09:00:00.000Z')
    expect(report.lastAt).toBe('2026-12-01T07:15:00.000Z')
  })
  it('answers null for the spam-filtered count instead of a zero it cannot support', () => {
    expect(submissionReport([]).spamFiltered).toBeNull()
    expect(submissionReport([entry('a', '2026-12-01T07:15:00.000Z')]).spamFiltered).toBeNull()
  })
  it('is empty and null-safe with no submissions', () => {
    const report = submissionReport([])
    expect(report).toEqual({ total: 0, byDay: [], firstAt: null, lastAt: null, spamFiltered: null })
  })
})
