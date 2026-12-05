/**
 * Local graph filters (spec 05.47 KNW-602).
 *
 * The filter bar of the local graph: tag, type and a date range on the note's
 * update time. Rule 2 is read literally, so every selected value is one
 * condition and all of them must hold; the match count comes back with the
 * view, so a combination that is too narrow is visible instead of silent.
 *
 * Non-matching notes are dimmed, never removed (rule 4): the view keeps every
 * node and edge the neighbourhood returned, and each node carries `dimmed`.
 * The open note is never dimmed, because it is the anchor the graph is drawn
 * around; it counts towards the match count only when it passes the filter.
 *
 * The filter lives in the URL (rule 7) and resets when the note changes unless
 * it is pinned (rule 5). An invalid value raises a problem the route turns into
 * a 400 with a message per problem (rule 8). Pure: no clock, storage or network.
 */
import type { FilterCondition, GraphNodeFacts } from './filter'
import type { LocalGraphEdge, LocalGraphNode, LocalGraphView } from './local'

/** A tag longer than this is a typo or a paste, not a tag. */
export const LOCAL_FILTER_TAG_MAX_LENGTH = 64
export const LOCAL_FILTER_TAG_CAP = 8
export const LOCAL_FILTER_TYPE_CAP = 6

/** The page kinds a type filter can name: the `workspacePages.kind` vocabulary. */
export const LOCAL_FILTER_TYPES = ['doc', 'database', 'row', 'layout', 'template'] as const
export type LocalFilterType = (typeof LOCAL_FILTER_TYPES)[number]

export interface LocalGraphFilter {
  tags: string[]
  types: LocalFilterType[]
  /** ISO day, YYYY-MM-DD, inclusive lower bound on the note's update time. */
  from: string | null
  /** ISO day, YYYY-MM-DD, inclusive upper bound on the note's update time. */
  to: string | null
  /** Rule 5: a pinned filter survives a note change. */
  pinned: boolean
}

export type LocalFilterProblem =
  'too-many-tags' | 'bad-tag' | 'too-many-types' | 'bad-type' | 'bad-date' | 'empty-range'

export class LocalFilterError extends Error {
  constructor(
    readonly problem: LocalFilterProblem,
    message: string,
  ) {
    super(message)
    this.name = 'LocalFilterError'
  }
}

export const EMPTY_LOCAL_FILTER: LocalGraphFilter = {
  tags: [],
  types: [],
  from: null,
  to: null,
  pinned: false,
}

export interface LocalFilterQuery {
  tag?: unknown
  tags?: unknown
  type?: unknown
  types?: unknown
  from?: unknown
  to?: unknown
  pinned?: unknown
}

const DAY_RE = /^\d{4}-\d{2}-\d{2}$/

/** `tag` may repeat and `tags` may be a comma list; both are read. */
function textList(single: unknown, many: unknown): string[] {
  const out: string[] = []
  const push = (value: string) => {
    for (const part of value.split(',')) {
      const trimmed = part.trim()
      if (trimmed !== '') out.push(trimmed)
    }
  }
  if (typeof single === 'string') push(single)
  if (Array.isArray(single)) for (const v of single) if (typeof v === 'string') push(v)
  if (typeof many === 'string') push(many)
  if (Array.isArray(many)) for (const v of many) if (typeof v === 'string') push(v)
  return [...new Set(out)]
}

/** An ISO day, or null when the value is absent. */
function day(value: unknown, name: string): string | null {
  if (value === undefined || value === null || value === '') return null
  const text = String(value).trim()
  if (!DAY_RE.test(text) || Number.isNaN(Date.parse(`${text}T00:00:00.000Z`))) {
    throw new LocalFilterError('bad-date', `${name} must be an ISO day, such as 2026-01-31.`)
  }
  return text
}

/**
 * Parses the filter half of `GET /api/graph/local` (rules 1, 2, 7 and 8).
 * Unknown tags are accepted as written - a tag may exist on a note the user has
 * not opened yet - but an empty or over-long tag, an unknown page type, a
 * malformed day and a range whose start is after its end are all refused.
 */
export function parseLocalGraphFilter(query: LocalFilterQuery): LocalGraphFilter {
  const tags = textList(query.tag, query.tags)
  if (tags.length > LOCAL_FILTER_TAG_CAP) {
    throw new LocalFilterError(
      'too-many-tags',
      `A local graph filter takes at most ${LOCAL_FILTER_TAG_CAP} tags.`,
    )
  }
  for (const tag of tags) {
    if (tag.length > LOCAL_FILTER_TAG_MAX_LENGTH) {
      throw new LocalFilterError(
        'bad-tag',
        `A tag in the local graph filter is longer than ${LOCAL_FILTER_TAG_MAX_LENGTH} characters.`,
      )
    }
  }
  const rawTypes = textList(query.type, query.types)
  if (rawTypes.length > LOCAL_FILTER_TYPE_CAP) {
    throw new LocalFilterError(
      'too-many-types',
      `A local graph filter takes at most ${LOCAL_FILTER_TYPE_CAP} page types.`,
    )
  }
  const types: LocalFilterType[] = []
  for (const type of rawTypes) {
    if (!(LOCAL_FILTER_TYPES as readonly string[]).includes(type)) {
      throw new LocalFilterError(
        'bad-type',
        `Unknown page type in the local graph filter: ${type}. One of ${LOCAL_FILTER_TYPES.join(', ')}.`,
      )
    }
    types.push(type as LocalFilterType)
  }
  const from = day(query.from, 'from')
  const to = day(query.to, 'to')
  if (from !== null && to !== null && Date.parse(from) > Date.parse(to)) {
    throw new LocalFilterError(
      'empty-range',
      'The filter starts after it ends, so nothing can match.',
    )
  }
  const pinnedRaw = query.pinned
  const pinned =
    pinnedRaw === true || pinnedRaw === '1' || pinnedRaw === 'true' || pinnedRaw === 'yes'
  return { tags, types, from, to, pinned }
}

