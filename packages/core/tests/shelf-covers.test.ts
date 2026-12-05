import { describe, expect, it } from 'vitest'
import { COVER_MAX_BYTES, coverSpec, initialsOf } from '../src/shelf/covers'

describe('covers (SHL-004)', () => {
  it('uses the file cover when it is within the cap', () => {
    expect(coverSpec('d1', 'Title', { bytes: 1000, edge: 300 }).kind).toBe('file')
  })

  it('falls back to a placeholder over the byte cap or the edge cap', () => {
    expect(coverSpec('d1', 'Title', { bytes: COVER_MAX_BYTES + 1, edge: 300 }).kind).toBe(
      'placeholder',
    )
    expect(coverSpec('d1', 'Title', { bytes: 1000, edge: 900 }).kind).toBe('placeholder')
    expect(coverSpec('d1', 'Title', null).kind).toBe('placeholder')
  })

  it('always carries the title as alt text', () => {
    expect(coverSpec('d1', 'On Reading', null).alt).toBe('On Reading')
  })

  it('takes initials from two words in either script', () => {
    expect(initialsOf('On Reading')).toBe('OR')
    expect(initialsOf('قراءة منظمة')).toBe('قم')
    expect(initialsOf('   ')).toBe('')
  })

  it('keeps the same tint for the same document and changes the cache key with the input', () => {
    const a = coverSpec('d1', 'Title', null)
    expect(coverSpec('d1', 'Title', null).tint).toBe(a.tint)
    expect(coverSpec('d1', 'Title', { bytes: 10, edge: 10 }).cacheKey).not.toBe(a.cacheKey)
  })
})
