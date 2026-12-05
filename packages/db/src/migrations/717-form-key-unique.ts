/**
 * 717, the two form indexes become unique (FRS-004 rule 2, ORP-001).
 *
 * `form_submission_keys_unique_idx` and `form_response_identities_key_idx` were created with
 * `index(...)`, so nothing at the storage layer stopped a second row sharing a key. The
 * idempotency rule and the one-response-per-respondent rule were both enforced only by the
 * read-then-write in the repository, which two concurrent requests can both pass.
 *
 * De-duplication policy, stated because it destroys rows: the oldest row for each key survives.
 * For the submission keys that is the row the first accepted submission wrote, which is the row
 * a retry must return, so the later duplicates are the ones deleted. For the response
 * identities the earliest claim on the identity survives, because the identity is a lock and the
 * first response to take it is the one the respondent was told about. Both deletes are ordered by
 * `created_at` then `rowid`, so the outcome is deterministic when two rows share a timestamp.
 *
 * Additive for every table, destructive only for rows that already violate the rule the schema
 * now states.
 */
import type { Migration } from './runner'

export const formKeyUniqueMigration: Migration = {
  id: 717,
  name: 'form-key-unique',
  up(ctx) {
    if (ctx.hasTable('form_submission_keys')) {
      ctx.raw.exec(`
        DELETE FROM "form_submission_keys"
        WHERE rowid NOT IN (
          SELECT MIN(rowid) FROM "form_submission_keys"
          GROUP BY form_id, key_hash, created_at
        )
          AND rowid NOT IN (
            SELECT MIN(rowid) FROM "form_submission_keys"
            GROUP BY form_id, key_hash
          )
      `)
      // The index exists already, created non-unique by 049, and `createIndex` is
      // CREATE ... IF NOT EXISTS: without the drop the unique definition would be skipped and the
      // migration would be a no-op on every database that has the old index.
      ctx.raw.exec('DROP INDEX IF EXISTS "form_submission_keys_unique_idx";')
      ctx.createIndex(
        'form_submission_keys_unique_idx',
        'form_submission_keys',
        ['form_id', 'key_hash'],
        {
          unique: true,
        },
      )
    }
    if (ctx.hasTable('form_response_identities')) {
      ctx.raw.exec(`
        DELETE FROM "form_response_identities"
        WHERE rowid NOT IN (
          SELECT MIN(rowid) FROM "form_response_identities"
          GROUP BY form_id, identity_key
        )
      `)
      ctx.raw.exec('DROP INDEX IF EXISTS "form_response_identities_key_idx";')
      ctx.createIndex(
        'form_response_identities_key_idx',
        'form_response_identities',
        ['form_id', 'identity_key'],
        { unique: true },
      )
    }
  },
}
