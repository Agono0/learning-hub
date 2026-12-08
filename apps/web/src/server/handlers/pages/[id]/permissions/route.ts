/**
 * The share dialog's permission state (spec 04 PGS-320 to PGS-322).
 *
 * GET  /api/pages/[id]/permissions?workspaceId=
 *   Inheritance, the link row, the states the link may take, and the direct people rows.
 * POST /api/pages/[id]/permissions?workspaceId=  { inherit: boolean, confirm?: boolean }
 *   Break inheritance (the page stops following its parent) or restore it. Restoring over direct
 *   rows answers 409 with the confirm the dialog shows before those rows are dropped.
 */
import { z } from 'zod'
import {
  getPagePermissionSettings,
  listPageGrants,
  removePageGrant,
  setPageInheritance,
} from '@learning-hub/db/repos/page-permissions'
import { grantPrincipalNames } from '@learning-hub/db/repos/workspace-grants'
import {
  brokenBadge,
  brokenLine,
  canManageInheritance,
  levelOnPage,
} from '@learning-hub/core/pages/share-inheritance'
import { availableStates } from '@learning-hub/core/pages/link-access'
import { levelRank } from '@learning-hub/core/pages/share-levels'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { appendAuditEvent } from '@learning-hub/db/repos/workspace-audit-trail'
import { withTransaction } from '@learning-hub/db/transaction'
import type { LearningHubDB } from '@learning-hub/db/client'
import {
  conflict,
  pageAction,
  pageScope,
  refuse,
  routeId,
  scopedPage,
  type IdContext,
} from '../../_collab'

export const access = {
  public: false,
  scope: 'workspace-member',
  capability: 'sharing.invite',
} as const

export const GET = withRoute(async (req: Request, ctx: IdContext) => {
  requirePrincipal(req)
  const pageId = await routeId(ctx)
  const workspaceId = pageScope(req, 'sharing.invite')
  return pageAction(() => {
    const { page } = scopedPage(pageId, workspaceId)
    const settings = getPagePermissionSettings(pageId)
    const broken = brokenBadge({ inheritsPermissions: settings.inheritPermissions })
    const people = listPageGrants(pageId)
    // A grant stores an actor id: resolve the name, or the dialog shows "usr_01H…" to the owner.
    const names = grantPrincipalNames(workspaceId)
    return Response.json({
      pageId,
      title: page.title,
      inheritPermissions: settings.inheritPermissions,
      broken,
      brokenLine: brokenLine(broken),
      link: {
        state: settings.linkState,
        level: settings.linkLevel,
        address: settings.linkAddress,
      },
      linkStates: availableStates({ hasPrivateVaultItem: false }),
      people: people.map((grant) => ({
        id: grant.principalId,
        displayName: names.get(grant.principalId) ?? grant.principalId,
        level: grant.level,
        source: { kind: 'direct' as const },
        isOwner: grant.level === 'full',
      })),
      // The dialog greys "can edit" when nobody on the page holds it.
      bestLevel: people.reduce<'view' | 'comment' | 'edit' | 'full'>(
        (best, grant) => (levelRank(grant.level) > levelRank(best) ? grant.level : best),
        'view',
      ),
    })
  })
})

const bodySchema = z.object({ inherit: z.boolean(), confirm: z.boolean().default(false) }).strict()

export const POST = withRoute(async (req: Request, ctx: IdContext) => {
  const principal = requirePrincipal(req)
  const pageId = await routeId(ctx)
  const workspaceId = pageScope(req, 'sharing.invite')
  const input = await readJson(req, bodySchema)
  return pageAction(() => {
    const stored = scopedPage(pageId, workspaceId)
    const settings = getPagePermissionSettings(pageId)
    // The level is the caller's on this page, not a literal: the owner holds full access, and
    // anyone else holds whatever their direct grant says, or nothing. Passing 'full' made the
    // refusal below unreachable, which is not a guard.
    const level = levelOnPage({
      isOwner: principal.isOwner,
      actorId: principal.actorId,
      grants: listPageGrants(pageId),
    })
    if (!canManageInheritance({ level })) refuse('share.inheritance.forbidden')
    if (input.inherit) {
      if (settings.inheritPermissions) {
        return Response.json({ settings, removed: 0 })
      }
      const direct = listPageGrants(pageId)
      if (direct.length > 0 && !input.confirm) {
        return Response.json(
          {
            needsConfirm: true,
            confirm: {
              key: 'share.inheritance.restore.confirm',
              params: { count: direct.length },
            },
          },
          { status: 409 },
        )
      }
      for (const grant of direct) removePageGrant({ pageId, principalId: grant.principalId })
      // Whether a page follows its parent decides who reaches it: restoring inheritance drops the
      // direct rows, so the log records the switch and how many grants it ended, in the same
      // transaction as both writes.
      const next = withTransaction((tx) => {
        const db = tx as unknown as LearningHubDB
        for (const grant of direct)
          removePageGrant({ pageId, principalId: grant.principalId }, { db })
        const written = setPageInheritance({ pageId, inherit: true }, { db })
        appendAuditEvent(db, {
          workspaceId,
          actor: principal.actorId,
          action: 'workspace.access.changed',
          target: pageId,
          targetTitle: stored.page.title,
          oldValue: { inherit: false, direct: direct.length },
          newValue: { inherit: true, direct: 0 },
        })
        return written
      })
      return Response.json({
        settings: next,
        removed: direct.length,
      })
    }
    if (!settings.inheritPermissions) conflict('share.inheritance.already-broken')
    // Breaking inheritance is the same class of change in the other direction: the page stops
    // following its parent, so the log says so.
    const broken = withTransaction((tx) => {
      const db = tx as unknown as LearningHubDB
      const written = setPageInheritance({ pageId, inherit: false }, { db })
      appendAuditEvent(db, {
        workspaceId,
        actor: principal.actorId,
        action: 'workspace.access.changed',
        target: pageId,
        targetTitle: stored.page.title,
        oldValue: { inherit: true },
        newValue: { inherit: false },
      })
      return written
    })
    return Response.json({ settings: broken, removed: 0 })
  })
})
