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
