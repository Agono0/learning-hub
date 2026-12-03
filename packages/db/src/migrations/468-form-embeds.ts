/**
 * 468, who may frame a published form (lane 7, spec 14.10 EMB-001).
 *
 * One row per form that may be embedded: the mode ('restricted' or 'anyone')
 * and the allow-list of origins. A form with no row keeps the app's default:
 * nobody may frame it. Additive and idempotent.
 */
import type { Migration } from './runner'

export const formEmbedsMigration: Migration = {
  id: 468,
  name: 'form-embeds',
  up(ctx) {
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "form_embeds" (
      "form_id" TEXT PRIMARY KEY REFERENCES "forms" ("id"),
      "mode" TEXT NOT NULL DEFAULT 'restricted',
      "allowed_origins" TEXT NOT NULL DEFAULT '[]',
      "created_at" TEXT NOT NULL,
      "updated_at" TEXT NOT NULL
    );`)
  },
}
