/**
 * 520, link previews on group messages (spec 21 SOC-1707).
 *
 * One row per message at most: the host, the filtered title and description, the state and, when the
 * link could not be previewed, the reason. Only text that passed the content filter is stored, never
 * the raw page, and the row can be removed on its own without touching the message.
 *
 * Number 520 is the one this lane was given after 518 and 519. Additive and idempotent.
 */
import type { Migration } from './runner'

export const groupLinkPreviewsMigration: Migration = {
  id: 520,
  name: 'group-link-previews',
  up(ctx) {
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "group_link_previews" (
      "message_id" text PRIMARY KEY NOT NULL,
      "guild_id" integer NOT NULL,
      "url" text NOT NULL,
      "host" text,
      "title" text,
      "description" text,
      "state" text NOT NULL,
      "refusal" text,
      "filtered" integer NOT NULL DEFAULT 0,
      "fetched_at" text
    )`)
  },
}
