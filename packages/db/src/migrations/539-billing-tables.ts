import type { Migration } from './runner'

/**
 * The billing tables (unit C5): profiles, invoices, number gaps, quotes, settlements by hand and
 * exemption claims.
 *
 * Generated from `schema.ts` through `schemaTableSql()` and `schemaIndexSql()`, so the statements
 * here are the same ones the runtime path creates on open. Additive and idempotent: every statement
 * is IF NOT EXISTS, and an existing database gets the tables without losing a row.
 */
export const billingTablesMigration: Migration = {
  id: 539,
  name: 'billing-tables',
  up(ctx) {
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS \`billing_exemptions\` (
  \`id\` text PRIMARY KEY NOT NULL,
  \`workspace_id\` text NOT NULL,
  \`kind\` text NOT NULL,
  \`authority_id\` text NOT NULL,
  \`evidence_ref\` text NOT NULL,
  \`state\` text NOT NULL DEFAULT 'pending',
  \`claimed_by\` text NOT NULL,
  \`claimed_on\` text NOT NULL,
  \`decided_on\` text,
  \`decided_via\` text
);`)
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS \`billing_invoices\` (
  \`id\` text PRIMARY KEY NOT NULL,
  \`workspace_id\` text NOT NULL,
  \`number\` text NOT NULL,
  \`prefix\` text NOT NULL,
  \`year\` integer NOT NULL,
  \`sequence\` integer NOT NULL,
  \`kind\` text NOT NULL DEFAULT 'invoice',
  \`status\` text NOT NULL DEFAULT 'issued',
  \`issued_at\` text NOT NULL,
  \`period_start\` text,
  \`period_end\` text,
  \`currency\` text NOT NULL,
  \`currency_exponent\` integer NOT NULL DEFAULT 2,
  \`subtotal_minor\` integer NOT NULL,
  \`tax_rate_percent\` real,
  \`tax_base_minor\` integer,
  \`tax_amount_minor\` integer NOT NULL DEFAULT 0,
  \`tax_assessed\` integer NOT NULL DEFAULT false,
  \`tax_basis_note\` text NOT NULL DEFAULT '',
  \`lines\` text NOT NULL,
  \`voided_at\` text,
  \`void_reason\` text,
  \`dispute\` text
);`)
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS \`billing_number_gaps\` (
  \`id\` text PRIMARY KEY NOT NULL,
  \`workspace_id\` text NOT NULL,
  \`sequence\` integer NOT NULL,
  \`number\` text NOT NULL,
  \`reason\` text NOT NULL,
  \`recorded_on\` text NOT NULL
);`)
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS \`billing_profiles\` (
  \`workspace_id\` text PRIMARY KEY NOT NULL,
  \`currency\` text NOT NULL DEFAULT 'USD',
  \`currency_exponent\` integer NOT NULL DEFAULT 2,
  \`period\` text NOT NULL DEFAULT 'monthly',
  \`plan_amount_minor\` integer NOT NULL DEFAULT 0,
  \`payment\` text,
  \`provider_supports_pause\` integer NOT NULL DEFAULT false,
  \`provider_max_pause_days\` integer,
  \`paused_until\` text,
  \`last_currency_change_on\` text,
  \`retention_years\` integer NOT NULL DEFAULT 0,
  \`retention_source_note\` text NOT NULL DEFAULT '',
  \`updated_at\` text NOT NULL
);`)
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS \`billing_quotes\` (
  \`id\` text PRIMARY KEY NOT NULL,
  \`workspace_id\` text NOT NULL,
  \`number\` text NOT NULL,
  \`plan\` text NOT NULL,
  \`seats\` integer NOT NULL,
  \`period\` text NOT NULL,
  \`currency\` text NOT NULL,
  \`currency_exponent\` integer NOT NULL DEFAULT 2,
  \`lines\` text NOT NULL,
  \`total_minor\` integer NOT NULL,
  \`priced_on\` text NOT NULL,
  \`issued_on\` text NOT NULL,
  \`expires_on\` text NOT NULL,
  \`state\` text NOT NULL DEFAULT 'open',
  \`accepted_on\` text,
  \`issued_by\` text NOT NULL
);`)
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS \`billing_settlements\` (
  \`id\` text PRIMARY KEY NOT NULL,
  \`workspace_id\` text NOT NULL,
  \`invoice_id\` text NOT NULL,
  \`kind\` text NOT NULL,
  \`method\` text NOT NULL,
  \`settled_on\` text NOT NULL,
  \`reference_note\` text,
  \`actor_id\` text NOT NULL,
  \`recorded_at\` text NOT NULL
);`)
    ctx.raw.exec(
      `CREATE INDEX IF NOT EXISTS \`billing_exemptions_ws_idx\` ON \`billing_exemptions\` (\`workspace_id\`, \`claimed_on\`);`,
    )
    ctx.raw.exec(
      `CREATE UNIQUE INDEX IF NOT EXISTS \`billing_invoices_number_uq\` ON \`billing_invoices\` (\`workspace_id\`, \`number\`);`,
    )
    ctx.raw.exec(
      `CREATE INDEX IF NOT EXISTS \`billing_invoices_ws_idx\` ON \`billing_invoices\` (\`workspace_id\`, \`issued_at\`);`,
    )
    ctx.raw.exec(
      `CREATE UNIQUE INDEX IF NOT EXISTS \`billing_number_gaps_uq\` ON \`billing_number_gaps\` (\`workspace_id\`, \`sequence\`);`,
    )
    ctx.raw.exec(
      `CREATE UNIQUE INDEX IF NOT EXISTS \`billing_quotes_number_uq\` ON \`billing_quotes\` (\`workspace_id\`, \`number\`);`,
    )
    ctx.raw.exec(
      `CREATE INDEX IF NOT EXISTS \`billing_quotes_ws_idx\` ON \`billing_quotes\` (\`workspace_id\`, \`issued_on\`);`,
    )
    ctx.raw.exec(
      `CREATE INDEX IF NOT EXISTS \`billing_settlements_invoice_idx\` ON \`billing_settlements\` (\`workspace_id\`, \`invoice_id\`);`,
    )
    ctx.raw.exec(
      `CREATE INDEX IF NOT EXISTS \`billing_settlements_ws_idx\` ON \`billing_settlements\` (\`workspace_id\`, \`recorded_at\`);;`,
    )
  },
}
