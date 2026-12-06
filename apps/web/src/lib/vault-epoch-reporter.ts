/**
 * The device's half of the workspace vault epoch (spec 27, ENC-294).
 *
 * A wrap is the wrapped key a device already holds, and the only one this tree has: the private
 * vault's key, wrapped with the passphrase the person typed on this device (`WrappedVaultKey`). It is
 * not a workspace key, because no workspace key is ever created. When the vault unlocks, the device
 * posts those bytes at the epoch in force, so a removal has a wrap to delete and wraps to move, and
 * the audit row it writes counts real rows. The service stores the string and never parses it: it
 * cannot open a wrap, and nothing on the server tries.
 *
 * The device id is random once and then kept. It is not a fingerprint: it exists so the owner's screen
 * can say which device has not come back, and it names no hardware.
 */
import { type WrappedVaultKey } from '@learning-hub/core/private-vault/vault-key'
import { apiSend } from '@/lib/transport'

export const VAULT_DEVICE_KEY = 'lh.vault-epoch.device.v1'

/** A stable id for this install: random on first use, then the same value every time. */
export function vaultDeviceId(storage: Storage): string {
  const existing = storage.getItem(VAULT_DEVICE_KEY)
  if (existing) return existing
  const made = globalThis.crypto.randomUUID()
  storage.setItem(VAULT_DEVICE_KEY, made)
  return made
}

/**
 * Which message a failed reveal shows (ENC-294). Only the epoch case has its own line: a device whose
 * wrap is older than the item is not locked, and telling it "locked" would send the person to the
 * wrong action. Every other failure keeps the locked line, because that is what the controller means
 * by it (`locked`, `not_found`).
 */
export function revealFailureMessageKey(
  error: 'locked' | 'not_found' | 'wrap_older_than_content',
): string {
  return error === 'wrap_older_than_content'
    ? 'vaultepoch.reveal.behind'
    : 'privatevault.error.locked'
}

/**
 * What the private vault controller calls when it unlocks. Answers the epoch in force, or null when
 * the server could not be reached: a device that cannot report still unlocks, and the screen shows it
 * behind the epoch rather than pretending it caught up.
 */
export const vaultEpochReporter = {
  get deviceId(): string {
    return vaultDeviceId(window.localStorage)
  },
  async report(wrapped: WrappedVaultKey): Promise<number | null> {
    try {
      const body = await apiSend<{ epoch: number }>('/api/vault/epoch', 'POST', {
        deviceId: vaultDeviceId(window.localStorage),
        wrapped: JSON.stringify(wrapped),
      })
      return typeof body?.epoch === 'number' ? body.epoch : null
    } catch {
      return null
    }
  },
}
