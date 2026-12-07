/**
 * Migration 756: every stored capture address has the issued format, or the open fails loudly.
 * Direct tests on a hand-built table, so they do not depend on the number it lands under.
 */
import { describe, expect, it } from 'vitest'
import Database from 'better-sqlite3'
import { newAddress } from '@learning-hub/core/capture/addresses'
import { runMigrations } from '../src/migrations/runner'
import { captureAddressFormatMigration } from '../src/migrations/756-capture-address-format'
import type { RawSqliteHandle } from '../src/index'

const open = () => {
  const raw = new Database(':memory:') as unknown as RawSqliteHandle
  raw.exec(`CREATE TABLE capture_mail_addresses (
    id TEXT PRIMARY KEY, local_part TEXT NOT NULL, label TEXT NOT NULL
  );`)
  return raw
}
const add = (raw: RawSqliteHandle, id: string, localPart: string, label = 'main') =>
  raw
    .prepare('INSERT INTO capture_mail_addresses (id, local_part, label) VALUES (?, ?, ?)')
    .run(id, localPart, label)

describe('756 capture-address-format', () => {
  it('passes on addresses newAddress issued, and on a database with no table', () => {
    const raw = open()
    const issued = newAddress({
      id: 'a1',
      label: 'main',
      destinationId: null,
      tags: [],
      createdAt: 0,
      random: () => 0.5,
    })
    add(raw, 'a1', issued.localPart)
    expect(runMigrations(raw, [captureAddressFormatMigration]).applied.map((m) => m.id)).toEqual([
      756,
    ])
    const bare = new Database(':memory:') as unknown as RawSqliteHandle
    expect(runMigrations(bare, [captureAddressFormatMigration]).applied).toHaveLength(1)
  })

  it('refuses a short, a long and an out-of-alphabet local part, naming ids and labels only', () => {
    for (const bad of [
      'short',
      'a'.repeat(25),
      'ABCDEFGHJKMNPQRSTUVWXYZ2',
      'abcdefghijkmnopqrstuvwx0',
    ]) {
      const raw = open()
      add(raw, 'odd-1', bad, 'Work')
      let message = ''
      try {
        runMigrations(raw, [captureAddressFormatMigration])
      } catch (e) {
        message = (e as Error).message
      }
      expect(message, bad).toContain('odd-1 (Work)')
      expect(message, bad).not.toContain(bad)
    }
  })

  it('is not recorded when it fails, so it fails again until the row is fixed', () => {
    const raw = open()
    add(raw, 'odd-1', 'short')
    expect(() => runMigrations(raw, [captureAddressFormatMigration])).toThrow()
    expect(() => runMigrations(raw, [captureAddressFormatMigration])).toThrow()
    raw.prepare('DELETE FROM capture_mail_addresses').run()
    expect(runMigrations(raw, [captureAddressFormatMigration]).applied).toHaveLength(1)
  })
})
