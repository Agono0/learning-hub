import type { Migration } from './runner'

/**
 * The billing screen's invoices (spec 15, BIL-001, BIL-003, IVL-001, YBS-001).
 *
 * Rows only: this tree has no payment provider, so an invoice here is a record of a charge, never a
 * charge made from the product. Amounts are stored in the currency's minor units with the currency
 * named on the row (BIL-003 rule 2), never as a float. `kind` carries the corrections family's three
 * shapes so a credit note and a voided invoice stay visible in a total instead of being folded in
 * silently (YBS-001 rule 3). Additive and idempotent.
 */
export const invoicesMigration: Migration = {
  id: 555,
  name: 'invoices',
  up(ctx) {
    ctx.raw.exec(`
      CREATE TABLE IF NOT EXISTS invoices (
        id TEXT PRIMARY KEY,
        workspace_id TEXT NOT NULL,
        number TEXT NOT NULL,
        kind TEXT NOT NULL DEFAULT 'invoice',
        period_start TEXT NOT NULL,
        period_end TEXT NOT NULL,
        currency TEXT NOT NULL,
        net_minor INTEGER NOT NULL DEFAULT 0,
        tax_minor INTEGER NOT NULL DEFAULT 0,
        total_minor INTEGER NOT NULL DEFAULT 0,
        status TEXT NOT NULL DEFAULT 'open',
        issued_at TEXT NOT NULL,
        due_at TEXT,
        paid_at TEXT,
        buyer_reference TEXT,
        dispute_open INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL
      );
      CREATE UNIQUE INDEX IF NOT EXISTS invoices_number_idx ON invoices (workspace_id, number);
      CREATE INDEX IF NOT EXISTS invoices_workspace_idx ON invoices (workspace_id, issued_at);
      CREATE TABLE IF NOT EXISTS invoice_lines (
        invoice_id TEXT NOT NULL,
        position INTEGER NOT NULL,
        description TEXT NOT NULL,
        quantity INTEGER NOT NULL DEFAULT 1,
        unit_minor INTEGER NOT NULL DEFAULT 0,
        amount_minor INTEGER NOT NULL DEFAULT 0,
        PRIMARY KEY (invoice_id, position)
      );
    `)
  },
}
