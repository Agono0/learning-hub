/**
 * Learning HUB — Notification Center policy (pure, runtime-neutral).
 *
 * The user-managed gate between "something happened" and "the OS buzzed".
 * Every OS notification in the app funnels through {@link evaluateDelivery},
 * which consults the user's channel choices, quiet hours, one-click Do-Not-
 * Disturb and the daily cap — in that order — and returns an honest decision
 * with a reason we can show in the history feed ("suppressed: quiet hours").
 *
 * Why a separate layer from the reminder planner (`reminders/`): reminders
 * decide *what* deserves attention; this layer decides *how it may be
 * delivered right now* — for reminders AND timer alerts AND achievements.
 * Policy is pure so every host (web, native worker, CLI) enforces the exact
 * same rules, and the history feed can be generated deterministically.
 *
 * Respect research: interruptions carry a resumption cost of ~23 minutes
 * (Leroy 2009), so quiet hours + DND default to protecting evening wind-down,
 * and caps prevent notification fatigue (Pielot et al. 2014, "productivity
 * interrupts attention"). The user always wins: every suppression reason is
 * inspectable, never hidden.
 */

import { localDayKey } from '../streaks'
import { isQuietHours } from '../reminders'

/* ------------------------------------------------------------------ */
/* Channel catalog — the user-facing vocabulary of what can notify.    */
/* ------------------------------------------------------------------ */

export const NOTIFICATION_CHANNEL_IDS = [
  'review_due',
  'streak_saver',
  'break_reminder',
  'curriculum_nudge',
  'idea_resurface',
  'friction_checkin',
  'exam_countdown',
  'focus_complete',
  'break_complete',
  'max_focus',
  'achievement',
  'league',
  'form_responses',
  'collab_mention',
  'collab_reply',
  'collab_resolution',
  'collab_access_granted',
  'collab_access_removed',
  'collab_assignment',
  'collab_review_request',
  'capture_waiting',
  // LMS-194: a message a teacher posts to a whole course goes through the same gate as every other
  // notice, on its own channel, so "why did I not get this" has a row in the log.
  'course_announcement',
  // SUB-1: the renewal date, the trial's two mails, the resume after a pause and the end of a
  // cancelled period all arrive on one channel, because they are one question: when does the money
  // next move, and does it still.
  'billing_renewal',
] as const

export type NotificationChannelId = (typeof NOTIFICATION_CHANNEL_IDS)[number]

/** Grouping for the center UI (calm: grouped lists beat flat walls). */
export const NOTIFICATION_CATEGORIES = [
  'reviews',
  'focus',
  'curriculum',
  'forms',
  'system',
  'collab',
] as const

export type NotificationCategory = (typeof NOTIFICATION_CATEGORIES)[number]

export interface NotificationChannelDef {
  id: NotificationChannelId
  title: string
  /** One sentence: when does this fire? Shown under the channel toggle. */
  description: string
  category: NotificationCategory
  /** Ships enabled? (additive channels can default off for existing users) */
  defaultEnabled: boolean
  /** Delivery surface when enabled: OS notification vs in-app toast only. */
  defaultViaOs: boolean
}

/**
 * Channel catalog. Display order = category order, calmest first within
 * category. `focus_complete`/`break_complete` are the timer's voices (see
 * docs/native focus timer); `achievement` is deliberately default-off —
 * celebrating should never buzz a phone unsolicited.
 */
export const NOTIFICATION_CHANNELS: Readonly<
  Record<NotificationChannelId, NotificationChannelDef>
