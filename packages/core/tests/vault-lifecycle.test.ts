import { describe, expect, it } from 'vitest'
import {
  deleteOnClose,
  expiryDialogLines,
  quickLock,
  quickLockBinding,
  sweepOnUnlock,
  validateExpiry,
} from '../src/vault-items/lifecycle'
import {
  BACKUP_INTERVAL_MS,
  MAX_FOLDER_BYTES,
  backupDue,
  buildBackup,
  manifestChecksum,
  planRotation,
  shouldWarnPlainBackup,
  verifyBackup,
  type BackupFile,
} from '../src/vault-items/backup'
import {
  addMember,
  canRead,
  catchUp,
  createGroup,
  removeMember,
} from '../src/vault-items/key-epochs'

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

describe('backup manifest (ENC-056)', () => {
  const tables = { cards: [{ id: 1 }, { id: 2 }], decks: [{ id: 'd' }] }
  const doc = buildBackup(tables, 3, '2026-12-01T00:00:00Z')

  it('builds a manifest with counts and a checksum that verifies', () => {
    expect(doc.manifest).toMatchObject({ schemaVersion: 3, tableCounts: { cards: 2, decks: 1 } })
    expect(verifyBackup(doc)).toEqual({ ok: true })
  })

  it('does not depend on key order', () => {
    const reordered = { manifest: doc.manifest, decks: doc.decks, cards: doc.cards }
    expect(manifestChecksum(reordered)).toBe(doc.manifest!.checksum)
  })

  it('names both values on a checksum mismatch', () => {
    const tampered = { ...doc, cards: [{ id: 1 }, { id: 3 }] }
    const v = verifyBackup(tampered)
    expect(v).toMatchObject({
      ok: false,
      error: 'checksum_mismatch',
      expected: doc.manifest!.checksum,
    })
    expect(v.ok === false && 'actual' in v && v.actual).not.toBe(doc.manifest!.checksum)
  })

  it('refuses a document without a manifest unless it is a legacy export', () => {
    expect(verifyBackup({ cards: [] })).toEqual({ ok: false, error: 'not_a_backup' })
    expect(verifyBackup({ cards: [] }, true)).toEqual({ ok: true })
  })

  it('catches a count that disagrees with the manifest even when the checksum was recomputed', () => {
    const bad = { ...doc, manifest: { ...doc.manifest, tableCounts: { cards: 5, decks: 1 } } }
    const fixed = { ...bad, manifest: { ...bad.manifest, checksum: manifestChecksum(bad) } }
    expect(verifyBackup(fixed)).toEqual({ ok: false, error: 'count_mismatch', table: 'cards' })
  })
})

describe('backup rotation (ENC-057)', () => {
  const f = (name: string, createdAt: number, bytes = 10, verified = true): BackupFile => ({
    name,
    createdAt,
    bytes,
    verified,
  })

  it('is due once the last verified backup is over a day old', () => {
    expect(backupDue([], 5)).toBe(true)
    expect(backupDue([f('a', 1000)], 1000 + BACKUP_INTERVAL_MS - 1)).toBe(false)
    expect(backupDue([f('a', 1000)], 1000 + BACKUP_INTERVAL_MS)).toBe(true)
  })

  it('ignores an unverified file when deciding whether a backup is due', () => {
    expect(backupDue([f('a', 1000), f('b', 2000, 10, false)], 1000 + BACKUP_INTERVAL_MS)).toBe(true)
  })

  it('keeps three and deletes the fourth oldest', () => {
    const r = planRotation([f('a', 1), f('b', 2), f('c', 3), f('d', 4)])
    expect(r).toEqual({ delete: ['a'], droppedForSize: false })
  })

  it('deletes a failed backup at once and keeps the previous files', () => {
    const r = planRotation([f('a', 1), f('b', 2), f('c', 3), f('new', 4, 10, false)])
    expect(r.delete).toEqual(['new'])
  })

  it('drops the oldest when the folder is over the cap, and says so', () => {
    const big = MAX_FOLDER_BYTES / 2 + 1
    const r = planRotation([f('a', 1, big), f('b', 2, big), f('c', 3, 5)])
    expect(r).toEqual({ delete: ['a'], droppedForSize: true })
  })

  it('never deletes the only remaining file for size', () => {
    const r = planRotation([f('a', 1, MAX_FOLDER_BYTES + 1)])
    expect(r).toEqual({ delete: [], droppedForSize: false })
  })

  it('warns about plain backups once, only without a passphrase', () => {
    expect(shouldWarnPlainBackup(false, false)).toBe(true)
    expect(shouldWarnPlainBackup(false, true)).toBe(false)
    expect(shouldWarnPlainBackup(true, false)).toBe(false)
  })
})

describe('group key epochs (ENC-065)', () => {
  it('gives a new member only the current epoch', () => {
    let g = createGroup(['ann', 'bob'])
    g = removeMember(g, 'bob')
    g = addMember(g, 'cy')
    expect(g.current).toEqual({ id: 2, members: ['ann', 'cy'] })
    expect(canRead(g, 'cy', 2)).toBe(true)
    expect(canRead(g, 'cy', 1)).toBe(false)
    expect(canRead(g, 'ann', 1)).toBe(true)
  })

  it('starts a new epoch when a member leaves and keeps them out of it', () => {
    const g = removeMember(createGroup(['ann', 'bob']), 'bob')
    expect(g.current.id).toBe(2)
    expect(canRead(g, 'bob', 2)).toBe(false)
    expect(canRead(g, 'ann', 2)).toBe(true)
  })

  it('ignores a duplicate join or an unknown leaver', () => {
    const g = createGroup(['ann', 'ann', 'bob'])
    expect(addMember(g, 'ann')).toBe(g)
    expect(removeMember(g, 'zed')).toBe(g)
  })

  it('sends a device that is behind to fetch the current epoch', () => {
    const g = removeMember(removeMember(createGroup(['ann', 'bob', 'cy']), 'bob'), 'cy')
    expect(catchUp(1, g)).toEqual({ action: 'fetch-current-epoch', from: 1, to: 3 })
    expect(catchUp(3, g)).toEqual({ action: 'none' })
  })
})
