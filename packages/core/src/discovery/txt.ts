/**
 * DNS-SD TXT metadata (spec 26-local-sync-device-discovery: DISC-008, DISC-065).
 *
 * The TXT record is the only thing a peer learns before pairing, so it carries the protocol
 * version, the transport capabilities and an opaque device id, and nothing else (DISC-008 rule 5).
 *
 * Rules encoded here:
 * - Entries are `key=value`; the key is everything before the first `=`, so a value may contain
 *   `=` (DISC-008 rule 1).
 * - Unknown keys are ignored rather than refused, so an older app tolerates a newer peer
 *   (DISC-008 rule 2). Known keys with an unusable value are reported, never guessed at.
 * - The publish cap is checked locally before advertising (DISC-008 rule 6): the required key set
 *   fits 200 bytes, 400 is the publish ceiling and 1300 is never sent (DISC-008 rules 3 and 4).
 * - The device id is an opaque hash, never a serial number (DISC-008 rule 5), so it is validated
 *   as hex of a plausible hash length.
 */
import {
  CAPABILITY_LAN,
  KNOWN_CAPABILITIES,
  PROTOCOL_VERSION,
  TXT_HARD_CAP_BYTES,
  TXT_KEY_CAPABILITIES,
  TXT_KEY_DEVICE_ID,
  TXT_KEY_VERSION,
  TXT_PUBLISH_CAP_BYTES,
  TXT_REQUIRED_CAP_BYTES,
} from './constants'
import type { Capability } from './constants'

export interface DiscoveryTxt {
  version: number
  capabilities: Capability[]
  /** Opaque stable device id hash (hex), never a raw serial (DISC-008 rule 5). */
  deviceId: string
}

export interface ParsedTxt {
  /** The known keys that were present and usable. */
  txt: Partial<DiscoveryTxt>
  /** Keys we do not know, kept only so diagnostics can count them (DISC-008 rule 2). */
  unknown: Record<string, string>
  /** Known keys whose value was unusable; the caller ignores the peer's claim, not the peer. */
  invalid: string[]
}

export type TxtSizeRefusal = 'txt_too_large'

export interface TxtSizeValidation {
  ok: boolean
  bytes: number
  limit: number
  reason?: TxtSizeRefusal
}

/** Encoded size of a TXT entry set: each entry costs one length octet plus its UTF-8 bytes. */
export function txtBytes(entries: string[]): number {
  return entries.reduce((sum, entry) => sum + 1 + new TextEncoder().encode(entry).length, 0)
}

/** True when the value is an opaque hash rather than a hardware identifier (DISC-008 rule 5). */
export function isOpaqueDeviceId(value: string): boolean {
  return /^[0-9a-f]{16,64}$/.test(value)
}

/** The TXT entries a device publishes, in a stable order so tests and captures are comparable. */
export function encodeTxt(txt: DiscoveryTxt): string[] {
  const capabilities = KNOWN_CAPABILITIES.filter((capability) =>
    txt.capabilities.includes(capability),
  )
  return [
    `${TXT_KEY_VERSION}=${txt.version}`,
    `${TXT_KEY_CAPABILITIES}=${capabilities.join(',')}`,
    `${TXT_KEY_DEVICE_ID}=${txt.deviceId}`,
  ]
}

/** Checks the publish budget before advertising; nothing relies on the network to truncate. */
export function validateTxtSize(
  entries: string[],
  limit: number = TXT_PUBLISH_CAP_BYTES,
): TxtSizeValidation {
  const bytes = txtBytes(entries)
  if (bytes > Math.min(limit, TXT_HARD_CAP_BYTES)) {
    return { ok: false, bytes, limit: Math.min(limit, TXT_HARD_CAP_BYTES), reason: 'txt_too_large' }
  }
  return { ok: true, bytes, limit }
}

/** The required key set must fit the smallest documented chipset cap (DISC-008 rule 4). */
export function requiredKeysFit(): boolean {
  return (
    txtBytes(
      encodeTxt({
        version: PROTOCOL_VERSION,
        capabilities: [CAPABILITY_LAN],
        deviceId: '0'.repeat(32),
      }),
    ) <= TXT_REQUIRED_CAP_BYTES
  )
}

/** Parses a peer's TXT entries, tolerating unknown keys and reporting unusable known ones. */
export function decodeTxt(entries: string[]): ParsedTxt {
  const txt: Partial<DiscoveryTxt> = {}
  const unknown: Record<string, string> = {}
  const invalid: string[] = []
  for (const entry of entries) {
    const separator = entry.indexOf('=')
    if (separator <= 0) {
      unknown[entry] = ''
      continue
    }
    const key = entry.slice(0, separator)
    const value = entry.slice(separator + 1)
    switch (key) {
      case TXT_KEY_VERSION: {
        const version = Number.parseInt(value, 10)
        if (Number.isFinite(version) && version > 0) txt.version = version
        else invalid.push(key)
        break
      }
      case TXT_KEY_CAPABILITIES: {
        const capabilities = value
          .split(',')
          .map((part) => part.trim())
          .filter((part): part is Capability => KNOWN_CAPABILITIES.includes(part as Capability))
        txt.capabilities = capabilities
        break
      }
      case TXT_KEY_DEVICE_ID: {
        if (isOpaqueDeviceId(value)) txt.deviceId = value
        else invalid.push(key)
        break
      }
      default:
        unknown[key] = value
    }
  }
  return { txt, unknown, invalid }
}

/** True when a peer's advertised version is one this build can talk to (DISC-008 rule 7). */
export function isCompatibleVersion(
  txt: Partial<DiscoveryTxt>,
  supported: number = PROTOCOL_VERSION,
): boolean {
  return txt.version === undefined || txt.version === supported
}
