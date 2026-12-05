import { describe, expect, it } from 'vitest'
import {
  deleteFootnote,
  markerSide,
  numberedNotes,
  toMarkdownFootnotes,
} from '../src/footnotes/notes'

const DOC = [
  'The cell divides[^a] and then divides again[^b].',
  '',
  'A third point[^a].',
  '',
  '[^a]: The first note.',
  '[^b]: The second note.',
].join('\n')

describe('numbering (FTR-005 rules 1 and 2)', () => {
  it('numbers by the order the markers first appear', () => {
    expect(numberedNotes(DOC).map((note) => [note.label, note.number])).toEqual([
      ['a', 1],
      ['b', 2],
    ])
  })

  it('renumbers when a note moves in the text', () => {
    const moved = ['Second first[^b], then the first[^a].', '', '[^a]: A.', '[^b]: B.'].join('\n')
    expect(numberedNotes(moved).map((note) => [note.label, note.number])).toEqual([
      ['b', 1],
      ['a', 2],
    ])
  })
})

describe('deleting (FTR-005 rule 4)', () => {
  it('removes every marker and the definition together', () => {
    const outcome = deleteFootnote(DOC, 'a')
    expect(outcome.removedMarkers).toBe(2)
    expect(outcome.removedDefinition).toBe('[^a]: The first note.')
    expect(outcome.doc).not.toContain('[^a]')
    expect(outcome.doc).toContain('[^b]: The second note.')
    expect(numberedNotes(outcome.doc).map((note) => note.number)).toEqual([1])
  })

  it('leaves the document alone when the label is not there', () => {
    const outcome = deleteFootnote(DOC, 'zz')
    expect(outcome.removedMarkers).toBe(0)
    expect(outcome.removedDefinition).toBeNull()
  })
})

describe('markdown export (FTR-005 rule 3)', () => {
  it('writes numbered markers and their definitions', () => {
    const markdown = toMarkdownFootnotes(DOC)
    expect(markdown).toContain('divides[^1]')
    expect(markdown).toContain('again[^2]')
    expect(markdown).toContain('[^1]: The first note.')
    expect(markdown).toContain('[^2]: The second note.')
    expect(markdown).not.toContain('[^a]')
  })
})

describe('direction (FTR-005 rule 5)', () => {
  it('puts the marker on the right in a right to left note', () => {
    expect(markerSide('rtl')).toBe('right')
    expect(markerSide('ltr')).toBe('left')
  })
})
