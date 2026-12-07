/**
 * The library search as one run (SRCH-1): parse once, read each kind inside one time budget, and say which of the
 * states the screen is in. The reads are injected, so the same function serves the route and the tests, and a slow
 * or failing source is a named state rather than an empty list.
 *
 * Three answers that look alike are kept apart: nothing matched (`no-match`), the budget ran out before every kind
 * was read (`timeout`, with the kinds that did not finish), and the index is not built (`building`, with the kinds
 * that were not searched and the fields that still work without it). A kind that threw is `partial`.
 */
import type { HighlightStateFilter } from './highlights'
import {
  filterChips,
  parseLibraryQuery,
  resultsLine,
  type FilterChip,
  type ResultsLineItem,
} from './query'
import type { QueryParseError } from './query-parser'
import { INDEX_LOCATION } from './privacy'
import { noMatchActions, searchState, stateKey, type IndexState, type SearchState } from './state'
import type { FoldOptions } from './fold'
import type { ExtraSourceProvider } from './source-hook'
import { extraKindOf } from './source-hook'
import {
  UNIFIED_KINDS,
  searchAttachments,
  searchDocuments,
  searchExtra,
  searchHighlights,
  searchInk,
  unappliedFilters,
  type AttachmentRow,
  type DocumentRow,
  type HighlightRow,
  type InkRow,
  type UnifiedHit,
  type UnifiedKind,
} from './unified'

export interface IndexEvidence {
  /** Live pages in the workspace; none means there is nothing to index. */
  pageCount: number
  /** The index was written by an older shape or never written. */
  rebuildRequired: boolean
  /** Pages that have rows in the index. */
  indexedPages: number
}

/** The index state a search reports: a workspace with no pages has nothing to wait for. */
export function resolveIndexState(evidence: IndexEvidence | null): IndexState {
  if (evidence === null || evidence.pageCount === 0) return 'ready'
  if (!evidence.rebuildRequired) return 'ready'
  // A page can hold nothing to index, so a finished rebuild is read from the version marker, not from row counts.
  return evidence.indexedPages === 0 ? 'missing' : 'building'
}

/** One search may spend this long reading; what has not been read by then is reported, not waited for. */
export const SEARCH_BUDGET_MS = 3000
export const DEFAULT_PER_KIND_LIMIT = 25
export const MAX_PER_KIND_LIMIT = 100

export interface LibrarySearchInput {
  text: string
  highlightState?: HighlightStateFilter
  /** Only these kinds; empty or omitted means every kind. */
  kinds?: readonly UnifiedKind[]
  /**
   * Kinds the caller already knows it cannot search for this request, such as a tenant asking for
   * a table with no tenancy. They are reported as not searched, never answered empty.
   */
  skippedKinds?: readonly UnifiedKind[]
  perKindLimit?: number
  foldDigits?: boolean
  budgetMs?: number
}

export interface LibrarySearchDeps {
  now(): number
  indexState: IndexState
  documents(): DocumentRow[]
  highlights(): HighlightRow[]
  ink(): InkRow[]
  /** Pages of notebooks the reader opted in that have no recognized text yet. */
  inkPagesUnrecognized(): number
  attachments(): AttachmentRow[]
  extras: readonly ExtraSourceProvider[]
}

export interface ResultGroupView {
  kind: UnifiedKind
  labelKey: string
  hits: UnifiedHit[]
  /** Everything that matched before the cap. */
  matched: number
  truncated: boolean
}

export interface LibrarySearchResult {
  state: SearchState
  stateKey: string
  indexState: IndexState
  groups: ResultGroupView[]
  /** Hits shown, and hits that matched; they differ exactly when a group was cut. */
  shown: number
  matched: number
  truncated: boolean
  /** Kinds whose read did not finish inside the budget. */
  pendingKinds: string[]
  /** Kinds that were not searched because the index is not built. */
  skippedKinds: string[]
  inkUnrecognized: number
  inkCountLineKey: string | null
  actions: readonly string[]
  line: ResultsLineItem[]
  chips: FilterChip[]
  errors: QueryParseError[]
  unapplied: string[]
  privacy: { location: typeof INDEX_LOCATION; labelKey: string }
}

const KIND_LABEL: Record<string, string> = {
  document: 'l6.search.kind.document',
  highlight: 'l6.search.kind.highlight',
  annotation: 'l6.search.kind.annotation',
  ink: 'l6.search.kind.ink',
  attachment: 's6b.search.kind.attachment',
}

function clampLimit(raw: number | undefined): number {
  const n = Number.isFinite(raw) ? Math.floor(raw as number) : DEFAULT_PER_KIND_LIMIT
  return Math.min(MAX_PER_KIND_LIMIT, Math.max(1, n))
}

