import type { Migration } from './runner'

/**
 * When the person was last told that mail was held (spec 17.04 EML-004 rule 4, CAP-21).
 *
 * One nullable column on `capture_mail_addresses`. The receiver writes it when
 * `allowListNotice` answers yes, so the once-a-day rule survives a restart and two held messages in
 * an hour stay one notice. Null means the person was never told.
 *
 * Number 631, assigned to section 3 slice S18. Additive and idempotent: a database created from
 * `schema.ts` already has the column, and an existing one gets it here.
 */
export const captureMailNotifiedMigration: Migration = {
  id: 631,
  name: 'capture-mail-notified',
  up(ctx) {
    ctx.addColumn('capture_mail_addresses', 'last_notified_at', 'TEXT')
  },
}
