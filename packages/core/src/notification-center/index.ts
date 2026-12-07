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

const HHMM_RE = /^([01]\d|2[0-3]):[0-5]\d$/

/** One channel's delivery preference. Was `notificationChannelPrefSchema`. */
export interface NotificationChannelPref {
  enabled: boolean
  /** Deliver through the OS (true) or keep it in-app (false). */
  viaOs: boolean
}

/** Persisted notification policy. Was `notificationPrefsSchema`. */
export interface NotificationPrefs {
  masterEnabled: boolean
  channels: Record<string, NotificationChannelPref>
  quietHours: { enabled: boolean; start: string; end: string }
  channelHours: Record<string, { start: string; end: string }>
  dailyCap: number
  doNotDisturbUntil: string | null
  digest: { frequency: 'off' | 'hourly' | 'daily'; hour: number }
}

const DIGEST_FREQUENCIES = ['off', 'hourly', 'daily'] as const

const isPlainObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v)

const isIntIn = (v: unknown, lo: number, hi: number): v is number =>
  typeof v === 'number' && Number.isInteger(v) && v >= lo && v <= hi

const isHHMM = (v: unknown): v is string => typeof v === 'string' && HHMM_RE.test(v)

function parseChannelPrefValue(v: unknown): NotificationChannelPref | null {
  if (!isPlainObject(v)) return null
  if (typeof v.enabled !== 'boolean' || typeof v.viaOs !== 'boolean') return null
  return { enabled: v.enabled, viaOs: v.viaOs }
}

function parseChannelPrefsValue(v: unknown): Record<string, NotificationChannelPref> | null {
  if (!isPlainObject(v)) return null
  const out: Record<string, NotificationChannelPref> = {}
  for (const [id, raw] of Object.entries(v)) {
    const pref = parseChannelPrefValue(raw)
    if (!pref) return null
    out[id] = pref
  }
  return out
}

function parseQuietHoursValue(v: unknown): NotificationPrefs['quietHours'] | null {
  if (v === undefined) return { enabled: true, start: '22:00', end: '08:00' }
  if (!isPlainObject(v)) return null
  const enabled = v.enabled === undefined ? true : v.enabled
  const start = v.start === undefined ? '22:00' : v.start
  const end = v.end === undefined ? '08:00' : v.end
  if (typeof enabled !== 'boolean' || !isHHMM(start) || !isHHMM(end)) return null
  return { enabled, start, end }
}

function parseChannelHoursValue(v: unknown): Record<string, { start: string; end: string }> | null {
  if (v === undefined) return {}
  if (!isPlainObject(v)) return null
  const out: Record<string, { start: string; end: string }> = {}
  for (const [id, raw] of Object.entries(v)) {
    if (!isPlainObject(raw) || !isHHMM(raw.start) || !isHHMM(raw.end)) return null
    out[id] = { start: raw.start, end: raw.end }
  }
  return out
}

function parseDigestValue(v: unknown): NotificationPrefs['digest'] | null {
  if (v === undefined) return { frequency: 'off', hour: 9 }
  if (!isPlainObject(v)) return null
  const frequency = v.frequency === undefined ? 'off' : v.frequency
  const hour = v.hour === undefined ? 9 : v.hour
  if (typeof frequency !== 'string') return null
  if (!(DIGEST_FREQUENCIES as readonly string[]).includes(frequency)) return null
  if (!isIntIn(hour, 0, 23)) return null
  return { frequency: frequency as NotificationPrefs['digest']['frequency'], hour }
}

/**
 * Validate stored prefs. Returns null exactly where `safeParse` used to fail,
 * and applies the same defaults the schema applied, so callers see one shape.
 */