/** True when the filter narrows anything. A pinned filter with no values still narrows nothing. */
export function localFilterActive(filter: LocalGraphFilter): boolean {
  return (
    filter.tags.length > 0 || filter.types.length > 0 || filter.from !== null || filter.to !== null
  )
}

/**
 * The same filter as graph filter conditions, so a preset from 05.22 can be
 * applied to the local view (rule 6) and so both surfaces read one vocabulary.
 * Dates are handled by `withinRange` instead, because the filter engine's
 * before/after bounds are exclusive and a day range here is inclusive.
 */
export function localFilterConditions(filter: LocalGraphFilter): FilterCondition[] {
  const conditions: FilterCondition[] = []
  for (const tag of filter.tags) conditions.push({ field: 'tag', operator: 'equals', value: tag })
  for (const type of filter.types)
    conditions.push({ field: 'kind', operator: 'equals', value: type })
  return conditions
}

/** Inclusive day bounds on the note's update time; null bounds are open. */
function withinRange(facts: GraphNodeFacts, from: string | null, to: string | null): boolean {
  if (from === null && to === null) return true
  if (!facts.updatedAt) return false
  const at = Date.parse(facts.updatedAt)
  if (Number.isNaN(at)) return false
  if (from !== null && at < Date.parse(`${from}T00:00:00.000Z`)) return false
  if (to !== null && at > Date.parse(`${to}T23:59:59.999Z`)) return false
  return true
}

export interface LocalFilteredNode extends LocalGraphNode {
  /** Rule 4: a non-matching note is dimmed, never removed. */
  dimmed: boolean
}

export interface LocalFilteredView {
  nodes: LocalFilteredNode[]
  /** Every edge of the view, unchanged: edges follow their nodes' dimming. */
  edges: LocalGraphEdge[]
  /** Notes that pass the filter, the open note included when it passes. */
  matchCount: number
  total: number
  matched: string[]
}

/**
 * Applies the filter to a local view. Facts are keyed by note id and come from
 * the stored pages, never from the request. A note with no facts cannot match a
 * narrowing filter, and is dimmed like any other non-match.
 */
export function applyLocalGraphFilter(
  view: LocalGraphView,
  facts: readonly GraphNodeFacts[],
  filter: LocalGraphFilter,
): LocalFilteredView {
  const byId = new Map(facts.map((f) => [f.id, f]))
  const matched: string[] = []
  const nodes: LocalFilteredNode[] = view.nodes.map((node) => {
    const nodeFacts = byId.get(node.id)
    const pass = nodeFacts ? nodeMatches(nodeFacts, filter) : false
    if (pass) matched.push(node.id)
    return { ...node, dimmed: pass ? false : !node.isFocus }
  })
  return {
    nodes,
    edges: view.edges,
    matchCount: matched.length,
    total: view.nodes.length,
    matched,
  }
}

/** One note against the whole filter: every selected value must hold (rule 2). */
function nodeMatches(facts: GraphNodeFacts, filter: LocalGraphFilter): boolean {
  for (const tag of filter.tags) {
    if (!facts.tags.some((t) => t.toLowerCase() === tag.toLowerCase())) return false
  }
  for (const type of filter.types) {
    if ((facts.kind ?? '') !== type) return false
  }
  return withinRange(facts, filter.from, filter.to)
}

/**
 * The filter as a query string, for the URL (rule 7). Values are sorted so the
 * same filter always produces the same string, and an empty unpinned filter
 * produces the empty string rather than a trail of separators.
 */
export function localFilterQueryString(filter: LocalGraphFilter): string {
  const parts: string[] = []
  for (const tag of [...filter.tags].sort()) parts.push(`tag=${encodeURIComponent(tag)}`)
  for (const type of [...filter.types].sort()) parts.push(`type=${encodeURIComponent(type)}`)
  if (filter.from !== null) parts.push(`from=${filter.from}`)
  if (filter.to !== null) parts.push(`to=${filter.to}`)
  if (filter.pinned) parts.push('pinned=1')
  return parts.join('&')
}

/**
 * Rule 5: the filter resets when the note changes, unless it is pinned. The
 * same note keeps it either way, so re-opening the same graph does not lose it.
 */
export function localFilterAfterNoteChange(
  filter: LocalGraphFilter,
  previousNoteId: string | null,
  nextNoteId: string,
): LocalGraphFilter {
  if (filter.pinned) return filter
  if (previousNoteId !== null && previousNoteId === nextNoteId) return filter
  return { ...EMPTY_LOCAL_FILTER }
}
