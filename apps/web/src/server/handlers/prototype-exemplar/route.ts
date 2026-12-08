/**
 * Runtime-neutral API handler for the Prototype & Exemplar Categorization Studio
 *
 * Grounded in:
 * - Rosch (1975) typicality norms & family resemblance (Rosch & Mervis 1975)
 * - Posner & Keele (1968, 1970) prototype abstraction
 * - Medin & Schaffer (1978) 5-4 structure & exemplar theory
 * - Nosofsky (1986) Generalized Context Model with attention fitting
 * - Ashby & Gott (1988) rule-based decision bounds
 * - Landauer & Bjork (1978) expanding retrieval + Kang (2016) interleaving
 *   (the multi-day study schedule)
 *
 * Actions (zod-discriminated):
 * - `evaluate`: full session telemetry (TSC/CTS/MCD/CRI + model comparison)
 * - `plan`: the most model-diagnostic trial sequence for a category set;
 *   with session history attached it ALSO returns the multi-day study
 *   schedule (expanding retrieval on mastered sets, daily frontier block)
 * - `deck`: FSRS-calibrated review cards scaled by the CRI
 * - `saveSession`: appends the completed session to the append-only ledger
 *   (a session is a completed event — no update, no delete, no resume)
 * - `listSessions`: recent ledger rows for the History section
 * - `map`: a two-dimensional configuration for the set's items (CAT-707)
 * - `evaluate` also carries `diagnostics`: the fuzziness-predicted typicality
 *   (CAT-209), the prototype-versus-exemplar evidence ratio (CAT-510) and the
 *   COVIS dual-system session evaluation (CAT-605); `deck` can return the
 *   six-card calibrated deck instead of the four-card one (CAT-809)
 *
 * GET returns the canonical scenarios plus, when the device has any recorded
 * sessions, the last session and day-bucketed stats for the dashboard widget.
 * On devices without a reachable database the history degrades to `null` —
 * the scenarios never disappear (manual-mode guarantee, rule 9).
 */

import { z } from 'zod'
import { CANONICAL_CATEGORIZATION_SETS } from '@learning-hub/core/prototype-exemplar/content'
import {
  buildCategorizationDiagnostics,
  buildCategorizationMap,
  buildEnhancedCategorizationDeck,
} from '@learning-hub/core/categorization/studio-diagnostics'
import {
  categorizationSubmissionSchema,
  evaluateCategorizationSession,
  findCategorySet,
  generateCategorizationDeck,
  planDiscriminatingBlock,
  type CategorizationEvaluation,
} from '@learning-hub/core/prototype-exemplar/prototype-exemplar-engine'
import {
  planCategorizationStudy,
  studyPlanOptionsSchema,
  studyPlanSessionSchema,
} from '@learning-hub/core/prototype-exemplar/study-plan'
import { type StudyPlan } from '@learning-hub/core/prototype-exemplar'
import {
  countSessions,
  exportSessions,
  getLastSession,
  listSessions,
  saveSession,
  statsByDay,
} from '@learning-hub/db/repos/prototype-exemplar'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['content.edit', 'content.read'],
} as const

const postPrototypeExemplarBodySchema = z.discriminatedUnion('action', [
  z.object({
    action: z.literal('evaluate'),
    submission: categorizationSubmissionSchema,
  }),
  z.object({
    action: z.literal('plan'),
    setId: z.string(),
    maxTrials: z.number().int().min(1).max(24).default(6),
    /** Completed-session history; when present the response gains `schedule`. */
    sessions: z.array(studyPlanSessionSchema).max(500).default([]),
    /** Schedule controls (defaults come from the core planner's defaults). */
    scheduleOptions: studyPlanOptionsSchema.omit({ now: true }).partial().default({}),
    /** Planning instant (ISO). Defaults to the handler's clock when absent. */
    now: z.string().optional(),
  }),
  z.object({
    action: z.literal('deck'),
    setId: z.string(),
    criBaseline: z.number().min(0).max(100).default(50),
    /** CAT-809: six calibrated card types instead of the engine's four. */
    enhanced: z.boolean().default(false),
  }),
  z.object({
    action: z.literal('map'),
    submission: categorizationSubmissionSchema,
  }),
  z.object({
    action: z.literal('saveSession'),
    /** The completed round-trip; the engine re-evaluates server-side so the
     * stored metrics are always the engine's own telemetry (never client-claimed). */
    submission: categorizationSubmissionSchema,
  }),
  z.object({
    action: z.literal('listSessions'),
    limit: z.number().int().min(1).max(100).default(10),
  }),
  z.object({
    action: z.literal('exportSessions'),
  }),
])

