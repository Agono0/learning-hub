/**
 * Migration 786: a review row takes the workspace of the card it graded (#7771).
 *
 * `revlog.workspace_id` is written by the review service from the card's deck since the expand, so
 * what this step repairs is the rows written before the column existed. The rule it holds is the
 * writer's own: the card's workspace, else the card's deck's. A row whose card is gone keeps NULL,
 * because NULL is the install's own content and inventing a workspace would move somebody's review
 * into a workspace that never graded it.
 */
import Database from 'better-sqlite3'
import { describe, expect, it } from 'vitest'
import { revlogWorkspaceBackfillMigration } from '../src/migrations/786-revlog-workspace-backfill'
import { runMigrations } from '../src/migrations/runner'
import type { RawSqliteHandle } from '../src/index'

function database() {
  const sqlite = new Database(':memory:')
  sqlite.exec(`
    CREATE TABLE "decks" (id INTEGER PRIMARY KEY NOT NULL, workspace_id TEXT);
    CREATE TABLE "cards" (id INTEGER PRIMARY KEY NOT NULL, deck_id INTEGER NOT NULL, workspace_id TEXT);
    CREATE TABLE "revlog" (id INTEGER PRIMARY KEY NOT NULL, card_id INTEGER NOT NULL, workspace_id TEXT);
    INSERT INTO "decks" (id, workspace_id) VALUES (10, 'ws-deck'), (11, NULL);
    INSERT INTO "cards" (id, deck_id, workspace_id) VALUES (1, 10, 'ws-card'), (2, 10, NULL), (3, 11, NULL);
    INSERT INTO "revlog" (id, card_id, workspace_id) VALUES
      (100, 1, NULL),   -- card names a workspace: it wins
      (101, 2, NULL),   -- card has none, its deck does: the deck's
      (102, 3, NULL),   -- neither names one: stays NULL
      (103, 99, NULL),  -- the card is gone: stays NULL
      (104, 1, 'ws-set'); -- already attributed: untouched
  `)
  return { sqlite, raw: sqlite as unknown as RawSqliteHandle }
}

const workspaceOf = (sqlite: Database.Database, id: number) =>
  (
    sqlite.prepare('SELECT workspace_id FROM "revlog" WHERE id = ?').get(id) as {
      workspace_id: string | null
    }
  ).workspace_id

describe('migration 786, the revlog workspace backfill', () => {
  it('fills a row from its card, then from the card\'s deck, and leaves the unknowable ones NULL', () => {
    const { sqlite, raw } = database()
    try {
      expect(runMigrations(raw, [revlogWorkspaceBackfillMigration]).applied).toEqual([
        { id: 786, name: 'revlog-workspace-backfill' },
      ])
      expect(workspaceOf(sqlite, 100)).toBe('ws-card')
      expect(workspaceOf(sqlite, 101)).toBe('ws-deck')
      expect(workspaceOf(sqlite, 102)).toBeNull()
      expect(workspaceOf(sqlite, 103)).toBeNull()
      expect(workspaceOf(sqlite, 104)).toBe('ws-set')
    } finally {
      sqlite.close()
    }
  })

  it('is a no-op on a second run, and on a database with nothing to backfill', () => {
    const { sqlite, raw } = database()
    try {
      runMigrations(raw, [revlogWorkspaceBackfillMigration])
      expect(runMigrations(raw, [revlogWorkspaceBackfillMigration]).applied).toEqual([])
      expect(workspaceOf(sqlite, 100)).toBe('ws-card')
      expect(workspaceOf(sqlite, 102)).toBeNull()
    } finally {
      sqlite.close()
    }
  })
})
