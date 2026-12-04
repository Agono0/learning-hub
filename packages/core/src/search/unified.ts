/**
 * One search over documents, highlights, annotations, handwriting and attached-file text (SRCH-1).
 *
 * The pure half: matching, snippets with ranges, ranking and grouping. Every comparison runs through `fold.ts`
 * (`foldArabicWithMap`), so there is one answer to "are these the same word" and a match is always marked on the
 * reader's own spelling. The rank order is written once, in RANK_ORDER, and `rankOf` is the only reader of it.
 * `library-run.ts` is the orchestrator that feeds this module and decides which state the screen is in.
 */
import { isArabicMark } from '../i18n/arabic-text'
import { foldText, foldWithMap, originalRange, type FoldOptions } from './fold'
import { annotationHasSearchableText, type MatchedField, type ResultKind } from './library'
import { confidenceBand, type ConfidenceBand } from './ink'
import { feedsReview, stateKeyOf, includedByFilter, type HighlightStateFilter } from './highlights'
import type { LibraryQuery, SourceKind } from './query'
import type { HighlightTriageState } from '../reading'

export type ExtraKind = `ext:${string}`
export type UnifiedKind = ResultKind | 'attachment' | ExtraKind

/** The built-in kinds in the order their groups appear. Extra kinds follow, in registration order. */
export const UNIFIED_KINDS: readonly (ResultKind | 'attachment')[] = [
  'document',
  'highlight',
  'annotation',
  'ink',
  'attachment',
]

/**
 * The rank order, stated once: a title beats an author, which beats a highlight, a note, handwriting, a document's
 * body and then attached-file text. A hit sorts by its place here, then by how many matches it holds, then by title.
 */
export const RANK_ORDER = [
  'title',
  'author',
  'highlight',
  'annotation',
  'ink',
  'body',
  'attachment',
  'extra',
] as const
export type RankKey = (typeof RANK_ORDER)[number]

function rankOf(key: RankKey): number {
  return RANK_ORDER.indexOf(key)
}

export interface TextRange {
  start: number
  end: number
}

export interface UnifiedSnippet {
  text: string
  ranges: TextRange[]
}

export interface DocumentRow {
  id: string
  title: string
  author?: string | null
  body: string
  kind: SourceKind
  addedAt: string
}

export interface HighlightRow {
  id: string
  documentId: string
  documentTitle: string
  documentKind: SourceKind
  text: string
  note?: string | null
  triaged: HighlightTriageState
  promptId?: string | null
  needsReanchor?: boolean
  createdAt: string
}

export interface InkRow {
  pageId: string
  ownerType: string
  ownerId: string
  pageNo: number
  title: string
  text: string
  confidence: number
}

export interface AttachmentRow {
  pageId: string
  pageTitle: string
  blockId: string
  /** The index row's text: for each embedded file, its name on the first line and its text after. */
  text: string
  trashed?: boolean
}

export interface ExtraRow {
  id: string
  documentId: string
  title: string
  text: string
  page?: number | null
  blockId?: string | null
  href?: string | null
}

export interface UnifiedHit {
  kind: UnifiedKind
  id: string
  documentId: string
  title: string
  snippet: UnifiedSnippet
  matchCount: number
  rank: number
  matchedField?: MatchedField
  /** The page a hit sits on: a notebook page number for ink, a workspace page id for an attachment. */
  page?: number | string | null
  blockId?: string | null
  fileName?: string | null
  stateKey?: string
  feedsReview?: boolean
  needsReanchor?: boolean
  recognized?: boolean
  band?: ConfidenceBand
  trashed?: boolean
  href: string | null
}

const SNIPPET_CHARS = 160

function isLetterOrDigit(ch: string | undefined): boolean {
  return ch !== undefined && /[\p{L}\p{N}]/u.test(ch)
}

/** The folded terms a query asks for: words (whole word, or prefix with a trailing star) and phrases. */
export interface Terms {
  words: { text: string; prefix: boolean }[]
  phrases: string[]
  excluded: { text: string; prefix: boolean }[]
}

