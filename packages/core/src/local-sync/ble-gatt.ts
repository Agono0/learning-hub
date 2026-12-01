/**
 * The BLE carriage for local sync (spec 26, DISC-023 to DISC-025).
 *
 * Bluetooth Low Energy is the transport that still works when there is no
 * network at all: pairing handshakes, presence, and small change sets. It is
 * also the slowest and the least private path, which is what this module is
 * about.
 *
 * Three rules drive it:
 *
 * 1. One service, five characteristics, 128-bit app-assigned UUIDs
 *    (DISC-023). A peer with a newer layout is refused clearly instead of
 *    being fed values it cannot read.
 * 2. BLE carries small payloads. Past the session cap the session escalates to
 *    LAN or Wi-Fi Direct when one exists, and when none does it chunks with
 *    acknowledgements and says the transfer will be slow (DISC-024). A resume
 *    never starts from zero.
 * 3. Every value on a characteristic is sealed with the existing E2EE envelope
 *    (DISC-025). Data between paired BLE devices is readable by other apps on
 *    the device, so app-layer encryption is mandatory and there is no plaintext
 *    fallback.
 */
import { isEncryptedSyncEnvelope } from '../sync-crypto'

// ─── GATT layout (DISC-023) ─────────────────────────────────────────────────

/** The one sync service. App-assigned, 128-bit, never a SIG 16-bit UUID. */
export const SYNC_SERVICE_UUID = '6f2a1c4e-9b3d-4f81-a7c2-1d5e8b0a3f61'

/** The characteristic set a sync peer expects to find. */
export const SYNC_CHARACTERISTIC_UUIDS = {
  handshake: '6f2a1c4e-9b3d-4f81-a7c2-1d5e8b0a3f62',
  manifest: '6f2a1c4e-9b3d-4f81-a7c2-1d5e8b0a3f63',
  chunk: '6f2a1c4e-9b3d-4f81-a7c2-1d5e8b0a3f64',
  ack: '6f2a1c4e-9b3d-4f81-a7c2-1d5e8b0a3f65',
  error: '6f2a1c4e-9b3d-4f81-a7c2-1d5e8b0a3f66',
} as const

export type SyncCharacteristic = keyof typeof SYNC_CHARACTERISTIC_UUIDS

/** Every characteristic, in the order a peer should subscribe. */
export const SYNC_CHARACTERISTICS: readonly SyncCharacteristic[] = [
  'handshake',
  'manifest',
  'chunk',
  'ack',
  'error',
]

/** The layout this build speaks. Versioning rides in the handshake (rule 5). */
export const GATT_LAYOUT_VERSION = 1

export function characteristicUuid(name: SyncCharacteristic): string {
  return SYNC_CHARACTERISTIC_UUIDS[name]
}

export type GattRefusal = 'layout-too-new' | 'protocol-unsupported'

export type GattNegotiation =
  | { ok: true; layoutVersion: number }
  | { ok: false; reason: GattRefusal; peerLayoutVersion: number }

/**
 * Picks the layout for a session. A peer on an older layout is served that
 * layout (we negotiate down); a peer on a newer one is refused with a reason,
 * because guessing at values it wrote would corrupt a sync silently. Protocol
 * version support is decided by the protocol-version module and passed in.
 */
export function negotiateGattLayout(opts: {
  peerLayoutVersion: number
  protocolSupported: boolean
}): GattNegotiation {
  if (!opts.protocolSupported) {
    return { ok: false, reason: 'protocol-unsupported', peerLayoutVersion: opts.peerLayoutVersion }
  }
  if (opts.peerLayoutVersion > GATT_LAYOUT_VERSION) {
    return { ok: false, reason: 'layout-too-new', peerLayoutVersion: opts.peerLayoutVersion }
  }
  return { ok: true, layoutVersion: Math.max(1, Math.floor(opts.peerLayoutVersion)) }
}

// ─── Payload sizing and escalation (DISC-024) ───────────────────────────────

/** A BLE session carries at most 64 KB. Past this, escalate (rule 1). */
export const BLE_SESSION_CAP_BYTES = 64 * 1024
/** Conservative application payload per chunk (rule 4). */
export const BLE_CHUNK_BYTES = 512
/** Past this, a BLE-only transfer warns that it will be slow (rule 3). */
export const BLE_SLOW_WARNING_BYTES = 16 * 1024

