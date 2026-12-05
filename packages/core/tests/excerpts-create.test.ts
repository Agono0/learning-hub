import { describe, expect, it } from 'vitest'
import { EXCERPT_MAX_CHARS, createExcerpt, excerptLink } from '../src/excerpts/create'

const doc = 'The quick brown fox jumps over the lazy dog'
const base = { id: 'e1', docId: 'd1', doc, createdAt: 10 }

describe('create an excerpt (QTA-001)', () => {
  it('stores the exact selected text and an anchor', () => {
    const start = doc.indexOf('quick brown')
    const result = createExcerpt({ ...base, start, end: start + 'quick brown'.length })
    expect(result.kind).toBe('ok')
    expect(result.kind === 'ok' && result.excerpt.text).toBe('quick brown')
    expect(result.kind === 'ok' && result.excerpt.anchor.quote).toBe('quick brown')
  })

  it('tells an out of range selection apart from an empty one', () => {
    expect(createExcerpt({ ...base, start: -1, end: 4 }).kind).toBe('badRange')
    expect(createExcerpt({ ...base, start: 0, end: doc.length + 1 }).kind).toBe('badRange')
    expect(createExcerpt({ ...base, start: 5, end: 5 }).kind).toBe('badRange')
    expect(createExcerpt({ ...base, start: 3, end: 4 }).kind).toBe('empty')
  })

  it('refuses a selection longer than the cap and says how long it was', () => {
    const long = 'x'.repeat(EXCERPT_MAX_CHARS + 1)
    const result = createExcerpt({
      id: 'e1',
      docId: 'd1',
      doc: long,
      start: 0,
      end: long.length,
      createdAt: 10,
    })
    expect(result).toEqual({
      kind: 'tooLong',
      chars: EXCERPT_MAX_CHARS + 1,
      max: EXCERPT_MAX_CHARS,
    })
  })

  it('accepts a selection exactly at the cap', () => {
    const atCap = 'y'.repeat(EXCERPT_MAX_CHARS)
    expect(
      createExcerpt({
        id: 'e1',
        docId: 'd1',
        doc: atCap,
        start: 0,
        end: atCap.length,
        createdAt: 10,
      }).kind,
    ).toBe('ok')
  })

  it('builds the link from the anchor', () => {
    const start = doc.indexOf('lazy')
    const result = createExcerpt({ ...base, start, end: start + 4 })
    expect(result.kind === 'ok' && excerptLink(result.excerpt)).toBe(
      `learning-hub://doc/d1?anchor=${start}`,
    )
  })
})
