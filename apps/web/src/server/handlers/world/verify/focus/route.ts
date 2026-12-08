/**
 * /api/world/verify/focus — the focus mint.
 *
 * The request carries a session id and nothing else. The quantity is the server's: it is derived from
 * `focus_sessions`, the row this install wrote when the block started and closed, on the server's own
 * clock. `planned_minutes` comes from that row, elapsed seconds from `ended_at - started_at`, and the
 * "completed without an exit" fact from `completed` and `ended_early`. The older shape of this route
 * took the plan, the elapsed seconds, the heartbeat count and the completion flag from the body, which
 * made every ceiling in `verifyFocusSessionForCoins` a bound on the caller's own claim rather than on
 * the session.
 *
 * The row also decides whose block it is: a block is recorded against the actor that started it, and a
 * mint pays only that actor. A block written before the column existed has no actor, so it is
 * unmintable - nobody can prove whose it was.
 *
 * The ledger row's link is an HMAC over the workspace, session, actor, quantity and previous link, keyed
 * by `FOCUS_LEDGER_SECRET` (see `@learning-hub/core/world/mint-link`). **Unset means refuse**: a mint
 * that cannot be verified does not happen, so a missing key costs a broken focus reward rather than
 * handing out a forgeable one. Every refusal is recorded in `focus_mint_refusals` with its reason.
 */
import { eq } from 'drizzle-orm'
import { z } from 'zod'
import {
  MINT_LINK_SECRET_ENV,
  focusSourceDigest,
  mintLinkSecretSet,
  mintLink,
  verifyFocusSessionForCoins,
} from '@learning-hub/core/world'
import {
  getCoinBalance,
  getLatestLedgerLink,
  ledgerWriteId,
  recordCoinTransactionOnce,
  recordFocusMintRefusal,
} from '@learning-hub/db/repos/world'
import { focusSessions } from '@learning-hub/db/schema/08-addiction-helper'
import { db } from '@/lib/db'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { worldUserId } from '@/server/handlers/world/owner'

export const access = { public: false, scope: 'actor', capability: 'content.edit' } as const

const verifyFocusSchema = z.object({
  /** The only input: which recorded block to pay for. Its numbers are read from the row, not the body. */
  sessionId: z.string().min(1).max(200),
})

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'content.edit' })
  const userId = worldUserId(principal)
  const body = await readJson(req, verifyFocusSchema)

  const refuse = (reason: string, status: number) => {
    recordFocusMintRefusal({
      actorId: principal.actorId,
      sessionId: body.sessionId,
      reason,
    })
    return Response.json(
      {
        ok: false,
        valid: false,
        coinsAwarded: 0,
        alreadyCredited: false,
        balance: getCoinBalance(userId),
        reason,
      },
      { status },
    )
  }

  const sessionNumber = Number(body.sessionId)
  const session = Number.isInteger(sessionNumber)
    ? db.select().from(focusSessions).where(eq(focusSessions.id, sessionNumber)).get()
    : undefined
  if (!session) return refuse('No focus session with that id', 404)
  if (session.actorId === null || session.actorId !== principal.actorId) {
    return refuse('The session is not recorded against this actor', 403)
  }
  if (session.endedAt === null) {
    // A block that is still open has no elapsed time. It is not paid from the plan and not paid at
    // zero-and-credit: it is refused until the block closes and the server records an end.
    return refuse('The session has not ended, so it has no elapsed time to pay for', 409)
  }

  const secret = process.env[MINT_LINK_SECRET_ENV]
  if (!mintLinkSecretSet(secret)) {
    return refuse('The mint cannot be verified: no signing key is configured', 503)
  }

  const startedMs = Date.parse(session.startedAt)
  const endedMs = Date.parse(session.endedAt)
  if (!Number.isFinite(startedMs) || !Number.isFinite(endedMs) || endedMs <= startedMs) {
    return refuse('The session has no usable elapsed time', 409)
  }
  const actualSeconds = Math.round((endedMs - startedMs) / 1000)

  const check = verifyFocusSessionForCoins({
    plannedMinutes: session.plannedMinutes,
    actualSeconds,
    // No heartbeat column exists, and the elapsed time above is the server's own measurement, so the
    // count is not known here rather than zero: `null` says so, and the checks that bounded a reported
    // count are skipped because there is nothing left for them to bound.
    heartbeatsCount: null,
    completedWithoutExit: session.completed && !session.endedEarly,
  })
  if (!check.valid || check.coinsAwarded <= 0) {
    return refuse(check.reason ?? 'The session did not qualify for coins', 400)
  }

  const once = recordCoinTransactionOnce({
    userId,
    amount: check.coinsAwarded,
    reason: 'verified_focus_block',
    referenceId: `focus_${body.sessionId}`,
    link: mintLink(secret!, {
      workspaceId: session.workspaceId ?? '',
      referenceId: `focus_${body.sessionId}`,
      // The id the ledger row will carry: the link has to be re-derivable from the row alone, and the
      // owner's legacy bucket is mapped forward to the owner's actor id before the row is written.
      actorId: ledgerWriteId(userId),
      quantity: check.coinsAwarded,
      previousLink: getLatestLedgerLink(userId),
      source: focusSourceDigest(session),
    }),
  })

  return Response.json({
    ok: true,
    valid: true,
    coinsAwarded: once.applied ? check.coinsAwarded : 0,
    alreadyCredited: once.alreadyApplied,
    balance: once.balance,
    reason: once.alreadyApplied ? 'This session was already credited' : check.reason,
  })
})
