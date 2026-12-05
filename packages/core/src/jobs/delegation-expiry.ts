/**
 * The expiry pass for acting-for grants (spec 11.39, PRM-436).
 *
 * This is a pure runner. It takes the grants as data, returns the notices to send and the grants
 * with their new state, and writes nothing. Scheduling and the write path are not wired here; a
 * later part of the spec connects them. The rules this module holds:
 *
 * - Each person gets each notice once. The sent flags are carried forward.
 * - A grant that has passed its end becomes expired.
 * - An expired grant is archived only after the 30 day keep window.
 */

import { expiryStep, shouldArchive, type Delegation } from '../permissions/delegation'

export interface ExpiryNotice {
  readonly delegationId: string
  readonly kind: 'before_end' | 'at_end'
  readonly toIds: readonly string[]
}

export interface ExpiryPassResult {
  readonly delegations: readonly Delegation[]
  readonly notices: readonly ExpiryNotice[]
  readonly archivedIds: readonly string[]
}

export function runDelegationExpiry(delegations: readonly Delegation[], now: number): ExpiryPassResult {
  const notices: ExpiryNotice[] = []
  const archivedIds: string[] = []
  const next: Delegation[] = []

  for (const delegation of delegations) {
    if (shouldArchive(delegation, now)) {
      archivedIds.push(delegation.id)
      continue
    }
    const step = expiryStep(delegation, now)
    for (const kind of step.notices) {
      notices.push({
        delegationId: delegation.id,
        kind,
        toIds: [delegation.delegatorId, delegation.delegateId],
      })
    }
    next.push({
      ...delegation,
      status: step.status,
      noticesSent: step.noticesSent,
    })
  }

  return { delegations: next, notices, archivedIds }
}
