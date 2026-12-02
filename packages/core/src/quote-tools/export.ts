/**
 * QTA-008: export quotes as text or Markdown, in collection order, with the
 * comments if asked for and without the tags the reader marked private.
 */
import type { Quote, QuoteCollection } from './types'
import { lengthNote } from './length'

export interface ExportOptions {
  markdown?: boolean
  includeComments?: boolean
  /** Tags that never leave the device (QTA-008 rule 4). */
  privateTags?: string[]
  hideLengthNote?: boolean
}

export interface QuoteExport {
  text: string
  /** The note shown above the export, when a quote is long. */
  lengthNote: { key: 'quotes.length.long'; params: { words: number; limit: number } } | null
  /** Suggested file name, from the collection (QTA-008 rule 5). */
  fileName: string
}

function visibleTags(quote: Quote, privateTags: string[]): string[] {
  return quote.tags.filter((tag) => !privateTags.includes(tag))
}

export function exportQuotes(
  quotes: Quote[],
  collection: QuoteCollection | null,
  options: ExportOptions = {},
): QuoteExport {
  const ordered = collection
    ? collection.quoteIds
        .map((id) => quotes.find((q) => q.id === id))
        .filter((q): q is Quote => Boolean(q))
    : quotes
  const blocks = ordered.map((quote) => {
    const lines: string[] = []
    const source = quote.source.title ?? quote.source.docId
    const page = quote.source.pageLabel ? `, ${quote.source.pageLabel}` : ''
    if (options.markdown) {
      lines.push(`> ${quote.text.split('\n').join('\n> ')}`)
      lines.push('')
      lines.push(`From ${source}${page}`)
      if (options.includeComments && quote.comment) lines.push('', quote.comment)
      const tags = visibleTags(quote, options.privateTags ?? [])
      if (tags.length > 0) lines.push('', tags.map((t) => `#${t}`).join(' '))
    } else {
      lines.push(`"${quote.text}"`)
      lines.push(`From ${source}${page}`)
      if (options.includeComments && quote.comment) lines.push(quote.comment)
      const tags = visibleTags(quote, options.privateTags ?? [])
      if (tags.length > 0) lines.push(tags.join(' '))
    }
    return lines.join('\n')
  })
  const long = ordered
    .map((quote) => lengthNote(quote, { hidden: options.hideLengthNote, onExport: true }))
    .find((note) => note !== null)
  const name = (collection?.name ?? 'quotes')
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, '-')
  return {
    text: blocks.join(options.markdown ? '\n\n---\n\n' : '\n\n'),
    lengthNote: long ?? null,
    fileName: `${name || 'quotes'}.${options.markdown ? 'md' : 'txt'}`,
  }
}
