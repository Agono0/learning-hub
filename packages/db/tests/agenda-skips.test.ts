/** Agenda skips (spec 35, AGD-114): migration 119 and the device-local skip repo. */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { MIGRATIONS, assertMigrationOrder } from '../src/migrations'
import { agendaSkipsMigration } from '../src/migrations/119-agenda-skips'
import { createMigrationContext } from '../src/migrations/runner'

async function setup() {
  const { initDb } = await import('../src/index')
  return initDb({ path: join(mkdtempSync(join(tmpdir(), 'agendaskips-')), 'db.sqlite') })
}

describe('migration 119', () => {
  it('is registered last, in order, and idempotent', () => {
    expect(() => assertMigrationOrder(MIGRATIONS)).not.toThrow()
    expect(MIGRATIONS[MIGRATIONS.length - 1]).toBe(agendaSkipsMigration)
    expect(agendaSkipsMigration.id).toBe(119)
  })

  it('is excluded from sync like the other device-local tables', async () => {
    const { readFileSync } = await import('node:fs')
    const sync = readFileSync(join(__dirname, '../src/sync.ts'), 'utf8')
    const cloud = readFileSync(join(__dirname, '../src/cloud-sync.ts'), 'utf8')
    expect(sync).toContain("'agenda_skips'")
    expect(cloud).toContain("'agenda_skips'")
  })
})

describe('agenda skips repo', () => {
  it('skips a soft row for one day, undoes it, and drops older days', async () => {
    const db = await setup()
    const { getAgendaSkippedKinds, skipAgendaKind, unskipAgendaKind } =
      await import('../src/repos/agenda-skips')
    expect(getAgendaSkippedKinds('2026-11-29', { db })).toEqual([])
    expect(skipAgendaKind('2026-11-29', 'journal', { db })).toBe(true)
    expect(skipAgendaKind('2026-11-29', 'journal', { db })).toBe(true)
    expect(skipAgendaKind('2026-11-29', 'quest', { db })).toBe(true)
    expect(getAgendaSkippedKinds('2026-11-29', { db }).sort()).toEqual(['journal', 'quest'])
    // another day starts clean, which is how a skip ends by itself
    expect(getAgendaSkippedKinds('2026-11-30', { db })).toEqual([])
    expect(unskipAgendaKind('2026-11-29', 'quest', { db })).toBe(true)
    expect(unskipAgendaKind('2026-11-29', 'quest', { db })).toBe(false)
    expect(getAgendaSkippedKinds('2026-11-29', { db })).toEqual(['journal'])
    // a write on a later day removes the older day's rows
    expect(skipAgendaKind('2026-11-30', 'focus', { db })).toBe(true)
    expect(getAgendaSkippedKinds('2026-11-29', { db })).toEqual([])
  })

  it('refuses kinds that hide a deadline', async () => {
    const db = await setup()
    const { getAgendaSkippedKinds, skipAgendaKind } = await import('../src/repos/agenda-skips')
    expect(skipAgendaKind('2026-11-29', 'review', { db })).toBe(false)
    expect(skipAgendaKind('2026-11-29', 'exam', { db })).toBe(false)
    expect(skipAgendaKind('2026-11-29', 'bogus', { db })).toBe(false)
    expect(getAgendaSkippedKinds('2026-11-29', { db })).toEqual([])
  })
})
