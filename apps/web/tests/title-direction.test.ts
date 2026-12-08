/**
 * #5753: a title that is truncated or isolated states its direction from its own letters, not from
 * its first one. `dir="auto"` follows the first strong letter, so an Arabic title that opens with a
 * Latin parenthetical lays out LTR and clips from the wrong end; the majority of strong letters is
 * the rule these titles need, and a tie declines to pick a side.
 */
import { describe, expect, it } from 'vitest'
import { titleDirection } from '../src/lib/title-direction'

describe('titleDirection', () => {
  it('reads an Arabic title that opens with a Latin parenthetical as Arabic', () => {
    expect(titleDirection('(How memory works) كيف تعمل الذاكرة؟')).toBe('rtl')
  })

  it('reads an English title that quotes an Arabic phrase as English', () => {
    expect(titleDirection('How memory works (كيف تعمل الذاكرة)')).toBe('ltr')
  })

  it('reads a single-script title from that script', () => {
    expect(titleDirection('تاريخ العلم')).toBe('rtl')
    expect(titleDirection('History of science')).toBe('ltr')
    expect(titleDirection('שלום עולם')).toBe('rtl')
  })

  it('counts the letters rather than the length of the string', () => {
    expect(titleDirection('abcdefg مرحبا')).toBe('ltr')
    expect(titleDirection('مرحبا abcdefg')).toBe('rtl')
  })

  it('does not vote with digits, punctuation or Markdown markers', () => {
    expect(titleDirection('## 2026 — 12/12')).toBeUndefined()
    expect(titleDirection('12 - مرحبا')).toBe('rtl')
    expect(titleDirection('123 ---')).toBeUndefined()
  })

  it('leaves a tie, an empty title and a missing title undecided', () => {
    expect(titleDirection('مرحبا hello')).toBeUndefined()
    expect(titleDirection('')).toBeUndefined()
    expect(titleDirection(null)).toBeUndefined()
    expect(titleDirection(undefined)).toBeUndefined()
  })
})
