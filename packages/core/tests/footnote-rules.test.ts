/**
 * Footnote rules (spec 05.36, KNW-500 and KNW-501).
 */
import { describe, expect, it } from 'vitest'
import {
  FOOTNOTE_LABEL_MAX_LENGTH,
  FOOTNOTE_MAX_PER_PAGE,
  expandInlineFootnotes,
  isValidFootnoteLabel,
  maskCodeSpans,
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

describe('maskCodeSpans', () => {
  it('masks a fenced block and keeps the text around it', () => {
    const doc = 'a [^x]\n```\n[^y]: inside\n```\nb [^z]'
    const masked = maskCodeSpans(doc)
    expect(masked).toHaveLength(doc.length)
    expect(masked).toContain('a [^x]')
    expect(masked).toContain('b [^z]')
    expect(masked).not.toContain('[^y]')
    expect(masked.split('\n')).toHaveLength(doc.split('\n').length)
  })

  it('masks an inline code span and leaves the reference beside it alone', () => {
    const doc = 'write `[^code]` then [^real]'
    const masked = maskCodeSpans(doc)
    expect(masked).not.toContain('[^code]')
    expect(masked).toContain('[^real]')
    expect(masked.indexOf('[^real]')).toBe(doc.indexOf('[^real]'))
  })

  it('masks a double backtick span that holds a single backtick', () => {
    const doc = 'a ``x ` [^code]`` b [^real]'
    const masked = maskCodeSpans(doc)
    expect(masked).not.toContain('[^code]')
    expect(masked).toContain('[^real]')
  })

  it('leaves an unmatched backtick run as text', () => {
    const doc = 'a ` b [^real]'
    expect(maskCodeSpans(doc)).toBe(doc)
  })

  it('masks a tilde fence too and reopens after it closes', () => {
    const doc = '~~~\n[^a]: in\n~~~\n[^b]: out'
    const masked = maskCodeSpans(doc)
    expect(masked).not.toContain('[^a]')
    expect(masked).toContain('[^b]: out')
  })
})

describe('expandInlineFootnotes', () => {
  it('turns an inline footnote into a marker and a note at the end', () => {
    const out = expandInlineFootnotes('a ^[first] b')
    expect(out.text).toBe('a [^inline-1] b\n\n[^inline-1]: first\n')
    expect(out.labels).toEqual(['inline-1'])
    expect(out.overflow).toBe(0)
  })

  it('leaves an escaped inline footnote as text', () => {
    const out = expandInlineFootnotes('a \\^[not a note] b')
    expect(out.text).toBe('a \\^[not a note] b')
    expect(out.labels).toEqual([])
  })

  it('leaves an inline footnote inside code alone', () => {
    const span = expandInlineFootnotes('write `^[code]` here')
    expect(span.text).toBe('write `^[code]` here')
    expect(span.labels).toEqual([])
    const fence = expandInlineFootnotes('```\n^[code]\n```')
    expect(fence.labels).toEqual([])
  })

  it('never reuses a label the page already uses', () => {
    const out = expandInlineFootnotes('[^inline-1]: taken\n\nsee ^[x]')
    expect(out.labels).toEqual(['inline-2'])
    expect(out.text).toContain('[^inline-2]: x')
  })

  it('leaves an empty inline footnote as text', () => {
    const out = expandInlineFootnotes('a ^[] b')
    expect(out.text).toBe('a ^[] b')
    expect(out.labels).toEqual([])
  })

  it('honors the page cap and counts what it could not expand', () => {
    const full = Array.from({ length: FOOTNOTE_MAX_PER_PAGE }, (_, i) => `n${i}`)
    const out = expandInlineFootnotes('x ^[new]', full)
    expect(out.labels).toEqual([])
    expect(out.overflow).toBe(1)
    expect(out.text).toBe('x ^[new]')
  })
})
