import type { Migration } from './runner'

/**
 * 330, where each part of the day starts (lane A6, spec 08 AMB-1203 rule 1).
 *
 * The four slots shipped with fixed hours in core; this is the column that lets
 * the user move them. Minutes from local midnight, NOT NULL with the spec's
 * 06:00 default, so the rows written by 304 stay valid without a backfill pass.
 * The three later slots are then set explicitly to the spec's 12:00, 18:00 and
 * 22:00. Additive and idempotent: a database with no scene_slots rows is
 * unaffected, and a second run finds the column present and changes nothing.
 */
export const sceneSlotBoundariesMigration: Migration = {
  id: 330,
  name: 'scene-slot-boundaries',
  up(ctx) {
    if (!ctx.hasTable('scene_slots')) return
    ctx.addColumn('scene_slots', 'start_minute', 'INTEGER NOT NULL DEFAULT 360')
    const set = (slot: string, minute: number) => {
      ctx.raw.exec(`UPDATE "scene_slots" SET "start_minute" = ${minute} WHERE "slot" = '${slot}';`)
    }
    set('day', 720)
    set('evening', 1080)
    set('night', 1320)
  },
}
