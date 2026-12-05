/**
 * Server clock offset for study-room countdowns (spec 09 page 124, COL-1275).
 *
 * A room's phase ends at `timerExpiresAt`, a server epoch time. A device whose clock is off by
 * minutes must not show a wrong countdown, so the client measures how far its clock is from the
 * server's (`serverNow` on a state message) and counts down against the corrected time.
 *
 * Rules kept here:
 * - the offset is measured at join and then every five minutes (proposal, COL-1275 rule 2);
 * - a sample whose round trip is over two seconds is ignored (rule 5);
 * - remaining time is clamped at zero so the countdown never goes negative (rule 4).
 *
 * Pure: no socket, no timers, no DOM. The caller supplies the clock readings.
 */

/** Samples whose round trip is longer than this are too uncertain to use. */
export const MAX_SAMPLE_ROUND_TRIP_MS = 2_000

/** How often the offset is measured again after the first measurement at join. */
export const RESAMPLE_INTERVAL_MS = 5 * 60_000

export interface ClockSample {
  /** Local epoch ms when the request left the device. */
  sentAt: number
  /** Local epoch ms when the answer came back. */
  receivedAt: number
  /** The server's epoch ms, read from the `serverNow` field of a state message. */
  serverNow: number
}

export interface ClockOffset {
  /** Add this to the local clock to get server time. Positive means the device runs behind. */
  offsetMs: number
  /** Round trip of the sample the offset came from. */
  roundTripMs: number
  /** Local epoch ms at which the offset was measured. */
  measuredAt: number
}

/**
 * The offset one sample implies, or null when the sample must be ignored: a round trip over the
 * limit, a reply that arrived before it was sent, or a non-finite reading.
 */
export function offsetFromSample(sample: ClockSample): ClockOffset | null {
  const { sentAt, receivedAt, serverNow } = sample
  if (![sentAt, receivedAt, serverNow].every(Number.isFinite)) return null
  const roundTripMs = receivedAt - sentAt
  if (roundTripMs < 0 || roundTripMs > MAX_SAMPLE_ROUND_TRIP_MS) return null
  // The server stamped its reply somewhere inside the round trip; the midpoint is the best guess.
  const localAtServerStamp = sentAt + roundTripMs / 2
  return {
    offsetMs: serverNow - localAtServerStamp,
    roundTripMs,
    measuredAt: receivedAt,
  }
}

/**
 * Whether a new sample should replace the stored offset. The fastest accepted sample is the most
 * precise, so it wins; a stored offset older than the resample interval is replaced by any valid
 * sample, so a drifting clock is corrected.
 */
export function chooseOffset(current: ClockOffset | null, next: ClockOffset): ClockOffset {
  if (current === null) return next
  if (next.roundTripMs <= current.roundTripMs) return next
  if (next.measuredAt - current.measuredAt >= RESAMPLE_INTERVAL_MS) return next
  return current
}

/** True when the offset should be measured again: never measured, or the interval has passed. */
export function needsResample(current: ClockOffset | null, nowLocal: number): boolean {
  if (current === null) return true
  return nowLocal - current.measuredAt >= RESAMPLE_INTERVAL_MS
}

/**
 * Milliseconds left in a phase, computed on server time and never below zero.
 * With no offset yet, the local clock is used as-is.
 */
export function remainingMs(
  timerExpiresAt: number,
  nowLocal: number,
  offset: ClockOffset | null,
): number {
  const serverNowEstimate = nowLocal + (offset?.offsetMs ?? 0)
  return Math.max(0, timerExpiresAt - serverNowEstimate)
}

/**
 * `m:ss` for a countdown, with the digits in the locale's numbering. Arabic locales get Arabic
 * digits from the platform formatter; the separator is always a colon.
 */
export function formatCountdown(ms: number, locale: string): string {
  const totalSeconds = Math.ceil(Math.max(0, ms) / 1000)
  const minutes = Math.floor(totalSeconds / 60)
  const seconds = totalSeconds % 60
  const minuteDigits = new Intl.NumberFormat(locale, { useGrouping: false })
  // Two integer digits come from the formatter, not from padStart, so the zero is in the locale's digits too.
  const secondDigits = new Intl.NumberFormat(locale, {
    useGrouping: false,
    minimumIntegerDigits: 2,
  })
  return `${minuteDigits.format(minutes)}:${secondDigits.format(seconds)}`
}