export function runLibrarySearch(
  input: LibrarySearchInput,
  deps: LibrarySearchDeps,
): LibrarySearchResult {
  const started = deps.now()
  const budget = input.budgetMs ?? SEARCH_BUDGET_MS
  const fold: FoldOptions = { foldDigits: input.foldDigits === true }
  const query = parseLibraryQuery(input.text)
  const limit = clampLimit(input.perKindLimit)
  const indexReady = deps.indexState === 'ready'
  const wanted = new Set<string>(input.kinds ?? [])
  const wants = (kind: string) => wanted.size === 0 || wanted.has(kind)

  const base = {
    indexState: deps.indexState,
    line: resultsLine(query),
    chips: filterChips(query),
    errors: query.errors,
    unapplied: unappliedFilters(query),
    privacy: { location: INDEX_LOCATION, labelKey: 's6b.search.privacy.local' },
  }
  const empty = (state: SearchState): LibrarySearchResult => ({
    ...base,
    state,
    stateKey: stateKey(state),
    groups: [],
    shown: 0,
    matched: 0,
    truncated: false,
    pendingKinds: [],
    skippedKinds: [...(input.skippedKinds ?? [])],
    inkUnrecognized: 0,
    inkCountLineKey: null,
    actions: [],
  })
  const early = searchState({ queryText: input.text, hitCount: 0, indexState: deps.indexState })
  if (early === 'idle' || early === 'too-short') return empty(early)

  const groups: ResultGroupView[] = []
  const pending: string[] = []
  const failed: string[] = []
  const skipped: string[] = []
  let timedOut = false
  let inkUnrecognized = 0
  let inkSearched = false

  const excluded = new Set<string>(input.skippedKinds ?? [])
  const take = (kind: UnifiedKind, labelKey: string, hits: UnifiedHit[]) => {
    groups.push({
      kind,
      labelKey,
      hits: hits.slice(0, limit),
      matched: hits.length,
      truncated: hits.length > limit,
    })
  }
  const overBudget = () => deps.now() - started > budget

  const builtIn: { kind: UnifiedKind; run: () => UnifiedHit[][] }[] = [
    {
      kind: 'document',
      run: () => [searchDocuments(query, deps.documents(), { fold })],
    },
    {
      kind: 'highlight',
      run: () => {
        const found = searchHighlights(query, deps.highlights(), input.highlightState ?? 'all', {
          fold,
        })
        return [found.highlights, found.annotations]
      },
    },
    { kind: 'ink', run: () => [searchInk(query, deps.ink(), { fold })] },
    { kind: 'attachment', run: () => [searchAttachments(query, deps.attachments(), { fold })] },
  ]
  // Documents, highlights and handwriting are read from their own tables, so they answer while the page index is
  // unbuilt. Attached-file text lives only in that index, so it is the kind that waits (and an extra source, below).
  const needsIndex = new Set<string>(['attachment'])

  for (const entry of builtIn) {
    const covers = entry.kind === 'highlight' ? ['highlight', 'annotation'] : [entry.kind]
    if (!covers.some(wants)) continue
    if (covers.some((kind) => excluded.has(kind))) {
      skipped.push(...covers.filter(wants))
      continue
    }
    if (needsIndex.has(entry.kind) && !indexReady) {
      skipped.push(...covers.filter(wants))
      continue
    }
    if (overBudget()) {
      timedOut = true
      pending.push(...covers.filter(wants))
      continue
    }
    try {
      const lists = entry.run()
      covers.forEach((kind, i) => {
        if (wants(kind)) take(kind as UnifiedKind, KIND_LABEL[kind] as string, lists[i] ?? [])
      })
      if (entry.kind === 'ink') {
        inkSearched = true
        inkUnrecognized = deps.inkPagesUnrecognized()
      }
    } catch {
      failed.push(...covers.filter(wants))
    }
  }
  for (const provider of deps.extras) {
    const kind = extraKindOf(provider.id)
    if (!wants(kind)) continue
    if (!indexReady) {
      skipped.push(kind)
      continue
    }
    if (overBudget()) {
      timedOut = true
      pending.push(kind)
      continue
    }
    try {
      take(kind, provider.labelKey, searchExtra(query, kind, provider.collect(), { fold }))
    } catch {
      failed.push(kind)
    }
  }

  // Groups follow the fixed order, then extras in registration order; empty groups are left out.
  const order = [...UNIFIED_KINDS, ...deps.extras.map((p) => extraKindOf(p.id))] as string[]
  const shown = groups
    .filter((g) => g.matched > 0)
    .sort((a, b) => order.indexOf(a.kind) - order.indexOf(b.kind))
  const matched = shown.reduce((sum, g) => sum + g.matched, 0)
  const pendingKinds = timedOut ? [...pending, ...failed] : failed
  const state = searchState({
    queryText: input.text,
    hitCount: matched,
    indexState: deps.indexState,
    timedOut,
    pendingKinds,
  })
  return {
    ...base,
    state,
    stateKey: stateKey(state),
    groups: shown,
    shown: shown.reduce((sum, g) => sum + g.hits.length, 0),
    matched,
    truncated: shown.some((g) => g.truncated),
    pendingKinds,
    skippedKinds: skipped,
    inkUnrecognized,
    inkCountLineKey: inkSearched
      ? inkUnrecognized === 0
        ? 'l6.search.ink.allRecognized'
        : 's6b.search.ink.countLine'
      : null,
    actions: state === 'no-match' ? noMatchActions() : [],
  }
}
