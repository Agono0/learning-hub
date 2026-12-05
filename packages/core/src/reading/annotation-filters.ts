/**
 * Filters over the annotations of one document (spec 18/22 ARV-002).
 *
 * Four filters work with the columns a highlight already has: state (new, kept, discarded), whether a card was made
 * from it, whether it has a note, and a date range. Two more, kind and color, wait for the annotation model to
 * carry them, so the menu shows only the filters that have data and a color list with nothing in it is not shown.
 *
 * A date range is compared on the reader's own day, not the UTC day of the stored time: a highlight made at 01:00
 * in Cairo on the 5th belongs to the 5th, and a filter that said otherwise would hide it for three hours a day. An
 * empty result is explained by removing each filter in turn and saying what the count would be, so the reader is
 * told which chip caused it instead of being shown nothing.
 */
export type StateFilter = 'new' | 'kept' | 'discarded'

export interface AnnotationRow {
  id: string
  text: string
  note: string | null
  /** 0 new, 1 kept, 2 discarded. */
  triaged: 0 | 1 | 2
  cardId: string | null
  createdAt: string
  kind?: string
  color?: string | null
}

export interface AnnotationFilter {
  states: StateFilter[]
  hasCard: boolean | null
  hasNote: boolean | null
  from: string | null
  to: string | null
  q: string | null
}

export const EMPTY_ANNOTATION_FILTER: AnnotationFilter = {
  states: [],
  hasCard: null,
  hasNote: null,
  from: null,
  to: null,
  q: null,
}

/** The filter names a route may accept, and the only ones it may pass into a query. */
export const ANNOTATION_FILTER_NAMES = ['state', 'hasCard', 'hasNote', 'from', 'to', 'q'] as const

const STATE_OF: Record<number, StateFilter> = { 0: 'new', 1: 'kept', 2: 'discarded' }

/** Filters that have data today. Kind and color stay hidden until the model carries them. */
export function availableFilters(rows: readonly AnnotationRow[]): {
  kind: boolean
  color: boolean
} {
  return {
    kind: rows.some((r) => r.kind !== undefined && r.kind !== null),
    color: rows.some((r) => typeof r.color === 'string' && r.color !== ''),
  }
}

/** The reader's own calendar day for a stored time, as YYYY-MM-DD. */
export function localDay(iso: string, timeZone: string): string | null {
  const at = new Date(iso)
  if (Number.isNaN(at.getTime())) return null
  return new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(at)
}

export interface FilterContext {
  timeZone: string
}

export function matchesAnnotation(
  row: AnnotationRow,
  filter: AnnotationFilter,
  ctx: FilterContext,
): boolean {
  if (filter.states.length > 0) {
    const state = STATE_OF[row.triaged]
    if (state === undefined || !filter.states.includes(state)) return false
  }
  if (filter.hasCard !== null && (row.cardId !== null) !== filter.hasCard) return false
  if (filter.hasNote !== null) {
    const hasNote = row.note !== null && row.note.trim() !== ''
    if (hasNote !== filter.hasNote) return false
  }
  if (filter.from !== null || filter.to !== null) {
    const day = localDay(row.createdAt, ctx.timeZone)
    if (day === null) return false
    if (filter.from !== null && day < filter.from) return false
    if (filter.to !== null && day > filter.to) return false
  }
  if (filter.q !== null && filter.q.trim() !== '') {
    const needle = filter.q.trim().toLowerCase()
    const haystack = `${row.text} ${row.note ?? ''}`.toLowerCase()
    if (!haystack.includes(needle)) return false
  }
  return true
}

export interface FilterResult<T> {
  rows: T[]
  /** Rows matching the filters. */
  matched: number
  /** Every row of the document, which is what the count line compares against. */
  total: number
}

export function applyAnnotationFilter<T extends AnnotationRow>(
  rows: readonly T[],
  filter: AnnotationFilter,
  ctx: FilterContext,
): FilterResult<T> {
  const kept = rows.filter((row) => matchesAnnotation(row, filter, ctx))
  return { rows: kept, matched: kept.length, total: rows.length }
}

