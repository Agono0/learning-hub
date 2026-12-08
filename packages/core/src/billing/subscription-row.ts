/**
 * SUB-1: the workspace subscription row, and the one adapter every billing module reads it through.
 *
 * Why this file exists. Plans in this tree were entitlements only: a plan id, its grants and its
 * restrictions. "We will charge you again, on this date" had nowhere to live, so eight billing
 * modules could not be wired: `cancellation.ts` had nothing to end at the period's end,
 * `cancellation-reason.ts` had no cancellation event to attach to, `pause.ts` had no next charge to
 * count periods from, `trial-reminders.ts` had no trial end, `renewal-reminder.ts` had no renewal
 * date, and `billing-period.ts` had no current period to leave. `workspace_subscriptions`
 * (`packages/db/src/schema.ts`, migration 672) is that row. This module is the only place the row is
 * turned into the input each of those modules takes, so there is exactly one answer to "when does
 * the money next move", and no second source anywhere may answer it.
 *
 * What this module deliberately does not hold (PLN-005): a price, a discount, a spend meter, a
 * payment provider or a dispute path. The row carries the period, not the money. The period switch
 * still needs a price book and a proration figure, and {@link periodSwitchRequest} says so rather
 * than inventing a number.
 *
 * Pure: no I/O and no clock of its own. Every function that depends on time takes `now`, so a test
 * can stand on the day before a renewal, on the renewal day, and on the day after the period ended.
 *
 * Which pause implementation this row wires: `pause.ts` (PSB-001, one to three whole periods,
 * `addPeriods`, a resume date the screen states before the confirm). It is the only `decidePause`
 * and `decideResume`; `pause-subscription.ts` keeps the provider-conditional offer (SPA-001: the
 * control exists only when the provider can pause), the reminder text and the failed-resume effect,
 * and its provider maximum and proration rules are inputs to the functions here.
 */
import {
  decideCancel,
  decideUncancel,
  paidFeaturesActive,
  type CancelInput,
  type CancelDecision,
  type UncancelDecision,
} from './cancellation'
import {
  CANCELLATION_REASONS,
  type Cancellation,
  type CancellationReason,
} from './cancellation-reason'
import {
  addPeriods,
  decidePause,
  decideResume,
  PAUSE_PERIODS,
  type BillingPeriod as ChargePeriod,
  type PauseDecision as PeriodPauseDecision,
  type PausePeriods,
  type ResumeDecision as PeriodResumeDecision,
} from './pause'
import { planReminder, type ReminderPlan, type RenewalState } from './renewal-reminder'
import {
  nextTrialReminder,
  type ReminderDecision as TrialReminderDecision,
  type TrialReminderKind,
  type TrialReminderState,
} from './trial-reminders'
import {
  decidePeriodSwitch,
  type BillingPeriod as SwitchPeriod,
  type PeriodSwitchDecision,
} from './billing-period'

/** What the row says the subscription is doing right now. `ended` is where a cancelled period lands. */
export type SubscriptionState = 'trialing' | 'active' | 'paused' | 'cancelled' | 'ended'

/** How often the workspace is billed; the period switch module spells the same pair `monthly`/`annual`. */
export type SubscriptionPeriod = 'monthly' | 'annual'

/**
 * The row as the rest of the app sees it: plain data, no drizzle types, so `packages/core` stays
 * free of the database and a test can build one by hand.
 */
export interface SubscriptionRow {
  workspaceId: string
  planId: string
  state: SubscriptionState
  billingPeriod: SubscriptionPeriod
  /** The first instant of the paid (or trialled) period. */
  periodStart: string
  /** The instant the paid terms end: what a cancellation ends "at the period's end". */
  periodEnd: string
  /** The date the provider charges again; null once renewal has stopped. */
  renewalAt: string | null
  trialStartedAt: string | null
  trialEndsAt: string | null
  trialRemindersSent: readonly TrialReminderKind[]
  /** Renewal stopped, the period still runs: the CNL-001 shape. */
  cancelAtPeriodEnd: boolean
  cancelledAt: string | null
  cancelReason: string | null
  /** Where a pause ends and the charge resumes (PSB-001). */
  pauseUntil: string | null
  pausedAt: string | null
  /** When the "your workspace resumes" notice went out, so it goes once (PSB-003 rule 1). */
  resumeNoticedAt: string | null
  /** The renewal instant the last reminder was sent for (RNM-002 rule 2). */
  lastRemindedFor: string | null
  seats: number
}

