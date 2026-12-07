/**
 * The page trash (PGS-004): what a Trash view lists, what a link to a trashed page says, and which
 * deletions the 30-day purge would take.
 *
 * A deletion is one operation: `trashPage` stamps the page and every live descendant with the same
 * `deletedRootId`. The trash lists one row per operation, headed by the page that was deleted, not
 * one row per page, so deleting a ten-page subtree is one row. Nothing here deletes; the purge is
 * planned, not run.
 */

import { daysLeft, isExpired, TRASH_RETENTION_DAYS } from '../trash/retention'
import { confirmEmpty } from '../history-rules/trash'
import type { Page, PageMap } from './types'

export type EmptyPageTrashCheck =
  | { ok: true; count: number }
  | { ok: false; reason: 'nothing-to-empty' | 'count-mismatch'; count: number }

/**
 * Empty trash asks the user to type how many deletions it will remove (the rule `confirmEmpty`
 * already holds for every other deletable type). PGS-004 rule 3 words it as the typed word
 * `delete`; the code's stricter typed count is followed so the two surfaces behave the same.
 */
export function checkEmptyPageTrash(
  entries: readonly PageTrashEntry[],
  typed: string,
): EmptyPageTrashCheck {
  const count = entries.length
  if (count === 0) return { ok: false, reason: 'nothing-to-empty', count }
  return confirmEmpty(typed, count)
    ? { ok: true, count }
    : { ok: false, reason: 'count-mismatch', count }
}

export { TRASH_RETENTION_DAYS as PAGE_TRASH_RETENTION_DAYS }

export interface PageTrashEntry {
  /** The page that was deleted: the head of its operation. */
  rootId: string
  /** The deletion operation shared by the root and the descendants deleted with it. */
  operationId: string
  title: string
  kind: Page['kind']
  deletedAt: number
  /** Pages deleted in the same operation, the root included. */
  pageCount: number
  /** Whole days left, rounded up; 0 once past the window or when the stamp is corrupt. */
  daysLeft: number
  expired: boolean
  /**
   * Where a restore would land. `original` when the parent is live, `top-level` when the root had
   * no parent, `parent-missing` when it is gone or itself in trash (the restore then lands at the
   * top level and says which parent is missing).
   */
  restoreTo: 'original' | 'top-level' | 'parent-missing'
  missingParentId: string | null
}

const iso = (ms: number): string => new Date(ms).toISOString()
const stamp = (page: Page): string | null =>
  page.deletedAt === null || !Number.isFinite(page.deletedAt) ? null : iso(page.deletedAt)

function entryFor(pages: PageMap, root: Page, group: Page[], nowMs: number): PageTrashEntry {
  const deletedAt = root.deletedAt as number
  const at = stamp(root)
  const parent = root.parentId === null ? null : pages.get(root.parentId)
  const parentGone =
    root.parentId !== null &&
    (!parent || parent.workspaceId !== root.workspaceId || parent.deletedAt !== null)
  return {
    rootId: root.id,
    operationId: root.deletedRootId as string,
    title: root.title,
    kind: root.kind,
    deletedAt,
    pageCount: group.length,
    daysLeft: daysLeft(at, iso(nowMs)),
    expired: isExpired(at, iso(nowMs)),
    restoreTo: root.parentId === null ? 'top-level' : parentGone ? 'parent-missing' : 'original',
    missingParentId: parentGone ? root.parentId : null,
  }
}

/**
 * One entry per deletion operation in the workspace, newest first. A page restored or deleted
 * again later leaves its old operation behind only if it still carries that id, so a descendant
 * deleted earlier stays its own entry. `query` filters on the root title, case and Unicode
 * normalisation insensitive. A corrupt stamp sorts last and counts as expired.
 */
