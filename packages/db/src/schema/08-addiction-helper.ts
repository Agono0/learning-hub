/** Split from schema.ts — // ─── Addiction helper ─────────────────────────────────────────────────────── */

import {
  sqliteTable as table,
  index,
  integer,
  real,
  text,
  uniqueIndex,
} from 'drizzle-orm/sqlite-core'
import { sql } from 'drizzle-orm'
import { notes } from './01-content'
import type { FrictionTrigger } from '@learning-hub/core/types'

// ─── Addiction helper ───────────────────────────────────────────────────────

export const focusSessions = table(
  'focus_sessions',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    startedAt: text('started_at').notNull(),
    endedAt: text('ended_at'),
    plannedMinutes: integer('planned_minutes').notNull(),
    /**
     * The actor the block belongs to, set from the session that started it. Nullable only for rows
     * written before the column existed: a new row always carries it, and a mint refuses a null
     * because nobody can prove who owns that block. `workspaceId` is here for the same reason - the
     * mint's link binds it, and the session row is the only place the server records it.
     */
    actorId: text('actor_id'),
    workspaceId: text('workspace_id'),
    actualMinutes: real('actual_minutes'),
    type: text('type').notNull().default('pomodoro'), // pomodoro|deep|custom
    task: text('task'),
    /** #2311: the pre-session phone-protocol ticks recorded when the block began. */
    protocol: text('protocol', { mode: 'json' }).$type<Record<string, boolean>>(),
    leaks: integer('leaks').notNull().default(0), // tab-switches away (Page Visibility)
    completed: integer('completed', { mode: 'boolean' }).notNull().default(false),
    mood: integer('mood'),
    notes: text('notes'),
    mode: text('mode').notNull().default('standard'), // standard|max
    lockedUntil: text('locked_until'),
    allowlistId: integer('allowlist_id'),
    allowSnapshot: text('allow_snapshot', { mode: 'json' }).$type<{
      domains: string[]
      apps: string[]
    }>(),
    exitRequestedAt: text('exit_requested_at'),
    endedEarly: integer('ended_early', { mode: 'boolean' }).notNull().default(false),
    /** M2-03: lock state-machine phase (locked|cooldown|can_confirm|ended). */
    state: text('state'),
    /** M2-03: enforcement tier reached (owner|accessibility|windows-admin|windows-basic). */
    tier: text('tier'),
    /** M2-03: logged reason when the session ended early (PIN-gated exit). */
    exitReason: text('exit_reason'),
    /** M2-03: absolute hard-cap timestamp (ISO) — the session auto-unlocks past it. */
    hardCapAt: text('hard_cap_at'),
    /** LOK-905: wrong exit PIN attempts recorded on the row, so a restart cannot reset them. */
    exitPinFailures: integer('exit_pin_failures').notNull().default(0),
    /** LOK-905: ISO start of the attempt window the count belongs to. */
    exitPinWindowStart: text('exit_pin_window_start'),
  },
  (t) => [index('focus_started_idx').on(t.startedAt)],
)

/** User-defined allowlists for Max Focus sessions. */
export const focusAllowlists = table(
  'focus_allowlists',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    workspaceId: text('workspace_id'),
    actorId: text('actor_id'),
    name: text('name').notNull(),
    domains: text('domains', { mode: 'json' }).$type<string[]>().notNull(),
    apps: text('apps', { mode: 'json' }).$type<string[]>().notNull(),
    isDefault: integer('is_default', { mode: 'boolean' }).notNull().default(false),
    createdAt: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
    updatedAt: text('updated_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  (t) => [
    uniqueIndex('focus_allowlist_name_install_uq')
      .on(t.name)
      .where(sql`"workspace_id" IS NULL`),
    uniqueIndex('focus_allowlist_name_scope_uq')
      .on(t.workspaceId, t.name)
      .where(sql`"workspace_id" IS NOT NULL`),
  ],
)

/** Device-local bridge credentials for the companion focus extension (stripped from sync/backup). */
export const focusBridge = table('focus_bridge', {
  id: text('id').primaryKey().default('default'),
  pairingToken: text('pairing_token').notNull(),
  extensionId: text('extension_id'),
  lastHeartbeatAt: text('last_heartbeat_at'),
  updatedAt: text('updated_at')
    .notNull()
    .$defaultFn(() => new Date().toISOString()),
})

/** Friction-gate telemetry: trigger, delay, reflection text and outcome. */
export const frictionEvents = table('friction_events', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  trigger: text('trigger').$type<FrictionTrigger>().notNull(),
  delaySec: integer('delay_sec').notNull().default(10),
  reflection: text('reflection'), // "what will you do in the app?"
  proceeded: integer('proceeded', { mode: 'boolean' }).notNull().default(false),
  sessionId: integer('session_id'),
  /**
   * Who wrote the reflection (#8244). NULL means the row predates 808 and could not be attributed:
   * 808 fills it from the focus session the gate fired inside, and a row with no session - or whose
   * session carries no actor - stays NULL rather than being given to whoever is nearest.
   */
  actorId: text('actor_id'),
  createdAt: text('created_at')
    .notNull()
    .$defaultFn(() => new Date().toISOString()),
})

/** User-defined distraction apps/websites the friction gates reference. */
export const distractionApps = table(
  'distraction_apps',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    name: text('name').notNull(),
    kind: text('kind').notNull().default('app'), // app|website|habit
    createdAt: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  (t) => [uniqueIndex('distraction_name_idx').on(t.name)],
)

/** Implementation intentions: "if <condition>, then <action>" plans. */
export const ifthenPlans = table('ifthen_plans', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  condition: text('condition').notNull(), // "If it's late and I feel the urge to scroll…"
  action: text('action').notNull(), // "…then I will do 3 cards instead"
  context: text('context').notNull().default('focus'), // goal|habit|focus
  linkedId: integer('linked_id'),
  active: integer('active', { mode: 'boolean' }).notNull().default(true),
  createdAt: text('created_at')
    .notNull()
    .$defaultFn(() => new Date().toISOString()),
})

/** Named routine containers (morning/evening ritual templates). */
export const routines = table('routines', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  name: text('name').notNull(),
  createdAt: text('created_at')
    .notNull()
    .$defaultFn(() => new Date().toISOString()),
})

/** Ordered, time-boxed steps inside a routine. */
export const routineSteps = table(
  'routine_steps',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    routineId: integer('routine_id')
      .notNull()
      .references(() => routines.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    minutes: integer('minutes').notNull().default(5),
    order: integer('order').notNull().default(0),
  },
  (t) => [index('routine_steps_routine_idx').on(t.routineId)],
)

/**
 * A focus mint that was refused, and why (spec 30/ECO-407).
 *
 * A mint is the one place where a client's claim becomes money, so a refusal is a security event worth
 * keeping: the session it named, the actor that asked, and the reason. It lives here rather than on the
 * coin ledger because a zero-amount ledger row would be a lie in a money ledger and would surface in
 * the user's own export.
 */
export const focusMintRefusals = table(
  'focus_mint_refusals',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    actorId: text('actor_id').notNull(),
    sessionId: text('session_id').notNull(),
    reason: text('reason').notNull(),
    createdAt: text('created_at').notNull(),
  },
  (t) => [index('focus_mint_refusals_session_idx').on(t.sessionId)],
)
export type FocusMintRefusalRow = typeof focusMintRefusals.$inferSelect
