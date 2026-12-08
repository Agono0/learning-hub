/**
 * Learning HUB — non-destructive multi-device Smart Merge (`mergeBackup`) and
 * device-local Cloud Sync configuration repository.
 *
 * Guarantees:
 * 1. Append-only event tables (`revlog`, `revlog_undos`, `xp_events`,
 *    `elo_events`, `friction_events`, `course_exam_attempts`) are strictly
 *    union-merged — zero rows are ever deleted or overwritten (Hard Rule #8).
 * 2. Concurrent offline reviews on the same card union into `revlog` and replay
 *    chronologically through `rescheduleCardHistory` (`ts-fsrs` `Reschedule`),
 *    producing the exact FSRS-6 memory state from the combined review log.
 * 3. Colliding autoincrement IDs created independently offline remap cleanly via
 *    topological parent → child foreign-key `idMap` translation.
 * 4. Device-local secrets (`sync_configs`, `user_settings.ai_api_key`,
 *    `user_settings.ai_headers`, the `online_identity` key pair) never leave the device and are never wiped by
 *    incoming sync payloads.
 */
import { mergeStudyDay, type StudyDayRecord } from '@learning-hub/core/planner/day-ledger'
import {
  parseFsrsWeights,
  rescheduleCardHistory,
  type FsrsOptimizerRevlog,
} from '@learning-hub/core/fsrs-optimizer'
import {
  KNOWN_TABLES,
  aiSettingsOverlay,
  backupFileSchema,
  type LocalAiSettings,
  normalizeBackupValue,
  presentTables,
  topologicalOrder,
  assertBackupChecksum,
} from './backup'
import { getRawDb, type LearningHubDB, type RawSqliteHandle } from './client'
import { ValidationError } from './review-service'
import type { Transaction } from './transaction'
import { recordDeletionTombstone } from './repos/sync-meta'
import { FSRS_DEFAULT_RETENTION } from './repos/fsrs-config'

/**
 * One last-write-wins decision where both devices held different content for the same record.
 * Metadata only: table, which side won, the column names that differed and both timestamps.
 * No row values and no record keys.
 */
export interface MergeConflict {
  table: string
  winner: 'incoming' | 'local'
  columns: string[]
  incomingAt: string
  localAt: string
}

export interface MergeOptions {
  /** Called once per LWW decision with differing content, inside the merge. Must not throw. */
  onConflict?: (conflict: MergeConflict) => void
}

/**
 * One table's merge breakdown (HIS-049): rows received as inserts and updates, tombstones
 * applied, conflicts recorded and how long the table took. Counts and timing only.
 */
export interface MergeTableStat {
  table: string
  inserted: number
  updated: number
  tombstoned: number
  conflicts: number
  durationMs: number
}

export interface MergeResult {
  tablesProcessed: number
  inserted: number
  updated: number
  tombstoned: number
  rescheduledCards: number
  /** Per-table breakdown in merge order; only tables with activity appear. */
  tables: MergeTableStat[]
}

const APPEND_ONLY_TABLES = new Set([
  'revlog',
  'revlog_undos',
  'xp_events',
  'elo_events',
  'friction_events',
  'course_exam_attempts',
  'study_coin_ledger',
  'cognitive_telemetry_events',
  'circadian_audio_sessions',
  'dialectic_arena_debates',
  'exposure_events',
  'ei_attempts',
  'rif_audits',
])

export const SKIP_TABLES = new Set([
  // Reminder catch-up dismissals (RMD-005): a read marker on the device that showed the group.
  'reminder_catchup_acks',
  // Annotation history and the highlight trash (lane L6, migrations 511 and 512): per device, and a note's old text must not travel.
  'annotation_log',
  'highlight_trash',
  // Reading source trash (migration 683): a deleted source's snapshot stays on the device that deleted it.
  'source_trash',
  // Design marketplace (lane L11b, migration 205): device-local catalog, install records and rollback history.
  'marketplace_listings',
  'marketplace_installs',
  'design_versions',
  // Inbox rules audit (lane L6): the before-state log is per device, so a remote device's undo history means nothing here.
  'capture_rule_log',
  // The server capture queue (migration 629): server-owned state, ordered per account by the
  // server's own clock. A peer device's copy would re-order another account's drain.
  'capture_queue',
  // The workspace subscription row (SUB-1, migration 672): hosted billing state mirrored per device,
  // like workspace_entitlements - a peer's stale copy must not restore a cancelled renewal.
  'workspace_subscriptions',
  // Scanned-page images (migration 632): keyed to one device's capture ids, and the bytes are the
  // device's own copy of a page it already scanned.
  'capture_attachments',
  // Capture merge audit (migration 523): note ids are remapped per device, so a merge's undo is device-local.
  'capture_merges',
  // The kept cleaned source and its opt-in (SNAP-1, migration 676): the page a person captured stays
  // on the device that captured it, and a deleted snapshot must not come back from a peer's copy.
  'capture_source_snapshots',
  'capture_snapshot_settings',
  'capture_snapshot_purges',
  // Sound pack marketplace listings and versions (AUDIO-1, migration 684): published on this device, like design listings.
  'audio_pack_listings',
  'audio_pack_versions',
  // The settings sync log (SET-2, migration 696): the log devices sync through, so it is not itself synced.
  'settings_sync_writes',
  // Study sessions and their correction audit (lane L6, migrations 325 and 326): per-device sittings, like the practice studio.
  'study_sessions',
  'study_session_edits',
  // Automations, webhooks and API keys (lane L7): server-local, and secrets never sync.
  'automation_rules',
  'automation_runs',
  'automation_messages',
  'automation_notices',
  // Export bundles hold member and audit data and run on this server only (lane L7).
  'export_bundles',
  'export_schedules',
  'export_schedule_runs',
  'hub_events',
  'webhook_endpoints',
  'webhook_deliveries',
  'install_secrets',
  'api_keys',
  // Date watcher fire ledger (lane L7): server-local, composite key, no id column to merge on.
  'automation_date_fires',
  // Local sync session records (lane L26, migration 423): this device's own account of each
  // exchange; a peer's record of the same session is its own and must not overwrite it.
  'sync_sessions',
  'sync_events',
  // A listener's place in the stream, per device (LSYN-030).
  'sync_listener_cursors',
  'sync_conflicts',
  // Local page projection is not enrolled in synchronization (bundle 2b).
  'page_workspaces',
  'workspace_pages',
  'workspace_page_bodies',
  'workspace_page_aliases',
  'workspace_page_links',
  'workspace_blocks',
  // Page history (bundle 6a): per device, like the page bodies it snapshots.
  'page_snapshots',
  // Template apply trace (lane A3, migration 285): one row per page, per device.
  'page_template_applications',
  'history_restores',
  'history_purges',
  // Template version history (lane A3, migration 283): composite key, per device like the bodies.
  'page_template_versions',
  // Favorites (lane A3, migration 284): composite key, personal to the actor and device.
  'nav_pins',
  'note_tag_index',
  'page_relations',
  'related_hidden',
  'note_property_defs',
  'note_system_settings',
  'workspace_statuses',
  'page_status',
  'page_approval_requests',
  'review_votes',
  'page_freshness',
  'agenda_skips',
  'quote_of_day',
  'databases',
  'db_properties',
  'db_rows',
  'db_values',
  'db_views',
  'db_auto_counters',
  'schema_migrations',
  'sync_configs',
  // Paired devices (migration 241): a trust decision about one peer made on THIS device. Never merged in.
  'paired_devices',
  // Journal privacy (migration 332): a privacy choice made on THIS device. Never merged in.
  'journal_privacy',
  // Practice studio sessions and attempts (migrations 337, 338): a sitting belongs to the device it was done on.
  'practice_studio_sessions',
  'practice_studio_attempts',
  // Plan-change requests (migration 319): a hosted workspace record, never merged from a device snapshot.
  'plan_change_requests',
  // Vault key records, security settings and shred log (migrations 313-315): device-local keys and state.
  'vault_key_records',
  'vault_security_settings',
  'vault_shred_log',
  // Voice tutor practice sessions (migration 333): per device, like the other single-device study records.
  'tutor_practice_sessions',
  // Platform intake (migrations 409, 410): what this device set aside and its half-done imports. Never merged in.
  'platform_intake_log',
  'import_manifests',
  // Link analytics lane (migrations 289, 290): both describe the page projection, which is not synced.
  'mention_ignores',
  'link_stats_cache',
  // Page presence (migration 391): who is on a page right now. Short lived, meaningless on another device.
  'presence_sessions',
  // Collab op log (migration 392): ops travel through the collab transport; a snapshot merge would duplicate them.
  'collab_ops',
  // Pairs and discovery (migrations 219, 421, 422) and publish-to-web (427): a trust decision, an
  // opaque key_ref, a nearby sighting or a public-page token belongs to THIS device. Never in a bundle.
  'trusted_peers',
  'discovered_peers',
  'peer_identity',
  'published_pages',
  'published_page_tokens',
  'page_reports',
  // Collab seed marker (migration 393): whether a page's blocks were already turned into ops on this device.
  'collab_seeds',
  // Live editing switch (migration 394): per device, so turning it off here always stops live sync here.
  'collab_flags',
  'focus_bridge',
  // Device-local key pair: never merged in from another device's snapshot.
  'online_identity',
  // This browser's Web Push endpoint and keys: never exported, never merged in.
  'push_subscriptions',
  // Per-device presence prefs (active room code): a singleton, merging added a second row.
  'online_prefs',
  // Notes import history (bundle 9): a job describes files on THIS device, and
  // its ids and source paths mean nothing on another one. Notes themselves sync.
  'import_jobs',
  'import_mappings',
  'imported_objects',
  // Database import runs and export audit (bundle 10): describe imports and
  // exports that happened on THIS device; a run id means nothing on another.
  'database_import_runs',
  'database_export_audit',
  // Import mapping memory (DBS-312): remembered per device like the runs it comes from.
  'database_import_mappings',
  // Vault attachments, canvases and import runs (PR D, migration 063): device-local like the
  // page projection they attach to; blobs would double the sync payload for no merge benefit.
  'workspace_file_blobs',
  'workspace_files',
  'workspace_canvases',
  'vault_import_runs',
  // Device-local merge report log (migration 082): what happened on this device.
  'sync_merge_reports',
  'sync_merge_conflicts',
  // Streak pauses and subscribed calendar feeds (L3 B, migrations 080/081): device-local. A feed
  // address can hold a secret token and must never leave the device; pauses follow until a merge rule exists.
  'streak_pauses',
  // Notification snoozes (migration 079): a snooze fires on the device that set it.
  'notification_snoozes',
  'calendar_feeds',
  // Mental rotation attempts (spec 45, migration 130): a per-device practice log.
  'spatial_attempts',
  // Dual coding sketches (spec 45, migration 131): the card syncs, the drawing stays local.
  'dual_coding_sketches',
  // Sessions (spec 11.31, migration 088): a session belongs to the device that holds it, and
  // merging another device's row would resurrect an ended session.
  'user_sessions',
  // Owner identity and pairing (migration 187, lane L5): who owns THIS install and the one-time
  // secrets that make an owner. Never merged from another device.
  'owner_identity',
  'owner_pairings',
  'owner_pairing_failures',
  // Template builder (spec 49, migration 136): drafts, releases and installed copies stay on the device.
  'template_drafts',
  'template_releases',
  'template_installs',
  'template_install_updates',
  // Plans and usage (bundle 9 slice 9e): hosted state mirrored locally; merging
  // from another device would double-count usage or resurrect an expired grant.
  // Workspace tenancy and admin (bundle 9 slice 9g): membership and invite
  // state mirrored from another device would double-seat a person or
  // resurrect a revoked invite. Device-local until hosted semantics exist.
  'workspaces',
  'workspace_slug_redirects',
  'workspace_members',
  'workspace_roles',
  'workspace_invites',
  'invite_rate_counters',
  'workspace_settings',
  'workspace_domains',
  'workspace_deletions',
  'workspace_audit_log',
  'audit_saved_filters',
  'access_grants',
  'access_links',
  'workspace_entitlements',
  'usage_meters',
  'usage_corrections',
  'limit_changes',
  'seat_count_snapshots',
  // Plan lifecycle (slice 9f): device-local; merging would double-notify or
  // resurrect a fired warning, and over-limit events are per-device readings.
  'limit_versions',
  'limit_warnings',
  'warning_dismissals',
  'notice_sends',
  'notice_dismissals',
  'over_limit_events',
  // Forms (slice 9b): hosted-style state. Public links, submission tokens,
  // idempotency keys, drafts and abuse counters are secrets or per-device
  // readings, and responses belong to the form owner's server, so none of
  // these tables are merged between devices.
  'forms',
  'form_fields',
  'form_versions',
  'form_submission_keys',
  'form_submission_tokens',
  'form_drafts',
  'form_abuse_events',
  'form_uploads',
  'form_submissions',
  'form_deletion_requests',
  'form_audit_log',
  'form_upload_blobs',
  // Permissions and security (lane L5, migrations 089/090): a file scan describes this
  // device's files, and a step-up proof or failure belongs to the session on this device.
  // Merging either from another device would carry a proof that was never given here.
  'file_scan_states',
  'step_up_proofs',
  'step_up_failures',
  // The password a step-up proof is verified against (migration 818, #8506): a credential belongs
  // to the device it was set on, and merging another device's hash would overwrite this one's and
  // lock the person out of the money screens on the device they actually use.
  'auth_passwords',
  // Region challenges (migration 092): a challenge is issued to the session on this device
  // and dies with it, and the last region row is this device's own reading (PRM-352).
  'session_regions',
  'session_region_challenges',
  // Secrets health marks (migration 093): they describe the secrets this device holds.
  'vault_health_marks',
])

