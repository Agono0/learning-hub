import { describe, expect, it } from 'vitest'
import { markedForExport, matchesNote, setComment } from '../src/excerpts/comment'
import type { ExcerptNote } from '../src/excerpts/comment'

const note: ExcerptNote = { excerptId: 'e1', text: 'أساسيات القراءة', comment: 'my own words' }

describe('quote with comment (QTA-003)', () => {
  it('edits the comment and leaves the quoted text alone', () => {
    const edited = setComment(note, 'a better note')
    expect(edited.comment).toBe('a better note')
    expect(edited.text).toBe(note.text)
  })

  it('marks both parts on export', () => {
    expect(markedForExport(note)).toEqual({ quoted: note.text, note: note.comment })
  })

  it('searches the comment as well as the quote', () => {
    expect(matchesNote(note, 'own words')).toBe(true)
    expect(matchesNote(note, 'nothing here')).toBe(false)
  })

  it('finds the quote through an Arabic spelling variant', () => {
    expect(matchesNote(note, 'اساسيات القراءة')).toBe(true)
  })

  it('matches everything when the query is blank', () => {
    expect(matchesNote(note, '   ')).toBe(true)
  })
})
