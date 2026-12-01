/** Moving a vault to a new device (ENC-557, ENC-970 to ENC-979). */
import { describe, expect, it } from 'vitest'
import {
  DEVICE_MOVE_LIMITS,
  NO_DEVICE_SETUP_PATHS,
  NO_PATH_LINE,
  PAIRING_CODE_CHARS,
  PAIRING_CONNECT_TIMEOUT_MS,
  PAIRING_FAILURE_CAUSES,
  PAIRING_MESSAGE_KEYS,
  PAIRING_SENT_LINE,
  PAIRING_TTL_MS,
  PAIRING_WORDS,
  SHARED_PAIRING_LINE,
  addAccountSlot,
  canRemoveAccount,
  canStartPairingAfter,
  cancelPairing,
  clearCoversAccounts,
  completePairing,
  connectPairing,
  deviceListShowsPaired,
  deviceMoveLimits,
  failureRecord,
  inheritsSharedSetting,
  itemTextInMessage,
  keysStoredApart,
  messageStoredAfterPairing,
  newDeviceAfterCancel,
  oldDeviceStaysUsable,
  oldWrapRemoval,
  pairingCode,
  pairingExpired,
  pairingFailureScreen,
  pairingIsAGrant,
  pairingMessage,
  pairingPhrase,
  pairingRecord,
  planDeviceMove,
  serverKeyFallback,
  setupPathRecorded,
  setupPaths,
  startPairing,
  supportUnlockOffered,
  timeoutPairing,
  turnOffSharedNeedsKey,
  vaultsPerPairing,
  wipeDuringPairing,
  wrapKeyForPairing,
} from '../src/private-vault/device-move'

const rnd = (n: number) => new Uint8Array(Array.from({ length: n }, (_, i) => (i * 37 + 11) % 256))
const other = (n: number) => new Uint8Array(Array.from({ length: n }, (_, i) => (i * 53 + 7) % 256))
const T0 = 1_700_000_000_000

const open = () => startPairing({ vaultId: 'vault-1', now: T0, random: rnd })

describe('the code and the phrase (ENC-970)', () => {
  it('makes a twelve character code from the random source and a three word phrase from it', () => {
    const code = pairingCode(rnd)
    expect(code).toHaveLength(PAIRING_CODE_CHARS)
    expect(code).toMatch(/^[0-9A-HJKMNP-TV-Z]{12}$/)
    expect(pairingCode(rnd)).toBe(code)
    expect(pairingCode(other)).not.toBe(code)
    const phrase = pairingPhrase(code)
    expect(phrase.split(' ')).toHaveLength(3)
    for (const word of phrase.split(' ')) expect(PAIRING_WORDS).toContain(word)
    expect(pairingPhrase(code)).toBe(phrase)
    expect(pairingPhrase(pairingCode(other))).not.toBe(phrase)
  })

  it('expires after five minutes and is used once', () => {
    const s = open()
    expect(s.status).toBe('open')
    expect(s.expiresAt - s.startedAt).toBe(PAIRING_TTL_MS)
    expect(pairingExpired(s, T0 + PAIRING_TTL_MS - 1)).toBe(false)
    expect(pairingExpired(s, T0 + PAIRING_TTL_MS)).toBe(true)
    expect(PAIRING_CONNECT_TIMEOUT_MS).toBe(30_000)
  })
})

