/**
 * What counts toward a quota (QCT-001 and QCT-002, spec 15.109).
 *
 * A unit of work counts when it started, never when it was merely asked for. This module holds the one
 * stated answer for every metered limit (its start line, one sentence for the help text) and the decision
 * for each edge where a person would feel cheated: refused runs, mid-run failures, replays, export jobs,
 * writes refused by a limit, and API calls the platform refused. Pure; the meters call `quotaDelta`.
 */

import { METERS } from './meter'

/** One sentence per metered limit, shown wherever the limit is explained (QCT-001 rule 5). */
export const START_LINES: Readonly<Record<string, string>> = {
  ai_requests_monthly:
    'A request counts once it is served; one refused for a bad input never counts.',
  hosted_storage_bytes:
    'Bytes count when a write lands and are released when the content is deleted.',
  published_pages:
    'A page counts while it is published; publishing it again does not count it twice.',
  automation_runs_monthly:
    'A run counts when its first action starts; a run refused before it starts never counts.',
  saved_search_runs_monthly:
    'A run counts once it is served; the attempt the cap refuses never counts against it.',
  workspace_seats:
    'A seat counts while a member is billable, and stops counting when they are not.',
}

/** The start line for a limit, or null when the limit is not metered (a test pins that none is missing). */
export function startLineFor(limitKey: string): string | null {
  return START_LINES[limitKey] ?? null
}

/** Meters that have no start line yet; empty when the help text covers every meter. */
export function metersWithoutStartLine(): string[] {
  return METERS.filter((m) => !START_LINES[m.limitKey]).map((m) => m.limitKey)
}

export type QuotaEvent =
  | {
      kind: 'automation-run'
      stage:
        | 'requested'
        | 'refused-before-start'
        | 'first-action-started'
        | 'failed-mid-run'
        | 'replayed'
      /** True when this run already moved the meter (a replay is the same run continuing). */
      alreadyCounted?: boolean
    }
  | {
      kind: 'export-job'
      stage: 'requested' | 'refused-before-render' | 'render-started' | 'failed-after-render-start'
      alreadyCounted?: boolean
    }
  | { kind: 'write'; refusedByLimit: boolean }
  | {
      kind: 'api-call'
      outcome: 'served' | 'rate-limited' | 'bad-credential' | 'malformed-body' | 'unknown-route'
    }

export interface QuotaDecision {
  /** How far the meter moves for this event: 0 or 1. */
  delta: 0 | 1
  reason: string
}

const NONE = (reason: string): QuotaDecision => ({ delta: 0, reason })
const ONE = (reason: string): QuotaDecision => ({ delta: 1, reason })

export function quotaDelta(event: QuotaEvent): QuotaDecision {
  switch (event.kind) {
    case 'automation-run':
      switch (event.stage) {
        case 'requested':
          return NONE('a run asked for but not started does not count')
        case 'refused-before-start':
          return NONE(
            'a run refused before starting never counts, and the history shows the refusal',
          )
        case 'first-action-started':
          return event.alreadyCounted
            ? NONE('this run already counted')
            : ONE('the first action started')
        case 'failed-mid-run':
          return NONE('a run that started and failed counted once, at its start')
        case 'replayed':
          return NONE('a dead-letter replay is the same run continuing and never counts again')
      }
      break
    case 'export-job':
      switch (event.stage) {
        case 'requested':
          return NONE('an export counts when rendering starts, not at request time')
        case 'refused-before-render':
          return NONE('a job that never reached rendering leaves no partial count')
        case 'render-started':
          return event.alreadyCounted ? NONE('this job already counted') : ONE('rendering started')
        case 'failed-after-render-start':
          return NONE(
            'the charge is for the render attempt: a failure after start keeps it and refunds nothing',
          )
      }
      break
    case 'write':
      return event.refusedByLimit
        ? NONE('a write refused by the limit itself is never charged')
        : ONE('the write landed')
    case 'api-call':
      switch (event.outcome) {
        case 'served':
          return ONE('a served call counts')
        case 'rate-limited':
          return ONE('a call refused by the rate limit counts toward the window it hit')
        case 'bad-credential':
          return NONE('a call refused for a bad or revoked key never counts')
        case 'malformed-body':
          return NONE('a malformed body is a client bug, not usage')
        case 'unknown-route':
          return NONE('an unknown route is a client bug, not usage')
      }
  }
}

/** The three API counting lines, stated together in the quota documentation (QCT-002 rule 4). */
export const API_COUNTING_LINES: readonly string[] = [
  'A call refused by the rate limit counts toward the window it hit.',
  'A call refused for a bad or revoked key never counts.',
  'A call refused for a malformed body or an unknown route never counts.',
]
