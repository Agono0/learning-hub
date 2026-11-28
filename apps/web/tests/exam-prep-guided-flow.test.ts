import { describe, expect, it } from 'vitest'
import {
  guidedPrepQuery,
  reviewHref,
  weeklyTemplateInput,
  type GuidedPrepInput,
} from '../src/components/exam-prep/types'

const input: GuidedPrepInput = {
  examId: '',
  title: '  Finals  ',
  date: '2026-12-15',
  deckIds: [3, 1, 3],
  perDay: '30',
  target: '85',
  rest: [6, 0, 6],
}

describe('guided scenario: exact scope without writes', () => {
  it('builds a deterministic explicit-deck query without mutating inputs', () => {
    expect(guidedPrepQuery(input)).toEqual({
      title: 'Finals',
      date: '2026-12-15',
      deckIds: '1,3',
      perDay: 30,
      target: 0.85,
      rest: '0,6',
    })
    expect(input.deckIds).toEqual([3, 1, 3])
  })
  it('reuses a saved exam and omits competing date/title', () => {
    const q = guidedPrepQuery({ ...input, examId: '7', date: '', title: '' })
    expect(q.examId).toBe(7)
    expect(q).not.toHaveProperty('date')
    expect(q).not.toHaveProperty('title')
    expect(q).not.toHaveProperty('courseId')
  })
  it('does not turn empty materials into an unscoped all-card plan', () => {
    expect(() => guidedPrepQuery({ ...input, deckIds: [] })).toThrow('at least one deck')
  })
  it.each([[0], [-1], [1.5], [NaN], [Number.MAX_SAFE_INTEGER + 1]])(
    'rejects invalid deck IDs %j',
    (...ids) => {
      expect(() => guidedPrepQuery({ ...input, deckIds: ids })).toThrow()
    },
  )
  it('rejects more than 200 decks', () => {
    expect(() =>
      guidedPrepQuery({ ...input, deckIds: Array.from({ length: 201 }, (_, i) => i + 1) }),
    ).toThrow()
  })
  it.each(['', '2026-02-30', 'tomorrow', '2026-13-01', '2026-2-01'])(
    'rejects invalid dates %s',
    (date) => {
      expect(() => guidedPrepQuery({ ...input, date })).toThrow()
    },
  )
  it.each(['0', '101', '3.5', '', 'NaN'])(
    'rejects review pace %s rather than silently clamping',
    (perDay) => {
      expect(() => guidedPrepQuery({ ...input, perDay })).toThrow()
    },
  )
  it('requires study days and valid weekdays', () => {
    for (const rest of [[0, 1, 2, 3, 4, 5, 6], [7], [-1], [1.5]])
      expect(() => guidedPrepQuery({ ...input, rest })).toThrow()
  })
  it('leaves review entry on the canonical explicit-card route', () => {
    expect(reviewHref([4, 2, 9])).toBe('/review?cardIds=4,2,9')
  })
})

describe('weekly template is a separate budget, not a conversion', () => {
  it('only sends the existing template fields, not scenario scheduling data', () => {
    expect(weeklyTemplateInput('180', '6')).toEqual({ weeklyMinutes: 180, restDay: 6 })
    expect(weeklyTemplateInput('30', '')).toEqual({ weeklyMinutes: 30, restDay: null })
    expect(weeklyTemplateInput('3000', '0')).toEqual({ weeklyMinutes: 3000, restDay: 0 })
  })
  it.each(['', '29', '3001', '1.5', 'NaN'])('rejects invalid minutes %s', (minutes) =>
    expect(() => weeklyTemplateInput(minutes, '')).toThrow(),
  )
  it.each(['7', '-1', '0,6', '1.5'])('does not truncate unsupported multi-rest values %s', (rest) =>
    expect(() => weeklyTemplateInput('180', rest)).toThrow(),
  )
})
