/**
 * Learning HUB: self-expiring vault items and quick lock (ENC-075, ENC-076).
 * Expired items are deleted at the next unlock. A read-once item is deleted
 * when it is closed, not when it opens. Both use the item delete path, so no
 * trash copy remains.
 */

export type Expiry = { kind: 'at'; at: number } | { kind: 'after-first-open' }

export interface ExpiringItem {
  id: string
  expiry: Expiry | null
  /** Set when the item was closed after being opened at least once. */
  closedAfterOpen?: boolean
}

export interface UnlockSweep {
  /** Items to delete through the normal delete path. */
  delete: string[]
  /** Titles that leave the list at the same moment. */
  hideFromList: string[]
}

/** Run at unlock. Only timed items are swept here; read-once items wait for close. */
export function sweepOnUnlock(items: readonly ExpiringItem[], nowMs: number): UnlockSweep {
  const ids = items.filter((i) => i.expiry?.kind === 'at' && i.expiry.at <= nowMs).map((i) => i.id)
  return { delete: ids, hideFromList: ids }
}

/** A read-once item is gone when it is closed, never on open. */
export function deleteOnClose(item: ExpiringItem): boolean {
  return item.expiry?.kind === 'after-first-open' && item.closedAfterOpen === true
}

export type ExpiryDialogLine =
  'copy-or-screenshot-not-affected' | 'earlier-export-keeps-item' | 'deleted-without-trash'

/** What the dialog must say when the person sets an expiry. */
export function expiryDialogLines(): ExpiryDialogLine[] {
  return ['copy-or-screenshot-not-affected', 'earlier-export-keeps-item', 'deleted-without-trash']
}

/** A past date is refused so an item is not deleted the moment it is saved. */
export function validateExpiry(
  expiry: Expiry,
  nowMs: number,
): { ok: true } | { ok: false; error: 'in_the_past' | 'bad_date' } {
  if (expiry.kind === 'after-first-open') return { ok: true }
  if (!Number.isFinite(expiry.at)) return { ok: false, error: 'bad_date' }
  return expiry.at > nowMs ? { ok: true } : { ok: false, error: 'in_the_past' }
}

export type Platform = 'windows' | 'linux' | 'macos' | 'android' | 'ios' | 'web'

export interface QuickLockBinding {
  shortcut: string | null
  /** The menu action exists in the account menu and the vault header. */
  menuLocations: readonly ['account-menu', 'vault-header']
  shortcutUnavailableNotice: boolean
}

/** Ctrl+Shift+L on Windows and Linux, Cmd+Shift+L on macOS. A reserved shortcut leaves the menu only. */
export function quickLockBinding(platform: Platform, shortcutReserved: boolean): QuickLockBinding {
  const menu = ['account-menu', 'vault-header'] as const
  const key =
    platform === 'macos'
      ? 'Cmd+Shift+L'
      : platform === 'windows' || platform === 'linux' || platform === 'web'
        ? 'Ctrl+Shift+L'
        : null
  if (key === null) return { shortcut: null, menuLocations: menu, shortcutUnavailableNotice: false }
  if (shortcutReserved)
    return { shortcut: null, menuLocations: menu, shortcutUnavailableNotice: true }
  return { shortcut: key, menuLocations: menu, shortcutUnavailableNotice: false }
}

export interface LockState {
  dataKeyLoaded: boolean
  searchIndexLoaded: boolean
  clipboardHoldsVaultValue: boolean
  formOpen: boolean
  unsavedValues: boolean
}

export interface QuickLockOutcome {
  clear: { dataKey: true; searchIndex: true; clipboard: boolean }
  discardUnsaved: boolean
  /** Warn once, before the first time unsaved values are discarded. */
  warnFirstTime: boolean
}

/** Locking clears the key and the index, and the clipboard only if it holds a vault value. */
export function quickLock(state: LockState, warnedBefore: boolean): QuickLockOutcome {
  const discard = state.formOpen && state.unsavedValues
  return {
    clear: { dataKey: true, searchIndex: true, clipboard: state.clipboardHoldsVaultValue },
    discardUnsaved: discard,
    warnFirstTime: discard && !warnedBefore,
  }
}
