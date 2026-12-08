/**
 * /api/focus/blocklist/check — decide one navigation outside the extension.
 *
 * This is the enforcement point the web app and the native shell use: the
 * extension has its own service worker, but a link opened inside the app was
 * never checked against anything. The decision is made by the pure core
 * function, the reason code travels back for the blocked page, and a block is
 * recorded twice — as a hit (so the editor can rank the list) and as an
 * append-only decision row (so it can be explained later).
 */
import { z } from 'zod'
import { BLOCKLIST_LIMITS, decideNavigation, normalizeDomain } from '@learning-hub/core/focus-lock'
import {
  listBlockRules,
  recordBlockHit,
  recordNavigationDecision,
} from '@learning-hub/db/repos/focus-blocklist'
import { getActiveFocusLock } from '@learning-hub/db/repos/focus-lock'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

export const access = { public: false, scope: 'actor', capability: 'study.state' } as const

const checkSchema = z.object({
  /** The navigation target: a hostname or a full URL. */
  host: z.string().trim().min(1).max(BLOCKLIST_LIMITS.entryMaxLength),
  /** Which surface asked; recorded with the decision. */
  source: z.enum(['web', 'extension', 'native']).default('web'),
})

/** POST /api/focus/blocklist/check — allow or block one navigation. */
export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'study.state' })
  const body = await readJson(req, checkSchema)
  const lock = getActiveFocusLock()
  // Store the host in the same normalized form the block list uses: a hit
  // recorded as "https://news.example.org/story" ranks and reads wrong in the
  // editor, which groups by host (LOK-102 normalization).
  const host = normalizeDomain(body.host)
  const decision = decideNavigation({
    host,
    lock: { active: lock.active, domains: lock.allowlist.domains },
    blocklist: listBlockRules({ actorId: principal.actorId }),
  })
  if (decision.outcome === 'block') {
    const pattern = decision.matched?.pattern ?? null
    recordBlockHit({ host, pattern })
    recordNavigationDecision({
      host,
      outcome: 'block',
      reason: decision.reason,
      pattern,
      source: body.source,
    })
  }
  return Response.json({
    ok: true,
    outcome: decision.outcome,
    reason: decision.reason,
    messageKey: decision.messageKey,
    pattern: decision.matched?.pattern ?? null,
    note: decision.matched?.note ?? null,
  })
})