export function parseNotificationPrefsValue(raw: unknown): NotificationPrefs | null {
  if (!isPlainObject(raw)) return null
  const masterEnabled = raw.masterEnabled === undefined ? true : raw.masterEnabled
  if (typeof masterEnabled !== 'boolean') return null
  const channels = parseChannelPrefsValue(raw.channels === undefined ? {} : raw.channels)
  const quietHours = parseQuietHoursValue(raw.quietHours)
  const channelHours = parseChannelHoursValue(raw.channelHours)
  const digest = parseDigestValue(raw.digest)
  const dailyCap = raw.dailyCap === undefined ? 8 : raw.dailyCap
  if (!isIntIn(dailyCap, 1, 30)) return null
  const dnd = raw.doNotDisturbUntil === undefined ? null : raw.doNotDisturbUntil
  if (dnd !== null && (typeof dnd !== 'string' || !Number.isFinite(new Date(dnd).getTime())))
    return null
  if (!channels || !quietHours || !channelHours || !digest) return null
  return {
    masterEnabled,
    channels,
    quietHours,
    channelHours,
    dailyCap,
    doNotDisturbUntil: dnd,
    digest,
  }
}

/**
 * Compatibility shim for the two call sites that used the zod schema:
 * `defaultNotificationPrefs` in this file, and the notifications prefs route.
 * `tests/notification-prefs-differential.test.ts` pins it against the schema
 * it replaced, field by field.
 */
export const notificationPrefsSchema = {
  parse(raw: unknown): NotificationPrefs {
    const value = parseNotificationPrefsValue(raw)
    if (!value) throw new Error('invalid notification prefs')
    return value
  },
  safeParse(raw: unknown) {
    const value = parseNotificationPrefsValue(raw)
    return value
      ? { success: true as const, data: value }
      : {
          success: false as const,
          error: { issues: [{ path: [] as string[], message: 'invalid notification prefs' }] },
        }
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
   * The ledger row's own id, when the row came from the database. Optional because the shape also
   * validates entries a caller builds before writing them, and those have no id yet.
   */
  id?: number
  channel: NotificationChannelId
  title: string
  body: string
  actionUrl: string | null
  decision: DeliveryDecision
  /** ISO instant of the decision. */
  createdAt: string
}

/** Validate one ledger row. Returns null where `safeParse` used to fail. */
export function parseNotificationLogEntryValue(raw: unknown): NotificationLogEntry | null {
  if (!isPlainObject(raw)) return null
  const id = raw.id
  if (id !== undefined && !(typeof id === 'number' && Number.isInteger(id) && id >= 0)) return null
  if (
    typeof raw.channel !== 'string' ||
    !(NOTIFICATION_CHANNEL_IDS as readonly string[]).includes(raw.channel)
  )
    return null
  if (
    typeof raw.decision !== 'string' ||
    !(DELIVERY_DECISIONS as readonly string[]).includes(raw.decision)
  )
    return null
  const title = raw.title
  if (typeof title !== 'string' || title.length < 1 || title.length > 200) return null
  const body = raw.body === undefined ? '' : raw.body
  if (typeof body !== 'string' || body.length > 500) return null
  const actionUrl = raw.actionUrl === undefined ? null : raw.actionUrl
  if (actionUrl !== null && (typeof actionUrl !== 'string' || actionUrl.length > 500)) return null
  if (typeof raw.createdAt !== 'string') return null
  const out: NotificationLogEntry = {
    channel: raw.channel as NotificationChannelId,
    title,
    body,
    actionUrl,
    decision: raw.decision as DeliveryDecision,
    createdAt: raw.createdAt,
  }
  if (id !== undefined) out.id = id
  return out
}

/** Compatibility shim for callers that used the zod schema's two methods. */
export const notificationLogEntrySchema = {
  parse(raw: unknown): NotificationLogEntry {
    const value = parseNotificationLogEntryValue(raw)
    if (!value) throw new Error('invalid notification log entry')
    return value
  },
  safeParse(raw: unknown) {
    const value = parseNotificationLogEntryValue(raw)
    return value
      ? { success: true as const, data: value }
      : {
          success: false as const,
          error: { issues: [{ path: [] as string[], message: 'invalid notification log entry' }] },
        }
  },
}
