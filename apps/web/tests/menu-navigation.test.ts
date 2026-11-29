import { describe, expect, it } from 'vitest'
import { menuSearchText, menuStep, menuTypeahead } from '../src/lib/menu-navigation'
const items = [
  { label: 'Alpha' },
  { label: 'Blocked', disabled: true },
  { label: 'أَلْف' },
  { label: 'Beta' },
  { label: 'Bravo' },
]
describe('menu focus navigation', () => {
  it('steps, skips disabled and wraps once', () => {
    expect(menuStep(items, 0, 'ArrowDown')).toBe(2)
    expect(menuStep(items, 0, 'ArrowUp')).toBe(4)
    expect(menuStep(items, 2, 'Home')).toBe(0)
    expect(menuStep(items, 0, 'End')).toBe(4)
    expect(menuStep(items, 1, 'Enter')).toBe(1)
  })
  it('terminates for empty and all-disabled menus', () => {
    expect(menuStep([], -1, 'ArrowDown')).toBe(-1)
    expect(menuStep([{ label: 'a', disabled: true }], 0, 'ArrowDown')).toBe(-1)
    expect(menuStep([{ label: 'a', disabled: true }], 0, 'End')).toBe(-1)
    expect(menuTypeahead([], -1, 'a')).toBe(-1)
  })
  it('matches Arabic diacritics and Latin without modifying original labels', () => {
    expect(menuSearchText('أَلْــف')).toBe('الف')
    expect(menuTypeahead(items, 0, 'الف')).toBe(2)
    expect(menuTypeahead(items, 0, 'B')).toBe(3)
    expect(menuTypeahead(items, 3, 'b')).toBe(4)
    expect(menuTypeahead(items, 4, 'z')).toBe(4)
    expect(items[2]!.label).toBe('أَلْف')
  })
})
