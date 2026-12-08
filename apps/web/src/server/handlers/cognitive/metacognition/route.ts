/**
 * /api/cognitive/metacognition — Koriat & Bjork metacognitive calibration &
 * fluency-illusion engine, fed by REAL review history.
 *
 * GET  → Derive canonical `TrialMetacognitiveRecord`s from `revlog` (the
 *        per-review confidence persisted by executeReview maps confident →
 *        0.9 / uncertain → 0.35, outcome from the grade), then evaluate with
 *        the engine's gamma / Murphy-Brier profile and surface the crucible
 *        drill list (confident-wrong cards). No samples: an empty history
 *        returns an honest empty profile.
 *
 *        This route reads the learner's own review history, so it requires a
 *        principal and refuses an anonymous caller with 401 instead of
 *        answering with an empty profile. The history itself is the install's
 *        review pool: `revlog` has no owner column, so the guard keeps
 *        anonymous callers out but does not partition one learner's rows from
 *        another's. Partitioning needs an owner column first, which is a
 *        schema change, not a route change.
 * POST → Evaluate explicitly supplied JOL trials (manual mode / parity).
 */
import { z } from 'zod'
import { inArray } from 'drizzle-orm'

import {
  evaluateMetacognitiveProfile,
  judgmentOfLearningFromRevlogRows,
} from '@learning-hub/core/metacognition'

import { toTrialMetacognitiveRecords } from '@learning-hub/core/metacognition/correction-crucible'
import { getRevlogTrialRows } from '@learning-hub/db/repos/cognitive-trials'
import { db } from '@/lib/db'
import { cards } from '@learning-hub/db/schema/01-content'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { writeScope } from '@/server/write-scope'
import { evaluateMetacognitiveCalibrationProfile } from '@learning-hub/core/metacognition/hypercorrection-engine.schema'
import { judgmentOfLearningSchema } from '@learning-hub/core/metacognition/metacognition.schema'
import { isCorrectGrade } from '@learning-hub/core/grades'

export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['cognitive.metacognition', 'content.read', 'study.state'],
} as const

const metacognitionInputSchema = z.object({
  trials: z.array(judgmentOfLearningSchema),
})

/** Held by the owner's session (`*`); a scoped API key holds it only if its scopes name it. */
const METACOGNITION_CAPABILITY = 'cognitive.metacognition'

/** GET /api/cognitive/metacognition — real calibration profile from revlog. */
export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'content.read' })
  requirePrincipal(req, { capability: METACOGNITION_CAPABILITY })
  // Shared repo query: undone reviews excluded, so every host derives the
  // same trials from the same effective history (packages/db repos/cognitive-trials).
  const rows = getRevlogTrialRows({ limit: 1000, scope: writeScope(principal) })

  const records = toTrialMetacognitiveRecords(rows)
  const profile = evaluateMetacognitiveCalibrationProfile(records)

  // Crucible drill list: cards whose most recent miss was committed with high
  // confidence — the Butterfield-Metcalfe high-value retest targets.
  const lastMissConfidence = new Map<number, 0 | 1>()
  for (const r of rows) {
    if (!isCorrectGrade(r.rating) && !lastMissConfidence.has(r.cardId)) {
      lastMissConfidence.set(r.cardId, r.confidence)
    }
  }
  const confidentMissIds = [...lastMissConfidence.entries()]
    .filter(([, conf]) => conf === 1)
    .map(([cardId]) => cardId)
    .slice(0, 10)

  const previewRows =
    confidentMissIds.length > 0
      ? db
          .select({ id: cards.id, type: cards.type, content: cards.content })
          .from(cards)
          .where(inArray(cards.id, confidentMissIds))
          .all()
      : []

  return Response.json({
    ok: true,
    profile,
    // The same rows the profile came from, in the shape a calibration card plots, so a caller can
    // draw the reader's own curve instead of a sample one.
    trials: judgmentOfLearningFromRevlogRows(rows),
    sampleSize: records.length,
    crucibleDrillIds: confidentMissIds,
    cruciblePreviews: previewRows,
  })
})

/** POST /api/cognitive/metacognition — evaluate explicit JOL trials. */
export const POST = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'study.state' })
  const { trials } = await readJson(req, metacognitionInputSchema)
  const report = evaluateMetacognitiveProfile(trials)
  return Response.json({ ok: true, report })
})
