import { newBlockId } from '../blocks/ids'
import { parseDay } from '../blocks/date'
import { between, rebalancedPositions } from '../blocks/order'
import { clampFooter, footerText } from './footer-line'
import {
  assertPageDestination,
  pageAncestors,
  pageChildren,
  pageDescendants,
  pageInWorkspace,
} from './tree'
import {
  MAX_PAGE_DEPTH,
  PageError,
  type Page,
  type PageChange,
  type PageKind,
  type PageMap,
} from './types'
import { requirePageId, requireTimestamp, validatePage } from './validation'

function result(pages: PageMap, changed: Page[]): PageChange {
  const next = new Map(pages)
  for (const page of changed) {
    validatePage(page)
    next.set(page.id, page)
  }
  return { pages: next, changed }
}
function editable(pages: PageMap, id: string, workspaceId: string): Page {
  const page = pageInWorkspace(pages, id, workspaceId)
  if (
    page.locked ||
    pageAncestors(pages, id, workspaceId).some((p) => p.locked || p.deletedAt !== null)
  )
    throw new PageError('locked', 'Page or an ancestor is locked or unavailable')
  return page
}
function clock(now: number, pages: readonly Page[]): void {
  requireTimestamp(now, 'operation time')
  if (pages.some((p) => now < p.updatedAt))
    throw new PageError('stale_time', 'Operation time precedes stored state')
}
export interface CreatePage {
  id?: string
  workspaceId: string
  parentId?: string | null
  kind?: PageKind
  title?: string
  /** Plain record; must be JSON-like and is copied, never shared with the caller. */
  properties?: Record<string, unknown>
}
/** No note rows or stored bodies are changed by this pure contract. */
export function createPage(pages: PageMap, input: CreatePage, now = Date.now()): PageChange {
  requirePageId(input.workspaceId, 'workspace id')
  const id = input.id ?? newBlockId(now)
  requirePageId(id)
  if (pages.has(id)) throw new PageError('duplicate_id', 'Page id already exists')
  const parentId = input.parentId ?? null
  if (parentId !== null) {
    const parent = editable(pages, parentId, input.workspaceId)
    if (pageAncestors(pages, parent.id, input.workspaceId).length + 2 > MAX_PAGE_DEPTH)
      throw new PageError('depth_limit', 'Page tree depth limit reached')
    clock(now, [parent])
  }
  const siblings = pageChildren(pages, input.workspaceId, parentId)
  const page: Page = {
    id,
    workspaceId: input.workspaceId,
    parentId,
    kind: input.kind ?? 'doc',
    title: input.title ?? '',
    icon: null,
    cover: null,
    properties: structuredClone(input.properties ?? {}),
    position: between(siblings.at(-1)?.position ?? null, null),
    locked: false,
    width: null,
    footer: null,
    headerDate: null,
    createdAt: now,
    updatedAt: now,
    deletedAt: null,
    deletedRootId: null,
  }
  return result(pages, [page])
}
export type PagePatch = Partial<
  Pick<
    Page,
    'title' | 'icon' | 'cover' | 'properties' | 'locked' | 'width' | 'footer' | 'headerDate'
  >