export function termsOf(query: LibraryQuery, opts: FoldOptions = {}): Terms {
  const word = (raw: string) => {
    const prefix = raw.endsWith('*')
    return { text: foldText(prefix ? raw.slice(0, -1) : raw, opts), prefix }
  }
  return {
    words: query.words.map(word).filter((w) => w.text !== ''),
    phrases: query.phrases.map((p) => foldText(p, opts)).filter((p) => p !== ''),
    excluded: query.excluded.map(word).filter((w) => w.text !== ''),
  }
}

interface Occurrence {
  start: number
  end: number
}

/** Occurrences of a folded needle in folded text, whole word unless `prefix`. Positions are folded offsets. */
function occurrences(folded: string, needle: string, prefix: boolean): Occurrence[] {
  const out: Occurrence[] = []
  if (needle === '') return out
  let at = folded.indexOf(needle)
  while (at !== -1) {
    const end = at + needle.length
    const before = at === 0 ? undefined : folded[at - 1]
    const after = end >= folded.length ? undefined : folded[end]
    const startsWord = !isLetterOrDigit(before)
    const endsWord = prefix ? true : !isLetterOrDigit(after)
    if (startsWord && endsWord) {
      let stop = end
      // A prefix match covers the rest of the word, so the mark is on the whole word.
      if (prefix) while (stop < folded.length && isLetterOrDigit(folded[stop])) stop++
      out.push({ start: at, end: stop })
    }
    at = folded.indexOf(needle, at + Math.max(1, needle.length))
  }
  return out
}

/** Original-text ranges (never folded) for every occurrence of every term. Merged and sorted. */
export function matchRanges(text: string, terms: Terms, opts: FoldOptions = {}): TextRange[] {
  const folded = foldWithMap(text, opts)
  const found: TextRange[] = []
  const add = (list: Occurrence[]) => {
    for (const hit of list) {
      const range = originalRange(folded, hit.start, hit.end - hit.start)
      if (range === null) continue
      // The mark keeps a letter with its own diacritics, so the range runs over trailing marks.
      let end = range.end
      while (end < text.length && isArabicMark(text[end] as string)) end++
      found.push({ start: range.start, end })
    }
  }
  for (const w of terms.words) add(occurrences(folded.text, w.text, w.prefix))
  for (const p of terms.phrases) add(occurrences(folded.text, p, false))
  found.sort((a, b) => a.start - b.start || b.end - a.end)
  const merged: TextRange[] = []
  for (const r of found) {
    const last = merged[merged.length - 1]
    if (last && r.start <= last.end) last.end = Math.max(last.end, r.end)
    else merged.push({ ...r })
  }
  return merged
}

/** True when every word and every phrase occurs somewhere in `fields`, and no excluded word does. */
function fieldsSatisfy(fields: readonly string[], terms: Terms, opts: FoldOptions = {}): boolean {
  if (terms.words.length === 0 && terms.phrases.length === 0) return false
  const folded = fields.map((f) => foldWithMap(f, opts).text)
  const present = (needle: string, prefix: boolean) =>
    folded.some((f) => occurrences(f, needle, prefix).length > 0)
  if (!terms.words.every((w) => present(w.text, w.prefix))) return false
  if (!terms.phrases.every((p) => present(p, false))) return false
  return !terms.excluded.some((x) => present(x.text, x.prefix))
}

function atWordStart(text: string, index: number): number {
  let i = index
  while (i > 0 && !/\s/u.test(text[i - 1] as string)) i--
  return i
}

function atWordEnd(text: string, index: number): number {
  let i = index
  while (i < text.length && !/\s/u.test(text[i] as string)) i++
  return i
}

/**
 * A window on the stored text around the first match, cut at word boundaries, with every match in the window marked.
 * The text is a slice of what was stored: nothing is rewritten, so diacritics and bidi controls survive.
 */
