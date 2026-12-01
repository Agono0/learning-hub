import { describe, expect, it } from 'vitest'
import {
  UNDO_WINDOW_MS,
  canUndo,
  diffValues,
  summarizeChanges,
  summaryLines,
  undoChanges,
} from '../src/discover/summary'

const before = { 'appearance.font-scale': 1, 'language.locale': 'en' }

describe('settings change summary', () => {
  it('lists only the settings that changed', () => {
    const after = { 'appearance.font-scale': 1.4, 'language.locale': 'en' }
    expect(diffValues(before, after)).toEqual([{ id: 'appearance.font-scale', from: 1, to: 1.4 }])
  })

  it('says nothing changed when nothing did', () => {
    expect(summarizeChanges(before, { ...before }, 1000).changes).toEqual([])
  })

  it('names one change and many changes differently', () => {
    const one = summarizeChanges(before, { ...before, 'appearance.font-scale': 1.4 }, 1000)
    expect(one.announcementKey).toBe('a11y.summary.one')
    const many = summarizeChanges(
      before,
      { 'appearance.font-scale': 1.4, 'language.locale': 'ar' },
      1000,
    )
    expect(many.announcementKey).toBe('a11y.summary.many')
    expect(summaryLines(many)).toEqual(['appearance.font-scale', 'language.locale'])
  })

  it('undoes inside the window and refuses after it', () => {
    const summary = summarizeChanges(before, { ...before, 'appearance.font-scale': 1.4 }, 1000)
    expect(canUndo(summary, 1000 + UNDO_WINDOW_MS)).toBe(true)
    expect(
      undoChanges({ ...before, 'appearance.font-scale': 1.4 }, summary, 2000)[
        'appearance.font-scale'
      ],
    ).toBe(1)
    expect(canUndo(summary, 1000 + UNDO_WINDOW_MS + 1)).toBe(false)
    expect(
      undoChanges({ ...before, 'appearance.font-scale': 1.4 }, summary, 999999)[
        'appearance.font-scale'
      ],
    ).toBe(1.4)
  })

  it('leaves a later unrelated change alone when undoing', () => {
    const summary = summarizeChanges(before, { ...before, 'appearance.font-scale': 1.4 }, 1000)
    const now = { 'appearance.font-scale': 1.4, 'language.locale': 'ar' }
    const undone = undoChanges(now, summary, 1500)
    expect(undone['language.locale']).toBe('ar')
    expect(undone['appearance.font-scale']).toBe(1)
  })
})
