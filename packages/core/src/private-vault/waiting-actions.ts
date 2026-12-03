/**
 * What waits and what does not (ENC-432). Pure policy: the features that work with no
 * service, the ones that wait, and the waiting list that makes sure nothing is dropped.
 */

/** ENC-432 rule 1: the features that work with no service. */
export type LocalFeature =
  | 'unlock'
  | 'open-cached-item'
  | 'edit'
  | 'search-local-index'
  | 'compare-local-versions'
  | 'make-room'

export const LOCAL_FEATURES: readonly LocalFeature[] = [
  'unlock',
  'open-cached-item',
  'edit',
  'search-local-index',
  'compare-local-versions',
  'make-room',
]

/** ENC-432 rule 2: the features that wait for the service. */
export type WaitingFeature =
  | 'sync'
  | 'fetch-remote-item'
  | 'fetch-version-body'
  | 'share-with-someone-new'
  | 'change-vault-settings'

export const WAITING_FEATURES: readonly WaitingFeature[] = [
  'sync',
  'fetch-remote-item',
  'fetch-version-body',
  'share-with-someone-new',
  'change-vault-settings',
]

export type Feature = LocalFeature | WaitingFeature

export function featureState(feature: Feature): 'local' | 'waiting' {
  return (LOCAL_FEATURES as readonly string[]).includes(feature) ? 'local' : 'waiting'
}

/** ENC-432 rule 3: waiting is shown as waiting, never as failed. */
export function waitingIsFailure(): false {
  return false
}

/** ENC-432 rule 4: an item with unsent changes carries a marker. */
export function unsentMarker(): { template: 'privatevault.queue.unsent' } {
  return { template: 'privatevault.queue.unsent' }
}

export interface WaitingAction {
  action: WaitingFeature
  itemId: string | null
  /** Why it is still waiting, set only when a retry failed. */
  reason: string | null
}

export interface WaitingList {
  rows: WaitingAction[]
  /** ENC-432 rule 6: past the cap the oldest rows are summarised into a count. */
  summarised: number
}

/** ENC-432 rule 6: the waiting list holds this many rows before summarising. */
export const WAITING_LIST_CAP = 200

/** ENC-432 rules 5 and 6: the list stays visible and summarises past the cap. */
export function capWaitingList(rows: readonly WaitingAction[]): WaitingList {
  if (rows.length <= WAITING_LIST_CAP) return { rows: [...rows], summarised: 0 }
  const keep = rows.slice(rows.length - WAITING_LIST_CAP)
  return { rows: keep, summarised: rows.length - WAITING_LIST_CAP }
}

/** ENC-432 rule 7: success clears the entry, and a failure keeps it with its reason. */
export function afterAttempt(
  action: WaitingAction,
  ok: boolean,
  reason: string | null,
): WaitingAction | null {
  return ok ? null : { ...action, reason }
}
