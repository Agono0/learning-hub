import { describe, expect, it } from 'vitest'
import {
  KeyRingError,
  MAX_ITERATIONS,
  MIN_ITERATIONS,
  changePassphrase,
  createKeyRing,
  isOutdated,
  isWellFormedSlot,
  openItem,
  resetPassphraseWithRecovery,
  rotateRecoveryKey,
  sealItem,
  unlockWithPassphrase,
  unlockWithRecovery,
  upgradeOffer,
  upgradePassphraseSlot,
  type KeyRing,
} from '../src/private-vault'

const FAST = { iterations: 10_000 }
const PASS = 'correct horse battery'

async function codeOf(p: Promise<unknown>): Promise<string> {
  try {
    await p
    return 'no error'
  } catch (e) {
    return e instanceof KeyRingError ? e.code : String(e)
  }
}

describe('key ring (ENC-032, ENC-060)', () => {
  it('opens the same data key with the passphrase and with the recovery key', async () => {
    const { ring, key, recoveryDisplay } = await createKeyRing(PASS, 'v1', FAST)
    const sealed = await sealItem(key, 'v1', 'item-1', 'top secret')
    const viaPass = await unlockWithPassphrase(ring, PASS)
    const viaRec = await unlockWithRecovery(ring, recoveryDisplay)
    expect(await openItem(viaPass, 'v1', 'item-1', sealed)).toBe('top secret')
    expect(await openItem(viaRec, 'v1', 'item-1', sealed)).toBe('top secret')
  })

  it('refuses a short passphrase', async () => {
    expect(await codeOf(createKeyRing('short', 'v1', FAST))).toBe('weak_passphrase')
  })

  it('refuses a wrong passphrase and a wrong recovery key', async () => {
    const { ring } = await createKeyRing(PASS, 'v1', FAST)
    expect(await codeOf(unlockWithPassphrase(ring, 'not the passphrase'))).toBe('wrong_secret')
    const other = await createKeyRing(PASS, 'v1', FAST)
    expect(await codeOf(unlockWithRecovery(ring, other.recoveryDisplay))).toBe('wrong_secret')
  })

  it('cannot replay the recovery slot into the passphrase slot', async () => {
    const { ring } = await createKeyRing(PASS, 'v1', FAST)
    const swapped: KeyRing = {
      passphrase: { ...ring.recovery, method: 'passphrase' },
      recovery: ring.recovery,
    }
    expect(await codeOf(unlockWithPassphrase(swapped, PASS))).toBe('wrong_secret')
  })

  it('reads a damaged slot as not set up, never half open', async () => {
    const { ring } = await createKeyRing(PASS, 'v1', FAST)
    const bad = { ...ring, passphrase: { ...ring.passphrase, iterations: 5 } }
    expect(isWellFormedSlot(bad.passphrase)).toBe(false)
    expect(await codeOf(unlockWithPassphrase(bad, PASS))).toBe('not_set_up')
    expect(
      await codeOf(unlockWithPassphrase({ passphrase: null, recovery: null } as never, PASS)),
    ).toBe('not_set_up')
    const huge = { ...ring, passphrase: { ...ring.passphrase, iterations: 9_000_000 } }
    expect(await codeOf(unlockWithPassphrase(huge, PASS))).toBe('not_set_up')
  })
})

