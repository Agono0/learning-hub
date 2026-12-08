/**
 * A 403 that is about the seat, not about a failure (#7592).
 *
 * A member's own settings page calls six endpoints that admit no member session, and every panel
 * they feed drew a red "something failed" with a retry that could never help: nothing was lost,
 * and a second try answers the same 403. The honest sentence names whose data it is instead.
 *
 * The classification reads the status and the code the transport already carries
 * (`HubApiError`, ./transport.ts). Only the two codes that mean "not for your seat" count:
 * `not_owner` (the member arm of `requirePrincipal`) and `capability_missing` (the seat holds the
 * route but not the capability). A `wrong_workspace` is a different answer - the caller named a
 * workspace they are not in - and stays a failure, because that is a bug in the request rather
 * than a boundary.
 */
export type SeatRefusal = 'owner' | 'capability'

export function seatRefusalOf(error: unknown): SeatRefusal | null {
  const status = (error as { status?: unknown } | null)?.status
  if (status !== 403) return null
  const code = (error as { code?: unknown } | null)?.code
  if (code === 'capability_missing') return 'capability'
  if (code === 'not_owner') return 'owner'
  return null
}

/** The catalog key that says it, for a caller that already has a translator. */
export function seatRefusalKey(refusal: SeatRefusal): string {
  return refusal === 'capability' ? 's4.failure.seat.capability' : 's4.failure.seat.ownerOnly'
}
