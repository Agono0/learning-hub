/**
 * Offline status honesty (spec 08 file 23, AMB-2306). One plain line, once per
 * screen, and nothing about the connection ever leaves the device.
 */

/** Rule 1: the four states, with a count of what is pending while syncing. */
export type Status =
  | { kind: 'online' }
  | { kind: 'offline' }
  | { kind: 'reconnecting' }
  | { kind: 'syncing'; pending: number }

/** Rule 3: plain words, never "network error" or "connection lost". */
export function statusText(status: Status): string {
  switch (status.kind) {
    case 'online':
      return 'Online.'
    case 'offline':
      return 'Offline, changes will sync.'
    case 'reconnecting':
      return 'Reconnecting.'
    case 'syncing':
      return `Syncing ${status.pending} item${status.pending === 1 ? '' : 's'}.`
  }
}

/** Rule 2 and rule 6: one line per screen, and none in shared space mode. */
export function statusVisible(sharedSpaceMode: boolean): boolean {
  return !sharedSpaceMode
}

/** Rule 4: no toast, no sound, no modal when the connection drops mid session. */
export function interruptOnDrop(): { toast: false; sound: false; modal: false } {
  return { toast: false, sound: false, modal: false }
}

/** Rule 5: a reconnect shows one line for five seconds and then nothing. */
export const RECONNECT_LINE_SECONDS = 5

export function reconnectLineVisible(secondsSinceReconnect: number): boolean {
  return secondsSinceReconnect >= 0 && secondsSinceReconnect < RECONNECT_LINE_SECONDS
}

/** Rule 7: connection status is never sent anywhere. */
export function statusSentToServer(): false {
  return false
}
