import { describe, expect, it } from 'vitest'
import {
  DISPLAY_TITLE_MAX,
  UNKNOWN_AUTHOR,
  bulkEdit,
  directionOf,
  normalizeShelfMeta,
  sortMetaByAuthor,
  undoBulk,
} from '../src/shelf/metadata'

describe('shelf metadata (SHL-003, SHL-008)', () => {
  it('missing_author_unknown_sorts_last', () => {
    const known = normalizeShelfMeta('1', { title: 'A', author: 'Zed' })
    const unknown = normalizeShelfMeta('2', { title: 'B' })
    expect(unknown.author).toBe(UNKNOWN_AUTHOR)
    expect(sortMetaByAuthor([unknown, known]).map((m) => m.id)).toEqual(['1', '2'])
  })

  it('long_title_stored_whole_shown_80', () => {
    const long = 'x'.repeat(300)
    const meta = normalizeShelfMeta('1', { title: long })
    expect(meta.title).toHaveLength(300)
    expect(meta.displayTitle).toHaveLength(DISPLAY_TITLE_MAX)
    expect(meta.displayTitle.endsWith('…')).toBe(true)
  })

  it('sets direction from the language, including a region subtag', () => {
    expect(normalizeShelfMeta('1', { title: 'T', language: 'ar-EG' }).dir).toBe('rtl')
    expect(directionOf('he')).toBe('rtl')
    expect(directionOf('en-GB')).toBe('ltr')
    expect(directionOf(null)).toBe('ltr')
  })

  it('lets an edit win over what the file said', () => {
    const meta = normalizeShelfMeta(
      '1',
      { title: 'From file', author: 'File Author' },
      { title: 'Mine' },
    )
    expect(meta.title).toBe('Mine')
    expect(meta.author).toBe('File Author')
  })

  it('bulk edits only the rows it is given and one undo puts them all back', () => {
    const metas = [normalizeShelfMeta('1', { title: 'A' }), normalizeShelfMeta('2', { title: 'B' })]
    const { metas: edited, undo } = bulkEdit(metas, ['1'], { language: 'ar' })
    expect(edited[0]!.dir).toBe('rtl')
    expect(edited[1]!.dir).toBe('ltr')
    expect(undoBulk(edited, undo)).toEqual(metas)
  })
})
