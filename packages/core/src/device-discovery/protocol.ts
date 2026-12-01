/**
 * Discovery wire protocol.
 *
 * Messages are small JSON envelopes. Peers announce the protocol range they
 * speak (oldest accepted version and newest) so a build can pair with one that
 * is older or newer than itself instead of refusing anything that is not an
 * exact match. The version is checked before the payload so a peer on an
 * unsupported protocol reads as "unsupported", not as garbage.
 */
import { z } from 'zod'

import {
  deviceDescriptorSchema,
  deviceIdSchema,
  isoTimestampSchema,
  type DeviceDescriptor,
} from './types'

export const DISCOVERY_PROTOCOL_VERSION = 1
export const MIN_SUPPORTED_PROTOCOL_VERSION = 1

/** The range this build speaks, handed to negotiation by hosts. */
export interface ProtocolSupport {
  protocolVersion: number
  minProtocolVersion: number
}

export const LOCAL_PROTOCOL_SUPPORT: ProtocolSupport = {
  protocolVersion: DISCOVERY_PROTOCOL_VERSION,
  minProtocolVersion: MIN_SUPPORTED_PROTOCOL_VERSION,
}

const sessionIdSchema = z.string().min(8).max(64)
const fingerprintSchema = z.string().min(8).max(128)

export const PAIR_REJECT_REASONS = [
  'declined',
  'code_mismatch',
  'expired',
  'busy',
  'unsupported',
] as const

const envelopeShape = {
  v: z.number().int().positive(),
  deviceId: deviceIdSchema,
  sentAt: isoTimestampSchema,
}

export const discoveryMessageSchema = z.discriminatedUnion('type', [
  z.object({ ...envelopeShape, type: z.literal('announce'), payload: deviceDescriptorSchema }),
  z.object({
    ...envelopeShape,
    type: z.literal('pair-request'),
    payload: z.object({ sessionId: sessionIdSchema }),
  }),
  z.object({
    ...envelopeShape,
    type: z.literal('pair-accept'),
    payload: z.object({ sessionId: sessionIdSchema, fingerprint: fingerprintSchema }),
  }),
  z.object({
    ...envelopeShape,
    type: z.literal('pair-reject'),
    payload: z.object({ sessionId: sessionIdSchema, reason: z.enum(PAIR_REJECT_REASONS) }),
  }),
  z.object({
    ...envelopeShape,
    type: z.literal('heartbeat'),
    payload: z.object({ lastRevision: z.string().max(64).nullable() }),
  }),
])
export type DiscoveryMessage = z.infer<typeof discoveryMessageSchema>

export type DiscoveryDecodeFailure = 'malformed' | 'unsupported_version' | 'invalid_payload'

export type DiscoveryDecodeResult =
  { ok: true; message: DiscoveryMessage } | { ok: false; reason: DiscoveryDecodeFailure }

/**
 * Parses a datagram or stored payload. Accepts the raw JSON string or an
 * already parsed value; anything unparseable, off-version or off-schema is
 * reported by reason instead of throwing, because these payloads come from
 * the network.
 */
export function decodeDiscoveryMessage(raw: unknown): DiscoveryDecodeResult {
  let value = raw
  if (typeof value === 'string') {
    try {
      value = JSON.parse(value)
    } catch {
      return { ok: false, reason: 'malformed' }
    }
  }
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return { ok: false, reason: 'malformed' }
  }
  const version = (value as { v?: unknown }).v
  if (typeof version !== 'number' || !Number.isInteger(version) || version <= 0) {
    return { ok: false, reason: 'malformed' }
  }
  if (version < MIN_SUPPORTED_PROTOCOL_VERSION || version > DISCOVERY_PROTOCOL_VERSION) {
    return { ok: false, reason: 'unsupported_version' }
  }
  const parsed = discoveryMessageSchema.safeParse(value)
  if (!parsed.success) return { ok: false, reason: 'invalid_payload' }
  return { ok: true, message: parsed.data }
}

/** Serializes a message this build built, after validating it. */
export function encodeDiscoveryMessage(message: DiscoveryMessage): string {
  return JSON.stringify(discoveryMessageSchema.parse(message))
}

export function buildAnnounce(descriptor: DeviceDescriptor, sentAt: string): DiscoveryMessage {
  return {
    v: DISCOVERY_PROTOCOL_VERSION,
    type: 'announce',
    deviceId: descriptor.deviceId,
    sentAt,
    payload: descriptor,
  }
}

/**
 * The newest protocol version both sides accept, or null when their ranges do
 * not overlap (or either range is nonsense, such as a minimum above its own
 * maximum).
 */
export function negotiateProtocolVersion(
  local: ProtocolSupport,
  remote: ProtocolSupport,
): number | null {
  const numbers = [
    local.protocolVersion,
    local.minProtocolVersion,
    remote.protocolVersion,
    remote.minProtocolVersion,
  ]
  if (!numbers.every((value) => Number.isInteger(value) && value > 0)) return null
  if (local.minProtocolVersion > local.protocolVersion) return null
  if (remote.minProtocolVersion > remote.protocolVersion) return null
  const newest = Math.min(local.protocolVersion, remote.protocolVersion)
  const oldest = Math.max(local.minProtocolVersion, remote.minProtocolVersion)
  if (newest < oldest) return null
  if (newest < MIN_SUPPORTED_PROTOCOL_VERSION) return null
  return newest
}

/** Capabilities both sides offer, deduplicated and sorted for stable display. */
export function intersectCapabilities(
  local: readonly string[],
  remote: readonly string[],
): string[] {
  const offered = new Set(remote)
  const shared = new Set<string>()
  for (const capability of local) {
    if (offered.has(capability)) shared.add(capability)
  }
  return Array.from(shared).sort()
}
