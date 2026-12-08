/**
 * The full delivery gate (NTF-001 to NTF-010).
 *
 * `evaluateDelivery` in `index.ts` stays the small pure check every caller
 * already uses. This module wraps it with everything the spec adds around
 * it, still pure and still deterministic for a given input:
 *
 * - a named zone for "what time is it" (CAL-004), instead of the server's
 *   own clock zone;
 * - per-channel allowed hours that only ever narrow the day (NTF-006);
 * - the time-sensitive class that may skip the daily cap and nothing else
 *   (NTF-005);
 * - the OS permission fallback to an in-app item, counted separately
 *   (NTF-008);
 * - snooze and its re-delivery, which counts once toward the cap (NTF-009);
 * - the cap summary item, created once per day (NTF-004);
 * - the suppression history feed and its retention sweep (NTF-002);
 * - deep links per channel with a dead-target answer (NTF-010).
 *
 * Fixed order of checks, first failure names the decision:
 *   master, do-not-disturb, channel switch, quiet hours, channel hours, cap.
 * NTF-001 rule 1 lists quiet hours before the channel switch. The shipped
 * gate (and its test) put the channel switch first so that a channel the user
 * turned off says "you turned this channel off" even at night. That order is
 * kept and written down here so it is a decision, not an accident.
 */
import {
  DELIVERY_DECISION_REASON,
  NOTIFICATION_CHANNEL_IDS,
  channelPref,
  type DeliveryDecision,
  type NotificationChannelId,
  type NotificationLogEntry,
  type NotificationPrefs,
  DND_PRESETS,
  type DndPreset,
} from './index'
import { isQuietHours } from '../reminders'
import {
  addDaysToDayKey,
  dayKeyInZone,
  diffDayKeys,
  hhmmInZone,
  instantFromWall,
  parseDayKey,
} from '../time-prefs'

/* ---------------------------------------------------------------------- */
/* Channel policy: time-sensitive, frequency, transparency, deep links     */
/* ---------------------------------------------------------------------- */

export interface ChannelPolicy {
  /**
   * May skip the daily cap. Never skips master, do-not-disturb, the channel
   * switch or quiet hours. Whether any channel should be flagged is an open
   * product decision (NTF-005 rule 4), so every shipped channel is false.
   */
  timeSensitive: boolean
  /**
   * Catalog key: what this channel sends. The same sentence the channel's own registry entry
   * carries (`notif.channel.<id>.description`), so the panel and the toggle row cannot describe one
   * channel two ways and a translator has one string to keep true.
   */
  descriptionKey: string
  /** Catalog key: the most it can send, matching the enforced cadence. */
  maxFrequencyKey: string
  /** Catalog key: one plain sentence about what is lost when it is off. */
  offConsequenceKey: string
}

const policy = (id: NotificationChannelId): ChannelPolicy => ({
  timeSensitive: false,
  descriptionKey: `notif.channel.${id}.description`,
  maxFrequencyKey: `notifications.channel.${id}.maxFrequency`,
  offConsequenceKey: `notifications.channel.${id}.offConsequence`,
})

/** Policy for every channel. Built from the id list so a new channel cannot ship without one. */
export const CHANNEL_POLICY: Readonly<Record<NotificationChannelId, ChannelPolicy>> =
  Object.fromEntries(NOTIFICATION_CHANNEL_IDS.map((id) => [id, policy(id)])) as Record<
    NotificationChannelId,
    ChannelPolicy
  >

/** Route a notification opens, by channel. First path segment is checked against real routes in tests. */
export const CHANNEL_DEEP_LINK: Readonly<Record<NotificationChannelId, string>> = {
  review_due: '/review',
  streak_saver: '/review',
  break_reminder: '/focus',
  curriculum_nudge: '/curriculum',
  idea_resurface: '/ideas',
  friction_checkin: '/focus',
  exam_countdown: '/exam-prep',
  focus_complete: '/focus',
  break_complete: '/focus',
  max_focus: '/focus',
  achievement: '/metrics',
  league: '/leagues',
  form_responses: '/forms',
  // A capture waiting to send, or a share that failed, opens the inbox with the item selected.
  capture_waiting: '/inbox',
  // A subscription date opens the billing screen, which is where the period end and the renewal live.
  billing_renewal: '/billing',
  // A course announcement opens the courses page, where the announcement itself stays listed.
  course_announcement: '/courses',
  // Collaboration channels (spec 09 COL-021) all open the comment inbox, which groups them.
  collab_mention: '/comments',
  collab_reply: '/comments',
  collab_resolution: '/comments',
  collab_access_granted: '/comments',
  collab_access_removed: '/comments',
  collab_assignment: '/comments',
  collab_review_request: '/comments',
}

