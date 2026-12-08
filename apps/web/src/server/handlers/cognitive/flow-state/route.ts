/**
 * /api/cognitive/flow-state — Flow State & Ultradian Rhythm session assessment.
 *
 * GET  → Quick assessment of current focus block and ultradian phase.
 * POST → Evaluate session telemetry (accuracy, latency, strain) for flow zone & recommendations.
 */
import { z } from 'zod'
import { evaluateFlowState, sessionTelemetrySchema } from '@learning-hub/core/flow'
import { readJson, readQuery, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['content.read', 'study.state'],
} as const

const flowQuerySchema = z.object({
  elapsedMinutes: z.coerce.number().min(0).default(0),
  // Required, with no default: a default accuracy is a number nobody measured, and a caller that
  // cannot state one should be refused rather than served a plausible guess.
  accuracy: z.coerce.number().min(0).max(1),
})

export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'content.read' })
  const { elapsedMinutes, accuracy } = readQuery(req, flowQuerySchema)
  // Only what the caller stated: no latency, no card count, nothing invented to fill the shape.
  const evaluation = evaluateFlowState({ accuracy, elapsedFocusMinutes: elapsedMinutes })

  return Response.json({ ok: true, flow: evaluation })
})

export const POST = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'study.state' })
  const body = await readJson(req, sessionTelemetrySchema)
  const evaluation = evaluateFlowState(body)

  return Response.json({ ok: true, flow: evaluation })
})
