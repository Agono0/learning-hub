/**
 * 618, tax exemption claims (TXE-001, spec 15.45).
 *
 * One row per claim the owner files: the exemption kind, the issuing authority's identifier and the
 * evidence reference, starting `pending`. A claim is verified or rejected once; the row keeps the
 * outcome and the day it applies from (`verified_at`), never the reasoning behind it (rule 2). A
 * verified claim applies to invoices issued after `verified_at`, never to earlier ones (rule 4).
 * Additive and idempotent.
 */
import type { Migration } from './runner'

export const taxExemptionClaimsMigration: Migration = {
  id: 618,
  name: 'tax-exemption-claims',
  up(ctx) {
    ctx.raw.exec(`
      CREATE TABLE IF NOT EXISTS tax_exemption_claims (
        id TEXT PRIMARY KEY,
        workspace_id TEXT NOT NULL,
        kind TEXT NOT NULL,
        authority_id TEXT NOT NULL,
        evidence_ref TEXT NOT NULL,
        state TEXT NOT NULL DEFAULT 'pending',
        verified_at TEXT,
        created_at TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS tax_exemption_claims_workspace_idx
        ON tax_exemption_claims (workspace_id, created_at);
    `)
  },
}
