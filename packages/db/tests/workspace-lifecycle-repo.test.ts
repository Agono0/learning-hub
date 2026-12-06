import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { sql } from 'drizzle-orm'
import { beforeEach, describe, expect, it } from 'vitest'
import { WORKSPACE_RECOVERY_MS } from '@learning-hub/core/workspaces/index'
import { initDb, setDb, type LearningHubDB } from '../src/index'
import {
  PERSONAL_PAGE_WORKSPACE,
  createPageWorkspace,
  deletePageWorkspace,
  ensurePersonalPageWorkspace,
  listPageWorkspaces,
  restorePageWorkspace,
  updatePageWorkspace,
} from '../src/repos/workspaces'
import { createStoredPage, listStoredPages } from '../src/repos/pages'

let db: LearningHubDB
beforeEach(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'wsl-')), 'db.sqlite') })
  setDb(db)
})

describe('workspace rename, delete and restore', () => {
  it('renames and re-icons, and refuses a bad edit', () => {
    const w = createPageWorkspace('Course', db)
    expect(updatePageWorkspace(w.id, { name: ' Course 2 ', icon: '📚' }, db)).toMatchObject({
      name: 'Course 2',
      icon: '📚',
    })
    expect(() => updatePageWorkspace(w.id, { name: '' }, db)).toThrow()
    expect(updatePageWorkspace(w.id, { icon: null }, db).icon).toBeNull()
  })
  it('needs the typed name, keeps the pages and restores inside 30 days', () => {
    const w = createPageWorkspace('Group', db)
    createStoredPage({ workspaceId: w.id, title: 'Notes', markdown: 'x' }, db)
    expect(() => deletePageWorkspace(w.id, 'nope', { db })).toThrow()
    const r = deletePageWorkspace(w.id, 'group', { db, now: 1000 })
    expect(r.recoverUntil).toBe(1000 + WORKSPACE_RECOVERY_MS)
    expect(listPageWorkspaces(db).some((x) => x.id === w.id)).toBe(false)
    expect(() => updatePageWorkspace(w.id, { name: 'x' }, db)).toThrow()
    expect(() => restorePageWorkspace(w.id, { db, now: 1000 + WORKSPACE_RECOVERY_MS })).toThrow()
    restorePageWorkspace(w.id, { db, now: 2000 })
    expect(listPageWorkspaces(db).some((x) => x.id === w.id)).toBe(true)
    expect(listStoredPages(w.id, false, db)).toHaveLength(1)
  })
  it('never deletes the personal workspace', () => {
    ensurePersonalPageWorkspace(db)
    expect(() => deletePageWorkspace(PERSONAL_PAGE_WORKSPACE, 'Personal', { db })).toThrow()
  })
  it('lists oldest first, so "the first workspace" is not whatever the storage engine returns', () => {
    ensurePersonalPageWorkspace(db)
    const second = createPageWorkspace('Second', db)
    // Make insertion order and creation order disagree: the personal row is the older rowid and the
    // newer timestamp. Without an ORDER BY the list comes back in rowid order and this fails.
    db.run(
      sql`update page_workspaces set created_at = 9999999999999 where id = ${PERSONAL_PAGE_WORKSPACE}`,
    )
    expect(listPageWorkspaces(db).map((w) => w.id)).toEqual([second.id, PERSONAL_PAGE_WORKSPACE])
    expect(listPageWorkspaces(db, { includeDeleted: true }).map((w) => w.id)).toEqual([
      second.id,
      PERSONAL_PAGE_WORKSPACE,
    ])
  })
})
