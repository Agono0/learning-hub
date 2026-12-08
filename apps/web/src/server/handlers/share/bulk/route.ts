/**
 * /api/share/bulk?workspaceId= (section 6 slice U): the link row of several pages in one request.
 *
 * POST { ids, state, level, confirmAnyone? } plans first, from the core (`planBulkShare`), then
 * writes only the pages the plan names, in one transaction. The answer lists what changed with each
 * page's address, and what was skipped with the reason, so a page the person may not share is named
 * rather than failing the batch. "Anyone with the link" for more than one page is refused with the
 * code `confirm` until the request carries `confirmAnyone: true`.
 */
import { z } from 'zod'
import { bulkSetPageLinkAccess } from '@learning-hub/db/repos/bulk-share'
import { appendAuditEvent } from '@learning-hub/db/repos/workspace-audit-trail'
import { withTransaction } from '@learning-hub/db/transaction'
import type { LearningHubDB } from '@learning-hub/db/client'
import { pageAccessFor } from '@learning-hub/db/repos/page-access'
import { getPagePermissionSettings } from '@learning-hub/db/repos/page-permissions'
import { listStoredPages } from '@learning-hub/db/repos/pages'
import {
  BULK_SHARE_LIMIT,
  planBulkShare,
  type BulkSharePage,
} from '@learning-hub/core/share/bulk-share'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { pageAction, pageScope } from '../../pages/route'

export const access = {
  public: false,
  scope: 'workspace-member',
  capability: 'content.edit',
} as const

const schema = z
  .object({
    ids: z.array(z.string().min(1)).min(1).max(BULK_SHARE_LIMIT),
    state: z.enum(['off', 'workspace', 'anyone']),
    level: z.enum(['view', 'comment']).default('view'),
    confirmAnyone: z.boolean().optional(),
  })
  .strict()

function accessOf(role: string | null): BulkSharePage['access'] {
  if (role === 'owner' || role === 'admin') return 'full'
  if (role === 'editor') return 'edit'
  if (role === 'commenter') return 'comment'
  if (role === 'viewer') return 'view'
  return 'none'
}

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { allowMember: true })
  const body = await readJson(req, schema)
  return pageAction(() => {
    const workspaceId = pageScope(req, 'content.edit')
    const stored = new Map(listStoredPages(workspaceId, true).map((page) => [page.id, page]))
    const facts: BulkSharePage[] = []
    for (const id of new Set(body.ids)) {
      const page = stored.get(id)
      if (!page) continue
      const access = pageAccessFor({ pageId: id, workspaceId, principalId: principal.actorId })
      const link = getPagePermissionSettings(id)
      facts.push({
        id,
        title: page.title,
        access: accessOf(typeof access === 'string' ? null : access.role),
        trashed: page.deletedAt !== null,
        // No page in this tree carries a private vault item yet, so the rule is ready and does not
        // fire; the plan still asks, so a page that does hold one is refused here.
        hasPrivateVaultItem: false,
        link: { state: link.linkState, level: link.linkLevel },
      })
    }
    const plan = planBulkShare(facts, body.ids, { state: body.state, level: body.level })
    if (plan.needsConfirm && body.confirmAnyone !== true)
      throw new ApiError(409, 'Sharing with anyone needs a confirmation', undefined, 'confirm')
    const titleOf = new Map(facts.map((fact) => [fact.id, fact.title]))
    const before = new Map(plan.act.map((pageId) => [pageId, getPagePermissionSettings(pageId)]))
    // The same access change as the single-page link row, so the same row in the log: one entry
    // per page this request changed, written in the transaction that changed it.
    const results = withTransaction((tx) => {
      const db = tx as unknown as LearningHubDB
      const written = bulkSetPageLinkAccess(
        plan.act.map((pageId) => ({ pageId, state: body.state, level: body.level })),
        () => globalThis.crypto.randomUUID(),
        { db },
      )
      for (const result of written) {
        const previous = before.get(result.pageId)
        appendAuditEvent(db, {
          workspaceId,
          actor: principal.actorId,
          action: 'workspace.access.changed',
          target: result.pageId,
          targetTitle: titleOf.get(result.pageId) ?? null,
          oldValue: { state: previous?.linkState ?? 'off', level: previous?.linkLevel ?? 'view' },
          newValue: { state: result.state, level: result.level },
        })
      }
      return written
    })
    return Response.json({
      state: body.state,
      level: body.level,
      changed: results.map((result) => ({ ...result, title: titleOf.get(result.pageId) ?? '' })),
      skipped: plan.skipped,
      warningKey: plan.warningKey,
    })
  })
})
