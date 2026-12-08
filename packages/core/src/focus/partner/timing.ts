/**
 * Starting together and starting late (spec 08 file 36, AMB-3402). The shared
 * second is fixed, each device counts it in its own language, and no length is
 * ever changed by the pairing.
 */

/** Rule 1: the shared count each device renders itself. */
export const PAIRING_COUNTDOWN_SECONDS = 3

/**
 * Rule 6: an unconfirmed pairing expires and is not retried.
 *
 * Ten minutes, not five. The pairing decision in
 * `docs/roadmap/area-4-focus-sessions-and-notes.md:297-299` (F20, 2026-12-08) sets the window,
 * because an invite accepted forty minutes later pairs two people at two different moments and
 * the shared start instant would count to a time one of them had already passed. That decision
 * is the later one and it wins over this module's older default: do not "fix" it back to five.
 */
export const INVITE_EXPIRY_MINUTES = 10

/** Rule 1: the shared start second, from the moment both are ready. */
export function sharedStartMs(readyAtMs: number): number {
  return readyAtMs + PAIRING_COUNTDOWN_SECONDS * 1000
}

/** Rule 2: a late joiner starts at their own moment and the shared end is not changed for them. */
export function lateJoinerStart(sharedStartMs: number, joinedAtMs: number): number {
  return Math.max(sharedStartMs, joinedAtMs)
}

/** Rule 3: the shared end belongs to the earlier starter. */
export function sharedEndMs(starts: number[], minutes: number): number {
  return Math.min(...starts) + minutes * 60_000
}

/** Rule 4: an earlier end shows as ended and the other person is told once. */
export function endedEarlier(
  nowMs: number,
  sharedEndMs: number,
): { ended: true; toldOnce: boolean } | null {
  if (nowMs < sharedEndMs) return null
  return { ended: true, toldOnce: true }
}

/** Rule 5: a pairing never changes anyone's session length. */
export function lengthAfterPairing(ownMinutes: number): number {
  return ownMinutes
}

/** Rule 6: expiry. */
export function inviteExpired(sentAtMs: number, nowMs: number): boolean {
  return nowMs - sentAtMs >= INVITE_EXPIRY_MINUTES * 60_000
}

/** Rule 7: a person's own countdown still lands on the shared second. */
export function ownCountdownLands(
  sharedStartMs: number,
  ownCountdownSeconds: number,
): { startAtMs: number; countdownStartsAtMs: number } {
  return {
    startAtMs: sharedStartMs,
    countdownStartsAtMs: sharedStartMs - ownCountdownSeconds * 1000,
  }
}
