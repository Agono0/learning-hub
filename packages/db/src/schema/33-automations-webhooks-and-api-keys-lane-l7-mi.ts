/** Split from schema.ts — // ─── Automations, webhooks and API keys (lane L7, migrations 100-102) ──────── */

import {
  sqliteTable as table,
  index,
  integer,
  primaryKey,
  text,
  uniqueIndex,
} from 'drizzle-orm/sqlite-core'

// ─── Automations, webhooks and API keys (lane L7, migrations 100-102) ────────
// All of these are device-local (sync.ts SKIP_TABLES): rules and runs belong to the
// server that runs them, and secrets and key hashes must never travel in a sync bundle.

/** One automation rule (AUE-001): one trigger, conditions, ordered actions, an owner. */
/**
 * Automation runs the plan's monthly quota refused (AUE-009 rules 5 to 7). A drop is not a run: the
 * quota counts run rows (rule 8), so a refused run that wrote one would count itself. The row keeps
 * what was dropped and why, and gives "tell the owner once per period" something to count.
 */
export const automationRunDrops = table(
  'automation_run_drops',
  {
    id: text('id').primaryKey(),
    workspaceId: text('workspace_id').notNull(),
    ruleId: text('rule_id').notNull(),
    runKey: text('run_key').notNull(),
    /** The meter window the drop belongs to, ISO start of the calendar month. */
    periodStart: text('period_start').notNull(),
    /** Why it was dropped, in the vocabulary the banner reads. */
    reason: text('reason').$type<'plan_quota'>().notNull(),
    /** Which refusal: over the cap, or a cap the plan's limit table could not give. */
    code: text('code').$type<'over_cap' | 'limit_unreadable'>().notNull().default('over_cap'),
    createdAt: integer('created_at').notNull(),
  },
  (t) => [
    index('automation_run_drops_workspace_idx').on(t.workspaceId, t.periodStart),
    uniqueIndex('automation_run_drops_key_idx').on(t.runKey),
  ],
)
export type AutomationRunDropRow = typeof automationRunDrops.$inferSelect

export const automationRules = table(
  'automation_rules',
  {
    id: text('id').primaryKey(),
    workspaceId: text('workspace_id').notNull(),
    ownerId: text('owner_id').notNull(),
    name: text('name').notNull(),
    description: text('description').notNull().default(''),
    enabled: integer('enabled', { mode: 'boolean' }).notNull(),
    pausedReason: text('paused_reason'),
    autoPause: integer('auto_pause', { mode: 'boolean' }).notNull().default(true),
    /** Trigger kind, copied out of the JSON so the dispatcher can index on it. */
    triggerKind: text('trigger_kind').notNull(),
    /** Event name for event triggers, empty otherwise. Indexed with the kind. */
    triggerEvent: text('trigger_event').notNull().default(''),
    trigger: text('trigger', { mode: 'json' }).$type<Record<string, unknown>>().notNull(),
    conditions: text('conditions', { mode: 'json' }).$type<Record<string, unknown>[]>().notNull(),
    actions: text('actions', { mode: 'json' }).$type<Record<string, unknown>[]>().notNull(),
    /** Last schedule slot handled, so an outage yields one catch-up fire (AUE-002 rule 5). */
    lastSlotAt: integer('last_slot_at'),
    /** Which template made this rule, for explanation only (AUA-003 rule 8). Null when authored. */
    templateId: text('template_id'),
    templateVersion: integer('template_version'),
    /** When a person last re-armed the rule; older failed runs no longer count (AFN-002 rule 3). */
    streakResetAt: integer('streak_reset_at'),
    createdAt: integer('created_at').notNull(),
    updatedAt: integer('updated_at').notNull(),
    deletedAt: integer('deleted_at'),
  },
  (t) => [
    index('automation_rules_workspace_idx').on(t.workspaceId, t.deletedAt),
    index('automation_rules_trigger_idx').on(t.triggerKind, t.triggerEvent, t.enabled),
  ],
)
export type AutomationRuleRow = typeof automationRules.$inferSelect

