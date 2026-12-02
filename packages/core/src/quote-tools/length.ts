/**
 * QTA-004: a gentle reminder when a quote is long, on export only, and never
 * dressed up as legal advice.
 */
import { QUOTE_LONG_WORDS, type Quote } from './types'

export function wordCount(text: string): number {
  const words = text.trim().split(/\s+/).filter(Boolean)
  return words.length
}

export interface LengthNote {
  key: 'quotes.length.long'
  params: { words: number; limit: number }
}

/** Null when the quote is short, hidden by the reader, or not being exported. */
export function lengthNote(
  quote: Quote,
  options: { hidden?: boolean; onExport?: boolean } = {},
): LengthNote | null {
  if (options.hidden) return null
  if (options.onExport === false) return null
  const words = wordCount(quote.text)
  if (words <= QUOTE_LONG_WORDS) return null
  return { key: 'quotes.length.long', params: { words, limit: QUOTE_LONG_WORDS } }
}
