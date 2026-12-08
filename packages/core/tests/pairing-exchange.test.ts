import { describe, expect, it } from 'vitest'

import {
  DEFAULT_CLAIM_FAILURE_LIMIT,
  DEFAULT_CLAIM_WINDOW_MS,
  DEFAULT_CREATE_LIMIT,
  DEFAULT_PAIRING_TTL_MS,
  cancelExchange,
  checkRate,
  claimExchange,
  confirmExchange,
  createExchange,
  emptyRateState,
  generatePairingCode,
  isExchangeLive,
  pairingLookupKey,
  peerViewOf,
  purgeableExchanges,
  recordRateEvent,
  type DeviceDescriptor,
  type ExchangeRecord,
  type RateState,
} from '../src/device-discovery'

const NOW = Date.parse('2026-12-01T00:00:00.000Z')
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
const phone = device({ deviceId: 'device-bbbb-2222', name: 'Phone', platform: 'android' })
const FP_A = 'fp-aaaaaaaaaaaaaaaa'
const FP_B = 'fp-bbbbbbbbbbbbbbbb'

async function open(
  code = generatePairingCode(),
  nowMs = NOW,
): Promise<{ code: string; record: ExchangeRecord }> {
  const created = await createExchange({
    sessionId: 'session-0001',
    code,
    initiator: device(),
    nowMs,
  })
  if (!created.ok) throw new Error(created.reason)
  return { code, record: created.record }
}

describe('lookup key', () => {
  it('is stable across typing formats and never contains the code', async () => {
    const code = generatePairingCode()
    const a = await pairingLookupKey(code)
    const b = await pairingLookupKey(`${code.slice(0, 4)}-${code.slice(4)}`.toLowerCase())
    expect(a).toBe(b)
    expect(a).toHaveLength(64)
    expect(a).not.toContain(code.toLowerCase())
  })

  it('refuses a code with a bad checksum or shape', async () => {
    expect(await pairingLookupKey('nope')).toBeNull()
    expect(await pairingLookupKey('AAAAAAAA')).toBeNull()
  })
})

describe('rate limiter', () => {
  it('blocks at the limit and recovers when events leave the window', () => {
    let state = emptyRateState()
    for (let i = 0; i < 3; i++) state = recordRateEvent(state, { nowMs: NOW + i, windowMs: 1000 })
    const blocked = checkRate(state, { nowMs: NOW + 10, limit: 3, windowMs: 1000 })
    expect(blocked.allowed).toBe(false)
    expect(blocked.retryAfterMs).toBe(990)
    expect(checkRate(state, { nowMs: NOW + 1000, limit: 3, windowMs: 1000 }).allowed).toBe(true)
  })
})

describe('create', () => {
  it('stores a lookup key and an expiry, not the code', async () => {
    const { code, record } = await open()
    expect(record.state).toBe('open')
    expect(record.expiresAtMs).toBe(NOW + DEFAULT_PAIRING_TTL_MS)
    expect(JSON.stringify(record)).not.toContain(code)
  })

  it('rejects a bad code, a bad device and a flood of creates', async () => {
    const base = { sessionId: 'session-0001', nowMs: NOW }
    expect(await createExchange({ ...base, code: 'AAAAAAAA', initiator: device() })).toMatchObject({
      ok: false,
      reason: 'invalid_code',
    })
    expect(
      await createExchange({ ...base, code: generatePairingCode(), initiator: { deviceId: 'x' } }),
    ).toMatchObject({ ok: false, reason: 'invalid_device' })
    let rate = emptyRateState()
    for (let i = 0; i < DEFAULT_CREATE_LIMIT; i++) {
      const made = await createExchange({
        ...base,
        code: generatePairingCode(),
        initiator: device(),
        createRate: rate,
      })
      if (!made.ok) throw new Error('unexpected')
      rate = made.createRate
    }
    expect(
      await createExchange({
        ...base,
        code: generatePairingCode(),
        initiator: device(),
        createRate: rate,
      }),
    ).toMatchObject({ ok: false, reason: 'rate_limited' })
  })
})

