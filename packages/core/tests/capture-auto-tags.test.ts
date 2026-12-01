import { describe, expect, it } from 'vitest'
import {
  autoTagsFor,
  validatePattern,
  withRemovedTag,
  MAX_PATTERNS,
  type AutoTagPattern,
} from '../src/capture/auto-tags'

const p = (
  id: string,
  tag: string,
  matches: (string | number)[],
  enabled = true,
): AutoTagPattern => ({
  id,
  tag,
  matches,
  enabled,
})
const none = { existingTags: [] as string[], removedTags: [] as string[] }

describe('auto tags (RLS-003)', () => {
  it('adds a tag marked auto when a course code is in the text', () => {
    const hits = autoTagsFor([p('a', 'cs101', ['CS101'])], {
      text: 'Notes for cs101 lecture 3',
      ...none,
    })
    expect(hits).toEqual([{ patternId: 'a', tag: 'cs101', auto: true }])
  })

  it('matches Arabic text with the Arabic fold (alef, ta marbuta, marks)', () => {
    const hits = autoTagsFor([p('a', 'رياضيات', ['الرياضيات'])], {
      text: 'محاضرةُ الرِّياضيّات اليوم',
      ...none,
    })
    expect(hits).toHaveLength(1)
    const alef = autoTagsFor([p('b', 'أحياء', ['إحياء'])], { text: 'درس احياء', ...none })
    expect(alef).toHaveLength(1)
  })

  it('numbers match as digits, Arabic-Indic digits included', () => {
    expect(autoTagsFor([p('a', 'c101', [101])], { text: 'قاعة ١٠١', ...none })).toHaveLength(1)
    expect(autoTagsFor([p('a', 'c101', [101])], { text: 'room 101', ...none })).toHaveLength(1)
  })

  it('a removed tag stays removed for that item, but not for another item', () => {
    const patterns = [p('a', 'cs101', ['CS101'])]
    const removed = withRemovedTag([], 'CS101')
    expect(
      autoTagsFor(patterns, { text: 'CS101 notes', existingTags: [], removedTags: removed }),
    ).toEqual([])
    expect(autoTagsFor(patterns, { text: 'CS101 other item', ...none })).toHaveLength(1)
  })

  it('never adds a tag the item already has, or the same tag twice', () => {
    const patterns = [p('a', 'x', ['alpha']), p('b', 'x', ['beta'])]
    expect(autoTagsFor(patterns, { text: 'alpha beta', ...none })).toHaveLength(1)
    expect(autoTagsFor(patterns, { text: 'alpha', existingTags: ['X'], removedTags: [] })).toEqual(
      [],
    )
  })

  it('skips disabled patterns and empty needles', () => {
    expect(autoTagsFor([p('a', 'x', ['alpha'], false)], { text: 'alpha', ...none })).toEqual([])
    expect(autoTagsFor([p('a', 'x', ['  '])], { text: 'anything', ...none })).toEqual([])
  })

  it('patterns are a plain list: they see only the list they are given (per user)', () => {
    expect(autoTagsFor([], { text: 'CS101', ...none })).toEqual([])
  })

  it('validates before saving', () => {
    expect(validatePattern({ tag: '', matches: ['a'] }, 0)).toBe('empty-tag')
    expect(validatePattern({ tag: 't', matches: [] }, 0)).toBe('no-matches')
    expect(validatePattern({ tag: 't', matches: ['a'] }, MAX_PATTERNS)).toBe('too-many-patterns')
    expect(validatePattern({ tag: 't', matches: ['a'] }, 0)).toBeNull()
  })
})
