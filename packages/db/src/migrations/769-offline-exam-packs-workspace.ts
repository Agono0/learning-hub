import type { Migration, MigrationContext } from './runner'
import type { BackfillRun } from '@learning-hub/core/integrity/backfill-run'
import { verifyBackfill } from '@learning-hub/core/integrity/backfill-check'

/**
 * Tenancy expand step for the offline exam packs family (#2421, MIG-002).
 *
 * `schema/57-offline-exam-packs-spec-24-07-are-086-to-are.ts` holds 84 tables. Twenty-five already
 * carry `workspace_id`; of the fifty-nine that did not, forty-one hold a person's own rows and take
 * a nullable column here. The other eighteen are infrastructure and are listed below with the reason
 * each is not a workspace's, because a column nothing writes is worse than no column at all.
 *
 * Nullable, and nothing reads it yet: this is the expand step, the same shape as 754 (the content
 * family) and 766 (the seven actor-content tables). The backfill is their rule exactly - when the
 * install has exactly one workspace, every row in it is that workspace's, so every NULL becomes its
 * id; with no workspace row, and with several, the column stays NULL. NULL means "the install's own
 * content", which is what those rows were before this migration.
 */
export const OFFLINE_EXAM_PACKS_TABLES = [
  'vacations',
  'practice_studio_sessions',
  'practice_studio_attempts',
  'study_sessions',
  'study_session_edits',
  'course_imports',
  'planned_blocks',
  'exam_plan_accepts',
  'saved_exam_plans',
  'tutor_practice_sessions',
  'exam_questions',
  'exam_question_revisions',
  'exam_passages',
  'platform_intake_log',
  'import_manifests',
  'site_pages',
  'site_editors',
  'collection_items',
  'collection_shares',
  'site_nav_items',
  'site_redirects',
  'site_search_docs',
  'site_not_found_pages',
  'site_databases',
  'site_assets',
  'prep_plan_versions',
  'review_votes',
  'capture_auto_tag_patterns',
  'authoring_log',
  'weakness_snapshots',
  'planner_day_store',
  'srl_sessions',
  'pdf_reading_order',
  'exam_result_versions',
  'exam_score_overrides',
  'exam_attempt_log',
  'review_requests',
  'deck_change_log',
  'peer_review_scores',
  'learner_study_state',
  'online_themes',
] as const

/**
 * Eighteen tables in the same file that are not a workspace's rows, and why:
 *
 * - device and sync state, one row per device or per sync pass rather than per workspace:
 *   `sync_sessions`, `sync_events`, `sync_conflicts`, `sync_listener_cursors`, `presence_sessions`.
 * - collaboration transport, keyed by the shared document rather than by a workspace:
 *   `collab_ops`, `collab_seeds`, `collab_sessions`.
 * - peer identity: `discovered_peers`, `peer_identity`.
 * - install-wide switches and routes: `feature_flags`, `notification_routes`, `calendar_feed_tokens`,
 *   `one_time_secrets`, `inbound_calls`, `share_channel_host_subscribers`.
 * - the blob store, keyed by content hash so two workspaces share one copy: `site_asset_blobs`.
 * - billing, which belongs to the account rather than to a workspace: `invoice_lines`.
 *
 * Each of those would take a column nothing writes, so they stay unscoped on purpose and are named
 * here so the next census can tell "decided" from "forgotten".
 */
export const INSTALL_LEVEL_TABLES = [
  'sync_sessions',
  'sync_events',
  'sync_conflicts',
  'sync_listener_cursors',
  'presence_sessions',
  'collab_ops',
  'collab_seeds',
  'collab_sessions',
  'discovered_peers',
  'peer_identity',
  'feature_flags',
  'notification_routes',
  'calendar_feed_tokens',
  'one_time_secrets',
  'inbound_calls',
  'share_channel_host_subscribers',
  'site_asset_blobs',
  'invoice_lines',
] as const

const MIGRATION = '769-offline-exam-packs-workspace'
const copiedInto = new WeakMap<MigrationContext, string | null>()

export const offlineExamPacksWorkspaceMigration: Migration = {
  id: 769,
  name: MIGRATION,
  up(ctx) {
    copiedInto.set(ctx, null)
    for (const table of OFFLINE_EXAM_PACKS_TABLES) {
      if (!ctx.hasTable(table)) continue
      ctx.addColumn(table, 'workspace_id', 'TEXT')
    }
    if (!ctx.hasTable('workspaces')) return
    const workspaces = ctx.raw.prepare('SELECT id FROM workspaces').all() as { id: string }[]
    if (workspaces.length !== 1) return
    const workspaceId = workspaces[0]!.id
    for (const table of OFFLINE_EXAM_PACKS_TABLES) {
      if (!ctx.hasTable(table)) continue
      ctx.raw
        .prepare(`UPDATE "${table}" SET workspace_id = ? WHERE workspace_id IS NULL`)
        .run(workspaceId)
    }
    copiedInto.set(ctx, workspaceId)
  },
  /** Same check as 754 and 766: when the copy stamped rows, every row must hold that id. */
  verify(ctx): BackfillRun {
    if (!copiedInto.has(ctx)) throw new Error('769: missing pre-copy capture')
    const workspaceId = copiedInto.get(ctx) ?? null
    copiedInto.delete(ctx)
    let compared = 0
    let mismatched = 0
    const sampleIds: string[] = []
    if (workspaceId !== null) {
      for (const table of OFFLINE_EXAM_PACKS_TABLES) {
        if (!ctx.hasTable(table)) continue
        const total = ctx.raw.prepare(`SELECT COUNT(*) AS n FROM "${table}"`).get() as {
          n?: number
        }
        compared += Number(total?.n ?? 0)
        const bad = ctx.raw
          .prepare(`SELECT rowid AS id FROM "${table}" WHERE workspace_id IS NOT ?`)
          .all(workspaceId) as { id: unknown }[]
        mismatched += bad.length
        for (const row of bad.slice(0, Math.max(0, 5 - sampleIds.length))) {
          sampleIds.push(`${table}/${String(row.id)}`)
        }
      }
    }
    const ranAt = new Date().toISOString()
    const batches = compared === 0 ? [] : [compared]
    return {
      result: verifyBackfill({
        migration: MIGRATION,
        compared,
        mismatched,
        sampleIds,
        batches,
        onCopy: false,
        ranAt,
      }),
      scanned: compared,
      truncated: false,
      complete: true,
      onCopy: false,
      batches,
      ranAt,
    }
  },
}
