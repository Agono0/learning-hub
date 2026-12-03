/**
 * Protocol version negotiation and feature advertisement for local sync (spec 26, DISC-054 and
 * DISC-056).
 *
 * DISC-054: both sides advertise a supported version range, in discovery metadata and in the
 * pairing handshake, and the session runs the highest version both understand. No overlap means no
 * session, with an error that names the side that is behind. A range that does not parse is treated
 * as version zero and fails closed, so a malformed advertisement can never pull a newer peer down
 * to a version it does not support.
 *
 * DISC-056: features ride in a separate 16-bit field, never in the version number. A receiver
 * ignores bits it does not know and never asks for an acknowledgment, so adding a feature does not
 * need a protocol bump; new features still need a design note to stay inside the budget.
 *
 * The negotiation event carries version numbers only, no device identifiers (LSYN-039).
 */

/** Inclusive range of protocol versions one side supports. */
export interface ProtocolRange {
  min: number
  max: number
}

/** Result of a negotiation: the agreed version, or a mismatch naming the side that is behind. */
export type NegotiationResult =
  | { ok: true; version: number }
  | { ok: false; code: 'version_mismatch'; behind: 'local' | 'remote' }

/** Diagnostics payload. Versions only: no device names, ids or addresses. */
export interface NegotiationEvent {
  localMax: number
  remoteMin: number
  remoteMax: number
  outcome: 'agreed' | 'version_mismatch'
}

/** Reads the advertisement shapes discovery and the handshake actually carry: `"1-3"`, `"2"`, `{min,max}`. */
export function parseProtocolRange(raw: unknown): ProtocolRange | null {
  const fromNumbers = (min: number, max: number): ProtocolRange | null => {
    if (!Number.isInteger(min) || !Number.isInteger(max)) return null
    if (min < 0 || max < 0 || min > max) return null
    return { min, max }
  }

  if (typeof raw === 'string') {
    const text = raw.trim()
    if (!text) return null
    const parts = text.split('-')
    if (parts.length === 1) {
      const only = Number(parts[0])
      return Number.isFinite(only) ? fromNumbers(only, only) : null
    }
    if (parts.length !== 2) return null
    const min = Number(parts[0])
    const max = Number(parts[1])
    return fromNumbers(min, max)
  }

  if (raw && typeof raw === 'object') {
    const candidate = raw as { min?: unknown; max?: unknown }
    const min = typeof candidate.min === 'number' ? candidate.min : Number.NaN
    const max = typeof candidate.max === 'number' ? candidate.max : Number.NaN
    return fromNumbers(min, max)
  }

  return null
}

/**
 * Highest version both sides support (DISC-054 rule 1). A remote range that does not parse is
 * version zero and refuses the session (rule 4); a genuine gap names the side that is behind
 * (rule 2). `onEvent` receives the versions for the diagnostics log (rule 3).
 */
export function negotiateProtocol(
  local: ProtocolRange,
  remoteRaw: unknown,
  onEvent?: (event: NegotiationEvent) => void,
): NegotiationResult {
  const remote = parseProtocolRange(remoteRaw)

  if (!remote) {
    onEvent?.({
      localMax: local.max,
      remoteMin: 0,
      remoteMax: 0,
      outcome: 'version_mismatch',
    })
    return { ok: false, code: 'version_mismatch', behind: 'remote' }
  }

  const shared = Math.min(local.max, remote.max)
  if (shared >= Math.max(local.min, remote.min)) {
    onEvent?.({
      localMax: local.max,
      remoteMin: remote.min,
      remoteMax: remote.max,
      outcome: 'agreed',
    })
    return { ok: true, version: shared }
  }

  onEvent?.({
    localMax: local.max,
    remoteMin: remote.min,
    remoteMax: remote.max,
    outcome: 'version_mismatch',
  })
  return {
    ok: false,
    code: 'version_mismatch',
    behind: local.max < remote.min ? 'local' : 'remote',
  }
}

/** Feature names v1 knows, in bit order. Adding one needs a design note (DISC-056 rule 4). */
export const FEATURES = ['bulk_transfer', 'attachments', 'ble_session'] as const

export type FeatureName = (typeof FEATURES)[number]

/** Fixed budget for the advertisement bitfield (DISC-056 rule 4, proposal 16 bits). */
export const FEATURE_BUDGET_BITS = 16

/** Feature name to its single bit. */
export function featureBit(name: FeatureName): number {
  const index = FEATURES.indexOf(name)
  if (index < 0) throw new Error(`protocol: unknown feature ${JSON.stringify(name)}`)
  return 1 << index
}

/** Packs feature names into the bitfield. An unknown name is a programming error and throws. */
export function encodeFeatures(features: readonly FeatureName[]): number {
  let bits = 0
  for (const feature of features) bits |= featureBit(feature)
  return bits >>> 0
}

/**
 * Unpacks a bitfield. Bits this version does not know are reported through `unknownMask` and never
 * fail the session (DISC-056 rule 2); a missing or malformed value means no features at all.
 */
export function decodeFeatures(raw: unknown): { known: FeatureName[]; unknownMask: number } {
  if (typeof raw !== 'number' || !Number.isInteger(raw) || raw < 0) {
    return { known: [], unknownMask: 0 }
  }
  const bits = raw & 0xffff
  const known = FEATURES.filter((feature) => (bits & featureBit(feature)) !== 0)
  return { known, unknownMask: bits & ~encodeFeatures(FEATURES) }
}

/** Whether an advertised bitfield includes one feature. */
export function supportsFeature(raw: unknown, feature: FeatureName): boolean {
  return decodeFeatures(raw).known.includes(feature)
}
