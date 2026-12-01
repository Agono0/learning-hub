/**
 * 292, note resurfacing (lane A4, spec 05.42 KNW-550 and KNW-551).
 *
 * Two small tables: what was shown and how the person answered, and the standing answer per note.
 * Nothing here changes a note. Device-local, additive and idempotent.
 */
import type { Migration } from './runner'

export const noteResurfaceMigration: Migration = {
  id: 292,
  name: 'note-resurface',
  up(ctx) {
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "resurface_log" (
      "id" INTEGER PRIMARY KEY AUTOINCREMENT,
      "workspace_id" TEXT NOT NULL,
      "page_id" TEXT NOT NULL,
      "day_key" TEXT NOT NULL,
      "shown_at" INTEGER NOT NULL,
      "response" TEXT,
      "responded_at" INTEGER
    );`)
    ctx.raw.exec(`CREATE INDEX IF NOT EXISTS "resurface_log_day_idx"
      ON "resurface_log" ("workspace_id", "day_key");`)
    ctx.raw.exec(`CREATE INDEX IF NOT EXISTS "resurface_log_page_idx"
      ON "resurface_log" ("workspace_id", "page_id", "shown_at");`)
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "resurface_prefs" (
      "id" INTEGER PRIMARY KEY AUTOINCREMENT,
      "workspace_id" TEXT NOT NULL,
      "page_id" TEXT NOT NULL,
      "excluded" INTEGER NOT NULL DEFAULT 0,
      "snoozed_until" INTEGER,
      "updated_at" INTEGER NOT NULL
    );`)
    ctx.raw.exec(`CREATE UNIQUE INDEX IF NOT EXISTS "resurface_prefs_page_idx"
      ON "resurface_prefs" ("workspace_id", "page_id");`)
  },
}
