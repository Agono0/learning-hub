/**
 * @file Site search (spec 14.11 NAV-002).
 *
 * A published site can offer search over its own published pages. The index is derived, never
 * authoritative: it is built at publish time from the include list, and every query filters it
 * again per requester, so a page that is unpublished or behind an access rule cannot be reached
 * through a stale index (rule 2).
 *
 * Arabic is the first-class case, not a special case (rule 6): the normalizer strips the marks a
 * reader omits when typing, so a query without diacritics finds a word that carries them, and the
 * result page says so.
 */
import { SiteError } from './errors'

/** The shortest query that is answered. Anything shorter is refused, not scanned (rule 7). */
export const SEARCH_MIN_QUERY_LENGTH = 2

/** Search is offered once a site has more pages than a reader can scan (rule 9). */
export const SEARCH_OFFER_PAGE_COUNT = 6

/** What the result page says it searched (rule 5). Never "search the workspace". */
export const SEARCH_SCOPE_LABEL = 'This site only'

/** The event a publish or a page change emits once the index is rebuilt (rule 8). */
export const SITE_INDEX_REBUILT = 'site.index.rebuilt'

/** Characters kept in a result snippet. Long enough for a sentence, short enough to scan. */
export const SNIPPET_CHARS = 160

/** One page as the index sees it: the include list entry plus the body the reader would get. */
export interface SearchablePage {
  pageId: string
  slug: string
  title: string
  markdown: string
  /** False for a page the owner has unticked. It is dropped here, not filtered later (rule 1). */
  published: boolean
  /** A page behind a rule carries its audience; the index keeps it so the query can filter. */
  audience?: 'public' | 'workspace'
}

export interface IndexEntry {
  pageId: string
  slug: string
  title: string
  audience: 'public' | 'workspace'
  titleNormalized: string
  bodyNormalized: string
  body: string
}

export interface SiteIndex {
  siteId: string
  builtAt: number
  pageCount: number
  entries: IndexEntry[]
}

export interface SnippetSegment {
  text: string
  match: boolean
}

export interface SearchHit {
  pageId: string
  slug: string
  title: string
  segments: SnippetSegment[]
  score: number
}

export interface SearchResultPage {
  query: string
  scope: string
  results: SearchHit[]
  /** True when there is nothing to show, so the page offers the navigation (rule 4). */
  offerNavigation: boolean
  message: string | null
}

export type QueryCheck =
  | { ok: true; normalized: string }
  | { ok: false; code: 'query_too_short'; message: string; minLength: number }

const ARABIC_MARKS = /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED]/g
const TATWEEL = /\u0640/g
const ALEF_VARIANTS = /[\u0622\u0623\u0625\u0671]/g

/**
 * The comparison form of a string (rule 6). NFKC first, then the marks a reader leaves out when
 * typing: harakat and Quranic marks, tatweel, the alef variants folded to bare alef, alef maqsura
 * to yaa, taa marbuta to haa. Case is folded for Latin text in the same pass, so one normalizer
 * serves both languages and no caller has to remember which one it is searching.
 */
export function normalizeForSearch(text: string): string {
  return text
    .normalize('NFKC')
    .replace(ARABIC_MARKS, '')
    .replace(TATWEEL, '')
    .replace(ALEF_VARIANTS, '\u0627')
    .replace(/\u0649/g, '\u064A')
    .replace(/\u0629/g, '\u0647')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim()
}

/** Refuse a query too short to mean anything, with the length stated rather than implied. */
export function checkQuery(raw: string): QueryCheck {
  const normalized = normalizeForSearch(raw)
  if (normalized.length < SEARCH_MIN_QUERY_LENGTH) {
    return {
      ok: false,
      code: 'query_too_short',
      message: `Type at least ${SEARCH_MIN_QUERY_LENGTH} characters to search this site.`,
      minLength: SEARCH_MIN_QUERY_LENGTH,
    }
  }
  return { ok: true, normalized }
}

/** A five-page site does not ship a search box (rule 9). */
export function searchOffered(pageCount: number): boolean {
  return pageCount >= SEARCH_OFFER_PAGE_COUNT
}

/**
 * Build the index from the include list (rule 1). Unpublished pages never enter it, so the
 * "disappears on the next publish" rule is a property of the build rather than a later sweep.
 */