function str(val: unknown): string {
  if (val === null || val === undefined) return ''
  return String(val)
}

/** Whether `incoming` is a later stamp than `local`: numeric when both are epoch numbers, else ISO text order. */
function isNewerStamp(incoming: string, local: string): boolean {
  if (/^\d+$/.test(incoming) && /^\d+$/.test(local)) return Number(incoming) > Number(local)
  return incoming > local
}

function rowTimestamp(row: Record<string, unknown>): string {
  return (
    str(row['updated_at']) ||
    str(row['completed_at']) ||
    str(row['unlocked_at']) ||
    str(row['issued_at']) ||
    str(row['reviewed_at']) ||
    str(row['created_at']) ||
    ''
  )
}

/** Order-independent card pair, because ids are remapped per device and the smaller id may change. */
function pairIds(row: Record<string, unknown>): string {
  const a = Number(row['card_a_id'])
  const b = Number(row['card_b_id'])
  return a <= b ? `${a}:${b}` : `${b}:${a}`
}
/** Leaf tables where rows identical in every non-id column are safe to collapse. */
const EXACT_DEDUPE_TABLES = new Set([
  'quick_captures',
  'task_views',
  'task_time_logs',
  'task_reminders',
  'task_attachments',
  'simple_counter_logs',
])

/** Stable natural identity key used by `sync_tombstones` and deduplication. */
export function computeRecordNaturalKey(
  table: string,
  row: Record<string, unknown>,
): string | null {
  switch (table) {
    case 'decks':
      return `name:${str(row['name'])}`
    case 'cards':
      return row['source_key']
        ? `deck:${str(row['deck_id'])}:sk:${str(row['source_key'])}`
        : `deck:${str(row['deck_id'])}:type:${str(row['type'])}:c:${str(row['content'])}`
    case 'notes':
      return `title:${str(row['title'])}`
    case 'note_links':
      return `from:${str(row['from_note_id'])}:to:${str(row['to_note_id'])}`
    case 'note_bullets':
      return `note:${str(row['note_id'])}:pos:${str(row['position'])}:txt:${str(row['content'])}`
    case 'courses':
      return row['slug'] ? `slug:${str(row['slug'])}` : `title:${str(row['title'])}`
    case 'tracks':
      return `title:${str(row['title'])}`
    case 'units':
      return row['slug']
        ? `course:${str(row['course_id'])}:slug:${str(row['slug'])}`
        : `course:${str(row['course_id'])}:title:${str(row['title'])}`
    case 'lessons':
      return row['slug']
        ? `unit:${str(row['unit_id'])}:slug:${str(row['slug'])}`
        : `unit:${str(row['unit_id'])}:title:${str(row['title'])}`
    case 'skills':
      return row['slug']
        ? `slug:${str(row['slug'])}`
        : `track:${str(row['track_id'])}:name:${str(row['name'])}`
    case 'skill_edges':
      return `from:${str(row['from_skill_id'])}:to:${str(row['to_skill_id'])}`
    case 'mastery':
      return `skill:${str(row['skill_id'])}`
    case 'lesson_progress':
      // A completion belongs to a learner. Keyed on the lesson alone, two learners' rows on
      // different devices collapsed onto one synced row: whichever synced last overwrote the
      // other learner's completion.
      return `lesson:${str(row['lesson_id'])}:learner:${str(row['user_id'])}`
    case 'course_project_stages':
      return `course:${str(row['course_id'])}:proj:${str(row['project_slug'])}:stage:${str(row['stage_slug'])}`
    case 'certificates':
      return `course:${str(row['course_id'])}`
    case 'habits':
      return `name:${str(row['name'])}:created:${str(row['created_at'])}`
    case 'habit_logs':
      return `habit:${str(row['habit_id'])}:date:${str(row['date'])}`
    case 'study_days':
      return `day:${str(row['day'])}`
    case 'journal_entries':
      // The day is not an identity on its own: two people can journal on the same day (#7736), so the
      // key names the owner too (#7775). The delete tombstone uses this same key, which is what stops
      // one person's delete from suppressing another person's once-per-day award.
      return `date:${str(row['date'])}:owner:${str(row['user_id'])}:type:${str(row['type'])}`
    case 'quests':
      return `date:${str(row['date'])}`
    case 'achievements':
      return `key:${str(row['key'])}`
    case 'distraction_apps':
      return `name:${str(row['name'])}`
    case 'physio_log':
      return `date:${str(row['date'])}`
    case 'priming_sessions':
      // One priming session per start instant and protocol. The studio runs on one device at a time,
      // but the same session can be recorded twice (two tabs, or a row read back after a restore), and
      // a person who primed twice on one evening primed twice: the key counts sessions, not days.
      return `started:${str(row['started_at'])}:proto:${str(row['protocol'])}`
    case 'mnemonic_tables':
      return `sys:${str(row['system'])}:code:${str(row['code'])}`
    case 'sources':
      // The workspace comes first, so two workspaces' rows with the same title and the same
      // added_at are two records and merge as two (#3015). A row from a build that did not know
      // the column, or a snapshot taken before 716, has none: it is the install's own, the value
      // the column itself defaults to.
      return `ws:${str(row['workspace_id']) || 'local'}:title:${str(row['title'])}:created:${str(row['added_at'] || row['created_at'])}`
    case 'sq3r_sessions':
      return `src:${str(row['source_id'])}`
    case 'highlights':
      return `src:${str(row['source_id'])}:txt:${str(row['text'])}`
    case 'palaces':
      return `name:${str(row['name'])}:created:${str(row['created_at'])}`
    case 'palace_items':
      return `palace:${str(row['palace_id'])}:ord:${str(row['locus_order'])}:target:${str(row['target'])}`
    case 'ideas':
      return `title:${str(row['title'])}:created:${str(row['created_at'])}`
    case 'idea_links':
      return `from:${str(row['from_idea_id'])}:to:${str(row['to_idea_id'])}:type:${str(row['type'])}`
    case 'goals':
      return `wish:${str(row['wish'])}:created:${str(row['created_at'])}`
    case 'projects':
      return `title:${str(row['title'])}:created:${str(row['created_at'])}`
    case 'goals_quotes':
      return `goal:${str(row['goal_id'])}:quote:${str(row['quote_id'])}`
    case 'quotes':
      return `txt:${str(row['text'])}:author:${str(row['author'])}`
    case 'routines':
      return `name:${str(row['name'])}:created:${str(row['created_at'])}`
    case 'routine_steps':
      return `routine:${str(row['routine_id'])}:ord:${str(row['order'])}:name:${str(row['name'])}`
    case 'ifthen_plans':
      return `cond:${str(row['condition'])}:act:${str(row['action'])}`
    case 'commitments':
      return `title:${str(row['title'])}:created:${str(row['started_at'])}`
    case 'exam_dates':
      return `title:${str(row['title'])}:date:${str(row['exam_date'])}`
    case 'canvases':
      return `title:${str(row['title'])}:scope:${str(row['scope'])}:sid:${str(row['scope_id'])}`
    case 'chat_sessions':
      return `kind:${str(row['kind'])}:created:${str(row['created_at'])}`
    case 'focus_sessions':
      return `start:${str(row['started_at'])}:plan:${str(row['planned_minutes'])}:type:${str(row['type'])}`
    case 'images':
      return row['sha256']
        ? `sha:${str(row['sha256'])}`
        : `file:${str(row['filename'])}:created:${str(row['created_at'])}`
    case 'revlog':
      return `card:${str(row['card_id'])}:at:${str(row['reviewed_at'])}:r:${str(row['rating'])}`
    case 'revlog_undos':
      return `revlog:${str(row['revlog_id'])}`
    case 'xp_events':
      return `src:${str(row['source'])}:amt:${str(row['amount'])}:at:${str(row['created_at'])}:m:${str(row['meta'])}`
    case 'elo_events':
      return `skill:${str(row['skill_id'])}:at:${str(row['created_at'])}:after:${str(row['rating_after'])}`
    case 'friction_events':
      return `trig:${str(row['trigger'])}:at:${str(row['created_at'])}:ref:${str(row['reflection'])}`
    case 'course_exam_attempts':
      return `course:${str(row['course_id'])}:at:${str(row['taken_at'])}:score:${str(row['score'])}`
    case 'study_coin_ledger':
      return `sig:${str(row['signature'])}`
    case 'user_avatars':
      return `u:${str(row['user_id'])}`
    case 'user_world_settings':
      return `u:${str(row['user_id'])}`
    case 'market_items':
      return `id:${str(row['id'])}`
    case 'forest_plots':
      return `u:${str(row['user_id'])}:tree:${str(row['tree_type'])}:at:${str(row['created_at'])}`
    case 'circadian_audio_sessions':
      return `mode:${str(row['session_mode'])}:at:${str(row['created_at'])}`
    case 'cognitive_telemetry_events':
      return `card:${str(row['card_id'])}:at:${str(row['created_at'])}:load:${str(row['estimated_cli'])}`
    case 'dialectic_arena_debates':
      return `topic:${str(row['topic'])}:at:${str(row['created_at'])}`
    case 'concept_dag_nodes':
      return `id:${str(row['id'])}`
    case 'concept_dag_edges':
      return `prereq:${str(row['prerequisite_id'])}:dep:${str(row['dependent_id'])}`
    case 'deck_presets':
      // Presets travel between devices, so identity cannot be the per-install timestamps that made
      // every merge insert another "Default". `default` is the same on every install; the rest are
      // keyed by the name the learner sees (migration 533 backfills both).
      return `preset:${str(row['preset_key']) || `name:${str(row['name']).trim().toLowerCase()}`}`
    case 'tmr_cues':
      return `card:${str(row['card_id'])}`
    case 'palace_3d_scenes':
      return `palace:${str(row['palace_id'])}`
    // Elaborative interrogation: facts dedupe by their text across devices;
    // state is one row per fact; attempts are identified by fact, time and style.
    case 'ei_facts':
      return `stmt:${str(row['statement'])}`
    case 'ei_fact_states':
      return `fact:${str(row['fact_id'])}`
    case 'ei_attempts':
      return `fact:${str(row['fact_id'])}:at:${str(row['created_at'])}:style:${str(row['style'])}`
    case 'rif_audits':
      return `deck:${str(row['deck_id'])}:at:${str(row['created_at'])}`
    case 'rif_dismissals':
      return `card:${str(row['card_id'])}`
    case 'interference_pairs':
      return `pair:${pairIds(row)}`
    case 'interference_drills':
      return `pair:${pairIds(row)}:day:${str(row['day'])}`
    case 'context_sessions':
      return `start:${str(row['started_at'])}:place:${str(row['place'])}`
    case 'context_goals':
      return `label:${str(row['label']).toLowerCase()}:place:${str(row['place'])}`
    // A design is identified by its document slug, which never changes after creation.
    case 'designs':
      return `design:${str(row['design_id'])}`
    // A saved page designer layout is identified by its document slug (migration 207).
    case 'designer_layouts':
      return `layout:${str(row['layout_id'])}`
    // A saved widget preset is identified by its slug (migration 295).
    case 'widget_presets':
      return `preset:${str(row['preset_id'])}`
    // A marketplace report is identified by its own slug (migration 296).
    case 'library_reports':
      return `report:${str(row['report_id'])}`
    // A moderation action is identified by its own slug (migration 297).
    case 'library_actions':
      return `action:${str(row['action_id'])}`
    case 'template_packs':
      return `pack:${str(row['pack_id'])}`
    case 'template_pack_items':
      return `pack:${str(row['pack_id'])}:item:${str(row['item_id'])}`

    // Keys use only fields that never change after creation (created_at, parent ids): a key that
    // included a title, text or name broke on rename (the renamed row stopped matching its twin
    // and tombstones keyed to the old text missed). Two rows sharing one key (same-millisecond
    // creation) are detected in mergeBackup and fall back to id matching.
    // Tables below had no natural key: every re-merge of the same snapshot inserted
    // them again once ids collided across devices. Keys use stable content plus the
    // (already remapped) parent ids.
    case 'study_plans':
      return `created:${str(row['created_at'])}`
    case 'reminder_log':
      return `kind:${str(row['kind'])}:at:${str(row['sent_at'])}:title:${str(row['title'])}`
    case 'reminder_clicks':
      return `log:${str(row['reminder_log_id'])}:at:${str(row['clicked_at'])}`
    case 'notification_log':
      return `ch:${str(row['channel'])}:at:${str(row['created_at'])}:title:${str(row['title'])}`
    case 'mindmaps':
      return `created:${str(row['created_at'])}`
    case 'boss_battles':
      return `boss:${str(row['boss_key'])}:started:${str(row['started_at'])}`
    case 'online_servers':
      return `url:${str(row['url'])}`
    case 'online_inbox':
      return `kind:${str(row['kind'])}:from:${str(row['sender_alias'])}:at:${str(row['received_at'])}`
    case 'audio_sessions':
      return `deck:${str(row['deck_id'])}:mode:${str(row['mode'])}:at:${str(row['created_at'])}`
    case 'quick_captures':
      return `created:${str(row['created_at'])}`
    // Lane L6: one saved search per lowercased name, one inbox rule per core rule key (tombstones keep the key).
    case 'saved_searches':
      return `name:${str(row['name_key'])}`
    case 'capture_rules':
      return `rule:${str(row['rule_key'])}`
    // Source library (migration 523): created_at plus the title identifies one source across devices.
    case 'capture_sources':
      return `created:${str(row['created_at'])}:title:${str(row['title'])}`
    // Lane L6d: ink pages by owner and page number, strokes by client id, presets by user and key.
    case 'ink_pages':
      return `page:${str(row['page_key'])}`
    case 'ink_strokes':
      return `page:${str(row['page_key'])}:stroke:${str(row['stroke_key'])}`
    case 'ink_regions':
      return `page:${str(row['page_key'])}:region:${str(row['region_key'])}`
    case 'reader_highlights':
      return `hl:${str(row['highlight_key'])}`
    case 'reading_bookmarks':
      return `bm:${str(row['bookmark_key'])}`
    case 'reading_doc_positions':
    case 'reading_positions':
      return `rp:${str(row['document_id'])}:${str(row['actor_id'])}`
    case 'pdf_pages':
      return `pp:${str(row['document_id'])}:${str(row['page'])}`
    case 'pdf_outline':
      return `po:${str(row['document_id'])}`
    case 'ink_presets':
      return `user:${str(row['user_id'])}:preset:${str(row['preset_key'])}`
    case 'capture_auto_tag_patterns':
      return `pat:${str(row['pattern_key'])}`
    case 'concept_dependencies':
      return `src:${str(row['source_concept'])}:tgt:${str(row['target_concept'])}`
    case 'seasonal_progress':
      return `season:${str(row['season_id'])}`
    case 'review_duels':
      return `p1:${str(row['player1_alias'])}:p2:${str(row['player2_alias'])}:at:${str(row['completed_at'])}`
    case 'exposure_events':
      return `tok:${str(row['token'])}:src:${str(row['source_type'])}:${str(row['source_id'])}:at:${str(row['created_at'])}`
    case 'prototype_exemplar_sessions':
      return `set:${str(row['set_id'])}:phase:${str(row['phase'])}:at:${str(row['created_at'])}`
    case 'share_channel_sync_records':
      return `ch:${str(row['channel_id'])}:at:${str(row['at'])}:to:${str(row['to_version'])}`
    case 'task_projects':
      return `created:${str(row['created_at'])}`
    case 'task_tags':
      return `name:${str(row['name'])}`
    case 'task_repeat_cfgs':
      return `created:${str(row['created_at'])}`
    case 'task_items':
      return `created:${str(row['created_at'])}`
    case 'task_item_tags':
      return `item:${str(row['item_id'])}:tag:${str(row['tag_id'])}`
    case 'task_reminders':
      return `task:${str(row['task_id'])}:created:${str(row['created_at'])}`
    case 'task_time_logs':
      return `task:${str(row['task_id'])}:created:${str(row['created_at'])}`
    case 'task_sections':
      return `created:${str(row['created_at'])}`
    case 'task_attachments':
      return `task:${str(row['task_id'])}:created:${str(row['created_at'])}`
    case 'task_archive_tiers':
      return `task:${str(row['task_id'])}`
    case 'simple_counters':
      return `created:${str(row['created_at'])}`
    case 'simple_counter_logs':
      return `counter:${str(row['counter_id'])}:day:${str(row['day'])}`
    case 'metric_days':
      return `day:${str(row['day'])}`
    case 'task_views':
      return `created:${str(row['created_at'])}`
    default:
      return null
  }
}

