import { readdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { MIGRATIONS } from '../src/migrations'

/**
 * Every NNN-name.ts file under src/migrations must be registered in MIGRATIONS,
 * otherwise the migration never runs (the 199-201 exam migrations shipped
 * unregistered). Ordering is enforced separately by assertMigrationOrder.
 */
describe('migration registration', () => {
  it('registers every migration file', () => {
    const dir = fileURLToPath(new URL('../src/migrations', import.meta.url))
    const ids = readdirSync(dir)
      .filter((f) => /^\d{3}-.+\.ts$/.test(f))
      .map((f) => Number(f.slice(0, 3)))
    const registered = new Set(MIGRATIONS.map((m) => m.id))
    expect(ids.filter((id) => !registered.has(id))).toEqual([])
  })
})