describe('the pairing state machine (ENC-970, ENC-972, ENC-976, ENC-978)', () => {
  it('completes when the phrase matches and the code is live', () => {
    const s = open()
    const connected = connectPairing(s, T0 + 1_000)
    expect(connected.status).toBe('connected')
    const done = completePairing(connected, { now: T0 + 2_000, phraseShown: s.phrase })
    expect(done.ok).toBe(true)
    expect(done.state.status).toBe('completed')
    expect(done.state.used).toBe(true)
    expect(deviceListShowsPaired(done.state)).toBe(true)
  })

  it('stops on a phrase mismatch instead of completing', () => {
    const s = open()
    const connected = connectPairing(s, T0 + 1_000)
    const done = completePairing(connected, { now: T0 + 2_000, phraseShown: 'wrong words here' })
    expect(done.ok).toBe(false)
    expect(done.reason).toBe('bad_phrase')
    expect(done.state.status).toBe('failed')
    expect(deviceListShowsPaired(done.state)).toBe(false)
  })

  it('fails a completion after the code expired, and a connection after it expired', () => {
    const s = open()
    const late = connectPairing(s, T0 + PAIRING_TTL_MS + 1)
    expect(late.status).toBe('failed')
    const connected = connectPairing(s, T0 + 1_000)
    const done = completePairing(connected, { now: T0 + PAIRING_TTL_MS + 1, phraseShown: s.phrase })
    expect(done.reason).toBe('expired')
  })

  it('refuses to complete a pairing that never connected', () => {
    const s = open()
    expect(completePairing(s, { now: T0 + 1_000, phraseShown: s.phrase })).toMatchObject({
      ok: false,
      reason: 'not_connected',
    })
  })

  it('cancels from either side and clears the new device', () => {
    const s = open()
    expect(cancelPairing(s).status).toBe('cancelled')
    expect(cancelPairing(connectPairing(s, T0 + 1)).status).toBe('cancelled')
    expect(newDeviceAfterCancel()).toEqual({ key: null, vaultId: null, payloadLocation: null })
    expect(canStartPairingAfter(cancelPairing(s))).toBe(true)
    expect(canStartPairingAfter(s)).toBe(false)
  })

  it('treats a timeout as a cancel and leaves a completed pairing alone', () => {
    const s = open()
    expect(timeoutPairing(s, T0 + PAIRING_TTL_MS).status).toBe('cancelled')
    expect(timeoutPairing(s, T0 + 1_000).status).toBe('open')
    const done = completePairing(connectPairing(s, T0 + 1), { now: T0 + 2, phraseShown: s.phrase })
    expect(cancelPairing(done.state).status).toBe('completed')
  })

  it('names three causes on a failure and offers the recovery path and a new code', () => {
    const screen = pairingFailureScreen()
    expect(screen.causes).toHaveLength(3)
    expect([...PAIRING_FAILURE_CAUSES]).toEqual(['different_networks', 'firewall', 'code_expired'])
    expect(screen.recovery).toEqual(['recovery_key', 'printed_sheet'])
    expect(screen.retry).toBe('new_code')
    expect(serverKeyFallback()).toBe(false)
    expect(failureRecord('dev-2', T0)).toEqual({
      kind: 'pairing_failed',
      deviceId: 'dev-2',
      at: T0,
    })
  })

  it('cancels an open pairing on a wipe and keeps a completed one', () => {
    const s = open()
    const wiped = wipeDuringPairing(s, T0 + 5)
    expect(wiped.state.status).toBe('cancelled')
    expect(wiped.wipeRecord).toEqual({ at: T0 + 5, cancelledPairing: true })
    const done = completePairing(connectPairing(s, T0 + 1), { now: T0 + 2, phraseShown: s.phrase })
    const after = wipeDuringPairing(done.state, T0 + 6)
    expect(after.state.status).toBe('completed')
    expect(after.wipeRecord.cancelledPairing).toBe(false)
    expect(deviceListShowsPaired(after.state)).toBe(true)
  })
})

describe('what the old device sends (ENC-971)', () => {
  it('sends exactly three fields and no account token', async () => {
    const message = pairingMessage({
      key: await wrapKeyForPairing(
        'vault-key-hex',
        'ABCDEFGHJKLM',
        async (plain, secret) => `sealed:${secret}:${plain}`,
      ),
      vaultId: 'vault-1',
      payloadLocation: 'payloads/vault-1',
    })
    expect(Object.keys(message).sort()).toEqual([...PAIRING_MESSAGE_KEYS].sort())
    expect(PAIRING_MESSAGE_KEYS).toEqual(['key', 'vaultId', 'payloadLocation'])
    expect(Object.keys(message)).not.toContain('accountToken')
    expect(Object.keys(message)).not.toContain('text')
    expect(itemTextInMessage()).toBe(false)
    expect(messageStoredAfterPairing()).toBe(false)
    expect(pairingIsAGrant()).toBe(true)
  })

  it('wraps the key under the code, so the message never holds the plain key', async () => {
    const flip = (text: string) => text.split('').reverse().join('')
    const sealed = await wrapKeyForPairing('vault-key-hex', 'CODE12345678', async (plain, secret) =>
      flip(`${secret}|${plain}`),
    )
    expect(sealed).not.toContain('vault-key-hex')
    expect(flip(sealed).startsWith('CODE12345678|')).toBe(true)
    await expect(wrapKeyForPairing('k', '', async () => 'x')).rejects.toThrow(/not_connected/)
  })

  it('shows one line naming what was sent', () => {
    expect(PAIRING_SENT_LINE).toBe('vault.pairing.sent_key_and_location')
  })
})

