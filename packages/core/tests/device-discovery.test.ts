import { describe, expect, it } from 'vitest'

import {
  DEFAULT_CANDIDATE_TTL_MS,
  DEFAULT_PAIRING_TTL_MS,
  LOCAL_PROTOCOL_SUPPORT,
  MAX_PAIRING_ATTEMPTS,
  PAIRING_CODE_ALPHABET,
  PAIRING_CODE_LENGTH,
  buildAnnounce,
  cancelPairingSession,
  claimPairingSession,
  confirmPairingSession,
  createPairingSession,
  decodeDiscoveryMessage,
  encodeDiscoveryMessage,
  fingerprintPublicKey,
  forgetDiscoveryCandidate,
  formatPairingCode,
  generatePairingCode,
  intersectCapabilities,
  isPairingOpen,
  isValidDeviceId,
  isWellFormedPairingCode,
  mergeDiscoveryCandidate,
  negotiateProtocolVersion,
  normalizeDeviceName,
  normalizePairingCode,
  pairingRemainingMs,
  pruneStaleCandidates,
  recordPairingFailure,
  selectPairingCandidates,
  settlePairingSession,
  upsertDiscoveryCandidate,
  verifyPairingCode,
  type DeviceDescriptor,
  type DiscoveryCandidate,
} from '../src/device-discovery'

const NOW = Date.parse('2026-12-01T00:00:00.000Z')
const iso = (offsetMs: number): string => new Date(NOW + offsetMs).toISOString()

const device = (over: Partial<DeviceDescriptor> = {}): DeviceDescriptor => ({
  deviceId: 'device-aaaa-1111',
  name: 'Desk PC',
  platform: 'windows',
  appVersion: '1.4.0',
  protocolVersion: 1,
  minProtocolVersion: 1,
  capabilities: [],
  ...over,
})

const candidate = (over: Partial<DiscoveryCandidate> = {}): DiscoveryCandidate => ({
  ...device(),
  transport: 'lan',
  firstSeenAt: iso(0),
  lastSeenAt: iso(0),
  ...over,
})

describe('device identity', () => {
  it('trims, collapses whitespace and removes invisible characters from a name', () => {
    expect(normalizeDeviceName('  Kitchen\u202e   PC  ', 'android')).toBe('Kitchen PC')
    expect(normalizeDeviceName('Studio\u200bMac\ufeff', 'macos')).toBe('Studio Mac')
  })

  it('falls back to the platform default when nothing visible is left', () => {
    expect(normalizeDeviceName('', 'android')).toBe('Android device')
    expect(normalizeDeviceName('   ', 'windows')).toBe('Windows device')
    expect(normalizeDeviceName('\u200b\u200b', 'ios')).toBe('iPhone or iPad')
  })

  it('clamps by code point so a clamped name never splits a character', () => {
    const clamped = normalizeDeviceName('👍'.repeat(70), 'web')
    expect(Array.from(clamped)).toHaveLength(64)
    expect(clamped.length).toBe(128)
    expect(clamped).not.toContain('\ufffd')
  })

  it('accepts url-safe device ids only', () => {
    expect(isValidDeviceId('device-aaaa-1111')).toBe(true)
    expect(isValidDeviceId('short')).toBe(false)
    expect(isValidDeviceId('has space here')).toBe(false)
    expect(isValidDeviceId(42)).toBe(false)
  })

  it('fingerprints a public key stably and distinguishes different keys', async () => {
    const first = await fingerprintPublicKey('public-key-one')
    const again = await fingerprintPublicKey('public-key-one')
    const other = await fingerprintPublicKey('public-key-two')
    expect(first).toBe(again)
    expect(first).not.toBe(other)
    expect(first).toHaveLength(22)
    await expect(fingerprintPublicKey('   ')).rejects.toThrow()
  })
})

