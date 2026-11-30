/**
 * Target resolution order for indexed links (spec KNW-247).
 *
 * Five steps in a fixed order: page id, block id, heading id, alias, then exact
 * title. The kind that matched is recorded so a later change can be explained,
 * a partial title never resolves, and a link typed with an explicit id never
 * falls back to a title match.
 */
import { normalizePageTarget } from '../pages/links'

export type ResolvedKind = 'page-id' | 'block-id' | 'heading-id' | 'alias' | 'title' | 'none'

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
