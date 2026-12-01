import type { Page } from '@learning-hub/core/pages/index'
export interface PageTreeRow {
  page: Page
  level: number
  size: number
  index: number
  hasChildren: boolean
}
/** Only expanded descendants enter the visible list; malformed cycles never recurse forever. */
export function visiblePageRows(
  pages: readonly Page[],
  workspaceId: string,
  expanded: ReadonlySet<string>,
  search = '',
): PageTreeRow[] {
  const scoped = pages.filter((p) => p.workspaceId === workspaceId && p.deletedAt === null)
  const byId = new Map(scoped.map((p) => [p.id, p]))
  const children = new Map<string | null, Page[]>()
  for (const page of scoped) {
    const parent = page.parentId && byId.has(page.parentId) ? page.parentId : null
    const list = children.get(parent) ?? []
    list.push(page)
    children.set(parent, list)
  }
  const compare = (a: Page, b: Page) =>
    a.position < b.position ? -1 : a.position > b.position ? 1 : a.id < b.id ? -1 : 1
  for (const list of children.values()) list.sort(compare)
  const term = search.trim().normalize('NFC').toLocaleLowerCase()
  if (term) {
    const found = scoped
      .filter((p) => p.title.normalize('NFC').toLocaleLowerCase().includes(term))
      .sort(compare)
    return found.map((page, index) => ({
      page,
      level: 1,
      size: found.length,
      index: index + 1,
      hasChildren: false,
    }))
  }
  const result: PageTreeRow[] = [],
    seen = new Set<string>()
  function visit(parent: string | null, level: number) {
    if (level > 12) return
    const siblings = children.get(parent) ?? []
    siblings.forEach((page, index) => {
      if (seen.has(page.id)) return
      seen.add(page.id)
      const hasChildren = Boolean(children.get(page.id)?.length)
      result.push({ page, level, index: index + 1, size: siblings.length, hasChildren })
      if (hasChildren && expanded.has(page.id)) visit(page.id, level + 1)
    })
  }
  visit(null, 1)
  return result
}
/** Entries kept per person per workspace (spec 04 PGS-271 rule 2). */
export const RECENT_MAX = 30
/** A page counts as opened after it has been in view this long (PGS-271 rule 1). */
export const RECENT_DWELL_MS = 3000
/** How long a clear-all can be undone (PGS-271 rule 5). */
export const RECENT_UNDO_MS = 10_000
export interface RecentPage {
  id: string
  openedAt: number
}
export function readRecentPages(raw: string | null): RecentPage[] {
  try {
    const data: unknown = JSON.parse(raw ?? '[]')
    if (!Array.isArray(data)) return []
    const seen = new Set<string>()
    return data
      .filter((x): x is RecentPage =>
        Boolean(
          x &&
          typeof x === 'object' &&
          typeof x.id === 'string' &&
          /^[0-9A-HJKMNP-TV-Z]{26}$/.test(x.id) &&
          Number.isSafeInteger(x.openedAt) &&
          x.openedAt >= 0,
        ),
      )
      .sort((a, b) => b.openedAt - a.openedAt)
      .filter((x) => !seen.has(x.id) && Boolean(seen.add(x.id)))
      .slice(0, RECENT_MAX)
  } catch {
    return []
  }
}
export function recordRecentPage(
  existing: readonly RecentPage[],
  id: string,
  openedAt: number,
): RecentPage[] {
  return readRecentPages(JSON.stringify([{ id, openedAt }, ...existing.filter((x) => x.id !== id)]))
}
/** Drop one entry from the list. */
export function removeRecentPage(existing: readonly RecentPage[], id: string): RecentPage[] {
  return existing.filter((x) => x.id !== id)
}
export function pageLink(id: string): string {
  return `/p?pageId=${encodeURIComponent(id)}`
}