/**
 * A date watcher fire that happened (ADT-001). The key (rule, response, day) makes a fire
 * once-only per response per date; an edited date is a different day, so it re-arms.
 */
export const automationDateFires = table(
  'automation_date_fires',
  {
    ruleId: text('rule_id').notNull(),
    responseId: text('response_id').notNull(),
    day: text('day').notNull(),
    firedAt: integer('fired_at').notNull(),
  },
  (t) => [primaryKey({ columns: [t.ruleId, t.responseId, t.day] })],
)

/** One run of one rule. `run_key` is unique, so a replayed event cannot run twice. */
export const automationRuns = table(
  'automation_runs',
  {
    id: text('id').primaryKey(),
    ruleId: text('rule_id')
      .notNull()
      .references(() => automationRules.id),
    workspaceId: text('workspace_id').notNull(),
    runKey: text('run_key').notNull(),
    sourceId: text('source_id').notNull(),
    status: text('status').notNull(),
    /** 'live' for a triggered run, 'backfill' for a one-time history run (ARH-001 rule 3). */
    kind: text('kind').notNull().default('live'),
    depth: integer('depth').notNull().default(0),
    attempt: integer('attempt').notNull().default(1),
    nextAttemptAt: integer('next_attempt_at'),
    steps: text('steps', { mode: 'json' }).$type<Record<string, unknown>[]>().notNull(),
    /** The rendered actions, kept so a retry replays exactly what was planned. Local only. */
    plan: text('plan', { mode: 'json' }).$type<Record<string, unknown>[]>().notNull().default([]),
    error: text('error'),
    startedAt: integer('started_at').notNull(),
    finishedAt: integer('finished_at'),
  },
  (t) => [
    uniqueIndex('automation_runs_key_idx').on(t.runKey),
    index('automation_runs_rule_idx').on(t.ruleId, t.startedAt),
    index('automation_runs_retry_idx').on(t.status, t.nextAttemptAt),
  ],
)
export type AutomationRunRow = typeof automationRuns.$inferSelect

/**
 * A notice to a rule's owner (AFN-001): the rule keeps failing, or the engine paused it.
 * One per rule, kind and failing streak (unique index), carrying an error CLASS and the
 * action type, never a response body or an action payload.
 */
export const automationNotices = table(
  'automation_notices',
  {
    id: text('id').primaryKey(),
    ruleId: text('rule_id').notNull(),
    workspaceId: text('workspace_id').notNull(),
    ownerId: text('owner_id').notNull(),
    /** 'failing' at the notice threshold, 'paused' when the engine pauses the rule. */
    kind: text('kind').$type<'failing' | 'paused'>().notNull(),
    streakKey: text('streak_key').notNull(),
    errorClass: text('error_class').notNull(),
    actionType: text('action_type').notNull(),
    failures: integer('failures').notNull(),
    createdAt: integer('created_at').notNull(),
    dismissedAt: integer('dismissed_at'),
  },
  (t) => [
    uniqueIndex('automation_notices_streak_idx').on(t.ruleId, t.kind, t.streakKey),
    index('automation_notices_owner_idx').on(t.ownerId, t.dismissedAt),
  ],
)
export type AutomationNoticeRow = typeof automationNotices.$inferSelect

/** A workspace export bundle (15.84). The zip lives in `bytesB64` until the download expires. */
export const exportBundles = table(
  'export_bundles',
  {
    id: text('id').primaryKey(),
    workspaceId: text('workspace_id').notNull(),
    createdBy: text('created_by').notNull(),
    kind: text('kind').$type<'manual' | 'scheduled'>().notNull(),
    createdAt: integer('created_at').notNull(),
    expiresAt: integer('expires_at').notNull(),
    expiredAt: integer('expired_at'),
    pinned: integer('pinned', { mode: 'boolean' }).notNull().default(false),
    sizeBytes: integer('size_bytes').notNull(),
    manifest: text('manifest', { mode: 'json' }).$type<Record<string, unknown>>().notNull(),
    bytesB64: text('bytes_b64'),
  },
  (t) => [index('export_bundles_workspace_idx').on(t.workspaceId, t.createdAt)],
)
export type ExportBundleRow = typeof exportBundles.$inferSelect

