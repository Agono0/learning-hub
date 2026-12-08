/**
 * The interference audit answers for one workspace (issue #8461).
 *
 * `GET /api/interference` without a `deckId` is the default path, and it called `loadInfCards(undefined)`
 * with no workspace filter: an install holding two workspaces got an audit built from both, so one
 * tenant's cards appeared in another tenant's pair list. Nothing was written across the boundary - the
 * writes land in tables with no person column - it was the answer that leaked.
 *
 * Two assertions, because a filter that is written and not asserted is half a fix:
 *
 * 1. The control: with no scope, the loader still sees both workspaces' cards. If this ever stops
 *    being true the second assertion stops proving anything.
 * 2. With a scope, the other workspace's card is gone from the loader and from the audit.
 *
 * Not run in the lane that wrote it. Command:
 * `npx vitest run packages/db/tests/interference-scope.test.ts`.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, beforeEach, describe, expect, it } from 'vitest'
import {
  cards,
  decks,
  initDb,
  interferenceDrills,
  interferencePairs,
  listDrillSummaries,
  listPairDecisions,
  loadInfCards,
  logPairDrill,
  runInterferenceAuditDb,
  setDb,
  setPairStatus,
  type LearningHubDB,
} from '../src/index'

let db: LearningHubDB

beforeAll(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'lh-inf-scope-')), 'i.db') })
  setDb(db)
})

beforeEach(() => {
  db.delete(interferenceDrills).run()
  db.delete(interferencePairs).run()
  db.delete(cards).run()
  db.delete(decks).run()
  db.insert(decks).values({ id: 1, name: 'Bio' }).run()
  db.insert(decks).values({ id: 2, name: 'Other' }).run()
})

function addCard(
  id: number,
  front: string,
  back: string,
  deckId: number,
  workspaceId: string | null,
) {
  db.insert(cards)
    .values({
      id,
      deckId,
      type: 'basic',
      content: { basic: { front, back } },
      due: '2026-11-21T00:00:00.000Z',
      workspaceId,
    })
    .run()
}

function twoWorkspaces() {
  addCard(1, 'Which enzyme unwinds DNA at the fork?', 'Helicase', 1, 'ws-a')
  addCard(2, 'Which enzyme unwinds RNA at the fork?', 'Topoisomerase', 1, 'ws-a')
  addCard(3, 'Capital of Peru', 'Lima', 2, 'ws-b')
}

describe('the interference audit is scoped to one workspace', () => {
  it('sees both workspaces when no scope is given, which is what makes the next test mean something', () => {
    twoWorkspaces()
    expect(loadInfCards(undefined, db).map((c) => c.id)).toEqual([1, 2, 3])
  })

  it('leaves the other workspace out of the deckId-less default', () => {
    twoWorkspaces()
    expect(loadInfCards(undefined, db, 'ws-a').map((c) => c.id)).toEqual([1, 2])

    const run = runInterferenceAuditDb({ workspaceId: 'ws-a' }, db)
    // The audit's own shape is the repo's business; what matters here is that the other
    // workspace's card cannot appear anywhere in the answer.
    expect(JSON.stringify(run)).not.toContain('Capital of Peru')
  })
})

describe("the install's own cards stay visible", () => {
  it('keeps a null-workspace card when the scope is the local workspace, which is what an owner reads in', () => {
    addCard(4, 'Capital of Egypt', 'Cairo', 1, null)
    // The control: the loader sees the card at all, so the second assertion is about the filter and
    // not about the fixture.
    expect(loadInfCards(undefined, db).map((c) => c.id)).toEqual([4])
    // 'local' is what sourcesWorkspace answers for an install owner (reading/_workspace.ts), and
    // every card that install owns carries a null workspace. An equality filter answers [] here.
    expect(loadInfCards(undefined, db, 'local').map((c) => c.id)).toEqual([4])
  })

  it('gives a named workspace its own cards and the install own, and never another workspace', () => {
    twoWorkspaces()
    addCard(4, 'Capital of Egypt', 'Cairo', 1, null)
    expect(loadInfCards(undefined, db, 'ws-a').map((c) => c.id)).toEqual([1, 2, 4])
    expect(loadInfCards(undefined, db, 'ws-b').map((c) => c.id)).toEqual([3, 4])
  })
})

describe('the decisions and the drills are scoped by the cards they name', () => {
  it('answers with both workspaces when no scope is given, which is what makes the next test mean something', () => {
    twoWorkspaces()
    setPairStatus(1, 2, 'confirmed')
    setPairStatus(1, 3, 'dismissed')
    expect(listPairDecisions(db).map((d) => [d.a, d.b])).toEqual([
      [1, 2],
      [1, 3],
    ])
  })

  it('answers with the pairs whose cards are in the caller workspace, and not the others', () => {
    twoWorkspaces()
    setPairStatus(1, 2, 'confirmed')
    setPairStatus(1, 3, 'dismissed')
    expect(listPairDecisions(db, 'ws-a').map((d) => [d.a, d.b])).toEqual([[1, 2]])
    expect(listPairDecisions(db, 'ws-b').map((d) => [d.a, d.b])).toEqual([[1, 3]])
  })

  it('scopes the drill totals the same way', () => {
    twoWorkspaces()
    logPairDrill({ a: 1, b: 2, correct: 3, total: 4 })
    logPairDrill({ a: 1, b: 3, correct: 1, total: 4 })
    expect(listDrillSummaries(30, new Date(), db).length).toBe(2)
    expect(listDrillSummaries(30, new Date(), db, 'ws-a').map((s) => [s.a, s.b])).toEqual([[1, 2]])
  })

  it('refuses a pair whose cards are outside the workspace, which is the same scope on the write side', () => {
    twoWorkspaces()
    expect(setPairStatus(1, 3, 'confirmed', undefined, undefined, undefined, 'ws-a')).toBe(false)
    expect(setPairStatus(1, 2, 'confirmed', undefined, undefined, undefined, 'ws-a')).toBe(true)
  })
})
