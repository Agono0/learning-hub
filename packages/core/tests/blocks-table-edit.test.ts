import { describe, expect, it } from 'vitest'
import { TABLE_LIMITS } from '../src/blocks/table'
import {
  editGfmTable,
  nextAlign,
  readGfmTable,
  tableEditLimits,
  writeGfmTable,
} from '../src/blocks/table-edit'
import { ar } from '../src/i18n/catalogs/ar'

const T = ['| Name | Count |', '| :--- | ---: |', '| apples | 3 |', '| pears | 5 |'].join('\n')

describe('table edit', () => {
  it('reads cells with the header as row 0 and round-trips with alignment', () => {
    const t = readGfmTable(T)!
    expect(t.data.cells).toEqual([
      ['Name', 'Count'],
      ['apples', '3'],
      ['pears', '5'],
    ])
    expect(t.align).toEqual(['start', 'end'])
    expect(writeGfmTable(t)).toBe(T)
    expect(readGfmTable('just text')).toBeNull()
  })

  it('sets a cell and escapes pipes and newlines', () => {
    const out = editGfmTable(T, { op: 'cell', row: 1, col: 0, value: 'a|b\nc' })
    expect(out).toContain('| a\\|b c | 3 |')
    expect(readGfmTable(out)!.data.cells[1]![0]).toBe('a|b c')
  })

  it('inserts rows below the header only and deletes body rows only', () => {
    expect(readGfmTable(editGfmTable(T, { op: 'insertRow', at: 0 }))!.data.cells[1]).toEqual([
      '',
      '',
    ])
    expect(editGfmTable(T, { op: 'deleteRow', at: 0 })).toBe(T)
    expect(readGfmTable(editGfmTable(T, { op: 'deleteRow', at: 1 }))!.data.cells).toHaveLength(2)
    expect(editGfmTable(T, { op: 'moveRow', from: 0, to: 1 })).toBe(T)
    expect(
      readGfmTable(editGfmTable(T, { op: 'moveRow', from: 2, to: 1 }))!.data.cells[1]![0],
    ).toBe('pears')
  })

  it('keeps alignment attached to its column through insert, delete and move', () => {
    const ins = readGfmTable(editGfmTable(T, { op: 'insertCol', at: 1 }))!
    expect(ins.align).toEqual(['start', null, 'end'])
    const del = readGfmTable(editGfmTable(T, { op: 'deleteCol', at: 0 }))!
    expect(del.align).toEqual(['end'])
    expect(del.data.cells[0]).toEqual(['Count'])
    const mv = readGfmTable(editGfmTable(T, { op: 'moveCol', from: 0, to: 1 }))!
    expect(mv.data.cells[0]).toEqual(['Count', 'Name'])
    expect(mv.align).toEqual(['end', 'start'])
  })

  it('refuses to delete the last column and sets alignment', () => {
    const one = '| A |\n| --- |\n| x |'
    expect(editGfmTable(one, { op: 'deleteCol', at: 0 })).toBe(one)
    expect(readGfmTable(editGfmTable(T, { op: 'align', col: 0, align: 'center' }))!.align[0]).toBe(
      'center',
    )
    expect(editGfmTable(T, { op: 'align', col: 9, align: 'center' })).toBe(T)
    expect([null, 'start', 'center', 'end'].map((a) => nextAlign(a as never))).toEqual([
      'start',
      'center',
      'end',
      null,
    ])
  })

  it('stops at the row and column limits', () => {
    const wide = writeGfmTable({
      data: {
        headerRow: true,
        headerCol: false,
        cells: [Array.from({ length: TABLE_LIMITS.cols }, () => 'h')],
      },
      align: [],
    })
    expect(tableEditLimits(wide)!.canAddCol).toBe(false)
    expect(editGfmTable(wide, { op: 'insertCol', at: 0 })).toBe(wide)
    expect(tableEditLimits(T)!.canDeleteRow(0)).toBe(false)
    expect(tableEditLimits(T)!.canDeleteRow(2)).toBe(true)
  })

  it('has Arabic text for every table editor string', () => {
    for (const k of ['cell', 'addRow', 'addCol', 'deleteRow', 'deleteCol', 'align'])
      expect(ar[`editor.render.table.${k}`]).toMatch(/[\u0600-\u06FF]/)
  })
})
