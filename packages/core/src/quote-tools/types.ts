/**
 * Quote and excerpt tools (spec area 44, QTA-001 to QTA-008): a selection turned
 * into a quote card with its source, the collections it belongs to, the reader's
 * own comment kept apart from the words quoted, and the ways a quote goes stale.
 *
 * AS-BUILT: nothing turned a selection into a reusable quote. The rule that
 * shapes the rest of it: the quoted text is stored as it was and is never
 * rewritten, so a changed source is flagged rather than silently updated.
 */
import type { TextAnchor } from '../anchors'

/** QTA-001 rule 5: a longer selection than this is refused at creation. */
export const QUOTE_MAX_CHARS = 2000
/** QTA-004 rule 1: past this many words, an export carries a gentle note. */
export const QUOTE_LONG_WORDS = 300

export interface QuoteSource {
  docId: string
  title?: string
  /** A page label as printed: `p. 12`, `ف ١٢`, a chapter. */
  pageLabel?: string
  anchor?: TextAnchor
}

export interface Quote {
  id: string
  /** The words quoted, exactly as selected (QTA-003 rule 4: read only). */
  text: string
  source: QuoteSource
  /** QTA-003 rule 1: the reader's own words, in their own field. */
  comment?: string
  collectionIds: string[]
  tags: string[]
  createdAt: string
  /** QTA-006: set when the source no longer holds this text. */
  stale?: boolean
}

export interface QuoteCollection {
  id: string
  name: string
  /** Hand order (QTA-002 rule 2), never alphabetical by accident. */
  quoteIds: string[]
  createdAt: string
}

export type QuoteErrorCode =
  'empty_selection' | 'too_long' | 'missing_source' | 'missing_quote' | 'missing_collection'

export interface QuoteError {
  ok: false
  code: QuoteErrorCode
}

export type QuoteResult<T> = ({ ok: true } & T) | QuoteError