> = {
  review_due: {
    id: 'review_due',
    title: 'Reviews due',
    description: 'Your daily spaced-repetition queue is ready.',
    category: 'reviews',
    defaultEnabled: true,
    defaultViaOs: true,
  },
  streak_saver: {
    id: 'streak_saver',
    title: 'Streak saver',
    description: 'A gentle evening warning before your streak is at risk.',
    category: 'reviews',
    defaultEnabled: true,
    defaultViaOs: true,
  },
  break_reminder: {
    id: 'break_reminder',
    title: 'Break time',
    description: 'Suggests a break after a long continuous focus stretch.',
    category: 'focus',
    defaultEnabled: true,
    defaultViaOs: true,
  },
  focus_complete: {
    id: 'focus_complete',
    title: 'Focus timer finished',
    description:
      'Fires the moment a focus session completes — even when the app is in the background.',
    category: 'focus',
    defaultEnabled: true,
    defaultViaOs: true,
  },
  break_complete: {
    id: 'break_complete',
    title: 'Break over',
    description: 'Nudges you back when a scheduled break ends.',
    category: 'focus',
    defaultEnabled: true,
    defaultViaOs: true,
  },
  max_focus: {
    id: 'max_focus',
    title: 'Max Focus lock',
    description:
      'Fires when a Max Focus lock engages and when it unlocks — timer, PIN exit, battery or tamper (M2-31).',
    category: 'focus',
    defaultEnabled: true,
    defaultViaOs: true,
  },
  curriculum_nudge: {
    id: 'curriculum_nudge',
    title: 'Curriculum nudge',
    description: 'A course you have not touched in a while.',
    category: 'curriculum',
    defaultEnabled: true,
    defaultViaOs: true,
  },
  idea_resurface: {
    id: 'idea_resurface',
    title: 'Idea resurfacing',
    description: 'Resurfaces a decayed idea or note for deliberate reconsideration.',
    category: 'curriculum',
    defaultEnabled: false,
    defaultViaOs: false,
  },
  exam_countdown: {
    id: 'exam_countdown',
    title: 'Exam countdown',
    description: 'Milestone warnings as an exam approaches.',
    category: 'curriculum',
    defaultEnabled: true,
    defaultViaOs: true,
  },
  friction_checkin: {
    id: 'friction_checkin',
    title: 'Friction check-in',
    description: 'A check-in after catching repeated distractions.',
    category: 'system',
    defaultEnabled: false,
    defaultViaOs: false,
  },
  achievement: {
    id: 'achievement',
    title: 'Achievements',
    description: 'Celebrate streaks, badges and milestones.',
    category: 'system',
    defaultEnabled: false,
    defaultViaOs: true,
  },
  form_responses: {
    id: 'form_responses',
    title: 'Form responses',
    description: 'A digest (or one note each, if you choose) when a form of yours gets responses.',
    category: 'forms',
    defaultEnabled: true,
    defaultViaOs: false,
  },
  capture_waiting: {
    id: 'capture_waiting',
    title: 'Captures waiting',
    description: 'A count when shared captures are waiting to send, or a share could not be sent.',
    category: 'system',
    defaultEnabled: true,
    defaultViaOs: true,
  },
  course_announcement: {
    id: 'course_announcement',
    title: 'Course announcements',
    description: 'A message from a teacher to everyone enrolled in a course you take.',
    category: 'curriculum',
    defaultEnabled: true,
    defaultViaOs: true,
  },
  billing_renewal: {
    id: 'billing_renewal',
    title: 'Subscription dates',
    description:
      'The renewal date before a charge, the two trial reminders, the resume after a pause and the end of a cancelled period.',
    category: 'system',
    defaultEnabled: true,
    defaultViaOs: false,
  },
  league: {
    id: 'league',
    title: 'League results',
    description: 'Round wins, promotions and relegations in your study leagues.',
    category: 'system',
    defaultEnabled: true,
    defaultViaOs: false,
  },
  collab_mention: {
    id: 'collab_mention',
    title: 'Mentions',
    description: 'Someone mentions you in a comment on a page you can read.',
    category: 'collab',
    defaultEnabled: true,
    defaultViaOs: true,
  },
  collab_reply: {
    id: 'collab_reply',
    title: 'Comment replies',
    description: 'Someone replies in a comment thread you are part of.',
    category: 'collab',
    defaultEnabled: true,
    defaultViaOs: false,
  },
  collab_resolution: {
    id: 'collab_resolution',
    title: 'Thread resolutions',
    description: 'A comment thread you are part of is resolved or reopened.',
    category: 'collab',
    defaultEnabled: true,
    defaultViaOs: false,
  },
  collab_access_granted: {
    id: 'collab_access_granted',
    title: 'Access granted',
    description: 'You are given access to a page or workspace.',
    category: 'collab',
    defaultEnabled: true,
    defaultViaOs: false,
  },
  collab_access_removed: {
    id: 'collab_access_removed',
    title: 'Access removed',
    description: 'Your access to a page or workspace is removed.',
    category: 'collab',
    defaultEnabled: true,
    defaultViaOs: false,
  },
  collab_assignment: {
    id: 'collab_assignment',
    title: 'Assignments',
    description: 'A comment assigns you something to do.',
    category: 'collab',
    defaultEnabled: true,
    defaultViaOs: true,
  },
  collab_review_request: {
    id: 'collab_review_request',
    title: 'Review requests',
    description: 'Someone asks you to review a page.',
    category: 'collab',
    defaultEnabled: true,
    defaultViaOs: true,
  },
}

