/**
 * 488, the manifest shape that may carry a publisher's update note (lane 11b, spec 10.112 UPN-001).
 *
 * The note lives inside the manifest JSON, so nothing about the table's shape has to change to hold
 * it; what this migration records is the shape bump, so a reader can tell a manifest written before
 * notes existed from one written after without guessing from its contents. Additive, guarded,
 * idempotent.
 */
import type { Migration } from './runner'

export const manifestUpdateNotesMigration: Migration = {
  id: 488,
  name: 'manifest-update-notes',
  up(ctx) {
    const table = ctx.raw
      .prepare(
        `SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'share_channel_manifests'`,
      )
      .get() as { name?: string } | undefined
    if (!table) return
    const cols = ctx.raw.prepare(`PRAGMA table_info("share_channel_manifests")`).all() as Array<{
      name: string
    }>
    if (!cols.some((column) => column.name === 'manifest_version')) {
      // 1 = written before update notes existed, 2 = may carry them.
      ctx.raw.exec(
        `ALTER TABLE "share_channel_manifests" ADD COLUMN "manifest_version" integer NOT NULL DEFAULT 1`,
      )
    }
  },
}
