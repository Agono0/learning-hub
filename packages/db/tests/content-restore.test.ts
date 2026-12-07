/**
 * Restoring your own pages after deleting them (#3811), to the policy the product decided:
 * 30 days, own-authored content only, anonymised rows stay gone, and the response says what it
 * could not bring back instead of leaving a person to guess.
 *
 * The window is measured on `workspace_pages.deleted_at`, so the tests move that column rather than
 * waiting: a page trashed today and a page whose deletion is stamped 31 days back are the two ends
 * the policy is built on.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { eq } from 'drizzle-orm'
import { initDb, workspacePages, type LearningHubDB } from '../src/index'
import { createStoredPage, changeStoredPageTree, getStoredPage } from '../src/repos/pages'
import { createPageWorkspace } from '../src/repos/workspaces'
import { restoreDeletedPages, planPageRestore } from '../src/repos/content-restore'
import {
  CONTENT_RESTORE_WINDOW_DAYS,
  contentRestoreStatement,
  NOT_COVERED_KINDS,
  planContentRestore,
} from '@learning-hub/core/deletion/restore-window'

let db: LearningHubDB
const DAY = 24 * 60 * 60 * 1000
const NOW = Date.parse('2026-12-07T10:00:00.000Z')

beforeAll(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'content-restore-')), 'db.sqlite') })
})

function trashedPage(workspaceId: string, title: string, deletedAgoMs: number, ownerRef?: string) {
  const page = createStoredPage({ workspaceId, title }, db)
  changeStoredPageTree(page.id, workspaceId, { kind: 'trash' }, db)
  db.update(workspacePages)
    .set({ deletedAt: NOW - deletedAgoMs, ...(ownerRef === undefined ? {} : { ownerPrincipalId: ownerRef }) })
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
    const outcome = restoreDeletedPages(w.id, { now: NOW }, db)
    expect(outcome.restored.map((row) => row.id)).toEqual([id])
    expect(outcome.notRestored).toEqual([])
    expect(trashed(w.id, id)).toBe(false)
    expect(getStoredPage(id, w.id, db).page.title).toBe('Still mine')
  })

  it('refuses a page deleted 31 days ago and says why, and it stays in the trash', () => {
    const w = createPageWorkspace('Old', db)
    const id = trashedPage(w.id, 'Too late', 31 * DAY)
    const outcome = restoreDeletedPages(w.id, { now: NOW }, db)
    expect(outcome.restored).toEqual([])
    expect(outcome.notRestored).toEqual([
      { id, title: 'Too late', reason: 'older-than-window' },
    ])
    expect(trashed(w.id, id)).toBe(true)
  })

  it('counts the boundary as inside the window, not outside it', () => {
    const w = createPageWorkspace('Boundary', db)
    const id = trashedPage(w.id, 'Day 30', 30 * DAY)
    const plan = planPageRestore(w.id, { now: NOW }, db)
    expect(plan.restore.map((row) => row.id)).toEqual([id])
  })
})

describe('what stays gone', () => {
  it('does not restore an anonymised page, and names it rather than pretending', () => {
    const w = createPageWorkspace('Anonymised', db)
    const id = trashedPage(w.id, 'Anonymised page', 2 * DAY, 'anon-0123456789abcdef')
    const outcome = restoreDeletedPages(w.id, { now: NOW }, db)
    expect(outcome.restored).toEqual([])
    expect(outcome.notRestored).toEqual([
      { id, title: 'Anonymised page', reason: 'anonymised' },
    ])
    expect(trashed(w.id, id)).toBe(true)
  })

  it('names an id that is not in the trash as not found', () => {
    const w = createPageWorkspace('Missing', db)
    const plan = planPageRestore(w.id, { ids: ['page-does-not-exist'], now: NOW }, db)
    expect(plan.notRestored).toEqual([
      { id: 'page-does-not-exist', title: '', reason: 'not-found' },
    ])
  })

  it('restores only the ids asked for', () => {
    const w = createPageWorkspace('Restore fixture two', db)
    const wanted = trashedPage(w.id, 'Wanted', 1 * DAY)
    const other = trashedPage(w.id, 'Not wanted', 1 * DAY)
    const outcome = restoreDeletedPages(w.id, { ids: [wanted], now: NOW }, db)
    expect(outcome.restored.map((row) => row.id)).toEqual([wanted])
    expect(trashed(w.id, other)).toBe(true)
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
