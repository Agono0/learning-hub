import { sortSiblings } from '../blocks/order'
import { MAX_PAGE_DEPTH, PageError, type Page, type PageMap } from './types'

/** Scope is mandatory, including when two workspaces contain similar titles. */
export function pageInWorkspace(
  pages: PageMap,
  id: string,
  workspaceId: string,
  includeDeleted = false,
): Page {
  const page = pages.get(id)
  if (!page || page.workspaceId !== workspaceId || (!includeDeleted && page.deletedAt !== null))
    throw new PageError('not_found', 'Page is unavailable in this workspace')
  return page
}
export function pageChildren(
  pages: PageMap,
  workspaceId: string,
  parentId: string | null,
  includeDeleted = false,
): Page[] {
  return sortSiblings(
    [...pages.values()].filter(
      (p) =>
        p.workspaceId === workspaceId &&
        p.parentId === parentId &&
        (includeDeleted || p.deletedAt === null),
    ),
  )
}
/** Iterative walks stay bounded even when imported data contains a cycle. */
export function pageAncestors(pages: PageMap, id: string, workspaceId: string): Page[] {
  const seen = new Set<string>([id])
  const ancestors: Page[] = []
  let current = pageInWorkspace(pages, id, workspaceId, true)
  while (current.parentId !== null) {
    if (seen.has(current.parentId)) throw new PageError('cycle', 'Page tree contains a cycle')
    seen.add(current.parentId)
    current = pageInWorkspace(pages, current.parentId, workspaceId, true)
    ancestors.push(current)
  }
  return ancestors
}
export function pageDescendants(pages: PageMap, id: string, workspaceId: string): Page[] {
  pageInWorkspace(pages, id, workspaceId, true)
  const children = new Map<string, Page[]>()
  for (const page of pages.values()) {
    if (page.workspaceId !== workspaceId || page.parentId === null) continue
    const siblings = children.get(page.parentId) ?? []
    siblings.push(page)
    children.set(page.parentId, siblings)
  }
  const seen = new Set<string>([id]),
    result: Page[] = [],
    pending = [...(children.get(id) ?? [])]
  while (pending.length) {
    const page = pending.pop()!
    if (seen.has(page.id)) throw new PageError('cycle', 'Page tree contains a cycle')
    seen.add(page.id)
    result.push(page)
    pending.push(...(children.get(page.id) ?? []))
  }
  return result
}
export function assertPageDestination(
  pages: PageMap,
  id: string,
  workspaceId: string,
  parentId: string | null,
): void {
  const descendants = pageDescendants(pages, id, workspaceId)
  if (parentId === id || descendants.some((p) => p.id === parentId))
    throw new PageError('cycle', 'A page cannot move into its own subtree')
  const parent = parentId === null ? null : pageInWorkspace(pages, parentId, workspaceId)
  if (parent?.locked) throw new PageError('locked', 'The destination page is locked')
  const parentDepth = parent === null ? 0 : pageAncestors(pages, parent.id, workspaceId).length + 1
  const oldDepth = pageAncestors(pages, id, workspaceId).length
  const height = descendants.reduce(
    (max, page) => Math.max(max, pageAncestors(pages, page.id, workspaceId).length - oldDepth),
    0,
  )
  if (parentDepth + height + 1 > MAX_PAGE_DEPTH)
    throw new PageError('depth_limit', `Pages may nest at most ${MAX_PAGE_DEPTH} levels`)
}
