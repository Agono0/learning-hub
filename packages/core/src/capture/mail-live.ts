/**
 * Whether the mail receiver is live (spec 17.04, EML-001).
 *
 * The receiver is off unless the flag is exactly `on`, and on with no secret it refuses every call
 * rather than trusting an empty one. The receiver route and the settings route read those two
 * answers here, in one place, so the panel can never show an address as ready while the route
 * would not take its mail. Core stays pure: the caller reads the environment and passes the two
 * values in, so a test drives this with plain strings.
 */

/** The switch: set it to `on` and the receiver answers. Any other value keeps it off. */
export const MAIL_INBOUND_FLAG = 'CAPTURE_MAIL_INBOUND'
/** The provider shared secret. Absent, every call is refused. */
export const MAIL_INBOUND_SECRET_ENV = 'CAPTURE_MAIL_INBOUND_SECRET'

/** The receiver answers at all: the flag is exactly `on`. Off, the route is a 404. */
export function mailInboundOn(flag: string | undefined | null): boolean {
  return flag === 'on'
}

/** The receiver can authenticate a delivery: the shared secret is configured. */
export function mailInboundSecretSet(secret: string | undefined | null): boolean {
  return (secret ?? '') !== ''
}

/**
 * Mail-in works end to end: the flag is on and the secret is set, so a message sent to an address
 * would arrive. Anything less and the panel says mail-in is off instead of offering the address.
 */
export function mailInboundLive(
  flag: string | undefined | null,
  secret: string | undefined | null,
): boolean {
  return mailInboundOn(flag) && mailInboundSecretSet(secret)
}
