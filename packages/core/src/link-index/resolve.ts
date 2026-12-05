/**
 * Target resolution order for indexed links (spec KNW-247).
 *
 * Five steps in a fixed order: page id, block id, heading id, alias, then exact
 * title. The kind that matched is recorded so a later change can be explained,
 * a partial title never resolves, and a link typed with an explicit id never
 * falls back to a title match.
 */
import { normalizePageTarget } from '../pages/links'

export type ResolvedKind =
  | 'page-id'
  | 'block-id'
  | 'heading-id'
  | 'alias'
  | 'title'
  | 'none'
  /** A card embed block names its card by id (KNW-320), so nothing has to be guessed. */
  | 'card-id'

/** Everything resolution may match against, built once per read. */
export interface TargetIndex {
  pageIds: ReadonlySet<string>
  /** Block id to the page it lives on. Block ids are global, not per page. */
  blockIds: ReadonlyMap<string, string>
  headingIds: ReadonlyMap<string, string>
  /** Normalized alias to page id. */
  aliases: ReadonlyMap<string, string>
  /** Normalized title to page ids; more than one is an ambiguity, never a guess. */
  titles: ReadonlyMap<string, readonly string[]>
}

export interface Resolution {
  status: 'resolved' | 'ambiguous' | 'unresolved'
  kind: ResolvedKind
  pageId: string | null
  /** Alias text that matched, so removing it later can be explained. */
  alias: string | null
  /** Both pages offered for an ambiguous title. */
  candidates: string[]
}

const UNRESOLVED: Resolution = {
  status: 'unresolved',
  kind: 'none',
  pageId: null,
  alias: null,
  candidates: [],
}

export interface TargetInput {
  raw: string
  /** True for `[[id:...]]`, which must never fall back to a title. */
  explicitId?: boolean
}

/** Resolve one typed target through the fixed five step order. */
export function resolveTarget(index: TargetIndex, target: TargetInput): Resolution {
  const raw = target.raw.trim()
  if (!raw) return UNRESOLVED

  if (index.pageIds.has(raw)) {
    return { status: 'resolved', kind: 'page-id', pageId: raw, alias: null, candidates: [] }
  }
  const blockPage = index.blockIds.get(raw)
  if (blockPage) {
    return { status: 'resolved', kind: 'block-id', pageId: blockPage, alias: null, candidates: [] }
  }
  if (target.explicitId) return UNRESOLVED

  const headingPage = index.headingIds.get(raw)
  if (headingPage) {
    return {
      status: 'resolved',
      kind: 'heading-id',
      pageId: headingPage,
      alias: null,
      candidates: [],
    }
  }

  const normalized = normalizePageTarget(raw)
  if (!normalized) return UNRESOLVED

  const aliasPage = index.aliases.get(normalized)
  if (aliasPage) {
    return { status: 'resolved', kind: 'alias', pageId: aliasPage, alias: raw, candidates: [] }
  }

  const titlePages = index.titles.get(normalized) ?? []
  if (titlePages.length === 1) {
    return {
      status: 'resolved',
      kind: 'title',
      pageId: titlePages[0]!,
      alias: null,
      candidates: [],
    }
  }
  if (titlePages.length > 1) {
    return {
      status: 'ambiguous',
      kind: 'title',
      pageId: null,
      alias: null,
      candidates: [...titlePages],
    }
  }
  return UNRESOLVED
}

/** The stored resolution: resolved page id and kind, kept apart from the typed target. */
export interface ResolvedTarget {
  resolvedPageId: string | null
  resolvedKind: ResolvedKind
  alias: string | null
}

export function resolvedTarget(resolution: Resolution): ResolvedTarget {
  return {
    resolvedPageId: resolution.pageId,
    resolvedKind: resolution.kind,
    alias: resolution.alias,
  }
}

/** Both pages offered for an ambiguous link, empty for every other state. */
export function ambiguityOptions(resolution: Resolution): string[] {
  return resolution.status === 'ambiguous' ? resolution.candidates : []
}

/** Repair wording when an alias was removed and the link no longer resolves. */
export function aliasRemovedReport(alias: string): { key: string; params: { alias: string } } {
  return { key: 'index.resolve.alias-removed', params: { alias } }
}

/** One row as the index stored it, as far as a repair report needs it. */
export interface RepairRow {
  id: string
  resolvedKind: ResolvedKind | null
  typedTarget: string | null
}

export interface RepairLine {
  key: string
  params: Record<string, string>
}

/**
 * What a rebuild changed for the worse: a link that resolved by alias before and does not resolve
 * now means that alias was removed, so the report names it. A link that was already unresolved is
 * not news and is left out.
 */
export function repairReport(
  previous: readonly RepairRow[],
  current: readonly RepairRow[],
): RepairLine[] {
  const now = new Map(current.map((row) => [row.id, row]))
  const lines: RepairLine[] = []
  for (const before of previous) {
    if (before.resolvedKind !== 'alias') continue
    const after = now.get(before.id)
    if (after && after.resolvedKind !== null) continue
    lines.push(aliasRemovedReport(before.typedTarget ?? ''))
  }
  return lines
}

/** How many rows resolved by each step, for the diagnostics panel. */
export function resolutionCounts(rows: readonly RepairRow[]): Record<ResolvedKind, number> {
  const counts: Record<ResolvedKind, number> = {
    'page-id': 0,
    'block-id': 0,
    'heading-id': 0,
    alias: 0,
    title: 0,
    none: 0,
    'card-id': 0,
  }
  for (const row of rows) counts[row.resolvedKind ?? 'none'] += 1
  return counts
}

export interface TargetSource {
  pages: readonly { id: string; title: string; aliases?: readonly string[] }[]
  blocks?: readonly { id: string; pageId: string }[]
  headings?: readonly { id: string; pageId: string }[]
}

/** Build the lookup tables one read resolves against. */
export function buildTargetIndex(source: TargetSource): TargetIndex {
  const pageIds = new Set<string>()
  const aliases = new Map<string, string>()
  const titles = new Map<string, string[]>()
  for (const page of source.pages) {
    pageIds.add(page.id)
    const normalizedTitle = normalizePageTarget(page.title)
    if (normalizedTitle) {
      const existing = titles.get(normalizedTitle) ?? []
      titles.set(normalizedTitle, [...existing, page.id])
    }
    for (const alias of page.aliases ?? []) {
      const normalizedAlias = normalizePageTarget(alias)
      if (normalizedAlias) aliases.set(normalizedAlias, page.id)
    }
  }
  return {
    pageIds,
    blockIds: new Map((source.blocks ?? []).map((block) => [block.id, block.pageId])),
    headingIds: new Map((source.headings ?? []).map((heading) => [heading.id, heading.pageId])),
    aliases,
    titles,
  }
}