describe('claim', () => {
  it('lets one other device claim an open record', async () => {
    const { code, record } = await open()
    const claimed = await claimExchange({ code, peer: phone, nowMs: NOW + 1000, records: [record] })
    expect(claimed.ok).toBe(true)
    if (claimed.ok) {
      expect(claimed.record.state).toBe('claimed')
      expect(claimed.record.claimer?.deviceId).toBe('device-bbbb-2222')
    }
  })

  it('refuses a second claim, a self claim, an expired record and an unknown code', async () => {
    const { code, record } = await open()
    const first = await claimExchange({ code, peer: phone, nowMs: NOW, records: [record] })
    if (!first.ok) throw new Error('unexpected')
    const other = device({ deviceId: 'device-cccc-3333' })
    expect(
      await claimExchange({ code, peer: other, nowMs: NOW, records: [first.record] }),
    ).toMatchObject({
      ok: false,
      reason: 'already_claimed',
    })
    expect(
      await claimExchange({ code, peer: device(), nowMs: NOW, records: [record] }),
    ).toMatchObject({
      reason: 'self_pairing',
    })
    expect(
      await claimExchange({
        code,
        peer: phone,
        nowMs: NOW + DEFAULT_PAIRING_TTL_MS,
        records: [record],
      }),
    ).toMatchObject({ reason: 'expired' })
    expect(
      await claimExchange({
        code: generatePairingCode(),
        peer: phone,
        nowMs: NOW,
        records: [record],
      }),
    ).toMatchObject({ reason: 'not_found' })
  })

  // This test used to be named "blocks the actor at the limit, even for the right code", and that
  // "even" was the defect #5865 describes: the budget's key is the caller's address, so behind a proxy
  // one client's failures refused every other client's valid code. The budget still counts every
  // failure and still refuses further guesses; what it no longer refuses is the code itself.
  it('counts every failure, refuses further guesses at the limit, and admits the code that names a live record', async () => {
    const { code, record } = await open()
    let rate = emptyRateState()
    for (let i = 0; i < DEFAULT_CLAIM_FAILURE_LIMIT; i++) {
      const miss = await claimExchange({
        code: i % 2 ? 'garbage' : generatePairingCode(),
        peer: phone,
        nowMs: NOW + i,
        records: [record],
        claimRate: rate,
      })
      expect(miss.ok).toBe(false)
      rate = miss.claimRate
    }
    const blockedGuess = await claimExchange({
      code: generatePairingCode(),
      peer: phone,
      nowMs: NOW + 100,
      records: [record],
      claimRate: rate,
    })
    expect(blockedGuess).toMatchObject({ ok: false, reason: 'rate_limited' })
    const claim = await claimExchange({
      code,
      peer: phone,
      nowMs: NOW + 100,
      records: [record],
      claimRate: rate,
    })
    expect(claim.ok).toBe(true)
  })
})

