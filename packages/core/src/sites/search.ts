/**
 * Published-site search (spec 14.11 NAV-002). The index holds published pages only and is rebuilt
 * at publish, so an unpublished page leaves the results then, not on a later sweep. A result is
 * filtered per requester through the page's access rule, never by trusting the index alone.
 *
 * Arabic is a first-class case here: matching normalizes the search text so a word typed without
 * diacritics finds the same word with them, and the rule is stated to the reader.
 *
 * A page's text is not the only thing a reader can find here. The text extracted from a file
 * attached to a page is indexed as its own document, so a handout is findable by a word inside it,
 * and it ranks below the page body because a page that talks about the subject is the better answer
 * than a file that happens to contain the word.
 */
import { SiteError } from './errors'

/** Rule 7: a query shorter than this is refused instead of scanning everything. */
export const MIN_QUERY_LENGTH = 2

/** Rule 9: a small site does not ship a search box; this is the page count that turns it on. */
export const SEARCH_MIN_PAGES = 8

/** What a document in the index is: a published page, or the text of a file attached to one. */
export type SearchDocKind = 'page' | 'attachment'

export interface SearchDoc {
  slug: string
  title: string
  body: string
  /** Null when the page is open to every visitor. */
  accessRule: string | null
  /** A page unless the index says otherwise. */
  kind?: SearchDocKind
  /** The page a result opens. The doc's own slug for a page, the page's slug for an attachment. */
  pageSlug?: string
  /** The block the match sits in, so a result opens at the block rather than the top of the page. */
  anchor?: string
  /** The attached file's name, so an attachment result says which file it came from. */
  attachmentName?: string
}

export interface SearchSnippet {
  text: string
  /** Ranges of `text` that matched, so the UI marks them without re-running the match. */
  highlights: { start: number; end: number }[]
}

export interface SearchHit {
  /** The document's own slug: the page slug, or the attachment document's slug. */
  slug: string
  title: string
  kind: SearchDocKind
  /** The page this result opens. */
  pageSlug: string
  /** The block to open at, or null when the match is not inside one block. */
  anchor: string | null
  /** The file the text came from, or null for a page result. */
  attachmentName: string | null
  snippet: SearchSnippet
}

/** What matched in a document. The rank order is stated once, in SEARCH_RANK. */
export type SearchRankKey = 'title' | 'body' | 'attachment'

/**
 * The rank order, lowest first: a page whose title carries the query, then a page whose body does,
 * then a file attached to a page. Exported so no caller re-derives it from the numbers.
 */
export const SEARCH_RANK: Readonly<Record<SearchRankKey, number>> = {
  title: 0,
  body: 1,
  attachment: 2,
}

/** The same order as a list, for anything that has to walk it rather than compare two matches. */
export const SEARCH_RANK_ORDER: readonly SearchRankKey[] = ['title', 'body', 'attachment']

export interface SearchCounts {
  page: number
  attachment: number
  total: number
}

export interface SearchResult {
  scope: 'site'
  query: string
  results: SearchHit[]
  /** Matches per kind before the limit, so a narrowed answer can say what it left out. */
  counts: SearchCounts
  /** True when the limit dropped matches the counts still include. */
  truncated: boolean
}

/** The bus event a publish emits once the site index has been rebuilt (NAV-002). */
export const SITE_INDEX_REBUILT = 'site.index.rebuilt' as const

export interface IndexRebuiltPayload {
  name: typeof SITE_INDEX_REBUILT
  data: {
    siteId: string
    pageCount: number
    /** Files whose extracted text the index now holds, so the editor can say what search covers. */
    attachmentCount: number
    rebuiltAt: string
  }
}

/**
 * The payload the publish handler puts on the bus after the index is rebuilt. The editor shows the
 * page count, the attachment count and the moment, so all three travel with the event rather than
 * being re-read afterwards.
 */
