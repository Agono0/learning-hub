/**
 * Wire protocol error codes for local sync sessions (spec 26-local-sync, LSYN-070).
 *
 * The wire carries a small closed set of machine-readable error codes. New codes require a
 * spec change before they appear here (LSYN-070 rule 1). Raw codes never reach the UI: copy
 * is keyed off the code through DISC-036 and LSYN-037, never off message text, and the codes
 * themselves stay English (LSYN-070 rule 3, Arabic and RTL note).
 *
 * Rules encoded here:
 * - A receiver that meets an unknown code treats it as `bad_chunk` and reports the raw value
 *   to its log through the `onUnknown` callback (LSYN-070 rule 2).
 * - Error frames carry no payload beyond the code and the session ID: the encoded frame is
 *   exactly `{type, sessionId, code}` (LSYN-070 rule 4, aligns with DISC-016 redaction).
 */

/** Closed set of wire error codes (LSYN-070 rule 1; proposal). Do not extend without a spec change. */
export const WIRE_ERROR_CODES = [
  'bad_chunk',
  'bad_auth',
  'out_of_scope',
  'budget_exceeded',
  'version_mismatch',
  'busy',
  'cancelled',
  // DISC-035: the handshake result that tells a peer the pair was revoked on the other side.
  'pair_revoked',
] as const

export type WireErrorCode = (typeof WIRE_ERROR_CODES)[number]

export function isWireErrorCode(value: unknown): value is WireErrorCode {
  return typeof value === 'string' && (WIRE_ERROR_CODES as readonly string[]).includes(value)
}

/**
 * Maps a raw wire value to a known code. Unknown values degrade to `bad_chunk` and the raw
 * value is handed to `onUnknown` so the receiver can log it (LSYN-070 rule 2).
 */
export function normalizeWireErrorCode(
  raw: unknown,
  onUnknown?: (raw: unknown) => void,
): WireErrorCode {
  if (isWireErrorCode(raw)) return raw
  onUnknown?.(raw)
  return 'bad_chunk'
}

/**
 * The frame's shape, checked by hand: exactly what the schema required, and nothing more. Extra
 * fields are ignored, so a newer peer does not break an older receiver (the schema dropped them).
 */
function isWireErrorFrame(
  raw: unknown,
): raw is { type: 'error'; sessionId: string; code: string } {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return false
  const frame = raw as Record<string, unknown>
  return (
    frame.type === 'error' &&
    typeof frame.sessionId === 'string' &&
    frame.sessionId.length >= 1 &&
    typeof frame.code === 'string' &&
    frame.code.length >= 1
  )
}

/** Decoded error frame. Only the session ID and a normalized code ever leave this module. */
export interface WireErrorFrame {
  sessionId: string
  code: WireErrorCode
}

/**
 * Serializes an error frame. The output carries exactly the session ID and the code, no
 * payload data (LSYN-070 rule 4). Encoding an unknown code is a programming error and throws.
 */
export function encodeErrorFrame(sessionId: string, code: WireErrorCode): string {
  if (!isWireErrorCode(code)) {
    throw new Error(`protocol: cannot encode unknown wire error code ${JSON.stringify(code)}`)
  }
  return JSON.stringify({ type: 'error', sessionId, code })
}

/**
 * Parses an incoming error frame. Returns null for malformed JSON or a wrong shape. An
 * unknown code normalizes to `bad_chunk` per LSYN-070 rule 2; extra fields are ignored so a
 * newer peer does not break an older receiver, but they are never surfaced to callers.
 */
export function parseErrorFrame(
  text: string,
  onUnknown?: (raw: unknown) => void,
): WireErrorFrame | null {
  let data: unknown
  try {
    data = JSON.parse(text)
  } catch {
    return null
  }
  if (!isWireErrorFrame(data)) return null
  return {
    sessionId: data.sessionId,
    code: normalizeWireErrorCode(data.code, onUnknown),
  }
}
