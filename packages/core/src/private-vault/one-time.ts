/**
 * One time secrets (ENC-540 to ENC-549, ENC-980 to ENC-989).
 *
 * A one time secret is an ordinary vault item with a read limit in its header. Everything here is the
 * header rule set: the limit and the count, the expiry choices, the state a header is in, the claim a
 * service applies before it decrypts, revocation, the link whose key lives only in the fragment, and
 * the read record that holds a time and no reader identity.
 *
 * The count is claimed on the service (ENC-540 rule 6), so `claimRead` returns the next header and the
 * caller applies it with a compare-and-set: two parallel claims against one snapshot give one success
 * and one refusal.
 */

export type ReadLimit = 1 | 3 | 'unlimited'

/** The limits a creator may choose (ENC-540 rule 2). One read is the default. */
export const READ_LIMIT_CHOICES: readonly ReadLimit[] = [1, 3, 'unlimited']
export const DEFAULT_READ_LIMIT: ReadLimit = 1

export type ExpiryChoice = 'one_hour' | 'one_day' | 'seven_days'

/** The expiry choices and their length (ENC-541 rule 5). One day is the default. */
export const EXPIRY_MS: Readonly<Record<ExpiryChoice, number>> = {
  one_hour: 60 * 60 * 1000,
  one_day: 24 * 60 * 60 * 1000,
  seven_days: 7 * 24 * 60 * 60 * 1000,
}
export const EXPIRY_CHOICES: readonly ExpiryChoice[] = ['one_hour', 'one_day', 'seven_days']
export const DEFAULT_EXPIRY: ExpiryChoice = 'one_day'

export interface OneTimeHeader {
  itemId: string
  /** One, three, or unlimited reads inside the expiry window. */
  readLimit: ReadLimit
  /** Reads already claimed on the service. */
  readCount: number
  expiresAt: string
  revokedAt: string | null
  usedAt: string | null
  /** Null until the creator names the item; the listing shows a placeholder until then. */
  title: string | null
}

export type OneTimeState = 'active' | 'used' | 'expired' | 'revoked'

export interface CreateOneTimeInput {
  itemId: string
  readLimit?: ReadLimit
  expiry?: ExpiryChoice
  now: Date
}

/** A fresh header. The limit and the expiry are the only two choices the creator makes. */
export function createOneTimeHeader(input: CreateOneTimeInput): OneTimeHeader {
  const readLimit = input.readLimit ?? DEFAULT_READ_LIMIT
  const expiry = input.expiry ?? DEFAULT_EXPIRY
  if (!READ_LIMIT_CHOICES.includes(readLimit)) throw new RangeError('bad_read_limit')
  if (!EXPIRY_CHOICES.includes(expiry)) throw new RangeError('bad_expiry')
  return {
    itemId: input.itemId,
    readLimit,
    readCount: 0,
    expiresAt: new Date(input.now.getTime() + EXPIRY_MS[expiry]).toISOString(),
    revokedAt: null,
    usedAt: null,
    title: null,
  }
}

/** Revocation makes the link useless by removing the wrapped key on the service (ENC-541 rule 4). */
export function revokeOneTime(header: OneTimeHeader, now: Date): OneTimeHeader {
  if (header.revokedAt) return header
  return { ...header, revokedAt: now.toISOString() }
}

export function oneTimeState(header: OneTimeHeader, now: Date): OneTimeState {
  if (header.revokedAt) return 'revoked'
  if (header.usedAt) return 'used'
  if (Date.parse(header.expiresAt) <= now.getTime()) return 'expired'
  if (header.readLimit !== 'unlimited' && header.readCount >= header.readLimit) return 'used'
  return 'active'
}

export function remainingReads(header: OneTimeHeader, now: Date): number | 'unlimited' {
  if (oneTimeState(header, now) !== 'active') return 0
  if (header.readLimit === 'unlimited') return 'unlimited'
  return Math.max(0, header.readLimit - header.readCount)
}

export type ClaimRefusal = 'used' | 'expired' | 'revoked'

export interface ClaimResult {
  ok: boolean
  /** The header to persist, or null when the claim was refused. */
  header: OneTimeHeader | null
  refusal: ClaimRefusal | null
}

/**
 * Claim one read (ENC-542 rule 2). The count moves before any decryption, so a crash after the claim
 * still counts the read. Apply the returned header with a compare-and-set on `readCount`.
 */
export function claimRead(header: OneTimeHeader, now: Date): ClaimResult {
  const state = oneTimeState(header, now)
  if (state !== 'active') return { ok: false, header: null, refusal: state }
  const readCount = header.readCount + 1
  const usedAt =
    header.readLimit !== 'unlimited' && readCount >= header.readLimit ? now.toISOString() : null
  return { ok: true, header: { ...header, readCount, usedAt }, refusal: null }
}

/**
 * What a read records (ENC-543): a time, and nothing that names a reader. A signed in reader is not
 * identified either, so the page cannot be used to test whether an address has an account.
 */
export interface OneTimeReadRecord {
  readAt: string
}

export function oneTimeReadRecord(now: Date): OneTimeReadRecord {
  return { readAt: now.toISOString() }
}

/** The creator sees that a read happened and when, with no name (ENC-543 rule 3). */
export function creatorReadStatus(
  header: OneTimeHeader,
  record: OneTimeReadRecord | null,
): { read: boolean; readAt: string | null; count: number } {
  return { read: record !== null, readAt: record?.readAt ?? null, count: header.readCount }
}

/** The listing shows a placeholder until the creator names the item (ENC-540 rule 4). */
export function displayTitle(header: OneTimeHeader): {
  title: string | null
  placeholder: boolean
} {
  return { title: header.title, placeholder: header.title === null }
}

/** A one time secret is not indexed for search and never appears in a snippet (ENC-540 rule 3). */
export function searchableFields(): readonly string[] {
  return []
}

const FRAGMENT_SEPARATOR = '#'

/**
 * Build the link (ENC-541 rule 1). The wrapped key is the fragment, which a browser never sends to the
 * service, so the path and the query carry only the item id.
 */
export function buildOneTimeLink(origin: string, itemId: string, fragmentKey: string): string {
  if (!fragmentKey) throw new RangeError('missing_fragment')
  const base = origin.replace(/\/+$/, '')
  return `${base}/s/${encodeURIComponent(itemId)}${FRAGMENT_SEPARATOR}${fragmentKey}`
}

export interface ParsedOneTimeLink {
  itemId: string
  /** The wrapped key, or null when the link carries none. */
  fragment: string | null
  /** The part a browser sends to the service: everything before the fragment. */
  servicePart: string
}

export function parseOneTimeLink(link: string): ParsedOneTimeLink | null {
  const at = link.indexOf(FRAGMENT_SEPARATOR)
  const servicePart = at === -1 ? link : link.slice(0, at)
  const fragment = at === -1 ? null : link.slice(at + 1) || null
  const m = servicePart.match(/\/s\/([^/?#]+)(?:\?.*)?$/)
  if (!m) return null
  return { itemId: decodeURIComponent(m[1]), fragment, servicePart }
}

/** True when the part the service sees carries nothing that looks like a key. */
export function servicePartCarriesKey(link: string): boolean {
  const parsed = parseOneTimeLink(link)
  if (!parsed) return false
  const servicePart = parsed.servicePart
  const query = servicePart.includes('?') ? servicePart.slice(servicePart.indexOf('?')) : ''
  return /(?:key|k|frag|secret)=/i.test(query)
}
