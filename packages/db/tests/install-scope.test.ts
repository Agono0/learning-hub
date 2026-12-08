/**
 * The install's own scope answers to two spellings while the backfill is pending (#8304).
 *
 * `null` is what a writer taking `writeScope`'s answer stores; `'local'` is what the reading and
 * exam scope helpers still answer. They are one scope, and a reader that tests for one of them
 * misses every row written in the other - which is why the question has one predicate and every
 * reader asks it.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { initDb, type LearningHubDB } from '../src/index'
import { installScopeMatches } from '../src/repos/install-scope'
import { isInstallScope, LOCAL_WORKSPACE_ID } from '../src/repos/plans-usage'
import { userSessions } from '../src/schema'

describe('isInstallScope', () => {
  it('is true for both spellings of the install scope', () => {
    expect(isInstallScope(null)).toBe(true)
    expect(isInstallScope(LOCAL_WORKSPACE_ID)).toBe(true)
    expect(isInstallScope(undefined)).toBe(true)
  })

  it('is false for a tenant workspace, including one whose id merely starts like the sentinel', () => {
    expect(isInstallScope('ws-atlas')).toBe(false)
    expect(isInstallScope('local-workspace')).toBe(false)
    expect(isInstallScope('')).toBe(false)
  })
})

describe('installScopeMatches', () => {
  let db: LearningHubDB

  beforeAll(async () => {
    db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'lh-install-scope-')), 'd.db') })
    for (const [id, workspaceId] of [
      ['s-null', null],
      ['s-local', LOCAL_WORKSPACE_ID],
      ['s-tenant', 'ws-atlas'],
    ] as const)
      db.insert(userSessions)
        .values({
          id,
          actorId: 'a1',
          kind: 'browser',
          deviceLabel: 'Chrome',
          createdAt: '2026-06-01T09:00:00.000Z',
          lastSeenAt: '2026-06-01T09:00:00.000Z',
          absoluteExpiresAt: '2026-07-01T09:00:00.000Z',
          workspaceId,
        })
        .run()
  })

  const ids = (scope: string | null) =>
    db
      .select()
      .from(userSessions)
      .where(installScopeMatches(userSessions.workspaceId, scope))
      .all()
      .map((row) => row.id)
      .sort()

  it('matches both spellings of the install scope, from either side', () => {
    expect(ids(null)).toEqual(['s-local', 's-null'])
    expect(ids(LOCAL_WORKSPACE_ID)).toEqual(['s-local', 's-null'])
  })

  it('matches one tenant workspace exactly, and never the install rows', () => {
    expect(ids('ws-atlas')).toEqual(['s-tenant'])
  })

  it('is not a prefix test', () => {
    expect(ids('ws-atl')).toEqual([])
    expect(ids('local-workspace')).toEqual([])
  })
})