describe('pairing codes', () => {
  it('builds the expected code from pinned random bytes', () => {
    const zeros = (length: number): Uint8Array => new Uint8Array(length)
    expect(generatePairingCode(zeros)).toBe('22222222')
  })

  it('drops bytes in the rejection window instead of biasing characters', () => {
    let calls = 0
    const skewed = (length: number): Uint8Array => {
      calls += 1
      const bytes = new Uint8Array(length)
      bytes.fill(calls === 1 ? 255 : 5)
      return bytes
    }
    expect(generatePairingCode(skewed)).toBe('77777777')
  })

  it('generates codes from the alphabet with a matching checksum', () => {
    for (let i = 0; i < 25; i++) {
      const code = generatePairingCode()
      expect(code).toHaveLength(PAIRING_CODE_LENGTH)
      for (const char of code) expect(PAIRING_CODE_ALPHABET).toContain(char)
      expect(isWellFormedPairingCode(code)).toBe(true)
    }
  })

  it('accepts a typed code with spaces, dashes and lower case', () => {
    expect(normalizePairingCode('abcd-efgh')).toBe('ABCDEFGH')
    expect(normalizePairingCode(' abcd efgh ')).toBe('ABCDEFGH')
    expect(normalizePairingCode('abcd')).toBeNull()
    expect(normalizePairingCode('ABCDEFGO')).toBeNull()
  })

  it('rejects a single mistyped character through the checksum', () => {
    const code = generatePairingCode()
    const replacement = code.charAt(0) === 'A' ? 'B' : 'A'
    const mistyped = replacement + code.slice(1)
    expect(isWellFormedPairingCode(code)).toBe(true)
    expect(isWellFormedPairingCode(mistyped)).toBe(false)
  })

  it('verifies a code regardless of typing format and rejects a different one', () => {
    expect(verifyPairingCode('abcd-efgh', 'ABCDEFGH')).toBe(true)
    expect(verifyPairingCode('ABCDEFGH', 'ABCDEFGJ')).toBe(false)
    expect(verifyPairingCode('nope', 'ABCDEFGH')).toBe(false)
  })

  it('formats a code in the two groups people read out', () => {
    expect(formatPairingCode('abcdefgh')).toBe('ABCD-EFGH')
    expect(formatPairingCode('  ')).toBe('')
  })
})