interface UniqueIndexSpec {
  columns: string[]
}

function uniqueIndexesFor(database: RawSqliteHandle, table: string): UniqueIndexSpec[] {
  const list = database.pragma(`index_list("${table}")`) as {
    name: string
    unique: number
    origin: string
  }[]
  const specs: UniqueIndexSpec[] = []
  for (const idx of list) {
    if (idx.unique !== 1 || idx.origin === 'pk') continue
    const info = database.pragma(`index_info("${idx.name}")`) as { name: string }[]
    const cols = info.map((i) => i.name).filter(Boolean)
    if (cols.length > 0) specs.push({ columns: cols })
  }
  return specs
}

interface ForeignKeySpec {
  fromCol: string
  toTable: string
  strictParent: boolean
}

/**
 * Logical foreign keys that intentionally omit SQLite `REFERENCES` in `schema.ts`
 * (e.g. append-only `revlog.card_id` so history survives card deletion, or
 * optional cross-module links). Including them here ensures `mergeTableOrder`
 * processes parents before children AND remaps colliding offline IDs cleanly.
 */
const LOGICAL_FOREIGN_KEYS: Record<string, ForeignKeySpec[]> = {
  notes: [{ fromCol: 'deck_id', toTable: 'decks', strictParent: false }],
  note_links: [
    { fromCol: 'from_note_id', toTable: 'notes', strictParent: true },
    { fromCol: 'to_note_id', toTable: 'notes', strictParent: true },
  ],
  note_bullets: [{ fromCol: 'note_id', toTable: 'notes', strictParent: true }],
  cards: [
    { fromCol: 'note_id', toTable: 'notes', strictParent: false },
    { fromCol: 'bullet_id', toTable: 'note_bullets', strictParent: false },
    { fromCol: 'skill_id', toTable: 'skills', strictParent: false },
  ],
  revlog: [{ fromCol: 'card_id', toTable: 'cards', strictParent: false }],
  rif_audits: [{ fromCol: 'deck_id', toTable: 'decks', strictParent: false }],
  revlog_undos: [
    { fromCol: 'revlog_id', toTable: 'revlog', strictParent: false },
    { fromCol: 'card_id', toTable: 'cards', strictParent: false },
  ],
  palace_items: [{ fromCol: 'card_id', toTable: 'cards', strictParent: false }],
  highlights: [{ fromCol: 'card_id', toTable: 'cards', strictParent: false }],
  courses: [{ fromCol: 'deck_id', toTable: 'decks', strictParent: false }],
  lessons: [{ fromCol: 'skill_id', toTable: 'skills', strictParent: false }],
  skills: [{ fromCol: 'track_id', toTable: 'tracks', strictParent: false }],
  exam_dates: [{ fromCol: 'course_id', toTable: 'courses', strictParent: false }],
  projects: [
    { fromCol: 'idea_id', toTable: 'ideas', strictParent: false },
    { fromCol: 'track_id', toTable: 'tracks', strictParent: false },
  ],
  goals: [{ fromCol: 'quote_id', toTable: 'quotes', strictParent: false }],
  goals_quotes: [
    { fromCol: 'goal_id', toTable: 'goals', strictParent: true },
    { fromCol: 'quote_id', toTable: 'quotes', strictParent: true },
  ],
  elo_events: [{ fromCol: 'skill_id', toTable: 'skills', strictParent: false }],
  friction_events: [{ fromCol: 'session_id', toTable: 'focus_sessions', strictParent: false }],
  focus_sessions: [{ fromCol: 'allowlist_id', toTable: 'focus_allowlists', strictParent: false }],
  forest_plots: [{ fromCol: 'focus_session_id', toTable: 'focus_sessions', strictParent: false }],
  audio_sessions: [{ fromCol: 'deck_id', toTable: 'decks', strictParent: false }],
  reminder_clicks: [{ fromCol: 'reminder_log_id', toTable: 'reminder_log', strictParent: false }],
  // Task system: the columns carry no SQLite REFERENCES, so without these entries ids
  // collided across devices and children (tags, time logs, subtasks) attached to the
  // wrong task after a merge.
  task_items: [
    { fromCol: 'parent_id', toTable: 'task_items', strictParent: false },
    { fromCol: 'project_id', toTable: 'task_projects', strictParent: false },
    { fromCol: 'repeat_cfg_id', toTable: 'task_repeat_cfgs', strictParent: false },
    { fromCol: 'section_id', toTable: 'task_sections', strictParent: false },
  ],
  task_item_tags: [
    { fromCol: 'item_id', toTable: 'task_items', strictParent: true },
    { fromCol: 'tag_id', toTable: 'task_tags', strictParent: true },
  ],
  task_reminders: [{ fromCol: 'task_id', toTable: 'task_items', strictParent: true }],
  task_time_logs: [{ fromCol: 'task_id', toTable: 'task_items', strictParent: true }],
  task_attachments: [{ fromCol: 'task_id', toTable: 'task_items', strictParent: true }],
  task_archive_tiers: [{ fromCol: 'task_id', toTable: 'task_items', strictParent: true }],
  simple_counter_logs: [{ fromCol: 'counter_id', toTable: 'simple_counters', strictParent: true }],
}

