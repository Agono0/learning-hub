/** QTS-202: the filter chips come from the library's own tags, not a hard-coded six. */
import { describe, expect, it } from 'vitest'
import { quoteTagVocabulary } from '../src/quotes'

const CURATED = ['focus', 'discipline', 'persistence'] as const

describe('quoteTagVocabulary', () => {
  it('keeps the curated order first', () => {
    expect(quoteTagVocabulary([], CURATED)).toEqual(['focus', 'discipline', 'persistence'])
  })

  it('adds a tag the library carries, alphabetically, without duplicating a curated one', () => {
    const quotes = [
      { tags: ['stoicism', 'focus'] },
      { tags: ['habits', 'stoicism'] },
      { tags: [] },
      { tags: null },
    ]
    expect(quoteTagVocabulary(quotes, CURATED)).toEqual([
      'focus',
      'discipline',
      'persistence',
      'habits',
      'stoicism',
    ])
  })

  it('normalises what it is given and ignores blanks', () => {
    expect(quoteTagVocabulary([{ tags: ['  Focus ', '', '  ', 'Habits'] }], CURATED)).toEqual([
      'focus',
      'discipline',
      'persistence',
      'habits',
    ])
  })
})
