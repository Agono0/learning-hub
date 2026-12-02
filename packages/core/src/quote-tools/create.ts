/**
 * QTA-001: a selection becomes a quote with its source and an anchor.
 */
import { QUOTE_MAX_CHARS, type Quote, type QuoteResult, type QuoteSource } from './types'
import { defaultTitle } from '../fragments/save'

export interface CreateQuoteInput {
  text: string
  source: QuoteSource
  id?: string
  now?: Date
  tags?: string[]
}

export function createQuote(input: CreateQuoteInput): QuoteResult<{ quote: Quote }> {
  if (!input.text.trim()) return { ok: false, code: 'empty_selection' }
  if ([...input.text].length > QUOTE_MAX_CHARS) return { ok: false, code: 'too_long' }
  if (!input.source?.docId) return { ok: false, code: 'missing_source' }
  const at = (input.now ?? new Date()).toISOString()
  const quote: Quote = {
    id: input.id ?? `quote-${at}-${[...input.text].length}`,
    text: input.text,
    source: { ...input.source },
    collectionIds: [],
    tags: (input.tags ?? []).map((t) => t.trim()).filter(Boolean),
    createdAt: at,
  }
  return { ok: true, quote }
}

/** The card's heading: the source title, or the first words of the quote. */
export function quoteHeading(quote: Quote): string {
  return quote.source.title?.trim() || defaultTitle(quote.text, 60)
}

/** QTA-001 rule 4: where the source link opens. */
export function sourceTarget(quote: Quote): {
  docId: string
  pageLabel?: string
  anchor?: Quote['source']['anchor']
} {
  const target: { docId: string; pageLabel?: string; anchor?: Quote['source']['anchor'] } = {
    docId: quote.source.docId,
  }
  if (quote.source.pageLabel) target.pageLabel = quote.source.pageLabel
  if (quote.source.anchor) target.anchor = quote.source.anchor
  return target
}
