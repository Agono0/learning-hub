/**
 * Study defaults and housekeeping settings (SET-029, 030, 031, 033, 035, 038),
 * declared here and spread onto the registry at its tail.
 *
 * Already covered elsewhere, so not repeated: SET-032 card audio autoplay is
 * `audio.autoplay-cards` (an enum: never, front, both); SET-034 haptics is the
 * server-backed `hapticsEnabled` toggle on the Settings page; SET-036 and
 * SET-037 are `calendar.date-format` and `calendar.time-format`.
 */
import type { SettingDef } from './registry'

export const STUDY_DEFAULT_DEFS: readonly SettingDef[] = [
  {
    id: 'study.new-cards-per-day',
    section: 'study',
    labelKey: 'settings.study.newCards.label',
    descriptionKey: 'settings.study.newCards.description',
    type: 'number',
    default: 20,
    min: 0,
    max: 500,
    scope: 'account',
    apply: 'live',
    keywords: { en: ['new cards', 'daily limit'], ar: ['بطاقات جديدة', 'الحد اليومي'] },
  },
  {
    id: 'study.review-cap',
    section: 'study',
    labelKey: 'settings.study.reviewCap.label',
    descriptionKey: 'settings.study.reviewCap.description',
    type: 'number',
    default: 200,
    min: 0,
    max: 2000,
    scope: 'account',
    apply: 'live',
    keywords: { en: ['reviews', 'daily cap', 'limit'], ar: ['مراجعات', 'الحد اليومي'] },
  },
  {
    id: 'study.desired-retention',
    section: 'study',
    labelKey: 'settings.study.retention.label',
    descriptionKey: 'settings.study.retention.description',
    type: 'number',
    default: 0.9,
    min: 0.7,
    max: 0.99,
    scope: 'account',
    apply: 'live',
    // The control is the scheduler block's slider, which writes the server
    // column `desiredRetention`. This entry exists so search can find it.
    serverBacked: true,
    keywords: { en: ['fsrs', 'recall', 'retention'], ar: ['الاستبقاء', 'التذكر'] },
  },
  {
    id: 'shortcuts.enabled',
    section: 'advanced',
    labelKey: 'settings.shortcuts.enabled.label',
    descriptionKey: 'settings.shortcuts.enabled.description',
    type: 'boolean',
    default: true,
    scope: 'device',
    apply: 'live',
    keywords: { en: ['keyboard', 'hotkeys'], ar: ['لوحة المفاتيح', 'اختصارات'] },
  },
  {
    id: 'shortcuts.keep-chords',
    section: 'advanced',
    labelKey: 'settings.shortcuts.chords.label',
    descriptionKey: 'settings.shortcuts.chords.description',
    type: 'boolean',
    default: true,
    scope: 'device',
    apply: 'live',
  },
  {
    id: 'privacy.telemetry',
    section: 'privacy',
    labelKey: 'settings.privacy.telemetry.label',
    descriptionKey: 'settings.privacy.telemetry.description',
    type: 'boolean',
    default: false,
    scope: 'device',
    apply: 'live',
    keywords: { en: ['analytics', 'usage data'], ar: ['تحليلات', 'بيانات الاستخدام'] },
  },
  {
    id: 'sync.backup-reminder',
    section: 'sync',
    labelKey: 'settings.backup.reminder.label',
    descriptionKey: 'settings.backup.reminder.description',
    type: 'boolean',
    default: true,
    scope: 'account',
    apply: 'live',
  },
  {
    id: 'sync.backup-interval-days',
    section: 'sync',
    labelKey: 'settings.backup.interval.label',
    descriptionKey: 'settings.backup.interval.description',
    type: 'number',
    default: 30,
    min: 7,
    max: 180,
    scope: 'account',
    apply: 'live',
  },
]

/** The per-deck override wins when set, whichever way it differs from the global cap (SET-029 rule 6). */
export function effectiveNewCardLimit(
  globalCap: number,
  deckOverride: number | null | undefined,
): number {
  const v = deckOverride ?? globalCap
  return Number.isFinite(v) ? Math.max(0, Math.trunc(v)) : 0
}

export type QueueNotice = 'new-cards-off' | 'review-cap-reached' | null

/**
 * Why a queue may look short. A zero new-card cap is explained, and a reached
 * review cap reports how many are held for tomorrow instead of stopping silently.
 */
export function queueNotice(opts: {
  newCardLimit: number
  reviewCap: number
  reviewsDone: number
  reviewsDue: number
}): { notice: QueueNotice; heldForTomorrow: number } {
  const remaining = Math.max(0, opts.reviewCap - opts.reviewsDone)
  const held = Math.max(0, opts.reviewsDue - remaining)
  if (opts.reviewsDone >= opts.reviewCap && opts.reviewsDue > 0) {
    return { notice: 'review-cap-reached', heldForTomorrow: opts.reviewsDue }
  }
  if (opts.newCardLimit === 0) return { notice: 'new-cards-off', heldForTomorrow: held }
  return { notice: null, heldForTomorrow: held }
}

/** Retention as a whole percent for display, e.g. 0.9 gives 90. */
export const retentionPercent = (r: number): number => Math.round(r * 100)

export interface BackupReminderInput {
  enabled: boolean
  intervalDays: number
  lastBackupAt: string | null
  now: Date
}

/** Due when on and no backup exists, or the last one is at least the interval old. The interval clamps to 7..180. */
export function backupReminderDue(i: BackupReminderInput): {
  due: boolean
  lastBackupAt: string | null
} {
  if (!i.enabled) return { due: false, lastBackupAt: i.lastBackupAt }
  const days = Math.min(
    180,
    Math.max(7, Math.trunc(Number.isFinite(i.intervalDays) ? i.intervalDays : 30)),
  )
  const last = i.lastBackupAt ? Date.parse(i.lastBackupAt) : NaN
  if (!Number.isFinite(last)) return { due: true, lastBackupAt: null }
  return { due: i.now.getTime() - last >= days * 86_400_000, lastBackupAt: i.lastBackupAt }
}

/** Reads a whole number typed with Western or Arabic-Indic digits. Null when it is not one. */
export function parseWholeNumber(text: string): number | null {
  const ascii = text
    .trim()
    .replace(/[\u0660-\u0669]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[\u06f0-\u06f9]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
  return /^\d{1,6}$/.test(ascii) ? Number(ascii) : null
}
