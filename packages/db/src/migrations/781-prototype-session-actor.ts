import type { Migration } from './runner'

/**
 * 781, whose prototype session it is (#7089). Number allocated in `docs/migrations/reserved.md`.
 *
 * This is a security fix rather than a tenancy sweep. `prototype_exemplar_sessions` had no owner
 * column at all - id, set id, phase, the two JSON blobs, accuracy and the timestamp - and the route
 * that reads it is declared `scope: 'actor'`. Every signed-in caller could therefore list, export,
 * count and chart every prototype session recorded on the install, including the raw trials of
 * other people's sessions.
 *
 * One nullable `actor_id` plus one index. Nullable for the reason 754 and 766 give: the column has
 * to exist before a writer can name a seat.
 *
 * There is no SQL backfill, and that is a deliberate departure from the rule that existing rows
 * belong to the install owner. The owner's handle is not a row in this database: it is resolved
 * from the environment when a request is authenticated, so a migration cannot name it, and stamping
 * every row with whatever single actor happens to be in `workspace_members` would be a guess on a
 * hosted install with several seats. Instead a row written before this column carries NULL, and the
 * readers treat NULL as the install owner's - which is what those rows are on the single-device
 * install that wrote them. The attribution is made where the owner is knowable, at read time, and it
 * is not an assertion about who recorded each row.
 *
 * Additive and idempotent: `addColumn` and `createIndex` check before they act, so a fresh database
 * (which gets the column from the schema) runs this as a no-op.
 */
export const prototypeSessionActorMigration: Migration = {
  id: 781,
  name: 'prototype-session-actor',
  up(ctx) {
    ctx.addColumn('prototype_exemplar_sessions', 'actor_id', 'TEXT')
    ctx.createIndex('prototype_exemplar_sessions_actor_idx', 'prototype_exemplar_sessions', [
      'actor_id',
      'created_at',
    ])
  },
}
