/**
 * The install affordance's decisions, kept out of the component so they can be
 * tested without a browser (PLAT-080 rule 3: the app shows its own gentle
 * install affordance at most once per device, and never forces it).
 *
 * `packages/core/src/shell/install-shell.ts` carries the same rule for the
 * ambient shell (AMB-1006) and is still uncalled. This is the web shell's copy,
 * kept here rather than importing that module: wiring it belongs to its own
 * unit, not to this change.
 */

/** Where a device records that it has already answered the offer. */
export const INSTALL_OFFER_KEY = 'lh.install.affordance.v1'

export interface InstallStore {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
  removeItem(key: string): void
}

export type InstallDecision =
  | { show: true }
  | { show: false; reason: 'installed' | 'no-prompt' | 'answered' | 'storage-unavailable' }

/**
 * A store counts as usable only if a write goes through: Safari in private mode
 * hands out `localStorage` and throws on the first write, so reading is not a
 * test of anything.
 */
export function usableStore(store: InstallStore | null | undefined): InstallStore | null {
  if (!store) return null
  const probe = `${INSTALL_OFFER_KEY}.probe`
  try {
    store.setItem(probe, '1')
    store.removeItem(probe)
    return store
  } catch {
    return null
  }
}

export function hasAnswered(store: InstallStore): boolean {
  try {
    return store.getItem(INSTALL_OFFER_KEY) === '1'
  } catch {
    return true
  }
}

/** Answering the offer, either way, is what "once per device" means. */
export function rememberAnswer(store: InstallStore | null): void {
  if (!store) return
  try {
    store.setItem(INSTALL_OFFER_KEY, '1')
  } catch {
    // Nowhere to write: the offer is gone for this visit regardless.
  }
}

/**
 * Whether to show the offer. With no usable store the answer is no: an offer
 * that cannot be remembered would return on every visit, which is exactly the
 * nagging the rule exists to prevent.
 */
export function decideInstallOffer(input: {
  canPrompt: boolean
  installed: boolean
  store: InstallStore | null | undefined
}): InstallDecision {
  if (input.installed) return { show: false, reason: 'installed' }
  if (!input.canPrompt) return { show: false, reason: 'no-prompt' }
  const store = usableStore(input.store)
  if (!store) return { show: false, reason: 'storage-unavailable' }
  if (hasAnswered(store)) return { show: false, reason: 'answered' }
  return { show: true }
}

/** True inside an installed window: the display mode, or iOS's legacy flag. */
export function isInstalledWindow(input: {
  displayModeStandalone: boolean
  navigatorStandalone?: boolean
}): boolean {
  return input.displayModeStandalone || input.navigatorStandalone === true
}
