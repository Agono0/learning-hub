import { describe, expect, it } from 'vitest'
import {
  findGaps,
  gapNotices,
  laterSplit,
  partOfPage,
  partProgress,
  problemNotice,
  roundPercent,
  splitDocument,
  validateRanges,
  type PartRange,
} from '../src/chunks/split'

const parts: PartRange[] = [
  { id: 'A', name: 'A', start: 1, end: 30 },
  { id: 'B', name: 'B', start: 31, end: 70 },
  { id: 'C', name: 'C', start: 71, end: 100 },
]
const doc = { pageCount: 100 }

describe('chunked reading parts (18.61 TKN-008)', () => {
  it('overlap_refused_names_a_b', () => {
    const edited = [{ ...parts[0]!, end: 35 }, parts[1]!, parts[2]!]
    const check = splitDocument(doc, edited)
    expect(check.ok).toBe(false)
    expect(check.problems).toEqual([{ code: 'overlap', parts: ['A', 'B'] }])
    expect(problemNotice(check.problems[0]!, edited, 100)).toEqual({
      key: 'l7c.chunks.overlap',
      params: { a: 'A', b: 'B' },
    })
  })

  it('overlap_trimmed_when_the_reader_asks_for_it', () => {
    const edited = [{ ...parts[0]!, end: 35 }, parts[1]!, parts[2]!]
    const check = splitDocument(doc, edited, { overlap: 'trim' })
    expect(check.ok).toBe(true)
    expect(check.parts[1]).toEqual({ id: 'B', name: 'B', start: 36, end: 70 })
  })

  it('gap_notice_61_to_70', () => {
    const edited = [parts[0]!, { ...parts[1]!, end: 60 }, parts[2]!]
    const check = splitDocument(doc, edited)
    // A gap is allowed to be saved: the notice offers a part, it does not block.
    expect(check.ok).toBe(true)
    expect(findGaps(edited, 100)).toEqual([{ start: 61, end: 70 }])
    expect(gapNotices(edited, 100)).toEqual([
      { key: 'l7c.chunks.gap', params: { from: '61', to: '70' } },
    ])
  })

  it('a_single_page_gap_is_worded_for_one_page', () => {
    const edited = [parts[0]!, parts[1]!, { ...parts[2]!, start: 72 }]
    expect(gapNotices(edited, 100)).toEqual([{ key: 'l7c.chunks.gapOne', params: { page: '71' } }])
  })

  it('out_of_range_refused', () => {
    const below = splitDocument(doc, [{ id: 'A', name: 'A', start: 0, end: 10 }])
    expect(below.problems).toEqual([{ code: 'out_of_range', id: 'A', start: 0, end: 10 }])
    const above = splitDocument(doc, [{ id: 'A', name: 'A', start: 90, end: 120 }])
    expect(above.problems).toEqual([{ code: 'out_of_range', id: 'A', start: 90, end: 120 }])
    expect(problemNotice(above.problems[0]!, above.parts, 100)).toEqual({
      key: 'l7c.chunks.outOfRange',
      params: { name: 'A', pages: '100' },
    })
  })

  it('bad_range_refused', () => {
    const check = splitDocument(doc, [{ id: 'A', name: 'A', start: 40, end: 20 }])
    expect(check.problems).toEqual([{ code: 'bad_range', id: 'A', start: 40, end: 20 }])
  })

  it('a_broken_range_is_reported_before_an_overlap_is_trimmed', () => {
    const check = splitDocument(
      doc,
      [
        { id: 'A', name: 'A', start: 1, end: 30 },
        { id: 'B', name: 'B', start: 25, end: 120 },
      ],
      { overlap: 'trim' },
    )
    expect(check.ok).toBe(false)
    expect(check.problems.map((problem) => problem.code)).toEqual(['out_of_range'])
    expect(check.parts[1]).toEqual({ id: 'B', name: 'B', start: 25, end: 120 })
  })

  it('progress_page_45_values', () => {
    const progress = partProgress(parts, 45, 100)
    expect(progress.parts.map((row) => row.percent)).toEqual([100, 37.5, 0])
    expect(progress.total).toBe(45)
    expect(progress.parts.map((row) => roundPercent(row.percent))).toEqual([100, 38, 0])
    expect(roundPercent(progress.total)).toBe(45)
  })

  it('highlight_stays_in_b', () => {
    expect(partOfPage(parts, 40)?.id).toBe('B')
    const afterEdit = [{ ...parts[0]!, end: 25 }, parts[1]!, parts[2]!]
    expect(partOfPage(afterEdit, 40)?.id).toBe('B')
  })

  it('later_split_wins_keeps_version', () => {
    const local = { parts, at: 1_000 }
    const remote = { parts: [parts[0]!, parts[1]!], at: 5_000 }
    const merged = laterSplit(local, remote)
    expect(merged.parts).toHaveLength(2)
    expect(merged.version).toBe(local)
    // A tie keeps what is already there rather than inventing a winner.
    expect(laterSplit(local, { parts: [parts[0]!], at: 1_000 }).version).toBeNull()
  })

  it('validateRanges_accepts_the_fixture_unchanged', () => {
    const check = validateRanges(parts, 100)
    expect(check.ok).toBe(true)
    expect(check.problems).toEqual([])
    expect(check.parts.map((part) => part.id)).toEqual(['A', 'B', 'C'])
  })
})
