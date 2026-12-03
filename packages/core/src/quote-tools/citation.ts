/**
 * QTA-005: a citation line for a quote, from what the source actually carries.
 * A field the source does not have is marked missing rather than filled in with a
 * guess, because a citation that invents an author or a year is worse than one
 * that admits it does not know.
 */
import type { Quote } from './types'

export interface CitationFields {
  author?: string
  title?: string
  year?: string
  pageLabel?: string
}

export interface Citation {
  /** The fields that were present. */
  line: string
  /** The fields the source did not carry, so the export can mark them. */
  missing: (keyof CitationFields)[]
}

const ORDER: (keyof CitationFields)[] = ['author', 'year', 'title', 'pageLabel']

export function citationFor(
  quote: Quote,
  fields: CitationFields,
  style: 'plain' | 'rich' = 'plain',
): Citation {
  const present: string[] = []
  const missing: (keyof CitationFields)[] = []
  for (const key of ORDER) {
    const value = (
      key === 'pageLabel' ? (fields.pageLabel ?? quote.source.pageLabel) : fields[key]
    )?.trim()
    if (value) present.push(value)
    else missing.push(key)
  }
  const line = style === 'rich' ? `*${present.join('* *')}*` : present.join(', ')
  return { line, missing }
}
