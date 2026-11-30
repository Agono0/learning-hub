/**
 * The native focus lock remembers the pairing token it was applied with and only releases for
 * that same token. The pairing token can be rotated after the lock is applied, so the page
 * keeps the token it applied with for the release call instead of re-reading the current one.
 * The value lives in sessionStorage: it survives a reload of the tab and is gone when the tab
 * closes.
 */
const KEY = 'lh.focus.nativeLockToken'

export type TokenStorage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>

function defaultStorage(): TokenStorage | null {
  try {
    return typeof sessionStorage === 'undefined' ? null : sessionStorage
  } catch {
    return null
  }
}

/** Remember the token the native lock was applied with. Storage failures are ignored. */
export function rememberNativeLockToken(token: string, storage = defaultStorage()): void {
  try {
    storage?.setItem(KEY, token)
  } catch {
    /* private mode or quota: release falls back to the current token */
  }
}

/** The token to present on release: the one applied with, else the current pairing token. */
export function nativeReleaseToken(current: string, storage = defaultStorage()): string {
  try {
    return storage?.getItem(KEY) ?? current
  } catch {
    return current
  }
}

export function forgetNativeLockToken(storage = defaultStorage()): void {
  try {
    storage?.removeItem(KEY)
  } catch {
    /* nothing to clear */
  }
}
