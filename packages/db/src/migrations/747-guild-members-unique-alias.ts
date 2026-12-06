import type { Migration } from './runner'

/**
 * 747 (renumbered from 729, which main took while this was open), one guild per person kept by the
 * database instead of by every insert path.
 *
 * `guild_members.alias` carried a plain index, so "a person is in one guild" was kept only by the
 * nine call sites that look before they insert. Two of them forgot (`joinGuildByCode` and
 * `decideGuildJoinRequest`; #3916 moved those rows instead), and any future one can forget again. A
 * unique index makes a second row impossible.
 *
 * What it does when the data is already wrong: it stops. If two rows share an alias, `up()` throws
 * and names every such alias with the row ids that carry it. It does not delete a row, it does not
 * sum one row's `xp_contributed` into another, and it does not rename anybody's handle, because
 * every one of those is a choice about a real person's membership that only a human can make. The
 * migration runs again, unchanged, once that decision has been made by hand.
 *
 * Exact `alias`, not `lower(alias)`: every repo compares with `eq(guildMembers.alias, alias)`, so
 * two aliases that differ only in case are two different people everywhere else in the code. A
 * case-insensitive index would refuse an insert that works today, for a rule nothing else holds.
 *
 * Idempotent: with no duplicates the check finds nothing, and both index statements are
 * IF NOT EXISTS / IF EXISTS. A database with no `guild_members` table is left alone.
 */
export const guildMembersUniqueAliasMigration: Migration = {
  id: 747,
  name: 'guild-members-unique-alias',
  up(ctx) {
    if (!ctx.hasTable('guild_members')) return
    const duplicates = ctx.raw
      .prepare(
        `SELECT "alias" AS alias, GROUP_CONCAT("id") AS ids
           FROM "guild_members"
          GROUP BY "alias"
         HAVING COUNT(*) > 1
          ORDER BY "alias"`,
      )
      .all() as { alias: string; ids: string }[]
    if (duplicates.length > 0) {
      const named = duplicates
        .map((d) => `"${d.alias}" on rows ${d.ids.split(',').join(', ')}`)
        .join('; ')
      throw new Error(
        `guild_members holds more than one row for ${duplicates.length} alias(es): ${named}. ` +
          'The alias cannot be made unique until each person is in one guild, and this migration ' +
          'will not pick the row that survives or rename anyone: a human decides which member ' +
          'keeps the alias, then this migration runs again.',
      )
    }
    ctx.raw.exec('DROP INDEX IF EXISTS "guild_members_alias_idx";')
    ctx.raw.exec(
      'CREATE UNIQUE INDEX IF NOT EXISTS "guild_members_alias_unique" ON "guild_members" ("alias");',
    )
  },
}
