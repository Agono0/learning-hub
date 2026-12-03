/**
 * BLE carriage for local sync (spec 26, DISC-023 to DISC-025): the GATT
 * layout and its negotiation, payload sizing with escalation and resume, and
 * the mandatory app-layer encryption with no plaintext fallback.
 */
import { describe, expect, it } from 'vitest'
import {
  BLE_CHUNK_BYTES,
  BLE_REQUIRES_APP_LAYER_ENCRYPTION,
  BLE_SESSION_CAP_BYTES,
  BLE_SLOW_WARNING_BYTES,
  GATT_LAYOUT_VERSION,
  SYNC_CHARACTERISTICS,
  SYNC_CHARACTERISTIC_UUIDS,
  SYNC_SERVICE_UUID,
  acceptBleHandshake,
  bleValueIsSealed,
  characteristicUuid,
  chooseSessionTransport,
  negotiateGattLayout,
  planBleChunks,
  resumeBleChunks,
  type EncryptedSyncEnvelope,
} from '../src'

const envelope: EncryptedSyncEnvelope = {
  encrypted: true,
  v: 1,
  kdf: 'PBKDF2-SHA256',
  iterations: 210_000,
  cipher: 'AES-256-GCM',
  salt: 'c2FsdHNhbHRzYWx0c2FsdA==',
  iv: 'aXZpdnZpdnZpdg==',
  ciphertext: 'Y2lwaGVydGV4dGNpcGhlcnRleHQ=',
  exportedAt: '2026-12-01T00:00:00.000Z',
}

describe('GATT layout (DISC-023)', () => {
  it('has one service and the five characteristics the spec names', () => {
    expect(SYNC_SERVICE_UUID).toMatch(/^[0-9a-f-]{36}$/)
    expect(SYNC_CHARACTERISTICS).toEqual(['handshake', 'manifest', 'chunk', 'ack', 'error'])
    for (const name of SYNC_CHARACTERISTICS) {
      expect(characteristicUuid(name)).toMatch(/^[0-9a-f-]{36}$/)
      // 128-bit app-assigned only: no SIG 16-bit UUIDs anywhere.
      expect(characteristicUuid(name)).not.toMatch(/^0000[0-9a-f]{4}/)
    }
  })

  it('gives every characteristic its own UUID', () => {
    const uuids = SYNC_CHARACTERISTICS.map(characteristicUuid)
    expect(new Set(uuids).size).toBe(uuids.length)
    expect(uuids).not.toContain(SYNC_SERVICE_UUID)
    expect(Object.keys(SYNC_CHARACTERISTIC_UUIDS)).toHaveLength(SYNC_CHARACTERISTICS.length)
  })

  it('negotiates down to an older peer layout', () => {
    expect(negotiateGattLayout({ peerLayoutVersion: 1, protocolSupported: true })).toEqual({
      ok: true,
      layoutVersion: 1,
    })
    expect(negotiateGattLayout({ peerLayoutVersion: 0, protocolSupported: true })).toEqual({
      ok: true,
      layoutVersion: 1,
    })
  })

  it('refuses a newer layout and an unsupported protocol with a clear reason (rule 5)', () => {
    expect(
      negotiateGattLayout({ peerLayoutVersion: GATT_LAYOUT_VERSION + 1, protocolSupported: true }),
    ).toEqual({
      ok: false,
      reason: 'layout-too-new',
      peerLayoutVersion: GATT_LAYOUT_VERSION + 1,
    })
    expect(negotiateGattLayout({ peerLayoutVersion: 1, protocolSupported: false })).toMatchObject({
      ok: false,
      reason: 'protocol-unsupported',
    })
  })
})

