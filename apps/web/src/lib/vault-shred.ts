/**
 * Erasing a vault from the product (spec 27, ENC-1204, ENC-1206, ENC-1210).
 *
 * The order lives in `@learning-hub/core/private-vault/shred`: the key goes first and is confirmed
 * gone before a single ciphertext step runs. This file is only the caller - it turns the controller
 * into the two steps that order needs, so the dialog runs the same plan the tests do instead of
 * calling `destroy()` and hoping.
 */
import {
  runShred,
  SHRED_CONFIRM_WORD,
  type ShredResult,
  type ShredScope,
} from '@learning-hub/core/private-vault/shred'
import type { PrivateVaultController } from './private-vault-controller'

export { SHRED_CONFIRM_WORD, shredNotice } from '@learning-hub/core/private-vault/shred'

/** The store `runShred` walks for a local vault: the key step, then the ciphertext step. */
export function localVaultShredStore(ctl: PrivateVaultController) {
  return {
    // Every scope erases the same two things on the device: the key first, then the items it kept
    // closed. What differs per scope is the server side, which `vault-shred-server` owns.
    stepsFor: (_scope: ShredScope) => [
      { kind: 'key' as const, name: 'vault-key', run: () => ctl.shredKey() },
      { kind: 'ciphertext' as const, name: 'vault-items', run: () => ctl.shredItems() },
    ],
    logAction: () => {
      // The durable record is the route's shred log (ENC-1210); the dialog shows it back.
    },
  }
}

/**
 * Erase this device's vault. The typed confirmation is checked by `runShred`, so a dialog that
 * forgets to check it still cannot erase anything.
 */
export async function eraseLocalVault(
  ctl: PrivateVaultController,
  confirmation: string,
  scope: ShredScope = 'vault_reset',
): Promise<ShredResult> {
  return runShred(localVaultShredStore(ctl), scope, confirmation)
}
