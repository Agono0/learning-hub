import { describe, expect, it } from 'vitest'
import {
  canJump,
  groupMatches,
  searchSettings,
  suggestLabel,
  type SettingEntry,
} from '../src/designer/settings-index'

const entries: SettingEntry[] = [
  {
    widgetId: 'w-clock',
    widgetTitle: 'Clock',
    widgetTitleAr: 'الساعة',
    fieldKey: 'zone',
    label: 'Time zone',
    labelAr: 'المنطقة الزمنية',
    section: 'Display',
  },
  {
    widgetId: 'w-clock',
    widgetTitle: 'Clock',
    widgetTitleAr: 'الساعة',
    fieldKey: 'seconds',
    label: 'Show seconds',
    section: 'Display',
    advanced: true,
  },
  {
    widgetId: 'w-tasks',
    widgetTitle: 'Tasks',
    widgetTitleAr: 'المهام',
    fieldKey: 'due',
    label: 'Due date',
    labelAr: 'تاريخ الاستحقاق',
    section: 'Dates',
  },
]

describe('finding a setting across widgets (DSG-604)', () => {
  it('matches a label and says where it was found', () => {
    const found = searchSettings(entries, 'seconds')
    expect(found).toHaveLength(1)
    expect(found[0].entry.fieldKey).toBe('seconds')
    expect(found[0].matched).toBe('label')
  })

  it('matches a section name and a widget title too', () => {
    expect(searchSettings(entries, 'dates')[0].matched).toBe('section')
    expect(searchSettings(entries, 'clock').every((row) => row.matched === 'widget')).toBe(true)
  })

  it('matches Arabic with normalization', () => {
    const found = searchSettings(entries, 'الساعه')
    expect(found.map((row) => row.entry.widgetId)).toContain('w-clock')
    expect(searchSettings(entries, 'تاريخ')[0].entry.fieldKey).toBe('due')
  })

  it('ranks an exact name above a prefix and a prefix above anywhere', () => {
    const found = searchSettings(
      [
        { widgetId: 'a', widgetTitle: 'A', fieldKey: 'f1', label: 'Date' },
        { widgetId: 'b', widgetTitle: 'B', fieldKey: 'f2', label: 'Due date' },
        { widgetId: 'c', widgetTitle: 'C', fieldKey: 'f3', label: 'Update' },
      ],
      'date',
    )
    expect(found.map((row) => row.entry.fieldKey)).toEqual(['f1', 'f2', 'f3'])
  })

  it('keeps advanced fields findable and groups results by widget', () => {
    const found = searchSettings(entries, 'o')
    const groups = groupMatches(found)
    expect(groups.map((group) => group.widgetId)).toContain('w-clock')
    expect(found.some((row) => row.entry.advanced === true)).toBe(true)
  })

  it('returns nothing for an empty query', () => {
    expect(searchSettings(entries, '   ')).toEqual([])
  })

  it('offers the closest label when nothing matches', () => {
    const suggestion = suggestLabel(entries, 'time zome')
    expect(suggestion?.entry.fieldKey).toBe('zone')
    expect(suggestLabel(entries, 'zzzzzz')).toBeNull()
  })

  it('never opens a panel in a read-only layout', () => {
    expect(canJump(false)).toBe(true)
    expect(canJump(true)).toBe(false)
  })
})