function snippetFor(
  text: string,
  ranges: readonly TextRange[],
  maxChars = SNIPPET_CHARS,
): UnifiedSnippet {
  const first = ranges[0]
  if (first === undefined) {
    const end = text.length > maxChars ? atWordEnd(text, maxChars) : text.length
    return { text: text.slice(0, end), ranges: [] }
  }
  const room = Math.max(0, maxChars - (first.end - first.start))
  let start = Math.max(0, first.start - Math.floor(room / 2))
  let end = Math.min(text.length, start + maxChars)
  if (start > 0) start = atWordStart(text, start)
  if (end < text.length) end = atWordEnd(text, end)
  const cut = text.slice(start, end)
  return {
    text: cut,
    ranges: ranges
      .filter((r) => r.start >= start && r.end <= end)
      .map((r) => ({ start: r.start - start, end: r.end - start })),
  }
}

/** The chosen sort: rank, then more matches, then title, then id. */
function compareHits(a: UnifiedHit, b: UnifiedHit): number {
  return (
    a.rank - b.rank ||
    b.matchCount - a.matchCount ||
    a.title.localeCompare(b.title) ||
    a.id.localeCompare(b.id)
  )
}

function dateOnly(value: string): string | null {
  return /^\d{4}-\d{2}-\d{2}/.test(value) ? value.slice(0, 10) : null
}

/** `kind:`, `title:`, `before:` and `after:` applied to the source a hit belongs to. */
function passesFilters(
  query: LibraryQuery,
  subject: { title: string | null; kind: SourceKind | null; date: string | null },
  opts: FoldOptions = {},
): boolean {
  const f = query.filters
  if (f.kinds.length > 0 && (subject.kind === null || !f.kinds.includes(subject.kind))) return false
  if (f.titles.length > 0) {
    if (subject.title === null) return false
    const title = foldText(subject.title, opts)
    if (!f.titles.every((t) => title.includes(foldText(t, opts)))) return false
  }
  const after = f.after === null ? null : dateOnly(f.after)
  const before = f.before === null ? null : dateOnly(f.before)
  if (after !== null) {
    const day = subject.date === null ? null : dateOnly(subject.date)
    if (day === null || day < after) return false
  }
  if (before !== null) {
    const day = subject.date === null ? null : dateOnly(subject.date)
    if (day === null || day > before) return false
  }
  return true
}

/** The filters this search cannot apply to library content, so the screen says so instead of hiding them. */
export function unappliedFilters(query: LibraryQuery): string[] {
  const out: string[] = []
  for (const tag of query.filters.tags) out.push(`tag:${tag}`)
  for (const scope of query.filters.scopes) out.push(`in:${scope}`)
  if (query.filters.after !== null && dateOnly(query.filters.after) === null)
    out.push(`after:${query.filters.after}`)
  if (query.filters.before !== null && dateOnly(query.filters.before) === null)
    out.push(`before:${query.filters.before}`)
  return out
}

function countOf(ranges: readonly TextRange[]): number {
  return ranges.length
}

export interface DocumentSearchOptions {
  /** While the index is unbuilt only the fields that work without it are read. */
  fields?: readonly ('title' | 'author' | 'body')[]
  fold?: FoldOptions
}