describe('pairing session', () => {
  const code = 'ABCDEFGK'

  it('starts awaiting a claim with a deadline', () => {
    const session = createPairingSession({
      sessionId: 'session-0001',
      code,
      initiator: device(),
      nowMs: NOW,
    })
    expect(session.state).toBe('awaiting_claim')
    expect(session.expiresAt).toBe(iso(DEFAULT_PAIRING_TTL_MS))
    expect(session.attempts).toBe(0)
    expect(session.maxAttempts).toBe(MAX_PAIRING_ATTEMPTS)
    expect(session.peer).toBeNull()
  })

  it('refuses to start from a code with a bad checksum or a short session id', () => {
    expect(() =>
      createPairingSession({
        sessionId: 'session-0001',
        code: 'AAAAAAAA',
        initiator: device(),
        nowMs: NOW,
      }),
    ).toThrow()
    expect(() =>
      createPairingSession({ sessionId: 'short', code, initiator: device(), nowMs: NOW }),
    ).toThrow()
  })

  it('moves to awaiting confirmation when the other device claims it', () => {
    const session = createPairingSession({
      sessionId: 'session-0001',
      code,
      initiator: device(),
      nowMs: NOW,
    })
    const peer = device({ deviceId: 'device-bbbb-2222', name: 'Phone', platform: 'android' })
    const claimed = claimPairingSession(session, { peer, nowMs: NOW + 1000 })
    expect(claimed.ok).toBe(true)
    expect(claimed.session.state).toBe('awaiting_confirmation')
    expect(claimed.session.peer?.deviceId).toBe('device-bbbb-2222')
  })

  it('allows one claim per session', () => {
    const session = createPairingSession({
      sessionId: 'session-0001',
      code,
      initiator: device(),
      nowMs: NOW,
    })
    const first = claimPairingSession(session, {
      peer: device({ deviceId: 'device-bbbb-2222' }),
      nowMs: NOW,
    })
    const second = claimPairingSession(first.session, {
      peer: device({ deviceId: 'device-cccc-3333' }),
      nowMs: NOW + 1,
    })
    expect(second.ok).toBe(false)
    if (!second.ok) expect(second.reason).toBe('not_awaiting_claim')
  })

  it('refuses a device pairing with itself', () => {
    const session = createPairingSession({
      sessionId: 'session-0001',
      code,
      initiator: device(),
      nowMs: NOW,
    })
    const result = claimPairingSession(session, { peer: device(), nowMs: NOW })
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.reason).toBe('self_pairing')
  })

  it('expires on the clock and reports it', () => {
    const session = createPairingSession({
      sessionId: 'session-0001',
      code,
      initiator: device(),
      nowMs: NOW,
    })
    const late = claimPairingSession(session, {
      peer: device({ deviceId: 'device-bbbb-2222' }),
      nowMs: NOW + DEFAULT_PAIRING_TTL_MS + 1,
    })
    expect(late.ok).toBe(false)
    if (!late.ok) {
      expect(late.reason).toBe('expired')
      expect(late.session.state).toBe('expired')
    }
    expect(isPairingOpen(session, NOW + DEFAULT_PAIRING_TTL_MS + 1)).toBe(false)
    expect(pairingRemainingMs(session, NOW + DEFAULT_PAIRING_TTL_MS + 1)).toBe(0)
    expect(pairingRemainingMs(session, NOW + 1000)).toBe(DEFAULT_PAIRING_TTL_MS - 1000)
  })

  it('confirms once, and a repeated confirmation with the same fingerprint is safe', () => {
    const session = createPairingSession({
      sessionId: 'session-0001',
      code,
      initiator: device(),
      nowMs: NOW,
    })
    const claimed = claimPairingSession(session, {
      peer: device({ deviceId: 'device-bbbb-2222' }),
      nowMs: NOW,
    })
    const confirmed = confirmPairingSession(claimed.session, {
      nowMs: NOW + 2000,
      peerFingerprint: ' fp-1234567890 ',
    })
    expect(confirmed.ok).toBe(true)
    expect(confirmed.session.state).toBe('paired')
    expect(confirmed.session.peerFingerprint).toBe('fp-1234567890')

    const repeated = confirmPairingSession(confirmed.session, {
      nowMs: NOW + 3000,
      peerFingerprint: 'fp-1234567890',
    })
    expect(repeated.ok).toBe(true)

    const conflicting = confirmPairingSession(confirmed.session, {
      nowMs: NOW + 3000,
      peerFingerprint: 'fp-9999999999',
    })
    expect(conflicting.ok).toBe(false)
    if (!conflicting.ok) expect(conflicting.reason).toBe('peer_mismatch')
  })

  it('refuses confirmation before a claim', () => {
    const session = createPairingSession({
      sessionId: 'session-0001',
      code,
      initiator: device(),
      nowMs: NOW,
    })
    const result = confirmPairingSession(session, { nowMs: NOW, peerFingerprint: 'fp-1234567890' })
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.reason).toBe('not_awaiting_confirmation')
  })

  it('counts failed attempts and locks the session at the limit', () => {
    let session = createPairingSession({
      sessionId: 'session-0001',
      code,
      initiator: device(),
      nowMs: NOW,
      maxAttempts: 3,
    })
    session = recordPairingFailure(session, { nowMs: NOW + 1 })
    session = recordPairingFailure(session, { nowMs: NOW + 2 })
    expect(session.state).toBe('awaiting_claim')
    expect(session.attempts).toBe(2)
    session = recordPairingFailure(session, { nowMs: NOW + 3 })
    expect(session.state).toBe('locked')
    expect(session.attempts).toBe(3)

    const afterLock = claimPairingSession(session, {
      peer: device({ deviceId: 'device-bbbb-2222' }),
      nowMs: NOW + 4,
    })
    expect(afterLock.ok).toBe(false)
    if (!afterLock.ok) expect(afterLock.reason).toBe('locked')
  })

  it('leaves a paired session alone when a late failure arrives', () => {
    const session = createPairingSession({
      sessionId: 'session-0001',
      code,
      initiator: device(),
      nowMs: NOW,
    })
    const claimed = claimPairingSession(session, {
      peer: device({ deviceId: 'device-bbbb-2222' }),
      nowMs: NOW,
    })
    const confirmed = confirmPairingSession(claimed.session, {
      nowMs: NOW + 1,
      peerFingerprint: 'fp-1234567890',
    })
    const after = recordPairingFailure(confirmed.session, { nowMs: NOW + 2 })
    expect(after.state).toBe('paired')
    expect(after.attempts).toBe(0)
  })

  it('cancels an open session and keeps a settled one', () => {
    const session = createPairingSession({
      sessionId: 'session-0001',
      code,
      initiator: device(),
      nowMs: NOW,
    })
    expect(cancelPairingSession(session, NOW + 1).state).toBe('cancelled')
    expect(settlePairingSession(session, NOW + DEFAULT_PAIRING_TTL_MS).state).toBe('expired')
  })
})

