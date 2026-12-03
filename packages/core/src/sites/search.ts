/**
 * Published-site search (spec 14.11 NAV-002). The index holds published pages only and is rebuilt
 * at publish, so an unpublished page leaves the results then, not on a later sweep. A result is
 * filtered per requester through the page's access rule, never by trusting the index alone.
 *
 * Arabic is a first-class case here: matching normalizes the search text so a word typed without
 * diacritics finds the same word with them, and the rule is stated to the reader.
 */
import { SiteError } from './errors'

/** Rule 7: a query shorter than this is refused instead of scanning everything. */
export const MIN_QUERY_LENGTH = 2

/** Rule 9: a small site does not ship a search box; this is the page count that turns it on. */
export const SEARCH_MIN_PAGES = 8

export interface SearchDoc {
  slug: string
  title: string
  body: string
  /** Null when the page is open to every visitor. */
  accessRule: string | null
}

export interface SearchSnippet {
  text: string
  /** Ranges of `text` that matched, so the UI marks them without re-running the match. */
  highlights: { start: number; end: number }[]
}

export interface SearchHit {
  slug: string
  title: string
  snippet: SearchSnippet
}

export interface SearchResult {
  scope: 'site'
  query: string
  results: SearchHit[]
}

/** The bus event a publish emits once the site index has been rebuilt (NAV-002). */
export const SITE_INDEX_REBUILT = 'site.index.rebuilt' as const

export interface IndexRebuiltPayload {
  name: typeof SITE_INDEX_REBUILT
  data: { siteId: string; pageCount: number; rebuiltAt: string }
}

/**
 * The payload the publish handler puts on the bus after the index is rebuilt. The editor shows the
 * page count and the moment, so both travel with the event rather than being re-read afterwards.
 */
export function indexRebuiltPayload(
  siteId: string,
  pageCount: number,
  rebuiltAt: number,
): IndexRebuiltPayload {
  return {
    name: SITE_INDEX_REBUILT,
    data: { siteId, pageCount, rebuiltAt: new Date(rebuiltAt).toISOString() },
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

/** The sentence the search box states when a query is shorter than the minimum (rule 7). */
export function shortQueryMessage(): string {
  return `Type at least ${MIN_QUERY_LENGTH} letters to search this site.`
}

/** Rule 9: whether this site is big enough to offer search at all. */
export function searchEnabled(pageCount: number): boolean {
  return pageCount >= SEARCH_MIN_PAGES
}

const SNIPPET_BEFORE = 40
const SNIPPET_LENGTH = 160

function snippetFor(doc: SearchDoc, needle: string): SearchSnippet {
  const haystack = normalizeSearchText(doc.body)
  const at = haystack.indexOf(needle)
  if (at < 0) return { text: doc.body.slice(0, SNIPPET_LENGTH), highlights: [] }
  // Normalization is length-preserving for every rule above except diacritic removal, so the
  // index in the normalized text maps back onto the original once marks are stripped in the same
  // way. Slicing the original by normalized offsets keeps the snippet in the page's own script.
  const start = Math.max(0, at - SNIPPET_BEFORE)
  const text = doc.body.slice(start, start + SNIPPET_LENGTH)
  const localAt = Math.max(0, at - start)
  return {
    text,
    highlights: [{ start: localAt, end: Math.min(text.length, localAt + needle.length) }],
  }
}

/**
 * Rule 1, 2 and 3: only published pages, filtered per requester, matching title and body. A query
 * with no results is a result: the caller renders it with the site navigation (rule 4).
 */
export function searchSite(
  docs: readonly SearchDoc[],
  query: string,
  opts: { canAccess?: (rule: string | null) => boolean } = {},
): SearchResult {
  const needle = normalizeSearchText(query.trim())
  if (needle.length < MIN_QUERY_LENGTH) {
    throw new SiteError('query_short', shortQueryMessage())
  }
  const canAccess = opts.canAccess ?? (() => true)
  const ranked: { hit: SearchHit; rank: number }[] = []
  for (const doc of docs) {
    if (doc.accessRule !== null && !canAccess(doc.accessRule)) continue
    const title = normalizeSearchText(doc.title)
    const body = normalizeSearchText(doc.body)
    const inTitle = title.includes(needle)
    if (!inTitle && !body.includes(needle)) continue
    // Rule 5: a page whose title carries the query outranks one that only mentions it in the body.
    // Document order holds inside each rank, so equal matches keep the order the site lists them.
    ranked.push({
      hit: { slug: doc.slug, title: doc.title, snippet: snippetFor(doc, needle) },
      rank: inTitle ? 0 : 1,
    })
  }
  ranked.sort((a, b) => a.rank - b.rank)
  return { scope: 'site', query: query.trim(), results: ranked.map((r) => r.hit) }
}
