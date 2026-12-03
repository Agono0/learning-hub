import { describe, expect, it } from 'vitest'
import {
  META_LIMITS,
  emptyMeta,
  effective,
  normalizeMetaValue,
  onImport,
  resetField,
  setField,
  sourceLabel,
  type DocMetaRecord,
} from '../src/reading/meta'

function record(over: Partial<DocMetaRecord> = {}): DocMetaRecord {
  return {
    ...emptyMeta(),
    title: { value: 'From the file', source: 'file' },
    author: { value: 'Detected Author', source: 'detected' },
    ...over,
  }
}

describe('metadata editing (CIT-002)', () => {
  it('a detected value is labeled as detected', () => {
    const rec = record()
    expect(sourceLabel(rec.author)).toBe('l6.meta.detected')
    expect(sourceLabel(rec.title)).toBeNull()
    expect(effective(rec, 'author')).toBe('Detected Author')
  })

  it('the reader wins over a detected value, and over a later import', () => {
    const edited = setField(record(), 'author', '  My Author  ')
    expect(edited.author).toEqual({ value: 'My Author', source: 'user' })
    const imported = onImport(edited, { author: { value: 'Detected Again', source: 'detected' } })
    expect(imported.author).toEqual({ value: 'My Author', source: 'user' })
    expect(imported.title).toEqual({ value: 'From the file', source: 'file' })
  })

  it('a field the reader emptied stays empty through an import', () => {
    const cleared = setField(record(), 'title', '   ')
    expect(cleared.title).toEqual({ value: null, source: 'user' })
    expect(onImport(cleared, { title: { value: 'From the file', source: 'file' } }).title).toEqual({
      value: null,
      source: 'user',
    })
  })

  it('a field can be reset to what the file said', () => {
    const edited = setField(record(), 'title', 'Mine')
    const reset = resetField(edited, 'title', { value: 'From the file', source: 'file' })
    expect(reset.title).toEqual({ value: 'From the file', source: 'file' })
  })

  it('fields are plain text with limits', () => {
    expect(META_LIMITS.year).toBe(20)
    expect(normalizeMetaValue('title', 'a'.repeat(400))).toHaveLength(META_LIMITS.title)
    expect(normalizeMetaValue('year', '  2020  ')).toBe('2020')
    expect(normalizeMetaValue('author', '   ')).toBeNull()
  })
})
