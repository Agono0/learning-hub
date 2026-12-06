import { describe, expect, it } from 'vitest'
import { compareText, isolate, sortByText, stripIsolates } from '../src/i18n/index'

describe('collation (LAN-007)', () => {
  it('orders numeric runs by value', () => {
    expect(compareText('a2', 'a10', 'en')).toBeLessThan(0)
    expect(compareText('a10', 'a2', 'en')).toBeGreaterThan(0)
    expect(compareText('same', 'same', 'en')).toBe(0)
  })

  it('sorts without mutating the input and keeps equal text stable', () => {
    const input = [
      { id: 1, name: 'item 10' },
      { id: 2, name: 'item 2' },
      { id: 3, name: 'item 2' },
    ]
    const sorted = sortByText(input, (x) => x.name, 'en')
    expect(sorted.map((x) => x.id)).toEqual([2, 3, 1])
    expect(input.map((x) => x.id)).toEqual([1, 2, 3])
  })

  it('sorts Arabic text deterministically', () => {
    const once = sortByText(['ج', 'ا', 'ب'], (x) => x, 'ar')
    expect(once).toEqual(['ا', 'ب', 'ج'])
    expect(sortByText(once, (x) => x, 'ar')).toEqual(once)
  })
})

describe('bidi isolation (LAN-003)', () => {
  it('wraps with first-strong isolates and strips them again', () => {
    const wrapped = isolate('Ahmed أحمد')
    expect(wrapped.startsWith('\u2068')).toBe(true)
    expect(wrapped.endsWith('\u2069')).toBe(true)
    expect(stripIsolates(wrapped)).toBe('Ahmed أحمد')
    expect(stripIsolates('plain')).toBe('plain')
  })

  it('strips the left-to-right and right-to-left isolates too, not only the first-strong pair', () => {
    // `isolate` writes FSI/PDI, but capture's URL wrapper and the exam numeral rule write LRI/PDI and
    // RLI/PDI. A test that compares wording has to lose every one of the four marks, or the value it
    // was written for keeps an invisible one and the literal it is compared to does not.
    expect(stripIsolates('⁦Read the PDF⁩')).toBe('Read the PDF')
    expect(stripIsolates('⁧٣⁩')).toBe('٣')
    expect(stripIsolates('⁦a⁩ ⁨b⁩')).toBe('a b')
  })
})
