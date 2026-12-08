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
import { cards } from '../src/schema'
import { getDueCardCount, getNewCardCount } from '../src/repos/stats'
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
