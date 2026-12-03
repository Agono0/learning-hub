/**
 * 608, invoices settled by hand (MKP-001 to MKP-003, spec 15.64).
 *
 * The owner can assert that an invoice was settled outside the provider. Each assertion is a row on
 * `invoices.id`; removing one appends a reversing row, so both events stay. `invoices.paid_at` is not
 * touched: it is the provider's fact, and a hand mark that overwrote it could not later be told apart
 * from a real payment (the reconciliation note in MKP-002 needs both). Additive and idempotent.
 */
import type { Migration } from './runner'

export const invoiceSettlementsMigration: Migration = {
  id: 608,
  name: 'invoice-settlements',
  up(ctx) {
    ctx.raw.exec(`
      CREATE TABLE IF NOT EXISTS invoice_settlements (
        id TEXT PRIMARY KEY,
        workspace_id TEXT NOT NULL,
        invoice_id TEXT NOT NULL,
        kind TEXT NOT NULL,
        method TEXT NOT NULL,
        settled_on TEXT NOT NULL,
        reference_note TEXT,
        actor_id TEXT NOT NULL,
        recorded_at TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS invoice_settlements_invoice_idx
        ON invoice_settlements (workspace_id, invoice_id, recorded_at);
    `)
  },
}
