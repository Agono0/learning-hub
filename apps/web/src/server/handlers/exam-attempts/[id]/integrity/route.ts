/**
 * The integrity events of one sitting (spec 24/18 ARE-196 to ARE-202, 24/41
 * ARE-347, 24/72 ARE-540 to ARE-543).
 *
 * GET  /api/exam-attempts/[id]/integrity - the disclosure this sitting would
 *      show, what is collected and what never is, whether the learner consented,
 *      and the counts a teacher sees. Counts only: a kind, an instant and a
 *      duration, with no content of any kind.
 * POST /api/exam-attempts/[id]/integrity - record the learner's consent, the
 *      honesty statement acknowledgment, or a leave. Every event goes through
 *      `decideIntegrityEvent`, so a kind outside the allowed three is refused
 *      here and never reaches the table, and a signal with no granted consent is
 *      refused with `no_consent`.
 *
 * The consent row is written even when the answer is a decline: "records
 * nothing" needs a record that says so. Nothing else is written after a decline.
 *
 * A closed sitting refuses every write with 409: integrity evidence that can be
 * added after the fact is not evidence.
 */
import { and, asc, eq } from 'drizzle-orm'
import { db } from '@learning-hub/db/client'
import { examAttempts } from '@learning-hub/db/schema/51-exam-system-profiles-spec-24-01-are-001'
import { examIntegrityEvents } from '@learning-hub/db/schema/57-offline-exam-packs-spec-24-07-are-086-to-are'
import { z } from 'zod'
import {
  COLLECTED_SIGNALS,
  INTEGRITY_DISCLOSURE_VERSION,
  INTEGRITY_SIGNALS_NOT_PROOF,
  NEVER_COLLECTED,
  decideIntegrityEvent,
  integrityConfig,
  summarizeIntegrity,
} from '@learning-hub/core/exam-profiles'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { requireSessionOnly } from '@/server/handlers/api-keys/_session'
import { examWorkspace, type IdContext } from '../../../exam-profiles/_shared'

export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['exam.read', 'exam.sit'],
} as const

const bodySchema = z.object({
  consent: z
    .object({ granted: z.boolean(), version: z.string().min(1).max(64).optional() })
    .optional(),
  statement: z.object({ acknowledged: z.literal(true) }).optional(),
  events: z
    .array(
      z.object({
        kind: z.string().min(1).max(32),
        durationMs: z.number().int().min(0).max(86_400_000).optional(),
      }),
    )
    .max(50)
    .optional(),
})

/** The attempt id from the path, or null when it is not a positive integer. */
async function attemptId(ctx: IdContext): Promise<number | null> {
  const id = Number((await ctx.params).id)
  return Number.isInteger(id) && id > 0 ? id : null
}

function rowsFor(attemptIdValue: number, workspaceId: string | null) {
  return db
    .select({
      kind: examIntegrityEvents.kind,
      at: examIntegrityEvents.at,
      durationMs: examIntegrityEvents.durationMs,
      granted: examIntegrityEvents.granted,
      disclosureVersion: examIntegrityEvents.disclosureVersion,
    })
    .from(examIntegrityEvents)
    .where(
      and(
        eq(examIntegrityEvents.attemptId, attemptIdValue),
        eq(examIntegrityEvents.workspaceId, workspaceId),
      ),
    )
    .orderBy(asc(examIntegrityEvents.at), asc(examIntegrityEvents.id))
    .all()
}

