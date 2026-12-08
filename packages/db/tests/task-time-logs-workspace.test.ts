/**
 * Tracked time answers one workspace, and does not hide history to do it (#7771).
 *
 * `task_time_logs` had no owner column, so `listTimeLogs` returned every workspace's sessions beside a
 * planner that scoped its blocks - the leak in one line. The column exists now, and the null rule is
 * the one 785's `'default'` row follows: on an install with one workspace the NULL rows are that
 * workspace's, because there is no ambiguity; on an install with several they are unattributable, so
 * they are excluded and counted.
 *
 * The two-workspace case is the point: a one-workspace fixture passes on the code before this change.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { initDb, setDb, type LearningHubDB } from '../src/index'
import { createWorkspace } from '../src/repos/workspace-admin'
import { taskItems } from '../src/schema'
import {
  countUnattributedTimeLogs,
  insertTimeLog,
  listTimeLogs,
  sumTimeLogs,
} from '../src/repos/tasks'

let db: LearningHubDB
let workspaceA: string
let workspaceB: string

const DAY = '2026-03-10'

function task(title: string): number {
  const [row] = db
    .insert(taskItems)
    .values({ title, timeSpentOnDay: {}, dueWithTime: false, isDone: false, wontDo: false, order: 0 })
    .returning()
    .all()
  return row!.id
}

beforeAll(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'lh-time-logs-')), 's.db') })
  setDb(db)
  const made = (name: string) =>
    createWorkspace(
      { name, creatorId: 'u1', creatorEmail: 'u1@example.test', creatorLanguage: 'en' },
      { db },
    ).workspaceId
  workspaceA = made('Time A')
  workspaceB = made('Time B')
})

describe('a time log asked for one workspace', () => {
  it('counts that workspace and not another, and reports what it could not attribute', () => {
    const t = task('read a chapter')
    insertTimeLog({ taskId: t, day: DAY, sessionMs: 60_000, workspaceId: workspaceA }, db)
    insertTimeLog({ taskId: t, day: DAY, sessionMs: 30_000, workspaceId: workspaceB }, db)
    insertTimeLog({ taskId: t, day: DAY, sessionMs: 15_000, workspaceId: workspaceB }, db)
    // A row written before the column existed: unattributable on an install with several workspaces.
    insertTimeLog({ taskId: t, day: DAY, sessionMs: 5_000, workspaceId: null }, db)

    const mine = listTimeLogs({ from: DAY, to: DAY, workspaceId: workspaceA, database: db })
    expect(mine).toHaveLength(1)
    expect(sumTimeLogs({ from: DAY, to: DAY, workspaceId: workspaceA, database: db })).toBe(60_000)

    const theirs = listTimeLogs({ from: DAY, to: DAY, workspaceId: workspaceB, database: db })
    expect(theirs).toHaveLength(2)
    expect(countUnattributedTimeLogs({ from: DAY, to: DAY, database: db })).toBe(1)

    // The control: with no scope every row is there, so the cases above are the scope answering.
    expect(listTimeLogs({ from: DAY, to: DAY, database: db })).toHaveLength(4)
  })
})
