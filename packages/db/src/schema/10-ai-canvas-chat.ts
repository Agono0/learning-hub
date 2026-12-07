/** Split from schema.ts — // ─── AI, canvas, chat ─────────────────────────────────────────────────────── */

import { sqliteTable as table, integer, real, text } from 'drizzle-orm/sqlite-core'
import type { AIProvider } from '@learning-hub/core/types'
import type { LearnerProfile } from '@learning-hub/core/learner-profile/index'

// ─── AI, canvas, chat ───────────────────────────────────────────────────────

export const userSettings = table('user_settings', {
  id: text('id').primaryKey().default('default'),
  aiProvider: text('ai_provider').$type<AIProvider>().notNull().default('none'),
  aiModel: text('ai_model'),
  aiBaseUrl: text('ai_base_url'),
  aiApiKey: text('ai_api_key'),
  /** JSON object of extra HTTP headers for the 'custom-endpoint' provider, e.g. {"Authorization":"Bearer …"}. */
  aiHeaders: text('ai_headers'),
  desiredRetention: real('desired_retention').notNull().default(0.9),
  /** Optional personalized 21-parameter FSRS-6 weight vector; null uses FSRS-6 defaults. */
  fsrsWeights: text('fsrs_weights', { mode: 'json' }).$type<number[]>(),
  sessionMinutes: integer('session_minutes').notNull().default(25),
  /**
   * Study capacity per weekday (migration 353, PLN-126): seven entries, Sunday first, each a
   * wall-clock `{startMinute, endMinute}` or null for a day with no capacity.
   */
  studyHours: text('study_hours', { mode: 'json' })
    .$type<({ startMinute: number; endMinute: number } | null)[]>()
    .notNull()
    .default([
      { startMinute: 540, endMinute: 1260 },
      { startMinute: 540, endMinute: 1260 },
      { startMinute: 540, endMinute: 1260 },
      { startMinute: 540, endMinute: 1260 },
      { startMinute: 540, endMinute: 1260 },
      { startMinute: 540, endMinute: 1260 },
      { startMinute: 540, endMinute: 1260 },
    ]),
  /** Exam-prep reviews per day: a separate budget from study hours (PLN-126 rule 3). */
  reviewCeiling: integer('review_ceiling').notNull().default(30),
  theme: text('theme').notNull().default('dark'),
  /** Tactile feedback (grading, session boundaries). Sensory features must be opt-out — calm by default. */
  hapticsEnabled: integer('haptics_enabled', { mode: 'boolean' }).notNull().default(true),
  /** Single printable key shortcuts, only ever active with a selection or a list focused (PGS-305). */
  singleKeyShortcuts: integer('single_key_shortcuts', { mode: 'boolean' }).notNull().default(true),
  detoxWizard: text('detox_wizard', { mode: 'json' })
    .$type<Record<string, boolean>>()
    .notNull()
    .default({}),
  /** Learner profile from onboarding (traits + archetype + applied-knob snapshot); migration 030. */
  learnerProfile: text('learner_profile', { mode: 'json' }).$type<LearnerProfile>(),
  valuesAffirmation: text('values_affirmation'), // Cohen & Sherman onboarding exercise
  dailyLoopState: text('daily_loop_state', { mode: 'json' })
    .$type<Record<string, boolean>>()
    .notNull()
    .default({}),
  onboardingCompleted: integer('onboarding_completed', { mode: 'boolean' })
    .notNull()
    .default(false),
  /** Notification Center policy JSON (per-channel enable/OS, quiet hours, cap, DND). */
  notificationPrefs: text('notification_prefs', { mode: 'json' })
    .$type<Record<string, unknown>>()
    .notNull()
    .default({}),
  remindersEnabled: integer('reminders_enabled', { mode: 'boolean' }).notNull().default(true),
  remindersQuietStart: text('reminders_quiet_start').notNull().default('22:00'),
  remindersQuietEnd: text('reminders_quiet_end').notNull().default('08:00'),
  remindersDailyCap: integer('reminders_daily_cap').notNull().default(3),
  /** Daily review target the Today review ring fills to (spec 06/DSG-40302). */
  reviewTarget: integer('review_target').notNull().default(20),
  remindersKinds: text('reminders_kinds', { mode: 'json' })
    .$type<string[]>()
    .notNull()
    .default(['daily_review', 'streak_saver', 'break_reminder', 'curriculum_nudge']),
  sidebarCollapsedGroups: text('sidebar_collapsed_groups', { mode: 'json' }).$type<string[]>(),
  updatedAt: text('updated_at')
    .notNull()
    .$defaultFn(() => new Date().toISOString()),
})

/** Freeform spatial canvases: draggable items + edges persisted as JSON. */
export const canvases = table('canvases', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  title: text('title').notNull(),
  scope: text('scope').notNull().default('free'), // free|course|idea
  scopeId: integer('scope_id'),
  items: text('items', { mode: 'json' }).$type<unknown[]>().notNull().default([]),
  edges: text('edges', { mode: 'json' }).$type<unknown[]>().notNull().default([]),
  updatedAt: text('updated_at')
    .notNull()
    .$defaultFn(() => new Date().toISOString()),
})

/** AI chat transcripts (tutor/feynman/council/brainwrite) with hints used. */
export const chatSessions = table('chat_sessions', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  kind: text('kind').notNull(), // tutor|feynman|council|brainwrite
  contextType: text('context_type'), // lesson|concept|idea|deck
  contextId: integer('context_id'),
  title: text('title'),
  messages: text('messages', { mode: 'json' }).$type<unknown[]>().notNull().default([]),
  score: text('score', { mode: 'json' }).$type<Record<string, unknown>>(), // feynman grading result
  hintsUsed: integer('hints_used').notNull().default(0), // mastery signal
  createdAt: text('created_at')
    .notNull()
    .$defaultFn(() => new Date().toISOString()),
})
