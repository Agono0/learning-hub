/**
 * Filter and sort state that a reader can hear and undo (LDG-004).
 *
 * A filter that only exists as a highlighted icon is invisible to a screen reader and easy to forget
 * for everyone else. Each active filter is a chip with a remove action, the whole set is summarized in
 * one line, clearing them all is one action, and the set survives a reload.
 *
 * What it does not do: it does not filter rows. It describes the filter set and keeps it storable.
 */

/** One active filter. */
export interface ActiveFilter {
  /** Stable key, such as `tag` or `status`. */
  key: string
  /** The value the reader chose. */
  value: string
  /** What the chip says. */
  label: string
}

/** A chip the interface renders. */
export interface FilterChip {
  id: string
  label: string
  removeLabelKey: string
  params: Record<string, string>
}

/** Where the filter set is kept between visits (LDG-004 rule 4). */
export const FILTERS_STORAGE_KEY = 'lh.large.filters'

/** One chip per active filter, each with its own remove label (LDG-004 rule 1). */
export function filterChips(filters: readonly ActiveFilter[]): FilterChip[] {
  return filters.map((f) => ({
    id: `${f.key}:${f.value}`,
    label: f.label,
    removeLabelKey: 'a16.large.removeFilter',
    params: { filter: f.label },
  }))
}

/**
 * The single line that says what the list is showing (LDG-004 rule 2).
 *
 * Sort is always named, because "newest first" changes the meaning of the first row. With no filters
 * and no sort the line says the list is unfiltered rather than staying empty, so the reader is never
 * left guessing whether a filter is applied.
 */
export function summaryLine(opts: { filters: readonly ActiveFilter[]; sort: string | null }): {
  key: string
  params: Record<string, number | string>
} {
  const { filters, sort } = opts
  if (filters.length === 0) {
    return sort === null
      ? { key: 'a16.large.summaryPlain', params: {} }
      : { key: 'a16.large.summarySortOnly', params: { sort } }
  }
  return sort === null
    ? { key: 'a16.large.summaryFilters', params: { count: filters.length } }
    : { key: 'a16.large.summaryFiltersSort', params: { count: filters.length, sort } }
}

/** Remove one filter, leaving the rest in order (LDG-004 rule 1). */
export function removeFilter(
  filters: readonly ActiveFilter[],
  key: string,
  value: string,
): ActiveFilter[] {
  return filters.filter((f) => !(f.key === key && f.value === value))
}

/** Clear every filter (LDG-004 rule 3). */
export function clearFilters(): ActiveFilter[] {
  return []
}

/** The stored form, which is only ever read back through {@link parseFilters}. */
export function serializeFilters(filters: readonly ActiveFilter[]): string {
  return JSON.stringify(filters.map((f) => ({ k: f.key, v: f.value, l: f.label })))
}

/**
 * Read a stored filter set, dropping anything that is not a usable filter (LDG-004 rule 4).
 *
 * Storage is shared with older versions of the app and with anything else on the origin, so it is
 * parsed defensively: a malformed entry is skipped and the rest survive, rather than the whole set
 * being lost or a broken chip being rendered.
 */
export function parseFilters(raw: string | null): ActiveFilter[] {
  if (!raw) return []
  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch {
    return []
  }
  if (!Array.isArray(parsed)) return []
  const out: ActiveFilter[] = []
  for (const item of parsed) {
    if (typeof item !== 'object' || item === null) continue
    const rec = item as Record<string, unknown>
    const key = typeof rec.k === 'string' ? rec.k : null
    const value = typeof rec.v === 'string' ? rec.v : null
    const label = typeof rec.l === 'string' ? rec.l : null
    if (key === null || value === null || label === null) continue
    if (key === '' || value === '') continue
    out.push({ key, value, label })
  }
  return out
}
