/**
 * The card browser's filter and page model (spec 10.17 CBR-002, and the read side of CBR-003).
 *
 * What this module decides, and why it is not in the handler: a browser that reads a whole table is
 * the exact failure `rowLimit` exists to prevent (`packages/db/src/limits.ts`), and a bulk action
 * that counts "the selected items" instead of the query total lies about what it will change. Both
 * rules are arithmetic over rows, so they live here, where a test can call them without a database.
 *
 * Scope: this is the filter set the bulk actions need (deck, tag, state, suspension, and plain text
 * over the card's own front and back), not CBR-001's `field:value` query syntax, which is a separate
 * entry and stays unimplemented. Plain words match the preview text a row shows, which is the same
 * text the list renders, so a filter never disagrees with what the reader sees.
 */
import { normalizeForSearch } from '../i18n/normalize'

/** Rows per page when the request names none. */
export const BROWSER_PAGE_DEFAULT = 50
/** Largest page a request may ask for; anything above is clamped and reported (CBR-002 rule 2). */
export const BROWSER_PAGE_MAX = 200
/**
 * The most rows one read may pull before the text filter and the ordering run in memory. It matches
 * `MAX_ROW_LIMIT` in `packages/db/src/limits.ts`: past it the read is truncated and says so, so a
 * total computed from a truncated read is reported as a floor rather than as a fact.
 */
export const BROWSER_READ_CEILING = 10_000

export type BrowserSort = 'created' | 'due' | 'text'

/** One filter, already validated. `null` means "not filtered on this field". */
export interface BrowserFilter {
  deckId: number | null
  tags: string[]
  state: number | null
  suspended: boolean | null
  q: string
  sort: BrowserSort
  dir: 'asc' | 'desc'
  pageSize: number
  offset: number
}

/** A row the browser can page: its id, the text the list shows, and the two sort keys. */
export interface BrowserCandidate {
  id: number
  text: string
  due?: string | null
  createdAt?: string | null
}

export interface ParsedFilter {
  ok: true
  filter: BrowserFilter
  /** Set when a value was clamped rather than refused, so the screen can say what happened. */
  warnings: string[]
}

export interface RefusedFilter {
  ok: false
  reason: 'empty' | 'bad-value'
  detail: string
}

const STATES = [0, 1, 2, 3] as const
const SORTS: readonly BrowserSort[] = ['created', 'due', 'text']

function positiveInt(raw: string | null): number | null | 'bad' {
  if (raw === null || raw.trim() === '') return null
  if (!/^\d+$/.test(raw.trim())) return 'bad'
  const n = Number(raw)
  return n > 0 ? n : 'bad'
}

function oneOf<T extends string>(raw: string | null, allowed: readonly T[]): T | null | 'bad' {
  if (raw === null || raw.trim() === '') return null
  const value = raw.trim() as T
  return allowed.includes(value) ? value : 'bad'
}

/**
 * Reads the browser's query parameters. A malformed value is refused with the name of the parameter
 * rather than dropped: a browser that silently ignores `state=rev` shows every card and looks like it
 * worked (CBR-001 rule 5 has the same rule for the query syntax).
 *
 * An empty filter is refused as well. Without that, `/api/cards/browser` with no parameters is a
 * table dump with a friendly name (CBR-002 rule 4).
 */
export function parseBrowserFilter(params: URLSearchParams): ParsedFilter | RefusedFilter {
  const warnings: string[] = []

  const deckId = positiveInt(params.get('deckId'))
  if (deckId === 'bad') return { ok: false, reason: 'bad-value', detail: 'deckId' }

  const stateRaw = params.get('state')
  let state: number | null = null
  if (stateRaw !== null && stateRaw.trim() !== '') {
    if (!/^\d+$/.test(stateRaw.trim())) return { ok: false, reason: 'bad-value', detail: 'state' }
    const n = Number(stateRaw.trim())
    if (!(STATES as readonly number[]).includes(n))
      return { ok: false, reason: 'bad-value', detail: 'state' }
    state = n
  }

  const suspendedRaw = params.get('suspended')
  const suspended = oneOf(suspendedRaw, ['true', 'false'] as const)
  if (suspended === 'bad') return { ok: false, reason: 'bad-value', detail: 'suspended' }

  const sort = oneOf(params.get('sort'), SORTS)
  if (sort === 'bad') return { ok: false, reason: 'bad-value', detail: 'sort' }
  const dir = oneOf(params.get('dir'), ['asc', 'desc'] as const)
  if (dir === 'bad') return { ok: false, reason: 'bad-value', detail: 'dir' }

  const tags = (params.get('tags') ?? '')
    .split(',')
    .map((tag) => tag.trim())
    .filter(Boolean)

  const q = (params.get('q') ?? '').trim()

  const rawPage = Number(params.get('pageSize') ?? '')
  let pageSize =
    Number.isFinite(rawPage) && rawPage > 0 ? Math.floor(rawPage) : BROWSER_PAGE_DEFAULT
  if (pageSize > BROWSER_PAGE_MAX) {
    pageSize = BROWSER_PAGE_MAX
    warnings.push('pageSize')
  }

  const rawOffset = Number(params.get('offset') ?? '')
  const offset = Number.isFinite(rawOffset) && rawOffset > 0 ? Math.floor(rawOffset) : 0

  const filter: BrowserFilter = {
    deckId: deckId as number | null,
    tags,
    state,
    suspended: (suspended as 'true' | 'false' | null) === null ? null : suspended === 'true',
    q,
    sort: (sort as BrowserSort | null) ?? 'created',
    dir: (dir as 'asc' | 'desc' | null) ?? 'desc',
    pageSize,
    offset,
  }

  if (
    filter.deckId === null &&
    filter.tags.length === 0 &&
    filter.state === null &&
    filter.suspended === null &&
    filter.q === ''
  )
    return { ok: false, reason: 'empty', detail: 'deckId' }

  return { ok: true, filter, warnings }
}

