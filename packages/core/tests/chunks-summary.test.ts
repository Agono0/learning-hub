import { describe, expect, it } from 'vitest'
import {
  SUMMARY_MAX_CHARS,
  SUMMARY_PROMPT_KEY,
  searchSummaries,
  setSummary,
  summaryLine,
  summaryPrompt,
  summariesInOrder,
} from '../src/chunks/summary'
import type { PageRange } from '../src/chunks/split'

const A: PageRange = { id: 'a', name: 'A', start: 1, end: 30 }
const B: PageRange = { id: 'b', name: 'B', start: 31, end: 70 }

describe('the summary is optional (TKN-004 rule 1)', () => {
  it('names the part in the prompt so the reader writes about the part they are in', () => {
    expect(summaryPrompt(A)).toEqual({ key: SUMMARY_PROMPT_KEY, name: 'A' })
  })

  it('clears the summary when the box is emptied instead of storing whitespace', () => {
    const saved = setSummary([{ id: 'a', text: 'old' }], 'a', '  ')
    expect(saved[0]!.text).toBeNull()
  })

  it('accepts null for a cleared summary without throwing', () => {
    const saved = setSummary([{ id: 'a', text: 'old' }], 'a', null)
    expect(saved[0]!.text).toBeNull()
  })
})

describe('saving (TKN-004 rule 2)', () => {
  it('trims and clips a long summary', () => {
    const saved = setSummary([{ id: 'a', text: null }], 'a', 'x'.repeat(SUMMARY_MAX_CHARS + 50))
    expect(saved[0]!.text!.length).toBe(SUMMARY_MAX_CHARS)
  })

  it('leaves other parts alone', () => {
    const saved = setSummary(
      [
        { id: 'a', text: null },
        { id: 'b', text: 'kept' },
      ],
      'a',
      'new',
    )
    expect(saved.map((entry) => entry.text)).toEqual(['new', 'kept'])
  })
})

describe('the list line (TKN-004 rule 3)', () => {
  it('shows the first sentence and nothing when there is no summary', () => {
    expect(summaryLine({ id: 'a', text: 'First point. Second point.' })).toBe('First point.')
    expect(summaryLine({ id: 'a', text: null })).toBeNull()
    expect(summaryLine(undefined)).toBeNull()
  })

  it('clips a long first sentence with an ellipsis', () => {
    const line = summaryLine({ id: 'a', text: 'y'.repeat(200) }, 40)
    expect(line!.length).toBeLessThanOrEqual(40)
    expect(line!.endsWith('…')).toBe(true)
  })
})

describe('search (TKN-004 rule 5)', () => {
  it('finds a summary written with marks from a query without them', () => {
    const list = [{ id: 'a', text: 'الكِتَاب مفيد' }]
    expect(searchSummaries(list, 'كتاب')).toEqual(list)
    expect(searchSummaries(list, 'قلم')).toEqual([])
  })

  it('returns nothing for an empty query instead of everything', () => {
    expect(searchSummaries([{ id: 'a', text: 'x' }], '   ')).toEqual([])
  })
})

describe('export order (TKN-004 rule 4)', () => {
  it('follows the part order and keeps the empty ones', () => {
    const rows = summariesInOrder([A, B], [{ id: 'b', text: 'b summary' }])
    expect(rows.map((row) => row.text)).toEqual([null, 'b summary'])
  })
})
