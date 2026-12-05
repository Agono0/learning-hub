import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

/**
 * The recovery key is only real if a person can get one and use it.
 *
 * The component and its controller existed with tests and no mount: the key could be made and
 * never shown, and a vault could hold a recovery slot with no door to it. These assertions fail
 * when either mount goes away, and when the sentence that says what the key does not protect
 * goes with them.
 */
const WEB = join(dirname(fileURLToPath(import.meta.url)), '..')
const read = (path: string) => readFileSync(join(WEB, path), 'utf8')
const STUDIO = 'src/components/PrivateVaultStudio.tsx'
const DIALOG = 'src/components/RecoveryKeyDialog.tsx'
const CATALOG = '../../packages/core/src/i18n/catalogs/lanes/l5-security-vault.ts'
/** The Arabic half of the same lane, which lives in its own file since the lane catalogs split. */
const CATALOG_AR = '../../packages/core/src/i18n/catalogs/lanes/l5-security-vault.ar.ts'

describe('the recovery key is mounted on the vault screen', () => {
  it('the studio imports the dialog and renders it with the one-shot key', () => {
    const studio = read(STUDIO)
    expect(studio).toContain("from '@/components/RecoveryKeyDialog'")
    expect(studio).toMatch(/<RecoveryKeyDialog[\s\S]*?recoveryKey=\{recoveryDisplay\}/)
    // Only while the key is in hand: the display is never kept on the record.
    expect(studio).toMatch(/recoveryDisplay \? \(/)
  })

  it('the locked screen offers the recovery key as a second way in', () => {
    const studio = read(STUDIO)
    expect(studio).toContain('unlockWithRecovery')
    expect(studio).toMatch(/useRecovery \? await ctl\.unlockWithRecovery/)
    // A vault made before the slot existed must not offer a door that is not there.
    expect(studio).toMatch(/const canUseRecovery = ctl\.hasRecovery\(\)/)
  })

  it('the limit sentence is rendered where the key is shown, not only in a comment', () => {
    const studio = read(STUDIO)
    expect(studio).toMatch(/limit=\{t\('privatevault\.recovery\.limit'\)\}/)
    expect(read(DIALOG)).toMatch(/data-recovery-limit/)
    expect(read(DIALOG)).toMatch(/\{limit\}/)
  })

  it('the limit sentence says what the key does not protect', () => {
    const catalog = read(CATALOG)
    const line = catalog.match(/'privatevault\.recovery\.limit':\s*\n?\s*'([^']+)'/)?.[1] ?? ''
    expect(line).toContain('forget your passphrase')
    expect(line).toMatch(/does not bring the vault back/)
    expect(line).toMatch(/device is lost/)
    expect(line).toMatch(/this device only/)
    // Both locales carry it: English in this file, Arabic in the lane's .ar.ts sibling.
    const both = read(CATALOG) + read(CATALOG_AR)
    expect(both.split("'privatevault.recovery.limit'").length - 1).toBe(2)
  })

  it('the lost-key copy says what happens, and does not send anyone to a control that is not there', () => {
    const catalog = read('../../packages/core/src/i18n/catalogs/lanes/a8-vault-keys.ts')
    const line = catalog.match(/'vaultkeys\.recovery\.warning\.body':\s*\n?\s*'([^']+)'/)?.[1] ?? ''
    expect(line).toMatch(/shown once and never stored/)
    expect(line).toMatch(/opens only with the passphrase/)
    // There is no "make a new key" action, so the copy may not point at one.
    expect(line).not.toMatch(/new key/)
  })

  it('every recovery key the screen renders exists in both catalogs', () => {
    const sources = read(STUDIO) + read(DIALOG)
    const catalog = read(CATALOG) + read(CATALOG_AR)
    const used = new Set(
      [...sources.matchAll(/'(privatevault\.recovery\.[a-zA-Z]+)'/g)].map((m) => m[1]),
    )
    expect(used.size).toBeGreaterThan(4)
    for (const key of used) {
      expect(catalog.split(`'${key}'`).length - 1, `${key} needs English and Arabic`).toBe(2)
    }
  })
})