/** The one schedule of a workspace's full export (15.84 SCX-001). */
export const exportSchedules = table('export_schedules', {
  workspaceId: text('workspace_id').primaryKey(),
  cadence: text('cadence').$type<'weekly' | 'monthly'>().notNull(),
  weekday: integer('weekday'),
  dayOfMonth: integer('day_of_month'),
  hour: integer('hour').notNull(),
  timeZone: text('time_zone').notNull(),
  enabled: integer('enabled', { mode: 'boolean' }).notNull(),
  armedAt: integer('armed_at').notNull(),
  lastSlotAt: integer('last_slot_at'),
  consecutiveFailedRuns: integer('consecutive_failed_runs').notNull().default(0),
  pausedReason: text('paused_reason'),
  createdBy: text('created_by').notNull(),
  updatedAt: integer('updated_at').notNull(),
})
export type ExportScheduleRow = typeof exportSchedules.$inferSelect

/** One handled slot of a schedule: ok with its bundle, or failed with a reason class. */
export const exportScheduleRuns = table(
  'export_schedule_runs',
  {
    id: text('id').primaryKey(),
    workspaceId: text('workspace_id').notNull(),
    slotAt: integer('slot_at').notNull(),
    ranAt: integer('ran_at').notNull(),
    status: text('status').$type<'ok' | 'failed'>().notNull(),
    attempts: integer('attempts').notNull(),
    bundleId: text('bundle_id'),
    reasonClass: text('reason_class'),
  },
  (t) => [index('export_schedule_runs_ws_idx').on(t.workspaceId, t.slotAt)],
)
export type ExportScheduleRunRow = typeof exportScheduleRuns.$inferSelect
/**
 * An in-app message from a rule's `send_notification` step. Kept until the owner dismisses
 * it. Title and body are the rendered text the author wrote, capped before they are stored.
 */
export const automationMessages = table(
  'automation_messages',
  {
    id: text('id').primaryKey(),
    ruleId: text('rule_id').notNull(),
    workspaceId: text('workspace_id').notNull(),
    ownerId: text('owner_id').notNull(),
    title: text('title').notNull(),
    body: text('body').notNull(),
    createdAt: integer('created_at').notNull(),
    dismissedAt: integer('dismissed_at'),
  },
  (t) => [
    index('automation_messages_owner_idx').on(t.ownerId, t.dismissedAt),
    index('automation_messages_rule_idx').on(t.ruleId, t.createdAt),
  ],
)
export type AutomationMessageRow = typeof automationMessages.$inferSelect

/** Pull-side event stream (WHK-005): every webhook-visible event, with a retention window. */
export const hubEvents = table(
  'hub_events',
  {
    id: text('id').primaryKey(),
    workspaceId: text('workspace_id').notNull(),
    type: text('type').notNull(),
    data: text('data', { mode: 'json' }).$type<unknown>().notNull(),
    createdAt: integer('created_at').notNull(),
  },
  (t) => [index('hub_events_workspace_idx').on(t.workspaceId, t.createdAt, t.id)],
)
export type HubEventRow = typeof hubEvents.$inferSelect

/** A webhook endpoint (WHK-001). Secrets are sealed; no read path returns them. */
export const webhookEndpoints = table(
  'webhook_endpoints',
  {
    id: text('id').primaryKey(),
    workspaceId: text('workspace_id').notNull(),
    url: text('url').notNull(),
    secretEnc: text('secret_enc').notNull(),
    secretPrevEnc: text('secret_prev_enc'),
    secretPrevExpiresAt: integer('secret_prev_expires_at'),
    events: text('events', { mode: 'json' }).$type<string[]>().notNull(),
    enabled: integer('enabled', { mode: 'boolean' }).notNull(),
    allowLoopback: integer('allow_loopback', { mode: 'boolean' }).notNull().default(false),
    failureCount: integer('failure_count').notNull().default(0),
    failingSince: integer('failing_since'),
    failureThreshold: integer('failure_threshold'),
    disabledAt: integer('disabled_at'),
    disabledReason: text('disabled_reason'),
    lastDeliveryAt: integer('last_delivery_at'),
    lastFailureReason: text('last_failure_reason'),
    createdAt: integer('created_at').notNull(),
  },
  (t) => [index('webhook_endpoints_workspace_idx').on(t.workspaceId)],
)
export type WebhookEndpointRow = typeof webhookEndpoints.$inferSelect

