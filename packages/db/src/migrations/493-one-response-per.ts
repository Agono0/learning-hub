/**
 * 493, one response per respondent (lane 7, spec 14.118 ORP-001).
 *
 * A form-level setting and the table that remembers who already answered. The
 * table stores a hash of the normalized identity, never the address, and no
 * device facts: the respondent-metadata stance refuses them. Additive and
 * idempotent; existing responses are untouched, and turning the limit on
 * simply counts what is already there from the next submit on.
 */
import type { Migration } from './runner'

export const oneResponsePerMigration: Migration = {
  id: 493,
  name: 'one-response-per',
  up(ctx) {
    ctx.addColumn('forms', 'one_response_per', "TEXT NOT NULL DEFAULT 'off'")
    // The table itself comes from schema.ts on a fresh database; an existing
    // database gets it from the baseline DDL path, so only the index is added
    // here when the table is already present.
    if (ctx.hasTable('form_response_identities'))
      ctx.createIndex('form_response_identities_key_idx', 'form_response_identities', [
        'form_id',
        'identity_key',
      ])
  },
}
