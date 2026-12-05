import { describe, expect, it } from 'vitest'
import {
  RECOGNIZED_NOTE_KEY,
  citationNote,
  copyNote,
  exportChoiceKey,
  exportMetadata,
} from '../src/ocr/export-note'

describe('TLR-006 the recognized mark in copy, export and citation', () => {
  it('rule 1: a single line copies bare, more than one carries the note', () => {
    expect(copyNote({ lineCount: 1, noteOff: false })).toBeNull()
    expect(copyNote({ lineCount: 0, noteOff: false })).toBeNull()
    expect(copyNote({ lineCount: 3, noteOff: false })).toBe(RECOGNIZED_NOTE_KEY)
  })

  it('rule 7: the note can be turned off for a copy', () => {
    expect(copyNote({ lineCount: 3, noteOff: true })).toBeNull()
  })

  it('rule 4: a citation from a recognized page says so and keeps its page number', () => {
    expect(citationNote({ pageNumber: 12, kind: 'native', noteOff: false })).toBeNull()
    expect(citationNote({ pageNumber: 12, kind: 'recognized', noteOff: false })).toEqual({
      key: RECOGNIZED_NOTE_KEY,
      pageNumber: 12,
    })
    expect(citationNote({ pageNumber: 12, kind: 'recognized', noteOff: true })).toBeNull()
  })

  it('rule 2: an exported searchable PDF is marked with the model that recognized it', () => {
    expect(exportMetadata({ kind: 'recognized', modelVersion: 'model-1' })).toEqual({
      'lh-text-layer': 'recognized',
      'lh-recognized-with': 'model-1',
    })
    expect(exportMetadata({ kind: 'recognized', modelVersion: null })).toEqual({
      'lh-text-layer': 'recognized',
    })
    expect(exportMetadata({ kind: 'native', modelVersion: 'model-1' })).toEqual({})
  })

  it('rule 6: copy, export and citation use one sentence, so the mark cannot drift', () => {
    const copied = copyNote({ lineCount: 2, noteOff: false })
    const cited = citationNote({ pageNumber: 1, kind: 'recognized', noteOff: false })
    expect(copied).toBe(RECOGNIZED_NOTE_KEY)
    expect(cited!.key).toBe(copied)
    expect(exportMetadata({ kind: 'recognized', modelVersion: null })['lh-text-layer']).toBe(
      'recognized',
    )
  })

  it('rule 3: the two export choices are named, so the image only option says so', () => {
    expect(exportChoiceKey('with-text')).toBe('read.ocr.export.text')
    expect(exportChoiceKey('image-only')).toBe('read.ocr.export.image')
    expect(exportChoiceKey('with-text')).not.toBe(exportChoiceKey('image-only'))
  })
})
