/**
 * The literature note for a source (spec 18/06 RWF-006).
 *
 * Each source can have one literature note: a normal note that links to the source and holds the
 * summary, the key quotes and the person's own thoughts. The quotes come from the highlights that
 * were kept, each as a blockquote with a backlink, so a quote in the note can always be traced to the
 * page it came from.
 *
 * Three rules make the note honest rather than decorative:
 *
 *  - The citation line is recorded as it was at the time of writing, and a later change to the
 *    source's metadata is reported as a warning instead of silently rewriting the note (rule 3).
 *  - A missing author or year is left out of the citation rather than guessed, the same rule the
 *    citation module already follows (CIT-001).
 *  - Deleting the source keeps the note and marks its link broken; the note is a normal note and
 *    stays editable and linkable from anywhere (rules 4 and 5).
 *
 * Pure: the note's Markdown is built here, and the note repo stores it.
 */
import { formatCitation, type CiteFormat, type CiteMetadata } from './cite'
import type { ReadingReason } from './inbox'

/** The supertag a literature note carries, so the notes list can find them. */
export const LITERATURE_SUPERTAG = 'literature'

/** The heading the quotes are inserted under (rule 2). */
export const QUOTES_HEADING = '## Key quotes'

/** The heading the note is created with (rule 1). */
export const SUMMARY_HEADING = '## Summary'

/** What the source record can tell the note. */
export interface LiteratureSource {
  id: number
  title: string
  url?: string | null
  kind?: string | null
  author?: string | null
  year?: string | null
  /** The reading reason the source was queued with, when it came through the inbox. */
  reason?: ReadingReason | null
}

/** One kept highlight, as the note quotes it. */
export interface LiteratureQuote {
  highlightId: number
  text: string
  /** The page label the reader shows, already formatted by the caller (PGM-008). */
  pageLabel?: string | null
  /** The person's own note on the highlight, kept with the quote when there is one. */
  note?: string | null
}

export interface LiteratureNoteFields {
  sourceId: string
  sourceTitle: string
  sourceUrl: string
  sourceKind: string
  citation: string
  citationFormat: string
  citedAt: string
}

export interface LiteratureNoteDraft {
  title: string
  content: string
  fields: LiteratureNoteFields
  /** Things the person should know about the note they just made; empty when there is nothing. */
  warnings: string[]
}

/** The note's title: the source's title, marked as a literature note so two notes never clash. */
export function literatureNoteTitle(source: Pick<LiteratureSource, 'title'>): string {
  const title = source.title.trim()
  return title === '' ? 'Literature note' : `Literature note — ${title}`
}

/** The `[[wikilink]]` a backlink uses; a bracket in the title would end the link early, so it goes. */
export function backlinkLabel(sourceTitle: string): string {
  return `[[${sourceTitle.replace(/[[\]]/g, '').trim()}]]`
}

/**
 * Rule 2: one quote as a Markdown blockquote with its backlink and page. A quote with no page still
 * gets the backlink, because the source is the useful part; an empty quote is not written at all.
 */
export function quoteBlock(quote: LiteratureQuote, sourceTitle: string): string {
  const lines = quote.text
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line !== '')
  if (lines.length === 0) return ''
  const page = quote.pageLabel && quote.pageLabel.trim() !== '' ? `, ${quote.pageLabel.trim()}` : ''
  const body = lines.map((line) => `> ${line}`).join('\n')
  const note =
    quote.note && quote.note.trim() !== ''
      ? `\n>\n> _${quote.note.trim().replace(/\n/g, ' ')}_`
      : ''
  return `${body}${note}\n>\n> — ${backlinkLabel(sourceTitle)}${page}`
}

/** Rule 3: the citation line, built only from fields the source actually has. */
export function literatureCitation(
  source: Pick<LiteratureSource, 'title' | 'author' | 'year'>,
  format: CiteFormat = 'plain',
): string {
  const meta: CiteMetadata = {
    title: source.title.trim() === '' ? null : source.title.trim(),
    author: source.author?.trim() || null,
    year: source.year?.trim() || null,
  }
  return formatCitation(meta, { format, pageLabel: null })
}

/** Rule 1: the template the note is created with, before any quote is inserted. */
export function literatureNoteTemplate(input: {
  source: LiteratureSource
  format?: CiteFormat
  citedAt?: Date
}): LiteratureNoteDraft {
  const { source } = input
  const format = input.format ?? 'plain'
  const citation = literatureCitation(source, format)
  const warnings: string[] = []
  if (!source.author || source.author.trim() === '') warnings.push('missing-author')
  if (!source.year || source.year.trim() === '') warnings.push('missing-year')
  const link = source.url && source.url.trim() !== '' ? `\n\nSource: ${source.url.trim()}` : ''
  const content = [
    SUMMARY_HEADING,
    '',
    '_One or two sentences in my own words._',
    '',
    QUOTES_HEADING,
    '',
    '_Quotes I kept while reading appear here._',
    '',
    '## My thoughts',
    '',
    '',
    '## Citation',
    '',
    citation,
    '',
    `Linked from ${backlinkLabel(source.title)}.${link}`,
    '',
  ].join('\n')
  return {
    title: literatureNoteTitle(source),
    content,
    fields: {
      sourceId: String(source.id),
      sourceTitle: source.title,
      sourceUrl: source.url?.trim() ?? '',
      sourceKind: source.kind?.trim() ?? '',
      citation,
      citationFormat: format,
      citedAt: (input.citedAt ?? new Date()).toISOString(),
    },
    warnings,
  }
}

