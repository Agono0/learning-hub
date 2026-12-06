/**
 * 722, template updates, change log and merge (spec 49.05, VTB-500 to VTB-540).
 *
 * The template builder shipped releases and installs without the fields the update band needs:
 * a release now carries its level, its change note, its tagged entries and the summary generated
 * from the diff, plus the status a creator can set after publishing (withdrawn, yanked) and the
 * rights confirmation that a published copy of someone else's work requires.
 *
 * An install now remembers when it last checked for updates, how the check went and whether the
 * learner asked for small updates to apply themselves. An applied update records its status so a
 * rollback is a state and not a deletion, and a snapshot table holds the copy as it was before the
 * update so a failure restores itself.
 *
 * Additive only: every new column has a default that matches the behaviour before this migration,
 * so an existing install keeps working and reads as "never checked, small updates off, applied".
 */
import type { Migration } from './runner'

export const templateUpdatesMigration: Migration = {
  id: 722,
  name: 'template-updates-change-log-and-merge',
  up(ctx) {
    const columns = (table: string) =>
      ctx.raw.prepare(`PRAGMA table_info("${table}")`).all() as Array<{ name: string }>
    const addColumn = (table: string, name: string, ddl: string) => {
      const existing = columns(table)
      if (existing.some((column) => column.name === name)) return
      ctx.raw.exec(`ALTER TABLE "${table}" ADD COLUMN "${name}" ${ddl}`)
    }

    addColumn('template_releases', 'release_level', `TEXT NOT NULL DEFAULT 'patch'`)
    addColumn('template_releases', 'change_note', `TEXT NOT NULL DEFAULT ''`)
    addColumn('template_releases', 'changes_json', `TEXT NOT NULL DEFAULT '[]'`)
    addColumn('template_releases', 'summary_json', 'TEXT')
    addColumn('template_releases', 'status', `TEXT NOT NULL DEFAULT 'published'`)
    addColumn('template_releases', 'yank_reason', 'TEXT')
    addColumn('template_releases', 'rights_confirmed_at', 'INTEGER')

    addColumn('template_installs', 'last_checked_at', 'INTEGER')
    addColumn('template_installs', 'last_success_at', 'INTEGER')
    addColumn('template_installs', 'check_failure_count', 'INTEGER NOT NULL DEFAULT 0')
    addColumn('template_installs', 'stale_notified_at', 'INTEGER')
    addColumn('template_installs', 'auto_apply_small', 'INTEGER NOT NULL DEFAULT 0')
    addColumn('template_installs', 'pinned_version', 'TEXT')

    addColumn('template_install_updates', 'status', `TEXT NOT NULL DEFAULT 'applied'`)
    addColumn('template_install_updates', 'level', `TEXT NOT NULL DEFAULT 'patch'`)
    addColumn('template_install_updates', 'note', 'TEXT')
    addColumn('template_install_updates', 'rolled_back_at', 'INTEGER')

    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "template_install_snapshots" (
      "id" TEXT PRIMARY KEY,
      "install_id" TEXT NOT NULL,
      "version" TEXT NOT NULL,
      "install_json" TEXT NOT NULL,
      "reason" TEXT NOT NULL,
      "created_at" INTEGER NOT NULL
    );`)
    ctx.createIndex('template_install_snapshots_install_idx', 'template_install_snapshots', [
      'install_id',
      'created_at',
    ])
  },
}
