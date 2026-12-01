/**
 * The two trial reminder mails (TRI-003, spec 15.93).
 *
 * A trial gets two mails, no more: one midway and one before the end. Each states the date, the plan and
 * the two no-surprise facts, goes to the billing contact, and stops the moment the workspace subscribes
 * (checked at send time). Pure; the mail path calls `nextTrialReminder` and sends what it returns.
 */

export type TrialReminderKind = 'midway' | 'before-end'

export interface TrialReminderState {
  startedAt: string
  endsAt: string
  /** Reminders already sent for this trial. */
  sent: readonly TrialReminderKind[]
  subscribed: boolean
}

/** Days before the end that the second mail goes out. Proposal: the spec says "before the end". */
export const TRIAL_BEFORE_END_DAYS = 3

export function reminderAt(
  s: Pick<TrialReminderState, 'startedAt' | 'endsAt'>,
  kind: TrialReminderKind,
): string {
  const start = new Date(s.startedAt).getTime()
  const end = new Date(s.endsAt).getTime()
  const t = kind === 'midway' ? start + (end - start) / 2 : end - TRIAL_BEFORE_END_DAYS * 86_400_000
  return new Date(Math.max(start, t)).toISOString()
}

export type ReminderDecision =
  | { send: false; reason: string }
  | { send: true; kind: TrialReminderKind; audience: 'billing-contact' }

/** What to send now, if anything; never more than the two mails, never after subscribing or after the end. */
export function nextTrialReminder(s: TrialReminderState, now: string): ReminderDecision {
  if (s.subscribed) return { send: false, reason: 'subscribed: trial mail stops' }
  const t = new Date(now).getTime()
  if (t >= new Date(s.endsAt).getTime()) return { send: false, reason: 'the trial has ended' }
  for (const kind of ['midway', 'before-end'] as const) {
    if (s.sent.includes(kind)) continue
    if (t >= new Date(reminderAt(s, kind)).getTime()) {
      // If the midway mail was missed and the second is also due, send only the later one: one decision, one mail.
      const later =
        t >= new Date(reminderAt(s, 'before-end')).getTime() && !s.sent.includes('before-end')
      return { send: true, kind: later ? 'before-end' : kind, audience: 'billing-contact' }
    }
  }
  return { send: false, reason: 'no reminder is due' }
}

export interface TrialMail {
  endsAt: string
  planName: string
  facts: readonly string[]
}

export const TRIAL_NO_SURPRISE_FACTS = [
  'Nothing is charged unless you subscribe.',
  'Your data stays either way.',
] as const

export function trialMail(i: { endsAt: string; planName: string }): TrialMail {
  return { endsAt: i.endsAt, planName: i.planName, facts: TRIAL_NO_SURPRISE_FACTS }
}
