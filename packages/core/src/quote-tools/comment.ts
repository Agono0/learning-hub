/**
 * QTA-003: the reader's comment lives beside the quote, never inside it.
 */
import type { Quote } from './types'

/** The quote text is read only: there is no setter for it here, by design. */
export function setComment(quote: Quote, comment: string): Quote {
  const clean = comment.trim()
  const next: Quote = { ...quote }
  if (clean) next.comment = clean
  else delete next.comment
  return next
}

export function hasComment(quote: Quote): boolean {
  return typeof quote.comment === 'string' && quote.comment.trim().length > 0
}

/** QTA-003 rule 3: an export marks the two fields so they cannot be confused. */
export function commentBlock(quote: Quote): {
  text: string
  comment?: { key: 'quotes.comment.label'; params: { text: string } }
} {
  const block: {
    text: string
    comment?: { key: 'quotes.comment.label'; params: { text: string } }
  } = { text: quote.text }
  if (hasComment(quote))
    block.comment = { key: 'quotes.comment.label', params: { text: quote.comment!.trim() } }
  return block
}