describe('peer registry', () => {
  it('merges two sightings of one device', () => {
    const older = candidate({
      name: 'Old name',
      transport: 'relay',
      firstSeenAt: iso(-5000),
      lastSeenAt: iso(-5000),
      capabilities: ['sync'],
    })
    const newer = candidate({
      name: 'New name',
      transport: 'lan',
      firstSeenAt: iso(-1000),
      lastSeenAt: iso(-1000),
      capabilities: ['pair'],
    })
    const merged = mergeDiscoveryCandidate(older, newer)
    expect(merged.name).toBe('New name')
    expect(merged.transport).toBe('lan')
    expect(merged.firstSeenAt).toBe(iso(-5000))
    expect(merged.lastSeenAt).toBe(iso(-1000))
    expect(merged.capabilities).toEqual(['pair', 'sync'])
  })

  it('keeps the newest description when the late sighting is older', () => {
    const newer = candidate({ name: 'New name', lastSeenAt: iso(-1000) })
    const older = candidate({ name: 'Old name', lastSeenAt: iso(-9000) })
    const merged = mergeDiscoveryCandidate(newer, older)
    expect(merged.name).toBe('New name')
    expect(merged.lastSeenAt).toBe(iso(-1000))
  })

  it('keeps one row per device and orders by transport', () => {
    const relayed = candidate({ deviceId: 'device-bbbb-2222', transport: 'relay', name: 'Phone' })
    const direct = candidate({ deviceId: 'device-aaaa-1111', transport: 'lan', name: 'Desk PC' })
    const list = upsertDiscoveryCandidate(upsertDiscoveryCandidate([], relayed), direct)
    expect(list.map((row) => row.deviceId)).toEqual(['device-aaaa-1111', 'device-bbbb-2222'])

    const updated = upsertDiscoveryCandidate(list, {
      ...direct,
      name: 'Desk PC renamed',
      lastSeenAt: iso(1000),
    })
    expect(updated).toHaveLength(2)
    expect(updated.find((row) => row.deviceId === 'device-aaaa-1111')?.name).toBe('Desk PC renamed')
  })

  it('drops peers that stopped announcing', () => {
    const fresh = candidate({ deviceId: 'device-aaaa-1111', lastSeenAt: iso(-1000) })
    const stale = candidate({
      deviceId: 'device-bbbb-2222',
      lastSeenAt: iso(-DEFAULT_CANDIDATE_TTL_MS - 1),
    })
    const kept = pruneStaleCandidates([fresh, stale], { nowMs: NOW })
    expect(kept.map((row) => row.deviceId)).toEqual(['device-aaaa-1111'])
  })

  it('offers only pairable peers to the picker', () => {
    const self = candidate({ deviceId: 'device-self-0000' })
    const compatible = candidate({ deviceId: 'device-bbbb-2222' })
    const tooNew = candidate({
      deviceId: 'device-cccc-3333',
      protocolVersion: 3,
      minProtocolVersion: 2,
    })
    const options = {
      selfDeviceId: 'device-self-0000',
      support: LOCAL_PROTOCOL_SUPPORT,
      nowMs: NOW,
    }
    const picked = selectPairingCandidates([self, compatible, tooNew], options)
    expect(picked.map((row) => row.deviceId)).toEqual(['device-bbbb-2222'])
    expect(forgetDiscoveryCandidate(picked, 'device-bbbb-2222')).toEqual([])
  })
})