export function listPageTrash(
  pages: PageMap,
  workspaceId: string,
  nowMs: number,
  query = '',
): PageTrashEntry[] {
  const byOperation = new Map<string, Page[]>()
  for (const p of pages.values()) {
    if (p.workspaceId !== workspaceId || p.deletedAt === null || p.deletedRootId === null) continue
    const group = byOperation.get(p.deletedRootId)
    if (group) group.push(p)
    else byOperation.set(p.deletedRootId, [p])
  }
  const term = query.trim().normalize('NFC').toLocaleLowerCase()
  const entries: PageTrashEntry[] = []
  for (const group of byOperation.values()) {
    const inGroup = new Set(group.map((p) => p.id))
    // The root is the member whose parent was not deleted in the same operation.
    const root =
      group.find((p) => p.parentId === null || !inGroup.has(p.parentId)) ??
      [...group].sort((a, b) => a.createdAt - b.createdAt)[0]
    if (term && !root.title.normalize('NFC').toLocaleLowerCase().includes(term)) continue
    entries.push(entryFor(pages, root, group, nowMs))
  }
  return entries.sort((a, b) => {
    const aBad = !Number.isFinite(a.deletedAt)
    const bBad = !Number.isFinite(b.deletedAt)
    if (aBad !== bBad) return aBad ? 1 : -1
    return (bBad ? 0 : b.deletedAt - a.deletedAt) || a.rootId.localeCompare(b.rootId)
  })
}

/**
 * PGS-004 rule 7: an admin sees every entry in the trash, a member sees the ones they deleted.
 *
 * `deletedBy` maps a deletion's root page id to the actor the page audit log recorded for its trash
 * row. An entry with no recorded actor stays visible to everyone: it names nobody else, so hiding it
 * would take a deletion away from the only person who could have made it, and every deletion made
 * before the log row existed would vanish from a member's trash.
 */
export function pageTrashVisibleTo(
  entries: readonly PageTrashEntry[],
  who: { actorId: string; isAdmin: boolean },
  deletedBy: ReadonlyMap<string, string | null> = new Map(),
): PageTrashEntry[] {
  if (who.isAdmin) return [...entries]
  return entries.filter((entry) => {
    const by = deletedBy.get(entry.rootId) ?? null
    return by === null || by === who.actorId
  })
}

/** The deletions the daily purge would take: past the window, or with a corrupt stamp. */
export function expiredPageTrash(entries: readonly PageTrashEntry[]): PageTrashEntry[] {
  return entries.filter((e) => e.expired)
}

export interface TrashedPageNotice {
  pageId: string
  title: string
  deletedAt: number
  /**
   * Whole days left before the purge, or null when the deletion has no trash row to read the
   * window from. Null is not zero: zero says the window has run out, and nobody has said that.
   */
  daysLeft: number | null
  /**
   * Whether the purge would take this page, or null when there is no trash row for the deletion.
   * A page is never reported expired on missing data: `expired` is the state that stops a restore,
   * so guessing it is guessing against the reader.
   */
  expired: boolean | null
  /** The root to restore: a page deleted with a parent is restored by restoring that head. */
  restoreRootId: string
}

/**
 * What a link to a trashed page resolves to (rule 4): a notice with the way back, not a broken
 * link. Null when the page is live or not in the workspace, so the caller's own not-found stands.
 *
 * A deleted page can carry no deletion operation id, and `listPageTrash` skips those, so the
 * window cannot be read: `daysLeft` and `expired` are null and the notice says it cannot tell.
 * The write paths always stamp an id (the schema's two columns are nullable and unpaired, so a row
 * written elsewhere need not), and a page whose operation row is gone lands here too.
 */
export function trashedPageNotice(
  pages: PageMap,
  pageId: string,
  workspaceId: string,
  nowMs: number,
): TrashedPageNotice | null {
  const page = pages.get(pageId)
  if (!page || page.workspaceId !== workspaceId || page.deletedAt === null) return null
  const entry =
    page.deletedRootId === null
      ? null
      : listPageTrash(pages, workspaceId, nowMs).find((e) => e.operationId === page.deletedRootId)
  return {
    pageId: page.id,
    title: page.title,
    deletedAt: page.deletedAt,
    daysLeft: entry ? entry.daysLeft : null,
    expired: entry ? entry.expired : null,
    restoreRootId: entry?.rootId ?? page.id,
  }
}
