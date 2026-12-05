/**
 * WFD-007: email-in addresses and aliases. A long random local part that is never derived from the
 * user's name, aliases with their own destination and tags, a hard cap of ten, revocation that
 * refuses mail with no account hint, and an address that never reaches an export (spec 17.12).
 */
export const MAX_ALIASES = 10
export const ADDRESS_LOCAL_PART_LENGTH = 24

export interface CaptureAddress {
  id: string
  localPart: string
  label: string
  destinationId: string | null
  tags: string[]
  revokedAt: number | null
  createdAt: number
}

export const ADDRESS_ALPHABET = 'abcdefghijkmnopqrstuvwxyz23456789'
const ALPHABET = ADDRESS_ALPHABET

/**
 * True when a local part has the shape `newAddress` issues: the issued length, the issued alphabet.
 *
 * Two limits, stated so nobody reads more into this check than it does.
 * 1. It is a conformance check on the stored format. It does not measure guessability: that rests on
 *    `newAddress`, which draws 24 characters from a 33-character alphabet with a random source,
 *    never from a name or a counter (generator 2d6e3ac6b, table and receiver 035ed1396, writer
 *    232daf7c0). A row that passes was shaped like an issued one; that is all this says.
 * 2. It does not make an address secret. A correspondent who already has an address knows it, so the
 *    format resists enumeration (a stranger cannot find an address by trying), not disclosure (a
 *    holder can name it). Nothing here changes who holds an address.
 * It runs in two places: `scripts/check-capture-address-format.ts` before a deploy, which reads and
 * writes nothing, and the inbound handler, which refuses a stored row that fails it. Neither is a
 * migration: a migration that throws stops every open of the database, and the lead ruled that out.
 */
export function isIssuedLocalPart(localPart: string): boolean {
  if (localPart.length !== ADDRESS_LOCAL_PART_LENGTH) return false
  for (const ch of localPart) if (!ADDRESS_ALPHABET.includes(ch)) return false
  return true
}

/**
 * The stored rows whose local part is not in the issued format, as an id and a label only. The
 * local part is never returned, so a report built from this cannot print one. A label that itself
 * has the issued format is replaced, since it could be a local part typed into the wrong field.
 */
export function offFormatAddresses(
  rows: readonly { id: string; label: string; localPart: string }[],
): { id: string; label: string }[] {
  return rows
    .filter((row) => !isIssuedLocalPart(row.localPart))
    .map((row) => ({
      id: row.id,
      label: isIssuedLocalPart(row.label) ? '(label withheld)' : row.label,
    }))
}

/** Rules 1 and 2: random, never name derived, and an alias can carry its own filing. */
export function newAddress(input: {
  id: string
  label: string
  destinationId: string | null
  tags: readonly string[]
  createdAt: number
  random: () => number
}): CaptureAddress {
  let localPart = ''
  for (let index = 0; index < ADDRESS_LOCAL_PART_LENGTH; index += 1) {
    const pick = Math.floor(input.random() * ALPHABET.length)
    localPart += ALPHABET[Math.min(pick, ALPHABET.length - 1)]
  }
  return {
    id: input.id,
    localPart,
    label: input.label,
    destinationId: input.destinationId,
    tags: [...input.tags],
    revokedAt: null,
    createdAt: input.createdAt,
  }
}

/** Rule 1: a check a reviewer can run, since the address must not echo the account. */
export function derivedFromName(localPart: string, accountName: string): boolean {
  const clean = (value: string) => value.toLowerCase().replace(/[^a-z0-9]/g, '')
  const name = clean(accountName)
  if (name.length < 4) return false
  return clean(localPart).includes(name)
}

/** Rule 3: at most ten aliases, each with a label the user wrote. */
export function canAddAlias(addresses: readonly CaptureAddress[]): {
  allowed: boolean
  reason: string | null
} {
  const live = addresses.filter((address) => address.revokedAt === null)
  return live.length >= MAX_ALIASES
    ? { allowed: false, reason: `alias_limit:${MAX_ALIASES}` }
    : { allowed: true, reason: null }
}

/** Rule 4: a revoked address refuses mail at once, and the refusal names no account. */
export function inboundRefusal(address: CaptureAddress | null): {
  accept: boolean
  reply: string | null
  accountHint: false
} {
  if (address === null || address.revokedAt !== null) {
    return { accept: false, reply: 'This address does not accept mail.', accountHint: false }
  }
  return { accept: true, reply: null, accountHint: false }
}

/** Rule 2: the alias files itself through its destination and tags. */
export function aliasFiling(
  address: CaptureAddress,
  fallbackDestination: string,
): {
  destinationId: string
  tags: string[]
} {
  return { destinationId: address.destinationId ?? fallbackDestination, tags: [...address.tags] }
}

const DAY_MS = 24 * 60 * 60 * 1000

/** Rule 7: the main address changes once a day and the old one goes inactive. */
export function canChangeMainAddress(
  lastChangedAt: number | null,
  now: number,
): { allowed: boolean; nextChangeAt: number | null } {
  if (lastChangedAt === null) return { allowed: true, nextChangeAt: null }
  const next = lastChangedAt + DAY_MS
  return { allowed: now >= next, nextChangeAt: now >= next ? null : next }
}

/** Rule 6: the address is stripped from every export and share. */
export function stripFromExport(payload: Record<string, unknown>): Record<string, unknown> {
  const copy: Record<string, unknown> = {}
  for (const [key, value] of Object.entries(payload)) {
    if (/address/i.test(key)) continue
    copy[key] = value
  }
  return copy
}

/** Rule 5: shown with a copy action and the warning that anyone with it can add items. */
export function addressDisplay(
  localPart: string,
  domain: string,
): { full: string; warning: string } {
  return {
    full: `${localPart}@${domain}`,
    warning: 'Anyone with this address can add items to your library.',
  }
}