/**
 * A stable identity for a filter, so an action can prove it ran on the same query it previewed
 * (CBR-003 rule 2) and so the URL can be shared and reopened identically. Paging is not part of the
 * identity: a bulk action runs on the query, not on the page (rule 3).
 */
export function filterKey(filter: BrowserFilter): string {
  const parts = [
    filter.deckId === null ? '' : `deck=${filter.deckId}`,
    filter.tags.length ? `tag=${[...filter.tags].sort().join(',')}` : '',
    filter.state === null ? '' : `state=${filter.state}`,
    filter.suspended === null ? '' : `suspended=${filter.suspended}`,
    filter.q ? `q=${normalizeForSearch(filter.q)}` : '',
    `sort=${filter.sort}`,
    `dir=${filter.dir}`,
  ].filter(Boolean)
  return parts.join('&')
}

/**
 * A deck name inside a comma-separated sentence. "deck Spanish verbs, state 2" would read as two
 * clauses, so a name that carries a space or a comma is quoted; a single word is left bare.
 */
function nameInSentence(name: string): string {
  return /[\s,]/.test(name) ? `"${name}"` : name
}

/**
 * The filter as a one-line sentence the screen shows above the list, so the total has a meaning.
 *
 * The deck arrives as an id and prints as its name when the caller has one: the sentence sits above
 * a filter field reading "Biology", and "deck 1" next to it reads like a leaked internal value.
 * With no name (a deck the caller could not read) the id is still printed rather than nothing.
 */
export function describeFilter(filter: BrowserFilter, deckName?: string | null): string {
  const parts: string[] = []
  if (filter.deckId !== null)
    parts.push(`deck ${deckName ? nameInSentence(deckName) : filter.deckId}`)
  if (filter.tags.length) parts.push(`tagged ${filter.tags.join(' + ')}`)
  if (filter.state !== null) parts.push(`state ${filter.state}`)
  if (filter.suspended !== null) parts.push(filter.suspended ? 'suspended' : 'not suspended')
  if (filter.q) parts.push(`matching "${filter.q}"`)
  return parts.join(', ')
}

/** True when the filter is the one a deck screen opens with, so the list can skip its own header. */
export function isDeckOnly(filter: BrowserFilter): boolean {
  return (
    filter.deckId !== null &&
    filter.tags.length === 0 &&
    filter.state === null &&
    filter.suspended === null &&
    filter.q === ''
  )
}

function compareText(a: BrowserCandidate, b: BrowserCandidate): number {
  const left = normalizeForSearch(a.text)
  const right = normalizeForSearch(b.text)
  if (left < right) return -1
  if (left > right) return 1
  return 0
}

function compareDue(a: BrowserCandidate, b: BrowserCandidate): number {
  const left = a.due ?? ''
  const right = b.due ?? ''
  if (left === right) return 0
  if (!left) return 1
  if (!right) return -1
  return left < right ? -1 : 1
}

function compareCreated(a: BrowserCandidate, b: BrowserCandidate): number {
  const left = a.createdAt ?? ''
  const right = b.createdAt ?? ''
  if (left === right) return 0
  return left < right ? -1 : 1
}

/** Does the row's own text contain every word of the query, after the shared search normalization? */
export function matchesText(text: string, q: string): boolean {
  const needle = normalizeForSearch(q)
  if (!needle) return true
  const haystack = normalizeForSearch(text)
  return needle.split(' ').every((word) => haystack.includes(word))
}

export interface PagedCandidates<T extends BrowserCandidate> {
  page: T[]
  /** Rows the filter matched. A floor, not a total, when `truncated` is true. */
  total: number
  truncated: boolean
}

/**
 * Filters, orders and pages one bounded read.
 *
 * `truncated` comes from the caller because only the read knows whether it stopped at the ceiling.
 * When it did, `total` is a floor and the screen must say so: a confirmation that names a count it
 * cannot back is the failure CBR-003 rule 2 exists to prevent.
 *
 * Ordering is stable and ties break by card id, so paging cannot duplicate or skip a row while cards
 * are being added (CBR-002 rule 5).
 */
export function pageCandidates<T extends BrowserCandidate>(
  rows: readonly T[],
  filter: BrowserFilter,
  opts: { truncated?: boolean } = {},
): PagedCandidates<T> {
  const matched = filter.q ? rows.filter((row) => matchesText(row.text, filter.q)) : [...rows]

  const direction = filter.dir === 'asc' ? 1 : -1
  const bySort =
    filter.sort === 'text' ? compareText : filter.sort === 'due' ? compareDue : compareCreated
  matched.sort((a, b) => {
    // A card with no due date has nothing to compare, so it stays last in either direction rather
    // than flipping to the top when the reader reverses the order.
    if (filter.sort === 'due' && !a.due !== !b.due) return a.due ? -1 : 1
    const primary = bySort(a, b)
    if (primary !== 0) return primary * direction
    return a.id - b.id
  })

  return {
    page: matched.slice(filter.offset, filter.offset + filter.pageSize),
    total: matched.length,
    truncated: opts.truncated === true,
  }
}
