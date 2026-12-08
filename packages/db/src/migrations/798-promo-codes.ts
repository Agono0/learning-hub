import type { Migration, MigrationContext } from './runner'

/**
 * Promo codes and their redemptions (#8094's sibling slice; spec 15.67, PCM-001 to PCM-003).
 * Number 798, allocated by main in `docs/migrations/reserved.md`.
 *
 * Both tables in one migration, because a code and its redemptions are one schema change: splitting
 * them leaves a state where a code exists and cannot be redeemed, which a lane would then have to
 * test and a reader would have to reason about.
 *
 * The columns are the terms `missingIssueTerms` in `packages/core/src/billing/promo-code.ts` names -
 * offer, eligible plans, per-customer limit, expiry, named issuer - plus the total limit and the
 * revocation pair the module also reads. Redemptions are rows rather than an audit fact because
 * `canEditCode` decides what a user may do from them, and a rule that reads the audit log breaks
 * when the log is pruned, exported or paged.
 *
 * Two keys carry the rules: `promo_redemptions_code_customer_idx` answers `validatePromo`'s
 * per-customer comparison, and a redemption stores the day a free-period offer runs out
 * (`free_until`) rather than a period count, because a duration recomputed at read time drifts when
 * the plan underneath changes.
 *
 * Additive and idempotent: both CREATEs are guarded, so a database that already has them (a fresh
 * one is created by `ensureSchemaTables` before this registry) is untouched and a second run cannot
 * fail.
 *
 * Not knowable from the repository: nothing. No row is read or written here.
 */
export const promoCodesMigration: Migration = {
  id: 798,
  name: 'promo-codes',
  up(ctx: MigrationContext) {
    if (!ctx.hasTable('promo_codes')) {
      ctx.raw.exec(`CREATE TABLE "promo_codes" (
        "id" text PRIMARY KEY NOT NULL,
        "workspace_id" text NOT NULL,
        "code" text NOT NULL,
        "offer_kind" text NOT NULL,
        "offer_percent" integer,
        "offer_amount_minor" integer,
        "offer_periods" integer,
        "eligible_plans" text NOT NULL,
        "per_customer_limit" integer NOT NULL,
        "total_limit" integer,
        "expires_at" text NOT NULL,
        "issued_by" text NOT NULL,
        "revoked_at" text,
        "revoked_reason" text,
        "created_at" text NOT NULL
      );`)
      ctx.createIndex('promo_codes_workspace_code_idx', 'promo_codes', ['workspace_id', 'code'], {
        unique: true,
      })
    }
    if (!ctx.hasTable('promo_redemptions')) {
      ctx.raw.exec(`CREATE TABLE "promo_redemptions" (
        "id" text PRIMARY KEY NOT NULL,
        "workspace_id" text NOT NULL,
        "code_id" text NOT NULL,
        "code" text NOT NULL,
        "customer_id" text NOT NULL,
        "plan_id" text NOT NULL,
        "period_index" integer NOT NULL DEFAULT 0,
        "gross_minor" integer NOT NULL,
        "discount_minor" integer NOT NULL,
        "net_minor" integer NOT NULL,
        "free_until" text,
        "redeemed_at" text NOT NULL
      );`)
      ctx.createIndex('promo_redemptions_code_customer_idx', 'promo_redemptions', [
        'code_id',
        'customer_id',
      ])
      ctx.createIndex('promo_redemptions_workspace_idx', 'promo_redemptions', [
        'workspace_id',
        'redeemed_at',
      ])
    }
  },
}
