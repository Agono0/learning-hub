import { describe, expect, it } from 'vitest'
import { exportNotes, linkedLabels, splitNote } from '../src/footnotes/export'
import { FOOTNOTE_SPLIT_CHARS, type FootnoteDocument } from '../src/footnotes/types'

const LONG = 'word '.repeat(300).trim()

/** Two notes, one of them too long for a page; the third marker has no note. */
const DOC: FootnoteDocument = {
  body: 'Text with a marker[1] and a second one[2], and a third that leads nowhere[3].',
  markers: [
    { label: '1', at: 18, status: 'linked' },
    { label: '2', at: 38, status: 'linked' },
    { label: '3', at: 70, status: 'missing' },
  ],
  notes: [
    { label: '1', text: 'A short note.', at: 0 },
    { label: '2', text: LONG, at: 20 },
  ],
  missing: 1,
  orphanNotes: 0,
}

describe('placement (FTR-007 rule 1)', () => {
  it('places the notes at the page bottom or at the end', () => {
    expect(exportNotes(DOC, 'page').placement).toBe('page')
    expect(exportNotes(DOC, 'end').placement).toBe('end')
  })

  it('keeps the document numbers, in the order each placement reads them (FTR-007 rule 2)', () => {
    expect(exportNotes(DOC, 'page').notes.map((note) => note.label)).toEqual(['1', '2'])
    const outOfOrder: FootnoteDocument = {
      ...DOC,
      notes: [
        { label: '2', text: 'second', at: 20 },
        { label: '1', text: 'first', at: 0 },
      ],
    }
    // At the page bottom the notes follow the markers; as endnotes they follow the label order.
    expect(exportNotes(outOfOrder, 'page').notes.map((note) => note.label)).toEqual(['2', '1'])
    expect(exportNotes(outOfOrder, 'end').notes.map((note) => note.label)).toEqual(['1', '2'])
  })

  it('names the labels the export may link, and never the marker that has no note (rule 3)', () => {
    expect(linkedLabels(DOC)).toEqual(['1', '2'])
  })
})

describe('long notes (FTR-007 rule 4)', () => {
  it('splits on a word boundary and keeps every word', () => {
    const parts = splitNote(LONG, FOOTNOTE_SPLIT_CHARS)
    expect(parts.length).toBeGreaterThan(1)
    expect(parts.join(' ')).toBe(LONG)
    expect(parts.every((part) => part.length <= FOOTNOTE_SPLIT_CHARS)).toBe(true)
  })

  it('says in the export that the note was split', () => {
    const notes = exportNotes(DOC, 'page').notes
    expect(notes[0]!.split).toBe(false)
    expect(notes[1]!.split).toBe(true)
    expect(notes[1]!.parts.length).toBeGreaterThan(1)
  })

  it('leaves a short note in one part', () => {
    expect(splitNote('short', 100)).toEqual(['short'])
  })

  it('splits an Arabic note at its own boundaries', () => {
    const text = `${'كلمة '.repeat(100)}، ${'كلمة '.repeat(100)}`.trim()
    expect(splitNote(text, 300).length).toBeGreaterThan(1)
  })
})
