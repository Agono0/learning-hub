/**
 * Invitation mail delivery status (MLG-001 to MLG-003, spec 15.37).
 *
 * The awkward minute after inviting someone: did the mail land, and what to do
 * when it did not. INV-001 owns the invitation itself; this module owns the
 * delivery state of its mail and the owner's actions on it.
 *
 * The rules this module holds:
 *
 * - A closed state set with the time each state last changed (MLG-001 rule 1):
 *   sending, sent, delivered, bounced, complained. There is no bare "invited".
 * - A state is what the mail system reported, never what the screen hopes
 *   (rule 2), and delivered is stated as one step short of reading (rule 3).
 * - A resend starts a fresh state line and increments the send count (rule 4).
 * - A bounce names its kind in plain words and offers only the actions that kind
 *   can use (MLG-002 rules 1 and 2).
 * - A complaint offers no resend, only revoke (rule 3): re-sending to a complaint
 *   is how a sender reputation dies.
 * - The mail state never extends or shortens the invitation's own expiry
 *   (rule 5).
 * - Resend is rate limited, and the next allowed time is stated (MLG-003 rule 2).
 */

export const MAIL_STATES = ['sending', 'sent', 'delivered', 'bounced', 'complained'] as const
export type MailState = (typeof MAIL_STATES)[number]

export const BOUNCE_KINDS = ['address_rejected', 'mailbox_full', 'server_refused'] as const
export type BounceKind = (typeof BOUNCE_KINDS)[number]

/** MLG-003 rule 2: the bound on how often one invitation's mail can be re-sent. */
export const RESEND_MIN_INTERVAL_MINUTES = 10

/** MLG-002 rule 4: bounces before the address is marked on the invitation screens. */
export const REPEAT_FAILURES_BEFORE_MARK = 2

export const MAIL_STATE_NOTES = {
  source: 'Each state comes from the mail system event, never from what this list hopes.',
  delivered: 'Delivered means their mail server accepted it. It is not proof anyone read it.',
  expiry: 'The mail state never extends or shortens the invitation expiry.',
} as const

/**
 * The shared secret the mail system presents when it reports what happened to an invitation's mail
 * (MLG-001 rule 2). There is no mailer in this repo, so this token is the whole proof that an event
 * came from the mail system and not from anyone who can reach the route.
 *
 * The variable is optional, and unset is a real state: the route then answers 503 and invitations
 * read "sending" rather than accepting an unauthenticated event. A value that is present but
 * unusable is a different thing from an absent one, and it is caught at boot instead of on the
 * first delivery, where it would look like a mail system that never reports anything.
 */
export const MAIL_WEBHOOK_TOKEN_ENV = 'LEARNING_HUB_MAIL_WEBHOOK_TOKEN'

/** The header the mail system presents the token in. */
export const MAIL_WEBHOOK_TOKEN_HEADER = 'x-learning-hub-mail-token'

/** A shared secret shorter than this is guessable by anyone who can reach the route. */
export const MAIL_WEBHOOK_TOKEN_MIN_LENGTH = 16

/**
 * What is wrong with the configured token, in a sentence an operator can act on, or null when the
 * value is usable. Unset (undefined) is usable: it means "no mail events", which the route says
 * with a 503. An empty string is not the same thing as unset, and neither is a padded one: both
 * look configured and neither can ever match, so both are refused at boot.
 */
export function mailWebhookTokenProblem(raw: string | undefined): string | null {
  if (raw === undefined) return null
  if (raw.trim() === '')
    return `${MAIL_WEBHOOK_TOKEN_ENV} is set but empty. Unset it to leave mail events off (the route then answers 503), or set the token the mail system sends in ${MAIL_WEBHOOK_TOKEN_HEADER}.`
  if (raw !== raw.trim())
    return `${MAIL_WEBHOOK_TOKEN_ENV} has leading or trailing whitespace, so no delivery would ever match it. Set it to the token alone.`
  if (raw.length < MAIL_WEBHOOK_TOKEN_MIN_LENGTH)
    return `${MAIL_WEBHOOK_TOKEN_ENV} is ${raw.length} characters. A shared secret guarding a write endpoint needs at least ${MAIL_WEBHOOK_TOKEN_MIN_LENGTH}.`
  return null
}

export interface InviteMail {
  invitationId: string
  address: string
  state: MailState
  stateAt: string
  sendCount: number
  bounceKind: BounceKind | null
}

