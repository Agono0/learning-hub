/**
 * Telling the owner a response arrived (FRS-003, spec 14.3).
 *
 * Pure: settings, the digest decision and the notification text. Delivery
 * goes through the notification center's `evaluateDelivery`; this module
 * never puts answer text in a body (rule 6).
 */
import {
  evaluateDelivery,
  type DeliveryDecision,
  type NotificationChannelId,
  type NotificationPrefs,
} from '../notification-center'

export interface NotifySettings {
  /** Rule 9: off stops every channel for this form (the log is kept). */
  enabled: boolean
  /** Rule 3: digest is the default; immediate is per form and noisy (4). */
  mode: 'digest' | 'immediate'
  /** Digest hour, 0 to 23, in the owner's clock. */
  hour: number
}

export const DEFAULT_NOTIFY: NotifySettings = { enabled: true, mode: 'digest', hour: 9 }

export function readNotifySettings(settings: Record<string, unknown>): NotifySettings {
  // Two shapes exist: the stored form settings use `{ mode: 'off' | 'digest' |
  // 'immediate', digestHour }` (model.ts), the gate's own shape is `{ enabled,
  // mode, hour }`. Read both so neither a default form nor a hand-written one
  // is misread; "off" means disabled.
  const raw = (settings.notify ?? {}) as Partial<Omit<NotifySettings, 'mode'>> & {
    mode?: string
    digestHour?: number
  }
  const asked = raw.hour ?? raw.digestHour
  const hour = Number.isInteger(asked) && asked! >= 0 && asked! <= 23 ? asked! : DEFAULT_NOTIFY.hour
  return {
    enabled: raw.mode === 'off' ? false : (raw.enabled ?? DEFAULT_NOTIFY.enabled),
    mode: raw.mode === 'immediate' ? 'immediate' : 'digest',
    hour,
  }
}

export interface NoticeResponse {
  id: string
  createdAt: string
}

export interface FormNotice {
  title: string
  body: string
  /** Inbox link with the right filter applied (rule 5). */
  link: string
  count: number
}

/**
 * Compose the notification. Rule 6: the body names the form and the count
 * and, for a digest, the times of the first three responses. It never
 * contains an answer. Rule 10: no new responses means no notice (null).
 */
export function composeNotice(
  formId: string,
  formTitle: string,
  responses: NoticeResponse[],
): FormNotice | null {
  if (responses.length === 0) return null
  const first = [...responses].sort((a, b) => a.createdAt.localeCompare(b.createdAt)).slice(0, 3)
  const times = first.map((r) => r.createdAt.slice(11, 16)).join(', ')
  const n = responses.length
  return {
    title: formTitle,
    body: n === 1 ? `1 new response at ${times}.` : `${n} new responses. First at ${times}.`,
    link: `/forms?form=${formId}&tab=responses`,
    count: n,
  }
}

/** Whether a digest is due at `now` for the owner's hour (local clock), and
 * not already sent today (`lastSentDay` is the local YYYY-MM-DD). */
export function digestDue(
  settings: NotifySettings,
  localHour: number,
  localDay: string,
  lastSentDay: string | null,
): boolean {
  return (
    settings.enabled &&
    settings.mode === 'digest' &&
    localHour >= settings.hour &&
    lastSentDay !== localDay
  )
}

/**
 * Gate a notice through the notification center (rule 2). Returns the
 * decision for the log (rule 7); the caller delivers only on `deliver`.
 * Turning the form's notifications off wins over every preference.
 */
export function gateNotice(
  settings: NotifySettings,
  channel: NotificationChannelId,
  prefs: NotificationPrefs,
  ctx: { now?: string | Date; deliveredToday: number },
): DeliveryDecision | 'suppress_form_off' {
  if (!settings.enabled) return 'suppress_form_off'
  return evaluateDelivery(channel, prefs, ctx)
}

/** One form's new, unread responses as the poll returns them (ids and
 * times only, never answers, rule 6). */
export interface NoticeGroup {
  formId: string
  title: string
  settings: Record<string, unknown>
  responses: NoticeResponse[]
}

/** What the client remembers per form between polls. `cursor` is the
 * createdAt of the newest response already announced; `lastDay` is the
 * local day of the last digest. */
export interface NoticeState {
  [formId: string]: { cursor: string; lastDay: string | null }
}

export interface PlannedNotice extends FormNotice {
  formId: string
  kind: 'digest' | 'immediate'
}

/**
 * Decide which notices to deliver now and the state to remember (FRS-003
 * rules 3, 4, 9 and 10). Immediate forms announce every response past the
 * cursor; digest forms announce once per local day after their hour and
 * only when something is new. A disabled form announces nothing and its
 * cursor still advances, so turning it back on never floods the owner.
 * The caller gates each notice through `gateNotice` and delivers on
 * `deliver`; the cursor advances either way so a quiet-hours suppression
 * is logged once, not retried every minute.
 */
export function planNotices(
  groups: NoticeGroup[],
  state: NoticeState,
  now: Date,
  offsetMinutes: number,
): { notices: PlannedNotice[]; next: NoticeState } {
  const local = new Date(now.getTime() - offsetMinutes * 60_000)
  const localDay = local.toISOString().slice(0, 10)
  const localHour = local.getUTCHours()
  const next: NoticeState = { ...state }
  const notices: PlannedNotice[] = []
  for (const g of groups) {
    const prev = state[g.formId] ?? { cursor: '', lastDay: null }
    const fresh = g.responses.filter((r) => r.createdAt > prev.cursor)
    if (fresh.length === 0) continue
    const settings = readNotifySettings(g.settings)
    const newest = fresh.reduce((m, r) => (r.createdAt > m ? r.createdAt : m), prev.cursor)
    if (!settings.enabled) {
      next[g.formId] = { cursor: newest, lastDay: prev.lastDay }
      continue
    }
    if (settings.mode === 'immediate') {
      const notice = composeNotice(g.formId, g.title, fresh)
      if (notice) notices.push({ ...notice, formId: g.formId, kind: 'immediate' })
      next[g.formId] = { cursor: newest, lastDay: prev.lastDay }
    } else if (digestDue(settings, localHour, localDay, prev.lastDay)) {
      const notice = composeNotice(g.formId, g.title, fresh)
      if (notice) notices.push({ ...notice, formId: g.formId, kind: 'digest' })
      next[g.formId] = { cursor: newest, lastDay: localDay }
    }
  }
  return { notices, next }
}