const DAY_MS = 24 * 60 * 60 * 1000

const PERIOD_WORD: Record<SubscriptionPeriod, ChargePeriod> = {
  monthly: 'month',
  annual: 'year',
}

/** Whole days from `now` to `iso`, rounded down; negative when `iso` is in the past. */
export function daysUntil(iso: string, now: string): number {
  return Math.floor((new Date(iso).getTime() - new Date(now).getTime()) / DAY_MS)
}

/**
 * The renewal date the screen and the notifications state, or null when nothing will be charged.
 * One function answers it, so the billing screen, the mail and the notification cannot disagree.
 */
export function renewsOn(row: SubscriptionRow): string | null {
  if (row.state === 'ended' || row.state === 'cancelled') return null
  if (row.cancelAtPeriodEnd) return null
  if (row.state === 'paused') return null
  return row.renewalAt
}

/**
 * The one line about dates: what happens next and when. The screen renders the key through the
 * translator, so the sentence exists in English and Arabic and no date is built in English here.
 */
export interface SubscriptionLine {
  /** i18n key: `s6l.billing.renewsOn`, `endsOn`, `pausedUntil`, `trialEndsOn` or `endedOn`. */
  key: string
  /** `YYYY-MM-DD`, the form the catalogs' `{date}` slot takes. */
  date: string
}

export function subscriptionLine(row: SubscriptionRow): SubscriptionLine {
  if (row.state === 'ended') {
    return { key: 's6l.billing.endedOn', date: row.periodEnd.slice(0, 10) }
  }
  if (row.state === 'cancelled' || row.cancelAtPeriodEnd) {
    return { key: 's6l.billing.endsOn', date: row.periodEnd.slice(0, 10) }
  }
  if (row.state === 'paused' && row.pauseUntil !== null) {
    return { key: 's6l.billing.pausedUntil', date: row.pauseUntil.slice(0, 10) }
  }
  if (row.state === 'trialing' && row.trialEndsAt !== null) {
    return { key: 's6l.billing.trialEndsOn', date: row.trialEndsAt.slice(0, 10) }
  }
  return {
    key: 's6l.billing.renewsOn',
    date: (row.renewalAt ?? row.periodEnd).slice(0, 10),
  }
}

/**
 * The row as it stands at `now`: a cancelled subscription whose period has ended reads `ended`, and a
 * pause whose resume date has arrived reads `active` with the charge resuming on that date. Derived
 * rather than stored, so no job has to run for the screen to be honest; the caller persists the
 * returned row when it differs, so the next reader does not recompute it.
 */
export function settleSubscription(row: SubscriptionRow, now: string): SubscriptionRow {
  const t = new Date(now).getTime()
  if (row.cancelAtPeriodEnd && t >= new Date(row.periodEnd).getTime()) {
    return { ...row, state: 'ended', renewalAt: null }
  }
  if (
    row.state === 'paused' &&
    row.pauseUntil !== null &&
    t >= new Date(row.pauseUntil).getTime()
  ) {
    return { ...row, state: 'active', pauseUntil: null, renewalAt: row.pauseUntil }
  }
  if (
    row.state === 'trialing' &&
    row.trialEndsAt !== null &&
    t >= new Date(row.trialEndsAt).getTime()
  ) {
    return { ...row, state: 'active' }
  }
  return row
}

