import type { Migration } from './runner'

/**
 * A merge report keeps a code beside its message (#6445 class 2).
 *
 * `error` holds whatever the caught error said: a SQLite message, a validation sentence from this
 * package, a driver's text. That is a diagnostic, and the sync card painted it into the person's
 * sentence, so an Arabic reader was shown English. A code is something a translated sentence can be
 * built from; the message stays for support.
 *
 * Rows written before this column read `NULL`, fall back to a generic sentence, and keep their text:
 * a fallback that discarded it would lose the only evidence anyone has for a past failure.
 */
export const mergeReportErrorCodeMigration: Migration = {
  id: 758,
  name: 'merge-report-error-code',
  up(ctx) {
    if (!ctx.hasTable('sync_merge_reports')) return
    if (ctx.hasColumn('sync_merge_reports', 'error_code')) return
    ctx.raw.exec(`ALTER TABLE "sync_merge_reports" ADD COLUMN "error_code" TEXT;`)
  },
}
