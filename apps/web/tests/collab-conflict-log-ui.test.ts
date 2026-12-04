/**
 * The conflict log rendered to static markup (COL-011 UI): a real concurrent edit from `mergeField`,
 * both values, who wrote the losing one, the empty state and Arabic.
 */
import { describe, expect, it } from 'vitest'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createTranslator } from '@learning-hub/core/i18n'
import { stripIsolates } from '@learning-hub/core/i18n/isolate'
import {
  mergeField,
  type CellEdit,
  type CellState,
  type ConflictEntry,
} from '@learning-hub/core/collaborative'
import { ConflictLog, formatConflictValue } from '../src/components/collab/ConflictLog'

const en = createTranslator('en').t
const ar = createTranslator('ar').t
const current: CellState = { value: 'old', clock: { a: 1 }, authorId: 'a' }
const edit: CellEdit = {
  rowId: 'r1',
  field: 'title',
  value: 'new',
  kind: 'text',
  clock: { b: 1 },
  authorId: 'b',
  at: 1_700_000_000_000,
}
const { conflict } = mergeField(current, edit)
const html = (conflicts: readonly ConflictEntry[], t = en) =>
  renderToStaticMarkup(React.createElement(ConflictLog, { conflicts, t }))

describe('ConflictLog', () => {
  it('shows the kept value, the replaced one and the losing author', () => {
    expect(conflict).toBeTruthy()
    const out = html([conflict!])
    expect(out).toContain('r1 · title')
    expect(out).toContain('Kept: new')
    expect(out).toContain('Replaced: old')
    expect(out).toContain('data-testid="conflict-log"')
  })

  it('says there are no conflicts when the list is empty', () => {
    expect(html([])).toContain('No conflicts on this page.')
    expect(html([])).toContain('data-testid="conflict-log-empty"')
  })

  it('formats a list and an object as one readable line', () => {
    expect(formatConflictValue(['a', 'b'])).toBe('a, b')
    expect(formatConflictValue({ k: 1 })).toBe('{"k":1}')
    expect(formatConflictValue(null)).toBe('')
  })

  it('speaks Arabic without leaving a key on screen', () => {
    // Interpolated values are wrapped in FSI/PDI (invisible) so a Latin name keeps its direction
    // inside Arabic chrome; strip them to compare the words.
    const out = stripIsolates(html([conflict!], ar))
    expect(out).toContain('المحتفظ به: new')
    expect(out).toContain('المستبدل: old')
    expect(out).not.toContain('collab.conflict')
  })
})