export function indexRebuiltPayload(
  siteId: string,
  pageCount: number,
  rebuiltAt: number,
  attachmentCount = 0,
): IndexRebuiltPayload {
  return {
    name: SITE_INDEX_REBUILT,
    data: {
      siteId,
      pageCount,
      attachmentCount,
      rebuiltAt: new Date(rebuiltAt).toISOString(),
    },
  }
}

const ARABIC_DIACRITICS = /[\u064B-\u065F\u0670\u0640]/g

/**
 * Rule 6: Arabic matching ignores diacritics and tatweel and folds the alef and yaa variants, so
 * a search without marks finds a word with them. Latin text is lowercased for the same reason.
 */
export function normalizeSearchText(text: string): string {
  return text
    .replace(ARABIC_DIACRITICS, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي')
    .toLowerCase()
}

export interface NormalizedText {
  /** The text as matching sees it. */
  normalized: string
  /**
   * For every character of `normalized`, the offset in the original text it came from. A character
   * normalization dropped (a haraka, a tatweel) contributes nothing here, which is what keeps a
   * highlight on the marked word instead of sliding left by the number of marks before it.
   */
  offsets: number[]
}

/**
 * Normalize text and keep the map back to the original offsets. Matching runs on `normalized`;
 * anything shown to a reader is sliced from the original by `offsets`, so a highlight lands on the
 * characters that are actually there.
 */
export function normalizeWithOffsets(text: string): NormalizedText {
  let normalized = ''
  const offsets: number[] = []
  let at = 0
  for (const char of text) {
    const piece = normalizeSearchText(char)
    for (let i = 0; i < piece.length; i += 1) offsets.push(at)
    normalized += piece
    at += char.length
  }
  return { normalized, offsets }
}

/** The sentence the search box states when a query is shorter than the minimum (rule 7). */
export function shortQueryMessage(): string {
  return `Type at least ${MIN_QUERY_LENGTH} letters to search this site.`
}

/** Rule 9: whether this site is big enough to offer search at all. */
export function searchEnabled(pageCount: number): boolean {
  return pageCount >= SEARCH_MIN_PAGES
}

/**
 * How many pages a set of documents covers. Attachment documents ride in the same index but do not
 * make a site bigger, so a three-page site with six handouts still does not ship a search box.
 */
export function pageDocCount(docs: readonly SearchDoc[]): number {
  return docs.filter((doc) => (doc.kind ?? 'page') === 'page').length
}

const SNIPPET_BEFORE = 40
const SNIPPET_LENGTH = 160

/** Whether `offset` sits in the second half of a surrogate pair, where a slice would split it. */
function splitsPair(text: string, offset: number): boolean {
  if (offset <= 0 || offset >= text.length) return false
  const code = text.charCodeAt(offset)
  return code >= 0xdc00 && code <= 0xdfff
}

/**
 * The matched term in context, cut from the original text, with the term's range in that window.
 * The needle is already normalized; the window is not, so a reader sees the page's own script.
 * Null when the term is not in the text.
 */
export function snippetAround(
  text: string,
  needle: string,
  opts: { before?: number; length?: number } = {},
): SearchSnippet | null {
  if (needle.length === 0) return null
  const { normalized, offsets } = normalizeWithOffsets(text)
  const at = normalized.indexOf(needle)
  if (at < 0) return null
  const before = Math.max(0, opts.before ?? SNIPPET_BEFORE)
  const length = Math.max(1, opts.length ?? SNIPPET_LENGTH)
  const matchStart = offsets[at] ?? 0
  const afterMatch = at + needle.length
  const matchEnd = afterMatch < offsets.length ? offsets[afterMatch] : text.length
  let start = Math.max(0, matchStart - before)
  if (splitsPair(text, start)) start -= 1
  let end = Math.min(text.length, start + Math.max(length, matchEnd - start))
  if (splitsPair(text, end)) end -= 1
  const window = text.slice(start, end)
  const localStart = Math.max(0, matchStart - start)
  const localEnd = Math.min(window.length, matchEnd - start)
  return {
    text: window,
    highlights: [{ start: localStart, end: Math.max(localStart, localEnd) }],
  }
}

/** The snippet a document shows for a match: the term in context, never markup. */
function snippetForMatch(doc: SearchDoc, needle: string): SearchSnippet {
  const kind = doc.kind ?? 'page'
  if (kind === 'attachment') {
    return (
      snippetAround(doc.body, needle) ?? { text: doc.body.slice(0, SNIPPET_LENGTH), highlights: [] }
    )
  }
  // A page whose title matched still shows the reader the sentence in the body when there is one,
  // because that is where the term sits; the title is only the fallback.
  const inBody = snippetAround(doc.body, needle)
  if (inBody) return inBody
  const inTitle = snippetAround(doc.title, needle)
  if (inTitle) return inTitle
  return { text: doc.body.slice(0, SNIPPET_LENGTH), highlights: [] }
}

function rankOfMatch(doc: SearchDoc, needle: string): SearchRankKey | null {
  const kind = doc.kind ?? 'page'
  if (kind === 'attachment') {
    return normalizeWithOffsets(doc.body).normalized.includes(needle) ? 'attachment' : null
  }
  if (normalizeWithOffsets(doc.title).normalized.includes(needle)) return 'title'
  if (normalizeWithOffsets(doc.body).normalized.includes(needle)) return 'body'
  return null
}

export interface SearchOptions {
  canAccess?: (rule: string | null) => boolean
  /** Narrow to these kinds. Omitted or empty means every kind. */
  kinds?: readonly SearchDocKind[]
  /** The most results to return; the counts still report every match. */
  limit?: number
}

/**
 * Rule 1, 2 and 3: only published pages, filtered per requester, matching title, body and the text
 * of attached files. A query with no results is a result: the caller renders it with the site
 * navigation (rule 4).
 */
export function searchSite(
  docs: readonly SearchDoc[],
  query: string,
  opts: SearchOptions = {},
): SearchResult {
  const needle = normalizeSearchText(query.trim())
  if (needle.length < MIN_QUERY_LENGTH) {
    throw new SiteError('query_short', shortQueryMessage())
  }
  const canAccess = opts.canAccess ?? (() => true)
  const kinds = opts.kinds !== undefined && opts.kinds.length > 0 ? new Set(opts.kinds) : null
  const ranked: { hit: SearchHit; rank: number; order: number }[] = []
  const counts: SearchCounts = { page: 0, attachment: 0, total: 0 }
  docs.forEach((doc, order) => {
    const kind = doc.kind ?? 'page'
    if (kinds !== null && !kinds.has(kind)) return
    if (doc.accessRule !== null && !canAccess(doc.accessRule)) return
    const match = rankOfMatch(doc, needle)
    if (match === null) return
    if (kind === 'attachment') counts.attachment += 1
    else counts.page += 1
    counts.total += 1
    ranked.push({
      hit: {
        slug: doc.slug,
        title: doc.title,
        kind,
        pageSlug: doc.pageSlug ?? doc.slug,
        anchor: doc.anchor ?? null,
        attachmentName: doc.attachmentName ?? null,
        snippet: snippetForMatch(doc, needle),
      },
      rank: SEARCH_RANK[match],
      // Document order holds inside each rank, so equal matches keep the order the site lists them.
      order,
    })
  })
  ranked.sort((a, b) => (a.rank === b.rank ? a.order - b.order : a.rank - b.rank))
  const limited =
    opts.limit === undefined ? ranked : ranked.slice(0, Math.max(0, Math.trunc(opts.limit)))
  return {
    scope: 'site',
    query: query.trim(),
    results: limited.map((row) => row.hit),
    counts,
    truncated: limited.length < counts.total,
  }
}
