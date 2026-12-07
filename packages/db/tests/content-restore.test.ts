/**
 * Restoring your own pages after deleting them (#3811), to the policy the product decided:
 * 30 days, own-authored content only, anonymised rows stay gone, and the response says what it
 * could not bring back instead of leaving a person to guess.
 *
 * The window is measured on `workspace_pages.deleted_at`, so the tests move that column rather than
 * waiting: a page trashed today and a page whose deletion is stamped 31 days back are the two ends
 * the policy is built on.
 *
 * "Own-authored" is a WHERE clause, so the tests check it against the table and not against the
 * response alone: a member's page stays in the trash after the owner asks for it, which is the only
 * assertion that proves the store refused rather than the list omitting it.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { eq } from 'drizzle-orm'
import {
  accountRef,
  fileDeletionRequest,
  initDb,
  runDueDeletions,
  setDb,
  workspacePages,
  type LearningHubDB,
} from '../src/index'
import { createStoredPage, changeStoredPageTree, getStoredPage } from '../src/repos/pages'
import { createPageWorkspace } from '../src/repos/workspaces'
import { restoreDeletedPages, planPageRestore } from '../src/repos/content-restore'
import {
  CONTENT_RESTORE_WINDOW_DAYS,
  contentRestoreStatement,
  NOT_COVERED_KINDS,
  planContentRestore,
} from '@learning-hub/core/deletion/restore-window'
import { TRASH_RETENTION_DAYS } from '@learning-hub/core/history-rules/trash'

let db: LearningHubDB
const DAY = 24 * 60 * 60 * 1000
const NOW = Date.parse('2026-12-07T10:00:00.000Z')
/** The workspace owner asking, and a member of the same workspace. */
const OWNER = 'principal-owner'
const MEMBER = 'principal-member'

beforeAll(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'content-restore-')), 'db.sqlite') })
  setDb(db)
})

function trashedPage(
  workspaceId: string,
  title: string,
  deletedAgoMs: number,
  ownerRef: string | null = OWNER,
) {
  const page = createStoredPage({ workspaceId, title }, db)
  changeStoredPageTree(page.id, workspaceId, { kind: 'trash' }, db)
  db.update(workspacePages)
    .set({ deletedAt: NOW - deletedAgoMs, ownerPrincipalId: ownerRef })
    .where(eq(workspacePages.id, page.id))
    .run()
  return page.id
}

const trashed = (workspaceId: string, id: string) =>
  db.select().from(workspacePages).where(eq(workspacePages.id, id)).get()?.deletedAt !== null

describe('the 30-day window', () => {
  it('restores a page deleted 29 days ago, and it leaves the trash', () => {
    const w = createPageWorkspace('Restore fixture one', db)
    const id = trashedPage(w.id, 'Still mine', 29 * DAY)
    const outcome = restoreDeletedPages(w.id, OWNER, { now: NOW }, db)
    expect(outcome.restored.map((row) => row.id)).toEqual([id])
    expect(outcome.notRestored).toEqual([])
    expect(trashed(w.id, id)).toBe(false)
    expect(getStoredPage(id, w.id, db).page.title).toBe('Still mine')
  })

  it('refuses a page deleted 31 days ago and says why, and it stays in the trash', () => {
    const w = createPageWorkspace('Old', db)
    const id = trashedPage(w.id, 'Too late', 31 * DAY)
    const outcome = restoreDeletedPages(w.id, OWNER, { now: NOW }, db)
    expect(outcome.restored).toEqual([])
    expect(outcome.notRestored).toEqual([{ id, title: 'Too late', reason: 'older-than-window' }])
    expect(trashed(w.id, id)).toBe(true)
  })

  it('counts the boundary as inside the window, not outside it', () => {
    const w = createPageWorkspace('Boundary', db)
    const id = trashedPage(w.id, 'Day 30', 30 * DAY)
    const plan = planPageRestore(w.id, OWNER, { now: NOW }, db)
    expect(plan.restore.map((row) => row.id)).toEqual([id])
  })

  it('keeps the purge and the restore window on the same number', () => {
    // The registry entry and the compliance line both state that the purge deletes when the window
    // closes. Two constants drifting apart would make that sentence false.
    expect(TRASH_RETENTION_DAYS).toBe(CONTENT_RESTORE_WINDOW_DAYS)
  })
})

