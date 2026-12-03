/**
 * 519, an event's result (spec 21 SOC-1406).
 *
 * One row per event, written once when the event ends: the group total, the goal, whether it was met,
 * how many members joined, and the milestone and bonus that applied. There is no per-member column and
 * no member table: the result cannot rank people because there is nowhere to put them.
 *
 * Additive and idempotent.
 */
import type { Migration } from './runner'

export const eventResultsMigration: Migration = {
  id: 562,
  name: 'event-results',
  up(ctx) {
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "event_results" (
      "event_id" text PRIMARY KEY NOT NULL,
      "total" integer NOT NULL,
      "goal" integer NOT NULL,
      "met" integer NOT NULL,
      "members_joined" integer NOT NULL,
      "milestone_level" integer,
      "bonus_percent" integer NOT NULL,
      "computed_at" text NOT NULL
    )`)
  },
}
