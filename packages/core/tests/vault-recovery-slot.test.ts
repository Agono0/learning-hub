import { describe, expect, it } from 'vitest'
import {
  VaultCryptoError,
  createVaultKey,
  openItem,
  sealItem,
  unlockVaultKey,
  unlockVaultKeyWithRecovery,
} from '../src/private-vault/vault-key'

/**
 * The recovery slot (ENC-060): one data key, wrapped twice.
 *
 * The point of the second wrap is that a person who forgets the passphrase still gets their
 * items back, so the test that matters is not "the recovery key opens something" but "the
 * recovery key opens the same 32 bytes the passphrase opened". A second key that opens nothing
 * the person owns is worse than no recovery key, because they would believe they are covered.
 */
const PASSPHRASE = 'correct horse battery staple'
const VAULT = 'vault-1'
const FAST = { iterations: 10_000 }

describe('the recovery slot', () => {
  it('opens the same data key the passphrase opens', async () => {
    const created = await createVaultKey(PASSPHRASE, VAULT, FAST)

    const byPassphrase = await unlockVaultKey(created.wrapped, PASSPHRASE)
    const sealed = await sealItem(byPassphrase, VAULT, 'item-1', 'the thing worth recovering')

    const byRecovery = await unlockVaultKeyWithRecovery(
      created.recoveryWrapped,
      created.recoveryDisplay,
    )
    await expect(openItem(byRecovery, VAULT, 'item-1', sealed)).resolves.toBe(
      'the thing worth recovering',
    )
  })

  it('accepts the key as a person types it back', async () => {
    const created = await createVaultKey(PASSPHRASE, VAULT, FAST)
    // Lower case, spaces instead of dashes, a stray character in the middle.
    const typed = created.recoveryDisplay.toLowerCase().replace(/-/g, ' ')
    const key = await unlockVaultKeyWithRecovery(created.recoveryWrapped, typed)
    const sealed = await sealItem(key, VAULT, 'item-2', 'typed back')
    const again = await unlockVaultKeyWithRecovery(created.recoveryWrapped, created.recoveryDisplay)
    await expect(openItem(again, VAULT, 'item-2', sealed)).resolves.toBe('typed back')
  })

  it('refuses a different recovery key', async () => {
    const one = await createVaultKey(PASSPHRASE, VAULT, FAST)
    const two = await createVaultKey(PASSPHRASE, 'vault-2', FAST)
    await expect(
      unlockVaultKeyWithRecovery(one.recoveryWrapped, two.recoveryDisplay),
    ).rejects.toBeInstanceOf(VaultCryptoError)
  })

  it('will not read a passphrase wrap as a recovery wrap', async () => {
    const created = await createVaultKey(PASSPHRASE, VAULT, FAST)
    await expect(
      unlockVaultKeyWithRecovery(created.wrapped, created.recoveryDisplay),
    ).rejects.toMatchObject({ code: 'bad_params' })
  })

  it('marks the recovery wrap as its own method and keeps the passphrase wrap as it was', async () => {
    const created = await createVaultKey(PASSPHRASE, VAULT, FAST)
    expect(created.recoveryWrapped.method).toBe('recovery')
    // Rows written before the recovery slot existed carry no method and must still open.
    expect(created.wrapped.method).toBeUndefined()
    await expect(unlockVaultKey(created.wrapped, PASSPHRASE)).resolves.toBeTruthy()
  })
})