function foreignKeysFor(database: RawSqliteHandle, table: string): ForeignKeySpec[] {
  const fks = database.pragma(`foreign_key_list("${table}")`) as {
    table: string
    from: string
  }[]
  const specs: ForeignKeySpec[] = fks.map((fk) => ({
    fromCol: fk.from,
    toTable: fk.table,
    strictParent: true,
  }))
  const seen = new Set(specs.map((s) => `${s.fromCol}->${s.toTable}`))
  for (const logical of LOGICAL_FOREIGN_KEYS[table] ?? []) {
    const key = `${logical.fromCol}->${logical.toTable}`
    if (!seen.has(key)) {
      specs.push(logical)
      seen.add(key)
    }
  }
  return specs
}

function mergeTableOrder(database: RawSqliteHandle, tables: string[]): string[] {
  const baseOrder = topologicalOrder(database, tables)
  const tableSet = new Set(baseOrder)
  const parents = new Map<string, Set<string>>()
  for (const t of baseOrder) {
    const set = new Set<string>()
    for (const fk of foreignKeysFor(database, t)) {
      if (fk.toTable !== t && tableSet.has(fk.toTable)) set.add(fk.toTable)
    }
    parents.set(t, set)
  }

  const ordered: string[] = []
  const done = new Set<string>()
  let pending = [...baseOrder]
  while (pending.length > 0) {
    const ready = pending.filter((t) => [...(parents.get(t) ?? [])].every((p) => done.has(p)))
    if (ready.length === 0) {
      ordered.push(...pending)
      break
    }
    ordered.push(...ready)
    for (const r of ready) done.add(r)
    pending = pending.filter((t) => !done.has(t))
  }
  return ordered
}

/**
 * Non-destructively merge a validated `BackupFile` envelope into `database`,
 * union-merging append-only histories, resolving mutable conflicts via LWW +
 * tombstones, remapping colliding offline IDs across FK chains, and replaying
 * FSRS-6 state on cards that gained new review log entries.
 */
function presentTablesHasUndos(database: RawSqliteHandle): boolean {
  return presentTables(database).includes('revlog_undos')
}

