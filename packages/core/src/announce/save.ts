/** Connection change announcements (spec 16.52 LNS-002 rule 8). */

/**
 * One message per real change, and at most one per window, so a flapping link does not chatter.
 * The first reading only records the state and never speaks.
 */
export interface ConnectivityGate {
  /** Returns 'offline' or 'online' when it should be spoken, otherwise null. */
  change: (online: boolean, now: number) => 'offline' | 'online' | null
}

export function createConnectivityGate(windowMs = 10_000): ConnectivityGate {
  let last: boolean | null = null
  let spokeAt = Number.NEGATIVE_INFINITY
  return {
    change(online, now) {
      if (last === null) {
        last = online
        return null
      }
      if (last === online) return null
      last = online
      if (now - spokeAt < windowMs) return null
      spokeAt = now
      return online ? 'online' : 'offline'
    },
  }
}
