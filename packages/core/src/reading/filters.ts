/**
 * Filters and saved views (spec 18/16 SHE-004).
 *
 * Filters combine with and across kinds and with or inside a kind: a state and a collection and a tag, but any of
 * the chosen states. Each active filter is a chip the reader can remove, the whole set lives in the address so a
 * reload keeps it, and a saved view stores the filter and the sort rather than the results, so it stays current as
 * documents change. Clearing filters returns to the last view, not to an unfiltered shelf, and a tag that no longer
 * exists is dropped with one line rather than emptying the shelf in silence.
 */
import type { ReadingState } from './state'
import type { SortChoice } from './sort'

export interface ShelfFilter {
  states: ReadingState[]
  collections: string[]
  formats: string[]
  tags: string[]
  /** Added on or after this date, as YYYY-MM-DD. */
  from: string | null
}

export const EMPTY_FILTER: ShelfFilter = {
  states: [],
  collections: [],
  formats: [],
  tags: [],
  from: null,
}

export interface FilterableDoc {
  id: string
  state: ReadingState
  collections: string[]
  format: string
  tags: string[]
  addedAt: string
}

export function matchesFilter(doc: FilterableDoc, filter: ShelfFilter): boolean {
  if (filter.states.length > 0 && !filter.states.includes(doc.state)) return false
  if (
    filter.collections.length > 0 &&
    !filter.collections.some((c) => doc.collections.includes(c))
  ) {
    return false
  }
  if (filter.formats.length > 0 && !filter.formats.includes(doc.format)) return false
  if (filter.tags.length > 0 && !filter.tags.some((t) => doc.tags.includes(t))) return false
  if (filter.from !== null && doc.addedAt.slice(0, 10) < filter.from) return false
  return true
}

export function applyFilter<T extends FilterableDoc>(docs: readonly T[], filter: ShelfFilter): T[] {
  return docs.filter((doc) => matchesFilter(doc, filter))
}

export interface FilterChip {
  kind: 'state' | 'collection' | 'format' | 'tag' | 'from'
  value: string
  /** A message key for a fixed value, or null for a name the reader chose. */
  labelKey: string | null
  label: string
}

export function activeChips(filter: ShelfFilter): FilterChip[] {
  const chips: FilterChip[] = []
  for (const state of filter.states) {
    chips.push({ kind: 'state', value: state, labelKey: `l6.shelf.state.${state}`, label: state })
  }
  for (const collection of filter.collections) {
    chips.push({ kind: 'collection', value: collection, labelKey: null, label: collection })
  }
  for (const format of filter.formats) {
    chips.push({ kind: 'format', value: format, labelKey: null, label: format })
  }
  for (const tag of filter.tags) {
    chips.push({ kind: 'tag', value: tag, labelKey: null, label: tag })
  }
  if (filter.from !== null) {
    chips.push({ kind: 'from', value: filter.from, labelKey: null, label: filter.from })
  }
  return chips
}

export function clearAll(): ShelfFilter {
  return { states: [], collections: [], formats: [], tags: [], from: null }
}

export function isEmptyFilter(filter: ShelfFilter): boolean {
  return activeChips(filter).length === 0
}

/** The filter in the address, keys sorted so the same filter always makes the same url. */
export function toQuery(filter: ShelfFilter): string {
  const params = new URLSearchParams()
  if (filter.states.length > 0) params.set('state', [...filter.states].sort().join(','))
  if (filter.collections.length > 0)
    params.set('collection', [...filter.collections].sort().join(','))
  if (filter.formats.length > 0) params.set('format', [...filter.formats].sort().join(','))
  if (filter.tags.length > 0) params.set('tag', [...filter.tags].sort().join(','))
  if (filter.from !== null) params.set('from', filter.from)
  return params.toString()
}

const STATES: ReadingState[] = ['unread', 'reading', 'finished', 'paused']

export function fromQuery(raw: string): ShelfFilter {
  const params = new URLSearchParams(raw.replace(/^\?/, ''))
  const list = (key: string): string[] =>
    (params.get(key) ?? '')
      .split(',')
      .map((v) => v.trim())
      .filter((v) => v !== '')
  const states = list('state').filter((s): s is ReadingState => STATES.includes(s as ReadingState))
  const from = params.get('from')
  return {
    states,
    collections: list('collection'),
    formats: list('format'),
    tags: list('tag'),
    from: from !== null && /^\d{4}-\d{2}-\d{2}$/.test(from) ? from : null,
  }
}

/** A tag the account no longer has is dropped, and the caller says so in one line. */
export function dropMissingTags(
  filter: ShelfFilter,
  known: readonly string[],
): { filter: ShelfFilter; dropped: string[] } {
  const have = new Set(known)
  const dropped = filter.tags.filter((t) => !have.has(t))
  if (dropped.length === 0) return { filter, dropped }
  return { filter: { ...filter, tags: filter.tags.filter((t) => have.has(t)) }, dropped }
}

export interface SavedView {
  id: string
  name: string
  filter: ShelfFilter
  sort: SortChoice
}

/** A saved view stores the filter and the sort, never the results. */
export function saveView(
  views: readonly SavedView[],
  view: SavedView,
): { ok: true; views: SavedView[] } | { ok: false; reason: 'empty-name' } {
  if (view.name.trim() === '') return { ok: false, reason: 'empty-name' }
  const rest = views.filter((v) => v.id !== view.id)
  return { ok: true, views: [...rest, { ...view, name: view.name.trim() }] }
}

/** The count beside a saved view, computed now so the view stays current. */
export function viewCount(view: SavedView, docs: readonly FilterableDoc[]): number {
  return applyFilter(docs, view.filter).length
}
