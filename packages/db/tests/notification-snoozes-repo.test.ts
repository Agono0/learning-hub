/** Migration 079 and the snooze repository. */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, it } from 'vitest'
import { MIGRATIONS, assertMigrationOrder } from '../src/migrations'
import {
  addSnooze,
  cancelSnooze,
  initDb,
  listDueSnoozes,
  listPendingSnoozes,
  markSnoozeRedelivered,
} from '../src/index'

const fresh = () => initDb({ path: join(mkdtempSync(join(tmpdir(), 'sn-')), 'db.sqlite') })
const now = new Date('2026-03-10T12:00:00Z')
const at = (m: number) => new Date(now.getTime() + m * 60_000).toISOString()

it('079 is registered once, in order, before 080', () => {
  expect(() => assertMigrationOrder(MIGRATIONS)).not.toThrow()
  const ids = MIGRATIONS.map((m) => m.id)
  expect(ids.filter((i) => i === 79)).toHaveLength(1)
  expect(ids.indexOf(79)).toBeLessThan(ids.indexOf(80))
})

it('adds, lists due, returns once, cancels, and refuses bad input', async () => {
  const db = await fresh()
  const a = addSnooze({ channel: 'review_due', title: 'Cards', until: at(60) }, { db, now })
  expect(a.ok).toBe(true)
  expect(addSnooze({ channel: 'nope', title: 'x', until: at(60) }, { db, now })).toEqual({
    ok: false,
    problem: 'unknown-channel',
  })
  expect(addSnooze({ channel: 'review_due', title: 'x', until: at(-5) }, { db, now })).toEqual({
    ok: false,
    problem: 'in-past',
  })
  expect(listPendingSnoozes({ db })).toHaveLength(1)
  expect(listDueSnoozes(now, { db })).toHaveLength(0)
  const later = new Date(now.getTime() + 61 * 60_000)
  const due = listDueSnoozes(later, { db })
  expect(due).toHaveLength(1)
  expect(markSnoozeRedelivered(due[0]!.id, later, { db })).toBe(true)
  expect(markSnoozeRedelivered(due[0]!.id, later, { db })).toBe(false)
  expect(listDueSnoozes(later, { db })).toHaveLength(0)
  const b = addSnooze({ channel: 'league', title: 'L', until: at(120) }, { db, now })
  if (b.ok) {
    expect(cancelSnooze(b.snooze.id, now, { db })).toBe(true)
    expect(cancelSnooze(b.snooze.id, now, { db })).toBe(false)
  }
  expect(listPendingSnoozes({ db })).toHaveLength(0)
})
