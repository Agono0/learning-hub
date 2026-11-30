/**
 * Migrations 070 to 075: the comment, suggestion, access request, guest, link index and page
 * permission tables. Run on a hand-built pre-070 database, so the test does not depend on what
 * number the migrations land under, and run twice to prove every step is idempotent.
 */
import { describe, expect, it } from 'vitest'
import Database from 'better-sqlite3'
import { runMigrations } from '../src/migrations/runner'
import { commentsMigration } from '../src/migrations/070-comments'
import { pageSuggestionsMigration } from '../src/migrations/071-page-suggestions'
import { accessRequestsMigration } from '../src/migrations/072-access-requests'
import { pageGuestsMigration } from '../src/migrations/073-page-guests'
import { linkIndexMigration } from '../src/migrations/074-link-index'
import { pagePermissionSettingsMigration } from '../src/migrations/075-page-permission-settings'
import type { RawSqliteHandle } from '../src/index'

const MIGRATIONS = [
  commentsMigration,
  pageSuggestionsMigration,
  accessRequestsMigration,
  pageGuestsMigration,
  linkIndexMigration,
  pagePermissionSettingsMigration,
]

function open(): RawSqliteHandle {
  const raw = new Database(':memory:') as unknown as RawSqliteHandle
  raw.exec(`CREATE TABLE workspace_pages (id TEXT PRIMARY KEY NOT NULL);`)
  raw.exec(`INSERT INTO workspace_pages (id) VALUES ('p1');`)
  return raw
}

const tables = (raw: RawSqliteHandle): string[] =>
  (
    raw.prepare("SELECT name FROM sqlite_master WHERE type = 'table' ORDER BY name").all() as {
      name: string
    }[]
  ).map((row) => row.name)

describe('070 to 075 collaboration tables', () => {
  it('creates every table on an older database', () => {
    const raw = open()
    const report = runMigrations(raw, MIGRATIONS)
    expect(report.applied.map((entry) => entry.id)).toEqual([70, 71, 72, 73, 74, 75])
    expect(tables(raw)).toEqual(
      expect.arrayContaining([
        'comment_threads',
        'comment_comments',
        'comment_mentions',
        'page_suggestions',
        'access_requests',
        'page_guests',
        'guest_page_access',
        'link_index_rows',
        'link_index_state',
        'page_permission_settings',
        'page_share_grants',
      ]),
    )
  })

  it('is idempotent: a second run applies nothing and keeps the rows', () => {
    const raw = open()
    runMigrations(raw, MIGRATIONS)
    raw.exec(`
      INSERT INTO page_permission_settings (page_id, updated_at) VALUES ('p1', 1);
      INSERT INTO link_index_state (workspace_id, content_hashes, updated_at)
        VALUES ('w1', '{}', 1);
    `)
    const second = runMigrations(raw, MIGRATIONS)
    expect(second.applied).toEqual([])
    const settings = raw
      .prepare('SELECT inherit_permissions, link_state, link_level FROM page_permission_settings')
      .all() as { inherit_permissions: number; link_state: string; link_level: string }[]
    expect(settings).toEqual([{ inherit_permissions: 1, link_state: 'off', link_level: 'view' }])
    const state = raw.prepare('SELECT content_hashes FROM link_index_state').all() as {
      content_hashes: string
    }[]
    expect(state).toEqual([{ content_hashes: '{}' }])
  })

  it('cascades a page delete to its direct share rows', () => {
    const raw = open()
    runMigrations(raw, MIGRATIONS)
    raw.exec(`
      INSERT INTO page_share_grants (page_id, principal_id, level, created_at)
        VALUES ('p1', 'u2', 'comment', 1);
      DELETE FROM workspace_pages WHERE id = 'p1';
    `)
    expect(raw.prepare('SELECT page_id FROM page_share_grants').all()).toEqual([])
  })

  it('cascades a thread delete to its comments and mentions', () => {
    const raw = open()
    runMigrations(raw, MIGRATIONS)
    raw.exec(`
      INSERT INTO comment_threads (id, workspace_id, page_id, created_by, created_at)
        VALUES ('t1', 'w1', 'p1', 'u1', 1);
      INSERT INTO comment_comments (id, thread_id, body, author_id, created_at)
        VALUES ('c1', 't1', 'hello', 'u1', 2);
      INSERT INTO comment_mentions (comment_id, user_id, created_at) VALUES ('c1', 'u2', 2);
      DELETE FROM comment_threads WHERE id = 't1';
    `)
    const comments = raw.prepare('SELECT id FROM comment_comments').all()
    const mentions = raw.prepare('SELECT comment_id FROM comment_mentions').all()
    expect(comments).toEqual([])
    expect(mentions).toEqual([])
  })
})