/** A deep link for a channel, with an optional target id carried as a query parameter. */
export function buildDeepLink(
  channel: NotificationChannelId,
  targetId?: string | number | null,
): string {
  const base = CHANNEL_DEEP_LINK[channel]
  if (targetId === undefined || targetId === null || targetId === '') return base
  return `${base}?target=${encodeURIComponent(String(targetId))}`
}

export type DeepLinkOutcome =
  | { kind: 'open'; href: string }
  /** The target is gone or no longer visible: open a named empty state with a way back, never a blank page. */
  | { kind: 'dead-target'; channel: NotificationChannelId; fallbackHref: string }

/**
 * Resolve a tap. `targetExists` answers for the channel's target id (a
 * deleted or revoked item returns false). With no target id the channel's
 * landing route always opens.
 */
export function resolveDeepLink(
  channel: NotificationChannelId,
  targetId: string | number | null | undefined,
  targetExists: (channel: NotificationChannelId, id: string) => boolean,
): DeepLinkOutcome {
  if (targetId === undefined || targetId === null || targetId === '') {
    return { kind: 'open', href: buildDeepLink(channel) }
  }
  if (targetExists(channel, String(targetId))) {
    return { kind: 'open', href: buildDeepLink(channel, targetId) }
  }
  return { kind: 'dead-target', channel, fallbackHref: CHANNEL_DEEP_LINK[channel] }
}

/* ---------------------------------------------------------------------- */
/* Gate                                                                    */
/* ---------------------------------------------------------------------- */

export type OsPermission = 'granted' | 'denied' | 'prompt' | 'unsupported'
export type DeliverySurface = 'os' | 'in_app' | 'none'

export interface GateContext {
  now: Date
  /** IANA zone whose wall clock quiet hours and the day boundary use. */
  zone: string
  /** Hour the user's day starts at, 0 to 6. */
  dayStartHour?: number
  /** OS deliveries already made today. */
  osToday: number
  /** In-app fallback deliveries already made today, counted separately. */
  inAppToday: number
  /** Per-device OS permission, read at delivery time and never stored as a pref. */
  osPermission: OsPermission
  /** True when this is the re-delivery of a snoozed item. */
  isSnoozeRedelivery?: boolean
  /** Replaces the shipped policy table. Tests and experiments only. */
  policy?: Partial<Record<NotificationChannelId, Partial<ChannelPolicy>>>
}

export interface GateResult {
  decision: DeliveryDecision
  /** Where an item goes. `none` for every suppression. */
  surface: DeliverySurface
  /** The plain sentence the history feed shows. */
  reason: string
  /** True when this delivery adds one to the day's cap counter. */
  countsTowardCap: boolean
  /** Badge for the channel row, when the device cannot use the OS. */
  badge: 'in_app_only_device' | null
  /** True when the item may be snoozed (NTF-009 rule 4). */
  snoozable: boolean
}

function policyFor(ctx: GateContext, channel: NotificationChannelId): ChannelPolicy {
  return { ...CHANNEL_POLICY[channel], ...(ctx.policy?.[channel] ?? {}) }
}

/** True when `hhmm` is inside the allowed window. A window with start equal to end is ignored. */
export function insideAllowedHours(hhmm: string, start: string, end: string): boolean {
  if (start === end) return true
  return isQuietHours(hhmm, start, end)
}

function suppressed(decision: DeliveryDecision, snoozable: boolean): GateResult {
  return {
    decision,
    surface: 'none',
    reason: DELIVERY_DECISION_REASON[decision],
    countsTowardCap: false,
    badge: null,
    snoozable,
  }
}

/**
 * Decide one notification. Pure: the same prefs, channel and context always
 * give the same answer, which is what makes the table test possible.
 */
