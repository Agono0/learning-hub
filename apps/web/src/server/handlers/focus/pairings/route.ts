/**
 * /api/focus/pairings - the pairing between two people (spec 08 file 36, AMB-3400 and AMB-3402, F20).
 *
 * The transport is the app's own HTTP API with short polling, decided 2026-12-08 in
 * `docs/roadmap/area-4-focus-sessions-and-notes.md:295`. GET is the poll and POST sends the invite;
 * there is no socket, no room and no channel behind either, which is why both live in one file: the
 * poll and the invite are the two halves of one table.
 *
 * The one line that matters for this file: **the frame GET answers is `pollFrame` from
 * `lifecycle.ts`, verbatim** - `running`, `ended` and `plannedEndMs`, the three facts `privacy.ts`
 * allows across this wire. Nothing here builds a frame by hand, so a fourth field cannot arrive by
 * plumbing. It arrives by changing `privacy.ts` and its test, which is the decision.
 *
 * The seat is checked, not assumed. `requirePrincipal` admits a member session here (`allowMember`),
 * and `memberActorId` is what turns the member row the client picked from the workspace roster into
 * the actor a pairing names: an id that is not a live member of this workspace has no answer, and
 * the invite is refused. The declaration below says `scope: 'actor'` because the table
 * `scripts/check-access-declarations.mjs` derives scope from does not list `memberActorId`; the
 * membership check is the line after the gate either way.
 */
import { z } from 'zod'
import {
  expireIfStale,
  inviteExpiryMs,
  openPairing,
  pollFrame,
} from '@learning-hub/core/focus/partner/lifecycle'
import { INVITE_EXPIRY_MINUTES } from '@learning-hub/core/focus/partner/timing'
import {
  applyPairingState,
  createPairing,
  expireStaleInvites,
  openPairingFor,
} from '@learning-hub/db/repos/focus-pairings'
import { memberActorId } from '@learning-hub/db/repos/workspace-admin'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { pairingScope } from './_shared'

export const access = { public: false, scope: 'actor', capability: 'study.state' } as const

const inviteSchema = z.object({
  /** The member row the client picked from this workspace's roster. Never an address. */
  invitedMemberId: z.string().trim().min(1).max(120),
})

/**
 * GET /api/focus/pairings - the caller's own pairing, as the poll sees it.
 *
 * An invite nobody answers is closed by the clock here rather than by a sweeper: this is the only
 * thing that reads the row, so it is also the thing that marks it, and "they did not answer" stays a
 * fact the surface can say.
 */
export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'study.state', allowMember: true })
  const scope = pairingScope(principal)
  const now = Date.now()
  const row = openPairingFor(principal.actorId, { scope })
  if (row === null) return Response.json({ ok: true, pairing: null })
  const closed = expireIfStale(row, now)
  const stored = closed.status === row.status ? row : applyPairingState(closed, { scope })
  return Response.json({
    ok: true,
    pairingId: stored.id,
    status: stored.status,
    inviteExpiresAtMs: stored.status === 'invited' ? inviteExpiryMs(stored) : null,
    frame: pollFrame(stored, now),
  })
})

/**
 * POST /api/focus/pairings - invite one member of this workspace.
 *
 * `sharedWorkspace` and `invitedIsMember` are passed as the two lookups already settled them: the
 * caller holds a seat in this workspace (`writeScope` resolved it from one), and the invitee
 * resolved to an actor with a live seat in that same workspace. `openPairing` still refuses a person
 * inviting themselves, because that is its rule and not this file's.
 */
export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'study.state', allowMember: true })
  const scope = pairingScope(principal)
  const body = await readJson(req, inviteSchema)
  const invited = memberActorId(scope.workspaceId, body.invitedMemberId)
  if (invited === undefined || invited === null) {
    throw new ApiError(
      400,
      'That person is not a member of this workspace',
      undefined,
      'not_a_member',
    )
  }
  const now = Date.now()
  // One sweep per invite, not one per poll: an unanswered invite is marked when the next one is
  // sent, so the table never accumulates invites that expired while nobody was looking.
  expireStaleInvites(now - INVITE_EXPIRY_MINUTES * 60_000, { scope })
  const row = openPairing({
    id: crypto.randomUUID(),
    workspaceId: scope.workspaceId,
    invitedBy: principal.actorId,
    invited,
    sharedWorkspace: true,
    invitedIsMember: true,
    nowMs: now,
  })
  if ('refused' in row) throw new ApiError(400, row.refused, undefined, 'pairing_refused')
  const stored = createPairing(row, { scope })
  return Response.json(
    {
      ok: true,
      pairingId: stored.id,
      status: stored.status,
      inviteExpiresAtMs: inviteExpiryMs(stored),
    },
    { status: 201 },
  )
})