/** The row a workspace starts with when a paid period opens (the writer's seed, and a test's fixture). */
export function subscriptionFromPeriod(input: {
  workspaceId: string
  planId: string
  billingPeriod: SubscriptionPeriod
  periodStart: string
  seats?: number
}): SubscriptionRow {
  const periodEnd = addPeriods(input.periodStart, PERIOD_WORD[input.billingPeriod], 1)
  return {
    workspaceId: input.workspaceId,
    planId: input.planId,
    state: 'active',
    billingPeriod: input.billingPeriod,
    periodStart: input.periodStart,
    periodEnd,
    renewalAt: periodEnd,
    trialStartedAt: null,
    trialEndsAt: null,
    trialRemindersSent: [],
    cancelAtPeriodEnd: false,
    cancelledAt: null,
    cancelReason: null,
    pauseUntil: null,
    pausedAt: null,
    resumeNoticedAt: null,
    lastRemindedFor: null,
    seats: input.seats ?? 1,
  }
}

/** The cancellation module's input, read off the row: the period end is the row's own `periodEnd`. */
export function cancelInput(
  row: SubscriptionRow,
  o: {
    actorIsOwner: boolean
    reauthenticated: boolean
    now: string
    pendingPlanChange: string | null
  },
): CancelInput {
  return {
    actorIsOwner: o.actorIsOwner,
    reauthenticated: o.reauthenticated,
    periodEndsAt: row.periodEnd,
    now: o.now,
    alreadyCancelled: row.cancelAtPeriodEnd || row.state === 'cancelled',
    pendingPlanChange: o.pendingPlanChange,
  }
}

/** The uncancel input, read off the row. */
export function uncancelInput(
  row: SubscriptionRow,
  o: {
    actorIsOwner: boolean
    reauthenticated: boolean
    now: string
    paymentMethodStillValid: boolean
  },
): Parameters<typeof decideUncancel>[0] {
  return {
    actorIsOwner: o.actorIsOwner,
    reauthenticated: o.reauthenticated,
    cancelled: row.cancelAtPeriodEnd || row.state === 'cancelled',
    periodEndsAt: row.periodEnd,
    now: o.now,
    paymentMethodStillValid: o.paymentMethodStillValid,
  }
}

/**
 * The pause module's input. `nextChargeAt` is the row's renewal date: that is the instant the pause
 * pushes forward by whole periods, which is why a pause cannot outrun the period it starts from.
 */
export function pauseInput(
  row: SubscriptionRow,
  o: {
    actorIsOwner: boolean
    reauthenticated: boolean
    periods: number
    providerSupportsPause: boolean
  },
): Parameters<typeof decidePause>[0] {
  return {
    actorIsOwner: o.actorIsOwner,
    reauthenticated: o.reauthenticated,
    nextChargeAt: row.renewalAt ?? row.periodEnd,
    period: PERIOD_WORD[row.billingPeriod],
    periods: o.periods,
    alreadyPaused: row.state === 'paused' || row.pauseUntil !== null,
    providerSupportsPause: o.providerSupportsPause,
  }
}

/** The renewal reminder's state: a cancelled, paused or trialled subscription is suppressed. */
export function renewalState(row: SubscriptionRow): RenewalState {
  const suppressed: RenewalState['suppressed'] =
    row.state === 'trialing'
      ? 'trial'
      : row.state === 'paused'
        ? 'paused'
        : row.cancelAtPeriodEnd || row.state === 'cancelled' || row.state === 'ended'
          ? 'cancelled'
          : null
  return {
    renewalAt: row.renewalAt ?? row.periodEnd,
    suppressed,
    lastRemindedFor: row.lastRemindedFor,
  }
}

/** The trial reminder's state. */
export function trialState(row: SubscriptionRow): TrialReminderState {
  return {
    startedAt: row.trialStartedAt ?? row.periodStart,
    endsAt: row.trialEndsAt ?? row.periodEnd,
    sent: row.trialRemindersSent,
    subscribed: row.state !== 'trialing',
  }
}

/** What the renewal reminder decides for this row right now. */
export function renewalReminder(row: SubscriptionRow, now: string): ReminderPlan {
  return planReminder(renewalState(row), now)
}

/** What the trial reminder decides for this row right now. */
export function trialReminder(row: SubscriptionRow, now: string): TrialReminderDecision {
  return nextTrialReminder(trialState(row), now)
}

