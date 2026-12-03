import type { Migration } from './runner'

/**
 * Form prefill marks (spec 14.15 FPF-002 rule 3). A submission records, per
 * prefilled field, whether the person changed the value the link filled. Only
 * the marks are stored: the prefilled original is never kept (FPF-002 rule 6).
 *
 * One nullable JSON column on `form_submissions`. Additive and idempotent: a
 * response with no prefill keeps `NULL`, and every existing row reads the same.
 */
export const formPrefillMigration: Migration = {
  id: 544,
  name: 'form-prefill',
  up(ctx) {
    const columns = ctx.raw.prepare(`PRAGMA table_info("form_submissions")`).all() as Array<{
      name: string
    }>
    if (!columns.some((c) => c.name === 'prefill'))
      ctx.raw.exec(`ALTER TABLE "form_submissions" ADD COLUMN "prefill" TEXT;`)
  },
}
