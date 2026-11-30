/**
 * Sync status indicator state (spec PGS-350). Pure reducer: events in, state out.
 * Times are passed in by the caller, so tests need no clock.
 */

/** Show Saving only when an acknowledgement takes longer than this (rule 2, proposal). */
export const SAVING_SHOW_AFTER_MS = 800
/** Retry delays after a failed save (rule 5, proposal). */
export const SAVE_RETRY_DELAYS_MS = [1000, 3000, 9000] as const
/** Two failed network checks within this window mean offline (rule 3, proposal). */
export const OFFLINE_WINDOW_MS = 5000

export type SyncIndicator = 'saved' | 'saving' | 'offline' | 'conflict' | 'error'

export interface SyncState {
  /** Edits not yet acknowledged by the server. */
  pending: number
  /** Epoch ms when the oldest unacknowledged edit was sent, or null. */
  sendingSince: number | null
  /** Failed save attempts for the current edit. */
  failures: number
  /** Epoch ms of recent failed network checks. */
  netFailures: number[]
  conflict: boolean
  lastSavedAt: number | null
}

export const initialSyncState: SyncState = {
  pending: 0,
  sendingSince: null,
  failures: 0,
  netFailures: [],
  conflict: false,
  lastSavedAt: null,
}

export type SyncEvent =
  | { type: 'edit'; at: number }
  | { type: 'ack'; at: number; remaining?: number }
  | { type: 'save-failed'; at: number }
  | { type: 'network-check'; at: number; ok: boolean }
  | { type: 'conflict' }
  | { type: 'conflict-resolved' }
  | { type: 'retry'; at: number }

export function reduceSync(s: SyncState, e: SyncEvent): SyncState {
  switch (e.type) {
    case 'edit':
      return { ...s, pending: s.pending + 1, sendingSince: s.sendingSince ?? e.at }
    case 'ack': {
      const pending = e.remaining ?? Math.max(0, s.pending - 1)
      return {
        ...s,
        pending,
        failures: 0,
        sendingSince: pending > 0 ? e.at : null,
        lastSavedAt: e.at,
      }
    }
    case 'save-failed':
      return { ...s, failures: s.failures + 1 }
    case 'network-check': {
      if (e.ok) return { ...s, netFailures: [] }
      const recent = [...s.netFailures, e.at].filter((t) => e.at - t <= OFFLINE_WINDOW_MS)
      return { ...s, netFailures: recent }
    }
    case 'conflict':
      return { ...s, conflict: true }
    case 'conflict-resolved':
      return { ...s, conflict: false }
    case 'retry':
      return { ...s, failures: 0, sendingSince: s.pending > 0 ? e.at : null }
  }
}

/** Backoff for the next retry, or null when the retries are spent (error). */
export function nextRetryDelay(failures: number): number | null {
  return failures < SAVE_RETRY_DELAYS_MS.length ? SAVE_RETRY_DELAYS_MS[failures]! : null
}

/** The word to show. Error wins, then conflict, then offline, then saving, else saved. */
export function indicatorFor(s: SyncState, now: number): SyncIndicator {
  if (s.failures >= SAVE_RETRY_DELAYS_MS.length) return 'error'
  if (s.conflict) return 'conflict'
  if (s.netFailures.length >= 2) return 'offline'
  if (s.pending > 0 && s.sendingSince !== null && now - s.sendingSince > SAVING_SHOW_AFTER_MS)
    return 'saving'
  return 'saved'
}

/** Politeness of the live region announcement: error is assertive (rule 7). */
export function announcePoliteness(i: SyncIndicator): 'polite' | 'assertive' {
  return i === 'error' ? 'assertive' : 'polite'
}

/** Icon and word for each state so color is never alone (rule 8). */
export const INDICATOR_PARTS: Record<SyncIndicator, { icon: string; wordKey: string }> = {
  saved: { icon: 'check', wordKey: 'sync.saved' },
  saving: { icon: 'spinner', wordKey: 'sync.saving' },
  offline: { icon: 'cloud-off', wordKey: 'sync.offline' },
  conflict: { icon: 'git-merge', wordKey: 'sync.conflict' },
  error: { icon: 'alert', wordKey: 'sync.error' },
}
