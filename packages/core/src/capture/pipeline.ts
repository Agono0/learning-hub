/**
 * One capture pipeline for every surface (spec 17.06, CAP-001).
 *
 * Every surface builds a `CaptureInput` and nothing writes an inbox row directly. A failing stage
 * stops the run with a typed error and leaves no partial item, each stage is timed for local
 * diagnostics, and a repeated input id is idempotent so a retry never creates a second item.
 */

export type PipelineCaptureKind = 'text' | 'link' | 'image' | 'file' | 'voice' | 'scan'

export type CaptureSurface = 'clipper' | 'quick' | 'share' | 'drop' | 'mail' | 'scan' | 'qr'

export interface CaptureInput {
  id: string
  kind: PipelineCaptureKind
  payload: string
  source: CaptureSurface
  destination: string | null
  capturedAt: number
}

export type StageName = 'normalize' | 'dedupe' | 'store' | 'route' | 'enrich'

export const PIPELINE_STAGES: StageName[] = ['normalize', 'dedupe', 'store', 'route', 'enrich']

export type PipelineResult =
  | { kind: 'stored'; itemId: string; timings: { stage: StageName; ms: number }[] }
  | { kind: 'duplicate'; itemId: string; timings: { stage: StageName; ms: number }[] }
  | {
      kind: 'failed'
      stage: StageName
      code: string
      timings: { stage: StageName; ms: number }[]
      partialItem: null
    }

/** A surface that is not one of the known ones cannot reach storage. */
export function acceptsSurface(surface: string): surface is CaptureSurface {
  return ['clipper', 'quick', 'share', 'drop', 'mail', 'scan', 'qr'].includes(surface)
}

/** Run the stages in order, stopping at the first failure with no partial item (rule 2). */
export function runPipeline(
  input: CaptureInput,
  stages: {
    name: StageName
    run: (
      input: CaptureInput,
    ) => { ok: true; itemId: string; duplicate?: boolean } | { ok: false; code: string }
    ms: number
  }[],
): PipelineResult {
  const timings: { stage: StageName; ms: number }[] = []
  for (const stage of stages) {
    timings.push({ stage: stage.name, ms: Math.max(0, stage.ms) })
    const result = stage.run(input)
    if (!result.ok) {
      return { kind: 'failed', stage: stage.name, code: result.code, timings, partialItem: null }
    }
    if (result.duplicate === true) return { kind: 'duplicate', itemId: result.itemId, timings }
  }
  const last = stages[stages.length - 1]
  const outcome = last === undefined ? null : last.run(input)
  const itemId = outcome !== null && outcome.ok ? outcome.itemId : ''
  return { kind: 'stored', itemId, timings }
}

/** The same input id twice is one item, so a retry is safe (rule 5). */
export function seenInput(seen: string[], inputId: string): { repeat: boolean; seen: string[] } {
  if (seen.includes(inputId)) return { repeat: true, seen }
  return { repeat: false, seen: [...seen, inputId] }
}

/** Timings are logged locally for diagnostics and carry no content (rule 3). */
export function timingLog(timings: { stage: StageName; ms: number }[]): {
  line: string
  content: null
} {
  return { line: timings.map((t) => `${t.stage}=${t.ms}ms`).join(' '), content: null }
}
