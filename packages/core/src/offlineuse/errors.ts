/**
 * What an action does when it needs the network and there is none (OFS-006).
 *
 * Two honest answers and nothing in between: the action is kept and will send itself later, or it is
 * refused with the reason. A reader is told which, how many actions are waiting, and hears it once
 * rather than once per failed request.
 *
 * The queue itself is `packages/core/src/offline/queue.ts`; this module decides what happens to an
 * action and what the interface says.
 *
 * What it does not do: it does not send, retry on a timer, or store anything.
 */

/** What kind of action it is, which decides whether it can wait. */
export type ActionKind = 'create' | 'edit' | 'delete' | 'read'

/** The decision for one action. */
export type OfflineDecision =
  | { outcome: 'queued'; reasonKey: string; retryOnReconnect: true }
  | { outcome: 'refused'; reasonKey: string; retryOnReconnect: false }

/**
 * Decide what happens to an action with no connection (rules 1 and 2).
 *
 * Writes are kept: a note written on a train is not lost because the tunnel came first. A read cannot
 * be kept, because there is nothing to keep, so it is refused with the reason instead of a spinner.
 */
export function decideOffline(kind: ActionKind): OfflineDecision {
  if (kind === 'read') {
    return {
      outcome: 'refused',
      reasonKey: 'a16.offline.errors.readNeedsNetwork',
      retryOnReconnect: false,
    }
  }
  return { outcome: 'queued', reasonKey: 'a16.offline.errors.willSend', retryOnReconnect: true }
}

/** What the outbox says while items wait (rule 4). */
export function outboxLabel(count: number): { key: string; params: { count: number } } {
  const safe = Math.max(0, Math.floor(count))
  return {
    key: safe === 1 ? 'a16.offline.errors.oneWaiting' : 'a16.offline.errors.manyWaiting',
    params: { count: safe },
  }
}

/**
 * Whether a new announcement is owed (rule 5).
 *
 * Twenty failed requests must not produce twenty announcements. The first failure announces, and the
 * rest are counted in the outbox label until the reader does something.
 */
export function shouldAnnounceFailure(previousAnnounced: boolean): boolean {
  return !previousAnnounced
}

/** True when the queue should be retried, which is on reconnect and never on a timer (rule 3). */
export function retryOnReconnect(decision: OfflineDecision, online: boolean): boolean {
  return decision.retryOnReconnect && online
}
