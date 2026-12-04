import type { Migration } from './runner'

/**
 * 685, the at-rest conversion log (spec 27 ENC-062, section 6 slice S6-AE; number allocated by the
 * integration lead on 04 Dec after 684 returned it unused). One durable row per enable/disable
 * rewrite run, so a conversion that ran is told apart from one that never happened. Additive and
 * idempotent, device-local like the other vault tables.
 */
export const vaultAtRestLogMigration: Migration = {
  id: 685,
  name: 'vault-at-rest-log',
  up(ctx) {
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS vault_at_rest_log (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  kind TEXT NOT NULL,
  started_at TEXT NOT NULL,
  finished_at TEXT,
  total INTEGER NOT NULL DEFAULT 0,
  result TEXT NOT NULL DEFAULT 'running'
);`)
    ctx.raw.exec(
      'CREATE INDEX IF NOT EXISTS vault_at_rest_log_started_idx ON vault_at_rest_log(started_at);',
    )
  },
}