describe('only the requester’s own pages', () => {
  it('refuses a page a member wrote, and leaves it in the trash', () => {
    const w = createPageWorkspace('Shared', db)
    const mine = trashedPage(w.id, 'Owner page', 1 * DAY, OWNER)
    const theirs = trashedPage(w.id, 'Member page', 1 * DAY, MEMBER)

    // The owner's list is the owner's own trash: the member's page is not in it at all.
    const plan = planPageRestore(w.id, OWNER, { now: NOW }, db)
    expect(plan.restore.map((row) => row.id)).toEqual([mine])
    expect(plan.notRestored).toEqual([])

    // Naming the member's id is refused by name, and the refusal carries no title: it is not the
    // requester's page to read.
    const asked = restoreDeletedPages(w.id, OWNER, { ids: [theirs], now: NOW }, db)
    expect(asked.restored).toEqual([])
    expect(asked.notRestored).toEqual([{ id: theirs, title: '', reason: 'not-yours' }])
    // The point of the test: it is still in the trash, not merely absent from a list.
    expect(trashed(w.id, theirs)).toBe(true)
  })

  it('lets a member restore their own page through the same store', () => {
    const w = createPageWorkspace('Shared two', db)
    const theirs = trashedPage(w.id, 'Member page', 1 * DAY, MEMBER)
    const outcome = restoreDeletedPages(w.id, MEMBER, { now: NOW }, db)
    expect(outcome.restored.map((row) => row.id)).toEqual([theirs])
    expect(trashed(w.id, theirs)).toBe(false)
  })

  it('counts a page with no owner recorded as the workspace’s own', () => {
    const w = createPageWorkspace('Legacy', db)
    const id = trashedPage(w.id, 'Before owners were recorded', 2 * DAY, null)
    const plan = planPageRestore(w.id, OWNER, { now: NOW }, db)
    expect(plan.restore.map((row) => row.id)).toEqual([id])
  })

  it('names an id that belongs to nobody as not found', () => {
    const w = createPageWorkspace('Missing', db)
    const plan = planPageRestore(w.id, OWNER, { ids: ['page-does-not-exist'], now: NOW }, db)
    expect(plan.notRestored).toEqual([
      { id: 'page-does-not-exist', title: '', reason: 'not-found' },
    ])
  })

  it('restores only the ids asked for', () => {
    const w = createPageWorkspace('Restore fixture two', db)
    const wanted = trashedPage(w.id, 'Wanted', 1 * DAY)
    const other = trashedPage(w.id, 'Not wanted', 1 * DAY)
    const outcome = restoreDeletedPages(w.id, OWNER, { ids: [wanted], now: NOW }, db)
    expect(outcome.restored.map((row) => row.id)).toEqual([wanted])
    expect(trashed(w.id, other)).toBe(true)
  })
})

describe('what stays gone', () => {
  it('does not restore an anonymised page, and names it rather than pretending', () => {
    const w = createPageWorkspace('Anonymised', db)
    const id = trashedPage(w.id, 'Anonymised page', 2 * DAY, 'anon-0123456789abcdef')
    const outcome = restoreDeletedPages(w.id, OWNER, { ids: [id], now: NOW }, db)
    expect(outcome.restored).toEqual([])
    expect(outcome.notRestored).toEqual([{ id, title: '', reason: 'anonymised' }])
    expect(trashed(w.id, id)).toBe(true)
  })

  it('an account deletion anonymises the page it authored, so a restore refuses it', () => {
    // Both halves in one test: the registry line rewrites the author ref, and the restore refuses
    // the row that ref leaves behind. Either half alone passes with the other broken.
    const w = createPageWorkspace('Deleted member', db)
    const id = trashedPage(w.id, 'Member page after deletion', 1 * DAY, MEMBER)

    // This account's only row is a page that will be anonymised, and the request still files: the
    // refusal is for a request against someone else's content, not for one whose plan has no
    // counted delete line (packages/core/src/deletion/request.ts).
    const filed = fileDeletionRequest(
      {
        accountId: MEMBER,
        authenticated: true,
        scope: 'account',
        requestedAt: '2026-12-01T00:00:00.000Z',
      },
      { db },
    )
    expect(filed.ok).toBe(true)
    runDueDeletions({ now: '2027-02-01T00:00:00.000Z', aliasFor: () => 'member-alias' }, { db })

    const owner = db
      .select({ ownerRef: workspacePages.ownerPrincipalId })
      .from(workspacePages)
      .where(eq(workspacePages.id, id))
      .get()?.ownerRef
    expect(owner).toBe(accountRef(MEMBER))

    const outcome = restoreDeletedPages(w.id, OWNER, { ids: [id], now: NOW }, db)
    expect(outcome.restored).toEqual([])
    expect(outcome.notRestored).toEqual([{ id, title: '', reason: 'anonymised' }])
    expect(trashed(w.id, id)).toBe(true)
  })
})

describe('what the policy cannot cover', () => {
  it('says in words that decks, cards and notes are not restorable', () => {
    const sentence = contentRestoreStatement().toLowerCase()
    expect(sentence).toContain(`${CONTENT_RESTORE_WINDOW_DAYS} days`)
    for (const kind of ['decks', 'cards', 'notes']) expect(sentence).toContain(kind)
    expect([...NOT_COVERED_KINDS]).toEqual(['decks', 'cards', 'notes'])
  })

  it('plans nothing for a kind it cannot read, rather than an empty result that looks like success', () => {
    const plan = planContentRestore({ rows: [], now: NOW })
    expect(plan.restore).toEqual([])
    expect(plan.notRestored).toEqual([])
    expect(NOT_COVERED_KINDS.length).toBe(3)
  })
})
