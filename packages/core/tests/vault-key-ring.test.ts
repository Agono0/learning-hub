import { describe, expect, it } from 'vitest'
import {
  KeyRingError,
  MIN_RING_ITERATIONS,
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

const FAST = { iterations: MIN_RING_ITERATIONS }
const HIGHER = MIN_RING_ITERATIONS + 100_000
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
    expect(isOutdated(ring.passphrase)).toBe(false)
    expect(isOutdated(ring.passphrase, HIGHER)).toBe(true)
    expect(await codeOf(unlockWithPassphrase(ring, PASS))).toBe('no error')
    expect(upgradeOffer(ring, '1.2.0', null, HIGHER).shouldOffer).toBe(true)
    expect(upgradeOffer(ring, '1.2.0', '1.2.0', HIGHER).shouldOffer).toBe(false)
    expect(upgradeOffer(ring, '1.3.0', '1.2.0', HIGHER).shouldOffer).toBe(true)
    expect(upgradeOffer(ring, '1.2.0', null, HIGHER).outdated).toEqual(['passphrase', 'recovery'])
  })

  it('upgrades the passphrase slot with a verified rewrap and keeps the data key', async () => {
    const { ring, key } = await createKeyRing(PASS, 'v1', FAST)
    const sealed = await sealItem(key, 'v1', 'a', 'kept')
    const up = await upgradePassphraseSlot(ring, PASS, { iterations: HIGHER })
    expect(up.passphrase.iterations).toBe(HIGHER)
    expect(up.recovery).toEqual(ring.recovery)
    const k = await unlockWithPassphrase(up, PASS)
    expect(await openItem(k, 'v1', 'a', sealed)).toBe('kept')
    expect(isOutdated(up.passphrase, HIGHER)).toBe(false)
  })

  it('leaves a slot that is already current alone and refuses a wrong passphrase', async () => {
    const { ring } = await createKeyRing(PASS, 'v1', FAST)
    expect(await upgradePassphraseSlot(ring, PASS, { iterations: MIN_RING_ITERATIONS })).toBe(ring)
    expect(
      await codeOf(upgradePassphraseSlot(ring, 'wrong wrong wrong', { iterations: HIGHER })),
    ).toBe('wrong_secret')
  })

  it('refuses an iteration count above the maximum', async () => {
    const { ring } = await createKeyRing(PASS, 'v1', FAST)
    expect(await codeOf(upgradePassphraseSlot(ring, PASS, { iterations: 9_000_000 }))).toBe(
      'bad_params',
    )
  })
})

describe('the derivation floor and a tampered slot', () => {
  it('refuses to create a ring below the floor', async () => {
    expect(await codeOf(createKeyRing(PASS, 'v1', { iterations: MIN_RING_ITERATIONS - 1 }))).toBe(
      'bad_params',
    )
    expect(await codeOf(createKeyRing(PASS, 'v1', { iterations: 10_000 }))).toBe('bad_params')
  })

  it('refuses to open a stored slot that claims fewer rounds than the floor', async () => {
    const { ring } = await createKeyRing(PASS, 'v1', FAST)
    const weakened = {
      ...ring,
      passphrase: { ...ring.passphrase, iterations: MIN_RING_ITERATIONS - 1 },
    }
    expect(isWellFormedSlot(weakened.passphrase)).toBe(false)
    expect(await codeOf(unlockWithPassphrase(weakened, PASS))).toBe('not_set_up')
  })

  it('fails closed on every tampered slot parameter', async () => {
    const { ring } = await createKeyRing(PASS, 'v1', FAST)
    // Structural tampering is caught before any derivation runs.
    const structural: Record<string, unknown> = {
      kdf: { ...ring.passphrase, kdf: 'scrypt' },
      cipher: { ...ring.passphrase, cipher: 'AES-128-GCM' },
      salt: { ...ring.passphrase, salt: 'not base64!' },
      iv: { ...ring.passphrase, iv: '' },
    }
    for (const [name, slot] of Object.entries(structural)) {
      expect(isWellFormedSlot(slot), name).toBe(false)
      const broken = { ...ring, passphrase: slot as typeof ring.passphrase }
      expect(await codeOf(unlockWithPassphrase(broken, PASS)), name).toBe('not_set_up')
    }
    // A slot that is still well formed but no longer authenticates is refused by the cipher: the
    // method and the vault id are bound into the additional data, and the payload carries the tag.
    const payloads: [string, unknown, string][] = [
      // A swapped method is refused by the well-formedness check that names the expected method.
      ['method', { ...ring.passphrase, method: 'recovery' }, 'not_set_up'],
      // The vault id is bound into the additional data, so a swapped id fails the tag.
      ['vaultId', { ...ring.passphrase, vaultId: 'another-vault' }, 'wrong_secret'],
      ['wrapped', { ...ring.passphrase, wrapped: 'AAAA' }, 'wrong_secret'],
    ]
    for (const [name, slot, expected] of payloads) {
      expect(isWellFormedSlot(slot), name).toBe(true)
      const broken = { ...ring, passphrase: slot as typeof ring.passphrase }
      expect(await codeOf(unlockWithPassphrase(broken, PASS)), name).toBe(expected)
    }
  })

  it('refuses a slot whose auth tag no longer matches, without returning a key', async () => {
    const { ring } = await createKeyRing(PASS, 'v1', FAST)
    // Swap the last base64 character for another in the alphabet: still decodable, different bytes.
    const tail = ring.passphrase.wrapped.slice(-1)
    const swapped = ring.passphrase.wrapped.slice(0, -1) + (tail === 'A' ? 'B' : 'A')
    const broken = { ...ring, passphrase: { ...ring.passphrase, wrapped: swapped } }
    expect(isWellFormedSlot(broken.passphrase)).toBe(true)
    expect(await codeOf(unlockWithPassphrase(broken, PASS))).toBe('wrong_secret')
  })
})