/** One attempt at delivering one event to one endpoint (WHK-003). */
export const webhookDeliveries = table(
  'webhook_deliveries',
  {
    id: text('id').primaryKey(),
    endpointId: text('endpoint_id')
      .notNull()
      .references(() => webhookEndpoints.id),
    eventId: text('event_id').notNull(),
    deliveryKey: text('delivery_key').notNull(),
    attempt: integer('attempt').notNull(),
    status: text('status').notNull(),
    responseStatus: integer('response_status'),
    durationMs: integer('duration_ms'),
    isTest: integer('is_test', { mode: 'boolean' }).notNull().default(false),
    nextAttemptAt: integer('next_attempt_at'),
    body: text('body'),
    createdAt: integer('created_at').notNull(),
  },
  (t) => [
    index('webhook_deliveries_endpoint_idx').on(t.endpointId, t.createdAt),
    index('webhook_deliveries_retry_idx').on(t.status, t.nextAttemptAt),
  ],
)
export type WebhookDeliveryRow = typeof webhookDeliveries.$inferSelect

/** A per-install random key that seals webhook secrets at rest. Never synced. */
export const installSecrets = table('install_secrets', {
  name: text('name').primaryKey(),
  value: text('value').notNull(),
  createdAt: integer('created_at').notNull(),
})

/** A workspace API key (PAPI-002). Only a prefix and a hash are stored. */
export const apiKeys = table(
  'api_keys',
  {
    id: text('id').primaryKey(),
    workspaceId: text('workspace_id').notNull(),
    principalId: text('principal_id').notNull(),
    label: text('label').notNull(),
    prefix: text('prefix').notNull(),
    hash: text('hash').notNull(),
    scopes: text('scopes', { mode: 'json' }).$type<string[]>().notNull(),
    expiresAt: integer('expires_at'),
    lastUsedAt: integer('last_used_at'),
    lastUsedRoute: text('last_used_route'),
    createdAt: integer('created_at').notNull(),
    revokedAt: integer('revoked_at'),
  },
  (t) => [
    uniqueIndex('api_keys_prefix_idx').on(t.prefix),
    index('api_keys_workspace_idx').on(t.workspaceId, t.revokedAt),
  ],
)
export type ApiKeyRow = typeof apiKeys.$inferSelect
/** Streak pauses (migration 080). Whole day keys, inclusive; `habitId` null covers every streak. */
export const streakPauses = table(
  'streak_pauses',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    habitId: integer('habit_id'),
    startDate: text('start_date').notNull(),
    endDate: text('end_date').notNull(),
    createdDate: text('created_date').notNull(),
    createdAt: integer('created_at').notNull(),
    deletedAt: integer('deleted_at'),
  },
  (t) => [index('streak_pauses_range_idx').on(t.deletedAt, t.startDate, t.endDate)],
)
export type StreakPauseRow = typeof streakPauses.$inferSelect

/** Subscribed calendar feeds (migration 081). `url` may hold a secret; show `urlDisplay`. */
export const calendarFeeds = table(
  'calendar_feeds',
  {
    id: text('id').primaryKey(),
    name: text('name').notNull(),
    url: text('url').notNull(),
    urlDisplay: text('url_display').notNull(),
    enabled: integer('enabled', { mode: 'boolean' }).notNull().default(true),
    lastOkAt: text('last_ok_at'),
    lastError: text('last_error'),
    failCount: integer('fail_count').notNull().default(0),
    lastAttemptAt: text('last_attempt_at'),
    createdAt: integer('created_at').notNull(),
    deletedAt: integer('deleted_at'),
  },
  (t) => [index('calendar_feeds_active_idx').on(t.deletedAt, t.enabled)],
)
export type CalendarFeedRow = typeof calendarFeeds.$inferSelect
