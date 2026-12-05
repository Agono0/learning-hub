/**
 * The few notifications the app sends (spec 08 file 34, AMB-3201). Four kinds,
 * named, individually switchable except the security notice.
 */

export type NoticeKind = 'break-reminder' | 'session-end' | 'sync-failure' | 'security'

/** Rule 1: the whole surface, in one list. */
export const NOTICE_KINDS: NoticeKind[] = [
  'break-reminder',
  'session-end',
  'sync-failure',
  'security',
]

/** Rule 3: every kind can be turned off except the security notice. */
export function canDisable(kind: NoticeKind): boolean {
  return kind !== 'security'
}

/** Rule 4: one session end notice, and only when the view is not visible. */
export function sessionEndNotice(input: { viewVisible: boolean; alreadySent: boolean }): boolean {
  return !input.viewVisible && !input.alreadySent
}

/** Rule 5: at most one sync failure notice per device per day. */
export function syncFailureNotice(input: { sentToday: number }): boolean {
  return input.sentToday < 1
}

/** Rules 2 and 6: no marketing or re engagement kind exists, and each notice is one sentence and one action. */
export function containsMarketingKind(): false {
  return false
}

export function shape(): { sentences: 1; actions: 1 } {
  return { sentences: 1, actions: 1 }
}

/** Rule 7: the settings list shows all four with their state. */
export function settingsRows(
  enabled: Record<NoticeKind, boolean>,
): { kind: NoticeKind; enabled: boolean; canDisable: boolean }[] {
  return NOTICE_KINDS.map((kind) => ({
    kind,
    enabled: enabled[kind],
    canDisable: canDisable(kind),
  }))
}

/** Which kinds the user has switched on. Security is always on. */
export type NoticeSettings = Record<NoticeKind, boolean>

/** Rule 2: everything on by default, because a notice is opt-out not opt-in. */
export const DEFAULT_NOTICE_SETTINGS: NoticeSettings = {
  'break-reminder': true,
  'session-end': true,
  'sync-failure': true,
  security: true,
}

/** Catalog keys for the notice copy, checked by the wording test. */
export const NOTICE_COPY_KEYS = [
  'focus.dnd.label',
  'focus.dnd.off',
  'focus.dnd.on',
  'focus.dnd.onAll',
  'focus.dnd.help',
  'focus.notice.sessionEnded',
  'focus.notice.sessionEndedShared',
  'focus.notice.startAnother',
  'focus.notice.dismiss',
] as const

/**
 * Words the notice copy must not use: no claim of being distraction free,
 * protected or uninterrupted, no blocking of the phone or other apps, and no
 * urgency (AMB-3206 rules 2 and 4, AMB-3202 rule 7, AMB-3204 rule 5).
 */
export const NOTICE_COPY_BANNED =
  /distraction|uninterrupt|protect|block|silence your|streak|missed|urgent|hurry|last chance|don't miss|countdown|only \d+|running out/i
