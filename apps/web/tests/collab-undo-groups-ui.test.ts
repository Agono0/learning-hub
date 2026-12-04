/**
 * Undo grouped by block rendered to static markup (COL-010 UI): newest group first, counts per
 * group, the newest local edit named, the empty state and Arabic.
 */
import { describe, expect, it } from 'vitest'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createTranslator } from '@learning-hub/core/i18n'
import { stripIsolates } from '@learning-hub/core/i18n/isolate'
import { UndoStack, type UndoEntry } from '@learning-hub/core/collaborative'
import { UndoGroups, groupUndoEntries } from '../src/components/collab/UndoGroups'

const en = createTranslator('en').t
const ar = createTranslator('ar').t
const entry = (over: Partial<UndoEntry> & { id: string; blockId: string }): UndoEntry => ({
  before: '',
  after: 'text',
  at: 1_700_000_000_000,
  ...over,
})
const entries: UndoEntry[] = [
  entry({ id: '1', blockId: 'b1', after: 'first', at: 1_000 }),
  entry({ id: '2', blockId: 'b2', after: 'second', at: 2_000 }),
  entry({ id: '3', blockId: 'b1', after: 'third', at: 3_000 }),
]
const html = (list: readonly UndoEntry[], t = en) =>
  renderToStaticMarkup(React.createElement(UndoGroups, { entries: list, t }))

describe('UndoGroups', () => {
  it('groups by block, newest group first, and counts each group', () => {
    const groups = groupUndoEntries(entries)
    expect(groups.map((g) => g.blockId)).toEqual(['b1', 'b2'])
    expect(groups[0]!.entries.map((e) => e.id)).toEqual(['3', '1'])
    const out = html(entries)
    expect(out).toContain('data-testid="undo-group-b1"')
    expect(out).toContain('data-testid="undo-group-b2"')
    expect(out).toContain('2 edits')
    expect(out).toContain('Latest: third')
  })

  it('says nothing is undoable when the list is empty', () => {
    expect(html([])).toContain('Nothing to undo yet.')
  })

  it('keeps a remote operation out of the stack', () => {
    const stack = new UndoStack()
    expect(stack.record(entry({ id: 'l', blockId: 'b1' }), 'local')).toBe(true)
    expect(stack.record(entry({ id: 'r', blockId: 'b1' }), 'remote')).toBe(false)
    expect(stack.size).toBe(1)
  })

  it('speaks Arabic without leaving a key on screen', () => {
    // Interpolated values are wrapped in FSI/PDI (invisible) so a Latin name keeps its direction
    // inside Arabic chrome; strip them to compare the words.
    const out = stripIsolates(html(entries, ar))
    expect(out).toContain('التراجع حسب الفقرة')
    expect(out).toContain('الأحدث: third')
    expect(out).not.toContain('collab.undo')
  })
})
