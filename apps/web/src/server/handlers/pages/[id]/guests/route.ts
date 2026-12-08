/**
 * Page guests (spec 04 PGS-324, PGS-325).
 *
 * GET  /api/pages/[id]/guests?workspaceId= — the workspace guests, each with the pages they reach.
 * POST /api/pages/[id]/guests?workspaceId=  { email, level, language }
 *   Invites a guest and grants them this page in the same call. An invite lasts 7 days, and the
 *   edit level is only offered when the plan allows it.
 */
import { z } from 'zod'
import {
  countGuestPages,
  createPageGuest,
  grantGuestPage,
  listPageGuests,
} from '@learning-hub/db/repos/page-guests'
import { GUEST_INVITE_TTL_MS, guestBadge, inviteGuest } from '@learning-hub/core/pages/guests'
import { appendAuditEvent } from '@learning-hub/db/repos/workspace-audit-trail'
import { withTransaction } from '@learning-hub/db/transaction'
import type { LearningHubDB } from '@learning-hub/db/client'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import {
  newId,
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
  // LH-AUTH: the guest list describes the page's access state, so it is gated at the capability
  // that governs granting access to the page, not at a read. Whoever can share the page can see
  // who is on it; a viewer or commenter cannot, and the list is not theirs to read.
  requirePrincipal(req, { allowMember: true })
  const pageId = await routeId(ctx)
  const workspaceId = pageScope(req, 'sharing.invite')
  return pageAction(() => {
    scopedPage(pageId, workspaceId)
    return Response.json({
      guests: listPageGuests({ workspaceId }).map((guest) => ({
        ...guest,
        badge: guestBadge(countGuestPages(guest.id)),
      })),
    })
  })
})

const bodySchema = z
  .object({
    email: z.string().min(3).max(320),
    level: z.enum(['view', 'comment', 'edit']).default('view'),
    language: z.enum(['en', 'ar']).default('en'),
  })
  .strict()

export const POST = withRoute(async (req: Request, ctx: IdContext) => {
  const principal = requirePrincipal(req, { allowMember: true })
  const pageId = await routeId(ctx)
  // LH-AUTH: inviting a guest grants access to the page (up to edit), so it takes the capability that
  // governs sharing, the same one the list above asks. A read seat is not enough.
  const workspaceId = pageScope(req, 'sharing.invite')
  const input = await readJson(req, bodySchema)
  return pageAction(() => {
    const stored = scopedPage(pageId, workspaceId)
    const at = Date.now()
    const result = inviteGuest({
      id: newId('guest'),
      email: input.email,
      level: input.level,
      planAllowsEdit: true,
      language: input.language,
      at,
    })
    if (!result.ok) refuse(result.key)
    // Inviting a guest hands them this page, so the grant and the row that records it are written
    // in one transaction: a guest who can open the page always has the entry that says who let
    // them in.
    const guest = withTransaction((tx) => {
      const db = tx as unknown as LearningHubDB
      const created = createPageGuest(
        {
          id: result.invite.id,
          workspaceId,
          email: result.invite.email,
          level: result.invite.level,
          language: result.invite.language,
          invitedBy: principal.actorId,
          expiresAt: at + GUEST_INVITE_TTL_MS,
        },
        { db },
      )
      grantGuestPage({ guestId: created.id, pageId }, { db })
      appendAuditEvent(db, {
        workspaceId,
        actor: principal.actorId,
        action: 'grant.created',
        target: pageId,
        targetTitle: stored.page.title,
        oldValue: null,
        newValue: {
          guestId: created.id,
          email: created.email,
          level: created.level,
          role: 'guest',
        },
      })
      return created
    })
    return Response.json({ guest, badge: guestBadge(countGuestPages(guest.id)) }, { status: 201 })
  })
})
