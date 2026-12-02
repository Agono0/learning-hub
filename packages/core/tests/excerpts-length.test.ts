import { describe, expect, it } from 'vitest'
import { FAIR_USE_WORDS, countWords, lengthNote } from '../src/excerpts/length'

const words = (n: number) => Array.from({ length: n }, () => 'word').join(' ')

describe('fair use note (QTA-004)', () => {
  it('stays quiet at the threshold and speaks just above it', () => {
    expect(lengthNote(words(FAIR_USE_WORDS)).show).toBe(false)
    expect(lengthNote(words(FAIR_USE_WORDS + 1)).show).toBe(true)
  })

  it('is a note, not a refusal: the text is untouched and the count is reported', () => {
    const note = lengthNote(words(400))
    expect(note.words).toBe(400)
    expect(note.params.words).toBe('400')
    expect(note.key).toBe('l6x.excerpts.fairUse')
  })

  it('can be turned off', () => {
    expect(lengthNote(words(400), { hidden: true }).show).toBe(false)
  })

  it('counts words the same way in Arabic', () => {
    expect(countWords('قراءة منظمة كل يوم')).toBe(4)
  })

  it('does not count runs of whitespace as words', () => {
    expect(countWords('a   b\n\nc')).toBe(3)
  })
})