export async function mergeBackup(
  data: unknown,
  database: RawSqliteHandle = getRawDb(),
  options: MergeOptions = {},
): Promise<MergeResult> {
  const differingColumns = (
    cols: readonly string[],
    a: Record<string, unknown>,
    b: Record<string, unknown>,
  ): string[] =>
    cols.filter(
      (c) =>
        c !== 'id' &&
        c !== 'updated_at' &&
        normalizeBackupValue(a[c] as never) !== normalizeBackupValue(b[c] as never),
    )
  // Per-table breakdown for sync diagnostics (HIS-049). The merge loop is fully synchronous
  // inside one transaction, so a table's duration is the gap between its start and the next
  // table's start. Counts are attributed through bump() and noteConflict().
  const statsByTable = new Map<string, MergeTableStat>()
  const statFor = (table: string): MergeTableStat => {
    let s = statsByTable.get(table)
    if (!s) {
      s = { table, inserted: 0, updated: 0, tombstoned: 0, conflicts: 0, durationMs: 0 }
      statsByTable.set(table, s)
    }
    return s
  }
  const tableStarts: { table: string; at: number }[] = []
  let activeTable: string | null = null

  const noteConflict = (
    table: string,
    cols: readonly string[],
    incoming: Record<string, unknown>,
    local: Record<string, unknown>,
    incomingWins: boolean,
  ): void => {
    const columns = differingColumns(cols, incoming, local)
    if (columns.length === 0) return
    // Counted even without an onConflict callback: the per-table breakdown (HIS-049)
    // reports every settled conflict, not only the ones a listener asked for.
    statFor(table).conflicts += 1
    if (!options.onConflict) return
    options.onConflict({
      table,
      winner: incomingWins ? 'incoming' : 'local',
      columns,
      incomingAt: rowTimestamp(incoming),
      localAt: rowTimestamp(local),
    })
  }
  const parsed = backupFileSchema.safeParse(data)
  if (!parsed.success) {
    const issue = parsed.error.issues[0]
    const path = issue ? issue.path.map(String).join('.') : '?'
    throw new ValidationError(
      `invalid backup file at "${path}": ${issue?.message ?? 'unexpected shape'}`,
    )
  }

  assertBackupChecksum(parsed.data)
  const incomingTables = parsed.data.tables
  const unknownTables = Object.keys(incomingTables).filter((name) => !KNOWN_TABLES.has(name))
  if (unknownTables.length > 0) {
    throw new ValidationError(`backup contains unknown table(s): ${unknownTables.join(', ')}`)
  }

  const present = presentTables(database)
  const presentSet = new Set(present)
  const order = mergeTableOrder(database, present)

  // Step 1: Run synchronous relational merge inside ONE atomic transaction
  const syncOutcome = database
    .transaction(() => {
      database.pragma('defer_foreign_keys = ON')

      let inserted = 0
      let updated = 0
      let tombstoned = 0
      let tablesProcessed = 0

      /** Increment an aggregate counter and attribute it to the table being merged. */
      const bump = (field: 'inserted' | 'updated' | 'tombstoned'): void => {
        if (field === 'inserted') inserted = inserted + 1
        else if (field === 'updated') updated = updated + 1
        else tombstoned = tombstoned + 1
        if (activeTable) statFor(activeTable)[field] += 1
      }

      // 1a. Union-merge sync_tombstones first
      const tombstoneMap = new Map<string, string>() // `${table}::${recordKey}` -> deletedAt
      if (presentSet.has('sync_tombstones')) {
        const incomingTombs = incomingTables['sync_tombstones'] ?? []
        const upsertTomb = database.prepare(
          `INSERT INTO "sync_tombstones" (table_name, record_key, deleted_at)
         VALUES (?, ?, ?)
         ON CONFLICT(table_name, record_key) DO UPDATE SET
           deleted_at = CASE
             WHEN excluded.deleted_at > sync_tombstones.deleted_at THEN excluded.deleted_at
             ELSE sync_tombstones.deleted_at
           END`,
        )
        for (const t of incomingTombs) {
          const tName = str(t['table_name'])
          const rKey = str(t['record_key'])
          const dAt = str(t['deleted_at'])
          if (tName && rKey && dAt) upsertTomb.run(tName, rKey, dAt)
        }
        const allTombs = database
          .prepare('SELECT table_name, record_key, deleted_at FROM "sync_tombstones"')
          .all() as { table_name: string; record_key: string; deleted_at: string }[]
        for (const t of allTombs) {
          tombstoneMap.set(`${t.table_name}::${t.record_key}`, t.deleted_at)
        }
      }

      const idMaps = new Map<string, Map<number, number>>()
      const touchedCardIds = new Set<number>()

      for (const table of order) {
        if (SKIP_TABLES.has(table) || table === 'sync_tombstones') continue
        activeTable = table
        tableStarts.push({ table, at: Date.now() })
        const incomingRows = incomingTables[table]
        const hasIncoming = Boolean(incomingRows && incomingRows.length > 0)

        // Even if incomingRows is empty (e.g. remote deleted the last row), prune tombstoned local rows
        if (!hasIncoming) {
          if (!APPEND_ONLY_TABLES.has(table) && tombstoneMap.size > 0) {
            const tInfo = database.pragma(`table_info("${table}")`) as {
              name: string
              pk: number
            }[]
            const pkC = tInfo.filter((c) => c.pk > 0).map((c) => c.name)
            if (pkC.length === 1 && pkC[0] === 'id') {
              const locRows = database.prepare(`SELECT * FROM "${table}"`).all() as Record<
                string,
                unknown
              >[]
              const delStmt = database.prepare(`DELETE FROM "${table}" WHERE id = ?`)
              for (const lr of locRows) {
                const nk = computeRecordNaturalKey(table, lr)
                if (!nk) continue
                const deletedAt = tombstoneDeletedAt(tombstoneMap, table, lr, nk)
                if (deletedAt && deletedAt > (rowTimestamp(lr) || '0')) {
                  delStmt.run(Number(lr['id']))
                  bump('tombstoned')
                }
              }
            }
          }
          continue
        }
        tablesProcessed += 1

        const tableInfo = database.pragma(`table_info("${table}")`) as {
          name: string
          type: string
          pk: number
          notnull: number
          dflt_value: string | null
        }[]
        const columns = tableInfo.map((c) => c.name)
        // A backup written before a column existed cannot carry it. When that column is NOT NULL the
        // insert dies on the constraint (decks.exportable was the first to bite), so the merge fills
        // the column's own default, and a type-appropriate empty value when it has none.
        const columnDefaults = new Map<string, unknown>()
        for (const c of tableInfo) {
          if (c.dflt_value !== null && c.dflt_value !== undefined) {
            const unquoted = String(c.dflt_value).replace(/^'(.*)'$/s, '$1')
            columnDefaults.set(
              c.name,
              /^(INT|REAL|NUM|BOOL)/i.test(c.type) && Number.isFinite(Number(unquoted))
                ? Number(unquoted)
                : unquoted,
            )
          } else if (c.notnull) {
            columnDefaults.set(c.name, /^(INT|REAL|NUM|BOOL)/i.test(c.type) ? 0 : '')
          }
        }
        const columnSet = new Set(columns)
        const pkCols = tableInfo.filter((c) => c.pk > 0)
        const singleIntPk =
          pkCols.length === 1 && pkCols[0]!.name === 'id' && /INT/i.test(pkCols[0]!.type)

        // Validate columns upfront
        for (const r of incomingRows) {
          const extraKey = Object.keys(r).find((k) => !columnSet.has(k))
          if (extraKey !== undefined) {
            throw new ValidationError(`backup row for "${table}" has unknown column "${extraKey}"`)
          }
        }

        // Special case: user_settings singleton (LWW, never overwrite local secrets with null)
        if (table === 'user_settings') {
          const inc = incomingRows[0]
          if (!inc) continue
          const local = database
            .prepare('SELECT * FROM "user_settings" WHERE id = ?')
            .get(str(inc['id']) || 'default') as Record<string, unknown> | undefined
          if (!local) {
            const insertStmt = database.prepare(
              `INSERT INTO "user_settings" (${columns.map((c) => `"${c}"`).join(', ')})
             VALUES (${columns.map(() => '?').join(', ')})`,
            )
            const fresh: Record<string, unknown> = { ...inc, ...aiSettingsOverlay(undefined) }
            insertStmt.run(...columns.map((c) => normalizeBackupValue(fresh[c] as never)))
            bump('inserted')
          } else if (str(inc['updated_at']) > str(local['updated_at'])) {
            noteConflict(table, columns, inc, local, true)
            // Snapshot AI key/headers are ignored; a local key pins its endpoint (see aiSettingsOverlay).
            const merged: Record<string, unknown> = {
              ...inc,
              ...aiSettingsOverlay(local as unknown as LocalAiSettings),
            }
            const updateCols = columns.filter((c) => c !== 'id')
            database
              .prepare(
                `UPDATE "user_settings"
               SET ${updateCols.map((c) => `"${c}" = ?`).join(', ')}
               WHERE id = ?`,
              )
              .run(
                ...updateCols.map((c) => normalizeBackupValue(merged[c] as never)),
                local['id'] as string,
              )
            bump('updated')
          } else {
            noteConflict(table, columns, inc, local, false)
          }
          continue
        }

        // Special case: streaks singleton (monotonic best, LWW current/freezes)
        if (table === 'streaks') {
          const inc = incomingRows[0]
          if (!inc) continue
          const local = database.prepare('SELECT * FROM "streaks" LIMIT 1').get() as
            Record<string, unknown> | undefined
          if (!local) {
            const nonId = columns.filter((c) => c !== 'id')
            database
              .prepare(
                `INSERT INTO "streaks" (${nonId.map((c) => `"${c}"`).join(', ')})
               VALUES (${nonId.map(() => '?').join(', ')})`,
              )
              .run(...nonId.map((c) => normalizeBackupValue(inc[c] as never)))
            bump('inserted')
          } else {
            const best = Math.max(Number(local['best'] ?? 0), Number(inc['best'] ?? 0))
            const incNewer =
              str(inc['last_active_date']) > str(local['last_active_date']) ||
              (str(inc['last_active_date']) === str(local['last_active_date']) &&
                str(inc['updated_at']) > str(local['updated_at']))
            const winner = incNewer ? inc : local
            if (incNewer || best > Number(local['best'] ?? 0)) {
              database
                .prepare(
                  `UPDATE "streaks"
                 SET current = ?, best = ?, last_active_date = ?, freezes = ?, updated_at = ?
                 WHERE id = ?`,
                )
                .run(
                  Number(winner['current'] ?? 0),
                  best,
                  (winner['last_active_date'] as string | null) ?? null,
                  Number(winner['freezes'] ?? 2),
                  str(winner['updated_at']) || new Date().toISOString(),
                  Number(local['id']),
                )
              bump('updated')
            }
          }
          continue
        }

        // Special case: study_days (migration 186). Matched by day, merged field-wise by core `mergeStudyDay`:
        // totals take the larger value and a finalized close-out is never erased by a numbers-only copy.
        if (table === 'study_days') {
          const nonId = columns.filter((c) => c !== 'id')
          for (const inc of incomingRows) {
            const day = str(inc['day'])
            if (!day) continue
            const local = database.prepare('SELECT * FROM "study_days" WHERE day = ?').get(day) as
              Record<string, unknown> | undefined
            if (!local) {
              database
                .prepare(
                  `INSERT INTO "study_days" (${nonId.map((c) => `"${c}"`).join(', ')})
                 VALUES (${nonId.map(() => '?').join(', ')})`,
                )
                .run(...nonId.map((c) => normalizeBackupValue(inc[c] as never)))
              bump('inserted')
              continue
            }
            const merged = mergeStudyDay(
              local as unknown as StudyDayRecord,
              inc as unknown as StudyDayRecord,
            ) as unknown as Record<string, unknown>
            const changed = nonId.filter((c) => c !== 'day' && str(merged[c]) !== str(local[c]))
            if (changed.length === 0) continue
            database
              .prepare(
                `UPDATE "study_days" SET ${changed.map((c) => `"${c}" = ?`).join(', ')} WHERE day = ?`,
              )
              .run(...changed.map((c) => normalizeBackupValue(merged[c] as never)), day)
            bump('updated')
          }
          continue
        }

        const idMap = new Map<number, number>()
        idMaps.set(table, idMap)
        const fks = foreignKeysFor(database, table)
        const uniqueSpecs = uniqueIndexesFor(database, table)

        let localRows = database.prepare(`SELECT * FROM "${table}"`).all() as Record<
          string,
          unknown
        >[]
        // One-time repair of duplicates left by earlier merges: leaf tables (nothing points at
        // them) lose rows that equal another row in every column except id. The lowest id stays.
        // No tombstone is written: a device that still holds the duplicates can re-add extras until
        // it has merged once itself. Rows identical down to the millisecond are one record here.
        if (singleIntPk && EXACT_DEDUPE_TABLES.has(table)) {
          const seenSig = new Set<string>()
          const dropIds: number[] = []
          for (const lr of localRows) {
            const sig = JSON.stringify(columns.filter((c) => c !== 'id').map((c) => lr[c] ?? null))
            if (seenSig.has(sig)) dropIds.push(Number(lr['id']))
            else seenSig.add(sig)
          }
          if (dropIds.length > 0) {
            const del = database.prepare(`DELETE FROM "${table}" WHERE id = ?`)
            for (const id of dropIds) del.run(id)
            const dropped = new Set(dropIds)
            localRows = localRows.filter((lr) => !dropped.has(Number(lr['id'])))
          }
        }
        const localById = new Map<number, Record<string, unknown>>()
        const localByNaturalKey = new Map<string, Record<string, unknown>>()

        // Keys shared by two rows (e.g. created in the same millisecond) cannot identify either
        // one: matching on them would merge two different rows into one.
        const ambiguousLocal = new Set<string>()
        const ambiguousIncoming = new Set<string>()
        const seenIncoming = new Set<string>()
        for (const ir of incomingRows) {
          const k = computeRecordNaturalKey(table, ir)
          if (!k) continue
          if (seenIncoming.has(k)) ambiguousIncoming.add(k)
          seenIncoming.add(k)
        }

        const localByAmbiguousKey = new Map<string, Record<string, unknown>[]>()
        const claimedLocal = new Set<Record<string, unknown>>()
        for (const lr of localRows) {
          if (singleIntPk && typeof lr['id'] === 'number') {
            localById.set(lr['id'], lr)
          }
          const nk = computeRecordNaturalKey(table, lr)
          if (nk) {
            if (localByNaturalKey.has(nk)) ambiguousLocal.add(nk)
            localByNaturalKey.set(nk, lr)
            const bucket = localByAmbiguousKey.get(nk) ?? []
            bucket.push(lr)
            localByAmbiguousKey.set(nk, bucket)
          }
        }

        // Prune local mutable rows that have a newer deletion tombstone
        if (!APPEND_ONLY_TABLES.has(table) && singleIntPk && tombstoneMap.size > 0) {
          const delStmt = database.prepare(`DELETE FROM "${table}" WHERE id = ?`)
          for (const lr of localRows) {
            const nk = computeRecordNaturalKey(table, lr)
            if (!nk || ambiguousLocal.has(nk)) continue
            const deletedAt = tombstoneDeletedAt(tombstoneMap, table, lr, nk)
            if (deletedAt && deletedAt > (rowTimestamp(lr) || '0')) {
              delStmt.run(Number(lr['id']))
              localById.delete(Number(lr['id']))
              localByNaturalKey.delete(nk)
              bump('tombstoned')
            }
          }
        }

        const insertWithAllCols = database.prepare(
          `INSERT INTO "${table}" (${columns.map((c) => `"${c}"`).join(', ')})
         VALUES (${columns.map(() => '?').join(', ')})`,
        )
        const nonIdCols = columns.filter((c) => c !== 'id')
        const insertAutoId =
          singleIntPk && nonIdCols.length > 0
            ? database.prepare(
                `INSERT INTO "${table}" (${nonIdCols.map((c) => `"${c}"`).join(', ')})
               VALUES (${nonIdCols.map(() => '?').join(', ')})`,
              )
            : null
        const updateById =
          singleIntPk && nonIdCols.length > 0
            ? database.prepare(
                `UPDATE "${table}"
               SET ${nonIdCols.map((c) => `"${c}" = ?`).join(', ')}
               WHERE id = ?`,
              )
            : null

        for (const rawInc of incomingRows) {
          // CAP-27: a clip made in a private window never syncs in from another device.
          if (table === 'quick_captures' && Number(rawInc['private_context']) === 1) continue
          // 1. Remap foreign keys using parent idMaps
          const remapped: Record<string, unknown> = { ...rawInc }
          for (const [col, value] of columnDefaults) {
            if (remapped[col] === undefined) remapped[col] = value
          }
          let missingParent = false
          for (const fk of fks) {
            const val = remapped[fk.fromCol]
            if (typeof val === 'number') {
              const parentMap = idMaps.get(fk.toTable)
              if (parentMap && parentMap.has(val)) {
                remapped[fk.fromCol] = parentMap.get(val)!
              } else if (fk.strictParent && fk.toTable !== table) {
                // Ensure referenced strict parent exists locally
                const parentExists = database
                  .prepare(`SELECT 1 FROM "${fk.toTable}" WHERE id = ?`)
                  .get(val)
                if (!parentExists) {
                  missingParent = true
                  break
                }
              }
            }
          }
          if (missingParent) continue
          // Card pairs are stored (smaller, larger); a remap can flip that, so restore it.
          if (table === 'interference_pairs' || table === 'interference_drills') {
            const x = remapped['card_a_id']
            const y = remapped['card_b_id']
            if (typeof x === 'number' && typeof y === 'number' && x > y) {
              remapped['card_a_id'] = y
              remapped['card_b_id'] = x
            }
          }

          const rawKey = computeRecordNaturalKey(table, rawInc)
          const computedKey = computeRecordNaturalKey(table, remapped)
          const nk =
            computedKey &&
            !ambiguousLocal.has(computedKey) &&
            !(rawKey && ambiguousIncoming.has(rawKey))
              ? computedKey
              : null

          // 2. Skip incoming mutable rows tombstoned more recently
          if (!APPEND_ONLY_TABLES.has(table) && nk) {
            const deletedAt = tombstoneDeletedAt(tombstoneMap, table, remapped, nk)
            if (deletedAt && deletedAt >= (rowTimestamp(remapped) || '0')) {
              bump('tombstoned')
              continue
            }
          }

          // 3. Match against existing local row
          let matchedLocal: Record<string, unknown> | undefined
          if (nk && localByNaturalKey.has(nk)) {
            matchedLocal = localByNaturalKey.get(nk)
          } else if (computedKey && !nk && !APPEND_ONLY_TABLES.has(table)) {
            // Shared key: pair the incoming row with an identical, not yet paired local row, so
            // re-merging the same snapshot never inserts the same-millisecond rows again.
            const sigCols = columns.filter((c) => c !== 'id')
            matchedLocal = (localByAmbiguousKey.get(computedKey) ?? []).find(
              (lr) =>
                !claimedLocal.has(lr) &&
                sigCols.every(
                  (c) =>
                    normalizeBackupValue(lr[c] as never) ===
                    normalizeBackupValue(remapped[c] as never),
                ),
            )
            if (matchedLocal) claimedLocal.add(matchedLocal)
          }
          if (!matchedLocal && uniqueSpecs.length > 0) {
            for (const spec of uniqueSpecs) {
              if (spec.columns.some((c) => remapped[c] === null || remapped[c] === undefined)) {
                continue
              }
              matchedLocal = localRows.find((lr) =>
                spec.columns.every(
                  (c) =>
                    normalizeBackupValue(lr[c] as never) ===
                    normalizeBackupValue(remapped[c] as never),
                ),
              )
              if (matchedLocal) break
            }
          }
          if (
            !matchedLocal &&
            !APPEND_ONLY_TABLES.has(table) &&
            singleIntPk &&
            typeof remapped['id'] === 'number'
          ) {
            const byId = localById.get(remapped['id'])
            if (
              byId &&
              columnSet.has('created_at') &&
              str(byId['created_at']) !== '' &&
              str(byId['created_at']) === str(remapped['created_at'])
            ) {
              matchedLocal = byId
            }
          }

          // 4a. Append-only tables: union insert if absent, never mutate existing
          if (APPEND_ONLY_TABLES.has(table)) {
            if (matchedLocal) {
              if (
                singleIntPk &&
                typeof rawInc['id'] === 'number' &&
                typeof matchedLocal['id'] === 'number'
              ) {
                idMap.set(rawInc['id'], matchedLocal['id'])
              }
              continue
            }

            if (table === 'revlog') {
              // revlog uses explicit epoch-ms primary key (not AUTOINCREMENT)
              let targetId = typeof remapped['id'] === 'number' ? remapped['id'] : Date.now()
              while (localById.has(targetId)) {
                targetId += 1
              }
              remapped['id'] = targetId
              insertWithAllCols.run(
                ...columns.map((c) => normalizeBackupValue(remapped[c] as never)),
              )
              localById.set(targetId, remapped)
              if (nk) localByNaturalKey.set(nk, remapped)
              if (typeof rawInc['id'] === 'number') idMap.set(rawInc['id'], targetId)
              if (typeof remapped['card_id'] === 'number') {
                touchedCardIds.add(remapped['card_id'])
              }
              bump('inserted')
            } else {
              const incId = typeof remapped['id'] === 'number' ? remapped['id'] : null
              if (incId !== null && !localById.has(incId)) {
                insertWithAllCols.run(
                  ...columns.map((c) => normalizeBackupValue(remapped[c] as never)),
                )
                localById.set(incId, remapped)
                if (nk) localByNaturalKey.set(nk, remapped)
                if (typeof rawInc['id'] === 'number') idMap.set(rawInc['id'], incId)
              } else if (insertAutoId) {
                const info = insertAutoId.run(
                  ...nonIdCols.map((c) => normalizeBackupValue(remapped[c] as never)),
                )
                const newId = Number(info.lastInsertRowid)
                const insertedRow = { ...remapped, id: newId }
                localById.set(newId, insertedRow)
                if (nk) localByNaturalKey.set(nk, insertedRow)
                if (typeof rawInc['id'] === 'number') idMap.set(rawInc['id'], newId)
              }
              if (table === 'revlog_undos' && typeof remapped['card_id'] === 'number') {
                touchedCardIds.add(remapped['card_id'])
              }
              bump('inserted')
            }
            continue
          }

          // 4b. Mutable tables: matched local row -> domain/LWW update
          if (table === 'tmr_cues' && matchedLocal) {
            const cardId = matchedLocal['card_id'] as number
            const awakeA = Number(matchedLocal['times_cued_awake'] ?? 0)
            const awakeB = Number(remapped['times_cued_awake'] ?? 0)
            const sleepA = Number(matchedLocal['times_cued_sleep'] ?? 0)
            const sleepB = Number(remapped['times_cued_sleep'] ?? 0)
            const lastSleepA = str(matchedLocal['last_sleep_cue_at'])
            const lastSleepB = str(remapped['last_sleep_cue_at'])
            const merged: Record<string, unknown> = {
              ...matchedLocal,
              times_cued_awake: Math.max(awakeA, awakeB),
              times_cued_sleep: Math.max(sleepA, sleepB),
              last_sleep_cue_at: (lastSleepA > lastSleepB ? lastSleepA : lastSleepB) || null,
              overnight_gain_score:
                remapped['overnight_gain_score'] ?? matchedLocal['overnight_gain_score'],
            }
            const updateCols = columns.filter((c) => c !== 'card_id')
            database
              .prepare(
                `UPDATE "tmr_cues"
               SET ${updateCols.map((c) => `"${c}" = ?`).join(', ')}
               WHERE card_id = ?`,
              )
              .run(...updateCols.map((c) => normalizeBackupValue(merged[c] as never)), cardId)
            Object.assign(matchedLocal, merged)
            bump('updated')
            continue
          }

          if (table === 'palace_3d_scenes' && matchedLocal) {
            const palaceId = matchedLocal['palace_id'] as number
            const incTs = str(remapped['updated_at'])
            const locTs = str(matchedLocal['updated_at'])
            if (incTs > locTs) {
              const updateCols = columns.filter((c) => c !== 'palace_id')
              database
                .prepare(
                  `UPDATE "palace_3d_scenes"
                 SET ${updateCols.map((c) => `"${c}" = ?`).join(', ')}
                 WHERE palace_id = ?`,
                )
                .run(...updateCols.map((c) => normalizeBackupValue(remapped[c] as never)), palaceId)
              Object.assign(matchedLocal, { ...remapped, palace_id: palaceId })
              bump('updated')
            }
            continue
          }

          if (table === 'ei_fact_states' && matchedLocal) {
            // One row per fact, keyed by fact_id: the more recently updated state wins.
            if (str(remapped['updated_at']) > str(matchedLocal['updated_at'])) {
              const factId = matchedLocal['fact_id'] as number
              const updateCols = columns.filter((c) => c !== 'fact_id')
              database
                .prepare(
                  `UPDATE "ei_fact_states" SET ${updateCols.map((c) => `"${c}" = ?`).join(', ')} WHERE fact_id = ?`,
                )
                .run(...updateCols.map((c) => normalizeBackupValue(remapped[c] as never)), factId)
              Object.assign(matchedLocal, { ...remapped, fact_id: factId })
              bump('updated')
            }
            continue
          }

          if (matchedLocal && singleIntPk && typeof matchedLocal['id'] === 'number') {
            const localId = matchedLocal['id']
            if (typeof rawInc['id'] === 'number') {
              idMap.set(rawInc['id'], localId)
            }

            if (table === 'achievements') {
              const localUnlocked = matchedLocal['unlocked_at'] as string | null
              const incUnlocked = remapped['unlocked_at'] as string | null
              if (!localUnlocked && incUnlocked && updateById) {
                const merged: Record<string, unknown> = {
                  ...matchedLocal,
                  unlocked_at: incUnlocked,
                }
                updateById.run(
                  ...nonIdCols.map((c) => normalizeBackupValue(merged[c] as never)),
                  localId,
                )
                Object.assign(matchedLocal, merged)
                bump('updated')
              }
              continue
            }

            if (table === 'mastery') {
              const localAttempts = Number(matchedLocal['attempts'] ?? 0)
              const incAttempts = Number(remapped['attempts'] ?? 0)
              const incWins =
                incAttempts > localAttempts ||
                (incAttempts === localAttempts &&
                  str(remapped['updated_at']) > str(matchedLocal['updated_at']))
              if (incWins && updateById) {
                const merged: Record<string, unknown> = {
                  ...remapped,
                  id: localId,
                  attempts: Math.max(localAttempts, incAttempts),
                  correct: Math.max(
                    Number(matchedLocal['correct'] ?? 0),
                    Number(remapped['correct'] ?? 0),
                  ),
                }
                updateById.run(
                  ...nonIdCols.map((c) => normalizeBackupValue(merged[c] as never)),
                  localId,
                )
                Object.assign(matchedLocal, merged)
                bump('updated')
              }
              continue
            }

            const incTs = rowTimestamp(remapped)
            const locTs = rowTimestamp(matchedLocal)
            if (incTs) noteConflict(table, nonIdCols, remapped, matchedLocal, incTs > locTs)
            if (incTs && incTs > locTs && updateById) {
              updateById.run(
                ...nonIdCols.map((c) => normalizeBackupValue(remapped[c] as never)),
                localId,
              )
              Object.assign(matchedLocal, { ...remapped, id: localId })
              bump('updated')
            }
            continue
          }

          // 4c. Unmatched mutable row -> insert (preserving ID if free, or remapping on collision)
          if (singleIntPk) {
            const desiredId = typeof remapped['id'] === 'number' ? remapped['id'] : null
            if (desiredId !== null && !localById.has(desiredId)) {
              insertWithAllCols.run(
                ...columns.map((c) => normalizeBackupValue(remapped[c] as never)),
              )
              localById.set(desiredId, remapped)
              localRows.push(remapped)
              if (nk) localByNaturalKey.set(nk, remapped)
              if (typeof rawInc['id'] === 'number') idMap.set(rawInc['id'], desiredId)
              bump('inserted')
            } else if (insertAutoId) {
              const info = insertAutoId.run(
                ...nonIdCols.map((c) => normalizeBackupValue(remapped[c] as never)),
              )
              const newId = Number(info.lastInsertRowid)
              const created = { ...remapped, id: newId }
              localById.set(newId, created)
              localRows.push(created)
              if (nk) localByNaturalKey.set(nk, created)
              if (typeof rawInc['id'] === 'number') idMap.set(rawInc['id'], newId)
              bump('inserted')
            }
          } else {
            // Composite PK or text PK table. A row already present under the same key is updated when
            // the incoming copy is newer (#5665); INSERT OR IGNORE alone kept the older local row for
            // every edit and reported nothing.
            const keyCols = pkCols.map((c) => c.name)
            if (keyCols.length > 0 && !APPEND_ONLY_TABLES.has(table)) {
              const keyValues = keyCols.map((c) => normalizeBackupValue(remapped[c] as never))
              const existing = database
                .prepare(
                  `SELECT * FROM "${table}" WHERE ${keyCols.map((c) => `"${c}" = ?`).join(' AND ')}`,
                )
                .get(...keyValues) as Record<string, unknown> | undefined
              if (existing) {
                const incTs = rowTimestamp(remapped)
                const locTs = rowTimestamp(existing)
                if (incTs)
                  noteConflict(table, columns, remapped, existing, isNewerStamp(incTs, locTs))
                const setCols = columns.filter((c) => !keyCols.includes(c))
                if (incTs && isNewerStamp(incTs, locTs) && setCols.length > 0) {
                  database
                    .prepare(
                      `UPDATE "${table}" SET ${setCols.map((c) => `"${c}" = ?`).join(', ')}
                     WHERE ${keyCols.map((c) => `"${c}" = ?`).join(' AND ')}`,
                    )
                    .run(
                      ...setCols.map((c) => normalizeBackupValue(remapped[c] as never)),
                      ...keyValues,
                    )
                  bump('updated')
                }
                continue
              }
            }
            const insertOrIgnore = database.prepare(
              `INSERT OR IGNORE INTO "${table}" (${columns.map((c) => `"${c}"`).join(', ')})
             VALUES (${columns.map(() => '?').join(', ')})`,
            )
            const res = insertOrIgnore.run(
              ...columns.map((c) => normalizeBackupValue(remapped[c] as never)),
            )
            if (res.changes > 0) bump('inserted')
          }
        }
      }

      // Gather active revlog histories for any card that received merged reviews
      const cardsToReplay: {
        cardId: number
        desiredRetention: number
        weights: number[] | null
        history: FsrsOptimizerRevlog[]
      }[] = []

      if (touchedCardIds.size > 0 && presentSet.has('cards') && presentSet.has('revlog')) {
        const settingsRow = presentSet.has('user_settings')
          ? (database
              .prepare('SELECT desired_retention, fsrs_weights FROM "user_settings" LIMIT 1')
              .get() as
              { desired_retention: number | null; fsrs_weights: string | null } | undefined)
          : undefined
        const globalRetention = settingsRow?.desired_retention ?? FSRS_DEFAULT_RETENTION
        let globalWeights: number[] | null = null
        if (settingsRow?.fsrs_weights) {
          try {
            globalWeights = parseFsrsWeights(JSON.parse(settingsRow.fsrs_weights))
          } catch {
            globalWeights = null
          }
        }

        const cardDeckStmt = database.prepare(
          `SELECT d.desired_retention, d.fsrs_weights
         FROM "cards" c
         JOIN "decks" d ON d.id = c.deck_id
         WHERE c.id = ?`,
        )
        const hasUndos = presentSet.has('revlog_undos')
        const historyStmt = database.prepare(
          hasUndos
            ? `SELECT r.id AS id, r.card_id AS cardId, r.rating AS rating, r.reviewed_at AS reviewedAt, r.elapsed_days AS elapsedDays
             FROM "revlog" r
             WHERE r.card_id = ?
               AND NOT EXISTS (SELECT 1 FROM "revlog_undos" u WHERE u.revlog_id = r.id)
             ORDER BY r.reviewed_at ASC, r.id ASC`
            : `SELECT r.id AS id, r.card_id AS cardId, r.rating AS rating, r.reviewed_at AS reviewedAt, r.elapsed_days AS elapsedDays
             FROM "revlog" r
             WHERE r.card_id = ?
             ORDER BY r.reviewed_at ASC, r.id ASC`,
        )

        for (const cardId of touchedCardIds) {
          const deckRow = cardDeckStmt.get(cardId) as
            { desired_retention: number | null; fsrs_weights: string | null } | undefined
          if (!deckRow) continue
          const retention = deckRow.desired_retention ?? globalRetention
          let weights = globalWeights
          if (deckRow.fsrs_weights) {
            try {
              weights = parseFsrsWeights(JSON.parse(deckRow.fsrs_weights))
            } catch {
              // keep globalWeights
            }
          }
          const history = historyStmt.all(cardId) as FsrsOptimizerRevlog[]
          if (history.length > 0) {
            cardsToReplay.push({ cardId, desiredRetention: retention, weights, history })
          }
        }
      }

      const mergeEnd = Date.now()
      for (let i = 0; i < tableStarts.length; i++) {
        const stat = statsByTable.get(tableStarts[i]!.table)
        if (!stat) continue
        const next = tableStarts[i + 1]
        stat.durationMs = Math.max(0, (next ? next.at : mergeEnd) - tableStarts[i]!.at)
      }
      const tableStats = order.filter((t) => statsByTable.has(t)).map((t) => statsByTable.get(t)!)

      return { tablesProcessed, inserted, updated, tombstoned, cardsToReplay, tableStats }
    })
    .immediate()

  // Step 2: Async FSRS-6 history replay outside SQLite transaction (Hard Rule #6)
  // Step 3: Commit replayed FSRS states in one synchronous transaction.
  //
  // The await in step 2 yields to the event loop, so a review can land on a card between the merge
  // commit and the write below (#5664). A patch built from the older history would then overwrite
  // that review's schedule while the review stays in the log. Each patch carries the history it was
  // built from, and is applied only when the card's history is still that one; a card that moved is
  // replayed again from its current history, a bounded number of times.
  const hasUndos = presentTablesHasUndos(database)
  const readHistory = (cardId: number): FsrsOptimizerRevlog[] =>
    database
      .prepare(
        hasUndos
          ? `SELECT r.id AS id, r.card_id AS cardId, r.rating AS rating, r.reviewed_at AS reviewedAt, r.elapsed_days AS elapsedDays
             FROM "revlog" r
             WHERE r.card_id = ?
               AND NOT EXISTS (SELECT 1 FROM "revlog_undos" u WHERE u.revlog_id = r.id)
             ORDER BY r.reviewed_at ASC, r.id ASC`
          : `SELECT r.id AS id, r.card_id AS cardId, r.rating AS rating, r.reviewed_at AS reviewedAt, r.elapsed_days AS elapsedDays
             FROM "revlog" r
             WHERE r.card_id = ?
             ORDER BY r.reviewed_at ASC, r.id ASC`,
      )
      .all(cardId) as FsrsOptimizerRevlog[]
  const historyKey = (history: readonly FsrsOptimizerRevlog[]): string =>
    history.map((h) => h.id).join(',')

  let rescheduledCards = 0
  let pending = syncOutcome.cardsToReplay
  // The round bound is a loop guard, not a retry policy. After round 3 a card that is still moving
  // is not written: it keeps its own pre-merge schedule, which lacks the remote reviews this merge
  // added to the log. That delays the update, it does not lose a review (the log is complete, and
  // the next merge that touches the card or an Optimize reschedule replays it). Nothing reports the
  // skip. It takes the same card graded three times inside one merge, so it is expected never to fire.
  for (let round = 0; round < 3 && pending.length > 0; round++) {
    const patches: {
      cardId: number
      builtFrom: string
      patch: NonNullable<Awaited<ReturnType<typeof rescheduleCardHistory>>>
    }[] = []
    for (const item of pending) {
      const patch = await rescheduleCardHistory(item.history, {
        desiredRetention: item.desiredRetention,
        weights: item.weights,
      })
      if (patch) patches.push({ cardId: item.cardId, builtFrom: historyKey(item.history), patch })
    }
    const moved = new Set<number>()
    if (patches.length > 0) {
      database.transaction(() => {
        const stmt = database.prepare(
          `UPDATE "cards"
           SET due = ?, stability = ?, difficulty = ?, scheduled_days = ?,
               learning_step = ?, reps = ?, lapses = ?, state = ?, last_review = ?
           WHERE id = ?`,
        )
        for (const { cardId, builtFrom, patch } of patches) {
          if (historyKey(readHistory(cardId)) !== builtFrom) {
            moved.add(cardId)
            continue
          }
          const res = stmt.run(
            patch.due,
            patch.stability,
            patch.difficulty,
            patch.scheduledDays,
            patch.learningStep,
            patch.reps,
            patch.lapses,
            patch.state,
            patch.lastReview,
            cardId,
          )
          if (res.changes > 0) rescheduledCards += 1
        }
      })()
    }
    pending = pending
      .filter((item) => moved.has(item.cardId))
      .map((item) => ({ ...item, history: readHistory(item.cardId) }))
      .filter((item) => item.history.length > 0)
  }

  return {
    tablesProcessed: syncOutcome.tablesProcessed,
    inserted: syncOutcome.inserted,
    updated: syncOutcome.updated,
    tombstoned: syncOutcome.tombstoned,
    rescheduledCards,
    tables: syncOutcome.tableStats,
  }
}

