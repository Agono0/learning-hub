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
  const raw = (settings.notify ?? {}) as Partial<NotifySettings>
  const hour = Number.isInteger(raw.hour) && raw.hour! >= 0 && raw.hour! <= 23 ? raw.hour! : 9
  return {
    enabled: raw.enabled ?? DEFAULT_NOTIFY.enabled,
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
    link: `/forms/${formId}/responses?status=new`,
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
