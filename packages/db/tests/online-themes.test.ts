/**
 * Installed themes (spec 07.03 MKT-701): migration 610 and the repo behind it.
 *
 * What this covers: the migration is registered in order and idempotent, a first install keeps no
 * previous version, an update keeps the one it replaced, and a rollback restores exactly that once -
 * a second press does nothing, so a person cannot walk back through the whole history.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { MIGRATIONS, assertMigrationOrder } from '../src/migrations'
import { onlineThemesMigration } from '../src/migrations/610-online-themes'
import { createMigrationContext } from '../src/migrations/runner'
import { INSTALL_CONTENT_SCOPE } from '../src/repos/content-scope'

let repo: typeof import('../src/repos/online-themes')

beforeAll(async () => {
  const { initDb } = await import('../src/index')
  await initDb({ path: join(mkdtempSync(join(tmpdir(), 'themes-')), 'db.sqlite') })
  repo = await import('../src/repos/online-themes')
})

describe('migration 610', () => {
  it('is registered, in order, and above the highest one it follows', () => {
    expect(() => assertMigrationOrder(MIGRATIONS)).not.toThrow()
    expect(MIGRATIONS).toContain(onlineThemesMigration)
    expect(onlineThemesMigration.id).toBe(610)
  })

  it('is idempotent on a database that already has the table', async () => {
    const { getRawDb } = await import('../src/index')
    const ctx = createMigrationContext(getRawDb())
    expect(ctx.hasTable('online_themes')).toBe(true)
    expect(() => onlineThemesMigration.up(ctx)).not.toThrow()
    expect(ctx.hasColumn('online_themes', 'previous_manifest')).toBe(true)
  })
})

describe('installed themes', () => {
  const base = {
    themeId: 'midnight-ledger',
    name: 'Midnight Ledger',
    version: '1.0.0',
    author: 'Sam',
    license: 'CC-BY-4.0',
    manifest: { id: 'midnight-ledger', version: '1.0.0' },
    tokens: { '--hub-bg': '#0b0b0f' },
    rtl: false,
  }

  it('installs once and keeps no previous version on a first install', () => {
    const row = repo.installTheme(INSTALL_CONTENT_SCOPE, base)
    expect(row.version).toBe('1.0.0')
    expect(row.previousVersion).toBeNull()
    expect(row.previousManifest).toBeNull()
    expect(repo.listInstalledThemes().some((t) => t.themeId === 'midnight-ledger')).toBe(true)
  })

  it('keeps the version an update replaced, and rolls back to it exactly once', () => {
    const updated = repo.installTheme(INSTALL_CONTENT_SCOPE, {
      ...base,
      version: '1.1.0',
      manifest: { id: 'midnight-ledger', version: '1.1.0' },
      tokens: { '--hub-bg': '#101018' },
    })
    expect(updated.version).toBe('1.1.0')
    expect(updated.previousVersion).toBe('1.0.0')

    const rolled = repo.rollbackTheme('midnight-ledger')
    expect(rolled?.version).toBe('1.0.0')
    expect(rolled?.tokens['--hub-bg']).toBe('#0b0b0f')

    // The replaced version is spent: a second rollback has nothing to restore.
    expect(repo.rollbackTheme('midnight-ledger')).toBeNull()
  })

  it('removes an install and reports whether there was one', () => {
    expect(repo.removeTheme('midnight-ledger')).toBe(true)
    expect(repo.removeTheme('midnight-ledger')).toBe(false)
    expect(repo.getInstalledTheme('midnight-ledger')).toBeNull()
  })
})
