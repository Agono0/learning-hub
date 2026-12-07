/**
 * The limit-warning ledger (migration 663, WS-2).
 *
 * The core module decides whether to warn; this table only remembers what the owner was last told
 * and whether they dismissed it. The rules: an empty ledger answers nothing rather than "dismissed",
 * a second write for the same workspace and limit replaces the row instead of adding one, and one
 * workspace's dismissal never answers for another's.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { initDb, limitWarningsRepo, setDb, type LearningHubDB } from '../src/index'
import { workspaces } from '../src/schema'

let db: LearningHubDB

beforeAll(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'lh-limitwarn-')), 'a.db') })
  setDb(db)
  // The ledger has a foreign key to workspaces, so each workspace the tests write for must exist.
  db.insert(workspaces)
    .values(
      ['ws-1', 'ws-2', 'ws-3'].map((id) => ({
        id,
        name: `Workspace ${id}`,
        slug: id,
        createdBy: 'actor-1',
        createdWith: {},
      })),
    )
    .run()
})

describe('an empty ledger', () => {
  it('answers nothing, and nothing is not a dismissal', () => {
    expect(limitWarningsRepo.readLedger('ws-empty', { db }).size).toBe(0)
    expect(limitWarningsRepo.dismissedFor('ws-empty', 'seats', { db })).toBe(false)
  })
})

describe('one entry', () => {
  it('round-trips the state the owner was told about', () => {
    limitWarningsRepo.writeLedgerEntry(
      'ws-1',
      { limitKey: 'seats', lastNotifiedState: 'approaching', dismissedForApproach: false },
      { db },
    )
    const ledger = limitWarningsRepo.readLedger('ws-1', { db })
    expect(ledger.size).toBe(1)
    expect(ledger.get('seats')).toEqual({
      limitKey: 'seats',
      lastNotifiedState: 'approaching',
      dismissedForApproach: false,
    })
  })

  it('replaces the row for the same limit instead of adding a second', () => {
    limitWarningsRepo.writeLedgerEntry(
      'ws-1',
      { limitKey: 'seats', lastNotifiedState: 'at-limit', dismissedForApproach: true },
      { db },
    )
    const ledger = limitWarningsRepo.readLedger('ws-1', { db })
    expect(ledger.size).toBe(1)
    expect(ledger.get('seats')?.lastNotifiedState).toBe('at-limit')
  })

  it('answers the dismissal for that workspace and limit only', () => {
    limitWarningsRepo.writeLedgerEntry(
      'ws-2',
      { limitKey: 'storage', lastNotifiedState: 'at-limit', dismissedForApproach: true },
      { db },
    )
    expect(limitWarningsRepo.dismissedFor('ws-2', 'storage', { db })).toBe(true)
    // Same limit, another workspace.
    expect(limitWarningsRepo.dismissedFor('ws-3', 'storage', { db })).toBe(false)
    // Same workspace, another limit.
    expect(limitWarningsRepo.dismissedFor('ws-2', 'seats', { db })).toBe(false)
    // ws-1's seats row was dismissed above and stays dismissed.
    expect(limitWarningsRepo.dismissedFor('ws-1', 'seats', { db })).toBe(true)
  })
})
