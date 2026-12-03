import { describe, expect, it } from 'vitest'
import { buildOutline } from '../src/outline/build'
import {
  collapsedFor,
  currentEntryId,
  outlinePaneSide,
  rememberCollapsed,
  toggleCollapsed,
  treeRows,
  visibleRows,
} from '../src/outline/pane'
import { PDF_ITEMS } from '../src/outline/fixtures'

const built = buildOutline({ kind: 'pdf', items: PDF_ITEMS })
if (built.kind !== 'outline') throw new Error('outline')
const entries = built.entries
const partOne = entries.find((e) => e.title === 'Part one')

describe('contents pane (OTL-002)', () => {
  it('marks the heading the reader is inside, and nothing before the first one', () => {
    expect(currentEntryId(entries, 12)).toBe(entries.find((e) => e.title === 'Chapter one')?.id)
    expect(currentEntryId(entries, 45)).toBe(entries.find((e) => e.title === 'Chapter two')?.id)
    expect(currentEntryId(entries, null)).toBeNull()
    expect(currentEntryId(entries, 0)).toBeNull()
  })

  it('collapses a level and hides what is under it, and expands it again', () => {
    if (partOne === undefined) throw new Error('part')
    const collapsed = toggleCollapsed([], partOne.id)
    expect(collapsed).toEqual([partOne.id])
    const hidden = visibleRows(entries, collapsed)
    expect(hidden.some((e) => e.title === 'Chapter one')).toBe(false)
    expect(hidden.some((e) => e.title === 'Notes')).toBe(true)
    expect(visibleRows(entries, toggleCollapsed(collapsed, partOne.id))).toHaveLength(
      entries.length,
    )
  })

  it('exposes the rows as a tree, with level, position and expansion', () => {
    if (partOne === undefined) throw new Error('part')
    const rows = treeRows(entries, [partOne.id])
    const row = rows.find((r) => r.id === partOne.id)
    expect(row).toMatchObject({ role: 'treeitem', level: 2, posinset: 2, expanded: false })
    expect(rows[0]).toMatchObject({ level: 1, posinset: 1, setsize: 1 })
    expect(rows.every((r) => r.role === 'treeitem')).toBe(true)
  })

  it('remembers the collapsed levels per document', () => {
    const state = rememberCollapsed({}, 'doc-1', ['a', 'b'])
    expect(collapsedFor(state, 'doc-1')).toEqual(['a', 'b'])
    expect(collapsedFor(state, 'doc-2')).toEqual([])
  })

  it('puts the pane on the side reading starts from', () => {
    expect(outlinePaneSide('ltr')).toBe('right')
    expect(outlinePaneSide('rtl')).toBe('left')
  })
})