export interface Chip {
  name: (typeof ANNOTATION_FILTER_NAMES)[number]
  labelKey: string | null
  label: string
}

export function filterChips(filter: AnnotationFilter): Chip[] {
  const chips: Chip[] = []
  for (const state of filter.states) {
    chips.push({ name: 'state', labelKey: `l6.annotations.state.${state}`, label: state })
  }
  if (filter.hasCard !== null) {
    chips.push({
      name: 'hasCard',
      labelKey: filter.hasCard ? 'l6.annotations.hasCard.yes' : 'l6.annotations.hasCard.no',
      label: String(filter.hasCard),
    })
  }
  if (filter.hasNote !== null) {
    chips.push({
      name: 'hasNote',
      labelKey: filter.hasNote ? 'l6.annotations.hasNote.yes' : 'l6.annotations.hasNote.no',
      label: String(filter.hasNote),
    })
  }
  if (filter.from !== null || filter.to !== null) {
    chips.push({ name: 'from', labelKey: null, label: `${filter.from ?? ''}..${filter.to ?? ''}` })
  }
  if (filter.q !== null && filter.q.trim() !== '') {
    chips.push({ name: 'q', labelKey: null, label: filter.q.trim() })
  }
  return chips
}

/** Remove one filter, for the explanation line. */
export function withoutFilter(filter: AnnotationFilter, name: Chip['name']): AnnotationFilter {
  switch (name) {
    case 'state':
      return { ...filter, states: [] }
    case 'hasCard':
      return { ...filter, hasCard: null }
    case 'hasNote':
      return { ...filter, hasNote: null }
    case 'from':
      return { ...filter, from: null, to: null }
    case 'q':
      return { ...filter, q: null }
    default:
      return { ...filter }
  }
}

export interface EmptyExplanation {
  /** The filters in the order they are shown. */
  chips: Chip[]
  /** What the count would be with each one removed in turn. */
  without: { chip: Chip; count: number }[]
  clearKey: 'l6.annotations.filter.clear'
}

/** Nothing matched: say which chips are in play and what one of them costs. */
export function explainEmpty<T extends AnnotationRow>(
  rows: readonly T[],
  filter: AnnotationFilter,
  ctx: FilterContext,
): EmptyExplanation {
  const chips = filterChips(filter)
  const without = chips.map((chip) => ({
    chip,
    count: applyAnnotationFilter(rows, withoutFilter(filter, chip.name), ctx).matched,
  }))
  return { chips, without, clearKey: 'l6.annotations.filter.clear' }
}

export type ParsedFilter =
  { ok: true; filter: AnnotationFilter } | { ok: false; unknown: string[]; allowed: string[] }

/** The route rejects a name it does not know, and names the ones it does. */
export function parseFilterQuery(search: string): ParsedFilter {
  const params = new URLSearchParams(search.replace(/^\?/, ''))
  const unknown = [...new Set([...params.keys()].filter((k) => !isFilterName(k)))]
  if (unknown.length > 0) return { ok: false, unknown, allowed: [...ANNOTATION_FILTER_NAMES] }
  const states = (params.get('state') ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter((s): s is StateFilter => s === 'new' || s === 'kept' || s === 'discarded')
  const bool = (key: string): boolean | null => {
    const raw = params.get(key)
    return raw === 'true' ? true : raw === 'false' ? false : null
  }
  const day = (key: string): string | null => {
    const raw = params.get(key)
    return raw !== null && /^\d{4}-\d{2}-\d{2}$/.test(raw) ? raw : null
  }
  const q = params.get('q')
  return {
    ok: true,
    filter: {
      states,
      hasCard: bool('hasCard'),
      hasNote: bool('hasNote'),
      from: day('from'),
      to: day('to'),
      q: q === null || q.trim() === '' ? null : q.trim(),
    },
  }
}

function isFilterName(value: string): value is (typeof ANNOTATION_FILTER_NAMES)[number] {
  return (ANNOTATION_FILTER_NAMES as readonly string[]).includes(value)
}
