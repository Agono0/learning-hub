/**
 * Completion and failure messages for a sync session (spec 26-local-sync-device-discovery LSYN-037).
 *
 * The result is a set of message keys and plain counts. It never carries an address, a port, a
 * device name or raw error text (rule 4), so whatever the UI renders cannot leak them. The stage is
 * named in plain words through a key, and the retry decision follows the session error policy, except
 * that a merge failure never retries automatically (rule 3).
 */
import {
  failureStageFor,
  retryPolicyFor,
  type LocalSessionErrorCode,
  type SessionFailureStage,
} from './errors'
import type { SessionSummary } from './session'

export type OutcomeRetry = 'none' | 'automatic' | 'after-resolve'

export interface SyncOutcomeSuccess {
  kind: 'success'
  titleKey: 'sync.outcome.done.title'
  /** Counts for the toast body. Plain numbers only. */
  counts: { inserted: number; updated: number; tombstoned: number; cardsToReplay: number }
}

export interface SyncOutcomeFailure {
  kind: 'failure'
  titleKey: 'sync.outcome.failed.title'
  stage: SessionFailureStage
  /** Key of the plain-words stage line, for example "The transfer stopped part way". */
  stageKey: `sync.outcome.stage.${SessionFailureStage}`
  retry: OutcomeRetry
  /** The member may try again by hand in every failure case. */
  manualRetryAllowed: true
}

export type SyncOutcome = SyncOutcomeSuccess | SyncOutcomeFailure

export function outcomeForSuccess(summary: SessionSummary): SyncOutcomeSuccess {
  return {
    kind: 'success',
    titleKey: 'sync.outcome.done.title',
    counts: {
      inserted: nonNegative(summary.inserted),
      updated: nonNegative(summary.updated),
      tombstoned: nonNegative(summary.tombstoned),
      cardsToReplay: nonNegative(summary.cardsToReplay),
    },
  }
}

/**
 * Failure outcome for a session code. Merge-stage failures come from the merge adapter, so the
 * caller passes `stageOverride: 'merge'` and the retry is forced to `none` (LSYN-037 rule 3).
 */
export function outcomeForFailure(
  code: LocalSessionErrorCode,
  options: { stageOverride?: 'merge' } = {},
): SyncOutcomeFailure {
  const stage: SessionFailureStage = options.stageOverride ?? failureStageFor(code)
  let retry: OutcomeRetry
  if (stage === 'merge') {
    retry = 'none'
  } else {
    const policy = retryPolicyFor(code)
    retry = policy === 'retry' ? 'automatic' : policy === 'after-resolve' ? 'after-resolve' : 'none'
  }
  return {
    kind: 'failure',
    titleKey: 'sync.outcome.failed.title',
    stage,
    stageKey: `sync.outcome.stage.${stage}`,
    retry,
    manualRetryAllowed: true,
  }
}

function nonNegative(n: number): number {
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : 0
}
