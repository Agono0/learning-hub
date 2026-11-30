import { readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

/**
 * DBS-331 wiring: a grouped table renders group headers with their rows, a
 * header collapses its group, and the keyboard walks the rows as they are shown.
 */

const here = dirname(fileURLToPath(import.meta.url))
const table = readFileSync(
  join(resolve(here, '..'), 'src/components/databases/DatabaseTable.tsx'),
  'utf8',
)

describe('grouped grid', () => {
  it('lays the rows out through the core helper', () => {
    expect(table).toContain('groupedGridRows(result, collapsed)')
    expect(table).toContain('groupId(item.key)')
    expect(table).toContain('groupedRows.map((item, index) =>')
  })

  it('shows a header per group with its row count', () => {
    expect(table).toContain('scope="colgroup"')
    expect(table).toContain('({item.count})')
    expect(table).toContain('<bdi>{item.label}</bdi>')
  })

  it('collapses and expands a group from its header', () => {
    expect(table).toContain('aria-expanded={!collapsed.includes(groupId(item.key))}')
    expect(table).toContain('setCollapsed((keys) =>')
  })

  it('draws every row with the same renderer, grouped or not', () => {
    expect(table).toContain('renderRow(item.row, index,')
    expect(table).toContain('renderRow(row, start + index)')
    expect(table.match(/const renderRow =/g)).toHaveLength(1)
  })

  it('moves the keyboard along the rows as they are shown', () => {
    expect(table).toContain('const visualRowIds = groupedRows')
    expect(table).toContain('nextGridCell(\n      visualRowIds,')
  })

  it('selects a whole group from its header', () => {
    expect(table).toContain('selectGroup?: (rowIds: string[], checked: boolean) => void')
    expect(table).toContain(
      'onChange={(e) => selectGroup(groupRowIds(item.key), e.target.checked)}',
    )
    expect(table).toContain('checked={groupRowIds(item.key).every((id) => selected.includes(id))}')
  })

  it('adds a row straight into a group', () => {
    expect(table).toContain('createRow?: (group: { propertyId: string; value: CellValue } | null)')
    expect(table).toContain('groupCellValue(groupProperty, key)')
    expect(table).toContain(
      'drop.value === null ? null : { propertyId: groupProperty.id, value: drop.value }',
    )
    expect(table).toContain("t('database.grid.addRow')")
  })

  it('does not pad rows it is not virtualizing', () => {
    expect(table).toContain('{!groupedRows && before > 0 && (')
    expect(table).toContain('{!groupedRows && after > 0 && (')
  })
})
