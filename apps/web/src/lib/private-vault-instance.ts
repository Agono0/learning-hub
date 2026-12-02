/**
 * The one private-vault controller for this page load.
 *
 * Two screens now read the vault (the vault studio and the billing and tax form), and a second
 * controller on the same page would hold a second copy of the key and a second idle timer. One
 * instance per page load, built with the real clocks.
 */
import { PrivateVaultController } from './private-vault-controller'

let instance: PrivateVaultController | null = null

export function getVaultController(): PrivateVaultController {
  if (!instance) {
    instance = new PrivateVaultController({
      storage: window.localStorage,
      now: () => Date.now(),
      mono: () => performance.now(),
      // A reload restarts the monotonic clock, so each page load is a new boot id and a saved wait
      // applies in full.
      bootId: crypto.randomUUID(),
      newId: () => crypto.randomUUID(),
    })
  }
  return instance
}
