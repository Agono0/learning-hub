/** Lesson revisions and history (LMS-061): immutability, history order, compare, restore, retention. */
import { describe, expect, it } from 'vitest'
import {
  RETENTION,
  applyRetention,
  canDelete,
  compareLines,
  editRevision,
  history,
  restore,
  saveRevision,
  type Revision,
} from '../src/authoring/revisions'

const rev = (number: number, content: string, published = false): Revision => ({
  lessonId: 'l1',
  number,
  content,
  author: 'a1',
  at: number,
  published,
})

describe('lesson revisions', () => {
  it('numbers a new revision one past the highest for that lesson', () => {
    const r = saveRevision({
      lessonId: 'l1',
      content: 'x',
      author: 'a1',
      at: 3,
      published: false,
      existing: [rev(1, 'a'), rev(2, 'b')],
    })
    expect(r.ok && r.revision.number).toBe(3)
    const other = saveRevision({
      lessonId: 'l2',
      content: 'x',
      author: 'a1',
      at: 3,
      published: false,
      existing: [rev(1, 'a'), rev(2, 'b')],
    })
    expect(other.ok && other.revision.number).toBe(1)
  })

  it('refuses to edit a published revision', () => {
    expect(editRevision(rev(2, 'old', true), 'new', 'a1', 9)).toEqual({
      ok: false,
      refused: 'immutable',
    })
    const draftEdit = editRevision(rev(3, 'old'), 'new', 'a2', 9)
    expect(draftEdit.ok && draftEdit.revision.content).toBe('new')
    expect(draftEdit.ok && draftEdit.revision.number).toBe(3)
  })

  it('lists history newest first with the word count change', () => {
    const rows = history([rev(1, 'one two'), rev(2, 'one two three four')])
    expect(rows.map((r) => r.number)).toEqual([2, 1])
    expect(rows[0]).toMatchObject({ words: 4, delta: 2 })
    expect(rows[1]).toMatchObject({ words: 2, delta: 0 })
  })

  it('compares two revisions line by line as text', () => {
    const d = compareLines('a\nb\nc', 'a\nc\nd')
    expect(d.kept).toBe(2)
    expect(d.added).toEqual(['d'])
    expect(d.removed).toEqual(['b'])
  })

  it('restoring creates a new revision and keeps the old one', () => {
    const existing = [rev(1, 'first', true), rev(2, 'second', true)]
    const restored = restore(existing[0]!, 'a2', 40, existing)
    expect(restored.number).toBe(3)
    expect(restored.content).toBe('first')
    expect(restored.published).toBe(false)
    expect(existing).toHaveLength(2)
  })

  it('drops the oldest draft past the retention limit and keeps published revisions', () => {
    const many: Revision[] = Array.from({ length: RETENTION + 3 }, (_, i) =>
      rev(i + 1, `v${i + 1}`, i % 2 === 0),
    )
    const { keep, dropped } = applyRetention(many)
    expect(keep).toHaveLength(RETENTION)
    expect(dropped).toHaveLength(3)
    expect(dropped.every((r) => !r.published)).toBe(true)
    expect(keep.some((r) => r.published && r.number === 1)).toBe(true)
  })

  it('keeps everything under the limit and offers no delete', () => {
    expect(applyRetention([rev(1, 'a')]).dropped).toEqual([])
    expect(canDelete()).toBe(false)
  })
})
