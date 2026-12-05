import type { Migration } from './runner'

/**
 * 465, a scheduled opening moment on a form (SOP-001, spec 14.50).
 *
 * A form can be published now and accept responses from a stated moment. The
 * moment is stored as an instant (`opens_at`, ISO UTC) plus the zone the owner
 * stated (`opens_at_tz`), because the same promise has to read correctly in
 * every reader's chair (rule 1): "opens Monday 09:00" without a zone is a
 * different promise per reader, and a stored instant alone cannot be shown
 * back to the owner in the zone they chose.
 *
 * Additive and idempotent: two nullable columns, no rewrite, and no change to
 * existing rows. A form with `opens_at` null keeps today's behaviour (it opens
 * on publish), so nothing that already exists changes meaning. Closing rules
 * (`closes_at`, `max_responses`) are untouched and stay independent (rule 4).
 */
export const formOpeningScheduleMigration: Migration = {
  id: 465,
  name: 'form-opening-schedule',
  up(ctx) {
    const columns = ctx.raw.prepare(`PRAGMA table_info("forms")`).all() as Array<{ name: string }>
    const has = (name: string) => columns.some((c) => c.name === name)
    if (!has('opens_at')) ctx.raw.exec(`ALTER TABLE "forms" ADD COLUMN "opens_at" TEXT;`)
    if (!has('opens_at_tz')) ctx.raw.exec(`ALTER TABLE "forms" ADD COLUMN "opens_at_tz" TEXT;`)
  },
}