/** Reminder-planner kinds → notification-center channels (1:1 where they overlap). */
export const REMINDER_KIND_TO_CHANNEL = {
  daily_review: 'review_due',
  streak_saver: 'streak_saver',
  break_reminder: 'break_reminder',
  curriculum_nudge: 'curriculum_nudge',
  idea_resurface: 'idea_resurface',
  friction_checkin: 'friction_checkin',
  exam_countdown: 'exam_countdown',
} as const satisfies Partial<Record<string, NotificationChannelId>>

/* ------------------------------------------------------------------ */
/* Prefs schema — persisted as JSON in user_settings.notification_prefs */
/* ------------------------------------------------------------------ */

const HHMM_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/

/** One validation problem: the field it belongs to, and what is wrong with it. */
export interface NotificationIssue {
  path: (string | number)[]
  message: string
}

function isPlainObject(raw: unknown): raw is Record<string, unknown> {
  return typeof raw === 'object' && raw !== null && !Array.isArray(raw)
}

function readBool(
  raw: Record<string, unknown>,
  key: string,
  fallback: boolean,
  path: (string | number)[],
  issues: NotificationIssue[],
): boolean {
  const value = raw[key]
  if (value === undefined) return fallback
  if (typeof value !== 'boolean') {
    issues.push({ path: [...path, key], message: 'Expected a boolean' })
    return fallback
  }
  return value
}

function readHhmm(
  raw: Record<string, unknown>,
  key: string,
  fallback: string,
  path: (string | number)[],
  issues: NotificationIssue[],
): string {
  const value = raw[key]
  if (value === undefined) return fallback
  if (typeof value !== 'string' || !HHMM_PATTERN.test(value)) {
    issues.push({ path: [...path, key], message: 'Must be HH:MM (24-hour)' })
    return fallback
  }
  return value
}

export interface NotificationChannelPref {
  enabled: boolean
  /** Deliver through the OS (true) or keep it in-app (false). */
  viaOs: boolean
}

function validateChannelPref(
  raw: unknown,
  path: (string | number)[],
  issues: NotificationIssue[],
): NotificationChannelPref {
  if (!isPlainObject(raw)) {
    issues.push({ path, message: 'Expected an object' })
    return { enabled: false, viaOs: false }
  }
  const pref: NotificationChannelPref = {
    enabled: readBool(raw, 'enabled', false, path, issues),
    viaOs: readBool(raw, 'viaOs', false, path, issues),
  }
  if (raw.enabled === undefined) {
    issues.push({ path: [...path, 'enabled'], message: 'Required' })
  }
  if (raw.viaOs === undefined) {
    issues.push({ path: [...path, 'viaOs'], message: 'Required' })
  }
  return pref
}

export interface NotificationQuietHours {
  enabled: boolean
  start: string
  end: string
}

export interface NotificationChannelHours {
  start: string
  end: string
}

export interface NotificationDigestPrefs {
  frequency: 'off' | 'hourly' | 'daily'
  /** Local hour a daily digest lands at. */
  hour: number
}

export interface NotificationPrefs {
  /** Master switch - off means the app never contacts the OS for anything. */
  masterEnabled: boolean
  channels: Record<string, NotificationChannelPref>
  quietHours: NotificationQuietHours
  /**
   * Optional allowed-hours window per channel (NTF-006). It only narrows the
   * day: the global quiet hours still apply on top of it.
   */
  channelHours: Record<string, NotificationChannelHours>
  /** Max OS notifications per calendar day, across all channels. */
  dailyCap: number
  /** ISO timestamp: while now < until, suppress everything (one-click silence). */
  doNotDisturbUntil: string | null
  /** The collaboration digest (spec 09 COL-039): off until the person turns it on. */
  digest: NotificationDigestPrefs
}

/**
 * Validate stored prefs. Every field has the default the schema gave it, so a
 * prefs object written by an older build still parses; a field that is present
 * but wrong fails the whole parse, which is what `parseNotificationPrefs` wants
 * (it falls back to the catalog defaults).
 */