export function searchDocuments(
  query: LibraryQuery,
  documents: readonly DocumentRow[],
  opts: DocumentSearchOptions = {},
): UnifiedHit[] {
  const fold = opts.fold ?? {}
  const fields = opts.fields ?? (['title', 'author', 'body'] as const)
  const terms = termsOf(query, fold)
  const hits: UnifiedHit[] = []
  // `title:foo` on its own asks for documents by title, so the title terms are the words searched.
  const titleOnly =
    terms.words.length === 0 && terms.phrases.length === 0 && query.filters.titles.length > 0
  const titleTerms: Terms = {
    words: [],
    phrases: query.filters.titles.map((t) => foldText(t, fold)).filter((t) => t !== ''),
    excluded: terms.excluded,
  }
  for (const doc of documents) {
    if (!passesFilters(query, { title: doc.title, kind: doc.kind, date: doc.addedAt }, fold))
      continue
    if (titleOnly) {
      if (!fieldsSatisfy([doc.title], titleTerms, fold)) continue
      const ranges = matchRanges(doc.title, titleTerms, fold)
      hits.push({
        kind: 'document',
        id: doc.id,
        documentId: doc.id,
        title: doc.title,
        snippet: snippetFor(doc.title, ranges),
        matchCount: countOf(ranges),
        rank: rankOf('title'),
        matchedField: 'title',
        href: `/reading/${doc.id}`,
      })
      continue
    }
    const values: Record<'title' | 'author' | 'body', string> = {
      title: doc.title,
      author: doc.author ?? '',
      body: doc.body,
    }
    const read = fields.map((f) => values[f])
    if (!fieldsSatisfy(read, terms, fold)) continue
    // The field a reader sees named is the highest-ranked one that holds a match.
    const matchedField = fields.find((f) => matchRanges(values[f], terms, fold).length > 0)
    if (matchedField === undefined) continue
    const ranges = matchRanges(values[matchedField], terms, fold)
    hits.push({
      kind: 'document',
      id: doc.id,
      documentId: doc.id,
      title: doc.title,
      snippet: snippetFor(values[matchedField], ranges),
      matchCount: countOf(ranges),
      rank: rankOf(matchedField),
      matchedField,
      href: `/reading/${doc.id}`,
    })
  }
  return hits.sort(compareHits)
}

export function searchHighlights(
  query: LibraryQuery,
  rows: readonly HighlightRow[],
  state: HighlightStateFilter,
  opts: { fold?: FoldOptions } = {},
): { highlights: UnifiedHit[]; annotations: UnifiedHit[] } {
  const fold = opts.fold ?? {}
  const terms = termsOf(query, fold)
  const highlights: UnifiedHit[] = []
  const annotations: UnifiedHit[] = []
  for (const row of rows) {
    if (
      !passesFilters(
        query,
        { title: row.documentTitle, kind: row.documentKind, date: row.createdAt },
        fold,
      )
    )
      continue
    const triage = {
      id: row.id,
      documentId: row.documentId,
      documentTitle: row.documentTitle,
      text: row.text,
      triaged: row.triaged,
      needsReanchor: row.needsReanchor,
    }
    // The state filter belongs to the highlight; a note stays findable under the same triage rule.
    if (includedByFilter(triage, state) && fieldsSatisfy([row.text], terms, fold)) {
      const ranges = matchRanges(row.text, terms, fold)
      highlights.push({
        kind: 'highlight',
        id: row.id,
        documentId: row.documentId,
        title: row.documentTitle,
        snippet: snippetFor(row.text, ranges),
        matchCount: countOf(ranges),
        rank: rankOf('highlight'),
        stateKey: stateKeyOf(row.triaged),
        feedsReview: feedsReview(triage),
        needsReanchor: row.needsReanchor === true,
        href: `/reading/${row.documentId}`,
      })
    }
    const note = row.note ?? ''
    const noteIncluded =
      state === 'all'
        ? row.triaged !== 2
        : state === 'new'
          ? row.triaged === 0
          : state === 'kept'
            ? row.triaged === 1
            : row.triaged === 2
    if (
      annotationHasSearchableText({ text: note }) &&
      noteIncluded &&
      fieldsSatisfy([note], terms, fold)
    ) {
      const ranges = matchRanges(note, terms, fold)
      annotations.push({
        kind: 'annotation',
        id: row.id,
        documentId: row.documentId,
        title: row.documentTitle,
        snippet: snippetFor(note, ranges),
        matchCount: countOf(ranges),
        rank: rankOf('annotation'),
        stateKey: stateKeyOf(row.triaged),
        href: `/reading/${row.documentId}`,
      })
    }
  }
  return { highlights: highlights.sort(compareHits), annotations: annotations.sort(compareHits) }
}

