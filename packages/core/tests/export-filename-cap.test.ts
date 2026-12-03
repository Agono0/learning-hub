import { describe, expect, it } from 'vitest'
import {
  MAX_FILE_NAME_CHARS,
  buildExportFileName,
  contentDisposition,
  sanitizeFileName,
  truncateCodePoints,
} from '../src/export/filename'

/**
 * The cap is the one number in this file a user meets on every download, and no test named
 * the constant before: the only truncation test passed `maxChars: 40`, so the default could
 * have moved to 400 without a red test. These read the constant instead of hardcoding 80, so
 * they pin that the boundary sits exactly where the constant says, and survive a product
 * change to the number.
 */

const chars = (text: string): number => [...text].length

/** A surrogate pair cut in half leaves a lone high or low half behind. */
const LONE_HALF = /[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/

describe('the download-name cap (XAR-004 rule 4)', () => {
  it('leaves a name of exactly the cap alone', () => {
    const exact = 'a'.repeat(MAX_FILE_NAME_CHARS)
    const result = sanitizeFileName(exact)
    expect(result.name).toBe(exact)
    expect(chars(result.name)).toBe(MAX_FILE_NAME_CHARS)
    expect(result.changed).toBe(false)
  })

  it('cuts one character over the cap down to the cap, not to the cap minus one', () => {
    const over = 'a'.repeat(MAX_FILE_NAME_CHARS + 1)
    expect(chars(sanitizeFileName(over).name)).toBe(MAX_FILE_NAME_CHARS)
  })

  it('counts the cap in code points, so Arabic is one character per letter', () => {
    const arabic = 'م'.repeat(MAX_FILE_NAME_CHARS + 12)
    expect(chars(sanitizeFileName(arabic).name)).toBe(MAX_FILE_NAME_CHARS)
  })

  it('never splits a surrogate pair, even at the exact boundary', () => {
    const astral = '𐐀'.repeat(MAX_FILE_NAME_CHARS + 12)
    const cut = sanitizeFileName(astral).name
    expect(chars(cut)).toBe(MAX_FILE_NAME_CHARS)
    // Each kept letter is a pair of UTF-16 units, so the string is twice the cap long.
    expect(cut.length).toBe(MAX_FILE_NAME_CHARS * 2)
    expect(LONE_HALF.test(cut)).toBe(false)
  })

  it('reserves room for the extension inside the same cap', () => {
    const over = 'a'.repeat(MAX_FILE_NAME_CHARS * 3)
    const name = sanitizeFileName(over, { extension: 'csv' }).name
    expect(name.endsWith('.csv')).toBe(true)
    expect(chars(name)).toBe(MAX_FILE_NAME_CHARS)
    expect(chars(name.slice(0, -'.csv'.length))).toBe(MAX_FILE_NAME_CHARS - '.csv'.length)
  })

  it('honours a smaller stated cap, and clamps anything under eight characters up to eight', () => {
    const long = 'a'.repeat(MAX_FILE_NAME_CHARS * 2)
    expect(chars(sanitizeFileName(long, { maxChars: 12 }).name)).toBe(12)
    // Math.max(8, maxChars): a caller asking for 3 gets 8, because a shorter name is unusable.
    expect(chars(sanitizeFileName(long, { maxChars: 3 }).name)).toBe(8)
  })

  it('keeps one character and the whole extension when the extension is longer than the cap', () => {
    const name = sanitizeFileName('a'.repeat(40), { maxChars: 8, extension: 'verylongext' }).name
    // The cap yields rather than shipping a name with no stem: one character plus the extension.
    expect(name).toBe('a.verylongext')
  })

  it('truncateCodePoints returns nothing for a budget of zero or less', () => {
    expect(truncateCodePoints('abcdef', 0)).toBe('')
    expect(truncateCodePoints('abcdef', -3)).toBe('')
    expect(truncateCodePoints('abcdef', 6)).toBe('abcdef')
    expect(truncateCodePoints('𐐀𐐀𐐀', 2)).toBe('𐐀𐐀')
  })
})

describe('the cap applied by the export-name builder', () => {
  it('caps a long title with its extension, inside one cap', () => {
    const name = buildExportFileName({
      kind: 'note',
      title: 'مذاكرة '.repeat(60),
      at: '2026-06-01T10:00:00Z',
      extension: 'md',
    }).name
    // At most the cap; one under it when the cut lands on a space the trim then removes.
    expect(chars(name)).toBeLessThanOrEqual(MAX_FILE_NAME_CHARS)
    expect(chars(name)).toBeGreaterThanOrEqual(MAX_FILE_NAME_CHARS - 1)
    expect(name.endsWith('.md')).toBe(true)
    expect(LONE_HALF.test(name)).toBe(false)
  })

  it('keeps a repeat inside the cap by reserving room for the suffix', () => {
    const input = {
      kind: 'note' as const,
      title: 'a'.repeat(MAX_FILE_NAME_CHARS * 2),
      at: '2026-06-01T10:00:00Z',
      extension: 'md',
    }
    const first = buildExportFileName(input).name
    const second = buildExportFileName({ ...input, taken: [first] }).name
    expect(chars(first)).toBeLessThanOrEqual(MAX_FILE_NAME_CHARS)
    expect(second).not.toBe(first)
    // The cap holds for repeats too: the suffix is reserved inside it, not appended past it.
    expect(chars(second)).toBeLessThanOrEqual(MAX_FILE_NAME_CHARS)
    expect(second.endsWith(' (2).md')).toBe(true)
  })

  it('holds the cap through a hundred repeats, two-digit suffix included', () => {
    // The title alone fills the cap, so a suffix appended after the cap would break it here
    // and nowhere else. A short title would pass against the bug as well as the fix.
    const taken: string[] = []
    const names: string[] = []
    for (let i = 0; i < 100; i += 1) {
      const name = buildExportFileName({
        kind: 'note',
        title: 'a'.repeat(MAX_FILE_NAME_CHARS * 3),
        at: '2026-06-01T10:00:00Z',
        extension: 'md',
        taken: [...taken],
      }).name
      names.push(name)
      taken.push(name)
    }
    expect(new Set(names).size).toBe(100)
    for (const name of names) {
      expect(chars(name)).toBeLessThanOrEqual(MAX_FILE_NAME_CHARS)
      expect(name.endsWith('.md')).toBe(true)
    }
    expect(names[1]).toContain(' (2)')
    expect(names[98]).toContain(' (99)')
  })
})

describe('what the download header carries (RFC 6266)', () => {
  it('gives an ASCII fallback and a UTF-8 parameter that decodes to the same name', () => {
    const name = 'مذاكرة الفصل.md'
    const header = contentDisposition(name)
    const ascii = /filename="([^"]*)"/.exec(header)?.[1] ?? ''
    const encoded = /filename\*=UTF-8''(.*)$/.exec(header)?.[1] ?? ''
    expect(ascii.length).toBeGreaterThan(0)
    expect(/^[\x20-\x7e]*$/.test(ascii)).toBe(true)
    expect(decodeURIComponent(encoded)).toBe(name)
  })

  it('encodes the name it is given verbatim, so callers must pass a built name', () => {
    // Not a sanitizer: a raw title goes out at full length in the extended parameter.
    const raw = 'a'.repeat(MAX_FILE_NAME_CHARS * 3)
    const encoded = /filename\*=UTF-8''(.*)$/.exec(contentDisposition(raw))?.[1] ?? ''
    expect(decodeURIComponent(encoded)).toBe(raw)
    const ascii = /filename="([^"]*)"/.exec(contentDisposition(raw))?.[1] ?? ''
    expect(chars(ascii)).toBeLessThanOrEqual(MAX_FILE_NAME_CHARS)
  })
})
