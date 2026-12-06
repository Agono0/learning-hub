/**
 * @file capability-probe.ts
 * @description OI-D4 (spec 23, original ideas): the capability probe records
 * what it actually found, and a missing capability selects a documented
 * fallback (AC-07).
 *
 * A Tauri build inherits the OS WebView, so the app cannot assume every
 * platform supports bidi isolates, font mark positioning, or input composition
 * events. The probe measures each capability, reports the boolean per
 * capability, and selects the fallback the missing one documents. The report
 * is what the diagnostics surface shows; a capability absent from the report
 * is a bug, not a pass.
 *
 * Pure, no I/O: the caller (the diagnostics page) supplies the measurements.
 */

export const TEXT_CAPABILITY_IDS = [
  'bidi-isolates',
  'font-mark-positioning',
  'input-composition-events',
] as const
export type TextCapabilityId = (typeof TEXT_CAPABILITY_IDS)[number]

/** What the runtime was asked and found. null means not measured, never true. */
export interface TextCapabilityReadings {
  'bidi-isolates': boolean | null
  'font-mark-positioning': boolean | null
  'input-composition-events': boolean | null
}

export interface TextCapabilityResult {
  id: TextCapabilityId
  /** What the probe found; null when the runtime could not measure it. */
  supported: boolean | null
  detail: string
}

export interface TextProbeReport {
  runtime: string
  capturedAt: string
  capabilities: TextCapabilityResult[]
}

const DETAILS: Record<TextCapabilityId, string> = {
  'bidi-isolates':
    'FSI/PDI isolate handling: a Latin run inside Arabic is wrapped in an isolate, not an embedding',
  'font-mark-positioning':
    'GPOS mark-to-base attachment: whether the font can place larger marks without clipping',
  'input-composition-events':
    'compositionstart/compositionend: whether mark-before-base input can be intercepted at composition end',
}

/**
 * Builds the probe report from measured readings. Every capability is listed,
 * measured or not: an absent row would read as a pass.
 */
export function buildProbeReport(
  readings: TextCapabilityReadings,
  runtime: string,
  capturedAt: string,
): TextProbeReport {
  return {
    runtime,
    capturedAt,
    capabilities: TEXT_CAPABILITY_IDS.map((id) => ({
      id,
      supported: readings[id],
      detail: DETAILS[id],
    })),
  }
}

export interface TextCapabilityFallback {
  capability: TextCapabilityId
  /** The documented fallback the app switches to. */
  fallback: string
}

const FALLBACKS: Record<TextCapabilityId, string> = {
  'bidi-isolates':
    'wrap segments in embeddings with explicit LRM/RLM boundaries instead of isolates',
  'font-mark-positioning':
    'clamp the mark scale to the font maximum and grow the line height instead',
  'input-composition-events':
    'accept the raw sequence and repair order on commit instead of intercepting composition',
}

/**
 * The fallback each missing capability selects. A capability that measured
 * true selects none; one that could not be measured is reported without a
 * fallback decision, so the diagnostics surface shows it as unknown rather
 * than silently assuming support.
 */
export function selectTextFallbacks(report: TextProbeReport): TextCapabilityFallback[] {
  const out: TextCapabilityFallback[] = []
  for (const capability of report.capabilities) {
    if (capability.supported === false) {
      out.push({ capability: capability.id, fallback: FALLBACKS[capability.id] })
    }
  }
  return out
}

export interface TextProbeDiagnostics {
  runtime: string
  capturedAt: string
  rows: {
    capability: TextCapabilityId
    state: 'supported' | 'missing' | 'unknown'
    fallback?: string
  }[]
}

/** The diagnostics payload: one row per capability, with the fallback in use. */
export function textProbeDiagnostics(report: TextProbeReport): TextProbeDiagnostics {
  const fallbacks = new Map(selectTextFallbacks(report).map((f) => [f.capability, f.fallback]))
  return {
    runtime: report.runtime,
    capturedAt: report.capturedAt,
    rows: report.capabilities.map((c) => {
      const fallback = fallbacks.get(c.id)
      return {
        capability: c.id,
        state: c.supported === true ? 'supported' : c.supported === false ? 'missing' : 'unknown',
        ...(fallback !== undefined ? { fallback } : {}),
      }
    }),
  }
}
