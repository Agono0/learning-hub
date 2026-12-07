/**
 * Manual collections (spec 05.39 KNW-520).
 *
 * A collection is a named, ordered, hand-picked list of note ids. The rules this file holds are the
 * ones a rename or a paste gets wrong: names are unique per owner compared case-folded and
 * whitespace-collapsed (so "Reading" and " reading " are the same list), a name is 1 to 80
 * characters and a description at most 300, counted in characters rather than UTF-16 units so an
 * emoji costs one, and the item cap is reached at 2000 live rows.
 */
import { describe, expect, it } from 'vitest'
import {
  COLLECTION_LIMITS,
  collectionIsFull,
  collectionNameKey,
  orderByPosition,
  validateCollectionDescription,
  validateCollectionName,
} from '../src/knowledge/collections'
import { en as readingEn } from '../src/i18n/catalogs/lanes/s5-rv5y-reading'

describe('the limits', () => {
  it('are the numbers the rules state', () => {
    expect(COLLECTION_LIMITS.nameMax).toBe(80)
    expect(COLLECTION_LIMITS.descriptionMax).toBe(300)
    expect(COLLECTION_LIMITS.itemsMax).toBe(2000)
    expect(COLLECTION_LIMITS.chipsShown).toBe(3)
  })
})

describe('the uniqueness key', () => {
  it('folds case and collapses whitespace, so two spellings are one list', () => {
    expect(collectionNameKey(readingEn['s5rv5y.hl.breadcrumb'])).toBe(
      collectionNameKey(' reading '),
    )
    expect(collectionNameKey('  Reading   List ')).toBe('reading list')
  })

  it('folds compatibility forms, so a full-width spelling is the same name', () => {
    expect(collectionNameKey('Ｒｅａｄｉｎｇ')).toBe('reading')
  })
})

describe('the name', () => {
  it('refuses an empty or whitespace-only name', () => {
    expect(validateCollectionName('')).toEqual({ code: 'empty_name' })
    expect(validateCollectionName('   ')).toEqual({ code: 'empty_name' })
  })

  it('accepts eighty characters and refuses eighty-one', () => {
    expect(validateCollectionName('a'.repeat(80))).toBeNull()
    expect(validateCollectionName('a'.repeat(81))).toEqual({ code: 'name_too_long' })
  })

  it('counts characters, so eighty emoji are a legal name and eighty-one are not', () => {
    // 80 code points is 160 UTF-16 units: a length check on the string would refuse this.
    expect(validateCollectionName('😀'.repeat(80))).toBeNull()
    expect(validateCollectionName('😀'.repeat(81))).toEqual({ code: 'name_too_long' })
  })
})

describe('the description', () => {
  it('treats empty as none', () => {
    expect(validateCollectionDescription(null)).toBeNull()
    expect(validateCollectionDescription(undefined)).toBeNull()
    expect(validateCollectionDescription('')).toBeNull()
  })

  it('accepts three hundred characters and refuses three hundred and one', () => {
    expect(validateCollectionDescription('a'.repeat(300))).toBeNull()
    expect(validateCollectionDescription('a'.repeat(301))).toEqual({
      code: 'description_too_long',
    })
    expect(validateCollectionDescription('😀'.repeat(300))).toBeNull()
  })
})

describe('the item cap', () => {
  it('is reached at 2000 live rows, not at 2001', () => {
    expect(collectionIsFull(1999)).toBe(false)
    expect(collectionIsFull(2000)).toBe(true)
    expect(collectionIsFull(2500)).toBe(true)
  })
})

describe('the order', () => {
  it('sorts by the stored fractional position, not by insertion', () => {
    const items = [{ position: 'a1' }, { position: 'a0' }, { position: 'Z' }]
    expect(orderByPosition(items).map((i) => i.position)).toEqual(['Z', 'a0', 'a1'])
  })

  it('leaves the input untouched and keeps equal positions in their order', () => {
    const items = [
      { position: 'a1', id: 'first' },
      { position: 'a1', id: 'second' },
    ]
    const sorted = orderByPosition(items)
    expect(sorted.map((i) => i.id)).toEqual(['first', 'second'])
    expect(items.map((i) => i.id)).toEqual(['first', 'second'])
  })
})
