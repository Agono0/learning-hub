import { describe, expect, it } from 'vitest'
import { languageOf, lookupWord, saveToGlossary } from '../src/reading/lookup'

const glossary = [{ term: 'Barakah', definition: 'blessing that grows' }]
const dictionary = [{ word: 'baraka', language: 'ar', definitions: ['blessing'] }]

describe('dictionary lookup (LKP-001)', () => {
  it('checks the glossary before the dictionary', () => {
    const result = lookupWord('barakah', { glossary, dictionary })
    expect(result.source).toBe('glossary')
    expect(result.definitions).toEqual(['blessing that grows'])
  })

  it('falls back to the dictionary and offers to save the word', () => {
    const result = lookupWord('baraka', { glossary: [], dictionary })
    expect(result.source).toBe('dictionary')
    expect(result.canSaveToGlossary).toBe(true)
  })

  it('says plainly when there is no entry instead of showing an empty popover', () => {
    const result = lookupWord('zzz', { glossary, dictionary })
    expect(result.source).toBe('none')
    expect(result.missingKey).toBe('l6z.lookup.missing')
  })

  it('takes the language from the text', () => {
    expect(languageOf('كتاب')).toBe('ar')
    expect(languageOf('book')).toBe('en')
    expect(languageOf('123')).toBe('und')
  })

  it('saves a looked-up word as a glossary term once, and refuses an empty one', () => {
    const saved = saveToGlossary([], 'kitab', 'book')
    expect(saved).toHaveLength(1)
    expect(saveToGlossary(saved, 'KITAB', 'another meaning')).toHaveLength(1)
    expect(saveToGlossary(saved, '  ', 'x')).toHaveLength(1)
  })
})
