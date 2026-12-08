/**
 * 776, written quotes before anyone subscribes (QTE-001 to QTE-003, spec 15.65).
 *
 * A quote is its own document and its own row: it takes no number from the invoice sequence, writes
 * no `invoices` row, and starts no subscription when it is accepted. Additive and idempotent.
 */
import type { Migration } from './runner'

export const billingQuotesMigration: Migration = {
  id: 776,
  name: 'billing-quotes',
  up(ctx) {
    ctx.raw.exec(`
      CREATE TABLE IF NOT EXISTS billing_quotes (
        id TEXT PRIMARY KEY,
        workspace_id TEXT NOT NULL,
        number TEXT NOT NULL,
        plan TEXT NOT NULL,
        seats INTEGER NOT NULL,
        period TEXT NOT NULL,
        currency TEXT NOT NULL,
        lines TEXT NOT NULL,
        total_minor INTEGER NOT NULL,
        issued_on TEXT NOT NULL,
        expires_on TEXT NOT NULL,
        accepted_on TEXT,
        issued_by TEXT NOT NULL,
        created_at TEXT NOT NULL
      );
      CREATE UNIQUE INDEX IF NOT EXISTS billing_quotes_number_idx
        ON billing_quotes (workspace_id, number);
      CREATE INDEX IF NOT EXISTS billing_quotes_workspace_idx
        ON billing_quotes (workspace_id, issued_on);
    `)
  },
}