export function validateNotificationPrefs(
  raw: unknown,
): { data: NotificationPrefs } | { issues: NotificationIssue[] } {
  if (!isPlainObject(raw)) {
    return { issues: [{ path: [], message: 'Expected an object' }] }
  }
  const issues: NotificationIssue[] = []

  const masterEnabled = readBool(raw, 'masterEnabled', true, [], issues)

  const channels: Record<string, NotificationChannelPref> = {}
  if (raw.channels === undefined) {
    // default({}) - nothing to read
  } else if (!isPlainObject(raw.channels)) {
    issues.push({ path: ['channels'], message: 'Expected an object' })
  } else {
    for (const [id, value] of Object.entries(raw.channels)) {
      channels[id] = validateChannelPref(value, ['channels', id], issues)
    }
  }

  let quietHours: NotificationQuietHours = { enabled: true, start: '22:00', end: '08:00' }
  if (raw.quietHours === undefined) {
    // the default spells out every field, so it needs no parsing
  } else if (!isPlainObject(raw.quietHours)) {
    issues.push({ path: ['quietHours'], message: 'Expected an object' })
  } else {
    quietHours = {
      enabled: readBool(raw.quietHours, 'enabled', true, ['quietHours'], issues),
      start: readHhmm(raw.quietHours, 'start', '22:00', ['quietHours'], issues),
      end: readHhmm(raw.quietHours, 'end', '08:00', ['quietHours'], issues),
    }
  }

  const channelHours: Record<string, NotificationChannelHours> = {}
  if (raw.channelHours === undefined) {
    // default({})
  } else if (!isPlainObject(raw.channelHours)) {
    issues.push({ path: ['channelHours'], message: 'Expected an object' })
  } else {
    for (const [id, value] of Object.entries(raw.channelHours)) {
      if (!isPlainObject(value)) {
        issues.push({ path: ['channelHours', id], message: 'Expected an object' })
        continue
      }
      const start = value.start
      const end = value.end
      if (typeof start !== 'string' || !HHMM_PATTERN.test(start)) {
        issues.push({ path: ['channelHours', id, 'start'], message: 'Must be HH:MM (24-hour)' })
        continue
      }
      if (typeof end !== 'string' || !HHMM_PATTERN.test(end)) {
        issues.push({ path: ['channelHours', id, 'end'], message: 'Must be HH:MM (24-hour)' })
        continue
      }
      channelHours[id] = { start, end }
    }
  }

  let dailyCap = 8
  if (raw.dailyCap !== undefined) {
    const value = raw.dailyCap
    if (typeof value !== 'number' || !Number.isInteger(value)) {
      issues.push({ path: ['dailyCap'], message: 'Expected an integer' })
    } else if (value < 1 || value > 30) {
      issues.push({ path: ['dailyCap'], message: 'Number must be between 1 and 30' })
    } else {
      dailyCap = value
    }
  }

  let doNotDisturbUntil: string | null = null
  if (raw.doNotDisturbUntil !== undefined) {
    const value = raw.doNotDisturbUntil
    if (value === null) {
      doNotDisturbUntil = null
    } else if (typeof value !== 'string' || !Number.isFinite(new Date(value).getTime())) {
      issues.push({ path: ['doNotDisturbUntil'], message: 'Must be an ISO timestamp' })
    } else {
      doNotDisturbUntil = value
    }
  }

  let digest: NotificationDigestPrefs = { frequency: 'off', hour: 9 }
  if (raw.digest === undefined) {
    // the default spells out every field
  } else if (!isPlainObject(raw.digest)) {
    issues.push({ path: ['digest'], message: 'Expected an object' })
  } else {
    const frequency = raw.digest.frequency ?? 'off'
    if (frequency !== 'off' && frequency !== 'hourly' && frequency !== 'daily') {
      issues.push({ path: ['digest', 'frequency'], message: 'Expected off, hourly or daily' })
    }
    let hour = 9
    if (raw.digest.hour !== undefined) {
      const value = raw.digest.hour
      if (typeof value !== 'number' || !Number.isInteger(value) || value < 0 || value > 23) {
        issues.push({ path: ['digest', 'hour'], message: 'Number must be between 0 and 23' })
      } else {
        hour = value
      }
    }
    digest = { frequency: frequency as NotificationDigestPrefs['frequency'], hour }
  }

  if (issues.length > 0) return { issues }
  return {
    data: {
      masterEnabled,
      channels,
      quietHours,
      channelHours,
      dailyCap,
      doNotDisturbUntil,
      digest,
    },
  }
}

