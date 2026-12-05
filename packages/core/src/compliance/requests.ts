/**
 * A deletion request that meets a hold (spec 11.33, PRM-376).
 *
 * The request is answered honestly and partly fulfilled: everything outside the hold is deleted,
 * the held part is refused and the person is told why. The rules this module holds:
 *
 * - The request is recorded with its scope and the holds that blocked it (rule 1).
 * - Items outside every hold are removed (rule 2).
 * - The response names the matter references and a legal obligation, and never the requester (rule 3).
 * - Release never replays the request; the person is told they may ask again (rule 4).
 * - Consent cannot waive a hold, and the response says so once (rule 5).
 */

import { holdsOn, type Hold, type HoldItem } from './holds'

export interface DeletionRequest {
  readonly id: string
  readonly subjectId: string
  readonly workspaceId: string
  readonly scopeItemIds: readonly string[]
  readonly requestedAt: number
}

export interface DeletionRequestRecord {
  readonly requestId: string
  readonly deletedIds: readonly string[]
  readonly heldIds: readonly string[]
  readonly blockedByHoldIds: readonly string[]
  readonly replayable: false
}

export interface DeletionResponse {
  readonly kind: 'partial' | 'complete'
  readonly deletedCount: number
  readonly heldCount: number
  readonly matterRefs: readonly string[]
  readonly reason: 'legal_obligation' | null
  readonly requesterNamed: false
  readonly consentCanWaive: false
  /** Set once, on the first response that mentions a hold. */
  readonly consentNotice: string | null
}

export function answerDeletionRequest(
  request: DeletionRequest,
  items: readonly HoldItem[],
  holds: readonly Hold[],
): { record: DeletionRequestRecord; response: DeletionResponse } {
  const inScope = items.filter((item) => request.scopeItemIds.includes(item.id))
  const deletedIds: string[] = []
  const heldIds: string[] = []
  const blockedBy = new Set<string>()
  const matterRefs = new Set<string>()

  for (const item of inScope) {
    const blocking = holdsOn(item, holds)
    if (blocking.length === 0) {
      deletedIds.push(item.id)
    } else {
      heldIds.push(item.id)
      for (const hold of blocking) {
        blockedBy.add(hold.id)
        matterRefs.add(hold.matterRef)
      }
    }
  }

  const held = heldIds.length > 0
  return {
    record: {
      requestId: request.id,
      deletedIds,
      heldIds,
      blockedByHoldIds: [...blockedBy],
      replayable: false,
    },
    response: {
      kind: held ? 'partial' : 'complete',
      deletedCount: deletedIds.length,
      heldCount: heldIds.length,
      matterRefs: [...matterRefs],
      reason: held ? 'legal_obligation' : null,
      requesterNamed: false,
      consentCanWaive: false,
      consentNotice: held
        ? 'A legal obligation applies to the held part, and it cannot be waived by consent.'
        : null,
    },
  }
}

/**
 * After a release the earlier request is not run again (rule 4). The person is told they may
 * ask again, because a year-old request may no longer be what they want.
 */
export function afterRelease(record: DeletionRequestRecord): { replayed: false; notice: 'may_ask_again' } {
  void record
  return { replayed: false, notice: 'may_ask_again' }
}
