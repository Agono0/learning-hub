/**
 * Space and the write queue (ENC-417). Pure policy: the queue loses last because unsent writes
 * exist nowhere else, a space blocked add is reported rather than dropped, and no queued write
 * is ever trimmed to fit.
 */

/** ENC-417 rule 2: what is reduced first when room is short. */
export type SpaceReduction = 'decrypted-cache' | 'version-history'

export const SPACE_REDUCTION_ORDER: readonly SpaceReduction[] = [
  'decrypted-cache',
  'version-history',
]

/** The queue is never in the reduction order, because it is the only copy of an unsent write. */
export function queueIsReduced(): false {
  return false
}

/** ENC-417 rule 1: the floor counts the store and the queue together. */
export function floorCountsStoreAndQueue(storeBytes: number, queueBytes: number): number {
  return Math.max(0, storeBytes) + Math.max(0, queueBytes)
}

export interface UnsentWrite {
  kind: 'unsent-write'
  reason: 'space'
  template: 'vault.queue.space-blocked'
}

/** ENC-417 rule 3: a space blocked add is reported, never silently dropped. */
export function queueAddBlockedBySpace(): UnsentWrite {
  return { kind: 'unsent-write', reason: 'space', template: 'vault.queue.space-blocked' }
}

/** ENC-417 rule 4: the recovery view stays available while the device is short of room. */
export function recoveryViewAvailable(shortOfRoom: boolean): true {
  void shortOfRoom
  return true
}

/** ENC-417 rule 5: the floor and the queue cap are shown together in one panel. */
export function limitsPanel(
  floorBytes: number,
  queueCapBytes: number,
): {
  floorBytes: number
  queueCapBytes: number
} {
  return { floorBytes: Math.max(0, floorBytes), queueCapBytes: Math.max(0, queueCapBytes) }
}

/** ENC-417 rule 6: a queued write is never trimmed to fit. */
export function trimsQueuedWrite(): false {
  return false
}

/** ENC-417 rule 7: the competition is reported once per session, not on every save. */
export function queueNoticeDue(alreadyShownThisSession: boolean): boolean {
  return !alreadyShownThisSession
}
