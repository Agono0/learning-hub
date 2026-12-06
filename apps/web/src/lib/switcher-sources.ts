/**
 * Turn API rows into quick-switcher items (pure, no fetching).
 *
 * Pages come from `/api/pages` (workspace scoped, tree by `parentId`), legacy
 * notes from `/api/notes`. Ids are namespaced (`page:<ulid>`, `note:<n>`) so
 * both kinds live in one list and recents survive across kinds.
 */
import { type SwitcherItem } from '@learning-hub/core/commands/switcher'
import { DAILY_PROPERTY } from '@learning-hub/core/pages/index'
import { pageLink } from './page-navigation'

/** The subset of a page row the switcher reads. */
export interface PageRowLike {
  id: string
  parentId: string | null
  title: string
  icon?: string | null
  properties?: Record<string, unknown>
  updatedAt: number
  deletedAt?: number | null
}

/** The subset of a legacy note row the switcher reads. */
export interface NoteRowLike {
  id: number
  title: string
  updatedAt: string
}

/** Longest ancestor chain shown; deeper trees are cut with the nearest parents kept. */
const MAX_PATH = 4

/** Alias strings from a page's `properties.aliases` (array or comma separated text). */
export function aliasesOf(properties: Record<string, unknown> | undefined): string[] {
  const raw = properties?.aliases
  const list = Array.isArray(raw) ? raw : typeof raw === 'string' ? raw.split(',') : []
  return list
    .filter((x): x is string => typeof x === 'string')
    .map((x) => x.trim())
    .filter((x) => x.length > 0)
}

/** Build items for pages. Trashed pages are skipped; cycles in `parentId` cannot loop. */
export function pagesToItems(pages: readonly PageRowLike[]): SwitcherItem[] {
  const byId = new Map(pages.map((p) => [p.id, p]))
  const out: SwitcherItem[] = []
  for (const p of pages) {
    if (p.deletedAt) continue
    const path: string[] = []
    const seen = new Set<string>([p.id])
    let cur = p.parentId ? byId.get(p.parentId) : undefined
    while (cur && !seen.has(cur.id) && path.length < MAX_PATH) {
      seen.add(cur.id)
      path.unshift(cur.title.trim() || '…')
      cur = cur.parentId ? byId.get(cur.parentId) : undefined
    }
    const daily = typeof p.properties?.[DAILY_PROPERTY] === 'string'
    out.push({
      id: `page:${p.id}`,
      kind: daily ? 'daily' : 'page',
      title: p.title.trim(),
      aliases: aliasesOf(p.properties),
      path,
      updatedAt: p.updatedAt,
    })
  }
  return out
}

/** Build items for legacy notes. */
export function notesToItems(notes: readonly NoteRowLike[]): SwitcherItem[] {
  return notes.map((n) => ({
    id: `note:${n.id}`,
    kind: 'note' as const,
    title: n.title.trim(),
    updatedAt: Date.parse(n.updatedAt) || 0,
  }))
}

/** Where an item opens. Legacy notes use `?noteId=` for the notes page to pick up. */
export function hrefForItem(item: Pick<SwitcherItem, 'id'>): string {
  if (item.id.startsWith('page:')) return pageLink(item.id.slice('page:'.length))
  if (item.id.startsWith('note:')) return `/notes?noteId=${encodeURIComponent(item.id.slice(5))}`
  return '/p'
}

/** Merge page and note items, dropping duplicate ids. */
export function mergeItems(...lists: readonly SwitcherItem[][]): SwitcherItem[] {
  const seen = new Set<string>()
  const out: SwitcherItem[] = []
  for (const list of lists)
    for (const item of list) {
      if (seen.has(item.id)) continue
      seen.add(item.id)
      out.push(item)
    }
  return out
}