export interface InsertQuotesResult {
  content: string
  /** How many quotes were written; an empty quote is counted as skipped, not inserted. */
  inserted: number
  skipped: number
}

/**
 * Rule 2: insert kept highlights under the quotes heading, in one action. Existing text is kept and
 * the new quotes go at the end of the section, so inserting twice does not reorder the note. A note
 * with no quotes heading gets one before the insertion.
 */
export function insertQuotes(
  content: string,
  quotes: readonly LiteratureQuote[],
  sourceTitle: string,
): InsertQuotesResult {
  const blocks: string[] = []
  let skipped = 0
  for (const quote of quotes) {
    const block = quoteBlock(quote, sourceTitle)
    if (block === '') skipped += 1
    else blocks.push(block)
  }
  if (blocks.length === 0) return { content, inserted: 0, skipped }

  const addition = blocks.join('\n\n')
  const headingAt = content.indexOf(QUOTES_HEADING)
  if (headingAt === -1) {
    const next = `${content.trimEnd()}\n\n${QUOTES_HEADING}\n\n${addition}\n`
    return { content: next, inserted: blocks.length, skipped }
  }
  // The section ends at the next heading of the same or a higher level.
  const afterHeading = headingAt + QUOTES_HEADING.length
  const rest = content.slice(afterHeading)
  const nextHeading = /\n#{1,2} /.exec(rest)
  if (nextHeading === null) {
    const next = `${content.trimEnd()}\n\n${addition}\n`
    return { content: next, inserted: blocks.length, skipped }
  }
  const cut = afterHeading + nextHeading.index
  const before = content.slice(0, cut).trimEnd()
  const after = content.slice(cut)
  const next = `${before}\n\n${addition}\n${after.startsWith('\n') ? '' : '\n'}${after}`
  return { content: next, inserted: blocks.length, skipped }
}

export interface CitationChange {
  changed: boolean
  stored: string
  current: string
}

/**
 * Rule 3: a warning when the source's citation no longer matches the line the note recorded. It
 * reports the difference and never rewrites the note: the person wrote that line against a source
 * they were holding, and only they know which one is right.
 */
export function citationChange(
  fields: Pick<LiteratureNoteFields, 'citation'>,
  source: Pick<LiteratureSource, 'title' | 'author' | 'year'>,
  format: CiteFormat = 'plain',
): CitationChange {
  const current = literatureCitation(source, format)
  return { changed: fields.citation.trim() !== current.trim(), stored: fields.citation, current }
}

/** Rule 4: a note whose source has been deleted keeps the note and says the link is broken. */
export type SourceLinkState = 'linked' | 'broken'

export function sourceLinkState(
  fields: Pick<LiteratureNoteFields, 'sourceId'>,
  exists: boolean,
): SourceLinkState {
  return fields.sourceId.trim() === '' || !exists ? 'broken' : 'linked'
}

/** The message key the note shows when its source is gone (rule 4). */
export const BROKEN_SOURCE_KEY = 'l18.inbox.note.brokenSource'

/** The message key the note shows when the citation moved (rule 3). */
export const CITATION_CHANGED_KEY = 'l18.inbox.note.citationChanged'

/**
 * The quotes a note would insert from a set of highlights: kept ones only, deduped by id, and capped
 * so a source with a thousand highlights does not turn one action into a copy of the source.
 */
export const MAX_INSERTED_QUOTES = 100

export function quotesFromHighlights(
  highlights: readonly LiteratureQuote[],
  opts: { max?: number } = {},
): LiteratureQuote[] {
  const max = opts.max ?? MAX_INSERTED_QUOTES
  const seen = new Set<number>()
  const out: LiteratureQuote[] = []
  for (const quote of highlights) {
    if (out.length >= max) break
    if (seen.has(quote.highlightId)) continue
    if (quote.text.trim() === '') continue
    seen.add(quote.highlightId)
    out.push(quote)
  }
  return out
}

/** The `fields.kind` value that marks a note as a literature note; the notes list filters on it. */
export const LITERATURE_KIND = 'literature'

/**
 * The note's stored fields: the draft's own fields plus the kind marker, as the flat string map the
 * notes repo keeps. Values are strings because the field map is shared with the note editor.
 */
export function literatureNoteFields(draft: LiteratureNoteDraft): Record<string, string> {
  return { kind: LITERATURE_KIND, ...draft.fields }
}
