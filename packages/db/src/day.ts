/**
 * The one place a column that stores a day is written.
 *
 * Six billing columns hold a calendar day rather than an instant: `priced_on`, `issued_on` and
 * `expires_on` on a quote, `settled_on` on a settlement, `claimed_on` and `decided_on` on an
 * exemption, and `recorded_on` on a number gap. They are text, and the reads order by them, so a
 * caller writing a full ISO instant into one of them would sort after every plain day and quietly
 * break the list order an index is serving. A CHECK constraint would catch that at query time with a
 * wrong answer; this rejects it at the write, with a message.
 */
import { ValidationError } from './review-service'

const DAY = /^\d{4}-\d{2}-\d{2}$/

/** The value, if it is a real `YYYY-MM-DD` day. Throws otherwise. */
export function assertDay(value: string, field: string): string {
  if (typeof value !== 'string' || !DAY.test(value)) {
    throw new ValidationError(`${field} must be YYYY-MM-DD, got ${JSON.stringify(value)}`)
  }
  const parsed = new Date(`${value}T00:00:00.000Z`)
  if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== value) {
    throw new ValidationError(`${field} is not a day that exists: ${value}`)
  }
  return value
}

/** The value when it is present, and `null` when it is not; a present value must be a day. */
export function assertDayOrNull(value: string | null, field: string): string | null {
  return value === null ? null : assertDay(value, field)
}

/** The day part of an ISO instant, for a column that stores a day and a caller holding `now`. */
export function dayOf(instant: string): string {
  return assertDay(instant.slice(0, 10), 'day')
}
