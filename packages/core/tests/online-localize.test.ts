/** Item text in more than one language (MKT-403). */
import { describe, expect, it } from 'vitest'
import {
  DESCRIPTION_MAX,
  ITEM_LANGUAGES,
  NAME_MAX,
  completeness,
  displayText,
  matchesLocalized,
  publishTextCheck,
  removeLanguage,
  searchVariants,
  setLanguage,
} from '../src/online/localize'

describe('display fallback', () => {
  it('uses the reader language when the item has it', () => {
    expect(displayText({ ar: 'هدوء', en: 'Calm' }, 'ar', 'en')).toEqual({
      text: 'هدوء',
      language: 'ar',
      fallback: false,
      machine: false,
    })
  })

  it('falls back to the item default, then to any language', () => {
    expect(displayText({ en: 'Calm' }, 'ar', 'en')).toEqual({
      text: 'Calm',
      language: 'en',
      fallback: true,
      machine: false,
    })
    expect(displayText({ ar: 'هدوء' }, 'en', 'en')).toEqual({
      text: 'هدوء',
      language: 'ar',
      fallback: true,
      machine: false,
    })
  })

  it('returns an empty text when the field carries nothing', () => {
    expect(displayText({}, 'ar', 'en')).toEqual({
      text: '',
      language: null,
      fallback: false,
      machine: false,
    })
  })
})

describe('publish text check', () => {
  it('requires at least one language per field', () => {
    expect(publishTextCheck({ name: {}, description: { en: 'x' } })).toEqual([
      { field: 'name', problem: 'missing', limit: NAME_MAX },
    ])
  })

  it('refuses a field past its own limit', () => {
    const long = 'a'.repeat(NAME_MAX + 1)
    expect(publishTextCheck({ name: { en: long }, description: { en: 'ok' } })).toEqual([
      { field: 'name', problem: 'too_long', limit: NAME_MAX },
    ])
    expect(DESCRIPTION_MAX).toBeGreaterThan(NAME_MAX)
  })

  it('counts a whitespace only field as missing', () => {
    expect(publishTextCheck({ name: { en: '   ' }, description: { ar: 'وصف' } })[0].problem).toBe(
      'missing',
    )
  })

  it('flags a tag with no language at all', () => {
    expect(
      publishTextCheck({ name: { en: 'Calm' }, description: { en: 'Quiet' }, tags: [{}] }),
    ).toEqual([{ field: 'tags', problem: 'missing', limit: null }])
  })

  it('passes a complete item', () => {
    expect(
      publishTextCheck({
        name: { ar: 'هدوء', en: 'Calm' },
        description: { ar: 'وصف', en: 'Quiet' },
      }),
    ).toEqual([])
  })
})

describe('search across variants', () => {
  it('indexes both languages', () => {
    expect(searchVariants({ ar: 'هدوء', en: 'Calm' })).toEqual(['هدوء', 'Calm'])
    expect(ITEM_LANGUAGES).toEqual(['ar', 'en'])
  })

  it('finds an item by its Arabic description when the name is English', () => {
    const field = { en: 'Calm for exams', ar: 'هدوء للامتحانات' }
    expect(matchesLocalized(field, 'امتحانات')).toBe(true)
    expect(matchesLocalized(field, 'exams')).toBe(true)
    expect(matchesLocalized(field, 'party')).toBe(false)
  })

  it('matches everything for an empty query', () => {
    expect(matchesLocalized({}, '  ')).toBe(true)
  })
})

describe('editing one language', () => {
  it('never overwrites the other language', () => {
    const field = setLanguage({ en: 'Calm' }, 'ar', 'هدوء')
    expect(field).toEqual({ en: 'Calm', ar: 'هدوء' })
    expect(removeLanguage(field, 'ar')).toEqual({ en: 'Calm' })
  })

  it('reports which languages are complete', () => {
    expect(completeness([{ ar: 'هدوء', en: 'Calm' }, { en: 'Quiet' }])).toEqual({
      filled: ['en'],
      missing: ['ar'],
    })
  })
})
