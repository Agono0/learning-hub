/**
 * Turning in a shared page (spec 09 COL-1080 to COL-1085).
 *
 * The rules this table carries: a turn in freezes the page as it read at that moment and never
 * overwrites an earlier attempt; the newest attempt is the highest attempt number, not the latest
 * clock tick; a withdrawal is a member's own act, so a caller without a seat on the work reads the
 * same as an id that does not exist; and the first time a teacher opens a turn in is the one
 * recorded.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import {
  createTurnIn,
  getMemberTurnIn,
  initDb,
  latestTurnIn,
  listTurnIns,
  markTurnInOpened,
  reopenTurnIn,
  setDb,
  setTurnInCredit,
  withdrawTurnIn,
  type LearningHubDB,
} from '../src/index'

let db: LearningHubDB

const frozenCopy = (versionId: string, markdown: string, frozenAtMs: number) => ({
  pageId: 'page-1',
  versionId,
  title: 'A page the class shares',
  markdown,
  frozenAtMs,
})

const turnIn = (id: string, over: Record<string, unknown> = {}) =>
  createTurnIn(
    {
      id,
      assignmentId: 'asg-1',
      pageId: 'page-1',
      workspaceId: 'ws-1',
      submittedBy: 'learner-1',
      memberIds: ['learner-1', 'learner-2'],
      frozen: frozenCopy('v1', '# as it read', 1_000),
      ...over,
    },
    db,
  )

const scope = { assignmentId: 'asg-1', workspaceId: 'ws-1', pageId: 'page-1' }
const member = (id: string) => ({ id, workspaceId: 'ws-1', actorId: 'learner-1' })
const scoped = (id: string) => ({ ...member(id), assignmentId: 'asg-1' })

beforeAll(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'lh-turnins-')), 'a.db') })
  setDb(db)
})

describe('a fresh turn in', () => {
  it('freezes the copy it was handed and takes its time from the freeze', () => {
    const row = turnIn('t-1')
    expect(row.state).toBe('turned_in')
    expect(row.versionId).toBe('v1')
    expect(row.frozen.markdown).toBe('# as it read')
    expect(row.submittedAt).toBe(1_000)
  })

  it('starts at attempt one, on time, with no teachers, no credit and no openings', () => {
    const row = getMemberTurnIn(member('t-1'), db)
    expect(row?.attemptNo).toBe(1)
    expect(row?.late).toBe(false)
    expect(row?.teacherIds).toEqual([])
    expect(row?.credit).toBeNull()
    expect(row?.dueAt).toBeNull()
    expect(row?.closesAt).toBeNull()
    expect(row?.zone).toBeNull()
    expect(row?.openedAt).toBeNull()
    expect(row?.withdrawnAt).toBeNull()
    expect(row?.reopenedAt).toBeNull()
  })

  it('answers null for an id that was never turned in', () => {
    expect(getMemberTurnIn(member('never'), db)).toBeNull()
  })
})

describe('who may read a turn in', () => {
  it('answers a member of the work and nobody else', () => {
    expect(getMemberTurnIn(member('t-1'), db)?.id).toBe('t-1')
    expect(getMemberTurnIn({ id: 't-1', workspaceId: 'ws-1', actorId: 'learner-9' }, db)).toBeNull()
  })

  it('answers null for the same id read from another workspace', () => {
    expect(getMemberTurnIn({ id: 't-1', workspaceId: 'ws-2', actorId: 'learner-1' }, db)).toBeNull()
  })
})

describe('a second attempt', () => {
  it('is a new row that leaves the first attempt reading as it did', () => {
    turnIn('t-2', { attemptNo: 2, frozen: frozenCopy('v2', '# as it read later', 2_000) })
    const first = getMemberTurnIn(member('t-1'), db)
    expect(first?.frozen.markdown).toBe('# as it read')
    expect(first?.versionId).toBe('v1')
    expect(first?.submittedAt).toBe(1_000)
    expect(getMemberTurnIn(member('t-2'), db)?.attemptNo).toBe(2)
  })

  it('is the one the page answers with', () => {
    expect(latestTurnIn(scope, db)?.id).toBe('t-2')
  })

  it('answers the higher attempt even when it was submitted earlier', () => {
    // A reopened page turned in again can carry an earlier stamp than the attempt before it.
    turnIn('t-3', { attemptNo: 3, frozen: frozenCopy('v3', '# third read', 1_500) })
    expect(latestTurnIn(scope, db)?.id).toBe('t-3')
  })

  it('lists every attempt on the assignment, oldest submission first', () => {
    expect(listTurnIns('asg-1', db).map((row) => row.id)).toEqual(['t-1', 't-3', 't-2'])
  })

  it('answers null for a page on the assignment that was never turned in', () => {
    expect(latestTurnIn({ ...scope, pageId: 'page-2' }, db)).toBeNull()
    expect(latestTurnIn({ ...scope, assignmentId: 'asg-other' }, db)).toBeNull()
    expect(latestTurnIn({ ...scope, workspaceId: 'ws-2' }, db)).toBeNull()
  })
})

describe('withdrawing', () => {
  it('keeps the row and the frozen copy, and marks the day', () => {
    const row = withdrawTurnIn({ ...member('t-2'), nowMs: 5_000 }, db)
    expect(row?.state).toBe('withdrawn')
    expect(row?.withdrawnAt).toBe(5_000)
    expect(row?.frozen.markdown).toBe('# as it read later')
  })

  it('is still the newest turn in the page answers with, withdrawn or not', () => {
    expect(latestTurnIn(scope, db)?.id).toBe('t-3')
  })

  it('is refused for a caller who holds no seat on the work, and writes nothing', () => {
    expect(
      withdrawTurnIn({ id: 't-1', workspaceId: 'ws-1', actorId: 'learner-9', nowMs: 6_000 }, db),
    ).toBeNull()
    expect(getMemberTurnIn(member('t-1'), db)?.state).toBe('turned_in')
    expect(getMemberTurnIn(member('t-1'), db)?.withdrawnAt).toBeNull()
  })

  it('is refused from another workspace', () => {
    expect(
      withdrawTurnIn({ id: 't-1', workspaceId: 'ws-2', actorId: 'learner-1', nowMs: 6_000 }, db),
    ).toBeNull()
  })
})

describe('reopening', () => {
  it('marks the day and keeps the copy the teacher will read', () => {
    const row = reopenTurnIn({ ...scoped('t-2'), nowMs: 7_000 }, db)
    expect(row?.reopenedAt).toBe(7_000)
    expect(row?.frozen.markdown).toBe('# as it read later')
    expect(row?.withdrawnAt).toBe(5_000)
  })

  it('is refused for a turn in named under the wrong assignment or workspace', () => {
    expect(
      reopenTurnIn({ ...scoped('t-2'), assignmentId: 'asg-other', nowMs: 8_000 }, db),
    ).toBeNull()
    expect(reopenTurnIn({ ...scoped('t-2'), workspaceId: 'ws-2', nowMs: 8_000 }, db)).toBeNull()
    expect(getMemberTurnIn(member('t-2'), db)?.reopenedAt).toBe(7_000)
  })

  it('leaves the next turn in to be a new attempt, not a rewrite of the reopened one', () => {
    turnIn('t-4', { attemptNo: 4, frozen: frozenCopy('v4', '# fourth read', 9_000) })
    expect(
      listTurnIns('asg-1', db)
        .map((row) => row.attemptNo)
        .sort(),
    ).toEqual([1, 2, 3, 4])
    expect(latestTurnIn(scope, db)?.id).toBe('t-4')
  })
})

describe('the teacher opening a turn in', () => {
  it('records the first opening and never moves it on a later read', () => {
    expect(markTurnInOpened({ ...scoped('t-1'), nowMs: 10_000 }, db)?.openedAt).toBe(10_000)
    expect(markTurnInOpened({ ...scoped('t-1'), nowMs: 11_000 }, db)?.openedAt).toBe(10_000)
  })

  it('answers null for an id that does not exist, and for the wrong workspace', () => {
    expect(markTurnInOpened({ ...scoped('never'), nowMs: 10_000 }, db)).toBeNull()
    expect(
      markTurnInOpened({ ...scoped('t-1'), workspaceId: 'ws-2', nowMs: 10_000 }, db),
    ).toBeNull()
  })
})

describe('the credit a teacher splits by hand', () => {
  it('is stored beside the turn in and replaces the earlier split', () => {
    setTurnInCredit({ ...scoped('t-1'), credit: [{ memberId: 'learner-1', share: 1 }] }, db)
    const row = setTurnInCredit(
      {
        ...scoped('t-1'),
        credit: [
          { memberId: 'learner-1', share: 0.5 },
          { memberId: 'learner-2', share: 0.5 },
        ],
      },
      db,
    )
    expect(row?.credit).toEqual([
      { memberId: 'learner-1', share: 0.5 },
      { memberId: 'learner-2', share: 0.5 },
    ])
    expect(getMemberTurnIn(member('t-1'), db)?.credit).toHaveLength(2)
  })

  it('is refused for the wrong workspace and leaves the stored split alone', () => {
    expect(setTurnInCredit({ ...scoped('t-1'), workspaceId: 'ws-2', credit: [] }, db)).toBeNull()
    expect(getMemberTurnIn(member('t-1'), db)?.credit).toHaveLength(2)
  })

  it('leaves a turn in the teacher never split answering null', () => {
    expect(getMemberTurnIn(member('t-4'), db)?.credit).toBeNull()
  })
})