/** The `safeParse` / `parse` shape the callers use, satisfied without zod. */
export const notificationPrefsSchema = {
  safeParse(
    raw: unknown,
  ):
    | { success: true; data: NotificationPrefs }
    | { success: false; error: { issues: readonly NotificationIssue[] } } {
    const parsed = validateNotificationPrefs(raw)
    if ('issues' in parsed) return { success: false, error: { issues: parsed.issues } }
    return { success: true, data: parsed.data }
  },
  parse(raw: unknown): NotificationPrefs {
    const parsed = validateNotificationPrefs(raw)
    if ('issues' in parsed) {
      const first = parsed.issues[0]
      throw new Error(`Invalid notification prefs at ${first.path.join('.') || '<root>'}`)
    }
    return parsed.data
  },
}

/** Build the default prefs from the catalog (single source of truth). */
export function defaultNotificationPrefs(): NotificationPrefs {
  return notificationPrefsSchema.parse({
    channels: Object.fromEntries(
      NOTIFICATION_CHANNEL_IDS.map((id) => [
        id,
        {
          enabled: NOTIFICATION_CHANNELS[id].defaultEnabled,
          viaOs: NOTIFICATION_CHANNELS[id].defaultViaOs,
        },
      ]),
    ),
  })
}

/**
 * Parse stored prefs with hardening: unknown channel ids are dropped (older
 * catalogs), missing ids fall back to catalog defaults, invalid input falls
 * back to defaults. The user's customizations survive partial schema drift.
 */
export function parseNotificationPrefs(raw: unknown): NotificationPrefs {
  const defaults = defaultNotificationPrefs()
  const parsed = notificationPrefsSchema.safeParse(raw)
  if (!parsed.success) return defaults
  const merged = { ...parsed.data, channels: { ...defaults.channels, ...parsed.data.channels } }
  const cleanChannels: Record<string, NotificationChannelPref> = {}
  for (const id of NOTIFICATION_CHANNEL_IDS) {
    cleanChannels[id] = merged.channels[id] ?? defaults.channels[id]!
  }
  return { ...merged, channels: cleanChannels }
}

/** Channel pref with catalog default applied. */
export function channelPref(
  prefs: NotificationPrefs,
  id: NotificationChannelId,
): NotificationChannelPref {
  return (
    prefs.channels[id] ?? {
      enabled: NOTIFICATION_CHANNELS[id].defaultEnabled,
      viaOs: NOTIFICATION_CHANNELS[id].defaultViaOs,
    }
  )
}

/* ------------------------------------------------------------------ */
/* Delivery decisions — the single gate every OS notification passes.  */
/* ------------------------------------------------------------------ */

export const DELIVERY_DECISIONS = [
  'deliver',
  'suppress_master',
  'suppress_dnd',
  'suppress_quiet_hours',
  'suppress_channel',
  'suppress_channel_hours',
  'suppress_cap',
] as const

export type DeliveryDecision = (typeof DELIVERY_DECISIONS)[number]

/** Human-readable reasons for the history feed (never hidden from the user). */
export const DELIVERY_DECISION_REASON: Record<DeliveryDecision, string> = {
  deliver: 'Delivered',
  suppress_master: 'Notifications are turned off',
  suppress_dnd: 'Do not disturb was active',
  suppress_quiet_hours: 'Quiet hours (sleep protected)',
  suppress_channel: 'You turned this channel off',
  suppress_channel_hours: "Outside this channel's allowed hours",
  suppress_cap: 'Daily notification cap reached',
}

/** Facts the gate needs about the current moment. */
export interface DeliveryContext {
  now?: string | Date
  /** OS deliveries already made today, across all channels. */
  deliveredToday: number
}

