import { describe, expect, it } from 'vitest'
import { findFolded, foldText, foldWithMap, originalRange, sameFolded } from '../src/search/fold'

describe('Arabic folding in search (LSR-006)', () => {
  it('diacritics and alef variants fold the same way on both sides', () => {
    expect(foldText('كِتَاب')).toBe('كتاب')
    expect(sameFolded('كتاب', 'كِتَاب')).toBe(true)
    expect(sameFolded('أحمد', 'احمد')).toBe(true)
    expect(sameFolded('كتاب', 'كتب')).toBe(false)
  })

  it('the map points a folded match back at the original characters', () => {
    const folded = foldWithMap('كِتَاب')
    expect(folded.text).toBe('كتاب')
    expect(folded.map).toEqual([0, 2, 4, 5])
    expect(originalRange(folded, 0, 2)).toEqual({ start: 0, end: 3 })
    const found = findFolded('كتابي الجديد', 'كتاب')
    expect(found).toEqual({ start: 0, end: 4 })
  })

  it('digits fold only when the reader enables it', () => {
    expect(foldText('٢٠٢٠')).toBe('٢٠٢٠')
    expect(foldText('٢٠٢٠', { foldDigits: true })).toBe('2020')
    expect(foldText('۱۴۰۰', { foldDigits: true })).toBe('1400')
  })

  it('Latin text keeps its own letters and spaces, so a Latin query matches inside an Arabic document', () => {
    expect(foldText('Deep Work')).toBe('deep work')
    expect(findFolded('كتاب Deep Work', 'Deep')).toEqual({ start: 5, end: 9 })
    expect(findFolded('كتاب Deep Work', 'Work')).toEqual({ start: 10, end: 14 })
  })
})
