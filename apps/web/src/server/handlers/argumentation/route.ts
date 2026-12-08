/**
 * @file apps/web/src/server/handlers/argumentation/route.ts
 * @description Runtime-neutral API handler for Claim-Evidence-Reasoning & Argumentation Studio.
 *
 * Implements:
 * - GET /api/argumentation — Retrieves canonical scientific debate cases.
 * - POST /api/argumentation — Evaluates argument submissions (CER, TAP levels, ERS),
 *                             generates Socratic counter-arguments, and exports calibrated
 *                             FSRS-6 review decks.
 *
 * Strictly adheres to AGENTS.md Rule 2 (runtime-neutral, zero node:* imports)
 * and Rule 5 (Zod validation at boundaries).
 */

import { z } from 'zod'
import {
  CANONICAL_SCIENTIFIC_DEBATES,
  CERArgumentSubmissionSchema,
  evaluateCERArgument,
  generateAdversarialCounterArgument,
  generateCERFSRSDeck,
} from '@learning-hub/core/argumentation'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['content.edit', 'content.read'],
} as const

const ArgumentationActionSchema = z.object({
  action: z
    .enum(['evaluate_argument', 'counter_argue', 'generate_deck'])
    .default('evaluate_argument'),
  debateId: z.string().default('debate-amoc-tipping'),
  selectedClaimId: z.string().optional(),
  claimStatement: z.string().optional(),
  selectedEvidenceIds: z.array(z.string()).optional(),
  userEvidenceSynthesis: z.string().optional(),
  selectedPrincipleIds: z.array(z.string()).optional(),
  userReasoningStatement: z.string().optional(),
  targetedCounterArgumentId: z.string().optional(),
  userRebuttalStatement: z.string().optional(),
  submission: CERArgumentSubmissionSchema.optional(),
})

/** One stored case by id. An unknown id is a 404, never a silent fallback (DIA-918). */
function resolveDebate(id: string) {
  const debate = CANONICAL_SCIENTIFIC_DEBATES.find((d) => d.id === id)
  if (!debate) throw new ApiError(404, `unknown debate case: ${id}`)
  return debate
}

/**
 * One submission, validated one way (DIA-918). A nested `submission` and a flat
 * body are parsed by the same CER schema, so a short claim statement or an empty
 * evidence list is rejected whichever shape the caller used. There are no canned
 * fallback sentences: an incomplete argument is a 400, not a pre-written one.
 */
function submissionFor(
  debate: (typeof CANONICAL_SCIENTIFIC_DEBATES)[number],
  body: z.infer<typeof ArgumentationActionSchema>,
) {
  if (body.submission) return body.submission
  const parsed = CERArgumentSubmissionSchema.safeParse({
    debateId: debate.id,
    selectedClaimId: body.selectedClaimId,
    claimStatement: body.claimStatement,
    selectedEvidenceIds: body.selectedEvidenceIds,
    userEvidenceSynthesis: body.userEvidenceSynthesis,
    selectedPrincipleIds: body.selectedPrincipleIds,
    userReasoningStatement: body.userReasoningStatement,
    userRebuttalStatement: body.userRebuttalStatement,
    targetedCounterArgumentId: body.targetedCounterArgumentId,
  })
  if (!parsed.success) {
    throw new ApiError(400, 'invalid argument submission', parsed.error.flatten())
  }
  return parsed.data
}

export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'content.read' })
  return Response.json({
    success: true,
    debates: CANONICAL_SCIENTIFIC_DEBATES,
  })
})

export const POST = withRoute(async (req) => {
  requirePrincipal(req, { capability: 'content.edit' })
  const body = await readJson(req, ArgumentationActionSchema)
  const debate = resolveDebate(body.debateId)

  if (body.action === 'counter_argue') {
    const claimId = body.selectedClaimId ?? debate.competingClaims[0]!.id
    const counter = generateAdversarialCounterArgument(debate, claimId)
    return Response.json({
      success: true,
      action: body.action,
      debateId: debate.id,
      counterArgument: counter,
    })
  }

  const submission = submissionFor(debate, body)
  const evaluation = evaluateCERArgument(debate, submission)

  if (body.action === 'generate_deck') {
    const deck = generateCERFSRSDeck(debate, submission, evaluation)
    // Every action answers with the same envelope (DIA-918): the deck travels
    // under `deck` as well, so a client no longer has to know which action
    // returns a bare body.
    // `deck` already carries debateId; naming it again would be overwritten by
    // the spread (TS2783), so the spread's value is the one kept.
    return Response.json({
      success: true,
      action: body.action,
      ...deck,
      deck,
    })
  }

  // Default: evaluate_argument
  return Response.json({
    success: true,
    action: body.action,
    debateId: debate.id,
    evaluation,
  })
})
