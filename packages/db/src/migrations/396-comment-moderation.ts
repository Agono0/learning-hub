import type { Migration } from './runner'

/**
 * Comment moderation and reactions (spec 09 COL-026, COL-027).
 *
 * Moderation is additive on `comment_comments`: a hide keeps the row for
 * moderators with who, when and why, and the edit history keeps up to five
 * previous bodies for moderators only. Reports are their own rows, and a
 * reaction is one row per person per comment per emoji, so the unique key makes
 * a double tap impossible and a three-device merge a set union.
 *
 * A fresh database already has these columns from the schema definition, so
 * every step checks before it runs.
 */
export const commentModerationMigration: Migration = {
  id: 396,
  name: 'comment-moderation',
  up(ctx) {
    const columns = ctx.raw.prepare(`PRAGMA table_info("comment_comments")`).all() as Array<{
      name: string
    }>
    const has = (name: string) => columns.some((column) => column.name === name)
    for (const [name, type] of [
      ['hidden_at', 'INTEGER'],
      ['hidden_by', 'TEXT'],
      ['hide_reason', 'TEXT'],
      ['previous_versions_json', 'TEXT'],
    ] as const) {
      if (!has(name)) {
        ctx.raw.exec(`ALTER TABLE comment_comments ADD COLUMN ${name} ${type}`)
      }
    }
    ctx.raw.exec(`
      CREATE TABLE IF NOT EXISTS comment_reports (
        id TEXT PRIMARY KEY NOT NULL,
        comment_id TEXT NOT NULL REFERENCES comment_comments(id) ON DELETE CASCADE,
        reporter_id TEXT NOT NULL,
        reason TEXT NOT NULL,
        created_at INTEGER NOT NULL
      );
      CREATE TABLE IF NOT EXISTS comment_reactions (
        comment_id TEXT NOT NULL REFERENCES comment_comments(id) ON DELETE CASCADE,
        user_id TEXT NOT NULL,
        emoji TEXT NOT NULL,
        created_at INTEGER NOT NULL,
        PRIMARY KEY (comment_id, user_id, emoji)
      );
    `)
    ctx.createIndex('comment_reports_comment_idx', 'comment_reports', ['comment_id'])
    ctx.createIndex('comment_reactions_comment_idx', 'comment_reactions', ['comment_id'])
  },
}
