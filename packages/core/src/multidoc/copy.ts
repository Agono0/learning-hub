/**
 * WDW-004: a quote copied from one pane into another keeps where it came from,
 * and the copy can be undone without touching anything else in the target.
 */
export interface SourceRef {
  documentId: string
  page: number
  anchorStart: number
  anchorEnd: number
}

export interface CopiedQuote {
  text: string
  source: SourceRef
  insertedAt: number
}

export interface CopyTarget {
  text: string
  quotes: CopiedQuote[]
}

export function copyQuote(
  target: CopyTarget,
  text: string,
  source: SourceRef,
  at?: number,
): CopyTarget {
  const position = Math.min(target.text.length, Math.max(0, at ?? target.text.length))
  return {
    text: target.text.slice(0, position) + text + target.text.slice(position),
    quotes: [...target.quotes, { text, source, insertedAt: position }],
  }
}

/** Undo removes the most recent quote this copy made and leaves the rest alone. */
export function undoCopy(target: CopyTarget): CopyTarget {
  const last = target.quotes.at(-1)
  if (!last) return target
  const before = target.text.slice(0, last.insertedAt)
  const after = target.text.slice(last.insertedAt + last.text.length)
  return { text: before + after, quotes: target.quotes.slice(0, -1) }
}

/** The citation a reader can paste elsewhere: document, page and the words. */
export function quoteCitation(quote: CopiedQuote): string {
  return `"${quote.text}" (${quote.source.documentId}, page ${quote.source.page})`
}
