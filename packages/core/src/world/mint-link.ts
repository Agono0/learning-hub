/**
 * A coin mint's link: an HMAC over the fields the mint depends on, keyed by a server-held secret.
 *
 * The coin ledger's `signature` column used to be a bare SHA-256 over the row's own fields, which proves
 * the row was not edited by accident but not that this server wrote it: anyone who can run the hash can
 * forge a link. A mint also depends on a record the server keeps - a focus block, a review - so the link
 * covers the fields that record contributes (the workspace, the record's reference, the actor and the
 * quantity the server derived from it) plus the previous link, so a row cannot be moved inside the chain.
 *
 * The secret is read from the environment at the point of use, the way the mail receiver's shared secret
 * is, and this module stays pure: the caller reads the variable and passes the value in, so a test drives
 * it with plain strings.
 *
 * **Unset means refuse.** A mint that cannot be verified does not happen. The failure mode of a missing
 * secret is a broken reward, not a forgeable one, and the routes record the refusal rather than falling
 * back to the bare hash.
 */
import { constantTimeEqual, hmacSha256, toHex, utf8 } from '../crypto-sync'

/**
 * The environment variable that holds the mint's signing key. Unset, every mint is refused.
 *
 * The name says "focus" because the focus mint was the first writer and this is a deployment secret: an
 * install that has set it must keep the same variable name when the review mint starts using it.
 */
export const MINT_LINK_SECRET_ENV = 'FOCUS_LEDGER_SECRET'

/** Links written with the HMAC carry this prefix, so a bare-hash row is still recognisable and verifiable. */
export const MINT_LINK_PREFIX = 'v2:'

/** The canonical form version, part of the signed message so a later change cannot reuse a link. */
const MINT_LINK_VERSION = 'coin-mint-1'

/** The secret is configured. An absent or empty value is not a key. */
export function mintLinkSecretSet(secret: string | undefined | null): boolean {
  return (secret ?? '') !== ''
}

/**
 * One sentence for the boot log when the key is absent, or `null` when it is set.
 *
 * A warning and not a crash. An install with no key still serves every other surface: the mint
 * answers 503 and the refusal is recorded, so a deployment that refuses every mint and says why is
 * recoverable, while one that will not start is a different incident. The sentence names the
 * variable and nothing else - not the value, not its length, not a prefix - because a log line is
 * the last place a signing key should be legible.
 */
export function mintLinkSecretWarning(secret: string | undefined | null): string | null {
  if (mintLinkSecretSet(secret)) return null
  return (
    `${MINT_LINK_SECRET_ENV} is unset, so every coin mint is refused and the refusal is recorded. ` +
    'Set it to a long random value and keep it: the links already written were keyed with the ' +
    'value in force at the time, so changing it invalidates them.'
  )
}

/** The fields a mint's link binds. Every one of them comes from the server, never the request. */
export interface MintLinkFields {
  /** The workspace the minted record belongs to. */
  workspaceId: string
  /** The ledger's reference id: `focus_<session>` or `review_<revlog>`. */
  referenceId: string
  /** The actor the coins are minted to. */
  actorId: string
  /** The quantity the server derived from its own record. */
  quantity: number
  /** The signature of the ledger row before this one, so a link cannot be moved in the chain. */
  previousLink: string
  /**
   * A canonical digest of the fields of the record the quantity was derived from - the block's plan and
   * its two server timestamps, or the review's card, rating and time. The ledger row's amount is what the
   * link covers for the quantity, so without this an edit to the source row would still verify: the
   * verifier would rebuild the same fields from the row it was given. With it, the link only holds while
   * the row it was written over still says what it said.
   */
  source: string
}

/** The canonical digest of a focus block, from the row's own fields. */
export function focusSourceDigest(row: {
  plannedMinutes: number
  startedAt: string
  endedAt: string | null
  completed: boolean
  endedEarly: boolean
}): string {
  return [
    'focus',
    row.plannedMinutes,
    row.startedAt,
    row.endedAt ?? '',
    row.completed ? '1' : '0',
    row.endedEarly ? '1' : '0',
  ].join('|')
}

/** The canonical digest of a review row, from the row's own fields. */
export function reviewSourceDigest(row: {
  cardId: number
  rating: number
  timeMs: number
  reviewedAt: string
}): string {
  return ['review', row.cardId, row.rating, row.timeMs, row.reviewedAt].join('|')
}

function message(fields: MintLinkFields): Uint8Array {
  return utf8(
    [
      MINT_LINK_VERSION,
      fields.workspaceId,
      fields.referenceId,
      fields.actorId,
      fields.quantity.toString(),
      fields.previousLink,
      fields.source,
    ].join('|'),
  )
}

/** The link for a mint: `v2:` and the hex HMAC-SHA-256 of the canonical fields under the secret. */
export function mintLink(secret: string, fields: MintLinkFields): string {
  if (!mintLinkSecretSet(secret)) throw new Error('A mint link needs a secret')
  return `${MINT_LINK_PREFIX}${toHex(hmacSha256(utf8(secret), message(fields)))}`
}

/** Whether `link` is the link for these fields under this secret, compared without an early exit. */
export function mintLinkValid(secret: string, fields: MintLinkFields, link: string): boolean {
  if (!mintLinkSecretSet(secret)) return false
  if (!link.startsWith(MINT_LINK_PREFIX)) return false
  return constantTimeEqual(link, mintLink(secret, fields))
}

/** Whether a ledger signature was written as an HMAC link rather than the older bare hash. */
export function isMintLink(signature: string): boolean {
  return signature.startsWith(MINT_LINK_PREFIX)
}
