/**
 * The focus mint's link: an HMAC over the fields the mint depends on, keyed by a server-held secret.
 *
 * The coin ledger's `signature` column used to be a bare SHA-256 over the row's own fields, which
 * proves the row was not edited by accident but not that this server wrote it: anyone who can run the
 * hash can forge a link. A focus mint also depends on a session record, so the link covers the fields
 * that record contributes - the workspace, the session, the actor and the quantity the server derived
 * from it - plus the previous link, so a row cannot be moved inside the chain.
 *
 * The secret comes from the environment at the point of use, the way the mail receiver's shared secret
 * does (`CAPTURE_MAIL_INBOUND_SECRET`), and this module stays pure: the caller reads the variable and
 * passes the value in, so a test drives it with plain strings.
 *
 * **Unset means refuse.** A mint that cannot be verified does not happen. The failure mode of a missing
 * secret is a broken focus reward, not a forgeable one, and the route records the refusal rather than
 * falling back to the bare hash.
 */
import { constantTimeEqual, hmacSha256, toHex, utf8 } from '../crypto-sync'

/** The environment variable that holds the mint's signing key. Unset, every mint is refused. */
export const FOCUS_LEDGER_SECRET_ENV = 'FOCUS_LEDGER_SECRET'

/** Links written with the HMAC carry this prefix, so a bare-hash row is still recognisable and verifiable. */
export const FOCUS_LINK_PREFIX = 'v2:'

/** The canonical form version, part of the signed message so a later change cannot reuse a link. */
const FOCUS_LINK_VERSION = 'focus-mint-1'

/** The secret is configured. An absent or empty value is not a key. */
export function focusLedgerSecretSet(secret: string | undefined | null): boolean {
  return (secret ?? '') !== ''
}

/** The fields a focus mint's link binds. Every one of them comes from the server, never the request. */
export interface FocusMintLinkFields {
  /** The workspace the session was started in. */
  workspaceId: string
  /** The session record's id, as the ledger's reference id carries it. */
  sessionId: string
  /** The actor the session belongs to. */
  actorId: string
  /** The quantity the server derived from the session record. */
  quantity: number
  /** The signature of the ledger row before this one, so a link cannot be moved in the chain. */
  previousLink: string
}

function message(fields: FocusMintLinkFields): Uint8Array {
  return utf8(
    [
      FOCUS_LINK_VERSION,
      fields.workspaceId,
      fields.sessionId,
      fields.actorId,
      fields.quantity.toString(),
      fields.previousLink,
    ].join('|'),
  )
}

/** The link for a mint: `v2:` and the hex HMAC-SHA-256 of the canonical fields under the secret. */
export function focusMintLink(secret: string, fields: FocusMintLinkFields): string {
  if (!focusLedgerSecretSet(secret)) throw new Error('A focus mint link needs a secret')
  return `${FOCUS_LINK_PREFIX}${toHex(hmacSha256(utf8(secret), message(fields)))}`
}

/** Whether `link` is the link for these fields under this secret, compared without an early exit. */
export function focusMintLinkValid(
  secret: string,
  fields: FocusMintLinkFields,
  link: string,
): boolean {
  if (!focusLedgerSecretSet(secret)) return false
  if (!link.startsWith(FOCUS_LINK_PREFIX)) return false
  return constantTimeEqual(link, focusMintLink(secret, fields))
}

/** Whether a ledger signature was written as an HMAC link rather than the older bare hash. */
export function isFocusMintLink(signature: string): boolean {
  return signature.startsWith(FOCUS_LINK_PREFIX)
}
