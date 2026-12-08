/**
 * /api/retrieval-forgetting: retrieval-induced forgetting guard.
 * GET runs a read-only audit over the learner's cards and recent reviews.
 * POST saves an audit summary, dismisses or restores a card, plans a balanced
 * session, or rescues the queue by moving its cards forward. Cards and reviews
 * are never changed here; a rescue is the one action that writes a schedule, and
 * it says so in its response rather than moving cards quietly (#2245).
 */
import { z } from 'zod'
import { ApiError, readJson, readQuery, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { requireCardInWorkspace, requireDeckInCallerScope } from '@/server/deck-scope'
import {
  RifLimitError,
  dismissRifCard,
  listRifAudits,
  listRifDismissed,
  planBalancedSession,
  rescueRifCards,
  restoreRifCard,
  runRifAudit,
  saveRifAudit,
} from '@learning-hub/db/repos/retrieval-forgetting'

export const access = {
  public: false,
  scope: 'workspace-member',
  capabilities: ['content.edit', 'content.read'],
} as const

const querySchema = z.object({
  deckId: z.coerce.number().int().positive().optional(),
  windowDays: z.coerce.number().int().min(3).max(120).default(21),
})

/** GET /api/retrieval-forgetting?deckId&windowDays: audit, rescue queue, report, history. */
export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'content.read' })
  const q = readQuery(req, querySchema)
  const run = runRifAudit({ deckId: q.deckId, windowDays: q.windowDays })
  return Response.json({
    ...run,
    dismissed: listRifDismissed(),
    history: listRifAudits(10).map((h) => ({
      id: h.id,
      deckId: h.deckId,
      atRisk: h.atRisk,
      watch: h.watch,
      meanRisk: h.meanRisk,
      createdAt: h.createdAt,
    })),
  })
})

const cardId = z.number().int().positive()
const bodySchema = z.discriminatedUnion('action', [
  z.object({
    action: z.literal('save'),
    deckId: z.number().int().positive().optional(),
    windowDays: z.number().int().min(3).max(120).default(21),
  }),
  z.object({ action: z.literal('dismiss'), cardId, reason: z.string().max(200).optional() }),
  z.object({ action: z.literal('restore'), cardId }),
  z.object({
    action: z.literal('plan'),
    dueIds: z.array(cardId).max(500),
    budget: z.number().int().min(0).max(50).default(5),
    deckId: z.number().int().positive().optional(),
  }),
  z.object({
    action: z.literal('rescue'),
    cardIds: z.array(cardId).min(1).max(500),
    windowDays: z.number().int().min(3).max(120).default(21),
  }),
])

/** Map a cap error to 409. */
function guardLimit<T>(fn: () => T): T {
  try {
    return fn()
  } catch (e) {
    if (e instanceof RifLimitError) throw new ApiError(409, e.message)
    throw e
  }
}

/** POST /api/retrieval-forgetting { action: save | dismiss | restore | plan }. */
export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'content.edit' })
  const body = await readJson(req, bodySchema)
  switch (body.action) {
    case 'save': {
      // A deck named by the body is the caller's, whether the audit reads it or the row records it
      // (#2421).
      if (body.deckId) requireDeckInCallerScope(body.deckId, principal)
      const { audit } = runRifAudit({ deckId: body.deckId, windowDays: body.windowDays })
      const id = saveRifAudit(audit, body.deckId ?? null)
      return Response.json({ id, atRisk: audit.atRisk, watch: audit.watch }, { status: 201 })
    }
    case 'dismiss':
      // Dismissing and restoring both change one card, and that card is the caller's (#2421).
      requireCardInWorkspace(body.cardId, principal.workspaceId)
      if (!guardLimit(() => dismissRifCard(body.cardId, body.reason)))
        throw new ApiError(404, 'Card not found')
      return Response.json({ ok: true })
    case 'restore':
      requireCardInWorkspace(body.cardId, principal.workspaceId)
      return Response.json({ ok: restoreRifCard(body.cardId) })
    case 'plan':
      // The audit behind the plan reads the deck the body names, so that deck is the caller's too.
      if (body.deckId) requireDeckInCallerScope(body.deckId, principal)
      return Response.json(
        planBalancedSession(body.dueIds, { deckId: body.deckId, budget: body.budget }),
      )
    case 'rescue': {
      // Every card a rescue moves is the caller's, checked one by one before the first write (#2421).
      for (const id of body.cardIds) requireCardInWorkspace(id, principal.workspaceId)
      const { moved, unchanged } = rescueRifCards(body.cardIds, body.windowDays)
      // The spread is the answer: a learner can see which cards moved and to when.
      return Response.json({ ok: true, moved, unchanged })
    }
  }
})
