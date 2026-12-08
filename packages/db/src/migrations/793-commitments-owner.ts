import type { Migration } from './runner'

/**
 * 793, a commitment says whose it is (#7839). Number allocated in `docs/migrations/reserved.md`.
 *
 * `commitments` was id, title, metric, threshold, stakes, status, started, ends - nothing that names a
 * person or a workspace, and no index on one. So the two writes by id could not be scoped even in
 * principle: `PATCH /api/commitments?id=N` and `DELETE /api/commitments?id=N` load the row by id and
 * act on it, and `content.edit`/`content.delete` say the caller may edit and delete, never that this
 * commitment is theirs. `POST /api/commitments/adjudicate` is the same fact from the other side: one
 * set on the install, so one adjudication.
 *
 * One nullable column and one index. Nullable for the reason 754, 766 and 779 give: the column has to
 * exist before a writer can name a person.
 *
 * Backfill, and it recovers rather than guesses: `owner_identity.actor_id` is the install's single
 * owner where that table holds exactly one row - a single-owner install, where every pre-existing
 * commitment was that person's. On an install with several identities nothing on a commitment row
 * says whose it is, so it stays NULL. A NULL owner is not a wildcard: the writes treat it as the
 * install's own row and only a caller with no workspace seat may touch it, which is the rule 779 gave
 * a capture's owner and the reason an old commitment stays editable on the install that wrote it and
 * is never handed to a member.
 *
 * Additive and idempotent: `addColumn` and `createIndex` check before they act, and the backfill only
 * touches rows whose owner is still NULL.
 */
const MIGRATION = 'commitments-owner'

export const commitmentsOwnerMigration: Migration = {
  id: 793,
  name: MIGRATION,
  up(ctx) {
    ctx.addColumn('commitments', 'owner_id', 'TEXT')
    ctx.createIndex('commitments_owner_idx', 'commitments', ['owner_id'])
    if (!ctx.hasTable('owner_identity') || !ctx.hasTable('commitments')) return
    const identities = ctx.raw.prepare('SELECT actor_id FROM "owner_identity"').all() as {
      actor_id: string
    }[]
    if (identities.length !== 1) return
    const owner = identities[0]!.actor_id
    ctx.raw
      .prepare('UPDATE "commitments" SET "owner_id" = ? WHERE "owner_id" IS NULL')
      .run(owner)
  },
}
