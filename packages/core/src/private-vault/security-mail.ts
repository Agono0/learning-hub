/**
 * Email about vault events (ENC-406). Pure policy: which events may use email, what the
 * message may name, and what it may never contain. Email is the least private channel the
 * product uses, so the allow list here is the shortest in the folder.
 */

const ok = <T>(value: T): SecurityMailVerdict<T> => ({ ok: true, value })
const no = <T = never>(denial: SecurityMailDenial): SecurityMailVerdict<T> => ({
  ok: false,
  denial,
})

export type SecurityMailDenial = 'event_not_allowed' | 'field_not_allowed' | 'sign_in_link'

export type SecurityMailVerdict<T> =
  { ok: true; value: T } | { ok: false; denial: SecurityMailDenial }

/** ENC-406 rule 1: email is used only for these four security events. */
export type SecurityMailEvent =
  'new-device' | 'device-removal' | 'key-rotation' | 'recovery-request'

export const SECURITY_MAIL_EVENTS: readonly SecurityMailEvent[] = [
  'new-device',
  'device-removal',
  'key-rotation',
  'recovery-request',
]

/** ENC-406 rule 2: the event, the device label and the time, and nothing else. */
export const SECURITY_MAIL_FIELDS = ['event', 'deviceLabel', 'at'] as const

export interface SecurityMail {
  event: SecurityMailEvent
  deviceLabel: string
  at: number
}

export function isSecurityMailEvent(value: string): value is SecurityMailEvent {
  return (SECURITY_MAIL_EVENTS as readonly string[]).includes(value)
}

/** A message holding anything outside the allow list is refused, not trimmed. */
export function buildSecurityMail(
  input: Record<string, unknown>,
): SecurityMailVerdict<SecurityMail> {
  for (const key of Object.keys(input))
    if (!(SECURITY_MAIL_FIELDS as readonly string[]).includes(key)) return no('field_not_allowed')
  const event = input.event
  if (typeof event !== 'string' || !isSecurityMailEvent(event)) return no('event_not_allowed')
  const deviceLabel = input.deviceLabel
  const at = input.at
  if (typeof deviceLabel !== 'string' || deviceLabel.trim().length === 0)
    return no('field_not_allowed')
  if (typeof at !== 'number' || !Number.isFinite(at)) return no('field_not_allowed')
  return ok({ event, deviceLabel, at })
}

/** ENC-406 rule 2: no item, no title, no count of items ever appears in the email. */
export function mailMayNameItems(): false {
  return false
}

export function mailForbiddenFields(): readonly string[] {
  return ['itemId', 'title', 'count', 'vaultName', 'body', 'actorName']
}

/**
 * ENC-406 rule 3: the only link is the account page, which needs a fresh sign in. A link
 * that signs the person in would turn an email into a session.
 */
export const SECURITY_MAIL_LINK = '/account' as const

export function mailContainsSignInLink(): false {
  return false
}

export function mailLinkRequiresFreshSignIn(): true {
  return true
}

/** ENC-406 rule 4: one message per event, and no digest of vault activity. */
export function mailDigestAllowed(): false {
  return false
}

export function mailsPerEvent(): 1 {
  return 1
}

/** ENC-406 rule 5: security email cannot be turned off, but the address can change. */
export function securityMailCanBeDisabled(): false {
  return false
}

export function addressChangeNeedsConfirmation(): true {
  return true
}

/** ENC-406 rule 6: the body is the same for every person but for the label and the time. */
export function templateKeyFor(event: SecurityMailEvent): string {
  return `vault.mail.${event}`
}

export function bodyIsPersonalised(): false {
  return false
}

/** ENC-406 rule 7: a bounce is surfaced in app on the next open. */
export function bounceSurfacedInApp(bounced: boolean): boolean {
  return bounced
}

export function bounceNoticeTemplate(): string {
  return 'vault.mail.bounced'
}
