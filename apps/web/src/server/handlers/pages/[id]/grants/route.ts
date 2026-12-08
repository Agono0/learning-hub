/**
 * Direct share rows of a page (spec 04 PGS-320, PGS-322) with temporary grants (spec 09 COL-1170 to
 * COL-1175).
 *
 * GET    /api/pages/[id]/grants?workspaceId=
 * POST   /api/pages/[id]/grants?workspaceId=  { principalId, level, expiresIn?, expiresAt? }
 * PATCH  /api/pages/[id]/grants?workspaceId=  { principalId, action: 'extend' | 'end', expiresAt? }
 * DELETE /api/pages/[id]/grants?workspaceId=&principalId=
 *   Adding someone or changing their level is one upsert. Removing the owner's own row is refused,
 *   and so is lowering the last full access row to something less, so a page can never end up with
 *   nobody able to manage it.
 *
 * A grant may carry an end time. It then lapses on its own: the server compares the stored end with
 * its own clock on every read, so an expired grant is already gone from the active list and no job
 * has to run at the moment it ends. Extending and ending are owner actions on someone else's grant,
 * and both keep the old and the new end in the page's change log.
 */
import { z } from 'zod'
import { PageGrantRefused } from '@learning-hub/core/access/inheritance'
import {
  changePageGrant,
  countActiveGrantsForPrincipal,
  listActivePageGrants,
  listPageGrantChanges,
  listPageGrants,
  removePageGrant,
  setPageGrant,
} from '@learning-hub/db/repos/page-permissions'
import {
  GRANT_PRESETS,
  GRANT_LEVELS,
  checkGrantLimits,
  clampGrantEnd,
  extendRefusal,
  extendedEnd,
  grantEndFor,
  grantState,
  type GrantPreset,
} from '@learning-hub/core/access/index'
import { appendAuditEvent } from '@learning-hub/db/repos/workspace-audit-trail'
import { withTransaction } from '@learning-hub/db/transaction'
import type { LearningHubDB } from '@learning-hub/db/client'
import { ApiError, readJson, readQuery, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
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

const querySchema = z
  .object({ workspaceId: z.string().optional(), principalId: z.string().min(1).optional() })
  .strict()

const bodySchema = z
  .object({
    principalId: z.string().min(1).max(128),
    level: z.enum(GRANT_LEVELS as unknown as [string, ...string[]]),
    /** A picker preset, or a custom end time; the two never travel together. */
    expiresIn: z.enum(GRANT_PRESETS).optional(),
    expiresAt: z.number().int().positive().optional(),
    /** True when the person receiving the grant is a young member (spec 09 COL-1175). */
    granteeYoung: z.boolean().optional(),
  })
  .strict()

const patchSchema = z
  .object({
    principalId: z.string().min(1).max(128),
    action: z.enum(['extend', 'end']),
    expiresAt: z.number().int().positive().optional(),
  })
  .strict()

/** The people on a page, split by whether their grant still gives access. */
function grantView(pageId: string, nowMs: number) {
  const people = listPageGrants(pageId).map((grant) => ({
    ...grant,
    state: grantState({ expiresAtMs: grant.expiresAt }, nowMs),
  }))
  return {
    people,
    active: people.filter((grant) => grant.state !== 'expired'),
    expired: people.filter((grant) => grant.state === 'expired'),
    changes: listPageGrantChanges(pageId),
  }
}

export const GET = withRoute(async (req: Request, ctx: IdContext) => {
  const pageId = await routeId(ctx)
  const workspaceId = pageScope(req, 'sharing.invite')
  readQuery(req, querySchema)
  return pageAction(() => {
    scopedPage(pageId, workspaceId)
    return Response.json(grantView(pageId, Date.now()))
  })
})

export const POST = withRoute(async (req: Request, ctx: IdContext) => {
  const pageId = await routeId(ctx)
  const workspaceId = pageScope(req, 'sharing.invite')
  const input = await readJson(req, bodySchema)
  const actor = requirePrincipal(req, { allowMember: true }).actorId
  return pageAction(() => {
    const stored = scopedPage(pageId, workspaceId)
    const people = listPageGrants(pageId)
    const previous = people.find((grant) => grant.principalId === input.principalId) ?? null
    const full = people.filter((grant) => grant.level === 'full')
    // The same rule DELETE follows: the last person who can manage the page keeps that level.
    if (input.level !== 'full' && full.length === 1 && full[0].principalId === input.principalId) {
      refuse('share.grant.owner-required')
    }
    const now = Date.now()
    const level = input.level as (typeof GRANT_LEVELS)[number]
    const limits = checkGrantLimits({
      activeOnPage: listActivePageGrants(pageId, now).length,
      activeForMemberInWorkspace: countActiveGrantsForPrincipal({
        workspaceId,
        principalId: input.principalId,
        nowMs: now,
      }),
      level,
      granteeYoung: input.granteeYoung ?? false,
      actorTeacher: true,
      actorYoung: false,
    })
    if (!limits.ok) throw new ApiError(422, 'Grant refused', undefined, limits.code)
    const expiresAt =
      input.expiresIn !== undefined
        ? grantEndFor(input.expiresIn as GrantPreset, now)
        : input.expiresAt !== undefined
          ? clampGrantEnd(input.expiresAt, now)
          : null
    let grant
    try {
      // Adding someone to a page, or raising their level on it, is a grant the workspace log
      // records with the level before and after, in the same transaction as the row.
      grant = withTransaction((tx) => {
        const db = tx as unknown as LearningHubDB
        const written = setPageGrant(
          { pageId, principalId: input.principalId, level, expiresAt },
          { db },
        )
        appendAuditEvent(db, {
          workspaceId,
          actor,
          action: 'grant.created',
          target: pageId,
          targetTitle: stored.page.title,
          oldValue: previous
            ? {
                principalId: previous.principalId,
                level: previous.level,
                expiresAt: previous.expiresAt,
              }
            : null,
          newValue: {
            principalId: written.principalId,
            level: written.level,
            expiresAt: written.expiresAt,
          },
        })
        return written
      })
    } catch (error) {
      // PRM-084: the refusal carries the code the client maps, and the parent so the dialog can
      // point at the page the ceiling came from.
      if (error instanceof PageGrantRefused) {
        throw new ApiError(
          409,
          error.message,
          { parentRole: error.parentRole, parentPageId: error.parentPageId },
          error.code,
        )
      }
      throw error
    }
    return Response.json({ grant, ...grantView(pageId, now) }, { status: 201 })
  })
})

export const PATCH = withRoute(async (req: Request, ctx: IdContext) => {
  const principal = requirePrincipal(req, { allowMember: true })
  const pageId = await routeId(ctx)
  const workspaceId = pageScope(req, 'sharing.invite')
  const input = await readJson(req, patchSchema)
  return pageAction(() => {
    scopedPage(pageId, workspaceId)
    const now = Date.now()
    const current = listPageGrants(pageId).find((grant) => grant.principalId === input.principalId)
    if (!current) conflict('share.grant.missing', 404)
    // The acting identity is the session's, never a literal. requirePrincipal refuses a member, so
    // the caller here is the install owner.
    const actorId = principal.actorId
    const actorIsOwner = principal.isOwner
    if (input.action === 'end') {
      const result = changePageGrant({
        pageId,
        principalId: input.principalId,
        actorId,
        kind: 'ended',
        newEndMs: now,
        nowMs: now,
      })
      return Response.json({
        grant: result.grant,
        change: result.change,
        ...grantView(pageId, now),
      })
    }
    const refusal = extendRefusal({
      actorId,
      principalId: input.principalId,
      actorIsOwner,
      nowMs: now,
      expiresAtMs: current.expiresAt,
    })
    if (refusal) throw new ApiError(422, 'Extension refused', undefined, refusal)
    const requested = input.expiresAt ?? now + 24 * 60 * 60 * 1000
    const result = changePageGrant({
      pageId,
      principalId: input.principalId,
      actorId,
      kind: 'extended',
      newEndMs: extendedEnd({
        currentEndMs: current.expiresAt,
        requestedEndMs: requested,
        nowMs: now,
      }),
      nowMs: now,
    })
    return Response.json({ grant: result.grant, change: result.change, ...grantView(pageId, now) })
  })
})

export const DELETE = withRoute(async (req: Request, ctx: IdContext) => {
  const pageId = await routeId(ctx)
  const workspaceId = pageScope(req, 'sharing.invite')
  const query = readQuery(req, querySchema)
  const principalId = query.principalId
  if (!principalId) throw new ApiError(400, 'principalId is required')
  const actor = requirePrincipal(req, { allowMember: true }).actorId
  return pageAction(() => {
    const stored = scopedPage(pageId, workspaceId)
    const people = listPageGrants(pageId)
    const owner = people.find((grant) => grant.level === 'full')
    if (owner && owner.principalId === principalId) refuse('share.grant.owner-required')
    const removed = people.find((grant) => grant.principalId === principalId) ?? null
    // Taking someone off a page removes their grant, so the log keeps what they held, in the same
    // transaction as the removal.
    const gone = withTransaction((tx) => {
      const db = tx as unknown as LearningHubDB
      if (!removePageGrant({ pageId, principalId }, { db })) return false
      appendAuditEvent(db, {
        workspaceId,
        actor,
        action: 'grant.removed',
        target: pageId,
        targetTitle: stored.page.title,
        oldValue: removed
          ? {
              principalId: removed.principalId,
              level: removed.level,
              expiresAt: removed.expiresAt,
            }
          : { principalId },
      })
      return true
    })
    if (!gone) conflict('share.grant.missing', 404)
    return Response.json(grantView(pageId, Date.now()))
  })
})