/** GET /api/exam-attempts/[id]/integrity. */
export const GET = withRoute(async (req: Request, ctx: IdContext) => {
  const workspaceId = examWorkspace(requirePrincipal(req, { capability: 'exam.read' }))
  const id = await attemptId(ctx)
  if (id === null) return Response.json({ error: 'Invalid id' }, { status: 400 })
  const attempt = db
    .select({
      id: examAttempts.id,
      status: examAttempts.status,
      configSnapshot: examAttempts.configSnapshot,
    })
    .from(examAttempts)
    .where(and(eq(examAttempts.id, id), eq(examAttempts.workspaceId, workspaceId)))
    .get()
  if (!attempt) return Response.json({ error: 'Sitting not found' }, { status: 404 })
  const config = integrityConfig(attempt.configSnapshot)
  const rows = rowsFor(id, workspaceId)
  const consentRow = [...rows].reverse().find((row) => row.kind === 'consent')
  const summary = summarizeIntegrity(rows, consentRow?.disclosureVersion ?? null)
  return Response.json({
    mode: config.mode,
    /** True when this exam asks a disclosure and a consent before it starts. */
    asksConsent: config.mode !== 'allow' || config.requireStatement,
    disclosureVersion: INTEGRITY_DISCLOSURE_VERSION,
    collected: COLLECTED_SIGNALS.map((signal) => signal.key),
    neverCollected: NEVER_COLLECTED.map((signal) => signal.key),
    statement: {
      required: config.requireStatement,
      /** The teacher's own words when they wrote any; the screen falls back to the catalog default. */
      text: config.statement,
    },
    consent: summary.consent,
    /** The consent row's own disclosure version, when one was recorded. */
    consentedVersion: consentRow?.disclosureVersion ?? null,
    summary,
    signalsNotProof: INTEGRITY_SIGNALS_NOT_PROOF,
  })
})

/** POST /api/exam-attempts/[id]/integrity. */
export const POST = withRoute(async (req: Request, ctx: IdContext) => {
  const workspaceId = examWorkspace(requireSessionOnly(req, { capability: 'exam.sit' }))
  const id = await attemptId(ctx)
  if (id === null) return Response.json({ error: 'Invalid id' }, { status: 400 })
  const attempt = db
    .select({
      id: examAttempts.id,
      status: examAttempts.status,
      configSnapshot: examAttempts.configSnapshot,
    })
    .from(examAttempts)
    .where(and(eq(examAttempts.id, id), eq(examAttempts.workspaceId, workspaceId)))
    .get()
  if (!attempt) return Response.json({ error: 'Sitting not found' }, { status: 404 })
  if (attempt.status !== 'running') {
    throw new ApiError(
      409,
      'This sitting is closed, so it takes no more integrity events.',
      undefined,
      'sitting_closed',
    )
  }
  const body = await readJson(req, bodySchema)
  const config = integrityConfig(attempt.configSnapshot)
  const at = new Date().toISOString()
  let consent = rowsFor(id, workspaceId)
    .reverse()
    .find((row) => row.kind === 'consent')

  if (body.consent) {
    const granted = body.consent.granted
    db.insert(examIntegrityEvents)
      .values({
        attemptId: id,
        workspaceId,
        kind: 'consent',
        at,
        durationMs: null,
        granted,
        disclosureVersion: body.consent.version ?? INTEGRITY_DISCLOSURE_VERSION,
      })
      .run()
    consent = {
      kind: 'consent',
      at,
      durationMs: null,
      granted,
      disclosureVersion: body.consent.version ?? INTEGRITY_DISCLOSURE_VERSION,
    }
  }

  let recorded = 0
  const refused: Array<{ kind: string; reason: string }> = []

  if (body.statement) {
    const decision = decideIntegrityEvent({
      kind: 'statement',
      consented: consent?.granted === true,
      config,
    })
    if (decision.record) {
      db.insert(examIntegrityEvents)
        .values({ attemptId: id, workspaceId, kind: 'statement', at, durationMs: null })
        .run()
      recorded += 1
    } else {
      refused.push({ kind: 'statement', reason: decision.reason })
    }
  }

  for (const event of body.events ?? []) {
    const decision = decideIntegrityEvent({
      kind: event.kind,
      durationMs: event.durationMs ?? null,
      consented: consent?.granted === true,
      config,
    })
    if (!decision.record) {
      refused.push({ kind: event.kind, reason: decision.reason })
      continue
    }
    db.insert(examIntegrityEvents)
      .values({
        attemptId: id,
        workspaceId,
        kind: decision.kind,
        at,
        durationMs: decision.durationMs,
      })
      .run()
    recorded += 1
  }

  const rows = rowsFor(id, workspaceId)
  const latestConsent = [...rows].reverse().find((row) => row.kind === 'consent')
  return Response.json({
    recorded,
    refused,
    consent: latestConsent ? (latestConsent.granted === true ? 'granted' : 'declined') : null,
    summary: summarizeIntegrity(rows, latestConsent?.disclosureVersion ?? null),
    /** Why nothing was written, when the answer was a decline (ARE-541 rule 3). */
    reason: latestConsent && latestConsent.granted !== true ? 'consent_declined' : null,
  })
})