/**
 * The period switch, with every input the row can supply and the two it cannot.
 *
 * The row gives the current period, the period start and the end the new period begins on. It gives
 * no price: prices are deliberately absent (PLN-005), so a caller that has the provider's price and
 * proration passes them and the module decides; a caller that has neither gets `price_book_absent`
 * and the screen says the switch is not offered yet, rather than showing a number nobody stored.
 */
export function periodSwitchRequest(
  row: SubscriptionRow,
  o: {
    actorRole: 'owner' | 'billing-contact' | 'admin' | 'member'
    actorId: string
    actorIsBillingContact: boolean
    to: SwitchPeriod
    price: {
      newAmountMinor: number
      currency: string
      proration: { creditMinor: number; chargeMinor: number; annualRemainderNote: string | null }
    } | null
  },
): { ok: true; decision: PeriodSwitchDecision } | { ok: false; reason: 'price_book_absent' } {
  if (o.price === null) return { ok: false, reason: 'price_book_absent' }
  return {
    ok: true,
    decision: decidePeriodSwitch({
      actorRole: o.actorRole,
      actorId: o.actorId,
      actorIsBillingContact: o.actorIsBillingContact,
      from: row.billingPeriod,
      to: o.to,
      newAmountMinor: o.price.newAmountMinor,
      currency: o.price.currency,
      newPeriodStartsOn: row.periodEnd,
      proration: o.price.proration,
    }),
  }
}

/** The row after a cancellation was allowed: renewal stops, the period runs to its end (CNL-002). */
export function applyCancel(
  row: SubscriptionRow,
  decision: CancelDecision,
  o: { at: string; reasonChoice?: string | null },
): { row: SubscriptionRow; event: Cancellation | null } {
  if (!decision.allowed) return { row, event: null }
  const choice = CANCELLATION_REASONS.includes(o.reasonChoice as CancellationReason)
    ? (o.reasonChoice as CancellationReason)
    : null
  return {
    row: {
      ...row,
      cancelAtPeriodEnd: true,
      cancelledAt: o.at,
      cancelReason: choice,
      // The paid terms run to the stated end, so the row stays active: only renewal stops.
      state: row.state === 'trialing' ? 'active' : row.state,
    },
    // XSV-001 rule 4: the answer rides the cancellation event, never the profile. The answer here
    // is the enumerated choice. The free text is not collected (owner ruling, 2026-12-08): there is
    // no store for the event, so it was dropped at the write. The field stays on `Cancellation`
    // because `reasonReport` reads it (XSV-002), and every write in this tree leaves it null.
    event: {
      workspaceId: row.workspaceId,
      cancelledAt: o.at,
      reasonChoice: choice,
      reasonText: null,
    },
  }
}

/** The row after an uncancel was allowed: ordinary renewal, the same date (CNL-003). */
export function applyUncancel(
  row: SubscriptionRow,
  decision: UncancelDecision,
  o: { at: string },
): SubscriptionRow {
  if (!decision.allowed) return row
  return {
    ...row,
    cancelAtPeriodEnd: false,
    cancelledAt: null,
    cancelReason: null,
    state: row.state === 'ended' ? 'active' : row.state,
    renewalAt: row.renewalAt ?? row.periodEnd,
    // A renewed subscription is reminded again for its new charge date.
    lastRemindedFor: null,
  }
}

/** The row after a pause was allowed: paused until the stated resume date, the charge moves with it. */
export function applyPause(
  row: SubscriptionRow,
  decision: PeriodPauseDecision,
  o: { at: string },
): SubscriptionRow {
  if (!decision.allowed) return row
  return {
    ...row,
    state: 'paused',
    pausedAt: o.at,
    pauseUntil: decision.resumeAt,
    renewalAt: decision.resumeAt,
    resumeNoticedAt: null,
    lastRemindedFor: null,
  }
}

/** The row after a resume happened (on the date or early): active, charged from `chargesFrom`. */
export function applyResume(
  row: SubscriptionRow,
  decision: PeriodResumeDecision,
  o: { now: string },
): SubscriptionRow {
  if (!decision.resume) return row
  return {
    ...row,
    state: 'active',
    pauseUntil: null,
    pausedAt: null,
    renewalAt: decision.chargesFrom,
    periodEnd:
      decision.chargesFrom > o.now
        ? row.periodEnd
        : addPeriods(decision.chargesFrom, PERIOD_WORD[row.billingPeriod], 1),
    resumeNoticedAt: null,
    lastRemindedFor: null,
  }
}