describe('payload sizing and escalation (DISC-024)', () => {
  const allAvailable = { bleAvailable: true, lanAvailable: true, wifiDirectAvailable: true }

  it('keeps a small payload on BLE', () => {
    expect(chooseSessionTransport({ payloadBytes: 4 * 1024, ...allAvailable })).toEqual({
      transport: 'ble',
      escalated: false,
      slow: false,
    })
  })

  it('warns that a larger BLE transfer is slow (rule 3)', () => {
    expect(
      chooseSessionTransport({ payloadBytes: BLE_SLOW_WARNING_BYTES + 1, ...allAvailable }),
    ).toMatchObject({ transport: 'ble', slow: true })
  })

  it('escalates over the cap, preferring LAN then Wi-Fi Direct (rule 2)', () => {
    const big = { payloadBytes: BLE_SESSION_CAP_BYTES + 1 }
    expect(chooseSessionTransport({ ...big, ...allAvailable })).toEqual({
      transport: 'lan',
      escalated: true,
      slow: false,
    })
    expect(
      chooseSessionTransport({
        ...big,
        bleAvailable: true,
        lanAvailable: false,
        wifiDirectAvailable: true,
      }),
    ).toEqual({ transport: 'wifi-direct', escalated: true, slow: false })
  })

  it('still carries an over-cap payload on BLE when nothing faster exists', () => {
    expect(
      chooseSessionTransport({
        payloadBytes: BLE_SESSION_CAP_BYTES * 2,
        bleAvailable: true,
        lanAvailable: false,
        wifiDirectAvailable: false,
      }),
    ).toEqual({ transport: 'ble', escalated: false, slow: true })
  })

  it('returns nothing when no transport is available', () => {
    expect(
      chooseSessionTransport({
        payloadBytes: 1024,
        bleAvailable: false,
        lanAvailable: false,
        wifiDirectAvailable: false,
      }),
    ).toBeNull()
  })

  it('chunks with the conservative default and a shorter last chunk (rule 4)', () => {
    expect(planBleChunks(0)).toEqual({
      chunkBytes: BLE_CHUNK_BYTES,
      chunkCount: 0,
      lastChunkBytes: 0,
    })
    expect(planBleChunks(BLE_CHUNK_BYTES * 2)).toEqual({
      chunkBytes: BLE_CHUNK_BYTES,
      chunkCount: 2,
      lastChunkBytes: BLE_CHUNK_BYTES,
    })
    expect(planBleChunks(BLE_CHUNK_BYTES * 2 + 10)).toEqual({
      chunkBytes: BLE_CHUNK_BYTES,
      chunkCount: 3,
      lastChunkBytes: 10,
    })
  })

  it('resumes from the last acknowledged chunk instead of restarting (acceptance 2)', () => {
    const plan = planBleChunks(BLE_CHUNK_BYTES * 4)
    expect(resumeBleChunks(plan, 3)).toEqual({
      remainingChunks: 1,
      bytesRemaining: BLE_CHUNK_BYTES,
    })
    expect(resumeBleChunks(plan, 0)).toEqual({
      remainingChunks: 4,
      bytesRemaining: BLE_CHUNK_BYTES * 4,
    })
    // A nonsense ack count cannot make the resume send more than the payload.
    expect(resumeBleChunks(plan, 99)).toEqual({ remainingChunks: 0, bytesRemaining: 0 })
    expect(resumeBleChunks(plan, -3).remainingChunks).toBe(4)
  })

  it('counts the short last chunk in the remaining bytes', () => {
    const plan = planBleChunks(BLE_CHUNK_BYTES + 100)
    expect(resumeBleChunks(plan, 1)).toEqual({ remainingChunks: 1, bytesRemaining: 100 })
  })
})

describe('app-layer security (DISC-025)', () => {
  it('is mandatory, never optional (rule 1)', () => {
    expect(BLE_REQUIRES_APP_LAYER_ENCRYPTION).toBe(true)
  })

  it('treats only the sealed envelope as sealed (rule 3)', () => {
    expect(bleValueIsSealed(envelope)).toBe(true)
    expect(bleValueIsSealed({ cardId: 4, front: 'plain' })).toBe(false)
    expect(bleValueIsSealed('handshake')).toBe(false)
    expect(bleValueIsSealed(null)).toBe(false)
  })

  it('refuses a handshake that would carry plaintext, with no fallback mode (rule 4)', () => {
    expect(acceptBleHandshake({ localValue: envelope, peerValue: envelope })).toEqual({ ok: true })
    expect(acceptBleHandshake({ localValue: { version: 1 }, peerValue: envelope })).toEqual({
      ok: false,
      reason: 'plaintext-refused',
    })
    expect(acceptBleHandshake({ localValue: envelope, peerValue: { version: 1 } })).toEqual({
      ok: false,
      reason: 'peer-not-sealed',
    })
  })
})