/**
 * Snapshot a row's natural key BEFORE it is deleted and return a function that records
 * its deletion tombstone. Call the returned function only after the delete succeeded.
 * Without a tombstone, a delete on one device is undone by the next sync from another
 * device that still holds the row.
 *
 * The tombstone belongs to the database the caller wrote through, so `db` is that handle:
 * the key is read from it and the tombstone is recorded in it. Passing a handle used to
 * mean "skip the tombstone entirely", which silently lost the deletion for any caller that
 * worked on a database other than the ambient one - tests, and any future code that opens
 * its own. Omitting it keeps the ambient database, which is what every route uses.
 */
export function pendingTombstone(
  table: string,
  id: number,
  /**
   * The handle the write belongs to: a database or a transaction on one. A transaction is the same
   * connection as the database it runs on, so when it carries no `$client` of its own the raw handle
   * is still the right one. Narrowing this to `LearningHubDB` was the signature being smaller than
   * its callers, and the six sites in `tasks.ts` that pass a transaction were the evidence.
   */
  db?: LearningHubDB | Transaction,
): () => void {
  let raw: RawSqliteHandle
  try {
    raw = db && '$client' in db ? (db.$client as unknown as RawSqliteHandle) : getRawDb()
  } catch {
    return () => {}
  }
  let key: string | null = null
  try {
    const row = raw.prepare(`SELECT * FROM "${table}" WHERE id = ?`).get(id) as
      Record<string, unknown> | undefined
    key = row ? computeRecordNaturalKey(table, row) : null
  } catch {
    key = null
  }
  if (!key) return () => {}
  const k = key
  return () => {
    try {
      recordDeletionTombstone(table, k, raw)
    } catch {
      // best effort: a failed tombstone must never fail the user's delete
    }
  }
}