/**
 * The notification the subscription owes right now, if any: the trial's two mails, the renewal
 * reminder before the charge, the resume notice before a pause ends, and the end of a cancelled
 * period. One decision, one notification; the caller sends it and records what it sent on the row.
 */
export interface SubscriptionNotice {
  kind: 'trial-midway' | 'trial-before-end' | 'renewal' | 'resume' | 'period-ended'
  /** i18n key for the notification's body line. */
  key: string
  date: string
}

export function subscriptionNotice(
  row: SubscriptionRow,
  now: string,
  o: { resumeNoticeDays: number } = { resumeNoticeDays: 3 },
): SubscriptionNotice | null {
  const t = new Date(now).getTime()
  const settled = settleSubscription(row, now)
  if (settled.state === 'ended' && row.state !== 'ended') {
    return {
      kind: 'period-ended',
      key: 's6l.billing.noticeEnded',
      date: row.periodEnd.slice(0, 10),
    }
  }
  if (settled.state === 'trialing') {
    const trial = trialReminder(settled, now)
    if (trial.send) {
      return {
        kind: trial.kind === 'midway' ? 'trial-midway' : 'trial-before-end',
        key:
          trial.kind === 'midway'
            ? 's6l.billing.noticeTrialMidway'
            : 's6l.billing.noticeTrialEnding',
        date: (settled.trialEndsAt ?? settled.periodEnd).slice(0, 10),
      }
    }
  }
  if (
    settled.state === 'paused' &&
    settled.pauseUntil !== null &&
    settled.resumeNoticedAt === null
  ) {
    const resumeAt = new Date(settled.pauseUntil).getTime()
    if (t >= resumeAt - o.resumeNoticeDays * DAY_MS && t < resumeAt) {
      return {
        kind: 'resume',
        key: 's6l.billing.noticeResume',
        date: settled.pauseUntil.slice(0, 10),
      }
    }
  }
  const reminder = renewalReminder(settled, now)
  if (reminder.action === 'send-now' && settled.renewalAt !== null) {
    return {
      kind: 'renewal',
      key: 's6l.billing.noticeRenewal',
      date: settled.renewalAt.slice(0, 10),
    }
  }
  return null
}

/**
 * What the billing screen shows for the row, in one payload: the state, the one date line, whether
 * the paid features still work, and what each action would decide right now. Pure, so the screen and
 * its test read the same object.
 */
export interface SubscriptionSummary {
  state: SubscriptionState
  line: SubscriptionLine
  daysLeft: number | null
  paidFeaturesActive: boolean
  renewalPaused: boolean
  pause: PeriodPauseDecision | { allowed: false; reason: string }
  resume: PeriodResumeDecision | { resume: false; reason: string }
}

export function subscriptionSummary(
  row: SubscriptionRow,
  o: {
    now: string
    actorIsOwner: boolean
    reauthenticated: boolean
    periods: number
    providerSupportsPause: boolean
  },
): SubscriptionSummary {
  const settled = settleSubscription(row, o.now)
  const next = renewsOn(settled)
  const pause = decidePause(pauseInput(settled, o))
  const resume = decideResume({
    now: o.now,
    resumeAt: settled.pauseUntil ?? o.now,
  })
  return {
    state: settled.state,
    line: subscriptionLine(settled),
    daysLeft: next === null ? null : Math.max(0, daysUntil(next, o.now)),
    paidFeaturesActive: paidFeaturesActive(o.now, settled.periodEnd),
    renewalPaused: settled.state === 'paused' || settled.cancelAtPeriodEnd,
    pause,
    resume,
  }
}

/** The pause periods the screen offers (one, two or three whole periods, PSB-001 rule 1). */
export const SUBSCRIPTION_PAUSE_PERIODS: readonly PausePeriods[] = PAUSE_PERIODS
