import { describe, expect, it } from 'vitest'
import {
  ANNOTATION_ACTION_KEYS,
  ANNOTATION_LIST_QUOTE_CHARS,
  MARGIN_MARKERS_ARE_FOCUSABLE,
  annotationCountKey,
  annotationDeletedKey,
  annotationEntry,
  annotationFocusStops,
  annotationsForPage,
} from '../src/reading/annotation-a11y'
import { createTranslator } from '../src/i18n/index'

describe('annotation list entries', () => {
  it('exposes quote, note and author as text', () => {
    const entry = annotationEntry({
      id: 'a1',
      quote: '  The   reader keeps\nits place. ',
      note: 'Worth quoting',
      author: 'Ag',
    })
    expect(entry.quote).toBe('The reader keeps its place.')
    expect(entry.note).toBe('Worth quoting')
    expect(entry.author).toBe('Ag')
    expect(entry.label).toBe('The reader keeps its place. Worth quoting, Ag')
  })

  it('leaves a missing note or author out instead of saying unknown', () => {
    const entry = annotationEntry({ id: 'a2', quote: 'Just a quote.', note: null })
    expect(entry.label).toBe('Just a quote.')
    expect(entry.note).toBe('')
    expect(entry.author).toBe('')
  })

  it('cuts a long quote for the list and keeps the whole quote in the entry', () => {
    const quote = 'x'.repeat(ANNOTATION_LIST_QUOTE_CHARS + 40)
    const entry = annotationEntry({ id: 'a3', quote })
    expect(entry.quote).toHaveLength(ANNOTATION_LIST_QUOTE_CHARS + 40)
    expect(entry.label.length).toBeLessThanOrEqual(ANNOTATION_LIST_QUOTE_CHARS)
    expect(entry.label.endsWith('…')).toBe(true)
  })
})

describe('keyboard reach', () => {
  it('makes the list entries the focus stops and never the margin markers', () => {
    const stops = annotationFocusStops([
      { id: 'a1', quote: 'one' },
      { id: 'a2', quote: 'two' },
    ])
    expect(stops).toEqual(['a1', 'a2'])
    expect(MARGIN_MARKERS_ARE_FOCUSABLE).toBe(false)
  })
})

describe('announcements', () => {
  it('names the count when the list opens, and the undo when one is deleted', () => {
    expect(annotationCountKey(3)).toEqual({ key: 'l6.reader.a11y.count', n: 3 })
    const deleted = annotationDeletedKey()
    expect(deleted.key).toBe('l6.reader.a11y.deleted')
    expect(deleted.undoKey).toBe('l6.reader.a11y.undoDelete')
    for (const key of Object.values(ANNOTATION_ACTION_KEYS))
      expect(key).toMatch(/^l6\.reader\.a11y\./)
  })

  /**
   * The line is a plural message, and the plural formatter throws when the count it reads is
   * missing. The helper used to name its field `count` while the message reads `n`, so the panel
   * handed it nothing and the whole annotations panel threw on any page with annotations. This
   * formats the message with exactly what the helper returns, which is what the panel does.
   */
  it('hands the count message the parameter it reads', () => {
    const { key, ...vars } = annotationCountKey(2)
    const en = createTranslator('en')
    expect(en.t(key, vars)).toContain('2')
    const ar = createTranslator('ar')
    expect(() => ar.t(key, vars)).not.toThrow()
  })
})

describe('annotations of a page', () => {
  const all = [
    { id: 'a1', quote: 'one', page: 2 },
    { id: 'a2', quote: 'two', page: 3 },
    { id: 'a3', quote: 'three', page: null },
  ]

  it('keeps only the page asked for', () => {
    expect(annotationsForPage(all, 3).map((a) => a.id)).toEqual(['a2'])
  })

  it('keeps everything when no page is given', () => {
    expect(annotationsForPage(all, null).map((a) => a.id)).toEqual(['a1', 'a2', 'a3'])
  })
})
