/**
 * A counter answers one workspace, not the install (#7089).
 *
 * `getDueCardCount` and the other aggregations in `repos/stats` counted every card in the database,
 * so a route holding `content.read` in one workspace was told how much work another workspace had
 * waiting. The scope is optional because the CLI, the headless server and MCP have no request to take
 * a workspace from; a route passes the caller's scope.
 *
 * These cases pin the repository seam: a scope counts its own rows and not another workspace's, a
 * null scope counts the install's own content, and no scope still counts everything so the difference
 * stays deliberate rather than a second hole nobody notices.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { cards, revlog } from '../src/schema'
import { getDueCardCount, getNewCardCount, getTrueRetention } from '../src/repos/stats'
import { initDb, setDb, type LearningHubDB } from '../src/index'
import { createWorkspace } from '../src/repos/workspace-admin'

let db: LearningHubDB
let workspaceA: string
let workspaceB: string

const PAST = '2020-01-01T00:00:00.000Z'

function card(workspaceId: string | null, due = PAST) {
  db.insert(cards)
    .values({
      workspaceId,
      type: 'basic',
      content: { front: 'q', back: 'a' },
      due,
      suspended: false,
      state: 0,
    })
    .run()
}

beforeAll(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'lh-stats-scope-')), 's.db') })
  setDb(db)
  const made = (name: string) =>
    createWorkspace(
      { name, creatorId: 'u1', creatorEmail: 'u1@example.test', creatorLanguage: 'en' },
      { db },
    ).workspaceId
  workspaceA = made('Stats A')
  workspaceB = made('Stats B')
})

describe('a due count asked for one workspace', () => {
  it('counts that workspace and not another', () => {
    card(workspaceA)
    card(workspaceB)
    card(workspaceB)
    expect(getDueCardCount({ scope: { workspaceId: workspaceA }, database: db })).toBe(1)
    // The control: the same fixture read without a scope sees all three, so the case above is the
    // scope answering rather than the insert failing to write rows.
    expect(getDueCardCount({ database: db })).toBe(3)
  })

  it('counts the install’s own cards under a null scope and no workspace card', () => {
    card(null)
    expect(getDueCardCount({ scope: { workspaceId: null }, database: db })).toBe(1)
  })

  it('does not count a card that is not yet due', () => {
    card(workspaceA, '2999-01-01T00:00:00.000Z')
    expect(getDueCardCount({ scope: { workspaceId: workspaceA }, database: db })).toBe(1)
  })

  it('scopes the new-card count the same way', () => {
    expect(getNewCardCount({ scope: { workspaceId: workspaceB }, database: db })).toBe(2)
    expect(getNewCardCount({ scope: { workspaceId: null }, database: db })).toBe(1)
  })
})

/**
 * Retention answers one workspace once the column it filters on is filled (#7771).
 *
 * `getTrueRetention` read `v_true_retention` with no predicate, so the one number on the stats screen
 * was the install's while the two beside it were the caller's. It is scoped now; the case below is
 * the seam, and the control is that no scope still answers for everything.
 */
describe('true retention asked for one workspace', () => {
  const review = (workspaceId: string | null, id: number, rating: number, state = 2) =>
    db.insert(revlog)
      .values({
        id,
        workspaceId,
        cardId: 1,
        rating,
        state,
        elapsedDays: 0,
        scheduledDays: 0,
        timeMs: 1000,
        reviewedAt: '2026-01-01T00:00:00.000Z',
      })
      .run()

  it('counts that workspace and not another, and still counts everything without a scope', () => {
    review(workspaceA, 9_001, 3)
    review(workspaceA, 9_002, 1)
    review(workspaceB, 9_003, 3)
    review(workspaceB, 9_004, 3)
    const a = getTrueRetention({ scope: { workspaceId: workspaceA }, database: db })
    expect(a.total).toBe(2)
    expect(a.retained).toBe(1)
    expect(a.retention_pct).toBe(50)
    const all = getTrueRetention({ database: db })
    expect(all.total).toBe(4)
    expect(all.retained).toBe(3)
  })
})
