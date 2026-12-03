import type { Migration } from './runner'

/**
 * Review and approval workflow (spec 09 COL-038): a rule per page naming how many
 * approvals it needs and who may approve, plus the decisions themselves, each
 * bound to the page version it was made on. Additive and idempotent; an edit
 * after approval simply leaves the stored hash behind the page's current one.
 */
export const reviewApprovalsMigration: Migration = {
  id: 527,
  name: 'review-approvals',
  up(ctx) {
    ctx.raw.exec(`
      CREATE TABLE IF NOT EXISTS review_rules (
        id TEXT PRIMARY KEY NOT NULL,
        page_id TEXT NOT NULL REFERENCES workspace_pages(id),
        required_approvals INTEGER NOT NULL,
        reviewer_ids TEXT NOT NULL,
        self_approval INTEGER NOT NULL DEFAULT 0,
        created_by TEXT NOT NULL,
        created_at INTEGER NOT NULL
      );
    `)
    ctx.createIndex('review_rules_page_idx', 'review_rules', ['page_id'])
    ctx.raw.exec(`
      CREATE TABLE IF NOT EXISTS review_approvals (
        id TEXT PRIMARY KEY NOT NULL,
        rule_id TEXT NOT NULL REFERENCES review_rules(id),
        page_id TEXT NOT NULL REFERENCES workspace_pages(id),
        version_hash TEXT NOT NULL,
        reviewer_id TEXT NOT NULL,
        decision TEXT NOT NULL,
        comment TEXT,
        created_at INTEGER NOT NULL
      );
    `)
    ctx.createIndex('review_approvals_page_idx', 'review_approvals', ['page_id', 'version_hash'])
    ctx.createIndex('review_approvals_rule_idx', 'review_approvals', ['rule_id', 'reviewer_id'])
  },
}
