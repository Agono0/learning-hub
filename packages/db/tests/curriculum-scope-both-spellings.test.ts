/**
 * `inCurriculumWorkspace` matches both spellings of the install's own scope (#8534, #8524).
 *
 * The install's own scope answers to two spellings while the backfill is pending: `null`, which is
 * what a writer taking `writeScope`'s answer stores, and the `'local'` sentinel the reading and exam
 * families wrote before 816. The predicate asked `isNull` for a null scope, so every read that
 * filtered with it saw the null rows and none of the `'local'`-written ones - which is how #8494 and
 * #8524 both came back with a smaller number that read as true.
 *
 * The control is the null-workspace row: a predicate that knows one spelling answers one id and the
 * rule answers two. `inCurriculumWorkspace` only builds a filter over a column, so it is pinned
 * against the table this suite already seeds rather than a curriculum table whose other columns would
 * have to be invented to say the same thing.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { initDb, type LearningHubDB } from '../src/index'
import { inCurriculumWorkspace } from '../src/repos/curriculum-scope'
import { LOCAL_WORKSPACE_ID } from '../src/repos/plans-usage'
import { userSessions } from '../src/schema'

describe('inCurriculumWorkspace', () => {
  let db: LearningHubDB

  beforeAll(async () => {
    db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'lh-curriculum-scope-')), 'd.db') })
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
      .where(inCurriculumWorkspace(userSessions.workspaceId, scope))
      .all()
      .map((row) => row.id)
      .sort()

  it('matches both spellings of the install scope from a null scope', () => {
    expect(ids(null)).toEqual(['s-local', 's-null'])
  })

  it('matches one tenant workspace exactly, and never the install rows', () => {
    expect(ids('ws-atlas')).toEqual(['s-tenant'])
  })
})