/** Pure gate: decide how one notification for one channel is delivered. */
export function evaluateDelivery(
  channelId: NotificationChannelId,
  prefs: NotificationPrefs,
  ctx: DeliveryContext,
): DeliveryDecision {
  if (!prefs.masterEnabled) return 'suppress_master'
  if (prefs.doNotDisturbUntil) {
    const now = ctx.now ?? new Date()
    const until = new Date(prefs.doNotDisturbUntil)
    if (Number.isFinite(until.getTime()) && now < until) return 'suppress_dnd'
  }
  // Order: master, do-not-disturb, channel, quiet hours, cap. NTF-001 rule 1 lists quiet hours
  // before the channel switch, but the shipped order (pinned by a test) reports "you turned this
  // channel off" when both apply, which is the honest reason. Kept; see docs/settings-calendar-appearance.md.
  const pref = channelPref(prefs, channelId)
  if (!pref.enabled) return 'suppress_channel'
  if (prefs.quietHours.enabled) {
    const now = ctx.now ?? new Date()
    const hhmm = extractHHMM(now)
    if (isQuietHours(hhmm, prefs.quietHours.start, prefs.quietHours.end))
      return 'suppress_quiet_hours'
  }
  // Per-channel allowed hours only narrow the day (NTF-006); an equal start and end means no limit.
  const hours = prefs.channelHours?.[channelId]
  if (hours && hours.start !== hours.end) {
    const hhmm = extractHHMM(ctx.now ?? new Date())
    if (!isQuietHours(hhmm, hours.start, hours.end)) return 'suppress_channel_hours'
  }
  if (ctx.deliveredToday >= prefs.dailyCap) return 'suppress_cap'
  return 'deliver'
}

/**
 * Whether this channel's enabled deliveries go through the OS (`viaOs`) or
 * stay in-app. Suppressed deliveries never surface at all.
 */
export function deliverViaOs(prefs: NotificationPrefs, channelId: NotificationChannelId): boolean {
  return channelPref(prefs, channelId).viaOs
}

/** Extract local "HH:MM" from a Date/ISO string (same semantics as reminders). */
export function extractHHMM(dateOrIso: string | Date): string {
  const d = typeof dateOrIso === 'string' ? new Date(dateOrIso) : dateOrIso
  const hours = String(d.getHours()).padStart(2, '0')
  const minutes = String(d.getMinutes()).padStart(2, '0')
  return `${hours}:${minutes}`
}

/* ------------------------------------------------------------------ */
/* Do-Not-Disturb presets — one-click calm.                            */
/* ------------------------------------------------------------------ */

export const DND_PRESETS = ['1h', '3h', 'until_tomorrow_morning'] as const

export type DndPreset = (typeof DND_PRESETS)[number]

/**
 * Compute the DND deadline for a preset. `until_tomorrow_morning` extends to
 * the *next* occurrence of the quiet-hours end time (defaults to 08:00 when
 * quiet hours are disabled), so "silence until tomorrow morning" always lands
 * after sleep, never mid-morning-of-the-same-day.
 */
export function nextDndUntil(
  preset: DndPreset,
  now: string | Date = new Date(),
  quietEnd = '08:00',
): string {
  const base = typeof now === 'string' ? new Date(now) : now
  if (preset === '1h') return new Date(base.getTime() + 60 * 60 * 1000).toISOString()
  if (preset === '3h') return new Date(base.getTime() + 3 * 60 * 60 * 1000).toISOString()

  const [endH, endM] = quietEnd.split(':').map(Number)
  const tomorrowEnd = new Date(base)
  tomorrowEnd.setDate(tomorrowEnd.getDate() + 1)
  tomorrowEnd.setHours(endH ?? 8, endM ?? 0, 0, 0)
  return tomorrowEnd.toISOString()
}

/** Remaining DND milliseconds (0 when inactive) — for the center's countdown. */
export function dndRemainingMs(prefs: NotificationPrefs, now: string | Date = new Date()): number {
  if (!prefs.doNotDisturbUntil) return 0
  const until = new Date(prefs.doNotDisturbUntil).getTime()
  const nowMs = (typeof now === 'string' ? new Date(now) : now).getTime()
  return Number.isFinite(until) ? Math.max(0, until - nowMs) : 0
}

/**
 * Local calendar-day bounds as ISO instants, given the client's
 * `Date#getTimezoneOffset()` semantics (minutes to ADD to local time to get
 * UTC; negative east of UTC). Used by the daily-cap counter so "today" means
 * the user's today, not the server's.
 */
