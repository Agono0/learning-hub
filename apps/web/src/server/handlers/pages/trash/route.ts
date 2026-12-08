/**
 * The page trash (spec 04 PGS-004).
 *
 * GET /api/pages/trash?workspaceId=&q=         one entry per deletion, newest first, with the days left
 * GET /api/pages/trash?workspaceId=&pageId=    what a link to that trashed page says (rule 4), 404 if live
 *
 * DELETE /api/pages/trash?workspaceId=&operationId=   delete one deletion for good
 * POST   /api/pages/trash?workspaceId=  { confirm }    empty trash; `confirm` is the typed entry count
 *
 * Restore is `POST /api/pages/[id]/restore`. A caller sees only the deletions whose head page they
 * could read while it was live, and removes only those they could delete. PGS-004 rule 7 narrows
 * that again: an admin sees every deletion, a member sees the ones they made, read from the page
 * audit log's `trash` row for the root. The filter runs on the list and on both removal paths, so a
 * member cannot remove by id a deletion the list would not show them. Listing first drops what
 * is past 30 days (the purge runs on every list, like the reading trash), so an expired page is
 * never shown. PGS-004 rule 3 says to type the word `delete`; the count is typed instead, matching
 * `confirmEmpty` for every other deletable type.
 */
import { z } from 'zod'
import {
  listStoredPageTrash,
  purgeExpiredStoredPageTrash,
  purgeStoredPageOperations,
  storedTrashedPageNotice,
} from '@learning-hub/db/repos/pages'
import { pageWorkspaceRole } from '@learning-hub/db/repos/page-access'
import { trashedByForPages } from '@learning-hub/db/repos/page-audit'
import { checkEmptyPageTrash, pageTrashVisibleTo } from '@learning-hub/core/pages/trash'
import { ApiError, readJson, readQuery, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { pageScope, requirePageAccess } from '../route'

export const access = {
  public: false,
  scope: 'workspace-member',
  capabilities: ['content.delete', 'content.read'],
} as const

const query = z
  .object({
    workspaceId: z.string().optional(),
    q: z.string().max(4096).optional(),
    pageId: z.string().min(1).max(64).optional(),
  })
  .strict()

export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { allowMember: true })
  const workspaceId = pageScope(req, 'content.read')
  const { q, pageId } = readQuery(req, query)
  const canRead = (id: string): boolean => {
    try {
      requirePageAccess(principal, workspaceId, id, 'content.read', 'read')
      return true
    } catch {
      return false
    }
  }
  if (pageId !== undefined) {
    const notice = storedTrashedPageNotice(pageId, workspaceId)
    if (!notice || !canRead(pageId))
      throw new ApiError(404, 'Page is unavailable in this workspace')
    return Response.json({ notice })
  }
  purgeExpiredStoredPageTrash(workspaceId)
  const readable = listStoredPageTrash(workspaceId, Date.now(), q ?? '').filter((e) =>
    canRead(e.rootId),
  )
  const { who, deletedBy } = audienceOf(principal, workspaceId, readable)
  const entries = pageTrashVisibleTo(readable, who, deletedBy).map((e) => ({
    ...e,
    deletedBy: deletedBy.get(e.rootId) ?? null,
  }))
  return Response.json({ entries })
})

function canDelete(
  principal: ReturnType<typeof requirePrincipal>,
  workspaceId: string,
  id: string,
) {
  try {
    requirePageAccess(principal, workspaceId, id, 'content.delete', 'write')
    return true
  } catch {
    return false
  }
}

/**
 * Rule 7's audience, and the audit log's answer for the roots in hand. The log row is written by
 * every path that trashes a page, so a deletion with no row is one made before that row existed: it
 * is unattributed, and `pageTrashVisibleTo` keeps it visible rather than hiding it from its author.
 */
function audienceOf(
  principal: ReturnType<typeof requirePrincipal>,
  workspaceId: string,
  entries: readonly { rootId: string }[],
) {
  const role = pageWorkspaceRole({ workspaceId, principalId: principal.actorId })
  const deletedBy = trashedByForPages(
    workspaceId,
    entries.map((e) => e.rootId),
  )
  return {
    who: { actorId: principal.actorId, isAdmin: role === 'owner' || role === 'admin' },
    deletedBy,
  }
}

const deleteQuery = z
  .object({ workspaceId: z.string().optional(), operationId: z.string().min(1).max(64) })
  .strict()

export const DELETE = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { allowMember: true })
  const workspaceId = pageScope(req, 'content.delete')
  const { operationId } = readQuery(req, deleteQuery)
  const entry = listStoredPageTrash(workspaceId).find((e) => e.operationId === operationId)
  if (!entry || !canDelete(principal, workspaceId, entry.rootId))
    throw new ApiError(404, 'Page is unavailable in this workspace')
  const { who, deletedBy } = audienceOf(principal, workspaceId, [entry])
  if (pageTrashVisibleTo([entry], who, deletedBy).length === 0)
    throw new ApiError(404, 'Page is unavailable in this workspace')
  const removed = purgeStoredPageOperations(workspaceId, [operationId])
  return Response.json({ ok: true, removed: removed.length })
})

const emptyBody = z.object({ confirm: z.string().max(32) }).strict()

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { allowMember: true })
  const workspaceId = pageScope(req, 'content.delete')
  const { confirm } = await readJson(req, emptyBody)
  const removable = listStoredPageTrash(workspaceId).filter((e) =>
    canDelete(principal, workspaceId, e.rootId),
  )
  const { who, deletedBy } = audienceOf(principal, workspaceId, removable)
  const entries = pageTrashVisibleTo(removable, who, deletedBy)
  const check = checkEmptyPageTrash(entries, confirm)
  if (!check.ok) return Response.json({ error: check.reason, count: check.count }, { status: 409 })
  const removed = purgeStoredPageOperations(
    workspaceId,
    entries.map((e) => e.operationId),
  )
  return Response.json({ ok: true, entries: check.count, removed: removed.length })
})
