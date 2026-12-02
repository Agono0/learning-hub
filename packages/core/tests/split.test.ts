/**
 * Extract and split rules (spec 05.50, KNW-630 to KNW-633).
 */
import { describe, expect, it } from 'vitest'
import {
  EXTRACT_MAX_CHARS,
  EXTRACT_TITLE_MAX,
  extractTitle,
  planExtract,
} from '../src/knowledge/split'

describe('extractTitle', () => {
  it('takes the first line of content', () => {
    expect(extractTitle('First line\nsecond')).toBe('First line')
    expect(extractTitle('\n\n  indented first  \nrest')).toBe('indented first')
  })

  it('cuts at 80 characters and keeps a short line whole', () => {
    expect(extractTitle('a'.repeat(EXTRACT_TITLE_MAX))).toBe('a'.repeat(EXTRACT_TITLE_MAX))
    expect(extractTitle('a'.repeat(EXTRACT_TITLE_MAX + 5))).toBe('a'.repeat(EXTRACT_TITLE_MAX))
  })

  it('returns an empty title for a blank selection', () => {
    expect(extractTitle('   \n\t\n')).toBe('')
  })
})

describe('planExtract', () => {
  const doc = 'alpha\n\nbeta gamma\n\ndelta'

  it('plans the title and body from a range', () => {
    expect(planExtract({ doc, start: 7, end: 17 })).toEqual({
      ok: true,
      title: 'beta gamma',
      body: 'beta gamma',
    })
  })

  it('refuses an empty selection', () => {
    expect(planExtract({ doc, start: 5, end: 7 })).toEqual({ ok: false, code: 'empty-selection' })
    expect(planExtract({ doc, start: 3, end: 3 })).toEqual({ ok: false, code: 'empty-selection' })
  })

  it('refuses a selection over the limit and accepts one at it', () => {
    const big = 'x'.repeat(EXTRACT_MAX_CHARS + 1)
    expect(planExtract({ doc: big, start: 0, end: big.length })).toEqual({
      ok: false,
      code: 'too-long',
    })
    const atLimit = 'y'.repeat(EXTRACT_MAX_CHARS)
    expect(planExtract({ doc: atLimit, start: 0, end: atLimit.length })).toMatchObject({ ok: true })
  })

  it('clamps a range that runs past the document', () => {
    expect(planExtract({ doc, start: 19, end: 999 })).toEqual({
      ok: true,
      title: 'delta',
      body: 'delta',
    })
  })

  it('keeps block ids inside the selection', () => {
    const withId = 'first paragraph ^blk1\nsecond ^blk2'
    expect(planExtract({ doc: withId, start: 0, end: withId.length })).toEqual({
      ok: true,
      title: 'first paragraph ^blk1',
      body: withId,
    })
  })
})
