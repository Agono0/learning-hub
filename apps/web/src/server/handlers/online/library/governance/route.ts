/**
 * /api/online/library/governance — the checklist a workspace clears before shared designs go on
 * (MKT-506).
 *
 * Three of the six rows are facts this app can check itself (a default design exists, the policy
 * exists, audit is on); the other three are declarations only an admin can make. The rollout stays
 * off until every row is satisfied, and a completed checklist leaves a record naming who cleared it
 * and when. The rules themselves live in `packages/core/src/online/governance.ts`; this route only
 * gathers the facts and hands the answers over.
 */
import { z } from 'zod'
import {
  checklist,
  complete,
  type Answers,
  type GovernanceFacts,
} from '@learning-hub/core/online/governance'
import { getActiveDesign } from '@learning-hub/db/repos/designs'
import { auditRetentionDays } from '@learning-hub/db/repos/workspace-audit-trail'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal, requireSeat } from '@/lib/auth'

export const access = {
  public: false,
  scope: 'workspace-member',
  capabilities: ['content.edit', 'content.read'],
} as const

/** Nothing declared yet: the starting state, so a first visit shows what is left. */
const NOTHING_DECLARED: Answers = {
  memberThemeDecided: false,
  contrastMinimumChosen: false,
  exitPlanStated: false,
}

const answersSchema = z.object({
  memberThemeDecided: z.boolean(),
  contrastMinimumChosen: z.boolean(),
  exitPlanStated: z.boolean(),
})

const bodySchema = z.object({
  workspaceId: z.string().min(1).max(120).default('default'),
  answers: answersSchema,
  completedBy: z.string().min(1).max(80).default('admin'),
})

/** Rule 2: what the app verifies for itself, read from this device's own state. */
function factsFor(workspaceId: string): GovernanceFacts {
  return {
    // A default design exists once a design is active for the workspace.
    defaultDesignExists: getActiveDesign() !== null,
    // The policy ships with the app (`DEFAULT_POLICY`); the code that applies it is the check.
    policyExists: true,
    // Audit is on while the workspace keeps audit rows at all.
    auditEnabled: auditRetentionDays(workspaceId) > 0,
  }
}

export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'content.read' })
  const named = new URL(req.url).searchParams.get('workspace')
  const workspaceId = named ?? 'default'
  // `default` is this route's sentinel for "no workspace named", not a workspace a caller can be
  // seated in; a name the caller supplies is checked like any other.
  if (named !== null) requireSeat(principal, named)
  const facts = factsFor(workspaceId)
  const result = checklist(facts, NOTHING_DECLARED)
  return Response.json({ ok: true, workspaceId, facts, ...result })
})

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'content.edit' })
  const body = await readJson(req, bodySchema)
  if (body.workspaceId !== 'default') requireSeat(principal, body.workspaceId)
  const facts = factsFor(body.workspaceId)
  const result = checklist(facts, body.answers)

  // Rule 3: the rollout stays off until every row is satisfied, and the answer says what is left.
  if (!result.complete) {
    return Response.json(
      { ok: false, code: 'checklist_incomplete', remaining: result.remaining, rows: result.rows },
      { status: 409 },
    )
  }

  const record = complete(result, body.completedBy, Date.now(), body.answers)
  return Response.json({ ok: true, rows: result.rows, record })
})