// ─── Device-local Cloud Sync config & roster re-exports ─────────────────────

export {
  SECRET_CONFIG_KEYS,
  getSyncConfig,
  saveSyncConfig,
  upsertSyncDevice,
  touchSyncDevice,
  listSyncDevices,
  recordDeletionTombstone,
  listTombstones,
  deleteTombstone,
  type SyncProviderKind,
  type SyncConfigRecord,
  type SyncDeviceInput,
  type SyncDeviceRow,
  type SyncTombstoneRow,
} from './repos/sync-meta'

/**
 * A key an edited row is about to abandon (spec 26 LSYN-006/LSYN-020): an edit that changes a
 * natural-key field is a delete of the old key plus an insert of the new one, and a peer can only
 * follow that if the old key is tombstoned. Capture the key before the write; the returned commit
 * records the tombstone only when the key really changed, and does it best-effort like any other
 * tombstone.
 *
 * A peer that edited the same row concurrently keeps its copy: the merge prunes a row only when its
 * timestamp is older than the tombstone (see rowTimestamp), so the newer edit survives and the group
 * ends with both rows. A duplicate is recoverable; a silent delete is not.
 */
/**
 * Keys this table used before goals and commitments were keyed on columns they actually have
 * (goals on `wish`, commitments on `title` and `started_at`). Natural keys are derived locally
 * from row content and never travel on the wire, so changing the formula cannot duplicate rows.
 * Tombstones do travel, and they store the key string: a tombstone written by a device still on
 * the old formula has to keep matching, or a deleted goal comes back on the next session.
 *
 * Only keys that can name one row are listed. The old commitments key was the same literal
 * (`pledge::created:`) for every commitment, so it names nothing and is deliberately absent:
 * applying it would delete every commitment at once.
 */
