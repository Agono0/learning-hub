import type { Migration } from './runner'

/**
 * 789, whose mail an address files for (#7725). Number allocated in `docs/migrations/reserved.md`.
 *
 * `capture_mail_addresses` is what decides whose inbox an inbound message lands in, and it carried
 * no column that names a person: `local_part`, `label`, `destination_id`, `tags`, timestamps. So the
 * receiver had no principal to stamp on the capture it makes - a webhook has no session - and the
 * capture landed with a NULL owner, which the readers treat as the install owner's. On a workspace
 * where the address was handed to a member, that filed their mail into the owner's inbox.
 *
 * One nullable `owner_id`, no backfill: an address created before this column stays NULL and is read
 * as the install owner's, the rule 779 used for the capture tables. The receiver stamps the address's
 * owner on the capture, and the release-from-hold path stamps the same value rather than the
 * releasing principal, so the same message released and received live end up owned by the same
 * person. When the address row is gone, or still carries NULL, the release falls back to the
 * releasing principal: a capture with no owner would be invisible to the person who released it, and
 * the fallback is the one identity that path does have.
 *
 * Additive and idempotent: `addColumn` checks before it acts, so a fresh database that gets the
 * column from the schema runs this as a no-op.
 */
export const captureMailAddressOwnerMigration: Migration = {
  id: 789,
  name: 'capture-mail-address-owner',
  up(ctx) {
    ctx.addColumn('capture_mail_addresses', 'owner_id', 'TEXT')
  },
}
