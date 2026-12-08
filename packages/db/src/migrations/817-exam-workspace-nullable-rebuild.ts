import type { Migration, MigrationContext } from './runner'
import type { BackfillRun } from '@learning-hub/core/integrity/backfill-run'
import { verifyBackfill } from '@learning-hub/core/integrity/backfill-check'
import { assertRebuilt, rebuildWorkspaceNullable, type Rebuilt } from './rebuild-nullable'

/**
 * 817, the five exam tables the exam writers still write accept `null` (#8304). Number allocated in
 * `docs/migrations/reserved.md`.
 *
 * 816 rebuilt the seven reading and exam tables the writers in flight reach, and stopped there
 * because those were the ones named. The exam surface is wider than four tables: issuing a
 * certificate, filing a dispute, recording an integrity event, storing an oral answer and flagging a
 * question are five more writes, and each of them lands in a table that is still
 * `workspace_id text NOT NULL DEFAULT 'local'`. So `examWorkspace` answering `null` would fail on the
 * first certificate issued rather than on the first profile created - a support ticket with no
 * explanation in the UI, which is the worst shape a missing column can take.
 *
 * This is the same rebuild as 816, run through `rebuild-nullable.ts` rather than a second copy of the
 * routine. 816 keeps its inline copy and is not edited: a shipped migration must mean the same thing
 * on every machine that has run it, and the cost of one inline copy is smaller than that.
 *
 * **The sweep that decided this list.** All 18 tables still carrying the sentinel were checked for a
 * writer that could receive a scope value, not just the exam five: `audio_pack_listings`,
 * `capture_snapshot_purges`, `capture_source_snapshots`, `limit_warnings`, `notice_dismissals`,
 * `over_limit_events`, `party_raids`, `seat_count_snapshots`, `usage_corrections`, `usage_meters`,
 * `warning_dismissals`, `workspace_entitlements`, `workspace_subscriptions`. Every one of them takes
 * a `workspaceId`, and **none is called from the reading or exam handler tree**: their callers are
 * `marketplace/sound-packs`, `snapshots`, `automation-notices`, `raids`, `plans/limits`, `plan-guard`
 * (page publishing and storage metering), `admin/limit-warnings`, `usage/warnings/dismiss` and
 * `billing/subscription`, each passing its own principal's pin and never `sourcesWorkspace` or
 * `examWorkspace`. So they are not in this batch; they are the queue if `writeScope` ever starts
 * answering `null`, and the 816 row names them for whoever picks that up.
 */
const MIGRATION = 'exam-workspace-nullable-rebuild'

/** The five, sorted so the record's `batches` array has a stable order. */
const TABLES = [
  'exam_certificates',
  'exam_disputes',
  'exam_integrity_events',
  'exam_oral_answers',
  'exam_question_flags',
] as const

let lastRun: readonly Rebuilt[] = []

export const examWorkspaceNullableRebuildMigration: Migration = {
  id: 817,
  name: MIGRATION,
  // Six tables reference `sources` and the exam tables are referenced too: the rebuild drops the
  // parent, which cascades into children while foreign keys are on. The runner turns them off around
  // this step and restores them after it.
  foreignKeysOff: true,
  up(ctx: MigrationContext) {
    const rebuilt: Rebuilt[] = []
    for (const table of TABLES) {
      const result = rebuildWorkspaceNullable(ctx, table, MIGRATION)
      if (result) rebuilt.push(result)
    }
    lastRun = rebuilt
  },
  verify(ctx: MigrationContext): BackfillRun {
    const { compared, mismatched, sampleIds, batches } = assertRebuilt(ctx, TABLES, MIGRATION)
    const broken = ctx.raw.pragma('foreign_key_check') as { table?: string }[]
    if (broken.length > 0) {
      throw new Error(
        `${MIGRATION} left ${broken.length} broken foreign key reference(s), first in "${broken[0]?.table ?? 'unknown'}"`,
      )
    }
    const ranAt = new Date().toISOString()
    return {
      result: verifyBackfill({ migration: MIGRATION, compared, mismatched, sampleIds, batches, onCopy: false, ranAt }),
      scanned: compared,
      truncated: false,
      complete: true,
      onCopy: false,
      batches,
      ranAt,
    }
  },
}
