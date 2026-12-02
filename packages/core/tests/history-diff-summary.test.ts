/**
 * HIS-025 rule 7: a diff over 5,000 changed blocks answers counts and a download instead of the
 * entries. The counts stay complete, so the panel can say how big the change was.
 */
import { describe, expect, it } from 'vitest'
import { textToRuns } from '../src/blocks/text'
import {
  MAX_RENDERED_DIFF_BLOCKS,
  diffSummary,
  diffVersions,
  isHugeDiff,
  trimHugeDiff,
  type StoredBlock,
} from '../src/history/index'

function block(id: string, text: string, position: string): StoredBlock {
  return {
    id,
    pageId: 'p',
    parentId: null,
    type: 'paragraph',
    props: {},
    text: textToRuns(text),
    position,
    createdAt: 1,
    updatedAt: 1,
    deletedAt: null,
  }
}

/** `count` blocks whose text changed from `before` to `after`, under the same ids. */
function changedPair(count: number): [StoredBlock[], StoredBlock[]] {
  const ids = Array.from({ length: count }, (_, i) => `b${i}`)
  return [
    ids.map((id, i) => block(id, `before ${i}`, String(i))),
    ids.map((id, i) => block(id, `after ${i}`, String(i))),
  ]
}

describe('diffSummary (HIS-025 rule 7)', () => {
  it('counts every section, the formatting-only subset and the touched total', () => {
    const older = [
      block('keep', 'same', '1'),
      block('gone', 'removed', '2'),
      block('edit', 'before', '3'),
      block('styled', 'plain', '4'),
    ]
    const newer = [
      block('keep', 'same', '1'),
      block('new', 'added', '2'),
      block('edit', 'after', '3'),
      { ...block('styled', 'plain', '4'), props: { bold: true } },
    ]
    const summary = diffSummary(diffVersions(older, newer))
    expect(summary).toEqual({
      added: 1,
      removed: 1,
      moved: 0,
      changed: 2,
      unchanged: 1,
      formattingOnly: 1,
      touched: 4,
    })
  })

  it('renders a diff exactly at the limit', () => {
    const diff = diffVersions(...changedPair(MAX_RENDERED_DIFF_BLOCKS))
    expect(isHugeDiff(diff)).toBe(false)
    const trimmed = trimHugeDiff(diff)
    expect(trimmed.truncated).toBe(false)
    expect(trimmed.diff.changed).toHaveLength(MAX_RENDERED_DIFF_BLOCKS)
    expect(trimmed.summary.touched).toBe(MAX_RENDERED_DIFF_BLOCKS)
  })

  it('summarizes one block past the limit and keeps the counts', () => {
    const diff = diffVersions(...changedPair(MAX_RENDERED_DIFF_BLOCKS + 1))
    expect(isHugeDiff(diff)).toBe(true)
    const trimmed = trimHugeDiff(diff)
    expect(trimmed.truncated).toBe(true)
    expect(trimmed.diff).toEqual({ added: [], removed: [], moved: [], changed: [], unchanged: 0 })
    expect(trimmed.summary.changed).toBe(MAX_RENDERED_DIFF_BLOCKS + 1)
    expect(trimmed.summary.touched).toBe(MAX_RENDERED_DIFF_BLOCKS + 1)
  })

  it('counts additions and removals toward the limit, not only edits', () => {
    const older: StoredBlock[] = []
    const newer = Array.from({ length: MAX_RENDERED_DIFF_BLOCKS + 1 }, (_, i) =>
      block(`new${i}`, `added ${i}`, String(i)),
    )
    const trimmed = trimHugeDiff(diffVersions(older, newer))
    expect(trimmed.truncated).toBe(true)
    expect(trimmed.summary.added).toBe(MAX_RENDERED_DIFF_BLOCKS + 1)
  })
})
