/**
 * POST /api/pages/[id]/link-access/revoke?workspaceId= — revoke the link by giving it a new
 * address, so the old URL stops opening the page (PGS-322). The state and level stay.
 */
import { getPagePermissionSettings, rotatePageLink } from '@learning-hub/db/repos/page-permissions'
import { appendAuditEvent } from '@learning-hub/db/repos/workspace-audit-trail'
import { withTransaction } from '@learning-hub/db/transaction'
import type { LearningHubDB } from '@learning-hub/db/client'
import { withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import {
  conflict,
  pageAction,
  pageScope,
  routeId,
  scopedPage,
  type IdContext,
} from '../../../_collab'

export const access = {
  public: false,
  scope: 'workspace-member',
  capability: 'sharing.invite',
} as const

export const POST = withRoute(async (req: Request, ctx: IdContext) => {
  const pageId = await routeId(ctx)
  const workspaceId = pageScope(req, 'sharing.invite')
  return pageAction(() => {
    const stored = scopedPage(pageId, workspaceId)
    const settings = getPagePermissionSettings(pageId)
    if (settings.linkState === 'off') conflict('share.link.state-unavailable')
    // Revoking takes the old address out of service, so the log records which one stopped
    // working and which one replaced it, in the same transaction as the new address.
    const saved = withTransaction((tx) => {
      const db = tx as unknown as LearningHubDB
      const written = rotatePageLink(
        { pageId, address: globalThis.crypto.randomUUID() },
        { db },
      )
      appendAuditEvent(db, {
        workspaceId,
        actor: requirePrincipal(req, { allowMember: true }).actorId,
        action: 'link.revoked',
        target: pageId,
        targetTitle: stored.page.title,
        oldValue: { address: settings.linkAddress },
        newValue: { address: written.linkAddress },
      })
      return written
    })
    return Response.json({
      link: { state: saved.linkState, level: saved.linkLevel, address: saved.linkAddress },
    })
  })
})
