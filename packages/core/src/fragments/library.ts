/**
 * FRG-002: the fragment library view. Search, filters, previews, counts and the
 * keyboard walk over the list.
 *
 * Search folds Arabic and Latin the same way the rest of the app matches text
 * (`normalizeArabic`), so a fragment saved with أ is found by typing ا, and a
 * query in the user's own words finds a tag stored folded.
 */
import { normalizeArabic } from '../i18n/arabic-text'
import { FRAGMENT_KINDS, liveFragments, type Fragment, type FragmentKind } from './types'

export interface FragmentFilter {
  query?: string
  /** Only these kinds. Empty or absent means all three. */
  kinds?: FragmentKind[]
  /** Tags to require, folded like stored tags. A fragment must carry all of them. */
  tags?: string[]
  limit?: number
}

export interface FragmentPreview {
  id: string
  kind: FragmentKind
  title: string
  /** One line, whitespace collapsed and cut, for the list row. */
  preview: string
  tags: string[]
  /** The document it came from, for the line under the title. */
  sourceDocId?: string
  updatedAt: string
}

export interface FragmentLibraryView {
  items: FragmentPreview[]
  /** Everything live, before filters. */
  total: number
  /** Matching the filter. */
  matched: number
  counts: Record<FragmentKind | 'all', number>
  /** Key to show when the list is empty; absent when there is something to show. */
  emptyKey?: 'fragments.library.empty' | 'fragments.library.noMatches'
}

export type FragmentMoveKey = 'next' | 'previous' | 'first' | 'last'

export const FRAGMENT_PREVIEW_CHARS = 120

/** One line of text, whitespace collapsed, cut at a word where it can be. */
export function previewOf(fragment: Fragment, chars = FRAGMENT_PREVIEW_CHARS): string {
  const flat = (fragment.text || fragment.description || '').replace(/\s+/g, ' ').trim()
  if (flat.length <= chars) return flat
  const cut = flat.slice(0, chars)
  const space = cut.lastIndexOf(' ')
  return `${(space > chars / 2 ? cut.slice(0, space) : cut).trimEnd()}…`
}

function fold(value: string): string {
  return normalizeArabic(value.trim()).replace(/\s+/g, ' ')
}

/** True when `fragment` matches the query somewhere the user would expect. */
function matchesQuery(fragment: Fragment, needle: string): boolean {
  if (!needle) return true
  const haystacks = [
    fold(fragment.title),
    fold(fragment.text),
    fold(fragment.description ?? ''),
    fold(fragment.tags.join(' ')),
    fold(fragment.source?.docId ?? ''),
  ]
  return haystacks.some((h) => h.includes(needle))
}

export function libraryCounts(fragments: Fragment[]): Record<FragmentKind | 'all', number> {
  const counts = { all: 0, text: 0, image: 0, ink: 0 } as Record<FragmentKind | 'all', number>
  for (const fragment of liveFragments(fragments)) {
    counts.all += 1
    counts[fragment.kind] += 1
  }
  return counts
}

export function searchFragments(
  fragments: Fragment[],
  filter: FragmentFilter = {},
): FragmentLibraryView {
  const live = liveFragments(fragments)
  const counts = libraryCounts(fragments)
  const needle = fold(filter.query ?? '')
  const kinds = filter.kinds && filter.kinds.length > 0 ? new Set(filter.kinds) : null
  const wantedTags = (filter.tags ?? []).map(fold).filter(Boolean)

  const matched = live
    .filter((f) => (kinds ? kinds.has(f.kind) : true))
    .filter((f) => wantedTags.every((tag) => f.tags.some((own) => own.includes(tag))))
    .filter((f) => matchesQuery(f, needle))
    // Most recently saved first, then by id so the order is stable.
    .sort((a, b) =>
      a.updatedAt < b.updatedAt ? 1 : a.updatedAt > b.updatedAt ? -1 : a.id < b.id ? -1 : 1,
    )

  const limit =
    Number.isFinite(filter.limit) && (filter.limit ?? 0) > 0 ? filter.limit! : matched.length
  const items = matched.slice(0, limit).map((f) => {
    const preview: FragmentPreview = {
      id: f.id,
      kind: f.kind,
      title: f.title,
      preview: previewOf(f),
      tags: f.tags,
      updatedAt: f.updatedAt,
    }
    if (f.source?.docId) preview.sourceDocId = f.source.docId
    return preview
  })

  const view: FragmentLibraryView = { items, total: counts.all, matched: matched.length, counts }
  if (items.length === 0) {
    view.emptyKey = counts.all === 0 ? 'fragments.library.empty' : 'fragments.library.noMatches'
  }
  return view
}

/**
 * FRG-002 rule 4: the keyboard walk. Arrows move by one and stop at the ends
 * rather than wrapping, so holding the arrow key does not loop the list.
 */
export function moveSelection(index: number, key: FragmentMoveKey, count: number): number {
  if (count <= 0) return -1
  const from = Number.isFinite(index) ? Math.min(Math.max(index, -1), count - 1) : -1
  switch (key) {
    case 'first':
      return 0
    case 'last':
      return count - 1
    case 'next':
      return Math.min(count - 1, from + 1)
    case 'previous':
      return Math.max(0, from <= 0 ? 0 : from - 1)
  }
}

/** FRG-002 rule 2: the tags present in the library, with how many fragments carry each. */
export function tagCounts(fragments: Fragment[]): { tag: string; count: number }[] {
  const counts = new Map<string, number>()
  for (const fragment of liveFragments(fragments)) {
    for (const tag of fragment.tags) counts.set(tag, (counts.get(tag) ?? 0) + 1)
  }
  return [...counts.entries()]
    .map(([tag, count]) => ({ tag, count }))
    .sort((a, b) => b.count - a.count || (a.tag < b.tag ? -1 : 1))
}

/** Every kind is listed even at zero, so the filter row does not jump about. */
export function kindFilters(
  counts: Record<FragmentKind | 'all', number>,
): { kind: FragmentKind | 'all'; count: number }[] {
  return [
    { kind: 'all' as const, count: counts.all },
    ...FRAGMENT_KINDS.map((kind) => ({ kind, count: counts[kind] })),
  ]
}