describe('a device with another account (ENC-973) and a shared device (ENC-974)', () => {
  const slots = [{ accountId: 'acc-a', vaultId: 'v1', sharedSetting: false }]

  it('adds a slot without signing the other account out', () => {
    const result = addAccountSlot(slots, {
      accountId: 'acc-b',
      vaultId: 'v2',
      sharedSetting: false,
    })
    expect(result.added).toBe(true)
    expect(result.slots).toHaveLength(2)
    expect(result.signedOutOthers).toBe(false)
    expect(keysStoredApart(result.slots)).toBe(true)
    expect(canRemoveAccount(result.slots, 'acc-a')).toBe(true)
    expect(
      addAccountSlot(slots, { accountId: 'acc-a', vaultId: 'v9', sharedSetting: true }).slots,
    ).toHaveLength(1)
  })

  it('inherits the shared setting and keeps turning it off behind the key', () => {
    expect(inheritsSharedSetting(true)).toBe(true)
    expect(inheritsSharedSetting(false)).toBe(false)
    expect(turnOffSharedNeedsKey()).toBe(true)
    expect(clearCoversAccounts(2)).toBe(2)
    expect(SHARED_PAIRING_LINE).toBe('vault.pairing.temporary_on_this_device')
  })
})

describe('no old device (ENC-975) and two vaults (ENC-977)', () => {
  it('offers the pairing, the recovery key and the printed sheet, and no support path', () => {
    expect([...NO_DEVICE_SETUP_PATHS]).toEqual(['recovery_key', 'printed_sheet'])
    expect(setupPaths()).toEqual(['pairing', 'recovery_key', 'printed_sheet'])
    expect(supportUnlockOffered()).toBe(false)
    expect(NO_PATH_LINE).toBe('vault.pairing.no_key_and_no_sheet')
    expect(setupPathRecorded('printed_sheet')).toEqual({ setupPath: 'printed_sheet' })
  })

  it('carries one vault per pairing and records which', () => {
    expect(vaultsPerPairing()).toBe(1)
    expect(pairingRecord({ vaultId: 'v2', deviceId: 'dev-2', pairedAt: T0 })).toEqual({
      vaultId: 'v2',
      deviceId: 'dev-2',
      pairedAt: T0,
    })
    expect(oldDeviceStaysUsable()).toBe(true)
  })
})

describe('moving to a device with a key store (ENC-557, ENC-979)', () => {
  it('plans an enrolment that leaves the epoch alone', () => {
    const plan = planDeviceMove('hardware')
    expect(plan.kind).toBe('enrolment')
    expect(plan.epochChanged).toBe(false)
    expect(plan.oldWrapDeletedOnRequest).toBe(true)
    expect(plan.bothDevicesListed).toBe(true)
    expect(plan.route).toBe('hardware')
    expect(plan.sentence).toBe('vault.move.old_device_keeps_key_until_removed')
    expect(planDeviceMove('store_without_attestation').route).toBe('store_without_attestation')
    expect(oldWrapRemoval('dev-1', T0)).toEqual({
      kind: 'old_wrap_removed',
      deviceId: 'dev-1',
      at: T0,
    })
  })

  it('states the seven limits', () => {
    expect(deviceMoveLimits()).toHaveLength(7)
    expect(DEVICE_MOVE_LIMITS).toContain('cannot_carry_two_vaults_in_one_pairing')
    expect(DEVICE_MOVE_LIMITS).toContain('a_security_rule_beats_an_easier_move')
  })
})
