/**
 * 136, visual template builder storage (spec 49, VTB-400, VTB-450, VTB-510).
 *
 * Reserved number: 136 is the first of L11's block (136-141). Additive; no existing table is altered.
 *
 *   template_drafts           one working document per template, soft deleted.
 *   template_releases         immutable saved copies, one row per template and version.
 *   template_installs         one installed copy: the creator's release and the learner's values
 *                             kept apart inside one JSON value (core InstalledTemplate).
 *   template_install_updates  what each applied update did, with its conflicts.
 *
 * All four are device-local (sync.ts SKIP_TABLES) until the install sync design in VTB-450 rule 5
 * is confirmed against sync.ts.
 */
import type { Migration } from './runner'

export const templateBuilderMigration: Migration = {
  id: 136,
  name: 'template-builder',
  up(ctx) {
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "template_drafts" (
      "id" TEXT PRIMARY KEY,
      "title" TEXT NOT NULL,
      "doc_json" TEXT NOT NULL,
      "created_at" INTEGER NOT NULL,
      "updated_at" INTEGER NOT NULL,
      "deleted_at" INTEGER
    );`)
    ctx.createIndex('template_drafts_updated_idx', 'template_drafts', ['deleted_at', 'updated_at'])
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "template_releases" (
      "id" TEXT PRIMARY KEY,
      "template_id" TEXT NOT NULL,
      "version" TEXT NOT NULL,
      "hash" TEXT NOT NULL,
      "doc_json" TEXT NOT NULL,
      "created_at" INTEGER NOT NULL
    );`)
    ctx.createIndex(
      'template_releases_version_idx',
      'template_releases',
      ['template_id', 'version'],
      {
        unique: true,
      },
    )
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "template_installs" (
      "id" TEXT PRIMARY KEY,
      "template_id" TEXT NOT NULL,
      "version" TEXT NOT NULL,
      "install_json" TEXT NOT NULL,
      "installed_at" INTEGER NOT NULL,
      "updated_at" INTEGER NOT NULL
    );`)
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "template_install_updates" (
      "id" INTEGER PRIMARY KEY AUTOINCREMENT,
      "install_id" TEXT NOT NULL,
      "from_version" TEXT NOT NULL,
      "to_version" TEXT NOT NULL,
      "applied_at" INTEGER NOT NULL,
      "conflicts_json" TEXT NOT NULL
    );`)
    ctx.createIndex('template_install_updates_install_idx', 'template_install_updates', [
      'install_id',
      'applied_at',
    ])
  },
}
