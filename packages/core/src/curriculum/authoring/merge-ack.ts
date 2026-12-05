/**
 * Learner-progress acknowledgement before a three-way merge applies (LMS-279).
 *
 * `lessonProgressImpact` already lists the lessons a merge removes or moves. This module turns
 * that list into a gate: the merge may not be applied until the author acknowledges exactly the
 * impact that was shown. If the merge result changes after the acknowledgement, the old
 * acknowledgement no longer matches and the gate closes again.
 */
import { hashString } from '../../math'

export interface ProgressAckState {
  /** Impact lines the merge would cause. Empty means no gate. */
  impact: string[]
  /** Fingerprint of the impact; the acknowledgement must carry it back. */
  fingerprint: string
  required: boolean
}

export interface ProgressAck {
  fingerprint: string
  /** ISO time the author acknowledged. Kept for the history, never compared. */
  at: string
}

/** Stable fingerprint of an impact list: order and duplicates do not matter. */
export function impactFingerprint(impact: readonly string[]): string {
  const sorted = [...new Set(impact)].sort()
  return `${sorted.length}:${hashString(sorted.join('\n')).toString(36)}`
}

export function progressAckState(impact: readonly string[]): ProgressAckState {
  const unique = [...new Set(impact)]
  return { impact: unique, fingerprint: impactFingerprint(unique), required: unique.length > 0 }
}

export type AckVerdict = { ok: true } | { ok: false; reason: 'missing' | 'stale'; message: string }

/** May the merge be applied? */
export function checkProgressAck(
  impact: readonly string[],
  ack: ProgressAck | null | undefined,
): AckVerdict {
  const state = progressAckState(impact)
  if (!state.required) return { ok: true }
  if (!ack)
    return {
      ok: false,
      reason: 'missing',
      message: `This merge changes learner progress on ${state.impact.length} lesson(s). Read the list and acknowledge it first.`,
    }
  if (ack.fingerprint !== state.fingerprint)
    return {
      ok: false,
      reason: 'stale',
      message:
        'The merge changed after you acknowledged it. Read the new list and acknowledge it again.',
    }
  return { ok: true }
}

/** Build an acknowledgement for the impact the author is looking at. */
export function acknowledgeProgress(impact: readonly string[], now: Date): ProgressAck {
  return { fingerprint: impactFingerprint(impact), at: now.toISOString() }
}
