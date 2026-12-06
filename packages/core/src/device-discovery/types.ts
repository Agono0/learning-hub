/**
 * Learning HUB - local device discovery and pairing contracts (pure, runtime-neutral).
 *
 * Shared vocabulary for finding another Learning HUB install and pairing with
 * it. Nothing in this folder does I/O: the transports (LAN announce, QR code,
 * manual code, relay) and the storage live in the hosts, which validate what
 * they carry with these schemas.
 */
import { z } from 'zod'
import { DEVICE_NAME_MAX_LENGTH } from './device-name'

export { DEVICE_NAME_MAX_LENGTH, normalizeDeviceName } from './device-name'
export type { DevicePlatform } from './device-name'

/** Every runtime Learning HUB ships to. Mirrors the native and web targets. */
export const DEVICE_PLATFORMS = ['web', 'windows', 'android', 'macos', 'linux', 'ios'] as const
export const devicePlatformSchema = z.enum(DEVICE_PLATFORMS)

/**
 * How a peer was found, listed from most to least preferred. A LAN peer needs
 * no third party; a relay does, so it ranks last when two paths lead to the
 * same device.
 */
export const DISCOVERY_TRANSPORTS = ['lan', 'qr', 'manual-code', 'relay'] as const
export const discoveryTransportSchema = z.enum(DISCOVERY_TRANSPORTS)
export type DiscoveryTransport = z.infer<typeof discoveryTransportSchema>

export const DEVICE_ID_MIN_LENGTH = 8
export const DEVICE_ID_MAX_LENGTH = 64
export const APP_VERSION_MAX_LENGTH = 32
export const CAPABILITY_MAX_LENGTH = 48
export const MAX_CAPABILITIES = 32

/** Device ids are generated once per install and never reused. */
export const deviceIdSchema = z
  .string()
  .min(DEVICE_ID_MIN_LENGTH)
  .max(DEVICE_ID_MAX_LENGTH)
  .regex(/^[A-Za-z0-9_-]+$/, 'device ids are url-safe: letters, digits, dash and underscore')

/**
 * ISO-8601 UTC instants only. Discovery timestamps are compared as strings in
 * a few places, which is only safe while the format is fixed.
 */
const ISO_UTC = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{3})?Z$/
export const isoTimestampSchema = z.string().regex(ISO_UTC, 'expected an ISO-8601 UTC timestamp')

export const deviceDescriptorSchema = z.object({
  deviceId: deviceIdSchema,
  name: z.string().min(1).max(DEVICE_NAME_MAX_LENGTH),
  platform: devicePlatformSchema,
  appVersion: z.string().min(1).max(APP_VERSION_MAX_LENGTH),
  /** Highest protocol version this build speaks. */
  protocolVersion: z.number().int().positive(),
  /** Oldest protocol version it still accepts, so an older peer can pair. */
  minProtocolVersion: z.number().int().positive().default(1),
  capabilities: z
    .array(z.string().min(1).max(CAPABILITY_MAX_LENGTH))
    .max(MAX_CAPABILITIES)
    .default([]),
})
export type DeviceDescriptor = z.infer<typeof deviceDescriptorSchema>

/** A peer as last seen by one transport, before pairing. */
export const discoveryCandidateSchema = deviceDescriptorSchema.extend({
  transport: discoveryTransportSchema,
  endpoint: z.string().min(1).max(255).optional(),
  firstSeenAt: isoTimestampSchema,
  lastSeenAt: isoTimestampSchema,
})
export type DiscoveryCandidate = z.infer<typeof discoveryCandidateSchema>

/**
 * Pairing code alphabet: no 0, 1, I, O or U, so nothing in a code can be
 * mistaken for another character when it is read out loud or typed by hand.
 */
export const PAIRING_CODE_ALPHABET = '23456789ABCDEFGHJKLMNPQRSTWXYZ'
export const PAIRING_CODE_LENGTH = 8

export const PAIRING_STATES = [
  'awaiting_claim',
  'awaiting_confirmation',
  'paired',
  'expired',
  'cancelled',
  'locked',
] as const
export const pairingStateSchema = z.enum(PAIRING_STATES)
export type PairingState = z.infer<typeof pairingStateSchema>

export const DEFAULT_PAIRING_TTL_MS = 5 * 60_000
export const MAX_PAIRING_ATTEMPTS = 5

/**
 * How long a discovered peer stays listed after its last announce. LAN
 * announces repeat every few seconds, so a shorter window keeps stale peers
 * out of the picker.
 */
export const DEFAULT_CANDIDATE_TTL_MS = 90_000

export const pairingSessionSchema = z.object({
  sessionId: z.string().min(8).max(64),
  code: z.string().length(PAIRING_CODE_LENGTH),
  state: pairingStateSchema,
  createdAt: isoTimestampSchema,
  expiresAt: isoTimestampSchema,
  attempts: z.number().int().nonnegative(),
  maxAttempts: z.number().int().positive(),
  initiator: deviceDescriptorSchema,
  peer: deviceDescriptorSchema.nullable(),
  peerFingerprint: z.string().min(1).max(128).nullable(),
})
export type PairingSession = z.infer<typeof pairingSessionSchema>
