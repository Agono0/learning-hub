import type { Migration } from './runner'

/**
 * 494, attempts on a time-limited form (TMF-001, spec 14.127).
 *
 * A timed form's clock is server state: the start is recorded when the first
 * answer arrives, so a refresh, a second tab or a closed page buys no time.
 * One row per attempt carries the token hash (never the token), the form, the
 * minutes granted at start, any extension, and when it was submitted.
 *
 * `forms.time_limit_minutes` is the owner's stated window; the attempt copies
 * it at start, so changing the limit on a live form never moves the finish
 * line of an attempt already running (TMF-002 rule 2).
 *
 * `form_submissions` gains the three facts the inbox needs to tell an expired
 * response from a deliberate one: when the attempt started, whether the person
 * or the clock sent it, and how much extra time was granted.
 *
 * Additive and idempotent: three nullable columns and one new table. An
 * untimed form keeps every existing behaviour.
 */
export const formAttemptsMigration: Migration = {
  id: 494,
  name: 'form-attempts',
  up(ctx) {
    const formColumns = ctx.raw.prepare(`PRAGMA table_info("forms")`).all() as Array<{
      name: string
    }>
    if (!formColumns.some((c) => c.name === 'time_limit_minutes'))
      ctx.raw.exec(`ALTER TABLE "forms" ADD COLUMN "time_limit_minutes" INTEGER;`)

    const submissionColumns = ctx.raw
      .prepare(`PRAGMA table_info("form_submissions")`)
      .all() as Array<{ name: string }>
    const has = (name: string) => submissionColumns.some((c) => c.name === name)
    if (!has('started_at'))
      ctx.raw.exec(`ALTER TABLE "form_submissions" ADD COLUMN "started_at" TEXT;`)
    if (!has('submitted_by'))
      ctx.raw.exec(`ALTER TABLE "form_submissions" ADD COLUMN "submitted_by" TEXT;`)
    if (!has('extension_minutes'))
      ctx.raw.exec(`ALTER TABLE "form_submissions" ADD COLUMN "extension_minutes" INTEGER;`)

    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "form_attempts" (
      "token_hash" TEXT PRIMARY KEY,
      "form_id" TEXT NOT NULL REFERENCES "forms" ("id"),
      "started_at" TEXT NOT NULL,
      "minutes" INTEGER NOT NULL,
      "extension_minutes" INTEGER NOT NULL DEFAULT 0,
      "submitted_at" TEXT
    );`)
    ctx.createIndex('form_attempts_form_idx', 'form_attempts', ['form_id', 'started_at'])
  },
}