export type MailEvent =
  | { kind: 'send_started'; at: string }
  | { kind: 'sent'; at: string }
  | { kind: 'delivered'; at: string }
  | { kind: 'bounced'; at: string; bounceKind: BounceKind }
  | { kind: 'complained'; at: string }
  | { kind: 'resent'; at: string }

export interface MailHistoryEntry {
  invitationId: string
  at: string
  state: MailState
  actorId: string | null
}

export type MailAdvance =
  | { ok: true; mail: InviteMail; freshSendLine: boolean; history: MailHistoryEntry }
  | { ok: false; reason: string }

/** Which states each event may follow. An out-of-order event is refused, not silently stored. */
const PRECEDING_STATES: Record<MailEvent['kind'], readonly MailState[]> = {
  send_started: ['sending'],
  sent: ['sending'],
  delivered: ['sending', 'sent'],
  bounced: ['sending', 'sent', 'delivered'],
  complained: ['sending', 'sent', 'delivered'],
  resent: ['sent', 'delivered', 'bounced'],
}

const EVENT_STATE: Record<MailEvent['kind'], MailState> = {
  send_started: 'sending',
  sent: 'sent',
  delivered: 'delivered',
  bounced: 'bounced',
  complained: 'complained',
  resent: 'sending',
}

/** MLG-001 rules 1 to 4: advance one invitation's mail state from a mail system event. */
export function advanceMailState(
  mail: InviteMail,
  event: MailEvent,
  actorId: string | null = null,
): MailAdvance {
  if (event.kind === 'resent' && mail.state === 'complained') {
    return {
      ok: false,
      reason:
        'a recipient who marked this mail as junk is not sent it again; revoke the invitation',
    }
  }
  if (!PRECEDING_STATES[event.kind].includes(mail.state)) {
    return { ok: false, reason: `the mail is ${mail.state}, so ${event.kind} cannot come next` }
  }
  const next: InviteMail = {
    ...mail,
    state: EVENT_STATE[event.kind],
    stateAt: event.at,
    sendCount: event.kind === 'resent' ? mail.sendCount + 1 : mail.sendCount,
    bounceKind: event.kind === 'bounced' ? event.bounceKind : null,
  }
  return {
    ok: true,
    mail: next,
    freshSendLine: event.kind === 'resent',
    history: { invitationId: mail.invitationId, at: event.at, state: next.state, actorId },
  }
}

const STATE_LABELS: Record<MailState, string> = {
  sending: 'Sending',
  sent: 'Sent; their server has not confirmed it yet',
  delivered: 'Delivered to their mail server',
  bounced: 'Bounced',
  complained: 'Marked as junk by the recipient',
}

/** MLG-001 rules 1 and 3: the row an invitation shows for its mail. */
export function invitationMailRow(mail: InviteMail): {
  state: MailState
  stateAt: string
  sendCount: number
  label: string
  note: string
} {
  const label = STATE_LABELS[mail.state]
  let note = ''
  if (mail.state === 'delivered') note = MAIL_STATE_NOTES.delivered
  if (mail.state === 'bounced' && mail.bounceKind) note = bouncePlainWords(mail.bounceKind)
  if (mail.state === 'complained') note = 'The recipient marked this mail as junk.'
  return { state: mail.state, stateAt: mail.stateAt, sendCount: mail.sendCount, label, note }
}

export type InviteAction = 'fix_address' | 'resend' | 'revoke'

export interface ActionOffer {
  action: InviteAction
  why: string
}

export type FailureGuidance =
  | { kind: 'none' }
  | { kind: 'bounce'; plainWords: string; actions: ActionOffer[] }
  | { kind: 'complaint'; plainWords: string; actions: ActionOffer[]; resendOffered: false }

/** MLG-002 rule 1: the bounce kinds in plain words, because "bounced" alone sends people to guess. */
export function bouncePlainWords(kind: BounceKind): string {
  switch (kind) {
    case 'address_rejected':
      return 'Their mail server rejected the address: there is no such mailbox.'
    case 'mailbox_full':
      return 'The mailbox is full, so the mail was not accepted.'
    case 'server_refused':
      return 'Their mail server refused the message. That is usually temporary.'
  }
}

const REVOKE: ActionOffer = {
  action: 'revoke',
  why: 'Revoking ends the invitation and keeps the record of what happened.',
}

