/**
 * #2383 - the vault's only copy a person can keep is the file they export, so what that file holds is
 * worth pinning: every note, its whole body, its title, and the time it changed.
 */
import { describe, expect, it } from 'vitest'
import { vaultExportFileName, vaultExportText } from '@/lib/private-vault-export'
import type { VaultItem } from '@/lib/private-vault-controller'

const AT = Date.UTC(2026, 11, 7, 9, 30)

const note = (id: string, title: string, body: string, updatedAt: number): VaultItem => ({
  id,
  title,
  body,
  updatedAt,
})

describe('private vault export (#2383)', () => {
  it('names the file for the day it was taken', () => {
    expect(vaultExportFileName(AT)).toBe('private-vault-2026-12-07.md')
  })

  it('carries every note, whole, oldest change first', () => {
    const text = vaultExportText(
      [note('b', 'Second', 'second body', AT - 1000), note('a', 'First', 'first body', AT - 5000)],
      AT,
    )
    expect(text.indexOf('## First')).toBeLessThan(text.indexOf('## Second'))
    expect(text).toContain('first body')
    expect(text).toContain('second body')
    expect(text).toContain(`_Updated ${new Date(AT - 5000).toISOString()}_`)
  })

  it('says plainly that the file is not encrypted', () => {
    expect(vaultExportText([], AT)).toContain('not encrypted')
  })

  it('writes a header even when the vault is empty', () => {
    const text = vaultExportText([], AT)
    expect(text.startsWith('# Private vault export')).toBe(true)
    expect(text).toContain(new Date(AT).toISOString())
  })
})
