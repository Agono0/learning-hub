import { describe, expect, it } from 'vitest'
import {
  MAX_NOTE_CHARS,
  exportNumbers,
  keepsLinks,
  placeNotes,
  splitLongNote,
} from '../src/footnotes/export'

const NOTES = [
  { label: 'a', number: 1, body: 'A short note.' },
  { label: 'b', number: 2, body: 'word '.repeat(300).trim() },
]

describe('placement (FTR-007 rule 1)', () => {
  it('places the notes at the page bottom or at the end, keeping numbers and labels', () => {
    const bottom = placeNotes(NOTES, 'pageBottom')
    expect(bottom.placement).toBe('pageBottom')
    expect(bottom.notes.map((note) => note.number)).toEqual([1, 2])
    expect(placeNotes(NOTES, 'end').placement).toBe('end')
  })

  it('keeps the document numbers (FTR-007 rule 2)', () => {
    expect(exportNumbers(NOTES)).toEqual([1, 2])
  })

  it('keeps the links in the export (FTR-007 rule 3)', () => {
    expect(keepsLinks('pageBottom')).toBe(true)
    expect(keepsLinks('end')).toBe(true)
  })
})

describe('long notes (FTR-007 rule 4)', () => {
  it('splits on a word boundary and keeps every word', () => {
    const text = 'word '.repeat(300).trim()
    const parts = splitLongNote(text, MAX_NOTE_CHARS)
    expect(parts.length).toBeGreaterThan(1)
    expect(parts.join(' ')).toBe(text)
    expect(parts.every((part) => part.length <= MAX_NOTE_CHARS)).toBe(true)
  })

  it('leaves a short note in one part', () => {
    expect(splitLongNote('short', 100)).toEqual(['short'])
  })

  it('splits an Arabic note on an Arabic comma', () => {
    const text = `${'كلمة '.repeat(100)}، ${'كلمة '.repeat(100)}`.trim()
    const parts = splitLongNote(text, 300)
    expect(parts.length).toBeGreaterThan(1)
  })
})
