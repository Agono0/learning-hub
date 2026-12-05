import { describe, expect, it } from 'vitest'
import type { Migration } from '../src/migrations'
import { MIGRATIONS, assertMigrationOrder } from '../src/migrations'

/**
 * `assertMigrationOrder` runs on the production path (`ensureSchema` ->
 * `runMigrations`), so it is the only thing standing between a bad merge and a
 * user's database. These cases pin each way a registry can be malformed.
 */
const step = (id: number, name: string): Migration => ({ id, name, up() {} })

describe('assertMigrationOrder', () => {
  it('accepts the shipped registry', () => {
    expect(() => assertMigrationOrder(MIGRATIONS)).not.toThrow()
  })

  it('rejects two entries sharing a name, naming both ids', () => {
    expect(() =>
      assertMigrationOrder([step(1, 'saved-selections'), step(2, 'saved-selections')]),
    ).toThrow('two migrations share the name "saved-selections": ids 1 and 2')
  })

  it('rejects a name repeated after an unrelated step, so order does not hide it', () => {
    expect(() =>
      assertMigrationOrder([step(1, 'peer-sync'), step(2, 'other'), step(3, 'peer-sync')]),
    ).toThrow('ids 1 and 3')
  })

  it('rejects equal ids', () => {
    expect(() => assertMigrationOrder([step(1, 'a'), step(1, 'b')])).toThrow(
      'migrations must have strictly increasing ids: 1 then 1',
    )
  })

  it('rejects descending ids', () => {
    expect(() => assertMigrationOrder([step(2, 'a'), step(1, 'b')])).toThrow(
      'migrations must have strictly increasing ids: 2 then 1',
    )
  })

  it('accepts distinct names in ascending order', () => {
    expect(() => assertMigrationOrder([step(1, 'a'), step(2, 'b'), step(3, 'c')])).not.toThrow()
  })
})
