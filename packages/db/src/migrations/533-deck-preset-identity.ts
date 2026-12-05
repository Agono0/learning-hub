import type { Migration } from './runner'

/**
 * 533, deck presets get an identity that survives a sync.
 *
 * Presets are content a learner authored, so they travel between devices. Migration 456 seeds one
 * "Default" preset on every install with `created_at = now`, and nothing gave that row an identity
 * the other device could recognise: `computeRecordNaturalKey` had no case for `deck_presets`, so a
 * merge compared the per-install timestamps, treated the other device's seed as a new preset and
 * inserted a copy. Merging the same payload twice added a third, and so on - a duplicate preset per
 * sync, which is a row the learner sees.
 *
 * `preset_key` is that identity: `default` for the seeded row, so every install agrees on it, and
 * `name:<normalized name>` for everything else, because the name is what the learner sees and two
 * presets with the same name are already a defect. Backfill, collapse what earlier merges already
 * duplicated (keeping the oldest row and re-pointing any deck that referenced a removed one), then
 * make the key unique so a merge can never insert a second row under it.
 */
export const deckPresetIdentityMigration: Migration = {
  id: 533,
  name: 'deck-preset-identity',
  up(ctx) {
    if (!ctx.hasTable('deck_presets')) return
    ctx.addColumn('deck_presets', 'preset_key', 'TEXT')

    ctx.raw.exec(`
      UPDATE "deck_presets"
         SET "preset_key" = CASE
               WHEN "is_default" = 1 THEN 'default'
               ELSE 'name:' || lower(trim("name"))
             END
       WHERE "preset_key" IS NULL OR trim("preset_key") = ''
    `)

    if (ctx.hasTable('decks') && ctx.hasColumn('decks', 'preset_id')) {
      ctx.raw.exec(`
        UPDATE "decks"
           SET "preset_id" = (
                 SELECT MIN(keeper."id")
                   FROM "deck_presets" AS gone
                   JOIN "deck_presets" AS keeper ON keeper."preset_key" = gone."preset_key"
                  WHERE gone."id" = "decks"."preset_id"
               )
         WHERE "preset_id" IS NOT NULL
           AND "preset_id" NOT IN (SELECT MIN("id") FROM "deck_presets" GROUP BY "preset_key")
      `)
    }

    ctx.raw.exec(`
      DELETE FROM "deck_presets"
       WHERE "id" NOT IN (SELECT MIN("id") FROM "deck_presets" GROUP BY "preset_key")
    `)

    ctx.raw.exec(
      `CREATE UNIQUE INDEX IF NOT EXISTS "deck_presets_preset_key_idx"
         ON "deck_presets" ("preset_key")`,
    )
  },
}
