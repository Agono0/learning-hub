/**
 * @file apps/web/src/lib/review-load-telemetry.ts
 * @description The review page's background cognitive-load post (CLO-102). Kept out of the page so the
 * reply shape and the "never interrupt grading" rule are testable without rendering the page.
 */
import type { FlowZone } from '@learning-hub/core/cognitive-load/index'

/** What `POST /api/cognitive/load` replies with (the stored-telemetry route, not the studio route). */
export interface LoadTelemetryReply {
  ok: boolean
  evaluation?: {
    flowZone: FlowZone
    interventionSuggestion?: string
  }
}

export interface FlowAlert {
  zone: 'overload'
  message: string
}

/** The sender seam: the page passes `apiSend`, tests pass a stub. */
export type LoadTelemetrySender = (
  path: '/api/cognitive/load',
  method: 'POST',
  body: Record<string, unknown>,
) => Promise<LoadTelemetryReply>

/** Grade-1 results among the last five cards: the error burst the route reads. */
export function recentErrorCount(results: ReadonlyArray<{ grade: number }>): number {
  return results.slice(-5).filter((r) => r.grade === 1).length
}

/**
 * Posts one answer's timing and returns the banner to show, or null. Only an `overload` zone that
 * carries suggestion text shows a banner. A failed post resolves to null: grading must never be
 * interrupted by telemetry.
 */
export async function reportLoad(
  send: LoadTelemetrySender,
  input: { cardId: number; responseLatencyMs: number; results: ReadonlyArray<{ grade: number }> },
): Promise<FlowAlert | null> {
  try {
    const res = await send('/api/cognitive/load', 'POST', {
      cardId: input.cardId,
      responseLatencyMs: input.responseLatencyMs,
      recentErrorCount: recentErrorCount(input.results),
    })
    const evaluation = res?.evaluation
    if (evaluation?.flowZone === 'overload' && evaluation.interventionSuggestion) {
      return { zone: 'overload', message: evaluation.interventionSuggestion }
    }
    return null
  } catch {
    return null
  }
}
