/**
 * @file audience.ts
 * @description Who a channel reaches, as a number (spec 10.109, WDN-002).
 *
 * The publisher learns how many people a takedown affects, never who they are.
 * That is the same privacy stance the channel had while it was alive: a
 * subscriber is an opaque install id, generated on their side, sent as a
 * header, and stored by the host only as an id with a first-seen and last-seen
 * time. No handle, no name, no address, nothing that points back at a person.
 *
 * The count is live at the moment it is read. A cached count dressed as
 * current would be a small lie at the exact moment honesty matters most.
 */

/** Header a subscriber presents so a host can count it without knowing it. */
export const SUBSCRIBER_HEADER = 'x-lh-subscriber'

/** Longest subscriber id a host will accept; ids are generated, never typed. */
export const MAX_SUBSCRIBER_ID_LENGTH = 64

/**
 * A subscriber id is opaque: url-safe characters only, 16 to 64 of them. A
 * value that looks like an email or a handle is refused, so a client cannot
 * turn the count into a roster by sending something identifying.
 */
export function isSubscriberIdFormat(value: string | null | undefined): boolean {
  if (typeof value !== 'string') return false
  const id = value.trim()
  if (id.length < 16 || id.length > MAX_SUBSCRIBER_ID_LENGTH) return false
  if (!/^[A-Za-z0-9_-]+$/.test(id)) return false
  if (id.includes('@')) return false
  return true
}

/** What a publisher is told before they confirm a takedown. */
export interface TakedownAudience {
  /** Distinct subscribers as of now. A number, never a list. */
  subscriberCount: number
  /** When the count was read, so the confirm can say it is current. */
  asOf: string
}

/** Build the audience line. Negative or fractional input is not a count. */
export function takedownAudience(
  count: number,
  asOf: string = new Date().toISOString(),
): TakedownAudience {
  const safe = Number.isFinite(count) ? Math.max(0, Math.trunc(count)) : 0
  return { subscriberCount: safe, asOf }
}
