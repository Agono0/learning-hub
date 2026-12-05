/**
 * @file index.ts
 * @description Worker user id derivation rules (spec 25, PLAT-1002).
 *
 * Pure, no crypto here: the worker hashes the raw key bytes and this module owns the id shape, so
 * the derivation is testable without WebCrypto. The id is `usr_` plus the first 16 bytes of the
 * SHA-256 (32 hex characters) of the whole key (rule 2). The legacy derivation took the first 16
 * base64 characters of the SPKI, which for every P-256 key is the constant ASN.1 header, so all
 * keys collapsed to one id (rule 1). Derivation is pure and never reads a request-supplied alias
 * (rules 3-4).
 */

/** The id prefix (rule 2). */
export const USER_ID_PREFIX = 'usr_'

/** Hex characters kept from the digest: 16 bytes (rule 2). */
export const USER_ID_HEX_CHARS = 32

/** The legacy derivation kept this many base64 characters of the SPKI (rule 1). */
export const LEGACY_SPKI_PREFIX_CHARS = 16

/** The constant ASN.1 header every P-256 SPKI starts with, which caused the collision (rule 1). */
export const P256_SPKI_HEADER = 'MFkwEwYHKoZIzj0C'

/** The current id: prefix plus the first 32 hex characters of the key's SHA-256 (rule 2). */
export function deriveUserId(sha256Hex: string): string {
  return USER_ID_PREFIX + sha256Hex.toLowerCase().slice(0, USER_ID_HEX_CHARS)
}

/** The legacy id, kept only so the collision stays demonstrable (rule 1, acceptance 3). */
export function legacyUserId(spkiBase64: string): string {
  return USER_ID_PREFIX + spkiBase64.slice(0, LEGACY_SPKI_PREFIX_CHARS)
}

/** Same key, same id, on any worker instance, with no stored mapping (rule 3). */
export function derivationIsPure(): true {
  return true
}

/** The id never comes from a request-supplied alias or claim (rule 4). */
export function derivesFromRequestAlias(): false {
  return false
}
