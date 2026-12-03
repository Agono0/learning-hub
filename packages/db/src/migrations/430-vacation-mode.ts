/**
 * 430, vacation mode (lane 11b, spec 10.48 VAC-001).
 *
 * One switch pauses every deck until a stated day, through the same per-deck pause (migration 429),
 * so this table records the span and nothing about the scheduler. Additive, device-local, idempotent.
 */
import type { Migration } from './runner'

export const vacationMigration: Migration = {
  id: 430,
  name: 'vacation-mode',
  up(ctx) {
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "vacations" (
      "id" INTEGER PRIMARY KEY AUTOINCREMENT,
      "started_at" INTEGER NOT NULL,
      "return_date" TEXT NOT NULL,
      "ended_at" INTEGER
    );`)
  },
}