export function evaluateGate(
  channel: NotificationChannelId,
  prefs: NotificationPrefs,
  ctx: GateContext,
): GateResult {
  const pol = policyFor(ctx, channel)
  const snoozable = !pol.timeSensitive
  if (!prefs.masterEnabled) return suppressed('suppress_master', snoozable)
  if (prefs.doNotDisturbUntil) {
    const until = new Date(prefs.doNotDisturbUntil).getTime()
    if (Number.isFinite(until) && ctx.now.getTime() < until) {
      return suppressed('suppress_dnd', snoozable)
    }
  }
  const pref = channelPref(prefs, channel)
  if (!pref.enabled) return suppressed('suppress_channel', snoozable)
  const hhmm = hhmmInZone(ctx.now, ctx.zone)
  if (
    prefs.quietHours.enabled &&
    isQuietHours(hhmm, prefs.quietHours.start, prefs.quietHours.end)
  ) {
    return suppressed('suppress_quiet_hours', snoozable)
  }
  const hours = prefs.channelHours?.[channel]
  if (hours && !insideAllowedHours(hhmm, hours.start, hours.end)) {
    return suppressed('suppress_channel_hours', snoozable)
  }

  // Surface: an OS item needs OS permission on this device. Without it the item stays in the app.
  const wantsOs = pref.viaOs
  const usesOs = wantsOs && ctx.osPermission === 'granted'
  const badge = wantsOs && !usesOs ? ('in_app_only_device' as const) : null
  const counter = usesOs ? ctx.osToday : ctx.inAppToday

  // A snooze re-delivery was already counted once and is never blocked by the cap now.
  const bypassCap = pol.timeSensitive || ctx.isSnoozeRedelivery === true
  if (!bypassCap && counter >= prefs.dailyCap) return suppressed('suppress_cap', snoozable)

  return {
    decision: 'deliver',
    surface: usesOs ? 'os' : 'in_app',
    reason: DELIVERY_DECISION_REASON.deliver,
    // Only the first delivery of a snoozed item counts. Time-sensitive items still count, they just may exceed the cap.
    countsTowardCap: ctx.isSnoozeRedelivery !== true,
    badge,
    snoozable,
  }
}

/* ---------------------------------------------------------------------- */
/* Cap rules                                                               */
/* ---------------------------------------------------------------------- */

/**
 * The daily cap. The old per-user column defaulted to 3 while the prefs
 * schema defaults to 8. The prefs value wins everywhere and the legacy column
 * is ignored, so there is one cap and one default (NTF-004 rule 4). The
 * legacy value is only read to seed prefs for a user who never saved any.
 */
export function resolveDailyCap(
  prefs: Pick<NotificationPrefs, 'dailyCap'> | null,
  legacy?: number | null,
): number {
  if (prefs) return prefs.dailyCap
  if (typeof legacy === 'number' && Number.isInteger(legacy) && legacy >= 1 && legacy <= 30)
    return legacy
  return 8
}

/** The day's stored quiet-hours source: the prefs object wins, legacy columns only seed a missing one. */
export function resolveQuietHours(
  prefs: Pick<NotificationPrefs, 'quietHours'> | null,
  legacy?: { start?: string | null; end?: string | null } | null,
): NotificationPrefs['quietHours'] {
  if (prefs) return prefs.quietHours
  const ok = (v: unknown): v is string =>
    typeof v === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(v)
  return {
    enabled: true,
    start: ok(legacy?.start) ? legacy!.start! : '22:00',
    end: ok(legacy?.end) ? legacy!.end! : '08:00',
  }
}

export type CapSummaryAction =
  | { kind: 'none' }
  /** First held item of the day: add one summary item. */
  | { kind: 'create'; dayKey: string; held: number }
  /** Later held items change the count on the same item. They never add another. */
  | { kind: 'update'; dayKey: string; held: number }

/**
 * Plan the cap summary item. `summaryDayKey` is the day the existing summary
 * item was created for (null when there is none). One summary per day.
 */
export function planCapSummary(
  heldToday: number,
  dayKey: string,
  summaryDayKey: string | null,
): CapSummaryAction {
  if (heldToday <= 0) return { kind: 'none' }
  if (summaryDayKey === dayKey) return { kind: 'update', dayKey, held: heldToday }
  return { kind: 'create', dayKey, held: heldToday }
}

/** Held-by-cap entries from today's log, for the summary count. */
export function countHeldByCap(
  entries: readonly Pick<NotificationLogEntry, 'decision' | 'createdAt'>[],
  dayKey: string,
  zone: string,
  dayStartHour = 0,
): number {
  return entries.filter(
    (e) =>
      e.decision === 'suppress_cap' &&
      dayKeyInZone(new Date(e.createdAt), zone, dayStartHour) === dayKey,
  ).length
}

/* ---------------------------------------------------------------------- */
/* Snooze                                                                  */
/* ---------------------------------------------------------------------- */

export const SNOOZE_PRESETS = DND_PRESETS
export type SnoozePreset = DndPreset

/**
 * When a snoozed item comes back. `until_tomorrow_morning` lands on the end
 * of quiet hours in the user's zone (08:00 by default), the next day, using
 * wall-clock time so a daylight change never shifts it by an hour.
 */
