import { describe, expect, it } from 'vitest'
import { en as enLane } from '@learning-hub/core/i18n/catalogs/lanes/l3-designer-settings'
import { ar as arLane } from '@learning-hub/core/i18n/catalogs/lanes/l3-designer-settings.ar'
import {
  COLUMN_LABEL_KEYS,
  builtinColumnKey,
  columnLabel,
} from '../src/lib/board-column-labels'

/**
 * The board's built-in column headings (#8409).
 *
 * A heading was rendering English inside an Arabic board while the rule sentence under it was
 * Arabic, because the header reads the chip id first and the map only knew the column id. These
 * tests hold the three id spaces core and the page actually build, and hold every mapped key to a
 * real catalog entry so a typo fails here instead of on a screen.
 */

const t = (key: string) => key

const kanban = ['none', 'low', 'medium', 'high', 'done']
const quadrants = ['q1', 'q2', 'q3', 'q4']

describe('built-in column labels', () => {
  it.each(kanban)('names the kanban %s column from the catalog', (priority) => {
    expect(columnLabel(t, `kanban-${priority}`, 'Backlog')).toBe(`boards.column.${priority}`)
    expect(columnLabel(t, `builtin:kanban:${priority}`, 'Backlog')).toBe(
      `boards.column.${priority}`,
    )
  })

  it.each(quadrants)('names the eisenhower %s quadrant from the catalog', (q) => {
    expect(columnLabel(t, `eisenhower-${q}`, 'Do now')).toBe(`boards.column.${q}`)
    expect(columnLabel(t, `builtin:eisenhower:${q}`, 'Do now')).toBe(`boards.column.${q}`)
  })

  it('keeps a custom view column as the person named it', () => {
    expect(columnLabel(t, 'custom-3-c0', 'Waiting on legal')).toBe('Waiting on legal')
    expect(builtinColumnKey('custom-3-c0')).toBeNull()
  })

  it('names a saved preset column from the catalog', () => {
    expect(columnLabel(t, 'preset:overdue', 'Overdue')).toBe('boards.column.overdue')
  })

  it('maps every key to a catalog entry in both locales', () => {
    for (const [id, key] of Object.entries(COLUMN_LABEL_KEYS)) {
      expect(enLane[key], `${id} -> ${key} (en)`).toBeTypeOf('string')
      expect(arLane[key], `${id} -> ${key} (ar)`).toBeTypeOf('string')
    }
  })
})
