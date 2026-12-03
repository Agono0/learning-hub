/**
 * What the part screens say and count (spec 18/61 TKN-001 to TKN-008): a problem names the parts it
 * is about, a gap names its own pages, the header counts finished parts, "next" skips a part already
 * read, a goal says how late it is, the prompt template fills, the export rows carry the part name,
 * and a shared plan carries a public note while a private one stays behind.
 */
import { describe, expect, it } from 'vitest'
import { autoComplete, completion, emptyDone, markDone, type PartDone } from '../src/chunks/done'
import { planText } from '../src/chunks/export'
import { exportRows, type PartHighlight } from '../src/chunks/highlights'
import { nextOpenPart } from '../src/chunks/next'
import { gapNotices, problemNotice, trimmedNotices } from '../src/chunks/notices'
import { dueState } from '../src/chunks/schedule'
import { editRange, gaps, type PageRange } from '../src/chunks/split'
import { fillTemplate } from '../src/chunks/summary'

const parts: PageRange[] = [
  { id: 'a', name: 'A', start: 1, end: 30 },
  { id: 'b', name: 'B', start: 31, end: 70 },
  { id: 'c', name: 'C', start: 71, end: 90 },
]

describe('problem notices (TKN-001)', () => {
  it('names both parts of an overlap', () => {
    expect(problemNotice({ code: 'overlap', parts: ['A', 'B'] }, 90)).toEqual({
      key: 'chunks.fold.overlap',
      params: { a: 'A', b: 'B' },
    })
  })

  it('names the part and the document length when a range is outside it', () => {
    expect(problemNotice({ code: 'out_of_range', parts: ['C'] }, 90).params).toEqual({
      name: 'C',
      pages: '90',
    })
  })

  it('has words for a bad range and a duplicate id', () => {
    expect(problemNotice({ code: 'bad_range', parts: ['A'] }, 90).key).toBe('chunks.fold.badRange')
    expect(problemNotice({ code: 'duplicate_id', parts: ['A'] }, 90).key).toBe(
      'chunks.fold.duplicateId',
    )
  })
})

describe('gap notices (TKN-008 case 3)', () => {
  it('says "page" for one page and names the span otherwise', () => {
    const single = gapNotices(gaps([{ id: 'a', name: 'A', start: 1, end: 4 }], 5))
    expect(single).toEqual([{ key: 'chunks.fold.gapOne', params: { page: '5' } }])
    const span = gapNotices([{ start: 61, end: 70 }])
    expect(span).toEqual([{ key: 'chunks.fold.gap', params: { from: '61', to: '70' } }])
  })
})

describe('completion (TKN-003)', () => {
  it('counts the parts finished by hand and by reading past them', () => {
    const at = new Date('2026-12-02T10:00:00Z')
    let list: PartDone[] = emptyDone(parts)
    list = markDone(list, 'a', 'manual', at)
    // Reading to page 71 runs the automatic pass over the parts it went past, and then the header counts.
    list = autoComplete(parts, 71, list, at)
    expect(completion(parts, list, 71)).toEqual({ done: 2, total: 3, percent: (2 / 3) * 100 })
  })
})

describe('next open part (TKN-005)', () => {
  it('skips a part that is already done', () => {
    const list = markDone(emptyDone(parts), 'b', 'manual', new Date('2026-12-02T10:00:00Z'))
    expect(nextOpenPart(parts, 5, list)?.id).toBe('c')
  })

  it('returns null when every part after the page is done', () => {
    let list = emptyDone(parts)
    for (const id of ['b', 'c'])
      list = markDone(list, id, 'manual', new Date('2026-12-02T10:00:00Z'))
    expect(nextOpenPart(parts, 5, list)).toBeNull()
  })
})

describe('a goal today (TKN-002)', () => {
  it('says due today, how late, or nothing', () => {
    const goal = { id: 'a', name: 'A', dayKey: '2026-12-02' }
    expect(dueState(goal, '2026-12-02')).toEqual({ key: 'chunks.fold.dueToday', daysLate: 0 })
    expect(dueState(goal, '2026-12-05')).toEqual({ key: 'chunks.fold.overdue', daysLate: 3 })
    expect(dueState(goal, '2026-12-01')).toEqual({ key: null, daysLate: -1 })
  })
})

describe('the prompt template (TKN-004)', () => {
  it('fills the part name and its pages', () => {
    expect(fillTemplate('What stays with you from {name} (pp. {start}-{end})?', parts[1]!)).toBe(
      'What stays with you from B (pp. 31-70)?',
    )
  })
})

describe('highlight export rows (TKN-006)', () => {
  it('carries the part name and sorts by page', () => {
    const highlights: PartHighlight[] = [
      { id: 'h2', page: 45, text: 'later' },
      { id: 'h1', page: 3, text: 'earlier' },
    ]
    expect(exportRows(parts, highlights)).toEqual([
      { part: 'A', page: 3, id: 'h1' },
      { part: 'B', page: 45, id: 'h2' },
    ])
  })
})

describe('a shared plan (TKN-007)', () => {
  it('carries a public note and never a private one', () => {
    const plan = planText(parts, {
      title: 'Reading plan',
      notes: [
        { id: 'a', text: 'skim the intro', private: false },
        { id: 'b', text: 'my own doubts', private: true },
      ],
    })
    expect(plan).toContain('skim the intro')
    expect(plan).not.toContain('my own doubts')
  })

  it('carries no note when the reader shared none', () => {
    const plain = planText(parts, { title: 'Reading plan' })
    const privateOnly = planText(parts, {
      title: 'Reading plan',
      notes: [{ id: 'a', text: 'my own doubts', private: true }],
    })
    expect(privateOnly).toBe(plain)
    expect(plain).not.toContain('my own doubts')
  })
})

describe('trimmed notices', () => {
  it('names every part a trim removed', () => {
    const parts = [
      { id: 'a', name: 'Intro', start: 1, end: 10 },
      { id: 'b', name: 'Body', start: 11, end: 20 },
    ]
    const outcome = editRange(
      parts,
      { id: 'b', name: 'Body', start: 1, end: 20 },
      { onOverlap: 'trim' },
    )
    expect(outcome.ok).toBe(true)
    if (!outcome.ok) return
    expect(outcome.trimmed).toEqual(['Intro'])
    expect(trimmedNotices(outcome.trimmed)).toEqual([
      { key: 'chunks.fold.trimmedAway', params: { name: 'Intro' } },
    ])
  })

  it('keeps a part that still has pages and reports nothing trimmed', () => {
    const parts = [
      { id: 'a', name: 'Intro', start: 1, end: 10 },
      { id: 'b', name: 'Body', start: 11, end: 20 },
    ]
    const outcome = editRange(
      parts,
      { id: 'b', name: 'Body', start: 6, end: 20 },
      { onOverlap: 'trim' },
    )
    expect(outcome.ok && outcome.trimmed).toEqual([])
    expect(outcome.ok && outcome.parts[0]!.end).toBe(5)
  })
})
