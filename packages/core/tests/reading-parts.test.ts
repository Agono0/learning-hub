import { describe, expect, it } from 'vitest'
import {
  describeError,
  editRange,
  gaps,
  gapNotice,
  partAt,
  partProgress,
  resolveSplitVersions,
  splitDocument,
  validateRanges,
  type PageRange,
} from '../src/chunks/split'
import { groupByPart } from '../src/chunks/highlights'
import { exportFiles } from '../src/chunks/export'

// The fixture the entry names: a 100 page document split into A 1 to 30, B 31 to 70, C 71 to 100.
const ABC: PageRange[] = [
  { id: 'a', name: 'A', start: 1, end: 30 },
  { id: 'b', name: 'B', start: 31, end: 70 },
  { id: 'c', name: 'C', start: 71, end: 100 },
]

describe('splitting a reading (TKN-001)', () => {
  it('keeps the parts in page order whatever order they arrive in', () => {
    const result = splitDocument(100, [ABC[2]!, ABC[0]!, ABC[1]!])
    expect(result.ok).toBe(true)
    if (result.ok) expect(result.parts.map((part) => part.name)).toEqual(['A', 'B', 'C'])
  })

  it('does not apply a bad set partly', () => {
    expect(splitDocument(100, [ABC[0]!, { id: 'x', name: 'X', start: 20, end: 25 }]).ok).toBe(false)
  })

  it('refuses a set with a duplicate id', () => {
    const errors = validateRanges([ABC[0]!, { ...ABC[0]!, name: 'A again' }], 100)
    expect(errors.map((error) => error.code)).toContain('duplicate_id')
  })
})

describe('the eight contract cases (TKN-008)', () => {
  it('overlap_refused_names_a_b', () => {
    const outcome = editRange(ABC, { ...ABC[0]!, end: 35 })
    expect(outcome.ok).toBe(false)
    if (outcome.ok) return
    expect(outcome.error.code).toBe('overlap')
    expect(outcome.error.parts).toEqual(['A', 'B'])
    expect(describeError(outcome.error)).toBe('overlap:A,B')
  })

  it('gap_notice_61_to_70', () => {
    const outcome = editRange(ABC, { ...ABC[1]!, end: 60 })
    expect(outcome.ok).toBe(true)
    if (!outcome.ok) return
    expect(gaps(outcome.parts, 100)).toEqual([{ start: 61, end: 70 }])
    expect(gapNotice(gaps(outcome.parts, 100))).toEqual({ key: 'l6.chunks.gap', from: 61, to: 70 })
    expect(gapNotice(gaps(ABC, 100))).toBeNull()
  })

  it('out_of_range_refused', () => {
    expect(validateRanges([{ id: 'a', name: 'A', start: 0, end: 10 }], 100)).toEqual([
      { code: 'out_of_range', parts: ['A'] },
    ])
    expect(validateRanges([{ id: 'a', name: 'A', start: 90, end: 120 }], 100)).toEqual([
      { code: 'out_of_range', parts: ['A'] },
    ])
  })

  it('bad_range_refused', () => {
    expect(validateRanges([{ id: 'a', name: 'A', start: 20, end: 10 }], 100)).toEqual([
      { code: 'bad_range', parts: ['A'] },
    ])
  })

  it('progress_page_45_values', () => {
    const view = partProgress(ABC, 45, 100)
    expect(view.parts.map((part) => part.percent)).toEqual([100, 38, 0])
    expect(view.parts[1]!.fraction).toBeCloseTo(15 / 40, 6)
    expect(view.total.percent).toBe(45)
  })

  it('highlight_stays_in_b', () => {
    const highlight = { id: 'h1', page: 40, text: 'the cell divides' }
    const edited = editRange(ABC, { ...ABC[0]!, end: 25 })
    expect(edited.ok).toBe(true)
    if (!edited.ok) return
    expect(partAt(edited.parts, 40)?.name).toBe('B')
    const groups = groupByPart(edited.parts, [highlight])
    expect(groups.find((group) => group.name === 'B')!.count).toBe(1)
  })

  it('later_split_wins_keeps_version', () => {
    const early = { at: '2026-12-02T10:00:00.000Z', parts: ABC }
    const late = { at: '2026-12-02T10:00:05.000Z', parts: [ABC[0]!, { ...ABC[1]!, start: 25 }] }
    const resolved = resolveSplitVersions([early, late])
    expect(resolved.current).toBe(late)
    expect(resolved.history).toEqual([early])
  })

  it('export_three_named_files', () => {
    const files = exportFiles(ABC, { title: 'Week 1' })
    expect(files.map((file) => file.filename)).toEqual([
      'A (pp. 1-30).md',
      'B (pp. 31-70).md',
      'C (pp. 71-100).md',
    ])
  })
})
