/**
 * @file platform-identity-isolation.ts
 * @description Device identity key isolation (spec 25, PLAT-1047).
 *
 * Pure, no I/O. The device private key never leaves the device, not through the whole-database
 * backup and not through the public identity GET (rules 2-3). The exclusion is enforced, not
 * incidental, and it is proved with a synthetic marker so no real key material is ever handled in
 * a test (rule 1). A regression that starts serializing the key field fails on the marker (rule 4).
 *
 * Conformance harness, not a feature: no shipped code imports this module, and the package build
 * excludes it. It exists to hold the spec line and packages/core/src/identity-crypto.ts together, so a change
 * on either side fails the test that reads that file.
 */

/** The field that must never be serialized off the device. */
export const PRIVATE_KEY_FIELDS = ['privateKey', 'privateKeyJwk', 'devicePrivateKey'] as const

/** The half that is safe to publish. */
export const PUBLIC_IDENTITY_FIELDS = ['deviceId', 'publicKey', 'fingerprint', 'createdAt'] as const

/** True when the marker appears anywhere in the payload (rule 1). */
export function containsMarker(payload: string, marker: string): boolean {
  if (marker.length === 0) return false
  return payload.includes(marker)
}

/** The payload may not contain the marker (rules 2-3). */
export function leaksPrivateKey(payload: string, marker: string): boolean {
  return containsMarker(payload, marker)
}

/** Project a stored identity record onto the publishable half (rule 3). */
export function publicIdentity(record: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {}
  for (const field of PUBLIC_IDENTITY_FIELDS) {
    if (field in record) out[field] = record[field]
  }
  return out
}

/** True when a record carries a private key field at all, which a public projection must not. */
export function carriesPrivateKey(record: Record<string, unknown>): boolean {
  return PRIVATE_KEY_FIELDS.some((field) => field in record)
}
