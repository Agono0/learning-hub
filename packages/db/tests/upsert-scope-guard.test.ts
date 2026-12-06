/**
 * The upsert scope guard. An `onConflictDoUpdate` keyed on a client-chosen id reaches whatever row
 * already holds that id, so a retry or a crafted request could move a page, an index row or a
 * template application into another workspace. Each test here writes a row in one workspace, then
 * calls the same repo with the same key from a second workspace: the call must refuse and the first
 * workspace's row must be exactly as it was. Remove the guard from the repo and the row moves.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { eq } from 'drizzle-orm'
import { beforeAll, describe, expect, it } from 'vitest'
import {
  initDb,
  pageSearchIndex,
  pageWorkspaces,
  workspacePages,
  type LearningHubDB,
} from '../src/index'
import { createStoredPage } from '../src/repos/pages'
import { indexPage } from '../src/repos/search-index'
import {
  getTemplateApplication,
  recordTemplateApplication,
} from '../src/repos/page-template-applications'
import { getPageTemplate, savePageTemplate } from '../src/repos/page-templates'
import {
  changeStoredProperty,
  createStoredDatabase,
  getStoredDatabase,
  mutateStoredDatabase,
} from '../src/repos/databases'
import { createPageWorkspace } from '../src/repos/workspaces'
import { ScopeConflictError, assertScopeHeld } from '../src/repos/scope-guard'

const WS = '01ARZ3NDEKTSV4RRFFQ69G5FAX'
const OTHER = '01ARZ3NDEKTSV4RRFFQ69G5FAY'

function workspaceOf(db: LearningHubDB, pageId: string): string | undefined {
  return db
    .select({ workspaceId: workspacePages.workspaceId })
    .from(workspacePages)
    .where(eq(workspacePages.id, pageId))
    .get()?.workspaceId
}

describe('upsert scope guard', () => {
  let db: LearningHubDB
  let foreignPageId: string

  beforeAll(async () => {
    db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'lh-scope-')), 'scope.db') })
    db.insert(pageWorkspaces).values({ id: WS, name: 'Mine', createdAt: 1 }).run()
    db.insert(pageWorkspaces).values({ id: OTHER, name: 'Theirs', createdAt: 1 }).run()
    foreignPageId = createStoredPage({ workspaceId: OTHER, title: 'Their plan' }, db).id
  })

  it('refuses to create a page under an id another workspace already owns', () => {
    expect(() =>
      createStoredPage({ workspaceId: WS, id: foreignPageId, title: 'Hijacked' }, db),
    ).toThrow(ScopeConflictError)
    expect(workspaceOf(db, foreignPageId)).toBe(OTHER)
    const row = db
      .select({ title: workspacePages.title })
      .from(workspacePages)
      .where(eq(workspacePages.id, foreignPageId))
      .get()
    expect(row?.title).toBe('Their plan')
  })

  it('refuses to move a search index row into another workspace', () => {
    indexPage(
      {
        pageId: foreignPageId,
        workspaceId: OTHER,
        entries: [{ blockId: 'blk-1', kind: 'text', text: 'their words' }],
        nowMs: 1,
      },
      db,
    )
    // indexPage records a failure instead of throwing: a broken index never fails a content write.
    const refused = indexPage(
      {
        pageId: foreignPageId,
        workspaceId: WS,
        entries: [{ blockId: 'blk-1', kind: 'text', text: 'my words' }],
        nowMs: 2,
      },
      db,
    )
    expect(refused.ok).toBe(false)
    const row = db
      .select({ workspaceId: pageSearchIndex.workspaceId, text: pageSearchIndex.text })
      .from(pageSearchIndex)
      .where(eq(pageSearchIndex.pageId, foreignPageId))
      .get()
    expect(row).toEqual({ workspaceId: OTHER, text: 'their words' })
  })

  it('refuses to move a template application row into another workspace', () => {
    recordTemplateApplication(
      {
        pageId: foreignPageId,
        workspaceId: OTHER,
        templateId: 'tpl-1',
        templateVersion: 1,
        mode: 'insert',
      },
      { db },
    )
    expect(() =>
      recordTemplateApplication(
        {
          pageId: foreignPageId,
          workspaceId: WS,
          templateId: 'tpl-2',
          templateVersion: 2,
          mode: 'replace',
        },
        { db },
      ),
    ).toThrow(ScopeConflictError)
    expect(getTemplateApplication(foreignPageId, { db })?.workspaceId).toBe(OTHER)
  })

  it('refuses to rewrite a page template that belongs to another workspace', () => {
    savePageTemplate(
      { id: 'tpl-foreign', workspaceId: OTHER, title: 'Theirs', body: 'body' },
      { db, now: 1 },
    )
    expect(() =>
      savePageTemplate(
        { id: 'tpl-foreign', workspaceId: WS, title: 'Mine now', body: 'changed' },
        { db, now: 2 },
      ),
    ).toThrow(ScopeConflictError)
    const kept = getPageTemplate('tpl-foreign', OTHER, { db })
    expect(kept?.title).toBe('Theirs')
    expect(kept?.body).toBe('body')
  })

  it('refuses to rewrite a database property through another database', () => {
    const mine = createPageWorkspace('Mine', db)
    const theirs = createPageWorkspace('Theirs', db)
    const mineDb = createStoredDatabase({ workspaceId: mine.id, title: 'Mine' }, db)
    const theirDb = createStoredDatabase({ workspaceId: theirs.id, title: 'Theirs' }, db)
    // A non-title property, so the title invariant does not refuse the mutation before the guard
    // can speak.
    const withScore = changeStoredProperty(
      theirDb.id,
      theirs.id,
      { action: 'add', name: 'Score', type: 'number' },
      db,
    )
    const theirProperty = withScore.properties[1]

    // A property id from their database, offered as an addition to mine. Before the guard the
    // upsert on the property id alone rewrote their property's name and type.
    expect(() =>
      mutateStoredDatabase(
        mineDb.id,
        mine.id,
        (state) => ({
          ...state,
          properties: [...state.properties, { ...theirProperty, name: 'Taken over' }],
        }),
        db,
      ),
    ).toThrow(ScopeConflictError)

    const after = getStoredDatabase(theirDb.id, theirs.id, db)
    const kept = after.properties.find((x) => x.id === theirProperty.id)
    expect(kept?.name).toBe(theirProperty.name)
    expect(kept?.type).toBe(theirProperty.type)
  })

  it('lets the guard through when the row is in scope or absent', () => {
    expect(() =>
      assertScopeHeld(db, {
        table: workspacePages,
        tableName: 'workspace_pages',
        key: eq(workspacePages.id, foreignPageId),
        column: workspacePages.workspaceId,
        expected: OTHER,
      }),
    ).not.toThrow()
    expect(() =>
      assertScopeHeld(db, {
        table: workspacePages,
        tableName: 'workspace_pages',
        key: eq(workspacePages.id, 'no-such-page'),
        column: workspacePages.workspaceId,
        expected: WS,
      }),
    ).not.toThrow()
  })
})