export type BleTransport = 'ble' | 'lan' | 'wifi-direct'

export interface TransportChoice {
  transport: BleTransport
  /** True when the payload was too big for BLE and a faster transport exists. */
  escalated: boolean
  /** True when the user should be told the transfer will be slow. */
  slow: boolean
}

/**
 * Chooses the transport for a payload of this size, or null when no transport
 * is available. Escalation prefers LAN over Wi-Fi Direct, and when neither is
 * available BLE still carries the payload, chunked and resumable, with the
 * slow warning (rules 2 and 3).
 */
export function chooseSessionTransport(opts: {
  payloadBytes: number
  bleAvailable: boolean
  lanAvailable: boolean
  wifiDirectAvailable: boolean
}): TransportChoice | null {
  const bytes = Math.max(0, Math.floor(opts.payloadBytes))
  const overCap = bytes > BLE_SESSION_CAP_BYTES
  if (overCap) {
    if (opts.lanAvailable) return { transport: 'lan', escalated: true, slow: false }
    if (opts.wifiDirectAvailable) return { transport: 'wifi-direct', escalated: true, slow: false }
  }
  if (opts.bleAvailable) {
    return { transport: 'ble', escalated: false, slow: bytes > BLE_SLOW_WARNING_BYTES }
  }
  if (opts.lanAvailable) return { transport: 'lan', escalated: overCap, slow: false }
  if (opts.wifiDirectAvailable) return { transport: 'wifi-direct', escalated: overCap, slow: false }
  return null
}

export interface BleChunkPlan {
  chunkBytes: number
  chunkCount: number
  /** Bytes in the last chunk, which is usually shorter. */
  lastChunkBytes: number
}

export function planBleChunks(
  payloadBytes: number,
  opts: { chunkBytes?: number } = {},
): BleChunkPlan {
  const chunkBytes = Math.max(1, Math.floor(opts.chunkBytes ?? BLE_CHUNK_BYTES))
  const bytes = Math.max(0, Math.floor(payloadBytes))
  const chunkCount = bytes === 0 ? 0 : Math.ceil(bytes / chunkBytes)
  const lastChunkBytes = chunkCount === 0 ? 0 : bytes - (chunkCount - 1) * chunkBytes
  return { chunkBytes, chunkCount, lastChunkBytes }
}

export interface BleResume {
  /** Chunks still to send; never the whole payload again (acceptance 2). */
  remainingChunks: number
  bytesRemaining: number
}

/**
 * What is left after a drop. A BLE session that lost its link resumes from the
 * last acknowledged chunk instead of starting over (rule 3, LSYN-004).
 */
export function resumeBleChunks(plan: BleChunkPlan, acknowledgedChunks: number): BleResume {
  const done = Math.max(0, Math.min(plan.chunkCount, Math.floor(acknowledgedChunks)))
  const remainingChunks = plan.chunkCount - done
  const sentBytes = done * plan.chunkBytes
  const totalBytes = (plan.chunkCount - 1) * plan.chunkBytes + plan.lastChunkBytes
  return { remainingChunks, bytesRemaining: Math.max(0, totalBytes - sentBytes) }
}

// ─── App-layer security (DISC-025) ──────────────────────────────────────────

/** App-layer encryption is mandatory on BLE, not optional (rule 1). */
export const BLE_REQUIRES_APP_LAYER_ENCRYPTION = true

/** True when a characteristic value carries the sealed envelope and nothing else. */
export function bleValueIsSealed(value: unknown): boolean {
  return isEncryptedSyncEnvelope(value)
}

export type BleHandshakeRefusal = 'plaintext-refused' | 'peer-not-sealed'

/**
 * Gates a BLE handshake: our own value must be sealed and so must the peer's.
 * There is no plaintext fallback mode (rules 3 and 4).
 */
export function acceptBleHandshake(opts: {
  localValue: unknown
  peerValue: unknown
}): { ok: true } | { ok: false; reason: BleHandshakeRefusal } {
  if (!bleValueIsSealed(opts.localValue)) return { ok: false, reason: 'plaintext-refused' }
  if (!bleValueIsSealed(opts.peerValue)) return { ok: false, reason: 'peer-not-sealed' }
  return { ok: true }
}
