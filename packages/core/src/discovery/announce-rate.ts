/**
 * Advertisement rate limiting (spec 26-local-sync DISC-061 rules 1 to 4).
 *
 * A device that announces itself too often floods a small network and burns battery, so the
 * budget is fixed: never faster than RFC 6762 allows, and every change-driven re-announcement is
 * coalesced into one burst per window (rule 2). A setting the user toggles repeatedly is the
 * common case that would otherwise produce a burst per toggle (rule 3), and duty-cycled
 * background scanning must never cause an announcement at all (rule 4).
 *
 * The coalescer holds timestamps in memory only; a restart is a fresh budget.
 */

/** Minimum gap between announcement bursts (rule 2, proposal). */
export const ANNOUNCEMENT_COALESCE_MS = 5_000

/** The RFC floor between two unsolicited announcements. */
export const RFC_ANNOUNCE_FLOOR_MS = 1_000

/** Where an announcement request came from. */
export type AnnouncementSource = 'startup' | 'setting_change' | 'name_change' | 'background_scan'

export interface AnnouncementDecision {
  /** True when the caller should announce right now. */
  announceNow: boolean
  /** When the coalesced burst will fire, when it is deferred. */
  scheduleAt?: number
  /** Why, for the caller's log and for tests. */
  reason: 'first_burst' | 'coalesced' | 'flapping_coalesced' | 'background_scan_ignored'
}

/**
 * Coalesces change-driven announcements (rules 2 to 4). One instance per device: it is the only
 * place that knows when the last burst went out.
 */
export class AnnouncementCoalescer {
  private lastBurstAt: number | null = null
  private pendingChanges = 0

  /**
   * Asks to announce. A background-scan source is ignored outright (rule 4); everything else is
   * coalesced into at most one burst per window, however many changes arrive inside it (rule 3).
   */
  request(source: AnnouncementSource, now: number): AnnouncementDecision {
    if (source === 'background_scan') {
      return { announceNow: false, reason: 'background_scan_ignored' }
    }
    const last = this.lastBurstAt
    const gap = last === null ? Infinity : now - last
    if (gap >= Math.max(ANNOUNCEMENT_COALESCE_MS, RFC_ANNOUNCE_FLOOR_MS)) {
      this.lastBurstAt = now
      const flapping = this.pendingChanges > 0
      this.pendingChanges = 0
      return { announceNow: true, reason: flapping ? 'flapping_coalesced' : 'first_burst' }
    }
    this.pendingChanges += 1
    const scheduleAt = (last as number) + ANNOUNCEMENT_COALESCE_MS
    return {
      announceNow: false,
      scheduleAt,
      reason: this.pendingChanges > 1 ? 'flapping_coalesced' : 'coalesced',
    }
  }

  /** Changes waiting for the next burst; the status UI shows this instead of announcing. */
  get pending(): number {
    return this.pendingChanges
  }

  /** Fires the deferred burst when its window opens, or reports that it is not due yet. */
  flush(now: number): AnnouncementDecision {
    if (this.pendingChanges === 0) return { announceNow: false, reason: 'coalesced' }
    const last = this.lastBurstAt
    if (last !== null && now - last < ANNOUNCEMENT_COALESCE_MS) {
      return {
        announceNow: false,
        scheduleAt: last + ANNOUNCEMENT_COALESCE_MS,
        reason: 'coalesced',
      }
    }
    this.lastBurstAt = now
    this.pendingChanges = 0
    return { announceNow: true, reason: 'flapping_coalesced' }
  }
}
