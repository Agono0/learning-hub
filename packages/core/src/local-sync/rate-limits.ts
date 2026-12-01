/**
 * Per-peer session rate limits (spec 26-local-sync LSYN-061 rules 1 to 4).
 *
 * One aggressive peer must never slow the others down, so every limit here is per pair and
 * nothing is global (rule 4). Within a pair: one active session at a time, at most one re-request
 * per minute after a completed session (rule 1), and the cooldown from LSYN-052 rule 3 after a
 * failed one (rule 2). The exception is the user's own device: a manual, user-initiated sync
 * overrides the peer-side limits (rule 3), because the person holding the device is the authority
 * on it.
 *
 * Timestamps live in memory, per the spec's data note: a restart is a fresh budget, which is the
 * right trade for a limit whose job is to stop a loop, not to punish a peer.
 */

/** A peer may re-request a session this long after the previous one completed (rule 1). */
export const PEER_SESSION_INTERVAL_MS = 60_000

/** Cooldown after a failed session, unless the caller passes the value from LSYN-052 (rule 2). */
export const PEER_FAILURE_COOLDOWN_MS = 30_000

export type PeerLimitReason =
  | 'allowed'
  | 'session_active'
  | 'too_soon_after_completion'
  | 'failure_cooldown'
  | 'manual_override'

export interface PeerLimitVerdict {
  allowed: boolean
  reason: PeerLimitReason
  /** How long until the peer may try again; 0 when allowed. */
  retryAfterMs: number
}

interface PeerState {
  active: boolean
  completedAt?: number
  failedAt?: number
  failureCooldownMs?: number
}

/**
 * The limiter for one device's inbound sessions. One instance per device; every pair has its own
 * state inside it, so pairs cannot starve each other.
 */
export class PeerSessionLimiter {
  private readonly peers = new Map<string, PeerState>()

  private state(peerId: string): PeerState {
    const existing = this.peers.get(peerId)
    if (existing) return existing
    const fresh: PeerState = { active: false }
    this.peers.set(peerId, fresh)
    return fresh
  }

  /**
   * Whether this peer may start a session now. `manual` is the user pressing sync on this device,
   * which overrides the timing limits but never starts a second session while one is active.
   */
  canStart(peerId: string, now: number, options: { manual?: boolean } = {}): PeerLimitVerdict {
    const state = this.state(peerId)
    if (state.active) {
      return { allowed: false, reason: 'session_active', retryAfterMs: 0 }
    }
    const failedAt = state.failedAt
    if (failedAt !== undefined) {
      const cooldown = state.failureCooldownMs ?? PEER_FAILURE_COOLDOWN_MS
      const remaining = failedAt + cooldown - now
      if (remaining > 0 && !options.manual) {
        return { allowed: false, reason: 'failure_cooldown', retryAfterMs: remaining }
      }
    }
    const completedAt = state.completedAt
    if (completedAt !== undefined) {
      const remaining = completedAt + PEER_SESSION_INTERVAL_MS - now
      if (remaining > 0) {
        if (!options.manual) {
          return { allowed: false, reason: 'too_soon_after_completion', retryAfterMs: remaining }
        }
        return { allowed: true, reason: 'manual_override', retryAfterMs: 0 }
      }
    }
    return { allowed: true, reason: 'allowed', retryAfterMs: 0 }
  }

  /** Marks the session active; call only after {@link canStart} allowed it. */
  begin(peerId: string): void {
    const state = this.state(peerId)
    state.active = true
  }

  /** Records a completed session, which starts the one-minute interval (rule 1). */
  complete(peerId: string, now: number): void {
    const state = this.state(peerId)
    state.active = false
    state.completedAt = now
    state.failedAt = undefined
  }

  /** Records a failed session, which starts the cooldown (rule 2). */
  fail(peerId: string, now: number, cooldownMs: number = PEER_FAILURE_COOLDOWN_MS): void {
    const state = this.state(peerId)
    state.active = false
    state.failedAt = now
    state.failureCooldownMs = cooldownMs
  }

  /** Drops all state for a peer, e.g. when it is unpaired. */
  forget(peerId: string): void {
    this.peers.delete(peerId)
  }

  /** Peers that currently hold an active session, for the status UI. */
  activePeers(): string[] {
    return [...this.peers.entries()]
      .filter(([, state]) => state.active)
      .map(([peer]) => peer)
      .sort()
  }
}
