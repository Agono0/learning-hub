/**
 * Shared sticky notes: the record and its limits (COL-1010).
 * A sticky is short plain text on a shared page. Limits marked proposal are ours.
 */

export const STICKY_MAX_CHARS = 280
export const STICKIES_PER_PAGE = 100
/** Palette index 0 to 4. The colours themselves are set in the UI. */
export const STICKY_PALETTE_SIZE = 5

export interface Sticky {
  id: string
  pageId: string
  blockId: string
  offset: number
  colorIndex: number
  authorId: string
  text: string
}

export type StickyRefusal =
  | 'empty'
  | 'too_long'
  | 'bad_color'
  | 'page_full'
  | 'not_editor'
  | 'invalid_offset'

export type StickyResult = { ok: true; sticky: Sticky } | { ok: false; reason: StickyRefusal }

/** Plain-text length in characters (code points), so Arabic and emoji count once each. */
export function stickyLength(text: string): number {
  return [...text].length
}

/** Direction from the first strong letter: Arabic or Hebrew is rtl, Latin is ltr. */
export function stickyDirection(text: string): 'rtl' | 'ltr' {
  for (const ch of text) {
    if (/[֐-ࣿיִ-﷿ﹰ-﻿]/.test(ch)) return 'rtl'
    if (/\p{L}/u.test(ch)) return 'ltr'
  }
  return 'ltr'
}

export function createSticky(input: {
  id: string
  pageId: string
  blockId: string
  offset: number
  colorIndex: number
  authorId: string
  text: string
  stickiesOnPage: number
  authorCanEdit: boolean
}): StickyResult {
  if (!input.authorCanEdit) return { ok: false, reason: 'not_editor' }
  const text = input.text.trim()
  if (text.length === 0) return { ok: false, reason: 'empty' }
  if (stickyLength(text) > STICKY_MAX_CHARS) return { ok: false, reason: 'too_long' }
  if (!Number.isInteger(input.colorIndex) || input.colorIndex < 0 || input.colorIndex >= STICKY_PALETTE_SIZE) {
    return { ok: false, reason: 'bad_color' }
  }
  if (!Number.isInteger(input.offset) || input.offset < 0) return { ok: false, reason: 'invalid_offset' }
  if (input.stickiesOnPage >= STICKIES_PER_PAGE) return { ok: false, reason: 'page_full' }
  return {
    ok: true,
    sticky: {
      id: input.id,
      pageId: input.pageId,
      blockId: input.blockId,
      offset: input.offset,
      colorIndex: input.colorIndex,
      authorId: input.authorId,
      text,
    },
  }
}