/** MLG-002 rules 2 and 3: the actions that fit the failure, and the reason each fits. */
export function failureGuidance(mail: InviteMail): FailureGuidance {
  if (mail.state === 'bounced') {
    const kind = mail.bounceKind ?? 'server_refused'
    const plainWords = bouncePlainWords(kind)
    if (kind === 'address_rejected') {
      return {
        kind: 'bounce',
        plainWords,
        actions: [
          {
            action: 'fix_address',
            why: 'The address is wrong. Correct it and invite again, because a resend would fail the same way.',
          },
          REVOKE,
        ],
      }
    }
    return {
      kind: 'bounce',
      plainWords,
      actions: [
        {
          action: 'resend',
          why: 'This kind is usually temporary, so a resend to the same address can work.',
        },
        {
          action: 'fix_address',
          why: 'If it keeps failing, the address itself is the likely cause.',
        },
        REVOKE,
      ],
    }
  }
  if (mail.state === 'complained') {
    return {
      kind: 'complaint',
      plainWords: 'The recipient marked this mail as junk.',
      actions: [
        { action: 'revoke', why: 'Do not send to a complaint. Revoke the invitation instead.' },
      ],
      resendOffered: false,
    }
  }
  return { kind: 'none' }
}

export interface AddressFailure {
  address: string
  kind: 'bounced' | 'complained'
  at: string
  workspaceName: string
}

/** MLG-002 rule 4 and MLG-003 rule 4: the mark a failing address carries before the next send. */
export function addressMark(failures: readonly AddressFailure[]): {
  flagged: boolean
  line: string
  bounces: number
  complained: boolean
} {
  const bounces = failures.filter((f) => f.kind === 'bounced').length
  const complained = failures.some((f) => f.kind === 'complained')
  if (complained) {
    return {
      flagged: true,
      line: 'This address marked an earlier invitation as junk. Sending again hurts delivery for everyone.',
      bounces,
      complained,
    }
  }
  if (bounces >= REPEAT_FAILURES_BEFORE_MARK) {
    return {
      flagged: true,
      line: `This address has bounced ${bounces} times before. Check it before sending again.`,
      bounces,
      complained,
    }
  }
  if (bounces === 1) {
    return { flagged: false, line: 'This address bounced once before.', bounces, complained }
  }
  return { flagged: false, line: '', bounces, complained }
}

/** MLG-003 rule 4: three dead invites to one address across the owner's workspaces, in one line. */
export function repeatFailureLine(failures: readonly AddressFailure[]): string {
  if (failures.length === 0) return ''
  const workspaces = Array.from(new Set(failures.map((f) => f.workspaceName)))
  const sorted = [...failures].sort((a, b) => (a.at < b.at ? -1 : a.at > b.at ? 1 : 0))
  const first = sorted[0]
  if (!first) return ''
  return `This address failed ${failures.length} times across ${workspaces.join(', ')}; the first was ${first.at}.`
}

/** MLG-003 rule 2: resend is rate limited, and the row states when it is possible again. */
export function canResend(
  mail: InviteMail,
  lastSendAt: string,
  nowIso: string,
): { allowed: boolean; nextAllowedAt: string | null; reason: string } {
  if (mail.state === 'complained') {
    return {
      allowed: false,
      nextAllowedAt: null,
      reason: 'this address marked the mail as junk; revoke instead of resending',
    }
  }
  const next = new Date(Date.parse(lastSendAt) + RESEND_MIN_INTERVAL_MINUTES * 60_000).toISOString()
  if (Date.parse(nowIso) < Date.parse(next)) {
    return { allowed: false, nextAllowedAt: next, reason: 'a resend just went out' }
  }
  return { allowed: true, nextAllowedAt: null, reason: '' }
}

/** MLG-002 rule 5: the invitation's expiry is its own, and mail state leaves it alone. */
export function invitationExpiry(
  mail: InviteMail,
  expiresAt: string,
): { expiresAt: string; unchanged: true; note: string } {
  void mail
  return { expiresAt, unchanged: true, note: MAIL_STATE_NOTES.expiry }
}

/** MLG-001 rule 5: an accepted invitation keeps its mail story, marked as accepted. */
export function acceptedKeepsHistory(
  mail: InviteMail,
  history: readonly MailHistoryEntry[],
): { kept: true; markedAccepted: true; rows: MailHistoryEntry[] } {
  void mail
  return { kept: true, markedAccepted: true, rows: [...history] }
}