describe('discovery protocol', () => {
  it('round-trips an announce through the wire format', () => {
    const announce = buildAnnounce(device({ capabilities: ['pair', 'sync'] }), iso(0))
    const decoded = decodeDiscoveryMessage(encodeDiscoveryMessage(announce))
    expect(decoded.ok).toBe(true)
    if (decoded.ok && decoded.message.type === 'announce') {
      expect(decoded.message.payload.deviceId).toBe('device-aaaa-1111')
      expect(decoded.message.payload.capabilities).toEqual(['pair', 'sync'])
    }
  })

  it('reports unparseable input as malformed', () => {
    expect(decodeDiscoveryMessage('not json')).toEqual({ ok: false, reason: 'malformed' })
    expect(decodeDiscoveryMessage(null)).toEqual({ ok: false, reason: 'malformed' })
    expect(decodeDiscoveryMessage([1, 2, 3])).toEqual({ ok: false, reason: 'malformed' })
    expect(decodeDiscoveryMessage({ v: 0, type: 'announce' })).toEqual({
      ok: false,
      reason: 'malformed',
    })
  })

  it('separates an unsupported protocol from a broken payload', () => {
    const announce = buildAnnounce(device(), iso(0))
    expect(decodeDiscoveryMessage({ ...announce, v: 2 })).toEqual({
      ok: false,
      reason: 'unsupported_version',
    })
    expect(
      decodeDiscoveryMessage({ ...announce, payload: { deviceId: 'device-aaaa-1111' } }),
    ).toEqual({ ok: false, reason: 'invalid_payload' })
  })

  it('negotiates the newest version both sides accept', () => {
    expect(
      negotiateProtocolVersion(
        { protocolVersion: 1, minProtocolVersion: 1 },
        LOCAL_PROTOCOL_SUPPORT,
      ),
    ).toBe(1)
    expect(
      negotiateProtocolVersion(
        { protocolVersion: 3, minProtocolVersion: 1 },
        LOCAL_PROTOCOL_SUPPORT,
      ),
    ).toBe(1)
    expect(
      negotiateProtocolVersion(
        { protocolVersion: 3, minProtocolVersion: 2 },
        LOCAL_PROTOCOL_SUPPORT,
      ),
    ).toBeNull()
    expect(
      negotiateProtocolVersion(
        { protocolVersion: 3, minProtocolVersion: 1 },
        { protocolVersion: 2, minProtocolVersion: 1 },
      ),
    ).toBe(2)
    expect(
      negotiateProtocolVersion(
        { protocolVersion: 1, minProtocolVersion: 3 },
        LOCAL_PROTOCOL_SUPPORT,
      ),
    ).toBeNull()
  })

  it('intersects capabilities without duplicates', () => {
    expect(intersectCapabilities(['sync', 'pair', 'export'], ['export', 'pair', 'other'])).toEqual([
      'export',
      'pair',
    ])
    expect(intersectCapabilities([], ['pair'])).toEqual([])
  })
})