describe('confirm and complete', () => {
  async function claimed() {
    const { code, record } = await open()
    const result = await claimExchange({ code, peer: phone, nowMs: NOW, records: [record] })
    if (!result.ok) throw new Error('unexpected')
    return result.record
  }

  it('completes only after both sides confirm, and each side gets the other device', async () => {
    const record = await claimed()
    const half = confirmExchange(record, {
      deviceId: 'device-aaaa-1111',
      fingerprint: FP_B,
      nowMs: NOW,
    })
    if (!half.ok) throw new Error('unexpected')
    expect(half.record.state).toBe('claimed')
    expect(peerViewOf(half.record, 'device-aaaa-1111')).toBeNull()
    const full = confirmExchange(half.record, {
      deviceId: 'device-bbbb-2222',
      fingerprint: FP_A,
      nowMs: NOW,
    })
    if (!full.ok) throw new Error('unexpected')
    expect(full.record.state).toBe('completed')
    expect(peerViewOf(full.record, 'device-aaaa-1111')).toEqual({
      peer: phone,
      peerConfirmedFingerprint: FP_B,
    })
    expect(peerViewOf(full.record, 'device-bbbb-2222')?.peer.deviceId).toBe('device-aaaa-1111')
    expect(peerViewOf(full.record, 'device-zzzz-9999')).toBeNull()
  })

  it('refuses early, stranger, changed and late confirmations; repeat is safe', async () => {
    const { record: openRecord } = await open()
    expect(
      confirmExchange(openRecord, { deviceId: 'device-aaaa-1111', fingerprint: FP_B, nowMs: NOW }),
    ).toEqual({
      ok: false,
      reason: 'not_claimed',
    })
    const record = await claimed()
    expect(
      confirmExchange(record, { deviceId: 'device-zzzz-9999', fingerprint: FP_B, nowMs: NOW }),
    ).toEqual({
      ok: false,
      reason: 'not_a_party',
    })
    const once = confirmExchange(record, {
      deviceId: 'device-aaaa-1111',
      fingerprint: FP_B,
      nowMs: NOW,
    })
    if (!once.ok) throw new Error('unexpected')
    expect(
      confirmExchange(once.record, { deviceId: 'device-aaaa-1111', fingerprint: FP_B, nowMs: NOW })
        .ok,
    ).toBe(true)
    expect(
      confirmExchange(once.record, { deviceId: 'device-aaaa-1111', fingerprint: FP_A, nowMs: NOW }),
    ).toEqual({
      ok: false,
      reason: 'fingerprint_changed',
    })
    expect(
      confirmExchange(record, {
        deviceId: 'device-aaaa-1111',
        fingerprint: FP_B,
        nowMs: NOW + DEFAULT_PAIRING_TTL_MS,
      }),
    ).toEqual({ ok: false, reason: 'expired' })
  })

  it('lets only the initiator cancel, and purges settled or expired records', async () => {
    const record = await claimed()
    expect(cancelExchange(record, 'device-bbbb-2222').state).toBe('claimed')
    const cancelled = cancelExchange(record, 'device-aaaa-1111')
    expect(cancelled.state).toBe('cancelled')
    expect(isExchangeLive(cancelled, NOW)).toBe(false)
    expect(purgeableExchanges([record, cancelled], NOW).map((r) => r.state)).toEqual(['cancelled'])
    expect(purgeableExchanges([record], NOW + DEFAULT_PAIRING_TTL_MS)).toHaveLength(1)
  })
})

describe('the actor budget refuses failures, not claims (#5865)', () => {
  // The budget's key is the caller's address, which a claimant does not control: behind a proxy every
  // client shares it. Spending it must stop guessing, not stop the person holding a valid code.
  async function spentBudget(): Promise<RateState> {
    let state = emptyRateState()
    for (let i = 0; i <= DEFAULT_CLAIM_FAILURE_LIMIT; i++) {
      state = recordRateEvent(state, { nowMs: NOW, windowMs: DEFAULT_CLAIM_WINDOW_MS })
    }
    expect(
      checkRate(state, {
        nowMs: NOW,
        limit: DEFAULT_CLAIM_FAILURE_LIMIT,
        windowMs: DEFAULT_CLAIM_WINDOW_MS,
      }).allowed,
    ).toBe(false)
    return state
  }

  it('admits a claim that names a live code even when the address budget is spent', async () => {
    const { code, record } = await open()
    const claimRate = await spentBudget()
    const claimed = await claimExchange({
      code,
      peer: phone,
      nowMs: NOW + 1000,
      records: [record],
      claimRate,
      failureLimit: DEFAULT_CLAIM_FAILURE_LIMIT,
    })
    expect(claimed.ok).toBe(true)
  })

  it('still refuses an attempt that names nothing once the budget is spent', async () => {
    const { record } = await open()
    const claimRate = await spentBudget()
    const refused = await claimExchange({
      code: 'ZZZZZZ',
      peer: phone,
      nowMs: NOW + 1000,
      records: [record],
      claimRate,
      failureLimit: DEFAULT_CLAIM_FAILURE_LIMIT,
    })
    expect(refused.ok).toBe(false)
    if (!refused.ok) expect(refused.reason).toBe('rate_limited')
  })
})
