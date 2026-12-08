/**
 * /api/capture/rules/undo (spec 17.25, RLS-002 rule 3; migration 230).
 *
 * POST { ruleKey } -> { ok, reverted }: restores the before-state of every capture the rule's
 * newest run touched and drops those log entries. Fields a later rule changed in the same run are
 * not reverted (each log entry restores only its own field). 200 with reverted: 0 when the rule
 * has no logged run left, so the UI can say there was nothing to undo without an error state.
 */
import { z } from 'zod'
import * as captureRulesRepo from '@learning-hub/db/repos/capture-rules'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

export const access = { public: false, scope: 'actor', capability: 'capture.rules' } as const

const undoSchema = z.object({ ruleKey: z.string().min(1).max(64) })

export const POST = withRoute(async (req: Request) => {
  // Undo rewrites the fields a rule's newest run touched, so it needs the same capability as
  // changing the rule itself. Without it a principal that may not edit rules could still undo them.
  requirePrincipal(req, { capability: 'capture.rules' })
  const body = await readJson(req, undoSchema)
  const reverted = captureRulesRepo.undoRuleRun(body.ruleKey)
  return Response.json({ ok: true, reverted })
})