>
export function patchPage(
  pages: PageMap,
  id: string,
  workspaceId: string,
  patch: PagePatch,
  now = Date.now(),
): PageChange {
  const page = pageInWorkspace(pages, id, workspaceId)
  // A locked page can only be unlocked, never edited through an unlock patch.
  const keys = Object.keys(patch)
  if (
    keys.some(
      (k) =>
        ![
          'title',
          'icon',
          'cover',
          'properties',
          'locked',
          'width',
          'footer',
          'headerDate',
        ].includes(k),
    )
  )
    throw new PageError('immutable_field', 'Page identity, kind and ownership are immutable')
  // The footer is kept as one line (cut at the limit, empty means none); a header day must be a real day.
  const clean: PagePatch = { ...patch }
  if ('footer' in clean)
    clean.footer = footerText(clean.footer) === null ? null : clampFooter(clean.footer!)
  if ('headerDate' in clean && clean.headerDate !== null) {
    if (parseDay(clean.headerDate) === null)
      throw new PageError('invalid_date', 'A header date must be a real day written YYYY-MM-DD')
  }
  const unlockOnly = keys.length === 1 && patch.locked === false
  if (!unlockOnly) editable(pages, id, workspaceId)
  else if (pageAncestors(pages, id, workspaceId).some((p) => p.locked || p.deletedAt !== null))
    throw new PageError('locked', 'A locked ancestor prevents unlocking')
  clock(now, [page])
  return result(pages, [{ ...page, ...structuredClone(clean), updatedAt: now }])
}
export function movePage(
  pages: PageMap,
  id: string,
  workspaceId: string,
  parentId: string | null,
  index = Number.MAX_SAFE_INTEGER,
  now = Date.now(),
): PageChange {
  const page = editable(pages, id, workspaceId)
  assertPageDestination(pages, id, workspaceId, parentId)
  if (parentId !== null) editable(pages, parentId, workspaceId)
  if (!Number.isSafeInteger(index) || index < 0)
    throw new PageError('invalid_index', 'Position index must be a nonnegative integer')
  const siblings = pageChildren(pages, workspaceId, parentId).filter((p) => p.id !== id)
  const at = Math.min(index, siblings.length)
  const ordered = [...siblings.slice(0, at), page, ...siblings.slice(at)]
  clock(now, ordered)
  // Rebalance the destination atomically. This also handles merge-tied positions.
  const positions = rebalancedPositions(ordered.length)
  return result(
    pages,
    ordered.map((p, i) => ({ ...p, parentId, position: positions[i], updatedAt: now })),
  )
}
export function trashPage(
  pages: PageMap,
  id: string,
  workspaceId: string,
  now = Date.now(),
  operationId = newBlockId(now),
): PageChange {
  editable(pages, id, workspaceId)
  requirePageId(operationId, 'deletion operation id')
  if ([...pages.values()].some((p) => p.deletedRootId === operationId))
    throw new PageError('duplicate_operation', 'Deletion operation id already exists')
  const subtree = [
    pageInWorkspace(pages, id, workspaceId),
    ...pageDescendants(pages, id, workspaceId),
  ].filter((p) => p.deletedAt === null)
  if (subtree.some((p) => p.locked))
    throw new PageError('locked', 'A locked descendant prevents deleting the subtree')
  clock(now, subtree)
  return result(
    pages,
    subtree.map((p) => ({ ...p, deletedAt: now, deletedRootId: operationId, updatedAt: now })),
  )
}
export interface RestoreChange extends PageChange {
  missingParentId: string | null
}
export function restorePage(
  pages: PageMap,
  id: string,
  workspaceId: string,
  now = Date.now(),
): RestoreChange {
  const page = pageInWorkspace(pages, id, workspaceId, true)
  if (page.deletedAt === null) return { pages: new Map(pages), changed: [], missingParentId: null }
  const descendants = pageDescendants(pages, id, workspaceId)
  // Restoring a child cannot restore its deleted ancestors implicitly.
  const group = [page, ...descendants].filter((p) => p.deletedRootId === page.deletedRootId)
  clock(now, group)
  const parent = page.parentId === null ? null : pages.get(page.parentId)
  const missingParentId =
    page.parentId !== null &&
    (!parent || parent.workspaceId !== workspaceId || parent.deletedAt !== null)
      ? page.parentId
      : null
  if (parent?.locked && missingParentId === null)
    throw new PageError('locked', 'The original parent is locked')
  const rootPosition =
    missingParentId === null
      ? page.position
      : between(pageChildren(pages, workspaceId, null).at(-1)?.position ?? null, null)
  const changed = group.map((p) => ({
    ...p,
    parentId: p.id === id && missingParentId !== null ? null : p.parentId,
    position: p.id === id ? rootPosition : p.position,
    deletedAt: null,
    deletedRootId: null,
    updatedAt: now,
  }))
  const restored = result(pages, changed)
  for (const p of changed) {
    const ancestors = pageAncestors(restored.pages, p.id, workspaceId)
    if (ancestors.some((a) => a.deletedAt !== null) || ancestors.length + 1 > MAX_PAGE_DEPTH)
      throw new PageError('invalid_restore', 'Restore would create an invalid live subtree')
  }
  return { ...restored, missingParentId }
}
