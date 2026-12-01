/**
 * QR pairing payload for local sync (spec 26 DISC-033).
 *
 * The QR shows the same commitment as the typed code, plus advisory transport hints, so a scan
 * pairs without typing. It is a display of that short commitment and not a data channel: the
 * payload carries no user content, no device id and no key material (DISC-033 rule 1). Expiry,
 * attempt limits and locking stay with the pairing session (DISC-032), so a stale QR fails as
 * expired exactly the way a stale code does (rule 2).
 *
 * Wire form: `lhub-pair:v1:<instance>:<hints>:<commitment>`, where `<hints>` is a comma separated
 * list. Hints are advisory: a hint this version does not know is dropped rather than failing the
 * scan, and an empty hint list is still a valid payload (rule 5).
 */
import { PAIRING_CODE_LENGTH, normalizePairingCode } from './pairing'

/** Scheme and version prefix. A different version is refused, never guessed at. */
export const PAIRING_QR_SCHEME = 'lhub-pair'
export const PAIRING_QR_VERSION = 'v1'

/** Transport hints a payload may carry. Advisory only. */
export const PAIRING_TRANSPORT_HINTS = ['lan', 'ble', 'wifi_direct'] as const

export type PairingTransportHint = (typeof PAIRING_TRANSPORT_HINTS)[number]

/** Cap that keeps the code scannable at the sizes a phone camera reads comfortably. */
export const PAIRING_QR_MAX_LENGTH = 160

/** Longest instance name the payload carries. */
export const PAIRING_QR_MAX_INSTANCE = 40

export interface PairingQrPayload {
  instance: string
  hints: PairingTransportHint[]
  commitment: string
}

export type PairingQrParseResult =
  | { ok: true; payload: PairingQrPayload }
  | { ok: false; reason: 'malformed' | 'unsupported_version' | 'unsafe' }

export interface PairingQrInput {
  instance: string
  hints: readonly PairingTransportHint[]
  code: string
}

const CONTROL_CHARS = /[\u0000-\u001f\u007f]/

function isHint(value: string): value is PairingTransportHint {
  return (PAIRING_TRANSPORT_HINTS as readonly string[]).includes(value)
}

/**
 * Builds the QR text. An unusable instance name, an unknown hint or a code that is not a pairing
 * code is a programming error and throws, so a bad payload is never displayed.
 */
export function encodePairingQr(input: PairingQrInput): string {
  const instance = input.instance.trim()
  if (!instance) throw new Error('pairing-qr: instance name is empty')
  if (instance.length > PAIRING_QR_MAX_INSTANCE) {
    throw new Error('pairing-qr: instance name is too long')
  }
  if (instance.includes(':') || CONTROL_CHARS.test(instance)) {
    throw new Error('pairing-qr: instance name has a reserved character')
  }
  if (input.hints.length === 0) throw new Error('pairing-qr: at least one transport hint is needed')
  for (const hint of input.hints) {
    if (!isHint(hint)) throw new Error(`pairing-qr: unknown transport hint ${JSON.stringify(hint)}`)
  }
  const commitment = normalizePairingCode(input.code)
  if (!commitment || commitment.length !== PAIRING_CODE_LENGTH) {
    throw new Error('pairing-qr: not a pairing code')
  }

  const text = `${PAIRING_QR_SCHEME}:${PAIRING_QR_VERSION}:${instance}:${input.hints.join(',')}:${commitment}`
  if (text.length > PAIRING_QR_MAX_LENGTH) throw new Error('pairing-qr: payload is too long')
  return text
}

/**
 * Reads a scanned payload. Unknown hints are dropped (advisory), an unknown version is refused,
 * and an instance name with control characters is refused as unsafe rather than displayed.
 */
export function parsePairingQr(text: string): PairingQrParseResult {
  if (typeof text !== 'string' || text.length === 0) return { ok: false, reason: 'malformed' }
  if (text.length > PAIRING_QR_MAX_LENGTH) return { ok: false, reason: 'malformed' }

  const parts = text.trim().split(':')
  if (parts.length !== 5) return { ok: false, reason: 'malformed' }
  const [scheme, version, instance, hintList, commitmentRaw] = parts as [
    string,
    string,
    string,
    string,
    string,
  ]
  if (scheme !== PAIRING_QR_SCHEME) return { ok: false, reason: 'malformed' }
  if (version !== PAIRING_QR_VERSION) return { ok: false, reason: 'unsupported_version' }
  if (!instance || CONTROL_CHARS.test(instance)) return { ok: false, reason: 'unsafe' }

  const commitment = normalizePairingCode(commitmentRaw)
  if (!commitment) return { ok: false, reason: 'malformed' }

  const hints = hintList
    .split(',')
    .map((hint) => hint.trim())
    .filter(isHint)

  return { ok: true, payload: { instance, hints, commitment } }
}