export function buildSiteIndex(input: {
  siteId: string
  pages: readonly SearchablePage[]
  builtAt: number
}): SiteIndex {
  const entries: IndexEntry[] = input.pages
    .filter((page) => page.published)
    .map((page) => ({
      pageId: page.pageId,
      slug: page.slug,
      title: page.title,
      audience: page.audience ?? 'public',
      titleNormalized: normalizeForSearch(page.title),
      bodyNormalized: normalizeForSearch(page.markdown),
      body: page.markdown,
    }))
  return {
    siteId: input.siteId,
    builtAt: input.builtAt,
    pageCount: entries.length,
    entries,
  }
}

/** Words a query is matched on. All of them must appear, in the title or the body. */
function terms(query: string): string[] {
  return query.split(' ').filter((term) => term.length > 0)
}

function scoreFor(entry: IndexEntry, queryTerms: readonly string[]): number {
  let score = 0
  for (const term of queryTerms) {
    if (entry.titleNormalized.split(' ').includes(term)) score += 4
    else if (entry.titleNormalized.includes(term)) score += 3
    else if (entry.bodyNormalized.split(' ').includes(term)) score += 2
    else if (entry.bodyNormalized.includes(term)) score += 1
    else return 0
  }
  return score
}

/**
 * The snippet a result shows: a window of the body around the first match, cut on the original
 * text so the reader sees the page's own words and its own direction, and returned as segments
 * rather than markup so nothing in a page body can become a tag in the results (rule 3).
 */
export function snippetFor(
  body: string,
  queryTerms: readonly string[],
  width: number = SNIPPET_CHARS,
): SnippetSegment[] {
  const normalized = normalizeForSearch(body)
  let start = -1
  for (const term of queryTerms) {
    const at = normalized.indexOf(term)
    if (at >= 0 && (start < 0 || at < start)) start = at
  }
  if (start < 0) {
    const head = body.slice(0, width)
    return [{ text: head, match: false }]
  }
  const from = Math.max(0, start - Math.floor(width / 4))
  const window = body.slice(from, from + width)
  const segments: SnippetSegment[] = []
  const windowNormalized = normalizeForSearch(window)
  let cursor = 0
  for (const term of queryTerms) {
    let at = windowNormalized.indexOf(term, cursor)
    while (at >= 0) {
      if (at > cursor) segments.push({ text: window.slice(cursor, at), match: false })
      segments.push({ text: window.slice(at, at + term.length), match: true })
      cursor = at + term.length
      at = windowNormalized.indexOf(term, cursor)
    }
  }
  if (cursor < window.length) segments.push({ text: window.slice(cursor), match: false })
  return segments
}

/**
 * Search the index as one requester (rules 2, 3, 4, 5). The caller supplies `canOpen`, so the
 * access decision stays with the layer that knows the requester; the index only carries the
 * audience it was built with. A page the requester cannot open is absent, not redacted.
 */
export function searchSiteIndex(
  index: SiteIndex,
  rawQuery: string,
  canOpen: (entry: IndexEntry) => boolean,
): SearchResultPage {
  const checked = checkQuery(rawQuery)
  if (!checked.ok) {
    throw new SiteError('invalid', checked.message)
  }
  const queryTerms = terms(checked.normalized)
  const hits: SearchHit[] = []
  for (const entry of index.entries) {
    if (!canOpen(entry)) continue
    const score = scoreFor(entry, queryTerms)
    if (score === 0) continue
    hits.push({
      pageId: entry.pageId,
      slug: entry.slug,
      title: entry.title,
      segments: snippetFor(entry.body, queryTerms),
      score,
    })
  }
  hits.sort((a, b) => b.score - a.score || a.title.localeCompare(b.title))
  const empty = hits.length === 0
  return {
    query: checked.normalized,
    scope: SEARCH_SCOPE_LABEL,
    results: hits,
    offerNavigation: empty,
    message: empty ? `No page in this site matches "${checked.normalized}".` : null,
  }
}

/**
 * The event payload a rebuild emits (rule 8). The editor reads `indexedAt` to show the site's
 * last-indexed time, and a webhook reads the same fields, so the two never disagree.
 */
export function indexRebuiltPayload(
  siteId: string,
  pageCount: number,
  indexedAt: number,
): { name: typeof SITE_INDEX_REBUILT; data: Record<string, unknown> } {
  return {
    name: SITE_INDEX_REBUILT,
    data: { siteId, pageCount, indexedAt },
  }
}
