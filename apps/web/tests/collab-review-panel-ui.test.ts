/**
 * The co-editing review panel rendered to static markup: conflicts and undo groups together, the
 * empty state a page shows before either store has anything, and Arabic.
 */
import { describe, expect, it } from 'vitest'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createTranslator } from '@learning-hub/core/i18n'
import { stripIsolates } from '@learning-hub/core/i18n/isolate'
import type { ConflictEntry, UndoEntry } from '@learning-hub/core/collaborative'
import { CollabReviewPanel } from '../src/components/collab/CollabReviewPanel'

const en = createTranslator('en').t
const ar = createTranslator('ar').t
const conflict: ConflictEntry = {
  rowId: 'r1',
  field: 'title',
  losingValue: 'old',
  winningValue: 'new',
  authorId: 'a',
  at: 1_700_000_000_000,
}
const undo: UndoEntry = {
  id: '1',
  blockId: 'b1',
  before: '',
  after: 'third',
  at: 1_700_000_000_000,
}
const html = (facts: { conflicts: ConflictEntry[]; undo: UndoEntry[] } | null, t = en) =>
  renderToStaticMarkup(React.createElement(CollabReviewPanel, { facts, t }))

describe('CollabReviewPanel', () => {
  it('shows both sections with facts', () => {
    const out = html({ conflicts: [conflict], undo: [undo] })
    expect(out).toContain('data-testid="collab-review"')
    expect(out).toContain('Co-editing review')
    expect(out).toContain('Kept: new')
    expect(out).toContain('Latest: third')
  })

  it('leaves the conflicts section out when there is nothing to show', () => {
    const out = html(null)
    expect(out).not.toContain('data-testid="conflict-log"')
    expect(out).not.toContain('No conflicts on this page.')
    expect(out).toContain('Nothing to undo yet.')
  })

  it('leaves the conflicts section out when only undo has entries', () => {
    const out = html({ conflicts: [], undo: [undo] })
    expect(out).not.toContain('data-testid="conflict-log"')
    expect(out).toContain('Latest: third')
  })

  it('speaks Arabic without leaving a key on screen', () => {
    // Interpolated values are wrapped in FSI/PDI (invisible) so a Latin name keeps its direction
    // inside Arabic chrome; strip them to compare the words.
    const out = stripIsolates(html({ conflicts: [conflict], undo: [undo] }, ar))
    expect(out).toContain('مراجعة التحرير المشترك')
    expect(out).toContain('المحتفظ به: new')
    expect(out).not.toContain('collab.review')
    expect(out).not.toContain('collab.conflict')
    expect(out).not.toContain('collab.undo')
  })
})