export function snoozeUntil(
  preset: SnoozePreset,
  now: Date,
  zone: string,
  quietEnd = '08:00',
  dayStartHour = 0,
): Date {
  if (preset === '1h') return new Date(now.getTime() + 60 * 60_000)
  if (preset === '3h') return new Date(now.getTime() + 3 * 60 * 60_000)
  const today = dayKeyInZone(now, zone, dayStartHour)
  const tomorrow = parseDayKey(addDaysToDayKey(today, 1))!
  const [h, m] = quietEnd.split(':').map(Number)
  return instantFromWall(zone, tomorrow.year, tomorrow.month, tomorrow.day, h ?? 8, m ?? 0)
}

/** Snooze is unavailable on time-sensitive items (NTF-009 rule 4). */
export function canSnooze(
  channel: NotificationChannelId,
  overrides?: GateContext['policy'],
): boolean {
  const pol = { ...CHANNEL_POLICY[channel], ...(overrides?.[channel] ?? {}) }
  return !pol.timeSensitive
}

export interface SnoozeRecord {
  logId: number
  channel: NotificationChannelId
  until: string
  /** Set once the re-delivery ran, so an item snoozes and returns at most once per snooze. */
  redeliveredAt: string | null
}

/** Snoozed items due for re-delivery now, oldest first. */
export function dueSnoozes(records: readonly SnoozeRecord[], now: Date): SnoozeRecord[] {
  return records
    .filter((r) => r.redeliveredAt === null && new Date(r.until).getTime() <= now.getTime())
    .sort((a, b) => a.until.localeCompare(b.until))
}

/* ---------------------------------------------------------------------- */
/* Suppression history                                                     */
/* ---------------------------------------------------------------------- */

/** Rows keep this long, then are deleted. The UI states it. */
export const SUPPRESSION_RETENTION_DAYS = 30

export interface FeedRow {
  channel: NotificationChannelId
  title: string
  at: string
  /**
   * Why the item was held, as the code the gate decided with.
   *
   * It used to carry a finished English sentence beside this code, built from
   * `DELIVERY_DECISION_REASON`, and the feed printed the sentence on a page translated around it. The
   * words are the panel's now: the row crosses the wire with the code, and the surface that shows it
   * words it in the reader's language. Nothing else read the sentence.
   */
  decision: DeliveryDecision
}

export interface FeedDay {
  dayKey: string
  rows: FeedRow[]
}

/** The instant before which rows are swept. */
export function retentionCutoff(now: Date, days = SUPPRESSION_RETENTION_DAYS): Date {
  return new Date(now.getTime() - days * 86_400_000)
}

/**
 * The "why did I not get X" feed. Delivered items are not in it. Rows older
 * than the retention are left out (and the caller deletes them). Days follow
 * the user's zone and day start; newest day and newest row first.
 */
export function buildSuppressionFeed(
  entries: readonly NotificationLogEntry[],
  now: Date,
  zone: string,
  dayStartHour = 0,
): FeedDay[] {
  const cutoff = retentionCutoff(now).getTime()
  const days = new Map<string, FeedRow[]>()
  for (const e of entries) {
    if (e.decision === 'deliver') continue
    const t = new Date(e.createdAt).getTime()
    if (!Number.isFinite(t) || t < cutoff) continue
    const key = dayKeyInZone(new Date(t), zone, dayStartHour)
    const rows = days.get(key) ?? []
    rows.push({
      channel: e.channel,
      title: e.title,
      at: e.createdAt,
      decision: e.decision,
    })
    days.set(key, rows)
  }
  return [...days.entries()]
    .sort((a, b) => b[0].localeCompare(a[0]))
    .map(([dayKey, rows]) => ({ dayKey, rows: rows.sort((a, b) => b.at.localeCompare(a.at)) }))
}

/** Which of `entries` the nightly sweep deletes. Delivered rows stay out of the feed but share the sweep. */
export function sweepableEntries<T extends Pick<NotificationLogEntry, 'createdAt'>>(
  entries: readonly T[],
  now: Date,
): T[] {
  const cutoff = retentionCutoff(now).getTime()
  return entries.filter((e) => new Date(e.createdAt).getTime() < cutoff)
}

/** Days between two instants in the user's zone, for "held 3 days ago" labels. */
export function daysAgoInZone(at: Date, now: Date, zone: string, dayStartHour = 0): number {
  return diffDayKeys(dayKeyInZone(at, zone, dayStartHour), dayKeyInZone(now, zone, dayStartHour))
}

/** The hour "tomorrow morning" lands on: the end of quiet hours when they are on, else 08:00. */
export function getNotificationPrefsQuietEnd(prefs: Pick<NotificationPrefs, 'quietHours'>): string {
  return prefs.quietHours.enabled ? prefs.quietHours.end : '08:00'
}