export function legacyRecordNaturalKeys(table: string, row: Record<string, unknown>): string[] {
  if (table === 'goals') {
    const createdAt = str(row['created_at'])
    return createdAt ? [`title::created:${createdAt}`] : []
  }
  if (table === 'sources') {
    // Sources were keyed on title and added_at before the key carried a workspace (#3015). A
    // tombstone written by a device still on that formula has to keep matching, or a deleted
    // source comes back on the next merge.
    //
    // Only a 'local' row can be the row that tombstone names: before 716 every source was 'local',
    // so matching the old key against a tenant's row would delete a row that build never saw. A
    // row with no workspace_id is 'local' too, the column's own default.
    if ((str(row['workspace_id']) || 'local') !== 'local') return []
    const createdAt = str(row['added_at'] || row['created_at'])
    return createdAt ? [`title:${str(row['title'])}:created:${createdAt}`] : []
  }
  return []
}

/** Newest deletion tombstone for a row, under its current key and any legacy key shape. */
function tombstoneDeletedAt(
  tombstoneMap: Map<string, string>,
  table: string,
  row: Record<string, unknown>,
  key: string | null,
): string | undefined {
  let deletedAt = key ? tombstoneMap.get(`${table}::${key}`) : undefined
  for (const legacy of legacyRecordNaturalKeys(table, row)) {
    const legacyDeletedAt = tombstoneMap.get(`${table}::${legacy}`)
    if (legacyDeletedAt && (!deletedAt || legacyDeletedAt > deletedAt)) deletedAt = legacyDeletedAt
  }
  return deletedAt
}

export function pendingKeyChangeTombstone(
  table: string,
  id: number,
  database?: RawSqliteHandle,
): (updated?: Record<string, unknown>) => void {
  const raw = database ?? getRawDb()
  const keyOf = (row: Record<string, unknown> | undefined): string | null =>
    row ? computeRecordNaturalKey(table, row) : null
  const read = (): Record<string, unknown> | undefined => {
    try {
      return raw.prepare(`SELECT * FROM "${table}" WHERE id = ?`).get(id) as
        Record<string, unknown> | undefined
    } catch {
      return undefined
    }
  }
  const before = keyOf(read())
  if (!before) return () => {}
  const oldKey = before
  return (updated) => {
    // The database row is authoritative: a repo's returned object is a mapped shape (camelCase
    // fields), so a key read from it can differ from the stored one and write a tombstone for a
    // key the row never had - which would delete the row on every peer.
    const after = keyOf(read()) ?? keyOf(updated)
    if (after === null || after === oldKey) return
    try {
      recordDeletionTombstone(table, oldKey, raw)
    } catch {
      // best effort: a failed tombstone must never fail the user's edit
    }
  }
}
