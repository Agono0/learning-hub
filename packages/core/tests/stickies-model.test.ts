/** Sticky note record and limits (COL-1010). */
import { describe, expect, it } from 'vitest'
import { STICKIES_PER_PAGE, STICKY_MAX_CHARS, createSticky, stickyDirection } from '../src/stickies/model'

const base = {
  id: 's1',
  pageId: 'p1',
  blockId: 'b1',
  offset: 0,
  colorIndex: 0,
  authorId: 'u1',
  text: 'Check the diagram',
  stickiesOnPage: 0,
  authorCanEdit: true,
}

describe('COL 1010 a shared sticky note', () => {
  it('add works and stores page, block, offset, colour and author', () => {
    const r = createSticky(base)
    expect(r).toEqual({
      ok: true,
      sticky: { id: 's1', pageId: 'p1', blockId: 'b1', offset: 0, colorIndex: 0, authorId: 'u1', text: 'Check the diagram' },
    })
  })

  it('a sticky holds up to 280 characters and 281 is refused', () => {
    expect(createSticky({ ...base, text: 'a'.repeat(STICKY_MAX_CHARS) }).ok).toBe(true)
    expect(createSticky({ ...base, text: 'a'.repeat(STICKY_MAX_CHARS + 1) })).toEqual({ ok: false, reason: 'too_long' })
  })

  it('the 280 limit counts characters, not bytes, for Arabic text', () => {
    const arabic = 'م'.repeat(STICKY_MAX_CHARS)
    expect(createSticky({ ...base, text: arabic }).ok).toBe(true)
  })

  it('the palette has 5 colours and an index outside it is refused', () => {
    expect(createSticky({ ...base, colorIndex: 4 }).ok).toBe(true)
    expect(createSticky({ ...base, colorIndex: 5 })).toEqual({ ok: false, reason: 'bad_color' })
  })

  it('a page holds at most 100 stickies', () => {
    expect(createSticky({ ...base, stickiesOnPage: STICKIES_PER_PAGE - 1 }).ok).toBe(true)
    expect(createSticky({ ...base, stickiesOnPage: STICKIES_PER_PAGE })).toEqual({ ok: false, reason: 'page_full' })
  })

  it('a viewer cannot add a sticky; empty text is refused', () => {
    expect(createSticky({ ...base, authorCanEdit: false })).toEqual({ ok: false, reason: 'not_editor' })
    expect(createSticky({ ...base, text: '   ' })).toEqual({ ok: false, reason: 'empty' })
  })

  it('direction comes from the first strong letter', () => {
    expect(stickyDirection('مرحبا hello')).toBe('rtl')
    expect(stickyDirection('hello مرحبا')).toBe('ltr')
    expect(stickyDirection('123 !!')).toBe('ltr')
  })
})
