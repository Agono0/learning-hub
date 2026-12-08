/**
 * The page link row (spec 04 PGS-322).
 *
 * GET  /api/pages/[id]/link-access?workspaceId=
 *   The current state, level and address, plus the states this page may take.
 * POST /api/pages/[id]/link-access?workspaceId=  { state, level? }
 *   Turn the link off, to the workspace, or to anyone. A link grants view or comment, never edit,
 *   and "anyone" carries the forwarded warning the core returns.
 */
import { z } from 'zod'
import {
  getPagePermissionSettings,
  setPageLinkAccess,
} from '@learning-hub/db/repos/page-permissions'
import { appendAuditEvent } from '@learning-hub/db/repos/workspace-audit-trail'
import { withTransaction } from '@learning-hub/db/transaction'
import type { LearningHubDB } from '@learning-hub/db/client'
import {
  availableStates,
  setLinkState,
  type LinkAccess,
} from '@learning-hub/core/pages/link-access'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { pageAction, pageScope, refuse, routeId, scopedPage, type IdContext } from '../../_collab'

export const access = {
  public: false,
  scope: 'workspace-member',
  capability: 'sharing.invite',
} as const

/** A fresh address, so a revoked link stops working the moment the state is turned back on. */
const newAddress = () => globalThis.crypto.randomUUID()

function currentLink(pageId: string): LinkAccess {
  const settings = getPagePermissionSettings(pageId)
  return {
    state: settings.linkState,
    level: settings.linkLevel,
    address: settings.linkAddress ?? '',
  }
}

export const GET = withRoute(async (req: Request, ctx: IdContext) => {
  const pageId = await routeId(ctx)
  const workspaceId = pageScope(req, 'sharing.invite')
  return pageAction(() => {
    scopedPage(pageId, workspaceId)
    const settings = getPagePermissionSettings(pageId)
    return Response.json({
      link: { state: settings.linkState, level: settings.linkLevel, address: settings.linkAddress },
      states: availableStates({ hasPrivateVaultItem: false }),
    })
  })
})

const bodySchema = z
  .object({
    state: z.enum(['off', 'workspace', 'anyone']),
    level: z.enum(['view', 'comment']).optional(),
  })
  .strict()

export const POST = withRoute(async (req: Request, ctx: IdContext) => {
  const pageId = await routeId(ctx)
  const workspaceId = pageScope(req, 'sharing.invite')
  const input = await readJson(req, bodySchema)
  return pageAction(() => {
    const stored = scopedPage(pageId, workspaceId)
    const settings = getPagePermissionSettings(pageId)
    const next = setLinkState({
      link: currentLink(pageId),
      state: input.state,
      hasPrivateVaultItem: false,
    })
    if (!next.ok) refuse(next.key)
    const level = input.level ?? settings.linkLevel
    const address = input.state === 'off' ? null : (settings.linkAddress ?? newAddress())
    // A page's link is how someone outside the workspace reaches it, so turning it off, to the
    // workspace or to anyone is an access change the workspace log records, in the same
    // transaction as the row it describes.
    const saved = withTransaction((tx) => {
      const db = tx as unknown as LearningHubDB
      const written = setPageLinkAccess({ pageId, state: input.state, level, address }, { db })
      appendAuditEvent(db, {
        workspaceId,
        actor: requirePrincipal(req, { allowMember: true }).actorId,
        action: 'workspace.access.changed',
        target: pageId,
        targetTitle: stored.page.title,
        oldValue: { state: settings.linkState, level: settings.linkLevel },
        newValue: { state: written.linkState, level: written.linkLevel },
      })
      return written
    })
    return Response.json({
      link: { state: saved.linkState, level: saved.linkLevel, address: saved.linkAddress },
      warningKey: next.warningKey,
    })
  })
})
