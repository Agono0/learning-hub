import type { Migration } from './runner'

/**
 * 204, page status and review workflow (lane 7, spec 04 file 35, PGS-460 to PGS-464; the spec
 * entries say "new migration, number assigned at implementation" and the lead assigned 199 to 210).
 *
 * Five small tables, all workspace-scoped and device-local like the page tables:
 * - `workspace_statuses`: the workspace's status values, 8 at most. The keys are fixed, the label and
 *   color are the workspace's.
 * - `page_status`: one row per page that has a status other than none. A page with no row has none,
 *   so a new page needs no write (PGS-460 rule 5).
 * - `page_approval_requests` and `review_votes`: a review request and one row per named reviewer. A reviewer
 *   starts as `pending`. `page_updated_at` is the page's edit time at the request, which is how an
 *   edit after the request flags earlier approvals (PGS-461 rule 6).
 * - `page_freshness`: the review interval, the last reviewed day and who, and the verification.
 *
 * The spec's `pages.status_key` and the freshness columns live in their own tables here so the
 * shared pages table keeps its shape. Additive and idempotent.
 */
export const pageWorkflowMigration: Migration = {
  id: 204,
  name: 'page-workflow',
  up(ctx) {
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "workspace_statuses" (
      "workspace_id" TEXT NOT NULL,
      "key" TEXT NOT NULL,
      "label" TEXT NOT NULL,
      "color" TEXT NOT NULL,
      "position" INTEGER NOT NULL,
      PRIMARY KEY ("workspace_id", "key")
    );`)
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "page_status" (
      "page_id" TEXT PRIMARY KEY,
      "workspace_id" TEXT NOT NULL,
      "status_key" TEXT NOT NULL,
      "changed_by" TEXT NOT NULL,
      "changed_at" INTEGER NOT NULL
    );`)
    ctx.raw.exec(
      `CREATE INDEX IF NOT EXISTS "page_status_ws_idx" ON "page_status" ("workspace_id", "status_key");`,
    )
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "page_approval_requests" (
      "id" TEXT PRIMARY KEY,
      "workspace_id" TEXT NOT NULL,
      "page_id" TEXT NOT NULL,
      "requested_by" TEXT NOT NULL,
      "due_date" TEXT,
      "note" TEXT,
      "state" TEXT NOT NULL,
      "page_updated_at" INTEGER NOT NULL,
      "requested_at" INTEGER NOT NULL,
      "closed_at" INTEGER,
      "overdue_notified_at" INTEGER
    );`)
    ctx.raw.exec(
      `CREATE INDEX IF NOT EXISTS "page_approval_requests_page_idx" ON "page_approval_requests" ("page_id", "state");`,
    )
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "review_votes" (
      "review_id" TEXT NOT NULL,
      "user_id" TEXT NOT NULL,
      "vote" TEXT NOT NULL,
      "comment" TEXT,
      "voted_at" INTEGER,
      "snoozed_until" INTEGER,
      PRIMARY KEY ("review_id", "user_id")
    );`)
    ctx.raw.exec(
      `CREATE INDEX IF NOT EXISTS "review_votes_user_idx" ON "review_votes" ("user_id");`,
    )
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "page_freshness" (
      "page_id" TEXT PRIMARY KEY,
      "workspace_id" TEXT NOT NULL,
      "interval_days" INTEGER,
      "last_reviewed_at" INTEGER,
      "last_reviewed_by" TEXT,
      "verified_by" TEXT,
      "verified_at" INTEGER,
      "verified_until" INTEGER
    );`)
  },
}
