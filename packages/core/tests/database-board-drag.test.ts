import { describe, expect, it } from 'vitest'
import {
  boardDropValue,
  boardRowKey,
  groupCellValue,
  isBoardDropTarget,
  type DatabaseProperty,
  type DatabaseRow,
} from '../src/databases/index'

/**
 * DBS-315: a board drop is a cell edit on the view's group property.
 */

const property = (
  type: DatabaseProperty['type'],
  config: DatabaseProperty['config'] = {},
): DatabaseProperty => ({
  id: '00000000000000000000000001',
  name: 'Stage',
  type,
  config,
  position: 'V',
  deletedAt: null,
})

const row = (values: Record<string, unknown>): DatabaseRow =>
  ({ id: 'r1', pageId: 'p1', title: 'Card', values }) as unknown as DatabaseRow

const options = [
  { id: 'a', label: 'Reading', color: 'blue' },
  { id: 'b', label: 'Done', color: 'green' },
]

describe('board drag', () => {
  it('sets the option id on a select column', () => {
    expect(boardDropValue(property('select', { options }), 'b', row({}))).toEqual({ value: 'b' })
  })

  it('clears the property in the no-value column', () => {
    expect(boardDropValue(property('select', { options }), null, row({}))).toEqual({ value: null })
  })

  it('adds the option to a multi_select column without dropping the ones already there', () => {
    const p = property('multi_select', { options })
    expect(boardDropValue(p, 'b', row({ '00000000000000000000000001': ['a'] }))).toEqual({
      value: ['a', 'b'],
    })
    expect(boardDropValue(p, 'a', row({ '00000000000000000000000001': ['a'] }))).toEqual({
      value: ['a'],
    })
  })

  it('reads a checkbox column from its group key', () => {
    expect(boardDropValue(property('checkbox'), 'true', row({}))).toEqual({ value: true })
    expect(boardDropValue(property('checkbox'), 'false', row({}))).toEqual({ value: false })
  })

  it('refuses a column whose group key is not a value', () => {
    for (const type of ['date', 'number', 'created_time', 'edited_time', 'title'] as const) {
      expect(isBoardDropTarget(property(type))).toBe(false)
      expect(boardDropValue(property(type), 'x', row({}))).toBeNull()
    }
  })

  it('reports the key a row sits in now', () => {
    const p = property('select', { options })
    expect(boardRowKey(p, row({ '00000000000000000000000001': 'a' }))).toBe('a')
    expect(boardRowKey(p, row({}))).toBe('')
    expect(
      boardRowKey(
        property('multi_select', { options }),
        row({ '00000000000000000000000001': ['b'] }),
      ),
    ).toBe('b')
  })
})

describe('group create', () => {
  it('gives a new row the group value', () => {
    expect(groupCellValue(property('select', { options }), 'b')).toEqual({ value: 'b' })
    expect(groupCellValue(property('text'), 'Notes')).toEqual({ value: 'Notes' })
    expect(groupCellValue(property('checkbox'), 'true')).toEqual({ value: true })
    expect(groupCellValue(property('multi_select', { options }), 'a')).toEqual({ value: ['a'] })
  })

  it('leaves the property empty in the no-value group', () => {
    expect(groupCellValue(property('select', { options }), null)).toEqual({ value: null })
  })

  it('refuses a group property that is not a value', () => {
    expect(groupCellValue(property('date'), '2026-11-29')).toBeNull()
    expect(groupCellValue(property('created_time'), 'x')).toBeNull()
  })
})