describe('changing and recovering secrets', () => {
  it('rewraps only the passphrase slot', async () => {
    const { ring, key, recoveryDisplay } = await createKeyRing(PASS, 'v1', FAST)
    const sealed = await sealItem(key, 'v1', 'a', 'x')
    const next = await changePassphrase(ring, PASS, 'a brand new passphrase', FAST)
    expect(next.recovery).toEqual(ring.recovery)
    expect(next.passphrase.wrapped).not.toBe(ring.passphrase.wrapped)
    expect(await codeOf(unlockWithPassphrase(next, PASS))).toBe('wrong_secret')
    const again = await unlockWithPassphrase(next, 'a brand new passphrase')
    expect(await openItem(again, 'v1', 'a', sealed)).toBe('x')
    expect(await codeOf(unlockWithRecovery(next, recoveryDisplay))).toBe('no error')
  })

  it('does not change anything when the old passphrase is wrong', async () => {
    const { ring } = await createKeyRing(PASS, 'v1', FAST)
    expect(
      await codeOf(changePassphrase(ring, 'wrong wrong wrong', 'another long passphrase', FAST)),
    ).toBe('wrong_secret')
  })

  it('sets a new passphrase from the recovery key', async () => {
    const { ring, key, recoveryDisplay } = await createKeyRing(PASS, 'v1', FAST)
    const sealed = await sealItem(key, 'v1', 'a', 'kept')
    const next = await resetPassphraseWithRecovery(
      ring,
      recoveryDisplay,
      'forgot and reset it',
      FAST,
    )
    const k = await unlockWithPassphrase(next, 'forgot and reset it')
    expect(await openItem(k, 'v1', 'a', sealed)).toBe('kept')
    expect(await codeOf(unlockWithRecovery(next, recoveryDisplay))).toBe('no error')
  })

  it('a new recovery key replaces the old one, which stops working', async () => {
    const { ring, key, recoveryDisplay } = await createKeyRing(PASS, 'v1', FAST)
    const sealed = await sealItem(key, 'v1', 'a', 'kept')
    const rotated = await rotateRecoveryKey(ring, PASS, FAST)
    expect(rotated.recoveryDisplay).not.toBe(recoveryDisplay)
    expect(await codeOf(unlockWithRecovery(rotated.ring, recoveryDisplay))).toBe('wrong_secret')
    const k = await unlockWithRecovery(rotated.ring, rotated.recoveryDisplay)
    expect(await openItem(k, 'v1', 'a', sealed)).toBe('kept')
  })

  it('needs the passphrase to rotate the recovery key', async () => {
    const { ring } = await createKeyRing(PASS, 'v1', FAST)
    expect(await codeOf(rotateRecoveryKey(ring, 'wrong wrong wrong', FAST))).toBe('wrong_secret')
  })
})

describe('KDF upgrade (ENC-066)', () => {
  it('an outdated slot still opens, and is offered once per app version', async () => {
    const { ring } = await createKeyRing(PASS, 'v1', FAST)
    expect(isOutdated(ring.passphrase)).toBe(true)
    expect(await codeOf(unlockWithPassphrase(ring, PASS))).toBe('no error')
    expect(upgradeOffer(ring, '1.2.0', null).shouldOffer).toBe(true)
    expect(upgradeOffer(ring, '1.2.0', '1.2.0').shouldOffer).toBe(false)
    expect(upgradeOffer(ring, '1.3.0', '1.2.0').shouldOffer).toBe(true)
    expect(upgradeOffer(ring, '1.2.0', null).outdated).toEqual(['passphrase', 'recovery'])
  })

  it('upgrades the passphrase slot with a verified rewrap and keeps the data key', async () => {
    const { ring, key } = await createKeyRing(PASS, 'v1', FAST)
    const sealed = await sealItem(key, 'v1', 'a', 'kept')
    const up = await upgradePassphraseSlot(ring, PASS, { iterations: 12_000 })
    expect(up.passphrase.iterations).toBe(12_000)
    expect(up.recovery).toEqual(ring.recovery)
    const k = await unlockWithPassphrase(up, PASS)
    expect(await openItem(k, 'v1', 'a', sealed)).toBe('kept')
    expect(isOutdated(up.passphrase, 12_000)).toBe(false)
  })

  it('leaves a slot that is already current alone and refuses a wrong passphrase', async () => {
    const { ring } = await createKeyRing(PASS, 'v1', FAST)
    expect(await upgradePassphraseSlot(ring, PASS, { iterations: 10_000 })).toBe(ring)
    expect(
      await codeOf(upgradePassphraseSlot(ring, 'wrong wrong wrong', { iterations: 12_000 })),
    ).toBe('wrong_secret')
  })

  it('refuses an iteration count above the maximum', async () => {
    const { ring } = await createKeyRing(PASS, 'v1', FAST)
    expect(await codeOf(upgradePassphraseSlot(ring, PASS, { iterations: 9_000_000 }))).toBe(
      'bad_params',
    )
  })
})

describe('the slot path refuses the same iteration ceiling as the passphrase path', () => {
  it('refuses a create above the ceiling and a slot that carries one', async () => {
    expect(await codeOf(createKeyRing(PASS, 'v1', { iterations: MAX_ITERATIONS + 1 }))).toBe(
      'bad_params',
    )
    expect(await codeOf(createKeyRing(PASS, 'v1', { iterations: MIN_ITERATIONS - 1 }))).toBe(
      'bad_params',
    )
    const { ring } = await createKeyRing(PASS, 'v1', FAST)
    expect(isWellFormedSlot(ring.passphrase)).toBe(true)
    const tooBig = { ...ring.passphrase, iterations: MAX_ITERATIONS + 1 }
    expect(isWellFormedSlot(tooBig)).toBe(false)
  })
})
