import { describe, expect, it } from 'vitest'
import {
  DEFAULT_RETENTION_POLICY,
  diffVersions,
  isLowering,
  isOutsideWindow,
  normalizeRetentionPolicy,
  planRetention,
  wordDiff,
  type StoredBlock,
} from '../src/history/index'

const DAY = 86_400_000
const NOW = 1_800_000_000_000
const row = (version: number, age: number, extra: object = {}) => ({
  version,
  createdAt: NOW - age * DAY,
  pinned: false,
  reason: 'save' as const,
  ...extra,
})

describe('retention policy', () => {
  it('keeps forever when the age limit is null', () => {
    const rows = [row(1, 900, { reason: 'baseline' }), row(2, 800), row(3, 1)]
    expect(planRetention(rows, NOW, { maxAgeDays: null, maxVersions: 200 })).toEqual([])
  })
  it('applies 30 and 365 day windows', () => {
    const rows = [row(1, 900, { reason: 'baseline' }), row(2, 100), row(3, 40), row(4, 1)]
    expect(planRetention(rows, NOW, { maxAgeDays: 30, maxVersions: 200 })).toEqual([2, 3])
    expect(planRetention(rows, NOW, { maxAgeDays: 365, maxVersions: 200 })).toEqual([])
  })
  it('defaults to 90 days and 200 versions', () => {
    expect(planRetention([row(1, 1), row(2, 100), row(3, 1)], NOW)).toEqual([2])
    expect(DEFAULT_RETENTION_POLICY).toEqual({ maxAgeDays: 90, maxVersions: 200 })
  })
  it('never removes pinned versions even under a short window', () => {
    const rows = [row(1, 500, { reason: 'baseline' }), row(2, 500, { pinned: true }), row(3, 1)]
    expect(planRetention(rows, NOW, { maxAgeDays: 30, maxVersions: 10 })).toEqual([])
  })
  it('normalizes bad input to the default and detects lowering', () => {
    expect(normalizeRetentionPolicy({ maxAgeDays: 45, maxVersions: 5 })).toEqual(
      DEFAULT_RETENTION_POLICY,
    )
    expect(
      isLowering({ maxAgeDays: 365, maxVersions: 200 }, { maxAgeDays: 30, maxVersions: 200 }),
    ).toBe(true)
    expect(
      isLowering({ maxAgeDays: 30, maxVersions: 200 }, { maxAgeDays: null, maxVersions: 200 }),
    ).toBe(false)
    expect(
      isLowering({ maxAgeDays: null, maxVersions: 200 }, { maxAgeDays: 365, maxVersions: 200 }),
    ).toBe(true)
    expect(isOutsideWindow(NOW - 100 * DAY, NOW, DEFAULT_RETENTION_POLICY)).toBe(true)
    expect(isOutsideWindow(NOW - 100 * DAY, NOW, { maxAgeDays: null, maxVersions: 200 })).toBe(
      false,
    )
  })
})

describe('word diff and formatting-only changes', () => {
  it('marks added and removed words', () => {
    const spans = wordDiff('the quick fox', 'the slow fox')
    expect(spans.filter((s) => s.op === 'remove').map((s) => s.text)).toEqual(['quick'])
    expect(spans.filter((s) => s.op === 'add').map((s) => s.text)).toEqual(['slow'])
  })
  it('does not split Arabic words', () => {
    const spans = wordDiff('مرحبا بالعالم', 'مرحبا بالجميع')
    expect(spans.filter((s) => s.op === 'remove').map((s) => s.text.trim())).toEqual(['بالعالم'])
  })
  it('labels a props-only change as formatting and a text change with word spans', () => {
    const block = (props: object, text: string): StoredBlock => ({
      id: 'b1',
      type: 'paragraph',
      parentId: null,
      position: 'a',
      props,
      text: [{ t: text }],
    })
    const fmt = diffVersions([block({ bold: false }, 'Same')], [block({ bold: true }, 'Same')])
    expect(fmt.changed[0]?.formattingOnly).toBe(true)
    const edit = diffVersions([block({}, 'One two')], [block({}, 'One three')])
    expect(edit.changed[0]?.formattingOnly).toBeUndefined()
    expect(edit.changed[0]?.words?.some((s) => s.op === 'add')).toBe(true)
  })
})
