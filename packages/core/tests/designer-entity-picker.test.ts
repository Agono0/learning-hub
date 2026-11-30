import { describe, expect, it } from 'vitest'
import {
  PICKER_SERVER_THRESHOLD,
  addRecent,
  normalizeArabic,
  optionBadge,
  pickerNeedsServer,
  pickerOptions,
  selectionState,
  type PickerOption,
} from '../src/designer/entity-picker'

const options: PickerOption[] = [
  { id: 'db-1', kind: 'database', name: 'Tasks', nameAr: 'المهام' },
  { id: 'db-2', kind: 'database', name: 'Notes' },
  { id: 'db-3', kind: 'database', name: 'Secret', readable: false },
  { id: 'view-1', kind: 'view', name: 'Table', parentId: 'db-1' },
  { id: 'view-2', kind: 'view', name: 'Board', parentId: 'db-1' },
  { id: 'view-3', kind: 'view', name: 'Other board', parentId: 'db-2' },
  { id: 'prop-1', kind: 'property', name: 'Due', parentId: 'db-1', type: 'date' },
  { id: 'prop-2', kind: 'property', name: 'Estimate', parentId: 'db-1', type: 'number' },
  {
    id: 'prop-3',
    kind: 'property',
    name: 'Days left',
    parentId: 'db-1',
    type: 'date',
    computed: true,
  },
]

describe('the entity pickers (DSG-601)', () => {
  it('lists only what the person can read', () => {
    const names = pickerOptions(options, { kind: 'database' }).map((row) => row.name)
    expect(names).toEqual(['Notes', 'Tasks'])
    expect(names).not.toContain('Secret')
  })

  it('limits a view picker to the chosen database, default table included', () => {
    const names = pickerOptions(options, { kind: 'view', parentId: 'db-1' }).map((row) => row.name)
    expect(names).toEqual(['Board', 'Table'])
  })

  it('limits a property picker to the property type the setting asks for', () => {
    const names = pickerOptions(options, {
      kind: 'property',
      parentId: 'db-1',
      propertyType: 'date',
    }).map((row) => row.name)
    expect(names).toEqual(['Days left', 'Due'])
  })

  it('marks a computed property read only', () => {
    const computed = options.find((row) => row.id === 'prop-3')!
    expect(optionBadge(computed)).toBe('property.computed')
    expect(optionBadge(options.find((row) => row.id === 'prop-1')!)).toBe('property')
  })

  it('searches both names, with Arabic normalized', () => {
    expect(pickerOptions(options, { kind: 'database' }, 'task').map((row) => row.id)).toEqual([
      'db-1',
    ])
    expect(pickerOptions(options, { kind: 'database' }, 'المهام').map((row) => row.id)).toEqual([
      'db-1',
    ])
    expect(normalizeArabic('أحمد')).toBe(normalizeArabic('احمد'))
    expect(normalizeArabic('ملاحظة')).toBe(normalizeArabic('ملاحظه'))
  })

  it('puts recent choices first, then names in order', () => {
    const names = pickerOptions(options, { kind: 'database' }, '', ['db-2']).map((row) => row.name)
    expect(names).toEqual(['Notes', 'Tasks'])
    const reversed = pickerOptions(options, { kind: 'database' }, '', ['db-1']).map(
      (row) => row.name,
    )
    expect(reversed).toEqual(['Tasks', 'Notes'])
  })

  it('keeps the recents short and free of repeats', () => {
    expect(addRecent(['a', 'b'], 'c')).toEqual(['c', 'a', 'b'])
    expect(addRecent(['a', 'b'], 'b')).toEqual(['b', 'a'])
    expect(addRecent(['a', 'b', 'c', 'd', 'e'], 'f')).toEqual(['f', 'a', 'b', 'c', 'd'])
  })

  it('says when the chosen entity has gone or become unreadable', () => {
    expect(selectionState(options, undefined)).toBe('none')
    expect(selectionState(options, 'db-1')).toBe('ok')
    expect(selectionState(options, 'db-3')).toBe('unavailable')
    expect(selectionState(options, 'db-gone')).toBe('unavailable')
  })

  it('switches to server search past 200 rows', () => {
    expect(pickerNeedsServer(PICKER_SERVER_THRESHOLD)).toBe(false)
    expect(pickerNeedsServer(PICKER_SERVER_THRESHOLD + 1)).toBe(true)
  })
})
