import type { Migration } from './runner'

/**
 * 729 (provisional), one guild per person kept by the database instead of by every insert path.
 *
 * `guild_members.alias` carried a plain index, so "a person is in one guild" was kept only by the
 * nine call sites that look before they insert. Two of them forgot (`joinGuildByCode` and
 * `decideGuildJoinRequest`; #3916 moved those rows instead), and any future one can forget again. A
 * unique index makes a second row impossible.
 *
 * The order matters, and it is the order the issue asks for:
 *
 * 1. Merge duplicates first, or the index cannot be created. The kept row is the newest one (the
 *    highest id), which is the row `getMyGuildMembership` returns after #3916, so a reader keeps
 *    seeing the guild they saw before. The dropped rows' `xp_contributed` is added to the kept row
 *    so per-member attribution survives; `guilds.total_xp` is already pooled and is not touched.
 * 2. A guild whose only leader was a dropped duplicate would be left leaderless. Its oldest
 *    remaining member is promoted, so the merge cannot take a guild's leader away.
 * 3. Then the unique index, and the old plain index is dropped because the unique one replaces it.
 *
 * Exact `alias`, not `lower(alias)`: every repo compares with `eq(guildMembers.alias, alias)`, so
 * two aliases that differ only in case are two different people everywhere else in the code. A
 * case-insensitive index would refuse an insert that works today, for a rule nothing else holds.
 *
 * Idempotent: once every alias is unique the merge touches nothing, and both index statements are
 * IF NOT EXISTS / IF EXISTS. A database with no `guild_members` table is left alone.
 */
export const guildMembersUniqueAliasMigration: Migration = {
  id: 729,
  name: 'guild-members-unique-alias',
  up(ctx) {
    if (!ctx.hasTable('guild_members')) return
    // The duplicates are read into a temp table first: an UPDATE whose subquery reads the table it
    // is writing gives no defined answer about which rows it sees.
    ctx.raw.exec(`
      CREATE TEMP TABLE IF NOT EXISTS "_guild_member_dupes" AS
        SELECT "alias" AS alias, MAX("id") AS keep_id, SUM("xp_contributed") AS total_xp
          FROM "guild_members" GROUP BY "alias" HAVING COUNT(*) > 1;
      UPDATE "guild_members"
         SET "xp_contributed" = (
               SELECT d."total_xp" FROM "_guild_member_dupes" d WHERE d."keep_id" = "guild_members"."id"
             )
       WHERE "id" IN (SELECT "keep_id" FROM "_guild_member_dupes");
      DELETE FROM "guild_members"
       WHERE "alias" IN (SELECT "alias" FROM "_guild_member_dupes")
         AND "id" NOT IN (SELECT "keep_id" FROM "_guild_member_dupes");
      DROP TABLE IF EXISTS "_guild_member_dupes";
    `)
    if (ctx.hasTable('guilds')) {
      ctx.raw.exec(`
        UPDATE "guild_members" SET "role" = 'leader'
         WHERE "id" IN (
           SELECT MIN(m."id") FROM "guild_members" m
            WHERE m."guild_id" IN (
              SELECT g."id" FROM "guilds" g
               WHERE NOT EXISTS (
                 SELECT 1 FROM "guild_members" l
                  WHERE l."guild_id" = g."id" AND l."role" = 'leader'
               )
            )
            GROUP BY m."guild_id"
         );
      `)
    }
    ctx.raw.exec('DROP INDEX IF EXISTS "guild_members_alias_idx";')
    ctx.raw.exec(
      'CREATE UNIQUE INDEX IF NOT EXISTS "guild_members_alias_unique" ON "guild_members" ("alias");',
    )
  },
}
