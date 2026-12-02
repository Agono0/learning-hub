/**
 * Footnote rules (spec 05.36, KNW-500 and KNW-501).
 */
import { describe, expect, it } from 'vitest'
import {
  FOOTNOTE_LABEL_MAX_LENGTH,
  FOOTNOTE_MAX_PER_PAGE,
  isValidFootnoteLabel,
} from '../src/links/footnote-rules'

describe('isValidFootnoteLabel', () => {
  it('accepts letters, digits and hyphens', () => {
    expect(isValidFootnoteLabel('a')).toBe(true)
    expect(isValidFootnoteLabel('note-12')).toBe(true)
    expect(isValidFootnoteLabel('2024')).toBe(true)
  })

  it('accepts Arabic labels and counts code points, not UTF-16 units', () => {
    expect(isValidFootnoteLabel('هامش')).toBe(true)
    expect(isValidFootnoteLabel('م'.repeat(FOOTNOTE_LABEL_MAX_LENGTH))).toBe(true)
    expect(isValidFootnoteLabel('م'.repeat(FOOTNOTE_LABEL_MAX_LENGTH + 1))).toBe(false)
  })

  it('rejects a label over 30 characters', () => {
    expect(isValidFootnoteLabel('a'.repeat(FOOTNOTE_LABEL_MAX_LENGTH))).toBe(true)
    expect(isValidFootnoteLabel('a'.repeat(FOOTNOTE_LABEL_MAX_LENGTH + 1))).toBe(false)
  })

  it('rejects empty labels and characters outside the set', () => {
    expect(isValidFootnoteLabel('')).toBe(false)
    expect(isValidFootnoteLabel('two words')).toBe(false)
    expect(isValidFootnoteLabel('under_score')).toBe(false)
    expect(isValidFootnoteLabel('dot.dot')).toBe(false)
    expect(isValidFootnoteLabel('a]b')).toBe(false)
  })

  it('keeps the cap where the spec puts it', () => {
    expect(FOOTNOTE_MAX_PER_PAGE).toBe(500)
    expect(FOOTNOTE_LABEL_MAX_LENGTH).toBe(30)
  })
})
