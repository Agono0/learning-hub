import { describe, expect, it } from 'vitest'
import { ignoredFilters, matchesCaptureItem, parseSearchQuery } from '../src/capture/filter-syntax'
import {
  INBOX_MERGE_UNDO_MS,
  TOAST_MS,
  TRASH_DAYS,
  toastLine,
  undoPlan,
} from '../src/capture/inbox-undo'

const item = {
  text: 'Cell respiration notes',
  tags: ['biology', 'exam'],
  sourceUrl: 'https://example.org/a',
  sourceTitle: 'Khan Academy',
  createdAt: '2026-02-10T09:00:00.000Z',
}

/** The filter bar narrows a list the page already holds; the narrowing is the behaviour. */
describe('matchesCaptureItem', () => {
  it('keeps everything when the query says nothing', () => {
    expect(matchesCaptureItem(item, parseSearchQuery(''))).toBe(true)
  })

  it('narrows by free text and by tag', () => {
    expect(matchesCaptureItem(item, parseSearchQuery('respiration'))).toBe(true)
    expect(matchesCaptureItem(item, parseSearchQuery('photosynthesis'))).toBe(false)
    expect(matchesCaptureItem(item, parseSearchQuery('tag:BIOLOGY'))).toBe(true)
    expect(matchesCaptureItem(item, parseSearchQuery('tag:chemistry'))).toBe(false)
  })

  it('narrows by date on the capture date, before exclusive and after inclusive', () => {
    expect(matchesCaptureItem(item, parseSearchQuery('before:2026-02-10'))).toBe(false)
    expect(matchesCaptureItem(item, parseSearchQuery('before:2026-02-11'))).toBe(true)
    expect(matchesCaptureItem(item, parseSearchQuery('after:2026-02-10'))).toBe(true)
    expect(matchesCaptureItem(item, parseSearchQuery('after:2026-02-11'))).toBe(false)
  })

  it('narrows by source and by whether a link is attached', () => {
    expect(matchesCaptureItem(item, parseSearchQuery('source:example.org'))).toBe(true)
    expect(matchesCaptureItem(item, parseSearchQuery('source:other.org'))).toBe(false)
    expect(matchesCaptureItem(item, parseSearchQuery('has:link'))).toBe(true)
    expect(matchesCaptureItem({ ...item, sourceUrl: null }, parseSearchQuery('has:link'))).toBe(
      false,
    )
  })

  it('drops an excluded term', () => {
    expect(matchesCaptureItem(item, parseSearchQuery('-respiration'))).toBe(false)
  })

  it('names the filters this list cannot apply instead of dropping them silently', () => {
    const parsed = parseSearchQuery('kind:note has:file tag:biology')
    const ignored = ignoredFilters(parsed).map((filter) => `${filter.key}:${filter.value}`)
    expect(ignored).toContain('kind:note')
    expect(ignored).toContain('has:file')
    expect(ignored).not.toContain('tag:biology')
    // A value the grammar itself rejects is not an ignored filter: it is a reported problem, and the
    // word is never searched as text.
    const bad = parseSearchQuery('kind:cats')
    expect(bad.filters).toHaveLength(0)
    expect(bad.problems[0]).toMatchObject({ type: 'invalid-value', key: 'kind' })
    expect(ignoredFilters(bad)).toHaveLength(0)
  })
})

/** QCP-012: the window decides what undo can do. */
describe('undoPlan windows', () => {
  const deleted = { kind: 'delete', itemId: '7', at: 1_000 } as const

  it('stops the action inside the toast window', () => {
    expect(undoPlan(deleted, 1_000 + TOAST_MS)).toEqual({ kind: 'undo-now', itemId: '7' })
  })

  it('restores from the trash after the toast and before thirty days', () => {
    expect(undoPlan(deleted, 1_000 + TOAST_MS + 1)).toEqual({
      kind: 'restore-from-trash',
      itemId: '7',
    })
    expect(undoPlan(deleted, 1_000 + TRASH_DAYS * 24 * 60 * 60 * 1000)).toEqual({
      kind: 'restore-from-trash',
      itemId: '7',
    })
  })

  it('refuses once the trash window has closed', () => {
    expect(undoPlan(deleted, 1_000 + TRASH_DAYS * 24 * 60 * 60 * 1000 + 1)).toEqual({
      kind: 'refuse',
      reason: 'window-closed',
    })
  })

  it('keeps an archive undoable at any time and a merge only for ten minutes', () => {
    expect(undoPlan({ kind: 'archive', itemId: '9', at: 1_000 }, 9_999_999_999)).toEqual({
      kind: 'undo-now',
      itemId: '9',
    })
    const merge = {
      kind: 'merge',
      itemId: '3',
      pageId: 'p1',
      at: 1_000,
      appendedBlocks: ['a', 'b'],
    } as const
    const plan = undoPlan(merge, 1_000 + INBOX_MERGE_UNDO_MS, ['b'])
    expect(plan).toMatchObject({ kind: 'split-merge', removeBlocks: ['a'], keepBlocks: ['b'] })
    expect(undoPlan(merge, 1_000 + INBOX_MERGE_UNDO_MS + 1)).toEqual({
      kind: 'refuse',
      reason: 'window-closed',
    })
  })

  it('writes the toast line for the action that can be undone', () => {
    expect(toastLine('delete')).toEqual({ template: 'capture.undo.deleted', windowMs: TOAST_MS })
    expect(toastLine('merge').windowMs).toBe(INBOX_MERGE_UNDO_MS)
  })
})