export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'content.read' })
  // The ledger is a person's own sessions, and the route is declared `scope: 'actor'`: every read
  // below is bounded to the seat asking (#7089).
  const scope = { actorId: principal.actorId, isOwner: principal.isOwner }
  // History is best-effort: devices without an initialized database still get
  // the full scenario catalog (the studio must never depend on persistence).
  let history: {
    lastSession: ReturnType<typeof getLastSession>
    stats: ReturnType<typeof statsByDay>
    totalSessions: number
  } | null = null
  try {
    history = {
      lastSession: getLastSession(scope),
      stats: statsByDay({ days: 7, scope }),
      totalSessions: countSessions(scope),
    }
  } catch {
    history = null
  }
  return Response.json({
    ok: true,
    scenarios: CANONICAL_CATEGORIZATION_SETS,
    lastSession: history?.lastSession ?? null,
    stats: history?.stats ?? [],
    totalSessions: history?.totalSessions ?? 0,
  })
})

export const POST = withRoute(async (req) => {
  const principal = requirePrincipal(req, { capability: 'content.edit' })
  // Every action below reads or writes the caller's own ledger, so the scope is the caller (#7089).
  const scope = { actorId: principal.actorId, isOwner: principal.isOwner }
  const body = await readJson(req, postPrototypeExemplarBodySchema)

  if (body.action === 'evaluate') {
    const set = findCategorySet(body.submission.setId)
    const evaluation = evaluateCategorizationSession(set, body.submission)
    return Response.json({
      ok: true,
      evaluation,
      // CAT-209, CAT-510, CAT-605: the module tree's comparisons, built from
      // this submission so the studio and the API never disagree.
      diagnostics: buildCategorizationDiagnostics(set, body.submission),
    })
  }

  if (body.action === 'map') {
    // CAT-707: positions from the item features; the learner's classifications
    // and ratings ride along so the studio can colour the points.
    const set = findCategorySet(body.submission.setId)
    return Response.json({
      ok: true,
      map: buildCategorizationMap(set, body.submission),
    })
  }

  if (body.action === 'plan') {
    const set = findCategorySet(body.setId)
    const plan = planDiscriminatingBlock(set, body.maxTrials)
    let schedule: StudyPlan | null = null
    if (body.sessions.length > 0) {
      schedule = planCategorizationStudySafe(body.sessions, body.now, body.scheduleOptions)
    }
    return Response.json({
      ok: true,
      plan,
      schedule,
    })
  }

  if (body.action === 'saveSession') {
    const set = findCategorySet(body.submission.setId)
    const evaluation = evaluateCategorizationSession(set, body.submission)
    const session = saveSession({
      setId: set.id,
      submission: body.submission,
      evaluation,
      actorId: principal.actorId,
    })
    return Response.json({
      ok: true,
      session,
    })
  }

  if (body.action === 'listSessions') {
    const sessions = listSessions({ limit: body.limit, scope })
    return Response.json({
      ok: true,
      sessions,
      total: countSessions(scope),
    })
  }

  if (body.action === 'exportSessions') {
    // CAT-909: the full session ledger, oldest first, full trials + metrics.
    // The export is the same ledger as the list, so it takes the same scope: an export that read
    // the whole table would be the same leak with a filename (#7089).
    const sessions = exportSessions(scope)
    return Response.json({
      ok: true,
      count: sessions.length,
      sessions,
    })
  }

  // action === 'deck' — the deck scales FSRS parameters off the CRI baseline,
  // so a neutral evaluation (empty submission) suffices; only `cri` is used.
  const set = findCategorySet(body.setId)
  const neutralEvaluation: CategorizationEvaluation = evaluateCategorizationSession(set, {
    setId: set.id,
  })
  neutralEvaluation.cri = body.criBaseline
  const deck = generateCategorizationDeck(set, neutralEvaluation)
  if (body.enhanced) {
    // CAT-809: six card types, parameters calibrated from the diagnostics.
    return Response.json({
      ok: true,
      deck,
      enhancedDeck: buildEnhancedCategorizationDeck({
        set,
        submission: { setId: set.id, typicalityRatings: {}, classifications: {} },
        criBaseline: body.criBaseline,
      }),
    })
  }
  return Response.json({
    ok: true,
    deck,
  })
})

/**
 * Plan the schedule without letting a malformed history kill the whole
 * response: the discriminating-trial plan still returns, the schedule degrades
 * to null with the validation error logged. (The zod error messages are safe
 * to surface — they are schema diagnostics, not secrets.)
 */
function planCategorizationStudySafe(
  sessions: z.infer<typeof studyPlanSessionSchema>[],
  now: string | undefined,
  options: Partial<Omit<z.infer<typeof studyPlanOptionsSchema>, 'now'>>,
): StudyPlan | null {
  try {
    return planCategorizationStudy(sessions, {
      ...options,
      now: now ?? new Date().toISOString(),
    })
  } catch (err) {
    console.error('[prototype-exemplar] schedule planning failed:', err)
    return null
  }
}
