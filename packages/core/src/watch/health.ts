/**
 * WFD-005: when the watch cannot work. Four reported cases, one line with a reason and one action,
 * retries backing off to one per hour after three failures, a pause that resumes without reimporting,
 * and a watch that has failed for seven days turning itself off (spec 17.12).
 */
export type WatchState = 'active' | 'paused' | 'failing' | 'off'
export type FailureKind =
  'folder_missing' | 'permission_revoked' | 'drive_unmounted' | 'folder_replaced_by_file'

export const HOUR_MS = 60 * 60 * 1000
export const SEVEN_DAYS_MS = 7 * 24 * HOUR_MS

export interface WatchHealth {
  state: WatchState
  failureCount: number
  lastErrorKind: FailureKind | null
  failingSince: number | null
}

export function healthyWatch(): WatchHealth {
  return { state: 'active', failureCount: 0, lastErrorKind: null, failingSince: null }
}

/** Rules 1 and 2: one line and one action per case. */
export function failureLine(kind: FailureKind): {
  message: string
  action: 'choose_folder_again' | 'pause'
} {
  switch (kind) {
    case 'folder_missing':
      return {
        message: 'The watched folder is no longer at this path.',
        action: 'choose_folder_again',
      }
    case 'permission_revoked':
      return { message: 'Access to the watched folder was revoked.', action: 'choose_folder_again' }
    case 'drive_unmounted':
      return { message: 'The drive holding the watched folder is not mounted.', action: 'pause' }
    case 'folder_replaced_by_file':
      return {
        message: 'A file now sits where the watched folder was.',
        action: 'choose_folder_again',
      }
  }
}

/** Rule 3: three failures, then one retry per hour. */
export function watchBackoffMs(failureCount: number): number {
  if (failureCount <= 0) return 0
  if (failureCount < 3) return failureCount * 5 * 60 * 1000
  return HOUR_MS
}

/** Rules 3, 4, 6 and 7: the state machine, including the single notification and the seven day stop. */
export function onScanFailure(
  health: WatchHealth,
  kind: FailureKind,
  now: number,
): { health: WatchHealth; notify: boolean; nextRetryAt: number | null } {
  if (health.state === 'off' || health.state === 'paused') {
    return { health, notify: false, nextRetryAt: null }
  }
  const failureCount = health.failureCount + 1
  const failingSince = health.failingSince ?? now
  const state: WatchState = now - failingSince >= SEVEN_DAYS_MS ? 'off' : 'failing'
  return {
    health: { state, failureCount, lastErrorKind: kind, failingSince },
    notify: health.failureCount === 0,
    nextRetryAt: state === 'off' ? null : now + watchBackoffMs(failureCount),
  }
}

/** Rules 4 and 5: a pause keeps records, and success resumes without touching imported items. */
export function onScanSuccess(health: WatchHealth): {
  health: WatchHealth
  reimports: 0
} {
  return {
    health: {
      state: health.state === 'paused' ? 'paused' : 'active',
      failureCount: 0,
      lastErrorKind: null,
      failingSince: null,
    },
    reimports: 0,
  }
}

export function pauseWatch(health: WatchHealth): WatchHealth {
  return { ...health, state: 'paused' }
}

/** Rule 5: a failure never deletes imported items. */
export function onFailureItems(): { deleted: 0 } {
  return { deleted: 0 }
}
