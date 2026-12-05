import { describe, expect, it } from 'vitest'
import {
  deleteOnClose,
  expiryDialogLines,
  quickLock,
  quickLockBinding,
  sweepOnUnlock,
  validateExpiry,
} from '../src/vault-items/lifecycle'

describe('self-expiring items (ENC-075)', () => {
  it('deletes timed items at unlock and hides them in the same step', () => {
    const r = sweepOnUnlock(
      [
        { id: 'a', expiry: { kind: 'at', at: 100 } },
        { id: 'b', expiry: { kind: 'at', at: 900 } },
        { id: 'c', expiry: { kind: 'after-first-open' } },
        { id: 'd', expiry: null },
      ],
      500,
    )
    expect(r).toEqual({ delete: ['a'], hideFromList: ['a'] })
  })

  it('deletes a read-once item on close, never on open', () => {
    const base = { id: 'x', expiry: { kind: 'after-first-open' } as const }
    expect(deleteOnClose(base)).toBe(false)
    expect(deleteOnClose({ ...base, closedAfterOpen: true })).toBe(true)
    expect(deleteOnClose({ id: 'y', expiry: { kind: 'at', at: 1 }, closedAfterOpen: true })).toBe(
      false,
    )
  })

  it('refuses a past or invalid expiry', () => {
    expect(validateExpiry({ kind: 'at', at: 100 }, 500)).toEqual({
      ok: false,
      error: 'in_the_past',
    })
    expect(validateExpiry({ kind: 'at', at: Number.NaN }, 500)).toEqual({
      ok: false,
      error: 'bad_date',
    })
    expect(validateExpiry({ kind: 'at', at: 600 }, 500)).toEqual({ ok: true })
    expect(validateExpiry({ kind: 'after-first-open' }, 500)).toEqual({ ok: true })
  })

  it('states the three caveats in the dialog', () => {
    expect(expiryDialogLines()).toHaveLength(3)
  })
})

describe('quick lock (ENC-076)', () => {
  it('binds the shortcut per platform', () => {
    expect(quickLockBinding('macos', false).shortcut).toBe('Cmd+Shift+L')
    expect(quickLockBinding('windows', false).shortcut).toBe('Ctrl+Shift+L')
    expect(quickLockBinding('linux', false).shortcut).toBe('Ctrl+Shift+L')
    expect(quickLockBinding('ios', false).shortcut).toBeNull()
  })

  it('falls back to the menu when the shortcut is reserved, and says so', () => {
    expect(quickLockBinding('windows', true)).toEqual({
      shortcut: null,
      menuLocations: ['account-menu', 'vault-header'],
      shortcutUnavailableNotice: true,
    })
  })

  it('clears key and index, and the clipboard only when it holds a vault value', () => {
    const s = {
      dataKeyLoaded: true,
      searchIndexLoaded: true,
      clipboardHoldsVaultValue: false,
      formOpen: false,
      unsavedValues: false,
    }
    expect(quickLock(s, false).clear).toEqual({
      dataKey: true,
      searchIndex: true,
      clipboard: false,
    })
    expect(quickLock({ ...s, clipboardHoldsVaultValue: true }, false).clear.clipboard).toBe(true)
  })

  it('warns once before discarding unsaved form values', () => {
    const s = {
      dataKeyLoaded: true,
      searchIndexLoaded: true,
      clipboardHoldsVaultValue: false,
      formOpen: true,
      unsavedValues: true,
    }
    expect(quickLock(s, false)).toMatchObject({ discardUnsaved: true, warnFirstTime: true })
    expect(quickLock(s, true)).toMatchObject({ discardUnsaved: true, warnFirstTime: false })
    expect(quickLock({ ...s, unsavedValues: false }, false)).toMatchObject({
      discardUnsaved: false,
      warnFirstTime: false,
    })
  })
})