export function localDayBoundsIso(
  offsetMinutes = 0,
  now: string | Date = new Date(),
): { dayStartIso: string; dayEndIso: string; dayKey: string } {
  const d = typeof now === 'string' ? new Date(now) : now
  // dayKey = the local wall-clock date (same math as streaks.localDayKey).
  const dayKey = localDayKey(d, offsetMinutes)
  // Real instant of local midnight = shifted 00:00Z shifted back by the offset.
  const dayStartMs = new Date(`${dayKey}T00:00:00.000Z`).getTime() + offsetMinutes * 60_000
  return {
    dayStartIso: new Date(dayStartMs).toISOString(),
    dayEndIso: new Date(dayStartMs + 24 * 60 * 60 * 1000).toISOString(),
    dayKey,
  }
}

/* ------------------------------------------------------------------ */
/* Append-only delivery ledger row shape (history feed / search).      */
/* ------------------------------------------------------------------ */

export interface NotificationLogEntry {
  /**
   * The ledger row's own id, when the row came from the database. Optional because the schema also
   * validates entries a caller builds before writing them, and those have no id yet.
   */
  id?: number
  channel: (typeof NOTIFICATION_CHANNEL_IDS)[number]
  title: string
  body: string
  actionUrl: string | null
  decision: (typeof DELIVERY_DECISIONS)[number]
  /** ISO instant of the decision. */
  createdAt: string
}

/** Validate one ledger row. Non-strict, as the schema was: unknown keys are dropped. */
export function validateNotificationLogEntry(
  raw: unknown,
): { data: NotificationLogEntry } | { issues: NotificationIssue[] } {
  if (!isPlainObject(raw)) {
    return { issues: [{ path: [], message: 'Expected an object' }] }
  }
  const issues: NotificationIssue[] = []
  const id = raw.id
  if (id !== undefined && (typeof id !== 'number' || !Number.isInteger(id) || id < 0)) {
    issues.push({ path: ['id'], message: 'Expected a non-negative integer' })
  }
  const channel = raw.channel
  if (
    typeof channel !== 'string' ||
    !(NOTIFICATION_CHANNEL_IDS as readonly string[]).includes(channel)
  ) {
    issues.push({ path: ['channel'], message: 'Unknown notification channel' })
  }
  const title = raw.title
  if (typeof title !== 'string' || title.length < 1 || title.length > 200) {
    issues.push({ path: ['title'], message: 'Expected a string of 1 to 200 characters' })
  }
  let body = ''
  if (raw.body !== undefined) {
    if (typeof raw.body !== 'string' || raw.body.length > 500) {
      issues.push({ path: ['body'], message: 'Expected a string of at most 500 characters' })
    } else {
      body = raw.body
    }
  }
  let actionUrl: string | null = null
  if (raw.actionUrl !== undefined) {
    if (raw.actionUrl === null) {
      actionUrl = null
    } else if (typeof raw.actionUrl !== 'string' || raw.actionUrl.length > 500) {
      issues.push({ path: ['actionUrl'], message: 'Expected a string of at most 500 characters' })
    } else {
      actionUrl = raw.actionUrl
    }
  }
  const decision = raw.decision
  if (
    typeof decision !== 'string' ||
    !(DELIVERY_DECISIONS as readonly string[]).includes(decision)
  ) {
    issues.push({ path: ['decision'], message: 'Unknown delivery decision' })
  }
  if (typeof raw.createdAt !== 'string') {
    issues.push({ path: ['createdAt'], message: 'Expected a string' })
  }
  if (issues.length > 0) return { issues }
  const data: NotificationLogEntry = {
    channel: channel as NotificationLogEntry['channel'],
    title: title as string,
    body,
    actionUrl,
    decision: decision as NotificationLogEntry['decision'],
    createdAt: raw.createdAt as string,
  }
  if (typeof id === 'number') data.id = id
  return { data }
}

/** The `safeParse` / `parse` shape the handlers and the repo already use. */
export const notificationLogEntrySchema = {
  safeParse(
    raw: unknown,
  ):
    | { success: true; data: NotificationLogEntry }
    | { success: false; error: { issues: readonly NotificationIssue[] } } {
    const parsed = validateNotificationLogEntry(raw)
    if ('issues' in parsed) return { success: false, error: { issues: parsed.issues } }
    return { success: true, data: parsed.data }
  },
  parse(raw: unknown): NotificationLogEntry {
    const parsed = validateNotificationLogEntry(raw)
    if ('issues' in parsed) {
      const first = parsed.issues[0]
      throw new Error(`Invalid notification log entry at ${first.path.join('.') || '<root>'}`)
    }
    return parsed.data
  },
}