export function searchInk(
  query: LibraryQuery,
  rows: readonly InkRow[],
  opts: { fold?: FoldOptions } = {},
): UnifiedHit[] {
  const fold = opts.fold ?? {}
  const terms = termsOf(query, fold)
  const hits: UnifiedHit[] = []
  // A kind or date filter describes a document; handwriting has neither, so it is not matched by them.
  if (
    query.filters.kinds.length > 0 ||
    query.filters.after !== null ||
    query.filters.before !== null
  )
    return hits
  for (const row of rows) {
    if (!passesFilters(query, { title: row.title, kind: null, date: null }, fold)) continue
    if (!fieldsSatisfy([row.text], terms, fold)) continue
    const ranges = matchRanges(row.text, terms, fold)
    hits.push({
      kind: 'ink',
      id: row.pageId,
      documentId: `${row.ownerType}:${row.ownerId}`,
      title: row.title,
      snippet: snippetFor(row.text, ranges),
      matchCount: countOf(ranges),
      rank: rankOf('ink'),
      page: row.pageNo,
      recognized: true,
      band: confidenceBand(row.confidence),
      href: row.ownerType === 'page' && row.ownerId === 'ink-main' ? '/ink' : null,
    })
  }
  return hits.sort(compareHits)
}

/** An attachment row holds `name\ntext` for each embedded file, files separated by a blank line. */
export function splitAttachmentRow(text: string): { fileName: string; text: string }[] {
  return text
    .split('\n\n')
    .map((part) => {
      const at = part.indexOf('\n')
      return at === -1
        ? { fileName: part, text: '' }
        : { fileName: part.slice(0, at), text: part.slice(at + 1) }
    })
    .filter((part) => part.fileName !== '' || part.text !== '')
}

export function searchAttachments(
  query: LibraryQuery,
  rows: readonly AttachmentRow[],
  opts: { fold?: FoldOptions } = {},
): UnifiedHit[] {
  const fold = opts.fold ?? {}
  const terms = termsOf(query, fold)
  const hits: UnifiedHit[] = []
  if (
    query.filters.kinds.length > 0 ||
    query.filters.after !== null ||
    query.filters.before !== null
  )
    return hits
  for (const row of rows) {
    if (!passesFilters(query, { title: row.pageTitle, kind: null, date: null }, fold)) continue
    for (const file of splitAttachmentRow(row.text)) {
      // The file's own text is what is searched; its name is shown, and also findable.
      const haystack = file.text === '' ? file.fileName : file.text
      if (!fieldsSatisfy([haystack], terms, fold)) continue
      const ranges = matchRanges(haystack, terms, fold)
      hits.push({
        kind: 'attachment',
        id: `${row.pageId}#${row.blockId}#${file.fileName}`,
        documentId: row.pageId,
        title: row.pageTitle,
        snippet: snippetFor(haystack, ranges),
        matchCount: countOf(ranges),
        rank: rankOf('attachment'),
        page: row.pageId,
        blockId: row.blockId,
        fileName: file.fileName,
        trashed: row.trashed === true,
        href: `/search/result?${new URLSearchParams({
          q: query.words.join(' ') || query.phrases.join(' '),
          kind: 'block',
          id: `${row.pageId}#${row.blockId}`,
        }).toString()}`,
      })
    }
  }
  return hits.sort(compareHits)
}

export function searchExtra(
  query: LibraryQuery,
  kind: ExtraKind,
  rows: readonly ExtraRow[],
  opts: { fold?: FoldOptions } = {},
): UnifiedHit[] {
  const fold = opts.fold ?? {}
  const terms = termsOf(query, fold)
  const hits: UnifiedHit[] = []
  for (const row of rows) {
    if (!passesFilters(query, { title: row.title, kind: null, date: null }, fold)) continue
    if (!fieldsSatisfy([row.text], terms, fold)) continue
    const ranges = matchRanges(row.text, terms, fold)
    hits.push({
      kind,
      id: row.id,
      documentId: row.documentId,
      title: row.title,
      snippet: snippetFor(row.text, ranges),
      matchCount: countOf(ranges),
      rank: rankOf('extra'),
      page: row.page ?? null,
      blockId: row.blockId ?? null,
      href: row.href ?? null,
    })
  }
  return hits.sort(compareHits)
}
