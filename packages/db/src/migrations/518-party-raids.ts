/**
 * 518, party raids (spec 21 SOC-1404).
 *
 * A raid is the existing raid state the app already models, stored as validated JSON with the event it
 * belongs to, the group target it aims at and the moment it ends. Number 518 is the one this lane was given (511 to 514 belong to #1072, 515 to #1400, 516 and 517 to
 * batch/rel-diagnostics-privacy); 519 is the event result.
 *
 * Additive and idempotent: nothing here alters an existing table.
 */
import type { Migration } from './runner'

export const partyRaidsMigration: Migration = {
  id: 518,
  name: 'party-raids',
  up(ctx) {
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "party_raids" (
      "id" text PRIMARY KEY NOT NULL,
      "event_id" text,
      "state_json" text NOT NULL,
      "target" integer NOT NULL,
      "ends_at" text,
      "created_at" text NOT NULL,
      "updated_at" text NOT NULL
    )`)
    ctx.raw.exec(`CREATE INDEX IF NOT EXISTS "party_raids_event_idx" ON "party_raids" ("event_id")`)
  },
}
