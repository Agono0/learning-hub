/**
 * 450, the undo journal for find and replace across cards (lane 11b, spec 10.99 FNR-001.4).
 *
 * A replacement runs in one transaction and writes one journal row that holds, per card, the field it
 * touched and the text it had before. Undo replays that row, so a hundred-card replacement is one
 * reversible step and no card content has to be guessed back. The row also carries the change-log line
 * (field, count, the two lengths, never the strings). Additive, device-local, idempotent.
 */
import type { Migration } from './runner'

export const cardReplaceUndoMigration: Migration = {
  id: 450,
  name: 'card-replace-undo',
  up(ctx) {
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "card_replace_undos" (
      "id" integer PRIMARY KEY AUTOINCREMENT,
      "field" text NOT NULL,
      "count" integer NOT NULL,
      "log_line" text NOT NULL,
      "payload" text NOT NULL,
      "created_at" text NOT NULL,
      "undone_at" text
    )`)
  },
}
